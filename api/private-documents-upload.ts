// Explicit Vercel Function target for POST /api/private-documents/upload.
// vercel.json rewrites the public URL here; restore the Express route before dispatch.
// @ts-ignore The production build generates this bundled server entry before Vercel packages functions.
import serverModule from '../dist/server.cjs';

const app = (serverModule as any).default ?? (serverModule as any).app ?? serverModule;

export default function handler(req: any, res: any) {
  req.url = '/api/private-documents/upload';
  return app(req, res);
}
