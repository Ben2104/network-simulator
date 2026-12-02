# Keyboard and accessibility audit

Audited 2026-12-02 against `a1eebaf` for #19. Scope: `Dropzone`, the three exports
in `Sidebar`, `RoutingControls`, `RoadEditor`, and their sidebar integration.

**Method:** source inspection and Vitest `renderToStaticMarkup`; no DOM test
environment added. PASS below means the source provides the stated affordance,
not that a browser or screen reader was exercised. Browser checks were attempted:
Playwright Chrome launch terminated with SIGABRT in the sandbox; the shared
`chrome-devtools-axi` session kept targeting an unrelated tab after selection.
Actual focus visibility, focus restoration after conditional UI changes, native
select behavior and spoken announcements remain unverified. QA must run the
keyboard walkthrough below in a working browser before claiming runtime coverage.

## Findings

Paths below are relative to `apps/web/src/`.

| Item                                       | Result               | Evidence and limits                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Focus order: sequential sidebar traversal  | PASS (source)        | `App.tsx:235` renders algorithm, file, playback, live network, then route cards in DOM order. No positive tabindex. `ui/Dropzone.tsx:84` adds the upload button to that order. Disabled native buttons are skipped. Expanded Roads precede Routers (`ui/LiveNetwork.tsx:118`, `:150`).                                                                                         |
| Focus order: radio-group keyboard contract | FAIL                 | Algorithm buttons (`ui/RoutingControls.tsx:28`) and speed buttons (`ui/Sidebar.tsx:163`) use `role="radio"`, but have no arrow-key handler or roving tabindex. Tab/Space/Enter can activate individual buttons; arrows cannot select adjacent options. [#67](https://github.com/Ben2104/network-simulator/issues/67).                                                          |
| Visible focus indicator                    | PASS (source)        | `styles.css:48` gives buttons/textareas a 2px outline with 2px offset. Dropzone changes its 2px dashed border on `:focus-visible` (`styles.css:780`). Select and summary retain browser defaults; their actual visibility and contrast require browser inspection.                                                                                                             |
| Labels and accessible control names        | PASS (static render) | `ui/component-a11y.test.tsx:14` checks text, `aria-label` and associated `<label>` for all rendered controls in the four targets. Message label: `ui/Sidebar.tsx:74`; road switch/edit labels: `ui/RoadEditor.tsx:53`, `:64`; bandwidth label: `ui/RoadEditor.tsx:86`. Hidden upload input is reached through the named button, not a second Tab stop (`ui/Dropzone.tsx:150`). |
| Color-not-only signals                     | PASS (source)        | Online/offline switches have ✓/✕ plus words and `aria-checked` (`ui/RoadEditor.tsx:52`, `:58`; `ui/LiveNetwork.tsx:54`). Route chips include city/order text; search and route have separate headings (`ui/Sidebar.tsx:214`, `:319`). This does not certify palette contrast.                                                                                                  |
| Verified / mismatch / failed feedback      | PASS (source text)   | Verified shows “✓ Verified in Oregon — hash match”; mismatch shows “⚠ Hash mismatch”, both with hash text (`ui/Sidebar.tsx:48`). Upload failure is an error message with `role="alert"` (`ui/Dropzone.tsx:63`, `:145`), not a distinct “failed” badge. None relies only on green/red. Verified/mismatch paragraphs have no live region; automatic announcement was not tested. |
| Loading animation and reduced motion       | PASS (source)        | `styles.css:952` disables loading car/dot animation under `prefers-reduced-motion: reduce`.                                                                                                                                                                                                                                                                                    |
| Transfer camera and reduced motion         | FAIL                 | `scene3d/webgl.ts:12` defines a preference helper with no callers. `scene3d/CameraRig.tsx:189` still moves and eases the camera each frame. Overview/Pause are manual alternatives, not automatic preference handling. [#68](https://github.com/Ben2104/network-simulator/issues/68).                                                                                          |
| “Start from…” select keyboard path         | FAIL                 | No sender selector exists in `App.tsx:235`–`:310`; the only conditional sidebar select is Congestion demo (`App.tsx:250`). `sim/useSimulation.ts:238` sends no `fromNodeId`. A keyboard user cannot choose Sacramento as requested. [#69](https://github.com/Ben2104/network-simulator/issues/69).                                                                             |

All three failing items have separate issues labeled `bug` and `area:qa`.
The upload-checkbox criterion was withdrawn by the owner in the issue's
2026-12-02 comment: choosing a real file now uploads immediately. It is not a
missing checkbox finding. The upload disclosure remains visible before selection
(`ui/Dropzone.tsx:133`).

## Keyboard walkthrough for browser verification

1. Start the app with `npm run dev`. Tab from the address bar: Help, camera
   mode/zoom controls, algorithm choices, then upload, message and Presets.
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
