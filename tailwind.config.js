/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        bg: '#F7F8FA',
        primary: { 50: '#ecfdf8', 100: '#d1faec', 200: '#a7f3d9', 500: '#0d9488', 600: '#0f766e', 700: '#115e59', 800: '#134e4a' },
        navy: { 50: '#eef2f8', 100: '#d9e2f0', 600: '#1e3a5f', 700: '#172f4e', 800: '#10233b', 900: '#0b1a2d' },
        ink: { 400: '#94a3b8', 500: '#64748b', 600: '#475569', 700: '#334155', 800: '#1e293b', 900: '#0f172a' },
      },
      borderRadius: { xl: '12px', '2xl': '14px' },
      boxShadow: { soft: '0 1px 2px rgba(15,23,42,.04), 0 4px 14px rgba(15,23,42,.05)', drawer: '-12px 0 40px rgba(15,23,42,.14)' },
    },
  },
  plugins: [],
};
