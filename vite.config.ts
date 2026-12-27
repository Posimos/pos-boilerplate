import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'fs';
import cssInjectedByJs from 'vite-plugin-css-injected-by-js';

export default defineConfig({
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  plugins: [
    // The register loads bundle.js and nothing beside it, so styles have to be inside it.
    cssInjectedByJs(),
    {
      name: 'write-version',
      // Write a tiny version file alongside the bundle after every build.
      // The POS hot-reload polling watches this file instead of the bundle itself,
      // since it's guaranteed to change on every rebuild (it's just a timestamp).
      writeBundle(options) {
        const outDir = options.dir ?? 'dist';
        fs.writeFileSync(resolve(outDir, 'bundle.version'), Date.now().toString());
      },
    },
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/main.ts'),
      formats: ['es'],
      fileName: 'bundle',
    },
    rollupOptions: {
      output: {
        entryFileNames: 'bundle.js',
        // Single self-contained file — no chunk splitting.
        inlineDynamicImports: true,
      },
    },
    minify: true,
    sourcemap: false,
  },
});
