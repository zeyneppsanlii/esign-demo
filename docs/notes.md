# Research notes (2026-12-01)

Read this before researching again. Findings come from npm metadata and published source unless marked **unverified**. Nothing here has been executed yet.

## Versions

| Package | Latest | Note |
|---|---|---|
| @signpdf/{signpdf,signer-p12,placeholder-plain,placeholder-pdf-lib,utils} | 4.1.0 | **4.x requires Node >=22**. 3.4.0 declares >=12 |
| node-forge | 1.4.4 | signer-p12 peer: ^1.3.3 |
| @types/node-forge | 1.3.14 | |
| pkijs / asn1js | 4.0.1 / 4.1.0 | Node ^20.19 or >=22.12 |
| pdf-lib | 1.17.1 | last release 2022 |
| typescript | 7.0.2 | **Do not use**: typescript-eslint 8.74 needs <6.1, ts-jest 29.4 needs <7. Use 6.0.3 |
| jest / @swc/jest / ts-jest | 30.5.2 / 0.2.39 / 29.4.15 | |
| eslint / typescript-eslint / prettier | 10.16.0 / 8.74.0 / 3.10.1 | |
| commander | 15.1.0 | Node >=22.12 (`node:util` parseArgs is enough) |
| express / multer | 5.3.0 / 2.5.0 | optional step only |

npm bulk advisory query for node-forge, pdf-lib, @signpdf/signpdf, pkijs: no advisories (re-run `npm audit` after install).

Local machine: Node 20.19.6 (nvm), OpenSSL 3.6.0, Homebrew present, **pdfsig not installed** (`brew install poppler`).

## @signpdf API

- `await signpdf.sign(pdfBuffer, signer, signingTime?)`. `Signer` (from @signpdf/utils) is an abstract class: `sign(contentWithoutContents: Buffer): Promise<Buffer>` returns DER CMS. **A custom Signer is the extension point.**
- `sign()` fills /ByteRange, removes the `<...>` of /Contents, calls the signer, throws `Signature exceeds placeholder length` if `raw.length*2 > hexChars`, pads with zeros.
- `plainAddPlaceholder({pdfBuffer, reason, contactInfo, name, location, signingTime, signatureLength, subFilter, widgetRect, appName})`: appends an incremental update. Needs a classic xref table (pdf-lib: `save({ useObjectStreams: false })`).
- `signatureLength` means different things: placeholder-plain = capacity in **bytes** (2x hex chars); placeholder-pdf-lib = number of **hex chars** (capacity is half). Default 8192.
- Default SubFilter is `adbe.pkcs7.detached`; pass `SUBFILTER_ETSI_CADES_DETACHED`.
- `extractSignature(pdf, n)` returns `{ByteRange, signature, signedData}`; its own comment calls it basic. Verification must also check that ByteRange covers the whole file except /Contents.

## Why signer-p12 / node-forge are not enough

1. `P12Signer` adds the CMS `signingTime` attribute (**forbidden** in PAdES baseline) and no signing-certificate(-v2) attribute (**required**). So it cannot produce PAdES-B-B, even with the ETSI SubFilter.
2. forge `_attributeToAsn1` only encodes contentType, messageDigest, signingTime. Other attributes get no value.
3. forge `_signerToAsn1` writes unsigned attributes with `attrsAsn1.values.push` (property is `value`), so unsigned attributes look broken.
4. forge has no PKCS#7 verification ("not yet implemented") and no ECDSA.
5. signer-p12 reads only `pkcs8ShroudedKeyBag` (the P12 key must be encrypted).

Proposed: own `Signer` that builds CMS with pkijs + asn1js; node-forge only for test cert/P12 generation. **Needs user approval.**

## PAdES baseline (ETSI EN 319 142-1 V1.2.1, baseline requirements table in clause 6 and its notes)

- SubFilter `ETSI.CAdES.detached`. /Contents is a DER SignedData.
- Signed attributes: content-type (= id-data), message-digest, ESS signing-certificate or -v2 (v2 preferred) are mandatory.
- CMS signing-time **shall not be present**; claimed time goes in the dictionary /M.
- Reason not allowed together with commitment-type-indication.
- ByteRange covers the entire file except the /Contents value.
- B-T = B-B + trusted time: `signature-time-stamp` unsigned attribute (DER) or a document timestamp. We use the attribute.
- Note q: reserve placeholder space if the timestamp will be added later.
- **Unverified:** signing-certificate-v2 OID 1.2.840.113549.1.9.16.2.47 and ASN.1 (RFC 5035). Check in step 2.

## RFC 3161 and B-T

Flow:
1. Build the CMS signature (B-B).
2. `imprint = SHA-256(SignerInfo.signature value)`: the signature octets only, not the PDF, not the signed attributes (Appendix A).
3. TimeStampReq `{version 1, messageImprint, nonce (crypto.randomBytes(8), positive INTEGER), certReq TRUE}`.
4. POST DER, `Content-Type: application/timestamp-query`; reply `application/timestamp-reply`.
5. Validate (below).
6. Add TimeStampToken (a ContentInfo) as unsigned attribute `1.2.840.113549.1.9.16.2.14`. The signature stays valid because unsigned attributes are not signed.
7. Re-encode and hand to signpdf. Timestamping happens inside the signing step, because /Contents is written once.

Module separation: signing module accepts an optional injected `(signatureValue) => Promise<tokenDer>` type from the shared types file.

Response checks: HTTP status, content type, size cap, timeout; PKIStatus 0 or 1; token present; eContentType `1.2.840.113549.1.9.16.1.4`; TSTInfo hash algorithm and imprint equal ours; nonce equal; token signature valid; TSA cert has critical, sole EKU `1.3.6.1.5.5.7.3.8`; signing-certificate attribute matches TSA cert; chain to a pinned TSA CA; genTime within signer cert validity.

### Placeholder size

/Contents is fixed-width hex reserved **before** hashing. ByteRange offsets cover everything around it, so it cannot grow afterwards without changing signed bytes. B-T adds the whole token (its own SignedData plus TSA certificates because certReq=TRUE) inside the same CMS. Estimate (**unverified, measure in step 4**): B-B about 2 KB, token 4-7 KB, so the 8192-byte default is tight. Reserve 32768 bytes and fail loudly on overflow. Cost: about 64 KB of file size.

## TSA: FreeTSA

- `https://freetsa.org/tsr`, max 1 request/s per IP, best effort, no SLA.
- CA: https://freetsa.org/files/cacert.pem, TSA cert: https://freetsa.org/files/tsa.crt. TSA cert changed March 2026 to **ECDSA P-384**.
- DigiCert/Sectigo endpoints found are plain HTTP.
- **Unverified:** live behaviour (no request sent yet).
- Tests must not depend on the network: use a local test TSA via `openssl ts -reply`.

## Independent verification

- `pdfsig out.pdf` (untrusted certificate warning is expected).
- `openssl cms -verify -cades -binary -inform DER -in sig.der -content signed.bin -noverify` (**unverified** command).
- `openssl ts -verify -token_in -in token.der -data sigvalue.bin -CAfile cacert.pem` (**unverified** command).

## Sources

- https://github.com/vbuch/node-signpdf (read as published packages via unpkg.com)
- https://www.etsi.org/deliver/etsi_en/319100_319199/31914201/01.02.01_60/en_31914201v010201p.pdf
- https://www.rfc-editor.org/rfc/rfc3161
- https://freetsa.org/index_en.php, https://freetsa.org/freetsa.html

## Step 0 (done)

- Node 24 via nvm (`.nvmrc`); the global nvm default is still 20, so run `nvm use` first.
- `npm audit` (2026-12-01): 18 moderate, all dev-only, from `glob` under jest 30.5. `npm audit --omit=dev`: 0. Not forced (it would downgrade jest to 30.4.2). Report in README (step 6).
- npm reports unapproved install scripts for @swc/core and @parcel/watcher; they were not approved and tests run fine.
- ESLint has no extra Node globals config; add `globals` only if a .js file needs them.

## Step 1 (done): test identity

- **No P12** (user decision): forge writes the P12 MAC with SHA-1, which breaks the no-SHA-1 rule. We store `certs/key.pem` (PKCS#8, AES-256-CBC, PBKDF2-HMAC-SHA256; checked with `openssl asn1parse`) and `certs/cert.pem` (self-signed, RSA 3072, sha256WithRSA).
- Passphrase env var: `KEY_PASSPHRASE` (min 12 chars). Replaces earlier P12 mentions above (signer-p12 is not used).
- node-forge and pdf-lib are devDependencies: only the scripts use them. Step 2 signs with `node:crypto` / pkijs.
- Scripts run with Node's built-in type stripping (needs Node >=22.18): `npm run gen:cert`, `npm run gen:sample`.

## Commit standard

- Conventional Commits, enforced locally by husky `.husky/commit-msg` + commitlint (`@commitlint/config-conventional`). Tests: `tests/commit-message.test.ts`.
- Activate once per clone: `npm run prepare` (sets git `core.hooksPath`; also runs on `npm install`). commitlint 21 needs Node >=22.12, so `nvm use` before committing.
- Local only: `git commit --no-verify` bypasses it (no CI check). Commits made before this are not conventional.

## Step 2 (done): PAdES-B-B signing

Replaces earlier mentions of placeholder-plain.

- **placeholder-pdf-lib, not placeholder-plain** (user decision): plain pulls pdfkit 0.10 -> crypto-js 3.3 (4 critical audit entries, no fix). `npm audit --omit=dev`: 0 after the switch. Trade-off: pdf-lib rewrites the file, so already signed PDFs are rejected.
- Its `signatureLength` counts hex chars. We reserve 32768 bytes (65536 hex). Measured: CMS without timestamp is 1966 bytes.
- `src/signing/cms.ts` builds SignedData with pkijs; the RSA signature is `node:crypto` over the signed attributes DER with tag 0x31. pkijs sorts the SET OF.
- signing-certificate-v2 checked against RFC 5035: OID 1.2.840.113549.1.9.16.2.47; SHA-256 is the DEFAULT hashAlgorithm, so it is omitted.
- B-T hook: `TimestampProvider(signatureValue) => token DER`, added as unsigned attribute. Tested with a fake token only.
- Verified: `openssl cms -verify -cades -binary -purpose any -inform DER -in sig.der -content data.bin -CAfile cert.pem` succeeds; fails after changing one byte.
- **Not yet checked: pdfsig** (not installed) and opening in a PDF reader.

## Refactor after step 2

- Applied the coding standards now in CLAUDE.md. Layout: `src/shared.types.ts`, `src/shared.guards.ts`, `src/signing/{signPdf,cms,cmsSigner,credentials,pdfPlaceholder,signing.types}.ts`.
- Signing API is now `signPdf({ pdf, credentials, timestamp?, signingTime? })`. Later steps follow the same style.
- scripts import `src/shared.guards.ts` with a `.ts` extension; it only has type imports, so Node's type stripping runs it.
- ESLint rules: types only in `*.types.ts`; no `try`, no assertions in `src`/`scripts`. Checked with a throwaway violating file.

## Constants

- Constants live in `src/shared.constants.ts`, `src/signing/signing.constants.ts`, `scripts/*.constants.ts`, OIDs in `src/shared.oids.ts`.
- ESLint (`src`, `scripts`): `no-magic-numbers` (0 and 1 allowed) and no top-level literal constants outside constants files.
- Imports now use the `.ts` extension; `rewriteRelativeImportExtensions` makes `tsc` emit `.js`, so `scripts` can import `src` directly under Node's type stripping and Jest needs no name mapper.
- `tests/signing-constants.test.ts` checks the DER tag constants against what asn1js/pkijs write.

## Open ideas (not done)

- Types folder: `*.types.ts` files sit next to their modules. Revisit if `src` grows crowded after the timestamp and verification modules.

## Refactor plan: literals and readability (approved 2026-12-11, before v1.1.0)

Branch: `feature/refactor-literals` from `development`. Test first, all 201 tests stay green, no change in outward behavior (status codes, messages, CLI output).

1. (done 2026-12-11) Inline fixed strings become named constants: encodings (`'latin1'`, `'hex'`, `'utf8'`), URL protocols (`'http:'`, `'https:'`), key formats in `scripts/lib/testIdentity.ts`, the `'\0'` check, `'invalid'`. The duplicated text "The PDF is too large (limit: 10 MiB)." (`shared.guards.ts`, `cli/files.ts`) lives in one constant built from `MAX_PDF_BYTES`. Then extend the ESLint rule so inline fixed strings are caught like numbers (CLAUDE.md already says "numbers and fixed strings"). The rule allows `typeof`/`in` checks, import paths, property keys and error-constructor messages.
1b. (done 2026-12-11) `cli/files.ts`: `readText` and `readPdfFile` repeat the same existing-file, size check, read sequence. One helper `readBoundedFile({ path, maxBytes, tooLargeMessage })` does the bounded read from disk; `toPdfBytes` stays the only `PdfBytes` producer (its size check is still needed for the API, which has no file). The request type goes to `cli.types.ts`.
2. (done 2026-12-11) `STATUS` and `ERROR_CODES` become one `HTTP_ERRORS` table (`as const`, status and code paired, per RFC 9110), so a wrong pair does not compile. `invalid_input` and `bad_request` both use 400, so both stay as entries.
3. (done 2026-12-11) `isClientError` (in `src/api/httpStatus.ts`) replaces the two floor constants in `errorHandling.ts`. `isServerError` was left out: nothing would call it.
4. (done 2026-12-11) CLI command names come from one `COMMANDS` object (`as const`); the `CommandLine` types derive from it. Option names (`'tsa-url'`, ...) stay compiler-checked with `satisfies` on the option lists.
5. (done 2026-12-11) Self-documenting expressions: named booleans instead of long conditions (for example `hasUrlWithoutCa` in `commandLine.ts`), file by file. Done where the name does not break type narrowing (`commandLine.ts`, `timestampHttp.ts`, `api/config.ts`, `testIdentity.ts`); conditions that narrow a value through a type guard (`hasStatus(error) && ...`, `!Buffer.isBuffer(body) || ...`) stay inline.

Decisions:
- OID values stay as our own constants in `src/shared.oids.ts` (not imported from pkijs). They are fixed by standards, and independent constants let a test cross-check them against pkijs. The earlier idea "take them from pkijs" is dropped. Grouping them in an `as const` object stays optional; no `enum`.
- Dropped as over-engineering (considered 2026-12-11): Value Object types with behavior (`HttpStatus`, `Port`, `Oid`). The existing branded types (`Passphrase`, `PdfBytes`) and guards are enough for now. Revisit if validation rules for these values start to repeat. A shared HTTP status library (for example `http-status-codes`) is also not added: only 7 codes, and a new dependency is not worth it.
- Not done: RFC 9457 problem-details error body (`application/problem+json`). It changes the API response, so it would be a new feature and needs approval first.

## Step 3 (done): verification

- `src/verification/`: `signatureExtractor` (reads /ByteRange and /Contents), `cmsReader` (pkijs adapter), `verificationChecks`, `verifyPdf`. It does not import `signing` (ESLint `no-restricted-imports`, checked with a throwaway file). Shared constants (`DER_SET_TAG`, hash name, key type) moved to `src/shared.constants.ts`; `sha256` is in `src/shared.crypto.ts`.
- `verifyPdf({ pdf })` returns a report, not a boolean: `valid`, five `checks` and a certificate summary. Tampering gives `valid: false`; input that is not a verifiable PDF throws.
- Checks: algorithms are SHA-256 and RSA-SHA256 only; ByteRange starts at 0 and ends at the end of the file (catches appended data); message-digest equals SHA-256 of the signed bytes; RSA signature over the signed attributes (re-tagged 0x31); signing-certificate-v2 hash equals the embedded certificate.
- Limits: one signature and one signer, signer identified by issuer and serial, RSA only, no timestamp check yet (step 4), no chain or revocation check (self-signed is expected).
- Independent check: tests compare the verdict with `openssl cms -verify -cades` on an untouched and a tampered PDF. `pdfsig` still not installed.

## Step 4 (done offline): RFC 3161 timestamp, PAdES-B-T

- `src/timestamp/`: `timestampRequest` (SHA-256 imprint of the signature value, 63-bit random nonce, certReq), `timestampHttp` (adapter: HTTPS only, plain HTTP only for loopback, no URL credentials, no redirects, timeout 10 s, 32 KiB cap, content type check), `timestampResponse` (PKIStatus 0/1 and raw token bytes), `tokenReader`, `tokenChecks`, `validateTimestampToken`, `timestampProvider`.
- `createTimestampProvider({ url, trust })` returns the `TimestampProvider` that `signPdf({ timestamp })` accepts. It validates the response before returning the token, so a bad token never reaches the PDF.
- `validateTimestampToken` returns a report with nine checks: imprint, nonce, signed attributes (content-type and message-digest of TSTInfo), signing-certificate binding, token signature (RSA or ECDSA with SHA-256/384/512), TSA certificate (exactly one critical extendedKeyUsage = timeStamping), chain to a trusted CA (fingerprint pin or issuer signature, depth 5), genTime inside the TSA certificate validity, genTime not in the future (5 min tolerance).
- `verifyPdf` now returns `signature.value` and `signature.timestampToken` (raw bytes). The CLI (step 5) passes them to `validateTimestampToken`; verification and timestamp modules do not import each other (ESLint rule checked).
- Tests use a real RFC 3161 TSA built with `openssl ts -reply` (RSA and ECDSA P-384 TSA keys) behind a local HTTP server that can replay, reject, fail, mislabel, oversize or hang. `openssl ts -verify -token_in` agrees with our validator.
- Measured token sizes: RSA TSA 2416 bytes, ECDSA TSA 2100 bytes. With a 2 KB CMS the 32 KiB placeholder has large headroom; a public TSA with a long chain may need more, which the "exceeds placeholder" error would report.
- Signing-certificate binding: ESS v2 hash is checked. ESS v1 (SHA-1 based, used by older TSAs) is accepted by presence only, because the SHA-1 rule forbids computing that hash. The TSA certificate is still found by issuer and serial and must chain to a trusted CA. Revisit if FreeTSA uses v1.
- Limits: no revocation check (CRL/OCSP) for the TSA, validity is checked for the TSA certificate only (not the CA), no check that genTime lies inside the signer certificate validity.

## Step 4: live test against freetsa.org (2026-12-02)

- Downloaded `https://freetsa.org/files/cacert.pem` (2833 bytes) and `tsa.crt` (2273 bytes) to `certs/` (git-ignored). Their SHA-256 values matched the ones shown on freetsa.org. That page is the only source for those values, so this is trust on first use, not independent proof.
- CA: RSA root, self-signed, no extensions. TSA certificate: ECDSA key, valid 2026-02-15 to 2040-02-02, signed by the root with sha512WithRSA, critical EKU = timeStamping only.
- Result: PDF signed with a live timestamp; `verifyPdf` valid; all nine timestamp checks passed; `openssl ts -verify -token_in` printed "Verification: OK" and failed on other data. Token size 4632 bytes, well inside the 32 KiB placeholder.
- FreeTSA signs with ecdsa-with-SHA512 and SHA-512 digests, embeds the TSA certificate plus the root, and uses the ESS v1 `signingCertificate` attribute (SHA-1 certificate hash). So the "accepted by presence" path for v1 is the one used with FreeTSA; the certificate is still identified by issuer and serial and must chain to the pinned root. Mention in the README under limitations.
- FreeTSA terms: about one request per second per IP, best effort, no SLA. No request was sent besides the one test.

## Step 5 (done): CLI

- Commands: `npm run sign -- --in <pdf> --out <pdf> --key <key.pem> --cert <cert.pem> [--tsa-url <url> --tsa-ca <ca.pem>]`, `npm run verify -- --in <pdf> [--tsa-ca <ca.pem>]`, `npm run sign -- --help`. They run `src/cli/main.ts` directly with Node's type stripping and load `.env` if present (`--env-file-if-exists`).
- Layers: `commandLine` (node:util parseArgs, strict), `files` (the only file access, size limits, `%PDF-` check), `safePath`, `signCommand`, `verifyCommand` (glue between signing, timestamp and verification, which do not import each other), `report` (text), `main` (entry, exit codes).
- Exit codes: 0 ok, 1 verification failed (bad signature or invalid timestamp), 2 error or misuse. Errors print only `error.message`, never the cause, key or passphrase.
- Security: the passphrase comes only from `KEY_PASSPHRASE` (there is no option for it); every path must stay inside the working directory (`..`, absolute paths elsewhere, symlinks that leave it and null bytes are rejected); existing output files are never overwritten and the output path is checked before any network call; `--tsa-url` requires `--tsa-ca`; PDFs over 10 MiB or without the `%PDF-` header are refused; keys and certificates over 64 KiB are refused.
- `verify` without `--tsa-ca` shows a present timestamp as "present, not checked" and still exits 0; with `--tsa-ca` an invalid timestamp exits 1.
- Tried for real with a temporary identity: B-B sign and verify, B-T sign through https://freetsa.org/tsr and verify with the pinned CA, a changed byte (exit 1), and the error cases. `openssl cms -verify -cades` accepted the CLI's timestamped PDF and showed the timeStampToken attribute.
- Test flake fixed: openssl prints the nonce with leading zeros, `bigint.toString(16)` does not; the test now compares as numbers.
- Network errors from fetch now read "Could not reach the timestamp server." (original kept as `cause`).

## Step 6 (done): security tests, README, audit

- `tests/security-rules.test.ts` guards the rules in CLAUDE.md: no key, certificate or `.env` tracked by git (`git ls-files`), `.env.example` has an empty passphrase, no `Math.random` and no SHA-1 in `src` and `scripts`, a signature claiming a SHA-1 digest is rejected, and seven CLI scenarios never print the passphrase or PEM key text. Shown to fail with a temporary file that broke two rules, then removed.
- `README.md` (English): notice that this is not a qualified e-signature (Turkish Law No. 5070), quick start, CLI usage, how it works, architecture, security table, independent checks, audit result, limitations, known gaps.
- Audit 2026-12-02: production 0; full 18 moderate, all in the jest chain (glob, minimatch): GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4; npm's fix would downgrade jest to 30.4.2, not applied.
- One unexplained failure seen once in a full run: `createTimestampProvider rejects a replayed response through the nonce`. Not reproduced in 8 isolated runs, 4 full runs and 3 full runs at the same time. The failure text was not captured. If it returns, copy the full `●` block.
- License: MIT, copyright holder "zeyneppsanlii" (owner's choice), `LICENSE` file, `"license": "MIT"` in package.json, README section. 

## pdfsig (2026-12-02)

- poppler 26.11.0 installed with Homebrew by the owner. `pdfsig samples/signed.pdf`: signature field Signature1, SHA-256, `ETSI.CAdES.detached`, signed ranges [0 - 1267] and [66805 - 67664] (equal to our /ByteRange, 66805 + 859 = file size), "Total document signed", `Signature is Valid.`, `Certificate issuer is unknown.` (self-signed, expected). Signing time is shown in local time (23:05:44 = 20:05:44Z in /M).
- Timestamped file (FreeTSA): same verdict; pdfsig shows no timestamp line, so the timestamp is checked only by our code and `openssl ts -verify`.
- File with one changed byte: `Digest Mismatch.`
- Output started with `NSS_Init failed: security library: bad database.`; the signature verdict was unaffected. Cause not investigated (it appears to concern pdfsig's NSS certificate store, not our file).

## Step 7 (done): Express API with Swagger

- Owner decisions: verify only (no signing endpoint, so no key on the server and `node-forge` stays a dev dependency), raw `application/pdf` body (no multer), no timestamp checking in the API, hosting decided later.
- `src/api/`: `app.ts` (helmet, Swagger UI on `/docs`, rate limit on `/verify`, `express.raw` with the 10 MiB limit, JSON 404 and error handler), `verifyRoute.ts`, `errorHandling.ts` (type guards, no assertions), `httpError.ts`, `config.ts` (`PORT`, `TRUST_PROXY_HOPS`), `openapi.constants.ts`, `server.ts` (timeouts, SIGTERM and SIGINT shutdown). Scripts: `npm run dev`, `npm start` (built code).
- New packages: express 5.3.0, swagger-ui-express 5.0.1, helmet 8.3.0, express-rate-limit 8.7.5 (dependencies), @types/express 5 and @types/swagger-ui-express (dev). `npm audit --omit=dev`: 0.
- `UserInputError` (`src/shared.errors.ts`): thrown for problems with the uploaded data (not a PDF, too large, no signature, malformed `/ByteRange` or `/Contents`, invalid CMS, unreadable certificate dates). The API answers it with 400; anything else is a 500 with no details. `cmsReader.ts` is the third place allowed to catch (it translates parser errors) next to `credentials.ts` and `timestampHttp.ts`.
- Bug found by the test that damages the signature at 40 places: a damaged certificate with unreadable validity dates made `toISOString()` throw `RangeError` (a 500). Now rejected with 400; a second test (damaged date digits) fails with 500 when the fix is removed.
- helmet's default CSP includes `upgrade-insecure-requests`; it is switched off for `/docs` only, so the page works over plain HTTP locally. Swagger UI was opened in the in-app browser and rendered correctly (title, version, both endpoints, schemas).
- Deployment notes for step 8: set `TRUST_PROXY_HOPS` behind a proxy (the rate limit would otherwise count all users as the proxy); the rate limit is per instance, in memory.

## Roadmap (agreed 2026-12-03)

- v1.0.0: current state (PAdES B-B and B-T, verification, CLI, `POST /verify`). Not deployed.
- v1.1.0 (chosen, not planned in detail yet): a small Java program that validates `samples/signed.pdf` with EU DSS and is compared with our own `verify`. The Node.js code stays. `CLAUDE.md` (tech and scope) needs the owner's approval to change first.
- v2.0.0 (proposal only): database, login and ownership checks, job queue, small web panel. `CLAUDE.md` currently marks database and UI as out of scope.
- Deployment is paused. The v1.0.0 tag has no Docker files; adding them later means tagging a v1.0.x patch before or apart from newer features.

## DSS validation (v1.1.0): research and plan (2026-12-03, approved; D0, D1, D2, D3 and D4a, D4b, D4c and the README part of D4d done)

Research (DSS documentation page, only partly read, and https://github.com/esig/dss):
- Latest version seen: 6.5.1. BOM `eu.europa.ec.joinup.sd-dss:dss-bom:6.5.1`, published on Maven Central. Run: Java 8+, build: Java 11+. License LGPL-2.1.
- Candidate modules: `dss-pades`, `dss-pades-pdfbox`, `dss-validation`, `dss-utils-apache-commons`; whether `dss-policy-jaxb` is needed is not confirmed.
- Candidate API: `SignedDocumentValidator.fromDocument`, `CommonCertificateVerifier`, `CommonTrustedCertificateSource.addCertificate`, `setTrustedCertSources`, `validateDocument` returning `Reports`. Verify against section 7.3 and the javadoc before writing code.
- Not known yet: how DSS reports our files (level, indication).

Owner's machine: Temurin 21 and OpenJDK 17 installed; Maven and Gradle not installed.

Plan (one step at a time, test first):
- D0: owner installs Maven, creates `feature/dss-validation` from `development`, approves the `CLAUDE.md` change (Java in tech and scope).
- D1: Maven project in `dss-validator/`, `target/` ignored, one smoke test.
- D2: validate a B-B file offline with the test certificate as trust anchor; tests for unchanged, changed and unsigned files.
- D3: validate a B-T file with the TSA CA as an additional trust anchor.
- D4: compare with `npm run verify` and pdfsig, README, audit of Java dependencies (method to be decided), release v1.1.0.

Decisions proposed: command line program (no HTTP), Maven, Java 21, no EU trusted lists and no online revocation, test fixtures generated locally by the Node commands and never committed.

D1 (done 2026-12-11): `dss-validator/` Maven project, groupId `esign.demo`, artifactId `dss-validator`, package `esign.demo.validator`.
- Versions checked on Maven Central (`repo1.maven.org` metadata), `central.sonatype.com` and the GitHub releases page of `esig/dss`: DSS 6.5.1 (stable, 2026-10-14; 6.5 on 2026-08-28), JUnit Jupiter 6.1.3 (needs Java 17+, docs.junit.org), maven-compiler-plugin 3.16.0 (4.0.0 is still beta), maven-surefire-plugin 3.6.1, slf4j-simple 2.0.20 (test only). Machine: Node 24.23.0, Temurin 21.0.12.1, Maven 3.10.2.
- `pom.xml` imports `dss-bom` so DSS module versions are set in one place. Dependencies: `dss-pades-pdfbox`, `dss-validation`, `dss-utils-apache-commons` (DSS needs one utils implementation on the classpath; `Utils.toHex` in the smoke test proves it).
- `DssSmokeTest` (4 tests): DSS digest equals the JDK digest, `Utils` works, `InMemoryDocument` keeps its bytes, `CommonCertificateVerifier` can be created. Red first (DSS packages missing), then green after adding the dependencies. The API names used were right on the first compile.
- Run: `export JAVA_HOME=$(/usr/libexec/java_home -v 21)` then `cd dss-validator && mvn test`.
- Harmless warning "I/O error reading dependency state ... target/classes" while `src/main` does not exist yet; expected to disappear in D2.
- `dss-policy-jaxb` was not needed for D1; check in D2 when a report is produced.
- `.gitignore` now has `dss-validator/target/`.

D2a (done 2026-12-12): `PdfValidator.validate(ValidationRequest)` returns `ValidationOutcome` with one `SignatureOutcome(intact, valid, format, indication)` per signature. `OfflineVerifier` builds the `CertificateVerifier`: the test certificate is the only trust anchor.
- DSS mapping: `SignatureWrapper.isSignatureIntact()` = document unchanged, `isSignatureValid()` = signature value valid, `getSignatureFormat()` = level, `SimpleReport.getIndication(id)` = overall result.
- Found by the tests: `new CommonCertificateVerifier()` installs an online `DefaultAIASource` by default, so `setAIASource(null)` is needed to stay offline (`OfflineVerifierTest` pins OCSP, CRL and AIA as null). Extra modules needed: `dss-policy-jaxb` (default validation policy, else "Unable to load the policy") and `dss-cms-object` (CMS implementation; `dss-cms-stream` is the streaming alternative).
- Observed for our self-signed test certificate as trust anchor, no revocation data: unchanged `samples/signed.pdf` gives `TOTAL_PASSED`, format `PAdES-BASELINE-B`; one byte changed (index 7, XOR 1, same as the Node tests) gives intact=false, valid=false, `TOTAL_FAILED`; unsigned `samples/sample.pdf` gives no signatures (empty list, no exception). `src/test/resources/simplelogger.properties` sets log level `error` (PDFBox warns about macOS system fonts).
- Test files are never committed: tests read `../samples/` and `../certs/` made by `npm run gen:cert`, `gen:sample`, `sign`, and fail with a clear message if they are missing.
- Next: D2b (input checks: `%PDF-` header, 10 MiB limit, path safety), D2c (thin command line with exit codes 0/1/2).

D2b (done 2026-12-12): input checks, same rules as the Node CLI, in the adapter layer (`InputFiles`, `SafePath`, constants in `InputRules`, unchecked `InputException`).
- `InputFiles.readPdf(PathRequest)` and `readCertificate(PathRequest)`: path must stay inside the base directory (real path of the base, links resolved, `\0` rejected, the base itself rejected), file must exist, size is checked before reading (PDF 10 MiB, certificate 64 KiB), PDF is detected by the `%PDF-` header, a certificate needs the PEM header and must parse (a DSS parse error becomes `InputException` with the original as `cause`).
- Why again in Java: it is a separate program that takes file paths from the user; it cannot rely on the Node checks.
- A test found that a PEM-looking file with broken content threw DSS's own `DSSException`; fixed.
- Tests build their files in JUnit `@TempDir` (including a 10 MiB file and a symbolic link), nothing is committed. Java: 22 tests green. Next: D2c (thin command line, exit codes 0/1/2).

D2c (done 2026-12-12): thin command line. `Main` (only `System.exit`) calls `Cli.run(CliRequest)`, which parses (`CommandLineParser`, sealed `Command` = `Help` or `Validate`), reads the files (`InputFiles`), validates (`PdfValidator`) and prints (`ReportFormatter`). Options: `--in <pdf> --trust-cert <pem>`, `--help` (also with no arguments). Each option once, unknown options and missing values are errors.
- Exit codes as in the Node CLI: 0 all signatures intact and valid, 1 at least one signature not intact or not valid, 2 any error (bad input, usage mistake, no signature in the PDF, unexpected error with a generic message). Result OK means intact and valid; the DSS indication (`TOTAL_PASSED`, ...) is printed as extra information, as the trust chain is not part of "valid" in the Node CLI either.
- Output example for `samples/signed.pdf`: `Signature 1:  VALID`, `document unchanged: yes`, `signature is valid: yes`, `format: PAdES-BASELINE-B`, `DSS indication: TOTAL_PASSED`, `Result: OK`.
- Checked by hand with `java -cp target/classes:<classpath> esign.demo.validator.Main ...` (classpath from `mvn dependency:build-classpath`): exit 0 for the signed file, 2 for an unsigned file, a path outside the directory and a missing option. Java: 35 tests green.
- `dss-validator/run.sh` (added 2026-12-12, pulled forward from D4): compiles when needed, builds `target/classpath.txt` when it is missing or older than `pom.xml`, runs `Main` with the log level `error`, passes its arguments and exit code through. The current directory stays the caller's, so the path rule applies to where the command is started. macOS only (`/usr/libexec/java_home -v 21`). Checked by hand: signed file exit 0, tampered file exit 1, unsigned file exit 2, `--help` exit 0.
- Open for D4: README section for the Java part, and finding out why `slf4j-simple` (test scope) ends up in the runtime classpath (`run.sh` silences DSS logs with `-Dorg.slf4j.simpleLogger.defaultLogLevel=error`).

D3a (done 2026-12-17): timestamps in the validation core. `ValidationRequest` now takes a list of trust anchors (`trustAnchors`), `OfflineVerifier.create(List)` trusts all of them, `SignatureOutcome` has a list of `TimestampOutcome(imprintMatches, valid, trusted, time)` taken from `SignatureWrapper.getSignatureTimestamps()`.
- Mapping: `imprintMatches` = `isMessageImprintDataFound() && isMessageImprintDataIntact()` (the timestamp's hash is over our signature value), `valid` = `isSignatureIntact() && isSignatureValid()` (the TSA's own signature), `trusted` = some certificate in `getCertificateChain()` has `isTrusted()` (true only when the TSA CA is among the trust anchors), `time` = `getProductionTime()`.
- Observed for `samples/signed-bt.pdf` (made by `npm run sign` with FreeTSA, ECDSA P-384 TSA certificate): format `PAdES-BASELINE-T`, signature `TOTAL_PASSED` with or without the TSA CA as anchor, one `SIGNATURE_TIMESTAMP` with imprint found and intact, valid; chain `www.freetsa.org` (TSA cert, `trusted=false`) then `www.freetsa.org` (root, `trusted=true` only with the CA as anchor). My earlier guess that missing revocation data would make DSS answer `INDETERMINATE` was wrong for this file.
- A changed document does not touch the timestamp (it covers the signature value, not the document): the test pins signature `intact=false` while the timestamp stays valid.
- Known difference to Node: DSS keeps one pool of trusted certificates, so the TSA CA is also trusted for the signer chain; Node uses `--tsa-ca` only for the timestamp. To go in the README.
- Test fixtures needed in `samples/` and `certs/`: `signed.pdf`, `signed-bt.pdf`, `sample.pdf`, `cert.pem`, `freetsa-ca.pem`. Java: 40 tests green. Next: D3b (`--tsa-ca` on the command line, `Timestamp:` line in the report, exit codes).

D3b (done 2026-12-17): optional `--tsa-ca <pem>` on the Java command line. The certificate is read with the same input checks, added to the trust anchors, and turns the timestamp check on. Same rules as the Node CLI:
- no timestamp in the PDF: `timestamp: none`;
- timestamp present, no `--tsa-ca`: `present, not checked (add --tsa-ca)`, result not affected;
- with `--tsa-ca`: `VALID <time>` when imprint matches, the TSA signature is valid and the chain is trusted; otherwise `NOT VALID (<failed checks>)` (`message imprint`, `TSA signature`, `TSA trust`) and the result is `FAILED`, exit 1.
- Checked by hand with `dss-validator/run.sh` on `samples/signed-bt.pdf`: with the FreeTSA CA exit 0 and `timestamp: VALID 2026-12-17T15:26:45.519Z`; without `--tsa-ca` exit 0 `not checked`; with the signer certificate given as the TSA CA exit 1 `NOT VALID (TSA trust)`; plain `signed.pdf` with `--tsa-ca` `timestamp: none`. `npm run verify -- --in samples/signed-bt.pdf --tsa-ca certs/freetsa-ca.pem` on the same file prints the same time to the millisecond (first direct agreement of the two verifiers). Java: 47 tests green.
- Not shown by the Java report (Node shows them): the signer subject, the certificate line and the TSA subject. The Java report has the DSS indication instead.
- Next: D4 (compare Node, Java and pdfsig on the same files, README section for the Java part, dependency audit method, release v1.1.0).

D4a (done 2026-12-17): fixed the `run.sh` classpath and the log noise. Cause: the option was written `-Dmdep.includeScope=runtime`, which the Maven dependency plugin ignores; the right name is `-DincludeScope=runtime`. With the wrong name the classpath had 53 jars including JUnit and the test-scoped `slf4j-simple`. Now `slf4j-simple` is `runtime` scope in `pom.xml` with `src/main/resources/simplelogger.properties` (`defaultLogLevel=error`), the `-D` flag in `run.sh` is gone, the test resource copy is removed, and `LoggingTest` pins the quiet level. Classpath: 45 jars, no JUnit, stderr empty. Java: 49 tests green. This closes the open point about `slf4j-simple` in the runtime classpath.

D4b (done 2026-12-17): the same files checked by Node `verify`, Java `run.sh` and `pdfsig` (poppler, outside our code). Tampered copies: byte 7 flipped (made in the scratchpad, copied in `samples/_cmp/` for the run because the Java paths must stay inside the project, removed afterwards).

| File | Node exit | Java exit | pdfsig |
|---|---|---|---|
| signed.pdf (B-B) | 0 | 0 | Signature is Valid |
| signed-bt.pdf (B-T), with --tsa-ca | 0 | 0 | Signature is Valid |
| signed-bt.pdf, without --tsa-ca | 0 | 0 | Signature is Valid |
| sample.pdf (unsigned) | 2 | 2 | no signature |
| signed.pdf, changed | 1 | 1 | Digest Mismatch |
| signed-bt.pdf, changed, with --tsa-ca | 1 | 1 | Digest Mismatch |

- All three agree on every row. pdfsig also says "Certificate issuer is unknown" for the valid files (expected, self-signed). The B-T timestamp time is identical in Node and Java (2026-12-17T15:26:45.519Z).
- A changed document does not invalidate the timestamp in either verifier (it covers the signature value).
- Difference found: for a changed document Node prints `signature is valid: yes` (the CMS signature over the signed attributes is fine, only the document digest no longer matches) while DSS prints `signature is valid: NO` (it folds the digest match into its signature check). The result and exit code are the same. Worth one line in the README.
- Pitfall for my own test scripts: zsh does not split `$var` into words; use arrays.

D4c (done 2026-12-17): Java dependency audit with OSV-Scanner 2.7.1 (`brew install osv-scanner`; it queries the public OSV vulnerability database online).
- Result: 46 runtime packages (EU DSS 6.5.1 and everything it pulls in), 0 known vulnerabilities, scanned 2026-12-17.
- Method that works: `mvn dependency:list -DincludeScope=runtime` gives the full resolved list, turned into a CycloneDX SBOM (one `pkg:maven/<group>/<artifact>@<version>` component per line, file name ending `.cdx.json`), then `osv-scanner scan source -S <file>.cdx.json`. (`-S` is marked deprecated in 2.7.1 but works.)
- Did not work: `osv-scanner scan source -L dss-validator/pom.xml` read only 7 packages (the direct ones), so it misses the transitive ones; `scan source -r <folder of jars>` found no package sources. Only the SBOM route covers all 46.
- Control: a one-component SBOM with `log4j-core 2.14.1` gave 8 findings, so a "0" is a real result and not a silent failure.
- Scope: runtime only (test libraries are not shipped). The Node side stays covered by `npm audit`.
- Better method (replaces the throwaway Node script, tried 2026-12-17): `mvn org.cyclonedx:cyclonedx-maven-plugin:2.9.3:makeBom -DincludeTestScope=false -DoutputFormat=json -DoutputName=bom` writes `dss-validator/target/bom.json` (46 components, CycloneDX 1.6, same 46 packages as the script); copy it to a name ending `.cdx.json` and run `osv-scanner scan source -S <file>`: 0 issues, exit 0. No script in the repo; the README describes these two commands.
- Where the commands come from: `osv-scanner scan source --help` (the `-S/--sbom` flag, marked DEPRECATED in 2.7.1; the usage page only mentions SBOM as an output format), the Maven dependency and CycloneDX plugin pages.

v2.0.0 direction (approved by the owner 2026-12-17, plan still to be written and approved before any code): add the pieces the job posting lists as required and the project lacks: PostgreSQL with Prisma (records and audit trail), BullMQ with Redis (background signing and verification jobs), authentication and authorisation, a React panel, Docker. Order agreed: (1) walkthrough of the current project, (2) Docker plan, (3) v2.0.0 plan, (4) walkthrough of the new parts. When the v2.0.0 plan is approved, update the scope section of CLAUDE.md (it still lists UI and database as out of scope). Real certificates, HSM and PKCS#11 stay out of scope (no real identities in a public repo).

Docker plan (approved 2026-12-18): packaging of the verify API only (no Java validator in the image, no docker-compose yet; compose comes with PostgreSQL and Redis in v2.0.0). Two-stage `Dockerfile` on `node:24-slim` (matches `.nvmrc`): stage 1 `npm ci --ignore-scripts` and `npm run build`; stage 2 `npm ci --omit=dev --ignore-scripts` (the `prepare: husky` script would fail without dev dependencies), copies `dist/`, runs as `USER node`, `HEALTHCHECK` on `/health`, `CMD node dist/api/server.js`. `.dockerignore` keeps keys, certificates, `.env`, `samples/`, `certs/`, `.git`, tests and `dss-validator/` out of the build context. The API already listens on `0.0.0.0` and reads `PORT` (default 3000) and `TRUST_PROXY_HOPS`. Steps: K1 files and rule test (`tests/docker-files.test.ts`), K2 build and real checks (needs Docker Desktop started by the owner), K3 README, CLAUDE.md and version 1.2.0, K4 optional image scan. Open: is `--read-only` workable, does `npm ci --ignore-scripts` build cleanly (checked in K2).

K1 (done 2026-12-18): `Dockerfile`, `.dockerignore` and `tests/docker-files.test.ts` (rules: ignored secrets, pinned Node tag equal to `.nvmrc` in every stage, no secrets copied, non-root user in the final stage, production install without scripts, health check and start command). Written test first (red: no Dockerfile), then the files (green). Node: 24 suites, 230 tests. The image itself is not built yet.

K2 (done 2026-12-18): built `esign-demo:dev` from the `Dockerfile` (first try, `npm ci --ignore-scripts` works) and ran it with `--read-only --cap-drop ALL --security-opt no-new-privileges -p 3000:3000`; started and stopped by name, other containers on the machine untouched.
- Runs as `uid=1000(node)`; `/health` 200; Docker health status `healthy`; `--read-only` works (the API writes nothing to disk).
- `POST /verify`: `signed.pdf` 200 valid true; `signed-bt.pdf` 200 valid true; one byte changed 200 valid false; not a PDF 400 `invalid_input`; PDF with `text/plain` 415; 11 MiB body 413; `/docs` 200; unknown path 404.
- Rate limit: 35 quick requests gave 23 answers and 12 x 429 (30 per minute counted from the earlier requests too).
- Inside the image `/app` holds only `dist`, `node_modules`, `package.json`, `package-lock.json`: no keys, certificates, `.env`, samples, tests or `dss-validator`.
- Size: 412 MB reported; the app layer is about 51 MB (production `node_modules`), the rest is the `node:24-slim` base by subtraction.
- Not done: image vulnerability scan (K4, optional), docs for `TRUST_PROXY_HOPS` behind a proxy (K3).

K3 (done 2026-12-18): README section "Run with Docker" (build, run with `--read-only --cap-drop ALL --security-opt no-new-privileges`, `-p 127.0.0.1:3000:3000` so only the local machine can reach it, env variables, what is in the image, what was and was not checked), Docker in Requirements and in the file tree, Docker commands in CLAUDE.md, version 1.2.0 in `package.json` and `package-lock.json` (`API_VERSION` stays 1.0.0, the HTTP API did not change). The README commands were run as written before documenting them (build, run with `TRUST_PROXY_HOPS=1`, health 200, `signed.pdf` valid true, port bound to 127.0.0.1). Node: 24 suites, 230 tests, lint, typecheck, build clean. Left: K4 (optional image vulnerability scan), release v1.2.0 by the owner. CLAUDE.md scope section still lists UI and database as out of scope: to be updated with the v2.0.0 plan.

v2.0.0 plan approved 2026-12-23 (defaults: PDF not stored, verify only on the server, e-mail and password with JWT, product version 2.0.0 and `API_VERSION` separate as 1.1.0). Steps S1 CLAUDE.md scope and compose, S2 Prisma schema and repositories, S3 auth and IDOR tests, S4 verification jobs with BullMQ, S5 audit log, S6 React panel, S7 Playwright, S8 README, audits, release. Versions checked on npm: Prisma 7.10.1 (8.x is still a release candidate), BullMQ 6.7, jose 6.3, argon2 0.45, Vite 8.4, React 19.3, TanStack Query 5.108, Formik 2.4.9, Vitest 5.1, Playwright 1.66. Verify each API in its docs before writing code.

S1 (2026-12-23): `compose.yaml` with `postgres:17-alpine` and `redis:8-alpine`, published on 127.0.0.1:55432 and 127.0.0.1:56379 (another project uses 5432 and 6379), passwords from `.env` (`POSTGRES_PASSWORD`, `REDIS_PASSWORD`, required, listed in `.env.example`), Redis with `noeviction` and append only file (BullMQ "Going to production" docs ask for `noeviction` and recommend AOF), health checks. Rules pinned by `tests/compose-files.test.ts`; CLAUDE.md scope updated. Node: 25 suites, 237 tests, lint clean, `docker compose config` ok. Services not started yet (Docker Desktop was off).

Helpers (2026-12-23): `.claude/agents/security-reviewer.md` (read-only review after S3, S4, S6, S8) and `.claude/skills/adim-bitir/SKILL.md` (step closing checklist); a personal interview drill skill lives outside the repo. Trying the checklist on S1: 25 suites and 237 tests, lint, typecheck, build clean; compose services still not started. A new custom agent is only picked up by a new session.

2026-12-23: two S1 commits went to `main` by mistake; `development` and `staging` were fast forwarded to it instead of rewriting history. Added `.husky/pre-commit` that refuses commits on `main` and `staging` (test `tests/branch-guard.test.ts` uses a fake `git`, so it runs no git command). Fast forward merges create no commit and are not affected.

S1 services (2026-12-23): `docker compose up -d --wait` gives healthy `postgres:17-alpine` (17.12) and `redis:8-alpine`. Verified: Redis rejects a client without password (`NOAUTH`), Postgres rejects a wrong password over the network, `noeviction` and AOF are on. Found: plain `redis-cli ping` exits 0 on `NOAUTH`, so the health check now uses `redis-cli -e ping`. For S2: the database password may contain other characters than letters and digits, so the connection URL must be percent encoded. The Postgres volume keeps the first password; changing it later needs `docker compose down -v`.

S2 Prisma (2026-12-23): Prisma 8.0.1 was released on 2026-12-22 and is now `latest` for `prisma`; the project stays on 7.10.1 as approved (docs: prisma.io/docs/v7). Generator `prisma-client`, output `src/generated/prisma` (ignored by git), `prisma generate` runs from npm pre scripts. Driver adapter `@prisma/adapter-pg`. Tables `users` and `verifications`; audit log comes in S5. Repositories take `ownerId` for every record read and write. DB tests are separate (`npm run test:db`, database `esign_test`). `overrides` for `effect` and `mysql2`. Runtime image needs `--omit=optional --omit=peer`, otherwise the Prisma CLI is installed (847 MB; now 519 MB, was 412 MB).

Open bug found during S2 (older than S2): `randomPositiveNonce` can return bytes starting with `00` followed by a byte below `0x80` (about 1 in 256 requests). The INTEGER is then not minimal DER and `openssl` reads it as BAD; this made `tests/timestamp-request.test.ts` fail now and then. Fixed on 2026-12-23: the first byte is forced into `0x40`-`0x7f` (same method as the test certificate serial number), 62 random bits; tested with fixed bytes through `toPositiveNonce`.

S3 auth (2026-12-23): `argon2` 0.45.3 (default is argon2id, 64 MiB, t=3, p=4), `jose` 6.3.1 (`SignJWT`, `jwtVerify` with `algorithms`, `issuer`, `audience`, `requiredClaims`). `src/auth/` (hashing, tokens, account service), account routes mounted only when `JWT_SECRET` and `POSTGRES_PASSWORD` exist. Unknown e-mail still runs one hash check against a dummy hash (similar timing). Duplicate e-mail handled with `createManyAndReturn` + `skipDuplicates`, no try/catch. `API_VERSION` 1.1.0. IDOR test against the real database: `tests/db/idor-api.test.ts`. Security review: owner filter and token checks fine; fixed a `500` for control characters in the e-mail; the low finding (listening on `0.0.0.0` by default) is fixed: the default is `127.0.0.1`, `HOST` overrides it and the Docker image sets `HOST=0.0.0.0`.

S4 jobs (2026-12-23): `bullmq` 6.7.15 (6.9.1 was only hours old) and `ioredis` 6.2.0. `POST /verifications` -> record, temp file, job (ids only, `jobId` = record id, 3 attempts, exponential backoff); `npm run worker` verifies and deletes the file; bad input is `UnrecoverableError`. Found in the real run, not by unit tests: with Redis never reachable `queue.add` waits for ever, so it is bounded to 5 s (`src/queue/deadline.ts`, test `tests/queue-unreachable.test.ts`). Connection errors log only the message, never the object (ioredis errors can carry the AUTH arguments).

S4 security review: fixed (1) `abandon` now deletes the file even if marking the record fails, (2) cleanup also runs from the worker `failed` event, because BullMQ fails a stalled job without calling the processor, (3) the upload directory must be a private directory of this user. Accepted and documented: no per user limit on waiting uploads, no periodic sweep of old files (an upload interrupted between `save` and `queue.add` leaves a file).

S5 audit log (2026-12-23): table `audit_logs` (migration `audit_log`), no foreign keys so rows survive a deleted user, `id` autoincrement gives the order. Rows are written in the repositories inside a Prisma interactive transaction (change and row together or neither); login attempts through the `AuditLog` dependency of the account service. Only a `QUEUED` record can be completed or failed now, so a repeated job cannot rewrite a result or log twice. `tests/db/audit.test.ts`; real run of API and worker showed the five expected rows. The queue test now removes its own Redis keys (`obliterate`).

S5 security review (2026-12-23): no high findings. Fixed: reads of records had no rate limit while each read writes an audit row (now 60/min per address, list and detail together); in the upload failure path the queue error is logged first and a failing `fail` still gives `503`. Documented: a permanently failing audit write leaves a record `QUEUED`. Rollback of change plus audit row is pinned by a temporary check constraint in `tests/db/audit.test.ts`.

2026-12-23, before S6: `/verify` and stored reports now also give `certificate.serialNumber` (decimal) and `claimedSigningTime` (from `/M` in the signature dictionary; written by the signer, not proven, `null` if absent or without a time zone). `API_VERSION` 1.2.0. Checked: serial equals `openssl x509 -serial`, and on `samples/signed.pdf` both values equal what imzala.org's public verifier showed. Older records have no such fields.

S6a part 1, panel skeleton (2026-12-23): `panel/` is its own package (React 19.3, Vite 8.4, Vitest 5.1, jsdom 31, TypeScript 6.0 because typescript-eslint does not accept 7). The root ESLint and Prettier cover it; JSX text must come from constants, attribute literals are allowed. Dev server proxies `/api/*` to the API with the prefix removed, so client routes cannot collide with API paths and no CORS is needed. `panel/DESIGN.md` holds the design rules and waits for the owner's approval before real screens. Checked: panel test, typecheck, build; root lint, 349 tests; page opened in a browser without console errors. The Browser pane's `preview_start` could not run here (macOS folder access), so the server was started from the terminal.

S6a part 2, sign-in screens (2026-12-23): register and login with Formik (`<Formik>` component, as the docs advise over `useFormik`). The token lives only in React state; a test checks that browser storage and cookies stay empty. API statuses are mapped to Turkish messages, the answer body is checked with a type guard. Checked: 11 panel tests, typecheck, build, root lint, 349 tests, `npm audit` in `panel/` 0; real run against the API: registration signed in without console errors. Not yet: token expiry (15 minutes) handling, which comes with the first record requests in S6b; security review planned at the end of S6.

S6b upload and list (2026-12-23): TanStack Query 5. One `QueryClient` per session (component keyed by token), so another user on the same page never sees cached records (test). A `401` from any record request returns to sign in with a message. The list polls every 3 s only while a record is `QUEUED` (20/min, under the 60/min read limit). List states say "İncelendi"/"İncelenemedi", never "valid": the summary has no result. Upload checks only presence and size in the browser; the server still decides. Checked: 24 panel tests, typecheck, build, root lint; real run with API and worker uploaded `samples/signed.pdf` and showed "İncelendi". Next S6c: detail screen with react-router, then security review.

S6c detail screen (2026-12-23): `react-router` 8 (`BrowserRouter`), route `/records/:id`. Report and dates are checked by type guards before rendering; no verdict is shown for an unknown shape. Real run: `samples/signed.pdf` showed verdict, five checks, serial number and claimed signing time. Security review: no high findings; fixed all six: the verdict now says that certificate expiry and revocation were not checked (the server does not check them), a late `401` of an old session is ignored, polling stops after an error, the certificate name is labelled unverified, a different account is not taken to the expired account's record, broken dates give an error instead of a blank page. Still open for S8: how the built panel is served (security headers, CSP).

2026-12-23 certificate period warning: `/verify` and reports give `certificate.validityWhenChecked` (`within`, `expired`, `not-yet-valid`), a snapshot at check time and not part of `valid`. The panel computes the warning itself from `validFrom`/`validTo` and today, so old records get it too and a stored report does not stay "within" after expiry. `API_VERSION` 1.3.0. Later, if approved: verify timestamps in the API to judge validity at signing time, then trust chain, revocation and B-LT.

2026-12-23 panel redesign (approved): navy top bar, white panels, two-column sign-in screen with our own inline SVG drawing, drop area for upload, CSS-only motion that stops under reduced motion; no animation library, no new dependency. `DESIGN.md` updated first. The page now ignores files dropped outside the drop area so the browser does not open them and lose the session. Verified in the in-app browser: sign-in screen, choosing and uploading a test PDF, detail screen at desktop and 375px width. Not tried: a real mouse drag and drop (covered by tests only), registration screen, failed and waiting states, reduced motion.

2026-12-23 S7 end-to-end tests: Playwright 1.66.1 (`webServer` array with `url`, `wait.stdout`, `gracefulShutdown`; https://playwright.dev/docs/test-webserver). `cd panel && npm run test:e2e` starts API, worker and Vite itself; config and specs in `panel/e2e/`. Uses the `esign_test` database, Redis logical database 1 (new optional `REDIS_DB`, so a developer's worker does not take the test jobs), a temporary upload folder and a fresh key pair per run. Covered: valid, tampered and unsigned PDF, sign out, another user with the record address gets 404. Needs ports 3000 and 5173 free. Not covered: real mouse drag and drop, expired session, the built panel (`vite build`), other browsers.

2026-12-23 S8a compose: `migrate`, `api`, `worker` services behind the `app` profile; `migrate` is a Dockerfile stage with the Prisma command line (the runtime image leaves it out). API and worker share the image and the `uploads` volume (folder owned by `node`, mode 700). Read only, no capabilities, `no-new-privileges`. Container queue uses `REDIS_DB` 2 so a developer's worker does not take its jobs. No port is published for the API; the panel (S8b) will be the only door. Verified: build, start, register, sign in, upload `signed.pdf` (COMPLETED, valid), upload folder empty afterwards, both migrations on a fresh database. Prisma warns during build that it cannot detect the OpenSSL version on `node:24-slim`; migrations still applied. Without `JWT_SECRET` the API starts with accounts off.

2026-12-23 S8b panel image: `panel/Dockerfile` builds with Vite and serves with `nginxinc/nginx-unprivileged:1.30-alpine` on 127.0.0.1:8080, the only published port of the app. `/api/` goes to the API without the prefix; nginx appends the client address and the API trusts one hop (`TRUST_PROXY_HOPS=1`). CSP allows only the panel's own origin, plus `nosniff` and `no-referrer`; HTTP only, for the local machine. Uploads above 11 MB stop at nginx. Verified in the browser: sign in, upload, list, no console errors; with curl: security headers, `/records/…` returns the page, `/api/health` 200. Not tried in the containers: the detail screen. nginx resolves `api` at start, so restart the panel if the API container is recreated alone.

2026-12-24 S8c scan (report only, nothing changed yet): Trivy 0.77.0 (`brew install trivy`), `trivy image --scanners vuln --image-src docker --disable-telemetry --skip-version-check <image>`.

| Image | Critical | High | High with a fix | Source |
|---|---|---|---|---|
| esign-demo:compose (API, worker) | 1 | 34 | 22 | fixable ones are all `tar` inside the bundled `npm`; the rest is Debian 12, no fix yet |
| esign-demo:migrate | 1 | 34 | 22 | same |
| esign-demo:panel | 5 | 34 | all | Alpine packages; the base image `1.30-alpine` was last built 2026-10-19 |
| postgres:17-alpine | 1 | 32 | all | mostly Go standard library in a bundled helper |
| redis:8-alpine | 0 | 9 | all | busybox |

The panel's critical nginx findings are in the mail proxy, HTTP/2 and HTTP/3; our config uses none of them. `npm audit --omit=dev`: 0 (root), panel: 0; root with development tools: 18 moderate, all under `jest`, as before.

2026-12-24 S8c fixes and rescan: runtime and migration images no longer contain `npm`, `npx`, `corepack` or `yarn` (migration calls `node_modules/.bin/prisma`). Panel image removes the unused nginx modules, takes nginx from the nginx.org Alpine repository (the base image pins 1.30.6; now 1.30.9) and runs `apk upgrade`. After: panel 0 findings; compose and migrate 1 critical, 11 high, none with a fix (Debian 12); postgres:17-alpine 1 critical, 32 high and redis:8-alpine 9 high remain after `docker compose pull`, all fixable upstream but the official images still ship them (mostly `gosu` and busybox). Not changed: own builds of postgres or redis. Verified: register, upload and valid result in containers, both migrations on a fresh database, verify-only image `/health` 200.

2026-12-24 S8d release 2.0.0: version in both `package.json` files and lockfiles and `API_VERSION` (pinned by `tests/release-version.test.ts`); README covers the whole application, the panel, accounts, tests, `npm audit`, image scan and known gaps; two CLAUDE.md inconsistencies fixed. Verified: Node tests 405, database tests 18, panel 46, end-to-end 3, lint, typecheck, build; a clean clone with a fresh `.env` started with `docker compose --profile app up` (panel 200, registration 201). Left to the owner: merge and tag `v2.0.0`.
