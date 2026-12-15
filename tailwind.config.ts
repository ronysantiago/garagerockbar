import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: { extend: { colors: { garage: { ink: "#0d0c0c", panel: "#171414", red: "#e53935", gold: "#f2bd55" } } } },
  plugins: [],
};
export default config;
