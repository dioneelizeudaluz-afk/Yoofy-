/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 900: '#04081a', 800: '#070d24', 700: '#0b1430', 600: '#101b3d', 500: '#16224a' },
        electric: { DEFAULT: '#2f7bff', soft: '#5c9dff', deep: '#1e5fd6' }
      },
      boxShadow: {
        glow: '0 0 32px rgba(47, 123, 255, 0.28)',
        'glow-sm': '0 0 12px rgba(47, 123, 255, 0.35)'
      }
    }
  },
  plugins: []
};
