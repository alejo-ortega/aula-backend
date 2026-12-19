import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer().primaryKey({ autoIncrement: true }),
  // Siempre en minúsculas
  email: text().notNull().unique(),
  passwordHash: text('password_hash').notNull(),
});

export const classrooms = sqliteTable('classrooms', {
  id: integer().primaryKey({ autoIncrement: true }),
  // unique: cada usuario tiene una sola aula
  userId: integer('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text().notNull(),
});

export const students = sqliteTable(
  'students',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    classroomId: integer('classroom_id')
      .notNull()
      .references(() => classrooms.id, { onDelete: 'cascade' }),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    // Fecha sin hora, YYYY-MM-DD
    birthDate: text('birth_date').notNull(),
  },
  (table) => [index('students_classroom_id_idx').on(table.classroomId)],
);
