import { eq } from 'drizzle-orm';
import { hashPassword } from '../password.ts';
import { createDb } from './index.ts';
import { classrooms, students, users } from './schema.ts';

const email = 'demo@aula.test';
const password = 'demo1234';

const db = createDb(process.env.DATABASE_PATH ?? 'aula.db');

if (db.select().from(users).where(eq(users.email, email)).get()) {
  console.log(`${email} ya existe, no se cambió nada`);
} else {
  const passwordHash = await hashPassword(password);
  db.transaction((tx) => {
    const user = tx.insert(users).values({ email, passwordHash }).returning().get();
    const classroom = tx
      .insert(classrooms)
      .values({ userId: user.id, name: 'Aula demo' })
      .returning()
      .get();
    tx.insert(students)
      .values([
        { classroomId: classroom.id, firstName: 'Ana', lastName: 'Pérez', birthDate: '2015-03-12' },
        { classroomId: classroom.id, firstName: 'Juan', lastName: 'Gómez', birthDate: '2015-08-27' },
      ])
      .run();
  });
  console.log(`Usuario creado: ${email} / ${password}`);
}
