"use client";

import { ChevronDown, ChevronUp, Terminal, Trash2 } from "lucide-react";
import type { ConsoleEntry } from "./compileWebPen";
import styles from "./WebPen.module.css";

const LEVEL_CLASS: Record<ConsoleEntry["level"], string> = {
  log: "",
  info: styles.consoleInfo,
  warn: styles.consoleWarn,
  error: styles.consoleError,
};

interface ConsoleDrawerProps {
  logs: ConsoleEntry[];
  open: boolean;
  onToggle: () => void;
  onClear: () => void;
}

export default function ConsoleDrawer({
  logs,
  open,
  onToggle,
  onClear,
}: ConsoleDrawerProps) {
  return (
    <div className={styles.consoleDrawer}>
      <div className={styles.consoleHeader}>
        <button
          type="button"
          onClick={onToggle}
          className={styles.consoleToggle}
        >
          <Terminal size={13} />
          Console
          <span className={styles.consoleCount}>{logs.length}</span>
          {open ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
        </button>
        {open && (
          <button
            type="button"
            onClick={onClear}
            className={styles.consoleClear}
          >
            <Trash2 size={12} />
            Clear Console
          </button>
        )}
      </div>
      {open && (
        <div className={styles.consoleBody}>
          {logs.length === 0 ? (
            <span className={styles.consoleEmpty}>
              No logs yet. Try console.log() in your JS.
            </span>
          ) : (
            logs.map((entry) => (
              <div
                key={entry.id}
                className={`${styles.consoleLine} ${LEVEL_CLASS[entry.level]}`}
              >
                <span className={styles.consoleTime}>
                  {new Date(entry.at).toLocaleTimeString([], { hour12: false })}
                </span>
                {entry.text}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
