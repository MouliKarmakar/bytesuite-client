"use client";
import React, { useSyncExternalStore } from "react";
import styles from "./PageHeader.module.css";
import {LucideIcon, Moon, Sun, Zap } from "lucide-react";
import {
  PlaygroundMode,
  usePlaygroundStore,
} from "@/Compoents/Modules/Playground/store";
import Button from "@/Compoents/Common/CustomButton/Button";
import { headerTabs,headerTabsType } from "./PageHeaderConstants";
const emptySubscribe = () => () => { };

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
    <Button
      variant="tab"
      active={activeMode === m}
      onClick={() => set({ mode: m })}
    >
      <Icon size={14} />
      {label}
    </Button>
  );
  return (
    <div className="shell" data-theme={activeTheme}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.brand}>
            <Zap size={18} className={styles.brandIcon} />
            ByteSuite
          </div>
          <nav className={styles.nav}>
            {
              headerTabs.map((tab:headerTabsType) => (
                renderTab(tab.code, tab.Icon, tab.label)
              ))
            }
          </nav>
        </div>
        <div className={styles.headerRight}>
          <Button
            variant="icon"
            onClick={() =>
              set({ theme: activeTheme === "dark" ? "light" : "dark" })
            }
            aria-label="Toggle theme"
          >
            {activeTheme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </Button>
          <Button variant="primary">Sign in</Button>
        </div>
      </header>
      {children}
    </div>
  );
}