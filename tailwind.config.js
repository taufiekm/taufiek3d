/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        sand: '#e6a285',
        coral: '#db7a62',
        terracotta: '#c7644f',
        lavender: '#a486ce',
        space: '#0b0e1e',
      },
      boxShadow: {
        glass: '0 18px 48px -12px rgba(7, 9, 22, 0.58), 0 0 0 1px rgba(255, 226, 154, 0.14)',
        glow: '0 0 28px rgba(255, 210, 118, 0.32)',
      },
    },
  },
  plugins: [],
};
