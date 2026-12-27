import { getProgresses } from '#lib/api/syncs';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => ({ progresses: await getProgresses() });
