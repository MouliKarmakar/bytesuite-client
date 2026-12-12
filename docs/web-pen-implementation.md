# Web Pen Implementation & Architecture Guide

This document details the implementation of the **Web Pen** (`HTML` / `CSS` / `JS` live playground) in `bytesuite-fe`, adapted from the reference `bytesuite-client` prototype to match the project's architecture, styling system, and theme tokens.

---

## 1. File Map

| File | Responsibility |
| :--- | :--- |
| [WedPen.tsx](file:///Users/moulikarmakar/Documents/Projects/ByteSuite/bytesuite-fe/src/Components/Modules/Playground/WedPen.tsx) | Main Web Pen workspace: toolbar, layout modes (`top`, `left`, `preview`), 3-pane Monaco editors, custom resizable splitters, sandboxed preview `iframe`, viewport size badge, and keyboard shortcuts (`⌘↵` / `Ctrl+Enter`). |
| [compileWebPen.ts](file:///Users/moulikarmakar/Documents/Projects/ByteSuite/bytesuite-fe/src/Components/Modules/Playground/compileWebPen.ts) | Types (`PenState`, `ConsoleEntry`, `SavePenHandler`), starter `DEFAULT_PEN`, and `compileWebPen()` compiler with optional `postMessage` console bridge. |
| [ConsoleDrawer.tsx](file:///Users/moulikarmakar/Documents/Projects/ByteSuite/bytesuite-fe/src/Components/Modules/Playground/ConsoleDrawer.tsx) | Collapsible console panel showing captured `log`, `info`, `warn`, and `error` messages with timestamps and log count. |
| [PenSettingsModal.tsx](file:///Users/moulikarmakar/Documents/Projects/ByteSuite/bytesuite-fe/src/Components/Modules/Playground/PenSettingsModal.tsx) | Modal dialog for configuring external CSS and JS CDN URLs (one per line), with backdrop and `Escape` key dismissal. |
| [WebPen.module.css](file:///Users/moulikarmakar/Documents/Projects/ByteSuite/bytesuite-fe/src/Components/Modules/Playground/WebPen.module.css) | Theme-aware CSS Module styling consuming `--pg-*` variables from `src/styles/theme.css`. |
| [PlayGroundPage.tsx](file:///Users/moulikarmakar/Documents/Projects/ByteSuite/bytesuite-fe/src/Components/Pages/PlayGroundPage.tsx) | Wires `mode === "web_pen"` to render `<WedPen />`. |

---

## 2. Architectural Decisions & Alternatives Considered

### A. Styling & Theme Integration
- **Options Considered:**
  1. **Install Tailwind CSS + `next-themes`** (as used in the reference zip) and port the utility classes directly.
  2. **CSS Modules + existing `--pg-*` CSS custom properties** (defined in `src/styles/theme.css` and controlled by `usePlaygroundStore().theme`).
- **What We Chose & Why:**
  We chose **CSS Modules + `--pg-*` custom properties**. `bytesuite-fe` does not use Tailwind CSS or `next-themes`; it manages dark/light mode via `.shell[data-theme="dark"]` in `theme.css` and `usePlaygroundStore`. Using CSS Modules keeps the bundle lean, reuses `<Button>` from `CustomButton`, and ensures `WedPen` automatically responds to the header's theme toggle (including Monaco's `vs-dark` / `vs-light` theme).

### B. Resizable Split Panes
- **Options Considered:**
  1. **Add `react-resizable-panels`** as a new dependency (used in the reference zip).
  2. **CSS `resize` property or fixed CSS Grid** (no drag handles).
  3. **Custom pointer-event splitters** built with React state and `window` pointer listeners.
- **What We Chose & Why:**
  We chose **custom pointer-event splitters**. `bytesuite-fe` runs React 19.3, where older `react-resizable-panels` versions can hit peer-dependency or layout quirks, and adding a dependency wasn't necessary for two straightforward split axes (main editor/preview split and 3-pane HTML/CSS/JS split). Our custom implementation also solves a classic `iframe` resizing bug: while dragging (`activeDrag !== null`), we apply `pointer-events: none` to the preview `iframe` so mouse/pointer movement events are never swallowed by the iframe document.

### C. Sandboxed Preview & Console Capture
- **Options Considered:**
  1. **`<iframe sandbox="allow-scripts" srcDoc={...}>` + `postMessage` bridge**.
  2. **Blob URLs (`URL.createObjectURL`)** loaded into an iframe `src`.
  3. **Direct `eval` / `new Function`** in the host window.
- **What We Chose & Why:**
  We chose **`<iframe sandbox="allow-scripts" srcDoc={...}>`**.
  - Unlike `eval` in the host window, `srcDoc` + `sandbox="allow-scripts"` (without `allow-same-origin`) isolates user HTML/CSS/JS in a unique opaque origin, preventing access to the parent app's `localStorage`, cookies, or DOM.
  - Unlike Blob URLs, `srcDoc` requires no URL lifecycle cleanup on every keystroke.
  - Because the iframe has a separate window, `console.*`, `window.onerror`, and `unhandledrejection` are intercepted by an injected `CONSOLE_BRIDGE` script and forwarded via `parent.postMessage({ source: "bytesuite-console", ... }, "*")`. The parent verifies `e.source === frameRef.current?.contentWindow` before appending to the console drawer.

### D. Code Editor
- **Options Considered:**
  1. **`@monaco-editor/react`** (already installed in `bytesuite-fe` and used by `CodePane.tsx`).
  2. **CodeMirror 6**.
  3. **Plain `<textarea>`**.
- **What We Chose & Why:**
  We chose **`@monaco-editor/react`** (dynamically imported with `{ ssr: false }`). It provides syntax highlighting, Emmet/formatting (`editor.action.formatDocument`), and consistent UX with `CodePane.tsx` without introducing any new dependencies.

### E. State & Persistence
- **Options Considered:**
  1. **Local `useState` + `localStorage` (`bytesuite-web-pen`) + optional `onSaveToWorkspace` prop**.
  2. **Extending the Zustand `bytesuite-guest` store** in `store.ts`.
- **What We Chose & Why:**
  We chose **dedicated `localStorage` key (`bytesuite-web-pen`) + `onSaveToWorkspace` prop**. This keeps Web Pen's multi-file payload (`html`, `css`, `js`, `cssLinks`, `jsLinks`, `title`) decoupled from the single-file `CodePane` store, and provides a clean hook (`SavePenHandler`) for future authenticated cloud persistence.

### F. Compilation & Export
- **Auto-Run Debounce (300ms):** Compiles automatically 300ms after edits so users get live feedback without thrashing the iframe on every keystroke; `Run` (`⌘↵` / `Ctrl+Enter`) triggers immediate re-execution and clears stale console logs.
- **Clean HTML Export:** `exportHtml` calls `compileWebPen(pen, { bridge: false })` so the downloaded `.html` file does not include the internal `postMessage` console-bridge script.

---

## 3. Security Guardrails in `compileWebPen.ts`

1. **Iframe Isolation:** `sandbox="allow-scripts"` omits `allow-same-origin`, `allow-top-navigation`, and `allow-forms`.
2. **External Link Filtering:** `cleanUrls()` accepts only `http://` and `https://` URLs (blocking `javascript:` or `data:` URLs) and escapes attribute characters (`&`, `"`, `<`).
3. **Tag-Breakout Prevention:** `escapeTagClose()` neutralizes `</style` inside CSS and `</script` inside JS so user code cannot prematurely close the enclosing tag.
4. **Origin/Source Check on `postMessage`:** `WedPen.tsx` only accepts console messages whose `e.source` matches `frameRef.current?.contentWindow`.

---

## 4. Future Extensibility

- **CSS Preprocessors (SCSS/Sass):** `sass` is already in `package.json` and can be wired into `compileWebPen` or an async pre-compile step.
- **TS / JSX Support:** `sucrase` is already in `package.json` and can transpile TypeScript/JSX in the JS pane before injection.
- **Workspace Cloud Save:** Pass `onSaveToWorkspace` into `<WedPen onSaveToWorkspace={...} />` once the backend pen persistence endpoint is ready.
