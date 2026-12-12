import { create } from "zustand";
import { persist } from "zustand/middleware";

export const LANGS = {
  javascript: {
    label: "JS",
    file: "main.js",
    code: '// Online JavaScript editor\nconsole.log("Hello, ByteSuite!");\n',
  },
  typescript: {
    label: "TS",
    file: "main.ts",
    code: 'const greet = (n: string): string => `Hello, ${n}!`;\nconsole.log(greet("ByteSuite"));\n',
  },
  python: {
    label: "PY",
    file: "main.py",
    code: 'print("Hello, ByteSuite!")\n',
  },
  go: {
    label: "GO",
    file: "main.go",
    code: 'package main\nimport "fmt"\nfunc main() {\n\tfmt.Println("Hello, ByteSuite!")\n}\n',
  },
  cpp: {
    label: "C++",
    file: "main.cpp",
    code: '#include <iostream>\nint main() {\n  std::cout << "Hello, ByteSuite!\\n";\n}\n',
  },
  java: {
    label: "JAVA",
    file: "Main.java",
    code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello, ByteSuite!");\n  }\n}\n',
  },
  csharp: {
    label: "C#",
    file: "Program.cs",
    code: 'using System;\nclass Program {\n  static void Main() {\n    Console.WriteLine("Hello, ByteSuite!");\n  }\n}\n',
  },
} as const;

export type Lang = keyof typeof LANGS;
export type PlaygroundMode = "code" | "api" | "web_pen" | "react" | "angular" | "vue";
export type PlaygroundTheme = "dark" | "light";

type PlaygroundState = {
  mode: PlaygroundMode;
  lang: Lang;
  codes: Partial<Record<Lang, string>>;
  output: string;
  running: boolean;
  theme: PlaygroundTheme;
  set: (partial: Partial<PlaygroundState>) => void;
  setCode: (code: string) => void;
};

// Guest state persists in localStorage (no login required)
export const usePlaygroundStore = create<PlaygroundState>()(
  persist(
    (set, get) => ({
      mode: "code",
      lang: "javascript",
      codes: {},
      output: "",
      running: false,
      theme: "dark",
      set: (partial) => set(partial),
      setCode: (code) =>
        set({ codes: { ...get().codes, [get().lang]: code } }),
    }),
    {
      name: "bytesuite-guest",
      partialize: (state) => ({
        lang: state.lang,
        codes: state.codes,
        mode: state.mode,
        theme: state.theme,
      }),
    }
  )
);