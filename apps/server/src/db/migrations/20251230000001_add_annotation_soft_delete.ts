import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('annotation', (table) => {
    table.timestamp('deleted_at').nullable();
  });

  await knex.raw(`
    CREATE INDEX idx_annotation_deleted_at 
    ON annotation(deleted_at) 
    WHERE deleted_at IS NOT NULL
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw('DROP INDEX IF EXISTS idx_annotation_deleted_at');

  await knex.schema.alterTable('annotation', (table) => {
    table.dropColumn('deleted_at');
  });
}
