import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { Readable } from 'node:stream';
import type { Plugin } from 'vite';

function localApi(env: Record<string, string>): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      for (const name of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY', 'SUPABASE_JWKS_URL', 'BLOB_READ_WRITE_TOKEN']) {
        if (env[name]) process.env[name] = env[name];
      }
      server.middlewares.use(async (req, res, next) => {
        const match = req.url?.match(/^\/api\/(upload|list|likes|comments|avatars|polls|dodge|arcade|activity)(?:\?|$)/);
        if (!match) return next();
        try {
          const module = await server.ssrLoadModule('/api/' + match[1] + '.ts');
          const handler = module[req.method || 'GET'];
          if (!handler) { res.statusCode = 405; res.end(); return; }
          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (value) headers.set(key, Array.isArray(value) ? value.join(', ') : value);
          }
          const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
          const request = new Request('http://localhost' + req.url, {
            method: req.method, headers,
            ...(hasBody ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
          } as RequestInit);
          const response: Response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          server.config.logger.error('로컬 API 처리 실패: ' + String(error));
          res.statusCode = 500;
          res.end('요청을 처리하지 못했습니다.');
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react(), localApi(env)],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
