"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import Button from "@/Components/Common/CustomButton/Button";
import styles from "./Playground.module.css";

const METHOD_CLASSES = {
  GET: styles.methodGET,
  POST: styles.methodPOST,
  PUT: styles.methodPUT,
  DELETE: styles.methodDELETE,
} as const;

type HttpMethod = keyof typeof METHOD_CLASSES;

type ApiResponse =
  | {
      status: number;
      ms: number;
      size: number;
      headers: [string, string][];
      body: string;
    }
  | { error: string };

export default function ApiClient() {
  const [method, setMethod] = useState<HttpMethod>("GET");
  const [url, setUrl] = useState(
    "https://jsonplaceholder.typicode.com/todos/1",
  );
  const [body, setBody] = useState('{\n  "title": "hello"\n}');
  const [res, setRes] = useState<ApiResponse | null>(null);
  const [tab, setTab] = useState<"body" | "headers">("body");
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    const t = performance.now();
    try {
      // Direct mode for now; swap for POST /api/proxy once the backend exists (bypasses CORS)
      const r = await fetch(url, {
        method,
        headers:
          method === "GET" ? undefined : { "Content-Type": "application/json" },
        body: method === "GET" ? undefined : body,
      });
      const text = await r.text();
      let pretty = text;
      try {
        pretty = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // Keep raw text when response is not valid JSON
      }
      setRes({
        status: r.status,
        ms: Math.round(performance.now() - t),
        size: new Blob([text]).size,
        headers: Array.from(r.headers.entries()),
        body: pretty,
      });
    } catch {
      setRes({
        error: "Request failed (likely CORS). The backend proxy will fix this.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={styles.apiWrap}>
      <div className={styles.apiBar}>
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as HttpMethod)}
          className={`${styles.methodSelect} ${METHOD_CLASSES[method]}`}
          aria-label="HTTP Method"
        >
          {(Object.keys(METHOD_CLASSES) as HttpMethod[]).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="{{base_url}}/users"
          className={styles.urlInput}
          aria-label="Request URL"
        />
        <Button variant="primary" onClick={send} disabled={sending}>
          <Send size={14} />
          {sending ? "Sending…" : "Send"}
        </Button>
      </div>
      <div className={styles.splitGrid}>
        <div className={styles.apiBodyPane}>
          <div className={styles.apiPaneHeader}>Request Body (JSON)</div>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            spellCheck={false}
            className={styles.jsonTextarea}
            aria-label="Request Body"
          />
        </div>
        <div className={styles.apiResponsePane}>
          <div className={styles.apiResponseHeader}>
            <button
              type="button"
              onClick={() => setTab("body")}
              className={`${styles.resTab} ${tab === "body" ? styles.resTabActive : ""}`}
            >
              Response
            </button>
            <button
              type="button"
              onClick={() => setTab("headers")}
              className={`${styles.resTab} ${tab === "headers" ? styles.resTabActive : ""}`}
            >
              Headers
            </button>
            {res && !("error" in res) && (
              <span className={styles.statusMeta}>
                <b
                  className={
                    res.status < 400 ? styles.statusOk : styles.statusErr
                  }
                >
                  {res.status}
                </b>{" "}
                · {res.ms}ms · {res.size}B
              </span>
            )}
          </div>
          <pre className={styles.outputBody}>
            {!res ? (
              <span className={styles.placeholder}>
                Hit Send to see the response.
              </span>
            ) : "error" in res ? (
              <span className={styles.errorText}>{res.error}</span>
            ) : tab === "body" ? (
              res.body
            ) : (
              res.headers.map(([k, v]) => `${k}: ${v}`).join("\n")
            )}
          </pre>
        </div>
      </div>
    </div>
  );
}
