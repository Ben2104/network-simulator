# Keyboard and accessibility audit

Audited 2026-12-02 against `a1eebaf` for #19. Scope: `Dropzone`, the three exports
in `Sidebar`, `RoutingControls`, `RoadEditor`, and their sidebar integration.

**Method:** source inspection, Vitest `renderToStaticMarkup`, and Chrome keyboard
verification at PR head `145fbcc` using an isolated `chrome-devtools-axi` session.
QA evidence: `docs/super-board/runs/issue-19-qa-v2/`. PASS (source) remains
limited to inspected code; PASS (browser) records actual keyboard/runtime checks.
Real upload used an 18-byte generated fixture against the local API. Mismatch
and failure responses were injected through browser-only XHR wrappers; these
prove presentation, not server failure detection. No screen reader or native
OS file-picker cancellation was exercised. Focus restoration after disappearing
controls remains outside the verified results.

## Findings

Paths below are relative to `apps/web/src/`.

| Item                                       | Result               | Evidence and limits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------ | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Focus order: sequential sidebar traversal  | PASS (browser)       | Tab traversed Help, visible map router labels, camera controls, algorithm choices, upload, message, Presets, speeds, Roads, then Routers. Shift+Tab returned from message to upload. `App.tsx:235` renders algorithm, file, playback, live network, then route cards in DOM order. No positive tabindex. `ui/Dropzone.tsx:84` adds the upload button to that order. Disabled native buttons are skipped. Expanded Roads precede Routers (`ui/LiveNetwork.tsx:118`, `:150`).                                     |
| Focus order: radio-group keyboard contract | FAIL                 | Algorithm buttons (`ui/RoutingControls.tsx:28`) and speed buttons (`ui/Sidebar.tsx:163`) use `role="radio"`, but have no arrow-key handler or roving tabindex. Chrome ArrowRight left BFS selected and focused; Space activated Dijkstra. Arrows cannot select adjacent options. [#67](https://github.com/Ben2104/network-simulator/issues/67).                                                                                                                                                                 |
| Visible focus indicator                    | PASS (browser)       | Keyboard focus produced green 2px outlines on buttons/textareas and a native blue outline on summary/select. Upload changed its dashed border to green. `styles.css:48` gives buttons/textareas a 2px outline with 2px offset. Dropzone changes its 2px dashed border on `:focus-visible` (`styles.css:780`). Select and summary retained visible browser defaults. Numeric contrast was not measured.                                                                                                          |
| Labels and accessible control names        | PASS (static render) | `ui/component-a11y.test.tsx:14` checks text, `aria-label` and associated `<label>` for all rendered controls in the four targets. Message label: `ui/Sidebar.tsx:74`; road switch/edit labels: `ui/RoadEditor.tsx:53`, `:64`; bandwidth label: `ui/RoadEditor.tsx:86`. Hidden upload input is reached through the named button, not a second Tab stop (`ui/Dropzone.tsx:150`).                                                                                                                                  |
| Color-not-only signals                     | PASS (source)        | Online/offline switches have ✓/✕ plus words and `aria-checked` (`ui/RoadEditor.tsx:52`, `:58`; `ui/LiveNetwork.tsx:54`). Route chips include city/order text; search and route have separate headings (`ui/Sidebar.tsx:214`, `:319`). This does not certify palette contrast.                                                                                                                                                                                                                                   |
| Verified / mismatch / failed feedback      | PASS (browser)       | Real 18-byte upload showed the verified text; injected hash mismatch showed the warning text; injected failure exposed an alert. Verified shows “✓ Verified in Oregon — hash match”; mismatch shows “⚠ Hash mismatch”, both with hash text (`ui/Sidebar.tsx:48`). Upload failure is an error message with `role="alert"` (`ui/Dropzone.tsx:63`, `:145`), not a distinct “failed” badge. None relies only on green/red. Verified/mismatch paragraphs have no live region; automatic announcement was not tested. |
| Loading animation and reduced motion       | PASS (source)        | `styles.css:952` disables loading car/dot animation under `prefers-reduced-motion: reduce`.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Transfer camera and reduced motion         | FAIL                 | Chrome with `--force-prefers-reduced-motion` reported the preference true, yet the camera moved from [379.64, 998.25, 946.56] to [482.12, 1450.97, 1144.34] in 600 ms during BFS search (`reduced-motion.log`). `scene3d/webgl.ts:12` defines a preference helper with no callers. `scene3d/CameraRig.tsx:189` still moves and eases the camera each frame. Overview/Pause are manual alternatives, not automatic preference handling. [#68](https://github.com/Ben2104/network-simulator/issues/68).           |
| “Start from…” select keyboard path         | FAIL                 | No sender selector exists in `App.tsx:235`–`:310`; the only conditional sidebar select is Congestion demo (`App.tsx:250`). `sim/useSimulation.ts:238` sends no `fromNodeId`. A keyboard user cannot choose Sacramento as requested. [#69](https://github.com/Ben2104/network-simulator/issues/69).                                                                                                                                                                                                              |

All three failing items have separate issues independently checked to carry labels `bug` and `area:qa`.
The upload-checkbox criterion was withdrawn by the owner in the issue's
2026-12-02 comment: choosing a real file now uploads immediately. It is not a
missing checkbox finding. The upload disclosure remains visible before selection
(`ui/Dropzone.tsx:133`).

## Keyboard walkthrough for browser verification

1. Start the app with `npm run dev`. Tab from the address bar: Help, visible
   map router labels, camera controls, algorithm choices, upload, message and Presets.
   Record the actual order and visible ring at each stop; Shift+Tab must reverse it.
2. Focus upload; test Enter and Space opening the file picker. Cancel; verify
   focus returns. Choose a small file and verify the hash-match words; mock a
   mismatched response and a failed response separately to inspect each outcome.
3. Use Presets with Enter; Tab through its named sample buttons. Select notes.txt;
   Tab to Send and press Enter. Test Pause/Resume, speed and Reset. Conditional
   file controls disappear after loading; check focus is not lost on removal.
4. Open Roads/Routers with Enter/Space. Tab to a switch and toggle with Space;
   check visible Online/Offline text and announced checked state. In Dijkstra,
   open Edit; Tab to Bandwidth, use arrows, then Apply/Cancel. Verify return focus.
5. A sender path cannot currently run: “Start from…” must first be supplied by
   #69. Then Tab to it, choose Sacramento with arrows, commit with Enter, Tab to
   Send, and verify routing starts there. Repeat the transfer with reduced motion
   enabled; check loading and camera separately. Check both radio groups with arrows.

## Test scope

The static tests cover upload enabled/disabled, message/loaded file branches,
playback phases and pause labels, route expansion, three algorithm modes, and
road online/offline, weighted/collapsed/editing branches. Exact expected name
lists prevent silently dropping controls. They do not compute the browser's full
accessible-name algorithm or execute hooks, Presets expansion, uploads, focus or
keyboard events. Those remain the browser audit's responsibility.

Sensitivity check: temporarily emptying the message label caused the Sidebar test
to fail with `Unnamed textarea`; restoring the label passed all 18 cases. No
production component change was retained. `npm run check` is the completion gate.

## Runtime QA results

- Presets expanded with Enter; Tab reached the named essay.pdf preset and Enter
  packetized 1,048,576 bytes into 700 packets / 3 cars (`ui/Sidebar.tsx:101`).
  Send/Enter entered BFS searching; Pause/Space changed the control to Resume.
- Roads opened with Enter. Tab reached a named switch; Space changed its checked
  state from true to false and visible text to “✕ Offline” (`ui/RoadEditor.tsx:52`).
  Dijkstra Edit exposed the associated Bandwidth select and Apply closed the form.
- The initial sidebar had zero selects, confirming the missing sender path (#69).
  Bandwidth selection is a separate control and does not satisfy that path.
- The verified and mismatch text has no live-region ancestor (`ui/Sidebar.tsx:48`).
  Upload failure has `role="alert"` (`ui/Dropzone.tsx:145`). Screen reader speech
  and automatic verification announcements were not certified.
- Desktop 1920×1080, tablet 1024×768 and mobile 375×667 screenshots record the
  intentionally injected failure text. A mobile sidebar capture also shows keyboard
  focus. The injected error is a QA fixture, not a newly discovered product failure.

Remaining test gaps (Medium, not written): expanded Presets static-name coverage;
focus restoration on conditional removal; native file-picker cancellation;
screen reader announcements. No production code was changed by this audit.
