# E-Signature Mini Project (PAdES + RFC 3161)

## Purpose
A small educational project in Node.js and TypeScript that signs a PDF with a PAdES signature, adds an RFC 3161 timestamp, and verifies the signature. It will be shown on GitHub to a hiring team.
This project is NOT a legally valid qualified electronic signature. Under Turkish Law No. 5070, a qualified e-signature requires a certificate issued by an authorized ESHS (certificate service provider). State this clearly in the README.

## Scope (keep the boundary)
- In scope: test certificate generation, PDF signing (PAdES-B-B), timestamp (PAdES-B-T), signature verification, CLI, tests, README.
- Out of scope: real identities or certificates, KEP, PKCS#11, USB tokens, HSM, signing on the server (the server holds no private key).
- The verify-only Express API (upload size limit and validation) exists since v1.0.0.
- Ask me before adding any new feature.
- Added for v1.1.0: `dss-validator/`, a small Java command line program that validates our signed PDFs with EU DSS, as an independent check. It validates only (no signing, no HTTP), works offline (no EU trusted lists, no online revocation), and does not change or call the Node.js code.
- `panel/` is a separate package (React, Vite, Vitest) with its own `package.json`; the coding standards below apply to it too. Read `panel/DESIGN.md` before any interface work.
- Added for v2.0.0 (approved 2026-12-23): PostgreSQL 17 with Prisma, BullMQ with Redis, e-mail and password login with `argon2id` and short-lived JWT, verification jobs, audit log, a React panel in `panel/`, Docker Compose. The uploaded PDF is never stored, only its SHA-256, size and report. Every record query is filtered by its owner. OAuth, MFA, passkeys, payments and Kubernetes stay out of scope. The existing `POST /verify` keeps working.

## Tech
- Node.js 20+, TypeScript (strict), ESM.
- Signing: @signpdf/* packages and node-forge. Verify current versions and APIs from official docs; do not write from memory.
- Tests: Jest. Lint and format: ESLint, Prettier.
- `dss-validator/` only: Java 21 (`JAVA_HOME=$(/usr/libexec/java_home -v 21)`), Maven, EU DSS, JUnit. Verify DSS versions and APIs from the official docs and javadoc. The security rules below apply; no comments in code; no magic values. Test PDFs and certificates are generated locally and never committed.

## Architecture
- Signing, timestamping and verification are separate modules. They must not call each other directly; shared types live in a separate file. Adding a trust chain, B-LT or a workflow later must be easy.
- The CLI is a thin layer; business logic stays in the modules.

## Expected verification result
- Because we use a self-signed certificate, a "certificate not trusted" warning in PDF readers and pdfsig is NORMAL. Do not treat it as a bug and do not try to fix it.
- What actually matters: the document is unchanged since signing (digest matches), the signature is mathematically valid, and the timestamp is valid.

## Security rules (non-negotiable)
- Private keys and certificate files (.pem, .p12, .key, .pfx) are never committed. Add them to .gitignore before the first commit. The repo contains only the script that generates keys.
- Never log keys or passwords, and never put them in error messages. Read passwords from environment variables. The repo has a .env.example, never a .env.
- No real personal data, no real national ID numbers, no real certificates. Test PDFs contain fake content.
- Input validation: detect a PDF by the "%PDF-" header, not the file extension; enforce a size limit; prevent path traversal in file paths.
- Timestamp: validate the TSA response (messageImprint matches SHA-256, nonce, status code). Use an HTTPS endpoint if possible. Add timeouts and error handling. Never trust the TSA response blindly.
- Hash algorithm is SHA-256 or stronger. No SHA-1.
- Use node:crypto for randomness, never Math.random.
- Run npm audit and write the result in the README.

## Working style
- Make a plan first; do not write code without my approval.
- Do one step at a time. When it is done, run the tests and stop. NEVER run git commit, git push or any git write command. I will commit myself. Tell me when a step is ready to commit and suggest a short English commit message.
- Keep answers short. After each step give at most a 5-line summary and do not repeat the same explanation.
- Keep command and test output short (e.g. jest --silent). Do not print long logs as they are.
- Write research notes to docs/notes.md. In later steps, read the notes instead of researching the same topic again.
- Work in small steps: test first (red), then code (green).
- At each step explain "what we did and why" in one or two sentences. I want to learn the mechanism (PAdES, CMS, ByteRange, RFC 3161) so I can explain it in an interview.
- Do not make things up. If unsure, say so and check the source.
- Verification: validate the produced PDF independently with a tool outside our own code (pdfsig or openssl). Do not rely only on our own code saying "valid".
- Suggested commit messages are in English, small and meaningful, and follow Conventional Commits (`type(scope): subject`; enforced by a commit-msg hook with commitlint). Do not add Co-Authored-By lines.

## Branches and releases
- Flow: `feature/*` -> `development` -> `staging` -> `main`. Day-to-day work never happens directly on `main` or `staging`.
- Releases are tagged `vMAJOR.MINOR.PATCH` on `main`; the version in `package.json` (and `API_VERSION` for API changes) matches the tag.
- Urgent fixes to a release: `hotfix/*` from `main`, merged into `main`, then carried into `staging` and `development`.
- The owner runs all git write commands, including branching and merging. At the start of a step, check the current branch and say so if it is `main` or `staging`.

## Coding standards
- Types: `interface`/`type` declarations live only in `*.types.ts` files (ESLint enforces it). Shared types: `src/shared.types.ts`.
- Layers: CLI and the Express routes are the controller layer (input handling only). Database and Redis access sit in adapter files, like files and network. `src/signing`, `src/timestamp`, `src/verification` hold the business logic. Files, network and PDF library access sit in separate adapter files. Business logic does not read files or call HTTP directly.
- Functions with more than one argument take one typed parameter object (`fn({ pdf, credentials })`).
- No primitive obsession: use branded types (`Passphrase`, `PdfBytes`, ...) created by the guards in `src/shared.guards.ts`.
- No `any`, no type assertions (`as`) in `src` and `scripts`; narrow with type guards, `instanceof` and `in`.
- No `try/catch` in business logic; let errors bubble up. The only exception is `src/signing/credentials.ts`, which replaces the cryptic OpenSSL message and keeps the original as `cause`.
- No magic values: numbers and fixed strings are named constants in `*.constants.ts` files (`src/shared.oids.ts` for OIDs); ESLint enforces it in `src` and `scripts`. Tests that pin a value against the library's own output live in `tests/signing-constants.test.ts`.
- No comments in code.

## README requirements
- Write the README in English.
- Contents: how to run, short architecture overview, security measures taken, limitations (self-signed certificate, not a qualified e-signature, public TSA), known gaps.

## Commands
Run Node commands with Node 24 (`source ~/.nvm/nvm.sh && nvm use`). Run everything from the project root.
- Node: `npm test`, `npm run test:db` (needs `docker compose up -d --wait`), `npm run db:migrate`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run gen:cert`, `npm run gen:sample`, `npm run sign -- --in <pdf> --out <pdf> --key <pem> --cert <pem> [--tsa-url <url> --tsa-ca <pem>]`, `npm run verify -- --in <pdf> [--tsa-ca <pem>]`, `npm run dev` (API).
- Panel (`panel/`, install with `npm install` there first): `npm run dev` (port 5173, sends `/api` to the API on 3000), `npm test`, `npm run typecheck`, `npm run build`, `npm run test:e2e` (Playwright; needs `docker compose up -d --wait`, the root `.env`, ports 3000 and 5173 free; once: `npx playwright install chromium`). Lint and format run from the project root.
- Java (`dss-validator/`): tests `cd dss-validator && JAVA_HOME=$(/usr/libexec/java_home -v 21) mvn test` (needs `samples/` and `certs/` made by the Node steps); validate `dss-validator/run.sh --in <pdf> --trust-cert <pem> [--tsa-ca <pem>]`.
- Docker (verify API only; needs Docker Desktop running): `docker build -t esign-demo .`, then `docker run --rm -p 127.0.0.1:3000:3000 --read-only --cap-drop ALL --security-opt no-new-privileges esign-demo`. The rules of the image are pinned by `tests/docker-files.test.ts` (part of `npm test`).
- Whole app in containers (panel on http://127.0.0.1:8080; postgres, redis, migrate, api, worker): `docker compose --profile app up -d --build --wait`; the plain `docker compose up -d --wait` still starts only postgres and redis. The containers use Redis database 2.
- Java dependency audit: see "Java dependency audit" in the README.
