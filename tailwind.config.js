/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        rajdhani: ['Rajdhani', 'sans-serif'],
        sans: ['IBM Plex Sans', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      },
      colors: {
        surface: '#161b22',
        card: '#1c2128',
        border: '#30363d',
        muted: '#7d8590',
        text: '#e6edf3',
      },
      backgroundImage: {
        'grid-pattern': "linear-gradient(rgba(48,54,61,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(48,54,61,.3) 1px, transparent 1px)",
      },
      backgroundSize: {
        'grid': '40px 40px',
      }
    },
  },
  plugins: [],
};
