import { buildApp } from './app.ts';
import { createDb } from './db/index.ts';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error('Falta JWT_SECRET (ver .env.example)');

const app = buildApp({
  db: createDb(process.env.DATABASE_PATH ?? 'aula.db'),
  jwtSecret,
  logger: true,
});

await app.listen({
  host: process.env.HOST ?? '127.0.0.1',
  port: Number(process.env.PORT ?? 3000),
});
