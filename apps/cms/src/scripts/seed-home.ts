import fs from 'fs/promises';
import path from 'path';
import { getPayload, type Payload } from 'payload';
import { fileURLToPath } from 'url';

import config from '../payload.config';
import { upsertPageBySlug } from './lib/upsert';
import { upsertMediaByFilename } from './lib/upsertMedia';

const BOOKING_FORM_TITLE = 'Autosearch — Booking';
const LEGACY_BOOKING_FORM_TITLE = 'AS Autosearch — Booking';

const skip = { skipRevalidate: true } as const;

const marketingDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../seed-assets/marketing',
);

type CaseGallery = {
  renault: string[];
  honda: string[];
  audi: string[];
  kia: string[];
};

type MarketingMedia = {
  heroUsa: string;
  heroEurope: string;
  heroKorea: string;
  about1: string;
  about2: string;
  about3: string;
  about4: string;
  bookingPitch: string;
  bookingCallback: string;
  review1: string;
  review2: string;
  review3: string;
  review4: string;
  review5: string;
  review6: string;
  review7: string;
  review8: string;
  cases: CaseGallery;
};

function customLink(label: string, url: string) {
  return {
    type: 'custom' as const,
    label,
    url,
  };
}

async function seedMarketingMedia(payload: Payload): Promise<MarketingMedia> {
  payload.logger.info('Seeding marketing media (WebP)…');

  const heroUsa = await upsertMediaByFilename(payload, {
    filePath: path.join(marketingDir, 'hero/origin-usa.webp'),
    filename: 'origin-usa.webp',
    altUa: 'Авто зі США',
    altEn: 'Car from the USA',
  });
  const heroEurope = await upsertMediaByFilename(payload, {
    filePath: path.join(marketingDir, 'hero/origin-europe.webp'),
    filename: 'origin-europe.webp',
    altUa: 'Авто з Європи',
    altEn: 'Car from Europe',
  });
  const heroKorea = await upsertMediaByFilename(payload, {
    filePath: path.join(marketingDir, 'hero/origin-korea.webp'),
    filename: 'origin-korea.webp',
    altUa: 'Авто з Кореї',
    altEn: 'Car from Korea',
  });

  const about1 = await upsertMediaByFilename(payload, {
    filePath: path.join(marketingDir, 'about/stat-1.webp'),
    filename: 'about-stat-1.webp',
    altUa: 'Моторний відсік під час перевірки',
    altEn: 'Engine bay during inspection',
  });
  const about2 = await upsertMediaByFilename(payload, {
    filePath: path.join(marketingDir, 'about/stat-2.webp'),
    filename: 'about-stat-2.webp',
    altUa: 'Авто в професійному боксі',
    altEn: 'Car in a professional garage',
  });
  const about3 = await upsertMediaByFilename(payload, {
    filePath: path.join(marketingDir, 'about/stat-3.webp'),
    filename: 'about-stat-3.webp',
    altUa: 'Підібране авто після етапів під ключ',
    altEn: 'Sourced car after turnkey stages',
  });
  const about4 = await upsertMediaByFilename(payload, {
    filePath: path.join(marketingDir, 'about/stat-4.webp'),
    filename: 'about-stat-4.webp',
    altUa: 'Підібране авто на локації',
    altEn: 'Sourced car on location',
  });

  const bookingPitch = await upsertMediaByFilename(payload, {
    filePath: path.join(marketingDir, 'booking/pitch.webp'),
    filename: 'booking-pitch.webp',
    altUa: 'За кермом на консультації з підбору',
    altEn: 'Driving during a car-search consult',
  });
  const bookingCallback = await upsertMediaByFilename(payload, {
    filePath: path.join(marketingDir, 'booking/callback.webp'),
    filename: 'booking-callback.webp',
    altUa: 'Авто під ключ',
    altEn: 'Turnkey car',
  });

  const reviewAvatars = await Promise.all(
    ([1, 2, 3, 4, 5, 6, 7, 8] as const).map((n) =>
      upsertMediaByFilename(payload, {
        filePath: path.join(marketingDir, `reviews/avatar-${n}.webp`),
        filename: `review-avatar-${n}.webp`,
        altUa: `Фото клієнта ${n}`,
        altEn: `Client photo ${n}`,
      }),
    ),
  );

  const cases = await seedCaseGalleries(payload);

  return {
    heroUsa,
    heroEurope,
    heroKorea,
    about1,
    about2,
    about3,
    about4,
    bookingPitch,
    bookingCallback,
    review1: reviewAvatars[0]!,
    review2: reviewAvatars[1]!,
    review3: reviewAvatars[2]!,
    review4: reviewAvatars[3]!,
    review5: reviewAvatars[4]!,
    review6: reviewAvatars[5]!,
    review7: reviewAvatars[6]!,
    review8: reviewAvatars[7]!,
    cases,
  };
}

async function seedCaseGallery(
  payload: Payload,
  folder: string,
  slug: string,
  altUa: string,
  altEn: string,
): Promise<string[]> {
  const dir = path.join(marketingDir, 'cases', folder);
  const files = (await fs.readdir(dir))
    .filter((name) => name.endsWith('.webp'))
    .sort();
  const ids: string[] = [];
  for (const file of files) {
    const n = path.basename(file, '.webp');
    ids.push(
      await upsertMediaByFilename(payload, {
        filePath: path.join(dir, file),
        filename: `case-${slug}-b-${n}.webp`,
        altUa: `${altUa} — фото ${n}`,
        altEn: `${altEn} — photo ${n}`,
      }),
    );
  }
  return ids;
}

async function seedCaseGalleries(payload: Payload): Promise<CaseGallery> {
  payload.logger.info('Seeding success-case galleries…');
  const [renault, honda, audi, kia] = await Promise.all([
    seedCaseGallery(payload, 'renault-master-2016', 'renault-master-2016', 'Renault Master', 'Renault Master'),
    seedCaseGallery(payload, 'honda-crv-2015', 'honda-crv-2015', 'Honda CR-V', 'Honda CR-V'),
    seedCaseGallery(payload, 'audi-q5-2019', 'audi-q5-2019', 'Audi Q5', 'Audi Q5'),
    seedCaseGallery(payload, 'kia-carnival-2017', 'kia-carnival-2017', 'Kia Carnival', 'Kia Carnival'),
  ]);
  return { renault, honda, audi, kia };
}

function galleryImages(ids: string[]) {
  return ids.map((image) => ({ image }));
}

async function upsertBookingForm(payload: Payload): Promise<string> {
  const existing = await payload.find({
    collection: 'forms',
    where: {
      or: [
        { title: { equals: BOOKING_FORM_TITLE } },
        { title: { equals: LEGACY_BOOKING_FORM_TITLE } },
      ],
    },
    limit: 1,
    depth: 0,
  });

  const fieldsUa = [
    {
      blockType: 'text' as const,
      name: 'name',
      label: 'Імʼя',
      placeholder: 'Як до вас звертатися?',
      isRequired: true,
    },
    {
      blockType: 'phone-number' as const,
      name: 'phone',
      label: 'Телефон',
      placeholder: '+380 (__) ___ __ __',
      isRequired: true,
    },
    {
      blockType: 'message' as const,
      name: 'message',
      label: 'Запит',
      placeholder: 'Бюджет, модель або посилання на оголошення',
      isRequired: false,
    },
  ];

  const dataUa = {
    title: BOOKING_FORM_TITLE,
    submissionKind: 'lead' as const,
    submitButtonLabel: 'Надіслати заявку',
    successMessage: 'Дякуємо! Ми звʼяжемося з вами протягом години в робочий час.',
    fields: fieldsUa,
  };

  let id: string;
  if (existing.docs[0]?.id) {
    id = String(existing.docs[0].id);
    await payload.update({
      collection: 'forms',
      id,
      locale: 'ua',
      data: dataUa,
      context: skip,
    });
  } else {
    const created = await payload.create({
      collection: 'forms',
      locale: 'ua',
      data: dataUa,
      context: skip,
    });
    id = String(created.id);
  }

  const uaForm = await payload.findByID({
    collection: 'forms',
    id,
    locale: 'ua',
    depth: 0,
  });
  const fieldIds = (uaForm.fields ?? []).map((field) =>
    field && typeof field === 'object' && 'id' in field ? field.id : undefined,
  );

  await payload.update({
    collection: 'forms',
    id,
    locale: 'en',
    data: {
      submitButtonLabel: 'Send request',
      successMessage: 'Thank you! We’ll get back to you within an hour during business hours.',
      fields: [
        {
          id: fieldIds[0],
          blockType: 'text',
          name: 'name',
          label: 'Name',
          placeholder: 'How should we address you?',
          isRequired: true,
        },
        {
          id: fieldIds[1],
          blockType: 'phone-number',
          name: 'phone',
          label: 'Phone',
          placeholder: '+380 (__) ___ __ __',
          isRequired: true,
        },
        {
          id: fieldIds[2],
          blockType: 'message',
          name: 'message',
          label: 'Request',
          placeholder: 'Budget, model, or listing link',
          isRequired: false,
        },
      ],
    },
    context: skip,
  });

  return id;
}

function buildHomeLayoutUa(formId: string, media: MarketingMedia) {
  return [
    {
      blockType: 'auto-hero-block' as const,
      blockName: 'hero',
      backgroundImage: media.heroUsa,
      title: 'Авто під ключ\n[[із США, Європи та Кореї]]',
      subtitle:
        'Підбираємо, перевіряємо і доставляємо авто з документами, без прихованих витрат і з розумінням кожного етапу.',
      buttons: [
        { style: 'primary' as const, link: customLink('Отримати консультацію', '#callback') },
        { style: 'outline' as const, link: customLink('Як ми працюємо', '#route') },
      ],
      highlights: [],
      origins: [
        {
          originId: 'usa' as const,
          label: 'США',
          term: 'Типовий термін [[1–3 місяці]]',
          check: 'Аукціонна історія, VIN, страховка в дорозі',
          image: media.heroUsa,
        },
        {
          originId: 'europe' as const,
          label: 'Європа',
          term: 'Типовий термін [[від кількох тижнів]]',
          check: 'Історія пробігу, сервісні записи, кузов',
          image: media.heroEurope,
        },
        {
          originId: 'korea' as const,
          label: 'Корея',
          term: 'Типовий термін [[за маршрутом]]',
          check: 'Комплектація, пробіг, стан кузова',
          image: media.heroKorea,
        },
      ],
    },
    {
      blockType: 'booking-form-block' as const,
      blockName: 'pitch',
      variant: 'pitch' as const,
      title: 'Підберемо авто під ваш бюджет',
      description:
        'Залиште телефон — підкажемо варіанти з США, Європи чи Кореї і зорієнтуємо щодо вартості під ключ.',
      note: 'Відповімо протягом години в робочий час.',
      image: media.bookingPitch,
      form: formId,
      layout: {
        nameField: 'name',
        phoneField: 'phone',
        messageField: 'message',
      },
    },
    {
      blockType: 'about-intro-block' as const,
      blockName: 'about',
      eyebrow: 'Про нас',
      title: 'Автопідбір під ваш запит з',
      titleAccent: 'Autosearch',
      description:
        'Autosearch допомагає знайти й привезти авто зі США, Європи та Кореї — з перевіркою, прозорим кошторисом і супроводом до реєстрації в сервісному центрі МВС.',
      cta: customLink('Дізнатись більше', '#cases'),
      stats: [
        { value: '5+', label: 'років\nдосвіду', image: media.about1 },
        { value: '3', label: 'ринки\nімпорту' },
        { value: '8', label: 'етапів\nпід ключ', image: media.about3 },
        { value: '100+', label: 'пригнаних\nавто' },
      ],
    },
    {
      blockType: 'why-choose-us-block' as const,
      blockName: 'why-us',
      eyebrow: 'Переваги',
      title: 'Чому клієнти обирають',
      titleAccent: 'Autosearch',
      intro:
        'Перед покупкою з’ясовуємо реальний стан авто: за базами даних і, для машин з Кореї, на місці.',
      items: [
        {
          iconKey: 'search' as const,
          title: 'Чесна перевірка до покупки',
          body: 'Максимальна перевірка автомобіля за усіма базами даних — ще до того, як ви ухвалюєте рішення.',
        },
        {
          iconKey: 'shield' as const,
          title: 'Пробіг, ДТП і страхові випадки',
          body: 'Перевіряємо пробіг, кількість ДТП та страхові випадки.',
        },
        {
          iconKey: 'contract' as const,
          title: 'Сервісна історія та власники',
          body: 'Дивимось сервісну історію і кількість власників.',
        },
        {
          iconKey: 'globe' as const,
          title: 'Експерт у Кореї',
          body: 'Для авто з Кореї — виїзд експерта до авто та фото-відео звіт.',
        },
      ],
    },
    {
      blockType: 'success-cases-block' as const,
      blockName: 'cases',
      eyebrow: 'Наша робота',
      title: 'Авто, які ми',
      titleAccent: 'вже привезли',
      intro:
        'Реальні автомобілі наших клієнтів — від пошуку та перевірки до доставки й реєстрації в Україні.',
      cases: [
        {
          title: 'Honda CR-V',
          origin: 'usa' as const,
          year: '2015',
          engine: '2.4 бензин',
          transmission: 'АКПП',
          images: galleryImages(media.cases.honda),
        },
        {
          title: 'Audi Q5',
          origin: 'usa' as const,
          year: '2019',
          engine: '2.0 бензин',
          mileage: '80 000 км',
          images: galleryImages(media.cases.audi),
        },
        {
          title: 'Kia Carnival',
          origin: 'korea' as const,
          year: '2017',
          engine: '2.2 дизель',
          mileage: '150 000 км',
          images: galleryImages(media.cases.kia),
        },
        {
          title: 'Renault Master',
          origin: 'europe' as const,
          year: '2016',
          engine: '2.2 дизель',
          mileage: '180 000 км',
          images: galleryImages(media.cases.renault),
        },
      ],
    },
    {
      blockType: 'comparison-block' as const,
      blockName: 'comparison',
      eyebrow: 'Порівняння',
      title: 'Самостійно чи з Autosearch',
      intro: 'Різниця — у контролі ціни, стану авто й супроводі до отримання ключів.',
      leftColumn: {
        heading: 'Без перевіреного партнера',
        items: [
          { text: 'Складно зрозуміти фінальну суму під ключ' },
          { text: 'Ризик купити авто з прихованими проблемами' },
          { text: 'Логістика, митниця й МВС — окремі «чорні скриньки»' },
          { text: 'Немає єдиної відповідальної сторони' },
        ],
      },
      rightColumn: {
        heading: 'З Autosearch',
        items: [
          { text: 'Погоджений кошторис і фіксація в договорі' },
          { text: 'Перевірка та діагностика до покупки' },
          { text: 'Зрозумілі етапи: від пошуку до реєстрації МВС' },
          { text: 'Супровід менеджера до передачі авто' },
        ],
      },
    },
    {
      blockType: 'price-list-block' as const,
      blockName: 'prices',
      addonsHeading: 'Додатково',
      fromPrefix: 'від',
    },
    {
      blockType: 'inspection-checklist-block' as const,
      blockName: 'inspection',
      title: 'Що входить у перевірку',
      items: [
        { title: 'Реальний пробіг', detail: 'Звіряємо показання з історією та документами.' },
        { title: 'Історія ДТП', detail: 'Шукаємо сліди аварій і кузовних ремонтів.' },
        {
          title: 'Перевірка сервісної історії',
          detail:
            'За VIN-кодом перевіряємо історію обслуговування у офіційного дилера: види робіт, своєчасність обслуговування та відзивні кампанії.',
        },
        { title: 'Документи', detail: 'Власність, обмеження, відповідність VIN.' },
      ],
    },
    {
      blockType: 'turnkey-route-block' as const,
      blockName: 'route',
      title: 'Як ми працюємо під ключ',
      steps: [
        { title: 'Бюджет', body: 'Узгоджуємо бюджет, тип авто і місто доставки.' },
        { title: 'Пошук', body: 'Підбираємо варіанти під критерії та економіку.' },
        { title: 'Перевірка', body: 'Оцінюємо стан до покупки — фото, історія, діагностика.' },
        { title: 'Купівля', body: 'Викуп за погодженими умовами.' },
        {
          title: 'Доставка',
          body: 'Організовуємо логістику до України.',
          bodyUsa: 'Контейнер і морська доставка з аукціону США.',
          bodyEurope: 'Наземна доставка з Європи за узгодженим маршрутом.',
          bodyKorea: 'Морська / змішана логістика з Кореї.',
        },
        {
          title: 'Митниця',
          body: 'Супроводжуємо митне оформлення.',
          bodyUsa: 'Митні платежі після прибуття в порт.',
          bodyEurope: 'Митне оформлення на кордоні / у пункті призначення.',
          bodyKorea: 'Митні платежі за маршрутом прибуття.',
        },
        { title: 'Реєстрація МВС', body: 'Оформлення в сервісному центрі МВС.' },
        { title: 'Передача', body: 'Авто у вашому місті з документами.' },
      ],
    },
    {
      blockType: 'ukraine-coverage-block' as const,
      blockName: 'coverage',
      eyebrow: 'Покриття',
      title: 'Офіс у Хмельницькому,',
      titleAccent: 'доставка по Україні',
      body: 'Працюємо з клієнтами з різних міст онлайн: консультація, підбір, перевірка й супровід до передачі авто у погодженому місті.',
      officeLabel: 'Офіс',
      officeCity: 'Хмельницький',
      latitude: 49.3881223,
      longitude: 27.0551946,
      routeUrl: 'https://maps.app.goo.gl/vApS5bRgUxh1iuDK8',
      routeLabel: 'Маршрут',
      cities: [
        { name: 'Хмельницький' },
        { name: 'Київ' },
        { name: 'Львів' },
        { name: 'Одеса' },
        { name: 'Дніпро' },
        { name: 'Харків' },
      ],
      cta: customLink('Залишити заявку', '#callback'),
    },
    {
      blockType: 'testimonials-block' as const,
      blockName: 'testimonials',
      eyebrow: 'Відгуки клієнтів',
      titleAccent: 'Нам довіряють',
      title: 'свої авто',
      items: [
        {
          quote: 'Підібрали авто зі США без сюрпризів на митниці — усе пояснили наперед.',
          authorName: 'Олена К.',
          authorRole: 'Hyundai Tucson, США',
          avatar: media.review1,
        },
        {
          quote: 'Разова перевірка врятувала від битої машини. Дякую за чесність.',
          authorName: 'Андрій М.',
          authorRole: 'Перевірка перед покупкою',
          avatar: media.review2,
        },
        {
          quote: 'Експерт на день — встигли оглянути шість варіантів і купили ввечері.',
          authorName: 'Марія С.',
          authorRole: 'Експерт на день',
          avatar: media.review3,
        },
        {
          quote: 'Під ключ з Кореї вийшло дешевше за місцевий ринок, логістика прозора.',
          authorName: 'Ігор П.',
          authorRole: 'Kia Sportage, Корея',
          avatar: media.review4,
        },
        {
          quote: 'Діагностика перед покупкою виявила проблеми з АКПП — відмовились вчасно.',
          authorName: 'Наталія В.',
          authorRole: 'Компʼютерна діагностика',
          avatar: media.review5,
        },
        {
          quote: 'Виїзд у Львів: за день закрили питання з трьома оголошеннями. Рекомендую.',
          authorName: 'Сергій Л.',
          authorRole: 'Виїзд в інше місто',
          avatar: media.review6,
        },
        {
          quote: 'Європа під ключ — чіткі етапи, фіксована вартість у договорі, без сюрпризів.',
          authorName: 'Катерина Д.',
          authorRole: 'VW Tiguan, Європа',
          avatar: media.review7,
        },
        {
          quote: 'Супровід до реєстрації МВС був спокійний: документи зібрані, терміни витримані.',
          authorName: 'Богдан Р.',
          authorRole: 'Підбір під ключ',
          avatar: media.review8,
        },
      ],
    },
    {
      blockType: 'service-faq-block' as const,
      blockName: 'faq',
      title: 'Часті запитання',
      items: [
        {
          question: 'Звідки ви привозите авто?',
          answer: 'Зі США, Європи та Південної Кореї — залежно від бюджету і моделі.',
        },
        {
          question: 'Що входить у підбір під ключ?',
          answer:
            'Пошук, перевірка, купівля, логістика, митниця, реєстрація в МВС і передача авто вам.',
        },
        {
          question: 'Чи можна перевірити лише одне авто?',
          answer: 'Так. Разова перевірка — для авто, яке ви вже обрали самі.',
        },
      ],
      contactTitle: 'Потрібна консультація?',
      contactText: 'Зателефонуйте або залиште заявку нижче — відповімо в робочий час.',
    },
    {
      blockType: 'booking-form-block' as const,
      blockName: 'callback',
      variant: 'callback' as const,
      title: 'Залишити заявку',
      description:
        'Напишіть, яке авто шукаєте або яка послуга потрібна — відповімо протягом години в робочий час.',
      note: 'Можна додати бюджет, модель або посилання на оголошення.',
      image: media.bookingCallback,
      form: formId,
      layout: {
        nameField: 'name',
        phoneField: 'phone',
        messageField: 'message',
      },
    },
  ];
}

function buildHomeLayoutEn(
  formId: string,
  uaLayout: Array<{ id?: string | null; blockType: string; [key: string]: unknown }>,
  media: MarketingMedia,
) {
  const idAt = (index: number) => uaLayout[index]?.id;

  return [
    {
      id: idAt(0),
      blockType: 'auto-hero-block' as const,
      blockName: 'hero',
      backgroundImage: media.heroUsa,
      title: 'Turnkey cars\n[[from the USA, Europe and Korea]]',
      subtitle:
        'We search, inspect and deliver cars with documents, with no hidden costs and a clear view of every step.',
      buttons: [
        { style: 'primary' as const, link: customLink('Get a consultation', '#callback') },
        { style: 'outline' as const, link: customLink('How we work', '#route') },
      ],
      highlights: [],
      origins: [
        {
          originId: 'usa' as const,
          label: 'USA',
          term: 'Typical term [[1–3 months]]',
          check: 'Auction history, VIN, insurance in transit',
          image: media.heroUsa,
        },
        {
          originId: 'europe' as const,
          label: 'Europe',
          term: 'Typical term [[from a few weeks]]',
          check: 'Mileage history, service records, body',
          image: media.heroEurope,
        },
        {
          originId: 'korea' as const,
          label: 'Korea',
          term: 'Typical term [[by route]]',
          check: 'Spec, mileage, body condition',
          image: media.heroKorea,
        },
      ],
    },
    {
      id: idAt(1),
      blockType: 'booking-form-block' as const,
      blockName: 'pitch',
      variant: 'pitch' as const,
      title: 'We’ll find a car for your budget',
      description:
        'Leave your phone — we’ll suggest options from the USA, Europe or Korea and outline turnkey cost.',
      note: 'We reply within an hour during business hours.',
      image: media.bookingPitch,
      form: formId,
      layout: {
        nameField: 'name',
        phoneField: 'phone',
        messageField: 'message',
      },
    },
    {
      id: idAt(2),
      blockType: 'about-intro-block' as const,
      blockName: 'about',
      eyebrow: 'About',
      title: 'Car search tailored to you with',
      titleAccent: 'Autosearch',
      description:
        'Autosearch helps find and import cars from the USA, Europe and Korea — with inspection, a clear estimate, and support through MVS registration.',
      cta: customLink('Learn more', '#cases'),
      stats: [
        { value: '5+', label: 'years of\nexperience', image: media.about1 },
        { value: '3', label: 'import\nmarkets' },
        { value: '8', label: 'turnkey\nsteps', image: media.about3 },
        { value: '100+', label: 'imported\ncars' },
      ],
    },
    {
      id: idAt(3),
      blockType: 'why-choose-us-block' as const,
      blockName: 'why-us',
      eyebrow: 'Advantages',
      title: 'Why clients choose',
      titleAccent: 'Autosearch',
      intro:
        'Before you buy we establish the car’s real condition — across databases and, for cars from Korea, on site.',
      items: [
        {
          iconKey: 'search' as const,
          title: 'Honest check before you buy',
          body: 'A full check of the car across every available database — before you decide.',
        },
        {
          iconKey: 'shield' as const,
          title: 'Mileage, accidents and insurance',
          body: 'We verify mileage, the number of accidents and insurance claims.',
        },
        {
          iconKey: 'contract' as const,
          title: 'Service history and owners',
          body: 'We look at the service history and how many owners the car has had.',
        },
        {
          iconKey: 'globe' as const,
          title: 'Expert visit in Korea',
          body: 'For cars from Korea, an expert visits the car and prepares a photo and video report.',
        },
      ],
    },
    {
      id: idAt(4),
      blockType: 'success-cases-block' as const,
      blockName: 'cases',
      eyebrow: 'Our work',
      title: 'Cars we have',
      titleAccent: 'already delivered',
      intro:
        'Real client cars — from search and inspection to delivery and registration in Ukraine.',
      cases: [
        {
          title: 'Honda CR-V',
          origin: 'usa' as const,
          year: '2015',
          engine: '2.4 petrol',
          transmission: 'Automatic',
          images: galleryImages(media.cases.honda),
        },
        {
          title: 'Audi Q5',
          origin: 'usa' as const,
          year: '2019',
          engine: '2.0 petrol',
          mileage: '80,000 km',
          images: galleryImages(media.cases.audi),
        },
        {
          title: 'Kia Carnival',
          origin: 'korea' as const,
          year: '2017',
          engine: '2.2 diesel',
          mileage: '150,000 km',
          images: galleryImages(media.cases.kia),
        },
        {
          title: 'Renault Master',
          origin: 'europe' as const,
          year: '2016',
          engine: '2.2 diesel',
          mileage: '180,000 km',
          images: galleryImages(media.cases.renault),
        },
      ],
    },
    {
      id: idAt(5),
      blockType: 'comparison-block' as const,
      blockName: 'comparison',
      eyebrow: 'Comparison',
      title: 'On your own or with Autosearch',
      intro:
        'The difference is control over price, vehicle condition and support through handover.',
      leftColumn: {
        heading: 'Without a trusted partner',
        items: [
          { text: 'Hard to know the true turnkey total' },
          { text: 'Risk of buying a car with hidden issues' },
          { text: 'Logistics, customs and MVS feel like black boxes' },
          { text: 'No single party accountable end to end' },
        ],
      },
      rightColumn: {
        heading: 'With Autosearch',
        items: [
          { text: 'Agreed estimate fixed in the contract' },
          { text: 'Inspection and diagnostics before purchase' },
          { text: 'Clear stages from search to MVS registration' },
          { text: 'Manager support through car handover' },
        ],
      },
    },
    {
      id: idAt(6),
      blockType: 'price-list-block' as const,
      blockName: 'prices',
      addonsHeading: 'Additional',
      fromPrefix: 'From',
    },
    {
      id: idAt(7),
      blockType: 'inspection-checklist-block' as const,
      blockName: 'inspection',
      title: 'What an inspection covers',
      items: [
        {
          title: 'Real mileage',
          detail: 'We cross-check the odometer with history and documents.',
        },
        { title: 'Crash history', detail: 'We look for accident and body-repair traces.' },
        {
          title: 'Service history check',
          detail:
            'By VIN we check the official dealer service history: work performed, service timing, and recall campaigns.',
        },
        { title: 'Documents', detail: 'Ownership, restrictions, VIN match.' },
      ],
    },
    {
      id: idAt(8),
      blockType: 'turnkey-route-block' as const,
      blockName: 'route',
      title: 'How turnkey works',
      steps: [
        { title: 'Budget', body: 'We agree budget, car type and delivery city.' },
        { title: 'Search', body: 'We shortlist options that fit criteria and economics.' },
        {
          title: 'Check',
          body: 'We assess condition before purchase — photos, history, diagnostics.',
        },
        { title: 'Purchase', body: 'Buy under agreed terms.' },
        {
          title: 'Shipping',
          body: 'We arrange logistics to Ukraine.',
          bodyUsa: 'Container and ocean freight from a US auction.',
          bodyEurope: 'Overland delivery from Europe on an agreed route.',
          bodyKorea: 'Ocean / mixed logistics from Korea.',
        },
        {
          title: 'Customs',
          body: 'We support customs clearance.',
          bodyUsa: 'Customs payments after arrival at the port.',
          bodyEurope: 'Customs at the border / destination point.',
          bodyKorea: 'Customs payments along the arrival route.',
        },
        { title: 'MVS registration', body: 'Registration at the MVS service centre.' },
        { title: 'Handover', body: 'The car in your city with documents.' },
      ],
    },
    {
      id: idAt(9),
      blockType: 'ukraine-coverage-block' as const,
      blockName: 'coverage',
      eyebrow: 'Coverage',
      title: 'Office in Khmelnytskyi,',
      titleAccent: 'delivery across Ukraine',
      body: 'We work with clients in different cities online: consultation, search, inspection and support through handover in the agreed city.',
      officeLabel: 'Office',
      officeCity: 'Khmelnytskyi',
      latitude: 49.3881223,
      longitude: 27.0551946,
      routeUrl: 'https://maps.app.goo.gl/vApS5bRgUxh1iuDK8',
      routeLabel: 'Route',
      cities: [
        { name: 'Khmelnytskyi' },
        { name: 'Kyiv' },
        { name: 'Lviv' },
        { name: 'Odesa' },
        { name: 'Dnipro' },
        { name: 'Kharkiv' },
      ],
      cta: customLink('Leave a request', '#callback'),
    },
    {
      id: idAt(10),
      blockType: 'testimonials-block' as const,
      blockName: 'testimonials',
      eyebrow: 'Client reviews',
      titleAccent: 'They trust us',
      title: 'with their cars',
      items: [
        {
          quote:
            'They found a US car with no customs surprises — everything was explained upfront.',
          authorName: 'Olena K.',
          authorRole: 'Hyundai Tucson, USA',
          avatar: media.review1,
        },
        {
          quote: 'A one-time inspection saved me from a wrecked car. Thank you for the honesty.',
          authorName: 'Andrii M.',
          authorRole: 'Pre-purchase inspection',
          avatar: media.review2,
        },
        {
          quote: 'Expert for a day — we checked six options and bought the same evening.',
          authorName: 'Maria S.',
          authorRole: 'Expert for a day',
          avatar: media.review3,
        },
        {
          quote: 'Turnkey from Korea came in under the local market, logistics were transparent.',
          authorName: 'Ihor P.',
          authorRole: 'Kia Sportage, Korea',
          avatar: media.review4,
        },
        {
          quote: 'Pre-purchase diagnostics caught an AT issue — we walked away in time.',
          authorName: 'Nataliia V.',
          authorRole: 'Computer diagnostics',
          avatar: media.review5,
        },
        {
          quote: 'Trip to Lviv: three listings sorted in a day. Highly recommend.',
          authorName: 'Serhii L.',
          authorRole: 'Travel to another city',
          avatar: media.review6,
        },
        {
          quote: 'Europe turnkey — clear stages, fixed contract price, no surprises.',
          authorName: 'Kateryna D.',
          authorRole: 'VW Tiguan, Europe',
          avatar: media.review7,
        },
        {
          quote: 'Support through MVS registration was calm: docs ready, deadlines met.',
          authorName: 'Bohdan R.',
          authorRole: 'Turnkey search',
          avatar: media.review8,
        },
      ],
    },
    {
      id: idAt(11),
      blockType: 'service-faq-block' as const,
      blockName: 'faq',
      title: 'FAQ',
      items: [
        {
          question: 'Where do the cars come from?',
          answer: 'From the USA, Europe and South Korea — depending on budget and model.',
        },
        {
          question: 'What does turnkey search include?',
          answer:
            'Search, inspection, purchase, logistics, customs, MVS registration and handover.',
        },
        {
          question: 'Can you inspect just one car?',
          answer: 'Yes. One-time inspection is for a vehicle you already chose yourself.',
        },
      ],
      contactTitle: 'Need a consultation?',
      contactText: 'Call us or leave a request below — we reply during business hours.',
    },
    {
      id: idAt(12),
      blockType: 'booking-form-block' as const,
      blockName: 'callback',
      variant: 'callback' as const,
      title: 'Leave a request',
      description:
        'Tell us what car you are looking for or which service you need — we reply within an hour during business hours.',
      note: 'You can add a budget, model, or listing link.',
      image: media.bookingCallback,
      form: formId,
      layout: {
        nameField: 'name',
        phoneField: 'phone',
        messageField: 'message',
      },
    },
  ];
}

async function main(): Promise<void> {
  const payload = await getPayload({ config });

  const media = await seedMarketingMedia(payload);

  payload.logger.info('Seeding booking form…');
  const formId = await upsertBookingForm(payload);

  payload.logger.info('Seeding home page (ua + en)…');

  await upsertPageBySlug(payload, {
    slug: 'home',
    locale: 'ua',
    data: {
      title: 'Головна',
      viewType: 'home',
      _status: 'published',
      layout: buildHomeLayoutUa(formId, media),
      meta: {
        title: 'Autosearch — Автопідбір',
        description: 'Професійний автопідбір під ваш запит.',
      },
    },
  });

  const homeUa = await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'home' } },
    locale: 'ua',
    limit: 1,
    depth: 0,
  });
  const uaLayout = (homeUa.docs[0]?.layout ?? []) as Array<{
    id?: string | null;
    blockType: string;
  }>;

  await upsertPageBySlug(payload, {
    slug: 'home',
    locale: 'en',
    data: {
      title: 'Home',
      viewType: 'home',
      _status: 'published',
      layout: buildHomeLayoutEn(formId, uaLayout, media),
      meta: {
        title: 'Autosearch — Car search',
        description: 'Professional car search tailored to your request.',
      },
    },
  });

  payload.logger.info('Home page seeded.');
}

try {
  await main();
  process.exit(0);
} catch (err) {
  console.error('[seed-home] failed:', err);
  process.exit(1);
}
