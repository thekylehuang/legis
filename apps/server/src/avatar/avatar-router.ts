import { Request, Response, Router } from 'express';
import { existsSync, mkdirSync, promises as fs } from 'fs';
import multer from 'multer';
import path from 'path';
import { appConfig } from '../config';

const router = Router();

const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

async function findAvatarPath(): Promise<string | null> {
  if (!existsSync(appConfig.dataPath)) return null;
  const files = await fs.readdir(appConfig.dataPath);
  const match = files.find((file) =>
    ALLOWED_EXTENSIONS.some((ext) => file.toLowerCase() === `avatar${ext}`)
  );
  return match ? path.join(appConfig.dataPath, match) : null;
}

async function deleteExistingAvatar(): Promise<void> {
  if (!existsSync(appConfig.dataPath)) return;
  const files = await fs.readdir(appConfig.dataPath);
  await Promise.all(
    files
      .filter((file) => ALLOWED_EXTENSIONS.some((ext) => file.toLowerCase() === `avatar${ext}`))
      .map((file) => fs.unlink(path.join(appConfig.dataPath, file)).catch(() => {}))
  );
}

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.mimetype.startsWith('image/') && (!ext || ALLOWED_EXTENSIONS.includes(ext))) {
      cb(null, true);
    } else {
      cb(new Error(`Only ${ALLOWED_EXTENSIONS.join(', ')} images are allowed`));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get('/', async (_req: Request, res: Response) => {
  try {
    const avatarPath = await findAvatarPath();
    if (!avatarPath) {
      res.status(404).json({ error: 'Avatar not found' });
      return;
    }
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(avatarPath);
  } catch (error) {
    console.error('Error fetching avatar:', error);
    res.status(500).json({ error: 'Error fetching avatar' });
  }
});

router.post('/', upload.single('file'), async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'Missing file upload' });
    return;
  }

  try {
    if (!existsSync(appConfig.dataPath)) {
      mkdirSync(appConfig.dataPath, { recursive: true });
    }
    await deleteExistingAvatar();

    let ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      ext =
        file.mimetype === 'image/png' ? '.png' : file.mimetype === 'image/webp' ? '.webp' : '.jpg';
    }
    const targetPath = path.join(appConfig.dataPath, `avatar${ext}`);
    await fs.writeFile(targetPath, file.buffer);

    res.status(200).json({ message: 'Avatar updated' });
  } catch (error) {
    console.error('Error saving avatar:', error);
    res.status(500).json({ error: 'Unable to update avatar' });
  }
});

router.delete('/', async (_req: Request, res: Response) => {
  try {
    await deleteExistingAvatar();
    res.status(200).json({ message: 'Avatar removed' });
  } catch (error) {
    console.error('Error deleting avatar:', error);
    res.status(500).json({ error: 'Unable to remove avatar' });
  }
});

export { router as avatarRouter };
