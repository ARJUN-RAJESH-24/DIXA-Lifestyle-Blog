/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        editorial: {
          bg: "var(--color-bg)",
          ink: "var(--color-ink)",
          muted: "var(--color-muted)",
          border: "var(--color-border)",
          accent: "var(--color-accent)",
          surface: "var(--color-surface)",
          dark: "var(--color-dark)",
          "dark-text": "var(--color-dark-text)",
        },
      },
      fontFamily: {
        heading: ["var(--font-heading)", "Georgia", "serif"],
        body: ["var(--font-body)", "Georgia", "serif"],
        ui: ["var(--font-ui)", "Helvetica Neue", "sans-serif"],
      },
    },
  },
  plugins: [],
};
