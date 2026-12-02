import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function siteTitle(isHub: boolean): Plugin {
  return {
    name: 'site-title',
    transformIndexHtml(html) {
      if (!isHub) return html;
      return html.replace(/<title>[^<]*<\/title>/, '<title>GovServe | QC eServices Hub</title>');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isHub = String(env.VITE_SITE || '').trim().toLowerCase() === 'hub';

  return {
    plugins: [
      react(),
      tailwindcss(),
      siteTitle(isHub),
    ],
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          sourcemap: false,
        },
      },
    },
    server: {
      host: true,
      port: 5173,
      strictPort: false,
      allowedHosts: true,
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
        '/ws': {
          target: 'http://localhost:5000',
          ws: true,
        },
      },
    },
  };
});
