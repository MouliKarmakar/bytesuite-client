"use client";

import { useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { Play, Eraser } from "lucide-react";
import { usePlaygroundStore, LANGS } from "./store";
import Button from "@/Components/Common/CustomButton/Button";
import styles from "./Playground.module.css";

const Monaco = dynamic(() => import("@monaco-editor/react"), { ssr: false });

async function runJs(code: string): Promise<string> {
  const out: string[] = [];
  const fmt = (args: unknown[]) =>
    args
      .map((x) =>
        typeof x === "object" ? JSON.stringify(x, null, 2) : String(x),
      )
      .join(" ");
  const mockConsole = {
    log: (...args: unknown[]) => out.push(fmt(args)),
    error: (...args: unknown[]) => out.push("ERR " + fmt(args)),
    warn: (...args: unknown[]) => out.push(fmt(args)),
  };
  try {
    await new Function("console", `return (async()=>{${code}\n})()`)(
      mockConsole,
    );
  } catch (e) {
    out.push(String(e));
  }
  return out.join("\n");
}

export default function CodePane() {
  const { lang, codes, output, running, theme, set, setCode } =
    usePlaygroundStore();
  const activeLang = lang in LANGS ? lang : "javascript";
  const cfg = LANGS[activeLang];
  const code = codes[activeLang] ?? cfg.code;

  const run = useCallback(async () => {
    set({ running: true, output: "Running…" });
    const t = performance.now();
    let res = "";

    if (activeLang === "javascript") {
      res = await runJs(code);
    } else if (activeLang === "typescript") {
      try {
        const { transform } = await import("sucrase");
        const { code: transpiled } = transform(code, {
          transforms: ["typescript"],
        });
        res = await runJs(transpiled);
      } catch (e) {
        res = String(e);
      }
    } else {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl) {
        res = `[${activeLang}] needs the backend runner (NEXT_PUBLIC_API_URL not configured). JavaScript runs locally in the browser.`;
      } else {
        try {
          const r = await fetch(`${apiUrl}/api/execute`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ language: activeLang, code }),
          });
          const j = await r.json();
          res = j.stdout ?? j.error?.message ?? JSON.stringify(j);
        } catch {
          res = `[${activeLang}] needs the backend runner (coming in the next step). JavaScript runs locally in the browser.`;
        }
      }
    }

    set({
      running: false,
      output: `${res}\n\n— finished in ${Math.round(performance.now() - t)}ms`,
    });
  }, [activeLang, code, set]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        run();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [run]);

  return (
    <div className={styles.splitGrid}>
      <section className={styles.editorPane}>
        <div className={styles.paneToolbar}>
          <span className={styles.fileName}>{cfg.file}</span>
          <div className={styles.toolbarActions}>
            <Button variant="secondary" onClick={() => setCode("")}>
              <Eraser size={14} />
              Clear
            </Button>
            <Button variant="primary" onClick={run} disabled={running}>
              <Play size={14} />
              Run <kbd className={styles.kbd}>⌘↵</kbd>
            </Button>
          </div>
        </div>
        <div className={styles.editorWrap}>
          <Monaco
            height="100%"
            language={activeLang}
            value={code}
            onChange={(v) => setCode(v ?? "")}
            theme={theme === "dark" ? "vs-dark" : "vs-light"}
            options={{
              fontSize: 14,
              fontFamily: "var(--font-geist-mono), JetBrains Mono, monospace",
              minimap: { enabled: false },
              padding: { top: 12 },
            }}
          />
        </div>
      </section>
      <section className={styles.outputPane}>
        <div className={styles.outputHeader}>Output</div>
        <pre className={styles.outputBody}>
          {output || (
            <span className={styles.placeholder}>
              Click Run to see output here.
            </span>
          )}
        </pre>
      </section>
    </div>
  );
}
