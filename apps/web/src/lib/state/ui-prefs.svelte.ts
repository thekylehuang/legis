import { MediaQuery } from 'svelte/reactivity';
import { API_URL } from '#lib/api/client';

export type Theme = 'dark' | 'light' | 'system';

const THEME_KEY = 'legis-theme';
const AVATAR_SIZE = 256;

function readTheme(): Theme {
  const saved = document.documentElement.dataset.theme;
  return saved === 'light' || saved === 'system' ? saved : 'dark';
}

/** The avatar is drawn at 28px, so there is no reason to store or send a full photo. */
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(AVATAR_SIZE, side);
    const [x, y] = [(bitmap.width - side) / 2, (bitmap.height - side) / 2];
    canvas.getContext('2d')!.drawImage(bitmap, x, y, side, side, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
    return blob ? new File([blob], 'avatar.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}

const systemDark = new MediaQuery('prefers-color-scheme: dark');

class UiPrefs {
  theme = $state<Theme>(readTheme());
  /** What is on screen, whichever way it was chosen. */
  isDark = $derived(this.theme === 'system' ? systemDark.current : this.theme === 'dark');
  hasAvatar = $state(true);
  avatarUrl = $state(`${API_URL}/avatar`);

  setTheme = (next: Theme) => {
    this.theme = next;
    const root = document.documentElement;
    root.dataset.theme = next;
    document
      .querySelector('meta[name=theme-color]')
      ?.setAttribute('content', getComputedStyle(root).backgroundColor);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Lasts for this visit only.
    }
  };

  toggleTheme = () => this.setTheme(this.isDark ? 'light' : 'dark');

  async uploadAvatar(original: File) {
    const file = await shrink(original);
    const before = { url: this.avatarUrl, has: this.hasAvatar };
    this.avatarUrl = URL.createObjectURL(file);
    this.hasAvatar = true;
    const body = new FormData();
    body.append('file', file);
    const response = await fetch(`${API_URL}/avatar`, { method: 'POST', body }).catch(() => null);
    if (response?.ok) return;
    this.avatarUrl = before.url;
    this.hasAvatar = before.has;
    throw new Error('Failed to upload avatar');
  }

  async clearAvatar() {
    this.hasAvatar = false;
    const response = await fetch(`${API_URL}/avatar`, { method: 'DELETE' }).catch(() => null);
    if (response?.ok) return;
    this.hasAvatar = true;
    throw new Error('Failed to remove avatar');
  }
}

export const uiPrefs = new UiPrefs();
