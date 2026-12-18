/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'dark-brown': '#211B17',
        'walnut-brown': '#654B38',
        'vintage-gold': '#B69A73',
        'old-paper': '#E6D7BB',
        cream: '#F4EBDD',
        sepia: '#A67C52',
        'muted-olive': '#77745A',
        'text-dark': '#30271F',
        'text-light': '#F4EBDD',
        'wax-crimson': '#7B2D26',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        decorative: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        story: ['"Lora"', 'Georgia', 'serif'],
        hand: ['"Caveat"', '"Dancing Script"', 'cursive'],
        script: ['"Dancing Script"', 'cursive'],
        ui: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        polaroid: '0 10px 24px -6px rgba(33, 27, 23, 0.35), 0 3px 8px -2px rgba(33, 27, 23, 0.2)',
        book: '0 25px 60px -15px rgba(15, 10, 7, 0.65), 0 0 0 1px rgba(182, 154, 115, 0.22)',
        paper: '0 6px 20px rgba(48, 39, 31, 0.14), inset 0 0 40px rgba(166, 124, 82, 0.08)',
      },
    },
  },
  plugins: [],
};
