"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import Button from "@/Components/Common/CustomButton/Button";
import type { PenState } from "./compileWebPen";
import styles from "./WebPen.module.css";

interface PenSettingsModalProps {
  pen: PenState;
  onSave: (partial: Partial<PenState>) => void;
  onClose: () => void;
}

export default function PenSettingsModal({
  pen,
  onSave,
  onClose,
}: PenSettingsModalProps) {
  const [css, setCss] = useState(pen.cssLinks.join("\n"));
  const [js, setJs] = useState(pen.jsLinks.join("\n"));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const toLines = (value: string) =>
    value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

  return (
    <div className={styles.modalBackdrop} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pen Settings"
        onClick={(e) => e.stopPropagation()}
        className={styles.modalCard}
      >
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Pen Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className={styles.iconAction}
            aria-label="Close settings"
          >
            <X size={16} />
          </button>
        </div>

        <label className={styles.modalLabel} htmlFor="pen-css-links">
          External stylesheets (one URL per line)
        </label>
        <textarea
          id="pen-css-links"
          className={styles.modalTextarea}
          value={css}
          onChange={(e) => setCss(e.target.value)}
          placeholder="https://cdn.jsdelivr.net/npm/water.css@2/out/water.css"
          spellCheck={false}
        />

        <label
          className={`${styles.modalLabel} ${styles.modalLabelSpaced}`}
          htmlFor="pen-js-links"
        >
          External scripts (one URL per line)
        </label>
        <textarea
          id="pen-js-links"
          className={styles.modalTextarea}
          value={js}
          onChange={(e) => setJs(e.target.value)}
          placeholder="https://cdn.tailwindcss.com"
          spellCheck={false}
        />

        <div className={styles.modalFooter}>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onSave({ cssLinks: toLines(css), jsLinks: toLines(js) });
              onClose();
            }}
          >
            Apply
          </Button>
        </div>
      </div>
    </div>
  );
}
