import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [tailwindcss(), sveltekit({ adapter: adapter({ fallback: 'index.html' }) })],
    server: {
      host: env.VITE_WEB_HOSTNAME || 'localhost',
      port: Number(env.VITE_WEB_PORT ?? 3000),
      strictPort: true,
      proxy: {
        '/api': 'http://localhost:3001',
        '/syncs': 'http://localhost:3001',
      },
    },
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0'),
    },
  };
});
