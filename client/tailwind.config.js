/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        sadat: {
          navy: '#183153',
          navyDark: '#001c3c',
          blue: '#315A7D',
          sky: '#396285',
          skyLight: '#aed6ff',
          bg: '#F8FAFC',
          surface: '#FFFFFF',
          border: '#E2E8F0',
          text: '#0F172A',
          muted: '#64748B',
          accent: '#1E40AF',
          gold: '#B48C36'
        },
        state: {
          successBg: '#F0FDF4',
          successText: '#166534',
          successBorder: '#BBF7D0',
          warningBg: '#FEF3C7',
          warningText: '#92400E',
          warningBorder: '#FDE68A',
          dangerBg: '#FEF2F2',
          dangerText: '#991B1B',
          dangerBorder: '#FECACA',
          infoBg: '#EFF6FF',
          infoText: '#1E40AF',
          infoBorder: '#BFDBFE'
        }
      },
      fontFamily: {
        arabic: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        cairo: ['Cairo', 'system-ui', 'sans-serif'],
        sans: ['Inter', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
