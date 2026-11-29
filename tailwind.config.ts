import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        paper: "var(--paper)",
        "paper-2": "var(--paper-2)",
        "paper-3": "var(--paper-3)",
        ink: "var(--ink)",
        "ink-soft": "var(--ink-soft)",
        red: "var(--red)",
        "red-soft": "var(--red-soft)",
        green: "var(--green)",
        "green-soft": "var(--green-soft)",
        desk: "var(--desk)",
        rule: "var(--rule)",
        pencil: "var(--pencil)"
      },
      fontFamily: {
        ui: ["var(--font-ui)", "var(--font-tamil-ui)", "var(--font-hindi-ui)", "system-ui", "sans-serif"],
        doc: ["var(--font-ui)", "var(--font-tamil-ui)", "var(--font-hindi-ui)", "system-ui", "sans-serif"],
        mono: ["var(--font-ui)", "var(--font-tamil-ui)", "var(--font-hindi-ui)", "system-ui", "sans-serif"]
      },
      maxWidth: {
        page: "78rem",
        doc: "44rem",
        prose: "38rem"
      },
      keyframes: {
        "stamp-land": {
          "0%": { opacity: "0", transform: "scale(1.7) rotate(-14deg)" },
          "65%": { opacity: "1", transform: "scale(0.96) rotate(-6deg)" },
          "100%": { opacity: "0.94", transform: "scale(1) rotate(-6deg)" }
        },
        "rise-in": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        "draw-underline": {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" }
        },
        "sweep-highlight": {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" }
        }
      },
      animation: {
        "stamp-land": "stamp-land 640ms cubic-bezier(0.2, 0.9, 0.25, 1) both",
        "rise-in": "rise-in 520ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        "draw-underline": "draw-underline 620ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        "sweep-highlight": "sweep-highlight 520ms cubic-bezier(0.2, 0.8, 0.2, 1) both"
      }
    }
  },
  plugins: []
};

export default config;
