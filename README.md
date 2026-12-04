# Claude Code changelog entries over time

This is a chart of the number of Claude Code changelog entries over time: <https://david-crespo.github.io/cc-velocity/>. It plots entries per day alongside hand-edited vertical lines for Claude model releases.

A GitHub Actions workflow runs `update.ts` twice a day, commits `data.json` if it changed, and deploys to GitHub Pages. The deployed `data.json` has an extra `fetched` field with the time of the run that deployed it, which the page shows in the reader's local time. To update locally (Node 24 or later, no credentials):

```sh
./update.ts
```

For each version newer than the last one in `data.json`, `update.ts` records the top-level `- ` bullet count under `## <version>` in [CHANGELOG.md](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md) on `main` and the UTC date of the first commit with that heading. Later edits to older versions are not picked up.

The changelog commit is usually a few hours after the npm publish, so late-day UTC releases are dated the next day. Sometimes the gap is longer: 2.0.76 went to npm on 2025-12-22 and into the changelog on 2026-01-07. Versions before 0.2.72 have npm publish dates because their headings were added days or weeks later. 0.2.21, 0.2.26, and 0.2.63 have changelog headings but are not on npm and are omitted.
