"use client";

import { useSyncExternalStore } from "react";
import {
  usePlaygroundStore,
  LANGS,
  type Lang,
} from "@/Compoents/Modules/Playground/store";
import CodePane from "@/Compoents/Modules/Playground/CodePane";
import ApiClient from "@/Compoents/Modules/Playground/ApiClient";
import styles from "@/Compoents/Modules/Playground/Playground.module.css";

const emptySubscribe = () => () => {};

export default function PlayGroundPage() {
  const { mode, lang, set } = usePlaygroundStore();
  const ready = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!ready) return null;

  return (
    <>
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
    </>
  );
}
