export type AnnotationType = 'highlight' | 'note' | 'bookmark';

export type AnnotationPosition = {
  x: number;
  y: number;
  page: number;
};

export type Annotation = {
  id: number;
  book_md5: string;
  device_id: string;
  annotation_type: AnnotationType;

  text?: string;
  note?: string;

  drawer?: string;
  color?: string;

  chapter?: string;
  pageno?: number;
  page_ref: string;
  total_pages?: number;

  pos0?: string | AnnotationPosition;
  pos1?: string | AnnotationPosition;

  datetime: string;
  datetime_updated?: string;

  created_at: string;
  updated_at: string;
  deleted_at?: string;
  deleted?: boolean;
};

export type KoReaderAnnotation = {
  datetime: string;
  datetime_updated?: string;
  drawer?: string;
  color?: string;
  text?: string;
  text_edited?: boolean;
  note?: string;
  chapter?: string;
  pageno?: number;
  pageref?: string;
  page: number | string;
  total_pages?: number;
  pos0?: AnnotationPosition;
  pos1?: AnnotationPosition;
  pboxes?: any[];
  ext?: any;
};
