import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#FFF8F3",
        coral: "#FF8A65",
        coffee: "#4E342E"
      },
      boxShadow: {
        soft: "0 20px 60px rgba(78, 52, 46, 0.10)"
      }
    }
  },
  plugins: []
};

export default config;
