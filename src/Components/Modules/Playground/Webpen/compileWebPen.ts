export interface PenState {
  title: string;
  html: string;
  css: string;
  js: string;
  cssLinks: string[];
  jsLinks: string[];
  updatedAt: number;
}

export interface ConsoleEntry {
  id: number;
  level: "log" | "warn" | "error" | "info";
  text: string;
  at: number;
}

/** Shape to POST to ByteSuite's workspace API when authenticated. */
export type SavePenHandler = (pen: PenState) => Promise<void>;

export const DEFAULT_PEN: PenState = {
  title: "Untitled Web Pen",
  html: `<em>Click the button</em>\n<button>Click Me!</button>\n<br/>\n<p>This is a paragraph text.</p>\n<b>This is a bold text.</b>`,
  css: `body { font-family: system-ui, sans-serif; padding: 16px; }\nbutton { padding: 10px; border: 3px solid transparent; outline: none; cursor: pointer; }\n.button-toggle { color: orange; background: transparent; border: 3px solid orange; }\np { color: green; }\n.p-toggle { color: royalblue; }\nb { color: crimson; }\n.bold-toggle { background: #fde68a; }`,
  js: `const button = document.querySelector("button");\nconst para = document.querySelector("p");\nconst bold = document.querySelector("b");\n\nbutton.addEventListener("click", () => {\n  button.classList.toggle("button-toggle");\n  para.classList.toggle("p-toggle");\n  bold.classList.toggle("bold-toggle");\n  console.log("Toggled classes");\n});`,
  cssLinks: [],
  jsLinks: [],
  updatedAt: 0,
};

const CONSOLE_BRIDGE = `<script>(function(){var s=function(l,a){try{parent.postMessage({source:"bytesuite-console",level:l,args:a.map(function(x){try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}})},"*")}catch(e){}};
["log","warn","error","info"].forEach(function(l){var o=console[l];console[l]=function(){s(l,[].slice.call(arguments));o.apply(console,arguments)}});
window.addEventListener("error",function(e){s("error",[e.message+" (line "+e.lineno+")"])});
window.addEventListener("unhandledrejection",function(e){s("error",["Unhandled rejection: "+e.reason])});})();</script>`;

const cleanUrls = (urls: string[]) =>
  urls.map((u) => u.trim()).filter((u) => /^https?:\/\//i.test(u));

const escapeAttr = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const escapeTagClose = (content: string, tag: "script" | "style") =>
  content.replace(new RegExp(`</${tag}`, "gi"), `<\\/${tag}`);

/** Compiles HTML, CSS, JS, and external CDN links into a standalone HTML document. */
export function compileWebPen(
  pen: PenState,
  opts: { bridge?: boolean } = {},
): string {
  const bridge = opts.bridge ?? true;
  const title = pen.title.replace(/</g, "&lt;");
  const links = cleanUrls(pen.cssLinks)
    .map((u) => `<link rel="stylesheet" href="${escapeAttr(u)}">`)
    .join("\n");
  const scripts = cleanUrls(pen.jsLinks)
    .map((u) => `<script src="${escapeAttr(u)}"></script>`)
    .join("\n");

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
${bridge ? CONSOLE_BRIDGE : ""}
${links}
<style>${escapeTagClose(pen.css, "style")}</style></head><body>
${pen.html}
${scripts}
<script>${escapeTagClose(pen.js, "script")}</script></body></html>`;
}
