import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { createApiApp, ensureDatabaseReadyOnce } from './serverApp.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 3000;

async function startServer() {
  await ensureDatabaseReadyOnce();

  const app = createApiApp();

  // Serve book cover images statically from /covers (public/covers + legacy src/assets/images)
  app.use('/covers', express.static(path.resolve(__dirname, 'public/covers'), { maxAge: '7d' }));
  app.use('/covers', express.static(path.resolve(__dirname, 'src/assets/images'), { maxAge: '7d' }));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[PustakaNusa] Live service aktif di http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[PustakaNusa] Fatal server startup error:', err);
  process.exit(1);
});
