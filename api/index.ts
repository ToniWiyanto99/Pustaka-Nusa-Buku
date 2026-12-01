import type { Request, Response } from 'express';
import { createApiApp } from '../serverApp.ts';

const app = createApiApp();

export default function handler(req: Request, res: Response) {
  const pnCover = req.query?.pn_cover;
  if (typeof pnCover === 'string' && pnCover.length > 0) {
    req.url = `/api/v1/covers/${encodeURIComponent(pnCover)}`;
  }
  return app(req, res);
}
