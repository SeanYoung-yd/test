import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          900: 'var(--color-brand-900)',
          800: 'var(--color-brand-800)',
          700: 'var(--color-brand-700)',
          600: 'var(--color-brand-600)',
        },
        page: 'var(--color-bg-page)',
        surface: 'var(--color-bg-surface)',
        subtle: 'var(--color-bg-subtle)',
        line: 'var(--color-border)',
        'line-strong': 'var(--color-border-strong)',
        ink: 'var(--color-text-primary)',
        'ink-secondary': 'var(--color-text-secondary)',
        'ink-muted': 'var(--color-text-muted)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
        info: 'var(--color-info)',
      },
      fontFamily: {
        sans: ['Inter', 'PingFang SC', 'Microsoft YaHei', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
        control: '8px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,.04)',
        overlay: '0 8px 24px rgba(15,23,42,.06)',
      },
      screens: {
        md: '768px',
        xl: '1280px',
        '2xl': '1440px',
      },
      transitionDuration: {
        150: '150ms',
        200: '200ms',
        250: '250ms',
      },
    },
  },
  plugins: [],
};

export default config;
