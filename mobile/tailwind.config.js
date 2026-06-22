/** @type {import('tailwindcss').Config} */

// Colors are driven by CSS variables (see lib/theme.tsx). Toggling the theme
// updates the variables at the root, so every semantic token below flips
// between light and dark automatically — no per-screen `dark:` classes needed.
const withVar = (name) => `rgb(var(${name}) / <alpha-value>)`;

module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: withVar("--color-primary"),
          fg: withVar("--color-primary-fg"),
        },
        background: {
          DEFAULT: withVar("--color-background"),
          light: withVar("--color-background-light"),
          lighter: withVar("--color-background-lighter"),
        },
        surface: {
          DEFAULT: withVar("--color-surface"),
          light: withVar("--color-surface-light"),
        },
        text: {
          primary: withVar("--color-text-primary"),
          secondary: withVar("--color-text-secondary"),
          tertiary: withVar("--color-text-tertiary"),
        },
        border: {
          DEFAULT: withVar("--color-border"),
          light: withVar("--color-border-light"),
        },
        accent: {
          DEFAULT: withVar("--color-primary"),
          red: withVar("--color-red"),
          green: withVar("--color-green"),
        },
      },
    },
  },
  plugins: [],
};
