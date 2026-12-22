/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./popup.html', './dashboard.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        vault: {
          bg: 'var(--vault-bg)',
          sidebar: 'var(--vault-sidebar)',
          card: 'var(--vault-card)',
          cardHover: 'var(--vault-card-hover)',
          border: 'var(--vault-border)',
          borderSubtle: 'var(--vault-border-subtle)',
          text: 'var(--vault-text)',
          textMuted: 'var(--vault-text-muted)',
          textDim: 'var(--vault-text-dim)',
          accent: 'var(--vault-accent)',
          accentHover: 'var(--vault-accent-hover)',
          accentSoft: 'var(--vault-accent-soft)',
          cyan: '#22D3EE',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(0,0,0,0.28), 0 0 0 1px rgba(255,255,255,0.03)',
        panel: '0 16px 48px rgba(0,0,0,0.45)',
      },
    },
  },
  plugins: [],
};
