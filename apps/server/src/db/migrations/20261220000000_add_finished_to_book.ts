import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.alterTable('book', (table) => {
    table.boolean('finished').notNullable().defaultTo(false);
    table.boolean('koreader_finished').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.alterTable('book', (table) => {
    table.dropColumn('finished');
    table.dropColumn('koreader_finished');
  });
}
