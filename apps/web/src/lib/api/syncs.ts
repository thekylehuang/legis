import type { ProgressWithUsername } from '@legis/common';
import { SERVER_URL } from './client';

export async function getProgresses(): Promise<ProgressWithUsername[]> {
  const response = await fetch(`${SERVER_URL}/syncs/progress`);
  if (!response.ok) throw new Error('Failed to fetch progress');
  return response.json();
}
