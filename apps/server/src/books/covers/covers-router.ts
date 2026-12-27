import { NextFunction, Request, Response, Router } from 'express';
import { unlink } from 'fs';
import multer from 'multer';
import { appConfig } from '../../config';
import { getBookById } from '../get-book-by-id-middleware';
import { CoversService } from './covers-service';

const router = Router({ mergeParams: true });

router.get('/', getBookById, async (req: Request, res: Response) => {
  const book = req.book!;

  try {
    const coverPath = await CoversService.get(book);
    if (coverPath) {
      // Shown from cache at once and rechecked behind the scenes; the web app changes `?v=` when a
      // cover is replaced.
      res.setHeader('Cache-Control', 'private, max-age=60, stale-while-revalidate=2592000');
      res.sendFile(coverPath, { cacheControl: false });
    } else {
      res.status(404).send({ error: 'Cover not found' });
    }
  } catch (error) {
    console.error('Error fetching cover:', error);
    res.status(500).send({ error: 'Error fetching cover' });
  }
});

const upload = multer({
  dest: appConfig.coversPath,
  fileFilter: (_req, file, cb) => {
    const allowedExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];
    if (
      file.mimetype === 'application/octet-stream' ||
      allowedExtensions.some((ext) => file.originalname.toLowerCase().endsWith(ext))
    ) {
      cb(null, true);
    } else {
      cb(new Error(`Only ${allowedExtensions.join(', ')} files are allowed`));
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post(
  '/',
  getBookById,
  upload.single('file'),
  async (req: Request, res: Response, next: NextFunction) => {
    const book = req.book!;
    const file = req.file;

    if (!file) {
      res.status(400).json({ error: 'Missing file upload' });
      return next();
    }

    try {
      // Only once the new file has arrived and passed the checks above.
      await CoversService.deleteExisting(book);
      await CoversService.upload(book, file);

      res.send({ message: 'Cover updated' });
    } catch (error) {
      if (file?.path) {
        try {
          unlink(file.path, () => {});
        } catch {}
      }
      console.log('Error uploading cover:', error);
      res.status(500).send({ message: 'Unable to update cover' });
    }
  }
);

export { router as coversRouter };
