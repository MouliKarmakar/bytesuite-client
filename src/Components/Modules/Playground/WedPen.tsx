"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import {
  ChevronsUpDown,
  Download,
  Maximize2,
  PanelLeft,
  PanelTop,
  Play,
  RotateCcw,
  Save,
  Settings,
  Wand2,
} from "lucide-react";
import type { editor as MonacoEditor } from "monaco-editor";
import Button from "@/Components/Common/CustomButton/Button";
import { usePlaygroundStore } from "./store";
import {
  compileWebPen,
  DEFAULT_PEN,
  type ConsoleEntry,
  type PenState,
  type SavePenHandler,
} from "./Webpen/compileWebPen";
import ConsoleDrawer from "./Webpen/ConsoleDrawer";
import PenSettingsModal from "./Webpen/PenSettingsModal";
import styles from "./Webpen/WebPen.module.css";

const Monaco = dynamic(() => import("@monaco-editor/react"), { ssr: false });

const STORAGE_KEY = "bytesuite-web-pen";
const emptySubscribe = () => () => {};

function loadSavedPen(): PenState {
  if (typeof window === "undefined") return DEFAULT_PEN;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return { ...DEFAULT_PEN, ...JSON.parse(saved) };
  } catch {
    // Ignore malformed localStorage entries
  }
  return DEFAULT_PEN;
}

type LayoutMode = "top" | "left" | "preview";
type WebLang = "html" | "css" | "js";

const LANG_META: Record<
  WebLang,
  { label: string; monaco: string; badgeClass: string }
> = {
  html: { label: "HTML", monaco: "html", badgeClass: styles.badgeHtml },
  css: { label: "CSS", monaco: "css", badgeClass: styles.badgeCss },
  js: { label: "JS", monaco: "javascript", badgeClass: styles.badgeJs },
};

const LANG_ORDER: WebLang[] = ["html", "css", "js"];

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val));
}

interface EditorPanelProps {
  lang: WebLang;
  value: string;
  onChange: (value: string) => void;
  dark: boolean;
  maximized: boolean;
  onToggleMaximize: () => void;
}

function EditorPanel({
  lang,
  value,
  onChange,
  dark,
  maximized,
  onToggleMaximize,
}: EditorPanelProps) {
  const editorRef = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null);
  const meta = LANG_META[lang];

  return (
    <div className={styles.editorPane}>
      <div className={styles.editorHeader}>
        <span className={`${styles.langBadge} ${meta.badgeClass}`}>
          {meta.label}
        </span>
        <div className={styles.editorActions}>
          <button
            type="button"
            title="Format document"
            onClick={() =>
              editorRef.current
                ?.getAction("editor.action.formatDocument")
                ?.run()
            }
            className={styles.iconAction}
            aria-label={`Format ${meta.label}`}
          >
            <Wand2 size={13} />
          </button>
          <button
            type="button"
            title={maximized ? "Restore pane" : "Maximize pane"}
            onClick={onToggleMaximize}
            className={styles.iconAction}
            aria-label={
              maximized ? `Restore ${meta.label}` : `Maximize ${meta.label}`
            }
          >
            <ChevronsUpDown size={13} />
          </button>
        </div>
      </div>
      <div className={styles.editorBody}>
        <Monaco
          height="100%"
          language={meta.monaco}
          value={value}
          onChange={(v) => onChange(v ?? "")}
          onMount={(ed) => {
            editorRef.current = ed;
          }}
          theme={dark ? "vs-dark" : "vs-light"}
          options={{
            fontSize: 13,
            fontFamily: "var(--font-geist-mono), JetBrains Mono, monospace",
            minimap: { enabled: false },
            automaticLayout: true,
            scrollBeyondLastLine: false,
            padding: { top: 8 },
            tabSize: 2,
          }}
        />
      </div>
    </div>
  );
}

export default function WedPen({
  onSaveToWorkspace,
}: {
  onSaveToWorkspace?: SavePenHandler;
}) {
  const theme = usePlaygroundStore((s) => s.theme);
  const dark = theme === "dark";

  const ready = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [pen, setPen] = useState<PenState>(loadSavedPen);
  const [layout, setLayout] = useState<LayoutMode>("top");
  const [srcDoc, setSrcDoc] = useState("");
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [viewportSize, setViewportSize] = useState({ w: 0, h: 0 });

  // Split ratios (percentages)
  const [mainRatio, setMainRatio] = useState(55);
  const [editorSizes, setEditorSizes] = useState<[number, number, number]>([
    33.33, 33.33, 33.34,
  ]);
  const [maximizedLang, setMaximizedLang] = useState<WebLang | null>(null);
  const [activeDrag, setActiveDrag] = useState<string | null>(null);

  const frameRef = useRef<HTMLIFrameElement>(null);
  const previewBoxRef = useRef<HTMLDivElement>(null);
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const editorsContainerRef = useRef<HTMLDivElement>(null);
  const logIdRef = useRef(0);

  // Persist to localStorage
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...pen, updatedAt: Date.now() }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [pen, ready]);

  const updatePen = useCallback((partial: Partial<PenState>) => {
    setPen((prev) => ({ ...prev, ...partial }));
  }, []);

  const runPen = useCallback(
    (target: PenState = pen) => {
      setLogs([]);
      setSrcDoc(compileWebPen(target));
    },
    [pen],
  );

  // Debounced auto-compile
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      setLogs([]);
      setSrcDoc(compileWebPen(pen));
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pen.html, pen.css, pen.js, pen.cssLinks, pen.jsLinks, pen.title, ready]);

  // Cmd/Ctrl + Enter to force run
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        runPen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [runPen]);

  // Console bridge listener
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (
        e.source !== frameRef.current?.contentWindow ||
        e.data?.source !== "bytesuite-console"
      ) {
        return;
      }
      const args = Array.isArray(e.data.args) ? e.data.args : [];
      setLogs((prev) => [
        ...prev.slice(-499),
        {
          id: ++logIdRef.current,
          level: e.data.level,
          text: args.join(" "),
          at: Date.now(),
        },
      ]);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Preview viewport dimension badge
  useEffect(() => {
    if (!previewBoxRef.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setViewportSize({
        w: Math.round(entry.contentRect.width),
        h: Math.round(entry.contentRect.height),
      });
    });
    observer.observe(previewBoxRef.current);
    return () => observer.disconnect();
  }, [layout, ready]);

  // Pointer-based splitter dragging (main split & editor splits)
  const startMainDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    const container = mainContainerRef.current;
    if (!container) return;
    setActiveDrag("main");

    const isHorizontalSplit = layout === "left";
    const onMove = (ev: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const raw = isHorizontalSplit
        ? ((ev.clientX - rect.left) / rect.width) * 100
        : ((ev.clientY - rect.top) / rect.height) * 100;
      setMainRatio(clamp(raw, 15, 85));
    };
    const onUp = () => {
      setActiveDrag(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startEditorDrag = (index: 0 | 1, e: React.PointerEvent) => {
    e.preventDefault();
    const container = editorsContainerRef.current;
    if (!container) return;
    setActiveDrag(`editor-${index}`);
    setMaximizedLang(null);

    const isVerticalStack = layout === "left";
    const startSizes = [...editorSizes] as [number, number, number];
    const startCoord = isVerticalStack ? e.clientY : e.clientX;
    const rect = container.getBoundingClientRect();
    const totalPx = isVerticalStack ? rect.height : rect.width;

    const onMove = (ev: PointerEvent) => {
      if (totalPx <= 0) return;
      const deltaPct =
        (((isVerticalStack ? ev.clientY : ev.clientX) - startCoord) / totalPx) *
        100;
      const next = [...startSizes] as [number, number, number];
      const combined = startSizes[index] + startSizes[index + 1];
      const clampedFirst = clamp(
        startSizes[index] + deltaPct,
        10,
        combined - 10,
      );
      next[index] = clampedFirst;
      next[index + 1] = combined - clampedFirst;
      setEditorSizes(next);
    };
    const onUp = () => {
      setActiveDrag(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const toggleMaximize = (lang: WebLang) => {
    if (maximizedLang === lang) {
      setMaximizedLang(null);
      setEditorSizes([33.33, 33.33, 33.34]);
      return;
    }
    setMaximizedLang(lang);
    const idx = LANG_ORDER.indexOf(lang);
    const next: [number, number, number] = [10, 10, 10];
    next[idx] = 80;
    setEditorSizes(next);
  };

  const exportHtml = () => {
    const html = compileWebPen(pen, { bridge: false });
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${pen.title.replace(/\W+/g, "-").toLowerCase() || "pen"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    if (window.confirm("Reset this pen to the starter demo?")) {
      setPen({ ...DEFAULT_PEN });
    }
  };

  const handleSave = async () => {
    if (onSaveToWorkspace) {
      await onSaveToWorkspace(pen);
      setSaveNotice("Saved to workspace");
    } else {
      setSaveNotice("Sign in to save to workspace");
    }
    setTimeout(() => setSaveNotice(null), 3000);
  };

  if (!ready) return null;

  const editorsVertical = layout === "left";
  const mainHorizontal = layout === "left";

  const editorsView = (
    <div
      ref={editorsContainerRef}
      className={`${styles.splitContainer} ${editorsVertical ? styles.splitCol : styles.splitRow}`}
    >
      {LANG_ORDER.map((lang, idx) => (
        <div key={lang} style={{ display: "contents" }}>
          <div
            className={styles.paneSlot}
            style={{
              flexBasis: `${editorSizes[idx]}%`,
              flexGrow: 0,
              flexShrink: 0,
            }}
          >
            <EditorPanel
              lang={lang}
              value={pen[lang]}
              onChange={(val) => updatePen({ [lang]: val })}
              dark={dark}
              maximized={maximizedLang === lang}
              onToggleMaximize={() => toggleMaximize(lang)}
            />
          </div>
          {idx < 2 && (
            <div
              role="separator"
              aria-orientation={editorsVertical ? "horizontal" : "vertical"}
              onPointerDown={(e) => startEditorDrag(idx as 0 | 1, e)}
              className={`${styles.splitter} ${
                editorsVertical
                  ? styles.splitterHorizontal
                  : styles.splitterVertical
              } ${activeDrag === `editor-${idx}` ? styles.splitterActive : ""}`}
            />
          )}
        </div>
      ))}
    </div>
  );

  const previewView = (
    <div className={styles.previewColumn}>
      <div ref={previewBoxRef} className={styles.previewFrameWrap}>
        <iframe
          ref={frameRef}
          title="Web Pen Preview"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className={`${styles.previewIframe} ${
            activeDrag ? styles.previewIframeDragging : ""
          }`}
        />
        <span className={styles.sizeBadge}>
          {viewportSize.w} × {viewportSize.h}
        </span>
      </div>
      <ConsoleDrawer
        logs={logs}
        open={consoleOpen}
        onToggle={() => setConsoleOpen((o) => !o)}
        onClear={() => setLogs([])}
      />
    </div>
  );

  const layoutButton = (
    mode: LayoutMode,
    Icon: typeof PanelTop,
    title: string,
  ) => (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={() => setLayout(mode)}
      className={`${styles.layoutBtn} ${layout === mode ? styles.layoutBtnActive : ""}`}
    >
      <Icon size={14} />
    </button>
  );

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <input
            value={pen.title}
            onChange={(e) => updatePen({ title: e.target.value })}
            className={styles.titleInput}
            aria-label="Pen title"
          />
          <Button variant="primary" onClick={handleSave}>
            <Save size={13} />
            Save to Workspace
          </Button>
          {saveNotice && (
            <span className={styles.saveStatus}>{saveNotice}</span>
          )}
        </div>

        <div className={styles.toolbarRight}>
          <div className={styles.layoutGroup} role="group" aria-label="Layout">
            {layoutButton("top", PanelTop, "Editors top")}
            {layoutButton("left", PanelLeft, "Editors left")}
            {layoutButton("preview", Maximize2, "Preview fullscreen")}
          </div>

          <Button variant="secondary" onClick={() => setSettingsOpen(true)}>
            <Settings size={13} />
            Settings
          </Button>
          <Button variant="primary" onClick={() => runPen()}>
            <Play size={13} />
            Run <kbd className={styles.kbd}>⌘↵</kbd>
          </Button>
          <Button variant="secondary" onClick={exportHtml}>
            <Download size={13} />
            Export HTML
          </Button>
          <Button variant="secondary" onClick={handleReset}>
            <RotateCcw size={13} />
            Reset
          </Button>
        </div>
      </div>

      <div className={styles.workspace}>
        {layout === "preview" ? (
          previewView
        ) : (
          <div
            ref={mainContainerRef}
            className={`${styles.splitContainer} ${mainHorizontal ? styles.splitRow : styles.splitCol}`}
          >
            <div
              className={styles.paneSlot}
              style={{ flexBasis: `${mainRatio}%`, flexGrow: 0, flexShrink: 0 }}
            >
              {editorsView}
            </div>
            <div
              role="separator"
              aria-orientation={mainHorizontal ? "vertical" : "horizontal"}
              onPointerDown={startMainDrag}
              className={`${styles.splitter} ${
                mainHorizontal
                  ? styles.splitterVertical
                  : styles.splitterHorizontal
              } ${activeDrag === "main" ? styles.splitterActive : ""}`}
            />
            <div
              className={styles.paneSlot}
              style={{
                flexBasis: `${100 - mainRatio}%`,
                flexGrow: 0,
                flexShrink: 0,
              }}
            >
              {previewView}
            </div>
          </div>
        )}
      </div>

      {settingsOpen && (
        <PenSettingsModal
          pen={pen}
          onSave={updatePen}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
