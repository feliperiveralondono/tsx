/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Montserrat', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          primary: '#8454D1',
          'primary-hover': '#7343C0',
          'primary-light': '#F3EEFF',
          accent: '#00FFF1',
          'accent-light': 'rgba(0,255,241,0.12)',
          success: '#4CAF51',
          'success-light': '#E8F5E9',
          error: '#ED646F',
          'error-light': '#FFEBEE',
          warning: '#FFB300',
        },
        neutral: {
          50: '#F5F5F7',
          100: '#F0F0F0',
          200: '#E0E0E0',
          300: '#D0D0D0',
          400: '#B0B0B0',
          500: '#8B8799',
          600: '#565557',
          700: '#1A1A2E',
        },
        sidebar: {
          active: 'rgba(233,220,255,0.45)',
          'active-hover': 'rgba(233,220,255,0.65)',
          hover: '#F5F3FA',
          'logout-hover': '#FFF5F5',
        },
      },
      borderRadius: {
        xl: '12px',
        '2xl': '20px',
      },
      fontSize: {
        xxs: '10px',
        xs: '11px',
        sm: '12px',
        base: '13px',
        md: '14px',
        lg: '15px',
      },
      boxShadow: {
        card: '0 2px 20px rgba(0,0,0,0.06)',
        'card-hover': '0 2px 12px rgba(0,0,0,0.04)',
      },
    },
  },
  plugins: [],
};
