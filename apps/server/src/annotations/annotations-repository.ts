import { Annotation, AnnotationType, KoReaderAnnotation } from '@legis/common';
import { db } from '../knex';

export class AnnotationsRepository {
  static async getByBookMd5(md5: string, deviceId?: string): Promise<Annotation[]> {
    let query = db<Annotation>('annotation').where({ book_md5: md5 }).orderBy('datetime', 'desc');

    if (deviceId) {
      query = query.where({ device_id: deviceId });
    }

    const annotations = await query;

    return annotations.map((a) => ({
      ...a,
      pos0: a.pos0 ? JSON.parse(a.pos0 as string) : undefined,
      pos1: a.pos1 ? JSON.parse(a.pos1 as string) : undefined,
      deleted: Boolean(a.deleted_at),
    }));
  }

  static async getByType(
    md5: string,
    type: AnnotationType,
    deviceId?: string
  ): Promise<Annotation[]> {
    const annotations = await this.getByBookMd5(md5, deviceId);
    return annotations.filter((a) => a.annotation_type === type);
  }

  static async getByDeviceId(deviceId: string): Promise<Annotation[]> {
    const annotations = await db<Annotation>('annotation')
      .where({ device_id: deviceId })
      .orderBy('datetime', 'desc');

    return annotations.map((a) => ({
      ...a,
      pos0: a.pos0 ? JSON.parse(a.pos0 as string) : undefined,
      pos1: a.pos1 ? JSON.parse(a.pos1 as string) : undefined,
    }));
  }

  static async bulkInsert(
    bookMd5: string,
    deviceId: string,
    koreaderAnnotations: KoReaderAnnotation[],
    trx?: any
  ): Promise<void> {
    if (koreaderAnnotations.length === 0) {
      return;
    }

    const annotations = koreaderAnnotations.map((ka) =>
      this.convertFromKoReader(bookMd5, deviceId, ka)
    );

    const insertAnnotations = async (transaction: any) => {
      for (const annotation of annotations) {
        await transaction('annotation')
          .insert(annotation)
          .onConflict(['book_md5', 'device_id', 'page_ref', 'datetime'])
          .merge([
            'text',
            'note',
            'datetime_updated',
            'chapter',
            'updated_at',
            'drawer',
            'color',
            'deleted_at',
          ]);
      }
    };

    if (trx) {
      await insertAnnotations(trx);
    } else {
      await db.transaction(insertAnnotations);
    }
  }

  static async insert(
    annotation: Omit<Annotation, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Annotation> {
    const annotationToInsert = {
      ...annotation,
      pos0: typeof annotation.pos0 === 'object' ? JSON.stringify(annotation.pos0) : annotation.pos0,
      pos1: typeof annotation.pos1 === 'object' ? JSON.stringify(annotation.pos1) : annotation.pos1,
    };

    const [inserted] = await db<Annotation>('annotation').insert(annotationToInsert).returning('*');

    return {
      ...inserted,
      pos0: inserted.pos0 ? JSON.parse(inserted.pos0 as string) : undefined,
      pos1: inserted.pos1 ? JSON.parse(inserted.pos1 as string) : undefined,
    };
  }

  static async update(
    id: number,
    updates: Partial<
      Omit<Annotation, 'id' | 'book_md5' | 'device_id' | 'created_at' | 'updated_at'>
    >
  ): Promise<number> {
    const updatesToApply = {
      ...updates,
      pos0:
        updates.pos0 && typeof updates.pos0 === 'object'
          ? JSON.stringify(updates.pos0)
          : updates.pos0,
      pos1:
        updates.pos1 && typeof updates.pos1 === 'object'
          ? JSON.stringify(updates.pos1)
          : updates.pos1,
    };

    return db('annotation').where({ id }).update(updatesToApply);
  }

  static async delete(id: number): Promise<number> {
    return db('annotation').where({ id }).delete();
  }

  static async deleteByBookMd5(md5: string): Promise<number> {
    return db('annotation').where({ book_md5: md5 }).delete();
  }

  static async getCountsByType(md5: string): Promise<Record<AnnotationType, number>> {
    const counts = await db('annotation')
      .where({ book_md5: md5 })
      .whereNull('deleted_at')
      .select('annotation_type')
      .count('* as count')
      .groupBy('annotation_type');

    const result: Record<AnnotationType, number> = {
      highlight: 0,
      note: 0,
      bookmark: 0,
    };

    counts.forEach((row: any) => {
      result[row.annotation_type as AnnotationType] = Number(row.count);
    });

    return result;
  }

  static async getDeletedCount(md5: string): Promise<number> {
    const result = await db('annotation')
      .where({ book_md5: md5 })
      .whereNotNull('deleted_at')
      .count('* as count')
      .first();

    return result ? Number(result.count) : 0;
  }

  private static convertFromKoReader(
    bookMd5: string,
    deviceId: string,
    ka: KoReaderAnnotation
  ): Omit<Annotation, 'id' | 'created_at' | 'updated_at'> {
    let type: AnnotationType;
    if (!ka.drawer && !ka.color && !ka.pos0 && !ka.pos1) {
      type = 'bookmark';
    } else if (ka.note && ka.text) {
      type = 'note';
    } else {
      type = 'highlight';
    }

    return {
      book_md5: bookMd5,
      device_id: deviceId,
      annotation_type: type,
      text: ka.text,
      note: ka.note,
      drawer: ka.drawer,
      color: ka.color,
      chapter: ka.chapter,
      pageno: ka.pageno,
      page_ref: String(ka.page),
      total_pages: ka.total_pages,
      pos0: ka.pos0 ? JSON.stringify(ka.pos0) : undefined,
      pos1: ka.pos1 ? JSON.stringify(ka.pos1) : undefined,
      datetime: ka.datetime,
      datetime_updated: ka.datetime_updated,
    };
  }

  static async markAsDeleted(id: number): Promise<number> {
    return db('annotation').where({ id }).update({ deleted_at: db.fn.now() });
  }

  static async markManyAsDeleted(
    bookMd5: string,
    deviceId: string,
    identifiers: Array<{ page_ref: string; datetime: string }>,
    trx?: any
  ): Promise<number> {
    if (identifiers.length === 0) {
      return 0;
    }

    const executor = trx || db;

    const query = executor('annotation')
      .where({ book_md5: bookMd5, device_id: deviceId })
      .whereNull('deleted_at')
      .where((builder: any) => {
        identifiers.forEach(({ page_ref, datetime }) => {
          builder.orWhere({ page_ref, datetime });
        });
      })
      .update({ deleted_at: db.fn.now() });

    return query;
  }

  static async restore(id: number): Promise<number> {
    return db('annotation').where({ id }).update({ deleted_at: null });
  }
}
