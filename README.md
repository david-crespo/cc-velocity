# Claude Code changelog entries over time

`index.html` charts the number of changelog entries per day. It reads `data.json`, which has two lists:

- `versions`: one `{version, date, entries}` object per release, oldest first.
- `models`: `{date, model, family, url}` objects for Claude model releases, drawn as vertical lines and edited by hand.

## Adding new releases

A GitHub Actions workflow (`.github/workflows/update.yml`) runs once a day, on every push to `main`, and on demand from the Actions tab or with `gh workflow run update.yml`. It runs `update.ts`, then commits and pushes `data.json` if it changed.

Each run ends by deploying `index.html` and `data.json` to GitHub Pages at <https://david-crespo.github.io/cc-velocity/>. Nothing else in the repo is published. The deploy happens in the same workflow run because a commit pushed with the workflow's `GITHUB_TOKEN` does not start a Pages build or another workflow run.

To update a local checkout by hand:

```sh
./update.ts
```

The script runs under `deno` with no credentials. It appends every version newer than the last one in `data.json` and prints what it added.

For each new version it records:

- `entries`: the number of top-level `- ` bullets under the version's `## <version>` heading in [CHANGELOG.md](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md) on `main`.
- `date`: the UTC date of the first commit whose `CHANGELOG.md` has that heading.

The changelog commit usually lands a few hours after the npm publish, so a release published late in the day (UTC) is dated the next day. Sometimes the gap is longer: 2.0.76 went to npm on 2025-12-22 and into the changelog on 2026-01-07.

Commit history comes from GitHub's unauthenticated REST API (60 requests an hour per IP address, one request per 100 commits). Each commit's `CHANGELOG.md` is fetched from `raw.githubusercontent.com`, which does not count against that limit.

## Limits

- Versions before 0.2.72 have npm publish dates, because their changelog headings were added days or weeks after release. 0.2.21, 0.2.26, and 0.2.63 have changelog headings but are not on npm and are not in `data.json`.
- `update.ts` only processes versions newer than the last one in `data.json`. Existing dates and omitted versions stay as they are, and later edits to an older version's bullets are not picked up.
