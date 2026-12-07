# Issue 19: QA evidence

Reviewed head: `145fbcc19f55bd03975adcc3331600b19154bb4c`.
Base fetched: `origin/main`. Target: local Vite `http://localhost:5173/` and
local Fastify API, both launched from this issue worktree with `npm run dev`.
Host: Codex. No sub-agents or Claude processes launched.

## Acceptance ledger

| AC                                       | Unit                    | Component                                                                            | Browser/manual                                                                                                                                              |
| ---------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Names for four components                | n/a: component boundary | `apps/web/src/ui/component-a11y.test.tsx:55`, `:61`, `:94`, `:155`, `:171`; 18 cases | Chrome accessibility tree: named upload, textarea, algorithm and speed radios; keyboard exercised Presets and RoadEditor                                    |
| Audit categories, badges and sender path | n/a: audit              | Static names above                                                                   | `docs/qa/a11y-audit.md`; real upload verified, injected mismatch/error, Tab order and rings, keyboard switch/edit; absent sender path documented as failure |
| Separate failing-item issues             | n/a: tracker            | n/a: tracker                                                                         | #67, #68, #69 independently read as open, each with bug + area:qa                                                                                           |
| Check passes                             | Shared 76 + server 119  | Web 126 (321 total)                                                                  | `check.log`; build also passes in `build.log`                                                                                                               |

## Independent review and truth check

Full PR diff retrieved using validated metadata/diff reads; local head matches.
Standards: tests follow existing static-render pattern; source/browser limits explicit.
Spec: audit failures are deliverables to file separately, not a requirement to fix
all accessibility defects inside this test/documentation PR. All four ACs covered.
Upload-checkbox requirement was explicitly withdrawn by the owner.
Security: pr-security-review performed inline against the complete base diff.
No production behavior changes; no exploitable findings retained after exclusions.
No auth, money, ownership, persistence or new external input boundaries added.

Test sensitivity: existing negative cases reject unnamed button/select; builder's
label-removal mutation was documented. QA independently checked helper branches
and browser accessibility names. No tests merely compare a mock with itself.

## Runtime results and limits

`browser.log`: keyboard radio failure; preset activation; BFS Send; Pause/Resume;
road online/offline switch; named bandwidth select; Apply; real upload/hash match.
Rerun: start `npm run dev`, open/select an isolated Chrome tab, then run
`CHROME_DEVTOOLS_AXI_SESSION=issue19qa chrome-devtools-axi run < docs/super-board/runs/issue-19-qa-v2/browser-audit.txt`.
The script is a diagnostic walkthrough, not a committed automated regression suite.

`upload-states.log`: same 18-byte fixture with browser-only XHR response wrappers.
Mismatch replaced only sha256 with 64 zeroes. Failure replaced status with 500 and
response with QA_INJECTED. Actual local API still handled/discarded the fixture;
these injections certify presentation, not API error generation.
Screenshots show this intentionally injected failure. Mobile sidebar also records
keyboard focus (green dashed upload border). Standard viewport dimensions verified
through Chrome emulation: 1920×1080, 1024×768, 375×667, scale factor 1.
`console.log` records latest-page messages only: no errors, two Three.js warnings.
`network.log` is a truncated browser listing, not a complete HAR. No claim of
all-run network/page-error capture or real screen-reader certification.

Test gaps (not written), Medium: expanded Presets static-name branch; focus
restoration when controls disappear; native file-picker cancellation; spoken
announcements. No High test gap found. Optional verifier map absent on this branch;
ordinary issue-scoped checks used. `reduced-motion.log`: isolated Chrome launched with `--force-prefers-reduced-motion`;
media preference true, camera coordinates changed over 600 ms during BFS search.
This independently reproduces #68. Loading CSS remains source-inspected only.
No merge attempted: QA hands off to Review.
