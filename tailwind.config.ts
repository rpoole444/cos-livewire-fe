import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    darkMode: false,
    extend: {
      fontFamily: {
        sans: ["Lato", "Inter", "system-ui", "sans-serif"],
        display: ["Cinzel", "Cormorant Garamond", "Georgia", "serif"]
      },
      colors: {
        canvas: "rgb(var(--agg-rgb-bg) / <alpha-value>)",
        surface: "rgb(var(--agg-rgb-surface) / <alpha-value>)",
        foreground: "rgb(var(--agg-rgb-text) / <alpha-value>)",
        muted: "rgb(var(--agg-rgb-muted) / <alpha-value>)",
        line: "rgb(var(--agg-rgb-border) / <alpha-value>)",
        subtle: "rgb(var(--agg-rgb-subtle) / <alpha-value>)",
        accent: "rgb(var(--agg-rgb-accent) / <alpha-value>)",
        "accent-contrast": "rgb(var(--agg-rgb-on-accent) / <alpha-value>)",
        link: "rgb(var(--agg-rgb-link) / <alpha-value>)",
        warning: "rgb(var(--agg-rgb-warning) / <alpha-value>)",
        danger: "rgb(var(--agg-rgb-danger) / <alpha-value>)",
        black: "#0B0C09",
        gold: "#C9962E",
        "sun-gold": "#E0B861",
        ivory: "#F4E7B8",
        copper: "#B86432",
        alpine: "#4F7870",
        pine: "#263F38",
        mist: "#F3DFA6"
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1536px'
      }
    }
  },
  plugins: []
};

export default config;
