import { APP_BASE_HREF } from '@angular/common';
import { CommonEngine } from '@angular/ssr';
import express from 'express';
import http from 'node:http';
import https from 'node:https';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import bootstrap from './src/main.server';

function createBackendProxy(targetOrigin: string): express.RequestHandler {
  const target = new URL(targetOrigin);
  const client = target.protocol === 'https:' ? https : http;

  return (req, res, next) => {
    const proxyReq = client.request(
      {
        hostname: target.hostname,
        port: target.port || (target.protocol === 'https:' ? 443 : 80),
        path: req.originalUrl,
        method: req.method,
        headers: {
          ...req.headers,
          host: target.host
        }
      },
      (proxyRes) => {
        res.status(proxyRes.statusCode ?? 502);
        Object.entries(proxyRes.headers).forEach(([key, value]) => {
          if (value !== undefined) {
            res.setHeader(key, value);
          }
        });
        proxyRes.pipe(res);
      }
    );

    proxyReq.on('error', (err) => {
      console.error('Proxy error:', err.message);
      if (!res.headersSent) {
        res.status(502).json({ message: 'Backend API is unavailable.' });
      } else {
        next(err);
      }
    });

    req.pipe(proxyReq);
  };
}

export function app(): express.Express {
  const server = express();
  const serverDistFolder = dirname(fileURLToPath(import.meta.url));
  const browserDistFolder = resolve(serverDistFolder, '../browser');
  const indexHtml = join(serverDistFolder, 'index.server.html');

  const commonEngine = new CommonEngine();

  // Optional reverse proxy for single-origin deployments (e.g. Docker Compose)
  const apiProxyTarget = process.env['API_URL'];
  const siteUrl = (process.env['SITE_URL'] || '').replace(/\/$/, '');
  const backendPaths = ['/api', '/uploads', '/health', '/sitemap.xml', '/rss.xml', '/robots.txt'];

  if (apiProxyTarget) {
    const proxy = createBackendProxy(apiProxyTarget);
    server.use(backendPaths, proxy);
  } else {
    // Serve environment-aware robots.txt even without an API proxy
    server.get('/robots.txt', (req, res) => {
      const origin = siteUrl || `${req.protocol}://${req.headers.host}`;
      res.type('text/plain').send(
        `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /login\n\nSitemap: ${origin}/sitemap.xml\n`
      );
    });

    // Prevent SSR catch-all from recursively rendering backend routes when API_URL is unset
    server.use(backendPaths, (_req, res) => {
      res.status(503).json({ message: 'Backend API proxy is not configured (set API_URL).' });
    });
  }

  server.set('view engine', 'html');
  server.set('views', browserDistFolder);

  // Serve static files from /browser
  server.get('*.*', express.static(browserDistFolder, {
    maxAge: '1y'
  }));

  // Render Angular SSR for all other routes
  server.get('*', (req, res, next) => {
    const { protocol, originalUrl, baseUrl, headers } = req;

    commonEngine
      .render({
        bootstrap,
        documentFilePath: indexHtml,
        url: `${protocol}://${headers.host}${originalUrl}`,
        publicPath: browserDistFolder,
        providers: [{ provide: APP_BASE_HREF, useValue: baseUrl }]
      })
      .then((html) => res.send(html))
      .catch((err) => next(err));
  });

  return server;
}

function run(): void {
  const port = Number(process.env['PORT']) || 4000;
  const server = app();
  server.listen(port, () => {
    console.log(`TechPulse Angular SSR server listening on http://localhost:${port}`);
  });
}

run();
