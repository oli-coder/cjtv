import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv, Plugin } from 'vite';
import path from 'path';
import {defineConfig} from 'vite';

interface GeographyLookup {
  type: 'countries' | 'states' | 'cities';
  countryCode?: string;
  stateCode?: string;
}

interface GeographyRecord {
  id?: number;
  name: string;
  iso2?: string;
}

const isCountryCode = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Z]{2}$/.test(value);
const isStateCode = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Z0-9]{2,3}$/.test(value);

const createLocalGeographyProxy = (apiKey: string): Plugin => {
  const cache = new Map<string, { expiresAt: number; options: GeographyRecord[] }>();
  const requestCounts = new Map<string, { startedAt: number; count: number }>();

  return {
    name: 'local-geography-api-proxy',
    configureServer(server) {
      server.middlewares.use('/api/geography', (request, response, next) => {
        if (request.method !== 'POST') {
          response.statusCode = 405;
          response.setHeader('Allow', 'POST');
          response.end();
          return;
        }

        const clientIp = request.socket.remoteAddress || 'local';
        const now = Date.now();
        const requestWindow = requestCounts.get(clientIp);
        if (requestWindow && now - requestWindow.startedAt < 10 * 60 * 1000) {
          if (requestWindow.count >= 60) {
            response.statusCode = 429;
            response.end(JSON.stringify({ error: 'Too many location lookups. Try again shortly.' }));
            return;
          }
          requestWindow.count += 1;
        } else {
          if (requestCounts.size >= 10000 && !requestCounts.has(clientIp)) {
            requestCounts.delete(requestCounts.keys().next().value!);
          }
          requestCounts.set(clientIp, { startedAt: now, count: 1 });
        }

        let body = '';
        request.on('data', (chunk: Buffer) => {
          body += chunk.toString();
          if (body.length > 1024) {
            response.statusCode = 413;
            response.end(JSON.stringify({ error: 'Location lookup request is too large.' }));
            request.destroy();
          }
        });
        request.on('end', () => {
          if (response.writableEnded) return;
          void (async () => {
            let lookup: GeographyLookup;
            try {
              lookup = JSON.parse(body) as GeographyLookup;
            } catch {
              response.statusCode = 400;
              response.end(JSON.stringify({ error: 'Invalid location lookup request.' }));
              return;
            }

            let endpoint: string;
            let type: GeographyLookup['type'];
            if (lookup?.type === 'countries') {
              endpoint = '/countries';
              type = 'countries';
            } else if (lookup?.type === 'states' && isCountryCode(lookup.countryCode)) {
              endpoint = `/countries/${lookup.countryCode}/states`;
              type = 'states';
            } else if (
              lookup?.type === 'cities' &&
              isCountryCode(lookup.countryCode) &&
              isStateCode(lookup.stateCode)
            ) {
              endpoint = `/countries/${lookup.countryCode}/states/${lookup.stateCode}/cities`;
              type = 'cities';
            } else {
              response.statusCode = 400;
              response.end(JSON.stringify({ error: 'Invalid location lookup request.' }));
              return;
            }

            const cached = cache.get(endpoint);
            if (cached && cached.expiresAt > Date.now()) {
              response.setHeader('Content-Type', 'application/json');
              response.end(JSON.stringify(cached.options));
              return;
            }
            if (!apiKey) {
              response.statusCode = 503;
              response.end(JSON.stringify({ error: 'Set CSC_API_KEY in .env.local to enable location suggestions.' }));
              return;
            }

            try {
              const apiResponse = await fetch(`https://api.countrystatecity.in/v1${endpoint}`, {
                headers: { 'X-CSCAPI-KEY': apiKey },
                signal: AbortSignal.timeout(10000),
              });
              if (!apiResponse.ok) {
                response.statusCode = apiResponse.status === 429 ? 429 : 502;
                response.end(JSON.stringify({ error: `Country State City API returned HTTP ${apiResponse.status}.` }));
                return;
              }

              const records: unknown = await apiResponse.json();
              if (!Array.isArray(records)) {
                response.statusCode = 502;
                response.end(JSON.stringify({ error: 'Country State City API returned an invalid response.' }));
                return;
              }
              const options = records.flatMap((record: GeographyRecord) => {
                if (!record || typeof record.name !== 'string' || !record.name) return [];
                if (type !== 'cities' && typeof record.iso2 !== 'string') return [];
                return [{
                  ...(typeof record.id === 'number' ? { id: record.id } : {}),
                  name: record.name,
                  ...(typeof record.iso2 === 'string' ? { iso2: record.iso2 } : {}),
                }];
              });
              if (cache.size >= 250) cache.delete(cache.keys().next().value!);
              cache.set(endpoint, { options, expiresAt: Date.now() + 12 * 60 * 60 * 1000 });
              response.setHeader('Content-Type', 'application/json');
              response.end(JSON.stringify(options));
            } catch (error) {
              console.error('Local Country State City API proxy request failed:', error);
              response.statusCode = 502;
              response.end(JSON.stringify({ error: 'Location service is temporarily unavailable.' }));
            }
          })();
        });
        request.on('error', (error: Error) => {
          console.error('Local geography proxy request failed:', error);
          if (!response.writableEnded) {
            response.statusCode = 400;
            response.end();
          }
        });
      });
    },
  };
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), createLocalGeographyProxy(env.CSC_API_KEY || '')],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
