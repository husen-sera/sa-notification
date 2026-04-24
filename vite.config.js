import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

// Read VITE_ vars from .env file directly (process.env doesn't have them during build)
function loadEnvFile() {
  const envPath = path.resolve(__dirname, '.env');
  if (!fs.existsSync(envPath)) return {};
  const vars = {};
  for (const line of fs.readFileSync(envPath, 'utf-8').split('\n')) {
    const match = line.match(/^(VITE_\w+)=(.*)$/);
    if (match) vars[match[1]] = match[2].trim();
  }
  return vars;
}

// Plugin to inject env vars into service worker at build time
function serviceWorkerEnvPlugin() {
  return {
    name: 'service-worker-env-injection',
    writeBundle() {
      const swTemplatePath = path.resolve(__dirname, 'public/sw.js');
      if (!fs.existsSync(swTemplatePath)) return;

      const env = loadEnvFile();
      const swContent = fs.readFileSync(swTemplatePath, 'utf-8');
      const keys = [
        'VITE_FIREBASE_API_KEY',
        'VITE_FIREBASE_AUTH_DOMAIN',
        'VITE_FIREBASE_PROJECT_ID',
        'VITE_FIREBASE_STORAGE_BUCKET',
        'VITE_FIREBASE_MESSAGING_SENDER_ID',
        'VITE_FIREBASE_APP_ID',
      ];

      let result = swContent;
      for (const key of keys) {
        result = result.replace(new RegExp(`__${key}__`, 'g'), env[key] || '');
      }

      const outPath = path.resolve(__dirname, 'dist/sw.js');
      fs.writeFileSync(outPath, result);
    },
  };
}

const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8'));

export default defineConfig({
  define: {
    APP_VERSION: JSON.stringify(pkg.version),
  },
  plugins: [react(), serviceWorkerEnvPlugin()],
  server: {
    port: 5180,
    proxy: {
      '/api': {
        target: 'http://localhost:3100',
        changeOrigin: true,
      },
    },
  },
});
