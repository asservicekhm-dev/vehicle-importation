import type { Payload } from 'payload';

import type { Locale } from '@autosearch/config';

const skip = { skipRevalidate: true } as const;

/** Pre-fix `formatSlug` collapsed `services/foo` → `servicesfoo`; still match those docs. */
function legacyFlatSlug(slug: string): string | null {
  if (!slug.includes('/')) return null;
  const flat = slug.replaceAll('/', '');
  return flat && flat !== slug ? flat : null;
}

async function findPageIdBySlug(payload: Payload, slug: string): Promise<string | null> {
  const candidates = [slug, legacyFlatSlug(slug)].filter((value): value is string => Boolean(value));

  for (const locale of ['ua', 'en'] as const) {
    for (const candidate of candidates) {
      const existing = await payload.find({
        collection: 'pages',
        where: { slug: { equals: candidate } },
        limit: 1,
        locale,
        depth: 0,
      });
      if (existing.docs[0]?.id) return existing.docs[0].id;
    }
  }
  return null;
}

export async function upsertPageBySlug(
  payload: Payload,
  args: {
    slug: string;
    locale: Locale;
    data: Record<string, unknown>;
  },
): Promise<{ id: string }> {
  const id = await findPageIdBySlug(payload, args.slug);

  if (id) {
    const doc = await payload.update({
      collection: 'pages',
      id,
      locale: args.locale,
      // Always re-assert slug so nested paths survive formatSlug migrations.
      data: { ...args.data, slug: args.slug },
      context: skip,
      draft: false,
    });
    return { id: doc.id };
  }

  const doc = await payload.create({
    collection: 'pages',
    locale: args.locale,
    data: {
      title: String(args.data.title ?? args.slug),
      viewType:
        (args.data.viewType as 'home' | 'information' | 'contacts' | 'blog') ?? 'information',
      slug: args.slug,
      ...args.data,
      _status: 'published',
    } as never,
    context: skip,
    draft: false,
  });
  return { id: doc.id };
}

/** Delete a page by nested or legacy-flat slug. No-op when missing. */
export async function deletePageBySlug(payload: Payload, slug: string): Promise<boolean> {
  const id = await findPageIdBySlug(payload, slug);
  if (!id) return false;
  await payload.delete({
    collection: 'pages',
    id,
    context: skip,
  });
  return true;
}

/** Upsert a CMS redirect (`from` → custom `to` URL). Idempotent by `from`. */
export async function upsertRedirect(
  payload: Payload,
  args: { from: string; to: string; type?: '301' | '302' },
): Promise<void> {
  const existing = await payload.find({
    collection: 'redirects',
    where: { from: { equals: args.from } },
    limit: 1,
    depth: 0,
  });

  const data = {
    from: args.from,
    type: args.type ?? ('301' as const),
    to: {
      type: 'custom' as const,
      url: args.to,
    },
  };

  if (existing.docs[0]?.id) {
    await payload.update({
      collection: 'redirects',
      id: existing.docs[0].id,
      data,
      context: skip,
    });
    return;
  }

  await payload.create({
    collection: 'redirects',
    data,
    context: skip,
  });
}

export function updateGlobalLocale(
  payload: Payload,
  slug: 'header' | 'footer' | 'contacts' | 'site-settings' | 'price-list',
  locale: Locale,
  data: Record<string, unknown>,
) {
  return payload.updateGlobal({
    slug,
    locale,
    data,
    context: skip,
  });
}
