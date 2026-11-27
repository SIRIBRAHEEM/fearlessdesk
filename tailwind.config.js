/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        desk: {
          950: "#050B1A",
          900: "#081226",
          850: "#0B1D3A",
          800: "#10294F",
          700: "#173A6B",
        },
        c9: {
          blue: "#00AEEF",
          light: "#5BC2E7",
          pale: "#BFE6F7",
        },
        side: {
          blue: "#2E7CF6",
          red: "#F6465D",
        },
      },
      fontFamily: {
        display: ["'Barlow Condensed'", "sans-serif"],
        body: ["Barlow", "sans-serif"],
      },
    },
  },
  plugins: [],
};
