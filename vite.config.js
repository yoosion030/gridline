import { defineConfig } from 'vite';
import tailwindcss from 'tailwindcss';

export default defineConfig({
  base: './',
  esbuild: { jsx: 'automatic' },
  css: { postcss: { plugins: [tailwindcss({ content: ['./index.html', './src/**/*.{js,jsx}'] })] } },
});
