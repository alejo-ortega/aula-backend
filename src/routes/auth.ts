import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { eq } from 'drizzle-orm';
import { Type } from 'typebox';
import type { Db } from '../db/index.ts';
import { classrooms, users } from '../db/schema.ts';
import { hashPassword, verifyPassword } from '../password.ts';

const ErrorResponse = Type.Object({
  statusCode: Type.Integer(),
  error: Type.String(),
  message: Type.String(),
});

const unauthorized = (message: string) => ({ statusCode: 401, error: 'Unauthorized', message });

export const authRoutes: FastifyPluginAsyncTypebox<{ db: Db }> = async (app, { db }) => {
  // Se compara contra este hash cuando el email no existe, para que el tiempo
  // de respuesta no revele qué emails están registrados.
  const dummyHash = await hashPassword('');

  app.post(
    '/login',
    {
      schema: {
        body: Type.Object({
          email: Type.String({ minLength: 1, maxLength: 254 }),
          password: Type.String({ minLength: 1, maxLength: 128 }),
        }),
        response: { 200: Type.Object({ token: Type.String() }), 401: ErrorResponse },
      },
    },
    async (request, reply) => {
      const email = request.body.email.trim().toLowerCase();
      const user = db.select().from(users).where(eq(users.email, email)).get();
      const valid = await verifyPassword(request.body.password, user?.passwordHash ?? dummyHash);
      if (!user || !valid) {
        return reply.code(401).send(unauthorized('Email o contraseña incorrectos'));
      }
      return { token: app.jwt.sign({ sub: String(user.id) }) };
    },
  );

  app.get(
    '/me',
    {
      onRequest: async (request) => {
        await request.jwtVerify();
      },
      schema: {
        response: {
          200: Type.Object({
            id: Type.Integer(),
            email: Type.String(),
            classroom: Type.Union([
              Type.Object({ id: Type.Integer(), name: Type.String() }),
              Type.Null(),
            ]),
          }),
          401: ErrorResponse,
        },
      },
    },
    async (request, reply) => {
      const me = db
        .select({
          id: users.id,
          email: users.email,
          classroom: { id: classrooms.id, name: classrooms.name },
        })
        .from(users)
        .leftJoin(classrooms, eq(classrooms.userId, users.id))
        .where(eq(users.id, Number(request.user.sub)))
        .get();
      // Token válido de un usuario que ya fue borrado
      if (!me) return reply.code(401).send(unauthorized('El usuario ya no existe'));
      return me;
    },
  );
};
