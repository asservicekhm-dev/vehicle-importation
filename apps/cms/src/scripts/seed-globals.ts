import path from 'path';
import { getPayload } from 'payload';
import { fileURLToPath } from 'url';

import {
  defaultAddressEn,
  defaultAddressUa,
  defaultEmail,
  defaultFacebookUrl,
  defaultHoursEn,
  defaultHoursUa,
  defaultInstagramUrl,
  defaultPhoneDisplay,
} from '@autosearch/config';

import config from '../payload.config';
import { updateGlobalLocale } from './lib/upsert';
import { upsertMediaByFilename } from './lib/upsertMedia';

const seedAssetsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../seed-assets');
const brandDir = path.join(seedAssetsDir, 'brand');
const socialDir = path.join(seedAssetsDir, 'social');

async function main(): Promise<void> {
  const payload = await getPayload({ config });

  payload.logger.info('Seeding brand media (WebP)…');

  const logoLightId = await upsertMediaByFilename(payload, {
    filePath: path.join(brandDir, 'logo-light.webp'),
    filename: 'logo-light.webp',
    altUa: 'AS Autosearch',
    altEn: 'AS Autosearch',
  });
  const logoDarkId = await upsertMediaByFilename(payload, {
    filePath: path.join(brandDir, 'logo-dark.webp'),
    filename: 'logo-dark.webp',
    altUa: 'AS Autosearch',
    altEn: 'AS Autosearch',
  });
  const faviconLightId = await upsertMediaByFilename(payload, {
    filePath: path.join(brandDir, 'favicon-light.webp'),
    filename: 'favicon-light.webp',
    altUa: 'Іконка AS Autosearch',
    altEn: 'AS Autosearch icon',
  });
  const faviconDarkId = await upsertMediaByFilename(payload, {
    filePath: path.join(brandDir, 'favicon-dark.webp'),
    filename: 'favicon-dark.webp',
    altUa: 'Іконка AS Autosearch',
    altEn: 'AS Autosearch icon',
  });
  const appleTouchLightId = await upsertMediaByFilename(payload, {
    filePath: path.join(brandDir, 'apple-touch-icon-light.webp'),
    filename: 'apple-touch-icon-light.webp',
    altUa: 'AS Autosearch',
    altEn: 'AS Autosearch',
  });
  const appleTouchDarkId = await upsertMediaByFilename(payload, {
    filePath: path.join(brandDir, 'apple-touch-icon-dark.webp'),
    filename: 'apple-touch-icon-dark.webp',
    altUa: 'AS Autosearch',
    altEn: 'AS Autosearch',
  });

  payload.logger.info('Seeding social icons (WebP)…');
  const instagramIconId = await upsertMediaByFilename(payload, {
    filePath: path.join(socialDir, 'instagram.webp'),
    filename: 'instagram.webp',
    altUa: 'Instagram',
    altEn: 'Instagram',
  });
  const facebookIconId = await upsertMediaByFilename(payload, {
    filePath: path.join(socialDir, 'facebook.webp'),
    filename: 'facebook.webp',
    altUa: 'Facebook',
    altEn: 'Facebook',
  });

  payload.logger.info('Seeding globals (ua + en)…');

  await updateGlobalLocale(payload, 'site-settings', 'ua', {
    siteName: 'AS Autosearch',
    defaultMetaTitle: 'AS Autosearch — Автопідбір',
    defaultMetaDescription: 'Професійний автопідбір під ваш запит.',
    defaultTheme: 'system',
    enableThemeToggle: true,
    faviconLight: faviconLightId,
    faviconDark: faviconDarkId,
    appleTouchIconLight: appleTouchLightId,
    appleTouchIconDark: appleTouchDarkId,
  });

  await updateGlobalLocale(payload, 'site-settings', 'en', {
    siteName: 'AS Autosearch',
    defaultMetaTitle: 'AS Autosearch — Car search',
    defaultMetaDescription: 'Professional car search tailored to your request.',
    defaultTheme: 'system',
    enableThemeToggle: true,
    faviconLight: faviconLightId,
    faviconDark: faviconDarkId,
    appleTouchIconLight: appleTouchLightId,
    appleTouchIconDark: appleTouchDarkId,
  });

  await updateGlobalLocale(payload, 'header', 'ua', {
    logoLight: logoLightId,
    logoDark: logoDarkId,
    logoText: 'Autosearch',
    phone: defaultPhoneDisplay,
    navItems: [
      {
        link: {
          type: 'custom',
          label: 'Послуги',
          // Home-rooted hashes so chrome works from /blog and service pages.
          url: '/#services',
        },
      },
      {
        link: {
          type: 'custom',
          label: 'Як ми працюємо',
          url: '/#route',
        },
      },
      {
        link: {
          type: 'custom',
          label: 'Ціни',
          url: '/#prices',
        },
      },
      {
        link: {
          type: 'custom',
          label: 'Блог',
          url: '/blog',
        },
      },
      {
        link: {
          type: 'custom',
          label: 'Контакти',
          url: '/#contacts',
        },
      },
    ],
    ctaLink: {
      type: 'custom',
      label: 'Залишити заявку',
      url: '/#callback',
    },
  });

  const headerUa = await payload.findGlobal({ slug: 'header', locale: 'ua', depth: 0 });
  const navIds = headerUa.navItems?.map((item) => item.id) ?? [];

  await updateGlobalLocale(payload, 'header', 'en', {
    logoLight: logoLightId,
    logoDark: logoDarkId,
    logoText: 'Autosearch',
    phone: defaultPhoneDisplay,
    navItems: [
      {
        id: navIds[0],
        link: { type: 'custom', label: 'Services', url: '/#services' },
      },
      {
        id: navIds[1],
        link: { type: 'custom', label: 'How we work', url: '/#route' },
      },
      {
        id: navIds[2],
        link: { type: 'custom', label: 'Pricing', url: '/#prices' },
      },
      {
        id: navIds[3],
        link: { type: 'custom', label: 'Blog', url: '/blog' },
      },
      {
        id: navIds[4],
        link: { type: 'custom', label: 'Contacts', url: '/#contacts' },
      },
    ],
    ctaLink: {
      type: 'custom',
      label: 'Leave a request',
      url: '/#callback',
    },
  });

  await updateGlobalLocale(payload, 'footer', 'ua', {
    logoLight: logoLightId,
    logoDark: logoDarkId,
    logoText: 'AS Autosearch',
    description: 'Автопідбір під ваш запит.',
    copyrightText: 'Автопідбір «AS Autosearch» (c) 2026. Усі права захищено.',
    navItems: [
      { link: { type: 'custom', label: 'Автопідбір', url: '/' } },
      { link: { type: 'custom', label: 'Послуги', url: '/#services' } },
      { link: { type: 'custom', label: 'Про нас', url: '/#about' } },
      { link: { type: 'custom', label: 'Блог', url: '/blog' } },
      { link: { type: 'custom', label: 'Контакти', url: '/#contacts' } },
    ],
  });

  const footerUa = await payload.findGlobal({ slug: 'footer', locale: 'ua', depth: 0 });
  const footerNavIds = footerUa.navItems?.map((item) => item.id) ?? [];

  await updateGlobalLocale(payload, 'footer', 'en', {
    logoLight: logoLightId,
    logoDark: logoDarkId,
    logoText: 'AS Autosearch',
    description: 'Car search tailored to your request.',
    copyrightText: 'Car search “AS Autosearch” (c) 2026. All rights reserved.',
    navItems: [
      { id: footerNavIds[0], link: { type: 'custom', label: 'Car search', url: '/' } },
      { id: footerNavIds[1], link: { type: 'custom', label: 'Services', url: '/#services' } },
      { id: footerNavIds[2], link: { type: 'custom', label: 'About', url: '/#about' } },
      { id: footerNavIds[3], link: { type: 'custom', label: 'Blog', url: '/blog' } },
      { id: footerNavIds[4], link: { type: 'custom', label: 'Contacts', url: '/#contacts' } },
    ],
  });

  await updateGlobalLocale(payload, 'contacts', 'ua', {
    phones: [{ label: 'Основний', number: defaultPhoneDisplay }],
    email: defaultEmail,
    address: defaultAddressUa,
    hours: defaultHoursUa,
    socialLinks: [
      { label: 'Instagram', url: defaultInstagramUrl, icon: instagramIconId },
      { label: 'Facebook', url: defaultFacebookUrl, icon: facebookIconId },
    ],
  });

  const contactsUa = await payload.findGlobal({ slug: 'contacts', locale: 'ua', depth: 0 });
  const socialIds = contactsUa.socialLinks?.map((item) => item.id) ?? [];
  const phoneIds = contactsUa.phones?.map((item) => item.id) ?? [];

  await updateGlobalLocale(payload, 'contacts', 'en', {
    phones: [{ id: phoneIds[0], label: 'Main', number: defaultPhoneDisplay }],
    email: defaultEmail,
    address: defaultAddressEn,
    hours: defaultHoursEn,
    socialLinks: [
      {
        id: socialIds[0],
        label: 'Instagram',
        url: defaultInstagramUrl,
        icon: instagramIconId,
      },
      {
        id: socialIds[1],
        label: 'Facebook',
        url: defaultFacebookUrl,
        icon: facebookIconId,
      },
    ],
  });

  await updateGlobalLocale(payload, 'price-list', 'ua', {
    title: 'Ціни',
    note: 'В залежності від бюджету та авто наш експерт прорахує та запропонує Вам найвигідніший варіант пригону.',
    groups: [
      {
        title: 'Підбір та пригон авто із США',
        term: 'Термін від 1,5 до 2,5 місяців',
        rows: [{ label: 'США', amount: 500, currency: 'usd', from: false }],
        addons: [],
        notes: [],
      },
      {
        title: 'Підбір та пригон авто із Кореї',
        term: 'Термін від 3 до 4 місяців',
        rows: [{ label: 'Корея', amount: 700, currency: 'usd', from: false }],
        addons: [],
        notes: [],
      },
      {
        title: 'Підбір та пригон авто з Європи',
        term: 'Термін від 2 тижнів до 1 місяця',
        rows: [{ label: 'Європа', amount: 500, currency: 'usd', from: false }],
        addons: [],
        notes: [],
      },
    ],
  });

  const priceListUa = await payload.findGlobal({ slug: 'price-list', locale: 'ua', depth: 0 });
  const groupIds = priceListUa.groups?.map((g) => g.id) ?? [];
  const rowIds = (gi: number) => priceListUa.groups?.[gi]?.rows?.map((r) => r.id) ?? [];

  await updateGlobalLocale(payload, 'price-list', 'en', {
    title: 'Prices',
    note: 'Depending on your budget and the car, our expert will calculate and offer you the best import option.',
    groups: [
      {
        id: groupIds[0],
        title: 'Car search and import from the USA',
        term: 'Term: 1.5 to 2.5 months',
        rows: [{ id: rowIds(0)[0], label: 'USA', amount: 500, currency: 'usd', from: false }],
        addons: [],
        notes: [],
      },
      {
        id: groupIds[1],
        title: 'Car search and import from Korea',
        term: 'Term: 3 to 4 months',
        rows: [{ id: rowIds(1)[0], label: 'Korea', amount: 700, currency: 'usd', from: false }],
        addons: [],
        notes: [],
      },
      {
        id: groupIds[2],
        title: 'Car search and import from Europe',
        term: 'Term: 2 weeks to 1 month',
        rows: [{ id: rowIds(2)[0], label: 'Europe', amount: 500, currency: 'usd', from: false }],
        addons: [],
        notes: [],
      },
    ],
  });

  payload.logger.info('Globals seeded.');
}

try {
  await main();
  process.exit(0);
} catch (err) {
  console.error('[seed-globals] failed:', err);
  process.exit(1);
}
