import jwt from '@fastify/jwt';
import Fastify, { type FastifyServerOptions } from 'fastify';
import type { Db } from './db/index.ts';
import { authRoutes } from './routes/auth.ts';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string };
    user: { sub: string };
  }
}

type AppOptions = { db: Db; jwtSecret: string; logger?: FastifyServerOptions['logger'] };

export function buildApp({ db, jwtSecret, logger = false }: AppOptions) {
  const app = Fastify({ logger });
  app.register(jwt, { secret: jwtSecret, sign: { expiresIn: '7d' } });
  app.register(authRoutes, { db });
  return app;
}
