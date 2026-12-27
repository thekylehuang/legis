import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('annotation', (table) => {
    table.increments('id').primary();
    table.string('book_md5', 32).notNullable();
    table.string('device_id').notNullable();

    table.string('annotation_type', 20).notNullable();

    table.text('text');
    table.text('note');

    table.string('drawer', 50);
    table.string('color', 50);

    table.text('chapter');
    table.integer('pageno');
    table.text('page_ref');

    table.text('pos0');
    table.text('pos1');

    table.string('datetime').notNullable();
    table.string('datetime_updated');

    table.timestamps(true, true);

    table.foreign('book_md5').references('book.md5').onDelete('CASCADE');
    table.foreign('device_id').references('device.id').onDelete('CASCADE');

    table.unique(['book_md5', 'device_id', 'page_ref', 'datetime']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('annotation');
}
