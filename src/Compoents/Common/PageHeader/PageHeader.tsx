"use client";
import React, { useSyncExternalStore } from "react";
import styles from "@/Compoents/Modules/Playground/Playground.module.css";
import { Code2, Globe, LucideIcon, Moon, Sun, Zap } from "lucide-react";
import {
  PlaygroundMode,
  usePlaygroundStore,
} from "@/Compoents/Modules/Playground/store";
const emptySubscribe = () => () => {};

export default function PageHeader({
  children,
}: {
  children: React.ReactNode;
}) {
  const { mode, theme, set } = usePlaygroundStore();
  const ready = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const activeMode = ready ? mode : "code";
  const activeTheme = ready ? theme : "dark";

  const renderTab = (m: PlaygroundMode, Icon: LucideIcon, label: string) => (
    <button
      type="button"
      onClick={() => set({ mode: m })}
      className={`${styles.tabBtn} ${activeMode === m ? styles.tabBtnActive : ""}`}
    >
      <Icon size={14} />
      {label}
    </button>
  );
  return (
    <div className={styles.shell} data-theme={activeTheme}>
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
            onClick={() =>
              set({ theme: activeTheme === "dark" ? "light" : "dark" })
            }
            className={styles.iconBtn}
            aria-label="Toggle theme"
          >
            {activeTheme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button type="button" className={styles.primaryBtn}>
            Sign in
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}
