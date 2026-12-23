---
name: adim-bitir
description: Close a finished work step in esign-demo: checks, notes entry, commit message suggestion and a short summary. Use when a step is done.
---

Run from the project root. Never run a git command that writes (commit, push, add, rm, switch, merge, tag).

1. `git branch --show-current` and `git status --short`. If the branch is `main` or `staging`, say so and suggest a `feature/*` name.
2. Run, with short output:
   - `source ~/.nvm/nvm.sh && nvm use`
   - `npm test`
   - `npm run lint`
   - `npm run typecheck`
   - `npm run build`
3. Only if files under `dss-validator/` changed: `cd dss-validator && JAVA_HOME=$(/usr/libexec/java_home -v 21) mvn -q test`.
4. If a check fails, fix it, run all checks again and say what failed.
5. Append a dated entry to `docs/notes.md`: what was done, why, what was verified, what was not.
6. If the step touched login, records, uploads, queues or the panel, suggest running the `security-reviewer` agent.
7. Answer in Turkish, at most 5 lines: what we did and why, check results, what is not verified, and a Conventional Commits message in English without a Co-Authored-By line.
