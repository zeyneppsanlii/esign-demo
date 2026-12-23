# esign-demo

A small Node.js and TypeScript demo that signs a PDF with a **PAdES** signature, adds an **RFC 3161 timestamp**, and verifies both. A web application around it lets a user sign in, upload a signed PDF and read the result of the check (React panel, Express API, worker, PostgreSQL, Redis). A small Java program (`dss-validator/`) checks the same files a second time with the EU DSS library. The project shows how the pieces fit together (CMS envelope, `/ByteRange`, signed attributes, timestamp tokens), not to be used for real documents.

> **This is NOT a legally valid qualified electronic signature.**
> Under Turkish Law No. 5070, a qualified electronic signature requires a certificate issued by an authorized ESHS (certificate service provider). This project signs with a self-signed test certificate that it generates itself, so PDF readers and tools will say the certificate is not trusted. That warning is expected. Do not use this project for real contracts or real identities.

## What it does

| Level     | Meaning                                            | How to get it                          |
| --------- | -------------------------------------------------- | -------------------------------------- |
| PAdES-B-B | The PDF carries a signature                        | `sign` without TSA options             |
| PAdES-B-T | B-B plus a trusted time from a timestamp authority | `sign` with `--tsa-url` and `--tsa-ca` |

Verification checks that the document is unchanged since signing (digest matches), that the signature is mathematically valid, and, when a trusted CA is given, that the timestamp is valid.

```
sign:    PDF -> reserve signature space -> bytes covered by /ByteRange
             -> CMS signature (private key) -> [timestamp from TSA] -> signed PDF
verify:  signed PDF -> extract /ByteRange and CMS -> digest, signature, certificate
             binding -> [validate timestamp token against a trusted CA] -> report
```

## Requirements

- Node.js 22.18 or newer. The repository pins Node 24 in `.nvmrc`: run `nvm use` in the project folder (a new terminal window does not pick it up by itself).
- `openssl` (optional): used by the test suite for independent checks, and for the manual commands below.
- `pdfsig` from poppler (optional): `brew install poppler`.
- Java 21 and Maven (only for `dss-validator/`, see below).
- Docker (Docker Desktop on macOS): to run the whole application, or PostgreSQL and Redis for development.

Developed and tested on macOS. Other systems are untested.

## Run the whole application

Needs only Docker. Copy the example settings and set three values in `.env`: `POSTGRES_PASSWORD`, `REDIS_PASSWORD` and `JWT_SECRET` (32 or more random characters; `openssl rand -hex 32` prints a suitable one). Without `JWT_SECRET` the application starts but nobody can register.

```bash
cp .env.example .env
```

```bash
docker compose --profile app up -d --build --wait
```

Open http://127.0.0.1:8080, register with any e-mail address (nothing is sent) and upload a signed PDF. The panel is in Turkish. To get a signed PDF to upload, follow "Quick start" and "Usage" below (needs Node).

```bash
docker compose --profile app down
```

| Container           | What it does                                                                |
| ------------------- | --------------------------------------------------------------------------- |
| `panel`             | nginx: serves the built React app and passes `/api` on to the API           |
| `api`               | Accounts, uploads, records and `/verify`; no port of its own is published   |
| `worker`            | Verifies queued PDFs; same image as `api`, shares the upload folder with it |
| `migrate`           | Creates the database tables, then exits                                     |
| `postgres`, `redis` | Records and the job queue                                                   |

The application is reachable from your own computer only and speaks plain HTTP. It is a demo: do not put it on the internet and do not upload real documents.

## Quick start

```bash
nvm use && npm install
```

Create the test key, a sample PDF with fake content, and your `.env`:

```bash
cp .env.example .env
```

Open `.env` and set `KEY_PASSPHRASE` to a passphrase of your choice (12 or more characters). The passphrase is only ever read from this environment variable, never from a command-line option. `.env` is ignored by git.

```bash
npm run gen:cert && npm run gen:sample
```

This writes `certs/key.pem` (RSA 3072, encrypted with AES-256), `certs/cert.pem` (self-signed, SHA-256, valid for one year) and `samples/sample.pdf`. All three are ignored by git.

## Usage

All paths must stay inside the folder you run the commands from.

Sign (PAdES-B-B) and verify:

```bash
npm run sign -- --in samples/sample.pdf --out samples/signed.pdf --key certs/key.pem --cert certs/cert.pem
```

```bash
npm run verify -- --in samples/signed.pdf
```

Expected verification output (the self-signed line is normal):

```
File:        samples/signed.pdf
Signature:   VALID
  document unchanged ................... yes
  signature is valid ................... yes
  covers the whole file ................ yes
  certificate is bound ................. yes
  algorithms accepted (SHA-256, RSA) ... yes
Signer:      CN=TEST Signer - NOT A QUALIFIED CERTIFICATE, O=esign-demo (fake)
Certificate: self-signed, not trusted (expected for a test certificate)
Timestamp:   none
Result:      OK
```

Exit codes: `0` ok, `1` verification failed (changed document, bad signature or invalid timestamp), `2` error or wrong usage. An existing output file is never overwritten.

### Adding a timestamp (PAdES-B-T)

The timestamp needs a trusted CA certificate, which you download yourself and keep out of git. For the free public service [FreeTSA](https://freetsa.org):

```bash
curl -fsS -o certs/freetsa-ca.pem https://freetsa.org/files/cacert.pem
```

```bash
shasum -a 256 certs/freetsa-ca.pem
```

On 2026-12-02 the checksum was `2151b61137ffa86bf664691ba67e7da0b19f98c758e3d228d5d8ebf27e044438`, the value shown on freetsa.org. Compare it with the page yourself; the page is the only source for it.

```bash
npm run sign -- --in samples/sample.pdf --out samples/signed-bt.pdf --key certs/key.pem --cert certs/cert.pem --tsa-url https://freetsa.org/tsr --tsa-ca certs/freetsa-ca.pem
```

```bash
npm run verify -- --in samples/signed-bt.pdf --tsa-ca certs/freetsa-ca.pem
```

The timestamp line then reads `Timestamp:   VALID <time> (TSA: ...)`. Without `--tsa-ca`, verification reports `present, not checked` and still exits `0`. FreeTSA is a public, best-effort service (about one request per second per IP, no uptime promise).

## HTTP API

The Express service never signs: there is no key on the server. `/verify` needs no account and works on its own; the account and record endpoints are described in "Accounts, uploads and the worker". Documentation with a "Try it out" button is served by Swagger UI at `/docs`, and the OpenAPI document at `/openapi.json`.

```bash
npm run dev
```

For a production-style run use the built code:

```bash
npm run build && npm start
```

| Variable           | Meaning                                                                                                                   | Default     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `PORT`             | Port to listen on                                                                                                         | `3000`      |
| `HOST`             | IP address to listen on. Only this machine can reach the default; the Docker image sets `0.0.0.0`                         | `127.0.0.1` |
| `TRUST_PROXY_HOPS` | Number of proxies in front of the service (set it behind a proxy, otherwise the rate limit sees only the proxy's address) | not set     |

| Endpoint                         | What it does                                                                                                                     |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `GET /health`                    | `{"status":"ok"}`                                                                                                                |
| `POST /verify`                   | Body: the PDF, `Content-Type: application/pdf`. Answers `200` with the report; a changed document is a `200` with `valid: false` |
| `GET /docs`, `GET /openapi.json` | Swagger UI and the OpenAPI 3 document                                                                                            |

```bash
curl -s -X POST -H 'Content-Type: application/pdf' --data-binary @samples/signed.pdf http://localhost:3000/verify
```

Errors are JSON, `{"error":{"code":"...","message":"..."}}`: `400 invalid_input` (empty body, not a PDF, no or damaged signature), `413 payload_too_large` (over 10 MiB), `415 unsupported_media_type`, `429 rate_limited` (30 requests per minute per address on `/verify`), `404 not_found`, `500 internal_error` (no details are returned). Uploaded files are processed in memory and are not stored. A timestamp inside the PDF is reported as `present-not-checked`; the API has no trusted CA to check it against. The answer also says whether the signer certificate is within its validity period today (`certificate.validityWhenChecked`). This is a public demo: do not upload real documents.

### Run only the verify API with Docker

The last stage of the `Dockerfile` is the API image, usable on its own: a two-stage build on `node:24-slim` (the Node major in `.nvmrc`), production dependencies only, without `npm`, running as the unprivileged `node` user, with a health check on `/health`. It needs Docker, not Node, and no `.env`.

```bash
docker build -t esign-demo .
```

```bash
docker run --rm -p 127.0.0.1:3000:3000 --read-only --cap-drop ALL --security-opt no-new-privileges esign-demo
```

Then use the `curl` command and `http://localhost:3000/docs` above. Add `-e PORT=...` or `-e TRUST_PROXY_HOPS=1` to set the variables from the table.

- The image holds `dist/`, the production `node_modules` and `package.json`, nothing else: `.dockerignore` keeps keys, certificates, `.env`, samples, tests, the panel and `dss-validator/` out of the build. A test (`tests/docker-files.test.ts`) pins these rules.
- Without accounts the API writes nothing to disk, so `--read-only` works. The image is about 410 MB, most of it the Node base image.
- Checked on macOS (Docker Desktop 29.7) with the commands above: health, a valid, a changed and an unsigned PDF, wrong content type, an oversized body and the rate limit all answer as described. See "Image scan" for known vulnerabilities. Not checked: other platforms.
- The Java validator is not part of the image. Started like this, the API has `/verify` only, without accounts, so do not expose it to the internet. Rate-limit counters live in memory, so run one container.

## Accounts, uploads and the worker

For development, PostgreSQL and Redis run with `docker compose up -d --wait` (set `POSTGRES_PASSWORD` and `REDIS_PASSWORD` in `.env` first). `npm run db:migrate` applies the Prisma schema; `npm run test:db` runs the repository tests against a separate `esign_test` database. `npm test` needs no database. The uploaded PDF is never stored, and every record query is filtered by its owner.

With `POSTGRES_PASSWORD` and `JWT_SECRET` (32+ random characters) set, `npm run dev` also offers `POST /auth/register`, `POST /auth/login`, `GET /verifications` and `GET /verifications/{id}`; without them only `/verify` is served, as before. Run `npm run db:migrate` first. Accounts also need `REDIS_PASSWORD`.

`POST /verifications?fileName=contract.pdf` (body: the PDF, `Content-Type: application/pdf`) answers `202` with an id. A second process does the verification:

```bash
npm run worker
```

`GET /verifications/{id}` then shows `COMPLETED` with the report, or `FAILED` (not a signed PDF, or an error after 3 attempts).

- The PDF waits in a private temporary file (`UPLOAD_DIR`) and is deleted when the job ends. Only the record id and owner id go through Redis.
- If the queue cannot be reached within 5 seconds the upload answers `503` and nothing is kept.
- Known gap: if the worker is not running, or a process dies in the middle of an upload, the temporary file stays until it is processed or removed by hand. The API and the worker must see the same `UPLOAD_DIR`, which must be a directory only its owner can access (mode 700).
- Known gap: there is no limit on how many uploads one user can have waiting (only the request rate limit), so a stopped worker lets the disk fill.

- Passwords are 12 to 128 characters and stored as `argon2id` hashes.
- Login returns a 15 minute token (HS256; issuer, audience and expiry checked). There is no refresh or revocation: a stolen token works until it expires.
- A record of another user answers `404`, the same as a record that does not exist.
- The `audit_logs` table records who did what and when: registration, successful and failed login, upload, reading one record (also an attempt on a record that is not yours) and the result of the job. It holds user and record ids only: no e-mail, password, token, file name or IP address. The change and its audit row are written in one transaction. There is no endpoint to read it.
- Known gap: the audit log is not tamper proof (the application's database user can change it), listing records and requests without a valid token are not logged, and old rows are never removed.
- Register and login allow 10 requests per minute per address; reading records (list and detail together) 60 per minute, so reads cannot be used to fill the audit log.
- Known gap: if the audit log cannot be written while a job finishes (database permission, disk, missing migration), the change is rolled back, the temporary file is still deleted and the record stays `QUEUED`.
- Known gap: there is no e-mail verification, so registration answers `409` for a taken address, which reveals that it is registered.

## Web panel

`panel/` is a separate React package (Vite, Formik, TanStack Query, React Router). It has registration and sign-in, upload by button or drag and drop, the list of your records and the result of each check. It never claims more than was checked: the signer's identity, revocation and the timestamp are shown as not checked. The look and its rules are in [panel/DESIGN.md](panel/DESIGN.md).

For development, start the API (`npm run dev`) and the worker (`npm run worker`), then:

```bash
cd panel && npm install && npm run dev
```

The panel is then at http://localhost:5173 and passes `/api` to port 3000. The token is kept in memory only, so reloading the page signs you out.

## How it works

**Signing (PAdES).** The PDF gets an empty signature field whose `/Contents` is a 32 KiB placeholder, because the size must be fixed before hashing and a timestamp token has to fit later. `/ByteRange` lists the two parts of the file that surround `/Contents`. The signature is a detached CMS `SignedData` with `/SubFilter /ETSI.CAdES.detached`. Its signed attributes are content-type, message-digest (the SHA-256 of the `/ByteRange` bytes) and ESS signing-certificate-v2. PAdES forbids the CMS signing-time attribute, so the claimed time lives in `/M`. The private key signs the DER encoding of those attributes, not the PDF itself; the PDF is protected through the digest inside them.

**Timestamp (RFC 3161).** The SHA-256 of the signature value goes into a `TimeStampReq` with a random 63-bit nonce. The server's `TimeStampToken` is validated (status, imprint, nonce, token signature, TSA certificate usage, chain to the pinned CA, `genTime`) and then stored as an unsigned attribute, so the signature itself stays valid.

**Verification.** The same steps in reverse: re-read `/ByteRange`, recompute the digest, check the RSA signature over the signed attributes, and check that the certificate hash matches the signing-certificate-v2 attribute.

More detail and the research behind these choices are in [docs/notes.md](docs/notes.md).

## Architecture

```
src/
  signing/        PDF placeholder, CMS envelope, credentials
  timestamp/      request, HTTP adapter, token reader and checks, provider
  verification/   signature extractor, CMS reader, checks, report
  cli/            thin controller: parsing, safe files, glue, text report
  api/            thin controller: Express app, routes, OpenAPI document, server
  auth/           registration, login, password hashing, tokens
  database/       Prisma repositories, including the audit log
  queue/          BullMQ queue and worker adapters
  jobs/           what a verification job does
  storage/        the temporary upload folder
  worker/         the worker process
  shared.*.ts     shared types, guards, constants, OIDs, hashing
prisma/           database schema and migrations
panel/            React panel, its tests, Playwright tests and nginx image
scripts/          test key, certificate and sample PDF generation
tests/            Jest suites, plus helpers (OpenSSL-based test TSA, local TSA server)
dss-validator/    separate Java program: validates signed PDFs with EU DSS (no signing, no HTTP)
Dockerfile        images of the API, the worker and the migration step
compose.yaml      PostgreSQL, Redis and, with the `app` profile, the whole application
```

- Signing, timestamp and verification are separate modules that never import each other (an ESLint rule enforces it). The CLI connects them, so adding a trust chain, B-LT or a workflow later means changing the glue, not the modules.
- Layers: the CLI and the API only handle input and output; business logic stays in the modules; file, network and PDF-library access sit in small adapter files.
- Code standards, enforced by ESLint: types only in `*.types.ts` files, one parameter object for multi-argument functions, branded types for secrets and PDFs, no `any`, no type assertions, no `try/catch` in business logic, no magic numbers or inline fixed strings, no comments.
- Libraries: `@signpdf/signpdf` and `@signpdf/placeholder-pdf-lib` (placeholder and `/ByteRange` handling), `pkijs` and `asn1js` (CMS and RFC 3161 structures), `pdf-lib`, `node:crypto` (hashing, signing, randomness), `express`, `helmet`, `express-rate-limit` and `swagger-ui-express` (API only). `node-forge` is used only to generate the test certificate. The ready-made `@signpdf/signer-p12` is not used because its output does not meet PAdES baseline rules (it adds `signing-time` and lacks signing-certificate-v2).

## Security measures

| Rule                           | How it is applied                                                                                                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No keys or certificates in git | `.gitignore` covers `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.crt`, `certs/`, `.env`; a test checks the git index                                                                          |
| No secrets in output           | The passphrase is read from `KEY_PASSPHRASE` only; there is no CLI option for it. Errors print only `error.message`; tests check that no scenario prints the passphrase or PEM key text |
| Input validation               | A PDF is recognised by the `%PDF-` header, not its name; PDFs over 10 MiB, keys or certificates over 64 KiB are refused                                                                 |
| Path traversal                 | Every path must resolve inside the working directory; `..`, outside absolute paths, null bytes and symlinks that leave the folder are rejected                                          |
| No overwriting                 | An existing output file is refused, and this is checked before any network call                                                                                                         |
| Timestamp trust                | Status, SHA-256 imprint, nonce, token signature, critical `timeStamping` key usage, chain to a pinned CA, `genTime` in range                                                            |
| Timestamp transport            | HTTPS only (plain HTTP only for loopback test servers), no credentials in the URL, no redirects, 10 s timeout, 32 KiB response limit, content-type check                                |
| Algorithms                     | SHA-256 or stronger; no SHA-1 anywhere in `src` or `scripts` (a test scans for it). Signatures with other digest algorithms are rejected                                                |
| Randomness                     | `node:crypto` only; a test scans for `Math.random`                                                                                                                                      |
| Passwords and tokens           | `argon2id` hashes; 15 minute tokens with issuer, audience and expiry checked; the panel keeps the token in memory only                                                                  |
| Own records only               | Every record query is filtered by its owner; another user's record answers `404`, checked in the database and browser tests                                                             |
| Uploads                        | The PDF is never kept: a private temporary file until the job ends, then only its SHA-256, size and report                                                                              |
| Browser headers                | nginx sends a content policy that allows only the panel's own origin, plus `nosniff` and `no-referrer`                                                                                  |
| Containers                     | Read only, no Linux capabilities, `no-new-privileges`, unprivileged users; only the panel's port is published, on `127.0.0.1`                                                           |
| Fail closed                    | A timestamp that fails validation stops signing; no output file is written                                                                                                              |

## Verification done outside our own code

- `openssl cms -verify -cades` accepts the signed PDFs and rejects a changed byte; the test suite runs this on every build.
- `openssl ts -verify -token_in` accepts the timestamp token, locally and against freetsa.org.
- The test suite uses a real RFC 3161 server built with `openssl ts -reply` (RSA and ECDSA keys) behind a local HTTP server that can replay, reject, fail, mislabel, oversize or hang.
- `pdfsig` (poppler 26.11.0) reports `Signature is Valid.` for the B-B and the B-T files and `Digest Mismatch.` after one byte of the document is changed. It prints `Certificate issuer is unknown.` for the self-signed certificate, which is expected. It does not show or check the timestamp. On the author's machine it also printed `NSS_Init failed: security library: bad database.` before the result; the signature verdict was unaffected.

## Second opinion with EU DSS (Java)

`dss-validator/` is a command line program that validates our signed PDFs with the EU's [DSS](https://github.com/esig/dss) library (6.5.1), as a check independent of our Node code. It only validates: no signing, no HTTP, it works offline (no EU trusted lists, no revocation lookups), and it does not call or change the Node code.

It needs Java 21 and Maven, and the files produced by the Node steps above (`samples/signed.pdf`, `samples/signed-bt.pdf`, `samples/sample.pdf`, `certs/cert.pem`, `certs/freetsa-ca.pem`). From the project folder:

```bash
dss-validator/run.sh --in samples/signed.pdf --trust-cert certs/cert.pem
```

```bash
dss-validator/run.sh --in samples/signed-bt.pdf --trust-cert certs/cert.pem --tsa-ca certs/freetsa-ca.pem
```

```bash
cd dss-validator && JAVA_HOME=$(/usr/libexec/java_home -v 21) mvn test
```

- Same rules as the Node CLI: the PDF is detected by its `%PDF-` header, size-limited, and every path must stay inside the current directory. Exit code `0` valid, `1` invalid or changed, `2` bad input or no signature.
- A timestamp is checked only when `--tsa-ca` is given; without it the report says `present, not checked`.
- `run.sh` is macOS only (it finds Java with `/usr/libexec/java_home`).

Results on the same files (checked 2026-12-17):

| File                              | Node `verify`   | Java (DSS)      | `pdfsig`           |
| --------------------------------- | --------------- | --------------- | ------------------ |
| `signed.pdf` (B-B)                | valid, exit 0   | valid, exit 0   | Signature is Valid |
| `signed-bt.pdf` (B-T)             | valid, exit 0   | valid, exit 0   | Signature is Valid |
| unsigned PDF                      | exit 2          | exit 2          | no signature       |
| `signed.pdf`, one byte changed    | invalid, exit 1 | invalid, exit 1 | Digest Mismatch    |
| `signed-bt.pdf`, one byte changed | invalid, exit 1 | invalid, exit 1 | Digest Mismatch    |

Node and DSS print the same timestamp time (`2026-12-17T15:26:45.519Z`). One difference in the report, not in the verdict: for a changed document Node shows `document unchanged: NO` and `signature is valid: yes` (two separate checks), while DSS folds both into one answer and shows `NO` for both. DSS also keeps one pool of trusted certificates, so the `--tsa-ca` certificate is trusted for the signer chain too; Node uses `--tsa-ca` only for the timestamp.

## Development

```bash
npm test
```

```bash
npm run lint && npm run typecheck && npm run build
```

These need no database. With PostgreSQL and Redis running (`docker compose up -d --wait`):

```bash
npm run test:db
```

The panel has its own tests (`cd panel`): `npm test` (components, no server), `npm run typecheck`, and the end-to-end tests, which start the API, the worker and the panel themselves and drive a real browser. Those need the root `.env`, ports 3000 and 5173 free, and once `npx playwright install chromium`.

```bash
cd panel && npm run test:e2e
```

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), enforced by a `commit-msg` hook (`husky` and `commitlint`); `npm install` activates it. The hook only runs on your machine.

### Branches and releases

| Branch        | Contains                     | Receives changes from             |
| ------------- | ---------------------------- | --------------------------------- |
| `development` | Work in progress             | short-lived `feature/*` branches  |
| `staging`     | The next release, under test | `development`                     |
| `main`        | Releasable versions and tags | `staging`, or a `hotfix/*` branch |

Releases are tagged `vMAJOR.MINOR.PATCH` on `main`. A `hotfix/*` branch starts from `main`, is merged back into `main`, and is then carried into `staging` and `development`. There is no staging server and nothing is deployed yet; the branches are not protected on GitHub. A local `pre-commit` hook (`husky`) refuses commits made directly on `main` or `staging`; it can be skipped on purpose with `git commit --no-verify` and does not replace server side protection.

## npm audit (2026-12-24)

- `npm audit --omit=dev` (what runs): **0 vulnerabilities**. Prisma 7.10.1 pulls in older `effect` and `mysql2` versions with high severity advisories (GHSA-7589-6fvf-x4pw, GHSA-f763-mv98-7rv9); `overrides` in `package.json` raise them to fixed versions. npm's own fix is Prisma 8, a new major version.
- `npm audit` (including development tools): **18 moderate**, all in one chain under `jest` (`glob`, `minimatch` and the Jest packages that use them): GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4. They affect the test runner only. npm's suggested fix downgrades Jest to 30.4.2, so it was not applied.
- `panel/`: **0 vulnerabilities**, with and without development tools.
- An earlier option, `@signpdf/placeholder-plain`, was replaced by `@signpdf/placeholder-pdf-lib` because it pulled in `pdfkit` and `crypto-js` with 4 critical advisories and no fix.

## Image scan (2026-12-24)

Checked with [Trivy](https://trivy.dev) 0.77.0 (`brew install trivy`):

```bash
trivy image --scanners vuln esign-demo:compose
```

| Image                              | Critical | High | Note                                                               |
| ---------------------------------- | -------- | ---- | ------------------------------------------------------------------ |
| `esign-demo:panel`                 | 0        | 0    |                                                                    |
| `esign-demo:compose` and `migrate` | 1        | 11   | Debian 12 packages of the Node base image; no fix available yet    |
| `postgres:17-alpine`               | 1        | 32   | Official image; fixes exist upstream but it does not ship them yet |
| `redis:8-alpine`                   | 0        | 9    | Official image; same                                               |

To get there, `npm` was removed from the images that run, and the panel image updates nginx and the Alpine packages of its base image. PostgreSQL and Redis are used as published. A finding does not by itself mean the flaw can be used here, and results change daily: scan again before relying on them.

## Java dependency audit (2026-12-17)

`dss-validator/` has 46 runtime libraries (EU DSS 6.5.1 and what it pulls in). Checked with [OSV-Scanner](https://google.github.io/osv-scanner/) 2.7.1 (`brew install osv-scanner`): **0 known vulnerabilities**. Test-only libraries are not included. To repeat it, build a CycloneDX SBOM (a standard list of all libraries) with Maven and scan it:

```bash
cd dss-validator && JAVA_HOME=$(/usr/libexec/java_home -v 21) mvn org.cyclonedx:cyclonedx-maven-plugin:2.9.3:makeBom -DincludeTestScope=false -DoutputFormat=json -DoutputName=bom
```

```bash
cp dss-validator/target/bom.json /tmp/bom.cdx.json && osv-scanner scan source -S /tmp/bom.cdx.json
```

Scanning `pom.xml` directly is not enough: OSV-Scanner then reads only the 7 direct libraries, not the ones DSS brings in. Sanity check: the same command on a list with `log4j-core 2.14.1` reports 8 known vulnerabilities, so a clean result is a real result.

## Limitations

- The signing certificate is self-signed and generated by this project; there is no trust chain for the signer. This is not a qualified electronic signature (see the notice at the top).
- Timestamps come from a public, best-effort service without a service level agreement. The CA fingerprint for FreeTSA is only as trustworthy as freetsa.org itself (trust on first use).
- Test PDFs contain fake content. No real identities, national ID numbers or certificates are used.

## Known gaps

- The signer certificate's validity period is only compared with the current time (`certificate.validityWhenChecked` in the API, a warning in the panel) and does not change `valid`. Whether it was valid when the document was signed is not proven; the CLI does not show this yet.
- No revocation checking (CRL or OCSP) for the signer or the TSA, and no long-term validation (PAdES-B-LT, B-LTA, which need the PDF's Document Security Store, also called DSS). The Java validator also runs offline, without EU trusted lists or revocation lookups.
- One signature per PDF. Signing an already signed PDF is refused, because `pdf-lib` rewrites the whole file.
- Signer keys must be RSA. Timestamp tokens may use RSA or ECDSA.
- The signature field is invisible (zero-size widget); no visible stamp is drawn.
- The ESS v1 `signingCertificate` attribute used by FreeTSA (SHA-1 certificate hash) is accepted by presence only, because this project does not compute SHA-1. The TSA certificate is still found by issuer and serial and must chain to the pinned CA.
- The timestamp time is checked against the TSA certificate's validity, not against the signer certificate's validity, and only the TSA certificate (not the CA) is checked for validity at that time.
- The CLI only reads and writes inside the current working directory.
- The server does not check timestamps, so results say `present-not-checked`.
- `/verify` needs no account. Rate-limit counters live in memory (one instance) and count per IP address.
- No HTTPS, no e-mail verification, no password reset, no deletion of accounts or records.
- Reloading the panel signs you out.
- After the API container is recreated on its own, restart the panel container (nginx looks the address up once).

## License

[MIT](LICENSE). The project is a demo; the license says nothing about legal validity of signatures (see the notice at the top).

## References

- RFC 5652 (CMS), RFC 5035 (ESS signing-certificate-v2), RFC 3161 (timestamp protocol)
- ETSI EN 319 142-1 (PAdES baseline signatures)
- [FreeTSA](https://freetsa.org)
