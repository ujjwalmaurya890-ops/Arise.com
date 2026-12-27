# Contributing

Thanks for taking the time to improve Arise. This guide is about how the code
expects to be changed. It complements the project goals and security rules in
[README.md](README.md).

## Before you start

- Node `>=22.22.0 <25`, then `npm ci`.
- `cp .env.example .env` only if you need cloud sync locally; an unconfigured
  checkout stays locked by design, and every test works without credentials.
- `npm run dev` builds `dist/` and serves it on <http://127.0.0.1:8123>.

## The change loop this repository expects

1. **Find the owner.** Every feature store has one owning module and one entry in
   `src/cloud/storage-schema.js` and `src/storage-keys.js`. Extend the existing
   widget that owns the data; do not create a parallel store, a second task
   manager or a second palette.
2. **Read the neighbouring contract.** Widgets mount through
   `window.__mountX(host)` (wrapped by `src/mount-safety.js`) or self-mount into
   the route stack. Look at how a neighbouring module finds its host, names its
   classes and cleans up before writing a new one.
3. **Keep it read-only unless it owns the key.** Analytics, the progress
   overview, the study horizon and the accessibility audit read other widgets'
   data and write nothing. Two writers for one number is how the study-time
   figures drifted apart in the first place.
4. **Write the regression first.** Every contribution in this repository ships
   with a `tests/test-*.cjs` file that fails before the change and passes after
   it. `npm test` runs all of them, including the cloud/auth/sync suite.
5. **Know the shell boundary.** `assets/app-bundle.js` and
   `assets/app-analytics.js` are compiled bundles whose source/build pipeline is
   not in this repository. Do not hand-edit them: new functionality should live
   in maintained `src/` modules where possible. If a change truly requires the
   React shell, obtain the matching upstream source and reproducible build
   process first; document the bundle provenance and verification when updating
   the vendored output. See [APP-BUNDLE-PROVENANCE.md](docs/APP-BUNDLE-PROVENANCE.md).
6. **Register new assets.** A new module goes into the ordered `SCRIPTS` list in
   `index.html` and into `scripts/tools/sw-extended-base.json` (the offline
   shell). A new stylesheet goes into the CSS list in `index.html` and the same
   offline list. `npm run build` regenerates the hashed chunks; never hand-edit
   `assets/chunks/*`.
7. **Check storage hygiene.** A new key means:
   `src/cloud/storage-schema.js` → `keys[]`, `src/storage-keys.js` (owner,
   description, sensitivity) and a clean `npm run audit:storage`.

## Definition of done

```bash
node tests/test-<your-feature>.cjs   # the new regression
npm test                             # all feature + cloud suites
npm run audit:storage                # storage hygiene
npm run build                        # production build, hashed chunks
npm run test:browser:ux              # loading and UX behaviour
npm run test:browser:engineering     # routes, modals, offline shell
```

If a browser or provider test cannot run in your environment, say so in the pull
request instead of leaving a failing check unmentioned.

## Style rules that are actually enforced by review

- **No images in the interface.** Draw logos, avatars and marks with text, CSS or
  inline SVG. The only tracked bitmaps are the PWA identity icons.
- **No raw colours or global component overrides.** Use the design tokens in
  `styles/theme.css`; scope new CSS to your own prefix so the other themes keep
  working.
- **Never swallow an exception silently.** Failure reporters, mount safety and the
  mutation bus all record what happened; a bare `catch {}` around a real failure
  is treated as a defect.
- **Do not block the page for a background failure.** One quiet, dismissible
  notice per incident — never a modal or a toast per failed chunk.
- **Respect the ordering contract.** Script order is behaviour, not an
  alphabetical list. Insert where dependencies already exist.
- **No new storage key without a reason.** Read-only views should have none.
- **Honest empty states.** Never invent sample data for a user who has not entered
  any; say "nothing logged yet" instead.

## Branches and pull requests

- `main` is the protected default branch. Work on a short-lived branch named
  `type/short-description`, for example `fix/login-validation` or
  `docs/installation-guide`. Use `feat/`, `fix/`, `docs/`, `refactor/`, `test/`,
  `perf/` or `chore/`.
- Open a pull request for every change. Fill in the template: summary, problem,
  changes, testing, screenshots for visible UI, and breaking changes.
- Keep one logical change per commit and per pull request. Do not mix unrelated
  work.
- Security issues are reported privately; see [SECURITY.md](SECURITY.md).

## Commit messages

`type(scope): imperative summary` — `feat(planner)`, `fix(analytics)`,
`perf(bus)`, `docs(readme)`. The body explains the measured problem, what
changed, and what was verified. Mention the test file and the command output.

## Reporting a bug

Include the shell version shown by the PWA status notice when relevant
(`arise-developer-system-v…`), the route, whether you were offline, and whether
`window.__ariseWidgetFailureReport.failures()` or
`window.AriseReliability.attempts()` listed anything.
