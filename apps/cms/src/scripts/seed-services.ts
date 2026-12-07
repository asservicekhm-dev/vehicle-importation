import { getPayload } from 'payload';

import config from '../payload.config';
import { deletePageBySlug, upsertRedirect } from './lib/upsert';

/**
 * Former local Autosearch Service landings — removed from this product.
 * Kept on the `seed:all` chain so a full seed cannot recreate them.
 */
const REMOVED_SERVICE_SLUGS = [
  'services/perevirka',
  'services/pid-kliuch',
  'services/ekspert-na-den',
  'services/diagnostyka',
  'services/vyizd',
] as const;

async function main(): Promise<void> {
  const payload = await getPayload({ config });

  for (const slug of REMOVED_SERVICE_SLUGS) {
    const deleted = await deletePageBySlug(payload, slug);
    payload.logger.info(
      deleted ? `Deleted page ${slug}` : `Page ${slug} already absent`,
    );

    const from = `/${slug}`;
    await upsertRedirect(payload, { from, to: '/', type: '301' });
    payload.logger.info(`Redirect ${from} → /`);
  }

  payload.logger.info('Service landings cleaned up.');
}

try {
  await main();
  process.exit(0);
} catch (err) {
  console.error('[seed-services] failed:', err);
  process.exit(1);
}
