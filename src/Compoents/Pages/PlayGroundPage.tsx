"use client";

import { useSyncExternalStore } from "react";
import { Sun, Moon, Code2, Globe, Zap, type LucideIcon } from "lucide-react";
import {
  usePlaygroundStore,
  LANGS,
  type Lang,
  type PlaygroundMode,
} from "@/Compoents/Modules/Playground/store";
import CodePane from "@/Compoents/Modules/Playground/CodePane";
import ApiClient from "@/Compoents/Modules/Playground/ApiClient";
import styles from "@/Compoents/Modules/Playground/Playground.module.css";

const emptySubscribe = () => () => {};

export default function PlayGroundPage() {
  const { mode, lang, theme, set } = usePlaygroundStore();
  const ready = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!ready) return null;

  const renderTab = (m: PlaygroundMode, Icon: LucideIcon, label: string) => (
    <button
      type="button"
      onClick={() => set({ mode: m })}
      className={`${styles.tabBtn} ${mode === m ? styles.tabBtnActive : ""}`}
    >
      <Icon size={14} />
      {label}
    </button>
  );

  return (
    <div className={styles.shell} data-theme={theme}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.brand}>
            <Zap size={18} className={styles.brandIcon} />
            ByteSuite
          </div>
          <nav className={styles.nav}>
            {renderTab("code", Code2, "Code")}
            {renderTab("api", Globe, "API Client")}
          </nav>
        </div>
        <div className={styles.headerRight}>
          <button
            type="button"
            onClick={() => set({ theme: theme === "dark" ? "light" : "dark" })}
            className={styles.iconBtn}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button type="button" className={styles.primaryBtn}>
            Sign in
          </button>
        </div>
      </header>

      <div className={styles.banner}>
        <span>
          Guest mode: your work is saved in this browser only. Sign in to save
          to the cloud and collaborate.
        </span>
      </div>

      <div className={styles.workspace}>
        {mode === "code" && (
          <aside className={styles.sidebar}>
            {(Object.keys(LANGS) as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                title={l}
                onClick={() => set({ lang: l })}
                className={`${styles.langBtn} ${
                  lang === l ? styles.langBtnActive : ""
                }`}
              >
                {LANGS[l].label}
              </button>
            ))}
          </aside>
        )}
        <main className={styles.main}>
          {mode === "code" ? <CodePane /> : <ApiClient />}
        </main>
      </div>
    </div>
  );
}
