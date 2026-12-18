import { fileURLToPath } from 'node:url';
import { defineConfig, normalizePath } from 'vite';

const fonts = normalizePath(fileURLToPath(new URL('../packages/react/src/styles/fonts.css', import.meta.url)));

export default defineConfig({
  cacheDir: fileURLToPath(new URL('../node_modules/.cache/storybook/vite', import.meta.url)),
  resolve: { dedupe: ['react', 'react-dom'] },
  optimizeDeps: { include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime'] },
  plugins: [{
    name: 'storybook-fonts',
    enforce: 'pre',
    transform(css, id) {
      if (id.split('?')[0] === fonts) {
        return css.replaceAll('./assets/fonts/', '../../assets/fonts/');
      }
    },
  }],
});
