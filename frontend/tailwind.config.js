/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#152946',
          ink: '#0E1E36',
          slate: '#172D4B',
          royal: '#1E4D7B',
          cyan: '#2F679B',
          cyanDeep: '#1E4D7B',
          blueSoft: '#E7EEF5',
          blueMuted: '#B9CCE2',
          teal: '#1F6F54',
          sageSoft: '#E4EFEA',
          amber: '#C59636',
          amberBright: '#D9AE4E',
          gold: '#C59636',
          goldBright: '#D9AE4E',
          goldSoft: '#F5ECD7',
          goldDeep: '#8A6316',
          paper: '#FAF6EE',
          paperDim: '#F1EAD9',
          ivory: '#FFFDF8',
          border: '#E0D6C3',
        },
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        editorial: '0 16px 36px -16px rgba(21, 41, 70, 0.16)',
      },
    },
  },
  plugins: [],
};
