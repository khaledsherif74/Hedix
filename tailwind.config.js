const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        'surface-2': token('surface-2'),
        line: token('line'),
        track: token('track'),
        ink: token('ink'),
        subtle: token('subtle'),
        brand: token('brand'),
        'brand-ink': token('brand-ink'),
        'brand-soft': token('brand-soft'),
        danger: token('danger'),
        ok: token('ok'),
        warn: token('warn'),
        info: token('info'),
        ser2: token('ser2'),
        ser3: token('ser3'),
        locker: token('locker'),
        brass: token('brass'),
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '10px',
        md: '12px',
        lg: '18px',
        xl: '22px',
      },
      boxShadow: {
        sm: '0 1px 2px rgba(26,26,30,.04), 0 10px 30px -12px rgba(26,26,30,.10)',
        card: '0 1px 2px rgba(26,26,30,.04), 0 10px 30px -12px rgba(26,26,30,.10)',
        lg: '0 8px 24px -8px rgba(26,26,30,.20)',
        xl: '0 20px 50px -12px rgba(26,26,30,.28)',
      },
      fontFamily: {
        sans: [
          'Manrope',
          '"Noto Sans Arabic"',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          'Tahoma',
          'Arial',
          'sans-serif',
        ],
        mono: ['"DM Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
