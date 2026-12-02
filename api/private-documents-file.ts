// Explicit Vercel Function target for GET /api/private-documents/:fileId.
// vercel.json rewrites the public URL here and passes fileId as a query parameter.
// @ts-ignore The production build generates this bundled server entry before Vercel packages functions.
import serverModule from '../dist/server.cjs';

const app = (serverModule as any).default ?? (serverModule as any).app ?? serverModule;

export default function handler(req: any, res: any) {
  const fileId = String(req.query?.fileId || '');
  if (!fileId) return res.status(400).json({ error: 'File reference is required.' });
  req.url = `/api/private-documents/${encodeURIComponent(fileId)}`;
  return app(req, res);
}
