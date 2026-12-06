"use client";

import { useSyncExternalStore } from "react";
import {
  usePlaygroundStore,
  LANGS,
  type Lang,
} from "@/Components/Modules/Playground/store";
import CodePane from "@/Components/Modules/Playground/CodePane";
import ApiClient from "@/Components/Modules/Playground/ApiClient";
import WedPen from "@/Components/Modules/Playground/WedPen";
import styles from "@/Components/Modules/Playground/Playground.module.css";
import Button from "@/Components/Common/CustomButton/Button";

const emptySubscribe = () => () => {};

export default function PlayGroundPage() {
  const { mode, lang, set } = usePlaygroundStore();
  const ready = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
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
              <Button
                key={l}
                variant="lang"
                active={lang === l}
                title={l}
                onClick={() => set({ lang: l })}
              >
                {LANGS[l].label}
              </Button>
            ))}
          </aside>
        )}
        <main className={styles.main}>
          {mode === "code" ? (
            <CodePane />
          ) : mode === "web_pen" ? (
            <WedPen />
          ) : (
            <ApiClient />
          )}
        </main>
      </div>
    </>
  );
}
