import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { buildApp } from '../src/app.ts';
import { createDb, type Db } from '../src/db/index.ts';
import { classrooms, users } from '../src/db/schema.ts';
import { hashPassword } from '../src/password.ts';

let db: Db;
let app: ReturnType<typeof buildApp>;

beforeEach(async () => {
  db = createDb(':memory:');
  app = buildApp({ db, jwtSecret: 'test-secret' });
  const passwordHash = await hashPassword('secreta');
  const user = db.insert(users).values({ email: 'a@aula.test', passwordHash }).returning().get();
  db.insert(classrooms).values({ userId: user.id, name: '3ro B' }).run();
});

const login = (payload: object) => app.inject({ method: 'POST', url: '/login', payload });
const me = (token?: string) =>
  app.inject({ url: '/me', headers: token ? { authorization: `Bearer ${token}` } : {} });

test('login y me devuelven el usuario con su aula, sin el hash', async () => {
  const res = await login({ email: ' A@aula.test ', password: 'secreta' });
  assert.equal(res.statusCode, 200);
  const meRes = await me(res.json().token);
  assert.equal(meRes.statusCode, 200);
  assert.deepEqual(meRes.json(), {
    id: 1,
    email: 'a@aula.test',
    classroom: { id: 1, name: '3ro B' },
  });
});

test('login da el mismo 401 con contraseña incorrecta y con email inexistente', async () => {
  const wrong = await login({ email: 'a@aula.test', password: 'otra' });
  const unknown = await login({ email: 'b@aula.test', password: 'secreta' });
  assert.equal(wrong.statusCode, 401);
  assert.equal(unknown.statusCode, 401);
  assert.deepEqual(wrong.json(), unknown.json());
});

test('login sin contraseña da 400', async () => {
  assert.equal((await login({ email: 'a@aula.test' })).statusCode, 400);
});

test('me rechaza token ausente, inválido o de un usuario borrado', async () => {
  const { token } = (await login({ email: 'a@aula.test', password: 'secreta' })).json();
  assert.equal((await me()).statusCode, 401);
  assert.equal((await me('basura')).statusCode, 401);
  db.delete(users).run();
  assert.equal((await me(token)).statusCode, 401);
});

test('me devuelve classroom null si el usuario no tiene aula', async () => {
  const { token } = (await login({ email: 'a@aula.test', password: 'secreta' })).json();
  db.delete(classrooms).run();
  assert.equal((await me(token)).json().classroom, null);
});
