## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## GitHub workflow

1. **Connect to GitHub.** Prefer the GitHub MCP when it is available; otherwise use GitHub CLI (`gh`) from the WSL project terminal. Verify authentication and the repository before making changes. Never ask for, print, or commit access tokens. If authentication is unavailable, ask the user to sign in rather than pretending an issue or PR was created.
2. **Read the requirements first.** Read `docs/PRD.md`, `docs/TSD.md`, the selected GitHub issue (including its comments, labels, and acceptance criteria), and any relevant Astro guide before implementation. PRD acceptance criteria are authoritative. Future design references are visual inspiration unless the PRD is explicitly updated.
3. **Select and assign an issue.** Work from an open, unassigned issue unless the user specifies otherwise. Check dependencies and file overlap, then assign it to yourself when permitted (for example, `gh issue edit <number> --add-assignee @me`). If it cannot be assigned, report that instead of claiming assignment succeeded.
4. **Isolate the work.** Use one issue per branch, named `issue/<number>-<short-description>`. Do not work directly on `main`. Parallelize only when file ownership and shared interfaces are clear; use separate branches/worktrees for concurrent work and coordinate overlapping files.
5. **Implement only the selected issue.** Meet every UAC/acceptance criterion, follow existing patterns and the TSD, and avoid unrelated changes or scope expansion. Preserve user changes. Update documentation/tests when they are part of the issue.
6. **Validate before opening a PR.** Run the relevant checks and `bun run build`; run the closest available tests and manually check responsive/accessibility behavior for UI changes. Use `bun install --frozen-lockfile` when dependencies need installing. Report commands and failures accurately; do not claim checks passed if they were not run.
7. **Commit and open a PR.** Commit only files for the selected issue on its branch, push that branch, and open a PR against `main`. Include `Closes #<issue-number>` in the PR description so GitHub links and closes the issue after merge. Summarize changes, acceptance criteria covered, tests, and any screenshots or performance checks relevant to UI work. Never force-push or include unrelated user changes.
8. **Run a review loop.** Review the PR diff and all review comments/threads. For each actionable comment, either make the requested fix and rerun relevant checks, or reply with a concise technical rationale and evidence. Push follow-up commits to the same branch, request/re-run review as appropriate, and repeat until checks pass and no actionable review threads remain. Do not mark a thread resolved until its concern is addressed. Report unresolved disagreements to the user.
9. **Leave merging to the user.** Do not merge the PR, close the issue manually, or delete its branch. Once review and checks are complete, report the PR as ready and wait for the user to merge it manually.
