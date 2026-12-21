/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#1d1d1f", muted: "#68686e", subtle: "#a1a1a6" },
        line: { DEFAULT: "#e5e5ea", soft: "#f0f0f3" },
        surface: "#f5f5f7",
        accent: { DEFAULT: "#6d28d9", hover: "#7c3aed", pressed: "#5b21b6", soft: "#f3eefe" },
        "mulah-red": "#ff0000",
        "primary-black": "#1f1f1f",
        "secondary-black": "#454545",
        "secondary-grey": "#89939e",
        // below are the colors for the icons
        "icon-grey": "#717171",
        "icon-black": "#1f1f1f",
        "icon-red-active": "#ff002e",
        // below are the colors for the membership cards
        "member-gold": "#D3AE0F",
      },
    },
  },

  plugins: [],
};
