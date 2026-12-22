/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        // Custom colors matching the new Deep Black & Violet Blue palette
        // Deep Black: #0B0B0F | Violet Blue: #6870FF | Soft White: #F4F6FF | Cool Gray: #8A8F98
        primary: {
          50: '#F4F6FF',
          100: '#E4E7FF',
          200: '#C9CEFF',
          300: '#A5ADFF',
          400: '#868DFF',
          500: '#6870FF', // Main Violet Blue
          600: '#5258E8',
          700: '#4146C8',
          800: '#3539A3',
          900: '#2E3182',
        },
        // Alias orange utility classes to the Violet Blue palette so all existing accents convert seamlessly
        orange: {
          50: '#F4F6FF',
          100: '#E4E7FF',
          200: '#C9CEFF',
          300: '#A5ADFF',
          400: '#868DFF',
          500: '#6870FF',
          600: '#5258E8',
          700: '#4146C8',
          800: '#3539A3',
          900: '#2E3182',
        },
        dark: {
          50: '#F4F6FF',  // Soft White
          100: '#E6E8F0',
          200: '#CBD0DC',
          300: '#AEB4C2',
          400: '#8A8F98', // Cool Gray
          500: '#686D77',
          600: '#4A4E58',
          700: '#2A2D36',
          800: '#16171F',
          900: '#0B0B0F', // Deep Black
          950: '#060609',
        }
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-gradient': 'linear-gradient(135deg, #0B0B0F 0%, #16171F 50%, #0B0B0F 100%)',
        'card-gradient': 'linear-gradient(180deg, rgba(22, 23, 31, 0.85) 0%, rgba(11, 11, 15, 0.95) 100%)',
        'orange-glow': 'linear-gradient(135deg, #6870FF 0%, #5258E8 100%)',
        'violet-glow': 'linear-gradient(135deg, #6870FF 0%, #5258E8 100%)',
      },
      boxShadow: {
        'glow': '0 0 20px rgba(104, 112, 255, 0.35)',
        'glow-lg': '0 0 40px rgba(104, 112, 255, 0.45)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        }
      }
    },
  },
  plugins: [],
}
