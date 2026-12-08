/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#102A33", soft: "#1C3E49" },
        concrete: "#ECEFF0",
        line: "#D8DEE1",
        muted: "#4D5C66",
        faint: "#66757F",
        primary: { DEFAULT: "#0E7C86", dark: "#0A626B", tint: "#E2F2F3" },
        hazard: { DEFAULT: "#F2A900", tint: "#FFF3D1" },
        danger: { DEFAULT: "#B3321F", tint: "#FBE9E6" },
        ok: { DEFAULT: "#1D7A4A", tint: "#E3F4EA" },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Geist Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"Geist Mono Variable"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      keyframes: {
        pop: {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        fade: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
      },
      animation: {
        pop: "pop 160ms ease-out",
        fade: "fade 160ms ease-out",
      },
    },
  },
  plugins: [],
};
