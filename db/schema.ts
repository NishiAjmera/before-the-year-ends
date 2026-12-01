import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
export const posts = sqliteTable('posts', {
 id: text('id').primaryKey(), title: text('title').notNull(), body: text('body').notNull(),
 date: text('date').notNull(), status: text('status').notNull().default('draft'),
 createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
});
export const settings = sqliteTable('settings', {
 key: text('key').primaryKey(), value: text('value').notNull(),
});
