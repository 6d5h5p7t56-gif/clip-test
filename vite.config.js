import { defineConfig } from 'vite';
export default defineConfig({ base: './', worker: { format: 'es' }, build: { target: 'safari26', chunkSizeWarningLimit: 4000 } });
