import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';

function getGitCommit(): string {
  if (process.env['VITE_GIT_COMMIT'] && process.env['VITE_GIT_COMMIT'] !== 'unknown') {
    return process.env['VITE_GIT_COMMIT'].slice(0, 7);
  }
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim();
  } catch {
    return 'unknown';
  }
}

function readChangelog(): string {
  try {
    return fs.readFileSync(path.resolve(__dirname, '../CHANGELOG.md'), 'utf-8');
  } catch {
    return '';
  }
}

/**
 * `virtual:changelog` exports CHANGELOG.md as a string. About imports it
 * dynamically, so it is its own chunk instead of part of the shell (#53).
 */
function changelogPlugin(): Plugin {
  const id = 'virtual:changelog';
  const resolved = `\0${id}`;
  return {
    name: 'homedash-changelog',
    resolveId: (source) => (source === id ? resolved : null),
    load: (source) => (source === resolved ? `export default ${JSON.stringify(readChangelog())};` : null),
  };
}

function getAppVersion(): string {
  const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf-8')) as { version?: string };
  return pkg.version ?? '0.0.0';
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), changelogPlugin()],
  define: {
    __APP_VERSION__: JSON.stringify(getAppVersion()),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
    __GIT_COMMIT__: JSON.stringify(getGitCommit()),
    __GIT_REPO__: JSON.stringify('streetratz/HomeDash'),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/assets': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/readyz': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/favicon.ico': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    // esbuild 0.28 cannot lower destructuring for Safari 14.0.
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14.1'],
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          query: ['@tanstack/react-query'],
          grid: ['react-grid-layout'],
        },
      },
    },
  },
});
