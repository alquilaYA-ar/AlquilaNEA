import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

/**
 * Tokens de marca AlquilaNEA
 * - primary: naranja (acción principal, primary-600 = #ea580c = orange-600)
 * - secondary: azul marino (Inmobiliaria, secondary-900 = #1e3a8a = blue-900)
 * Se reutilizan las escalas de Tailwind para que las clases orange-* / blue-* existentes sigan coincidiendo.
 */
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          ...colors.orange,
          DEFAULT: colors.orange[600],
          foreground: "#ffffff",
        },
        secondary: {
          ...colors.blue,
          DEFAULT: colors.blue[900],
          foreground: "#ffffff",
        },
      },
      borderRadius: {
        control: "0.75rem", // inputs y botones (= rounded-xl)
        card: "1rem", // tarjetas (= rounded-2xl)
      },
    },
  },
  plugins: [],
};
export default config;
