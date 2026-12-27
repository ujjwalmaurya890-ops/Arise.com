# Security Policy

## Supported versions

Only the current `main` branch receives security fixes.

## Reporting a vulnerability

Please do not open a public issue for security problems.

Report privately through GitHub's private vulnerability reporting:
<https://github.com/ujjwalmaurya890-ops/Arise.com/security/advisories/new>

Include the affected route or file, steps to reproduce, and the impact you
observed. Do not include real credentials, tokens, or other people's data in the
report.

## Scope notes for reporters and maintainers

- Firebase web configuration values are public by design. Service-account JSON,
  `ANTHROPIC_API_KEY`, and any `.env` content are secrets and must never be
  committed.
- Cloud sync is UID-scoped and enforced by `firestore.rules`. Changes to those
  rules or to `src/cloud/` require the emulator tests (`npm run test:rules`).
