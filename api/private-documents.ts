// Explicit Vercel Function for listing private evidence.
// The Express app retains Firebase authentication and Admin-only authorization.
// @ts-ignore The production build generates this bundled server entry before Vercel packages functions.
import serverModule from '../dist/server.cjs';

const app = (serverModule as any).default ?? (serverModule as any).app ?? serverModule;

export default function handler(req: any, res: any) {
  return app(req, res);
}
