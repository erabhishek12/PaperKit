import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// @imgly/background-removal loads its ONNX Runtime WASM + model from the CDN at
// runtime (it overrides ort.env.wasm.wasmPaths). Vite still emits onnxruntime-web's
// default ~24 MB .wasm as an unused asset — drop it so the APK stays lean.
function dropUnusedOrtWasm() {
  return {
    name: 'drop-unused-ort-wasm',
    apply: 'build',
    generateBundle(_options, bundle) {
      for (const key of Object.keys(bundle)) {
        if (/ort-wasm[^/]*\.wasm$/.test(key)) delete bundle[key];
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), dropUnusedOrtWasm()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        // Split vendors into small per-package chunks. Keeps any single bundle
        // small enough for source-protection AST weaving on low-memory machines,
        // and lets the browser cache/load engines independently.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/.test(id)) return 'react';
          if (id.includes('pdf-lib')) return 'pdf-lib';
          if (id.includes('pdfjs-dist')) return 'pdfjs';
          if (id.includes('onnxruntime') || id.includes('@imgly')) return 'ort';
          if (id.includes('tesseract')) return 'tess';
          if (id.includes('docx') || id.includes('mammoth')) return 'office';
          if (id.includes('xlsx')) return 'xlsx';
          if (id.includes('lottie')) return 'lottie';
          if (id.includes('qpdf')) return 'qpdf';
          if (id.includes('@capacitor')) return 'capacitor';
          return 'vendor';
        },
      },
    },
  },
  // Pre-bundle lazily-imported engines so the dev server never reloads mid-tool.
  optimizeDeps: {
    include: [
      'docx', 'mammoth', 'pdf-lib', 'pdfjs-dist', 'tesseract.js',
      '@capacitor/core', '@capacitor/filesystem', '@capacitor/share',
      '@capacitor/app', '@capacitor-community/file-opener',
    ],
  },
});
