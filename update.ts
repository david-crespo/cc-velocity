#!/usr/bin/env node

// Appends Claude Code releases newer than the last one in data.json. See README.md.

import { readFileSync, writeFileSync } from "node:fs"

const REPO = "anthropics/claude-code"
const FILE = "CHANGELOG.md"
const DATA = `${import.meta.dirname}/data.json`

type Version = { version: string; date: string; entries: number }

// Unauthenticated API requests are limited per IP address, and Actions runners
// share theirs, so the workflow passes its token. Locally it works without one.
const token = process.env.GITHUB_TOKEN

async function get(url: string): Promise<Response> {
  const auth = token && url.startsWith("https://api.github.com/")
  const res = await fetch(url, auth ? { headers: { Authorization: `Bearer ${token}` } } : {})
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${url}`)
  return res
}

const changelogAt = (ref: string) =>
  get(`https://raw.githubusercontent.com/${REPO}/${ref}/${FILE}`).then((r) => r.text())

/** Top-level bullets under each `## <version>` heading */
function countEntries(changelog: string): Map<string, number> {
  const counts = new Map<string, number>()
  let version: string | undefined
  for (const line of changelog.split("\n")) {
    const heading = line.match(/^## (\d+\.\d+\.\d+)\s*$/)
    if (heading) counts.set((version = heading[1]), 0)
    else if (version && line.startsWith("- ")) counts.set(version, counts.get(version)! + 1)
  }
  return counts
}

function compare(a: string, b: string): number {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number))
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}

/** Commits that touched the changelog on or after `since`, oldest first */
async function commitsSince(since: string): Promise<{ sha: string; date: string }[]> {
  const commits = []
  for (let page = 1; ; page++) {
    const url =
      `https://api.github.com/repos/${REPO}/commits?path=${FILE}&since=${since}T00:00:00Z&per_page=100&page=${page}`
    const batch: any[] = await (await get(url)).json()
    commits.push(...batch.map((c) => ({ sha: c.sha, date: c.commit.committer.date.slice(0, 10) })))
    if (batch.length < 100) return commits.reverse()
  }
}

const data: { versions: Version[] } = JSON.parse(readFileSync(DATA, "utf8"))
const last = data.versions.at(-1)!
const counts = countEntries(await changelogAt("main"))
const missing = new Set([...counts.keys()].filter((v) => compare(v, last.version) > 0))

// A version's date is the UTC date of the first commit whose changelog has its heading
const dates = new Map<string, string>()
const commits = await commitsSince(last.date)
for (let i = 0; i < commits.length && dates.size < missing.size; i += 8) {
  const batch = commits.slice(i, i + 8)
  const changelogs = await Promise.all(batch.map((c) => changelogAt(c.sha)))
  for (const [j, changelog] of changelogs.entries()) {
    for (const v of countEntries(changelog).keys()) {
      if (missing.has(v) && !dates.has(v)) dates.set(v, batch[j].date)
    }
  }
}

const added = [...missing]
  .sort(compare)
  .map((version) => ({ version, date: dates.get(version), entries: counts.get(version)! }))
const undated = added.filter((v) => !v.date)
if (undated.length) {
  throw new Error(`no commit since ${last.date} has a heading for ${undated.map((v) => v.version).join(", ")}`)
}

if (added.length) {
  data.versions.push(...(added as Version[]))
  writeFileSync(DATA, JSON.stringify(data))
}
for (const v of added) console.log(`${v.version}  ${v.date}  ${v.entries} entries`)
console.log(added.length ? `Added ${added.length} versions.` : `Nothing newer than ${last.version}.`)
