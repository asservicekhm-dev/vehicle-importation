'use client';

import { useCallback, useId, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Swiper as SwiperType } from 'swiper';
import { Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import { CMSMedia } from '@/components/CMSMedia';
import type { Media, SuccessCasesBlockFields } from '@autosearch/cms/payload-types';

import { CaseLightbox } from './CaseLightbox';

import styles from './SuccessCases.module.scss';

import 'swiper/css';

type CaseItem = NonNullable<SuccessCasesBlockFields['cases']>[number];

type Props = {
  item: CaseItem;
};

type SpecItem = {
  key: string;
  value: string;
  label: string;
  icon: 'year' | 'engine' | 'mileage' | 'transmission';
};

const MAX_DOTS = 5;

function isMedia(value: string | Media | null | undefined): value is Media {
  return Boolean(value && typeof value !== 'string');
}

function PinIcon() {
  return (
    <svg width='16' height='16' viewBox='0 0 24 24' fill='none' aria-hidden>
      <path
        d='M12 21s6.5-5.4 6.5-11a6.5 6.5 0 1 0-13 0c0 5.6 6.5 11 6.5 11Z'
        stroke='currentColor'
        strokeWidth='1.7'
        strokeLinejoin='round'
      />
      <circle cx='12' cy='10' r='2.25' stroke='currentColor' strokeWidth='1.7' />
    </svg>
  );
}

function YearIcon() {
  return (
    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' aria-hidden>
      <rect
        x='3.5'
        y='5'
        width='17'
        height='15'
        rx='2.5'
        stroke='currentColor'
        strokeWidth='1.7'
      />
      <path d='M3.5 10h17' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' />
      <path
        d='M8 3.5v3.5M16 3.5v3.5'
        stroke='currentColor'
        strokeWidth='1.7'
        strokeLinecap='round'
      />
      <path
        d='M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01'
        stroke='currentColor'
        strokeWidth='2.2'
        strokeLinecap='round'
      />
    </svg>
  );
}

function EngineIcon() {
  return (
    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' aria-hidden>
      <path
        d='M4 10.5h2.2V8.2A1.7 1.7 0 0 1 7.9 6.5h6.4A1.7 1.7 0 0 1 16 8.2v2.3h1.2l2.3 2.3v4.1l-2.3 2.3H16v1.3A1.7 1.7 0 0 1 14.3 22H7.9A1.7 1.7 0 0 1 6.2 20.3v-1.3H4A1.5 1.5 0 0 1 2.5 17.5v-5.5A1.5 1.5 0 0 1 4 10.5Z'
        stroke='currentColor'
        strokeWidth='1.55'
        strokeLinejoin='round'
      />
      <path
        d='M9 6.5V4.8M12 6.5V3.5M15 6.5V4.8'
        stroke='currentColor'
        strokeWidth='1.55'
        strokeLinecap='round'
      />
      <path d='M9.2 13.2h4.8' stroke='currentColor' strokeWidth='1.55' strokeLinecap='round' />
    </svg>
  );
}

function MileageIcon() {
  return (
    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' aria-hidden>
      <path
        d='M4.8 17.2a8.7 8.7 0 1 1 14.4 0'
        stroke='currentColor'
        strokeWidth='1.7'
        strokeLinecap='round'
      />
      <path
        d='M12 15.2 15.4 9.8'
        stroke='currentColor'
        strokeWidth='1.7'
        strokeLinecap='round'
      />
      <circle cx='12' cy='15.2' r='1.35' fill='currentColor' />
      <path
        d='M7.2 17.2h9.6'
        stroke='currentColor'
        strokeWidth='1.7'
        strokeLinecap='round'
      />
    </svg>
  );
}

function TransmissionIcon() {
  return (
    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' aria-hidden>
      <path
        d='M7 4.5v15M12 4.5v6.5h5M17 11v8.5'
        stroke='currentColor'
        strokeWidth='1.7'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <circle cx='7' cy='4.5' r='1.7' fill='currentColor' />
      <circle cx='12' cy='4.5' r='1.7' fill='currentColor' />
      <circle cx='17' cy='11' r='1.7' fill='currentColor' />
      <circle cx='7' cy='19.5' r='1.7' fill='currentColor' />
      <circle cx='17' cy='19.5' r='1.7' fill='currentColor' />
    </svg>
  );
}

function ZoomIcon() {
  return (
    <svg width='16' height='16' viewBox='0 0 24 24' fill='none' aria-hidden>
      <circle cx='11' cy='11' r='6.25' stroke='currentColor' strokeWidth='1.7' />
      <path
        d='M16.2 16.2 20.5 20.5'
        stroke='currentColor'
        strokeWidth='1.7'
        strokeLinecap='round'
      />
      <path
        d='M11 8.4v5.2M8.4 11h5.2'
        stroke='currentColor'
        strokeWidth='1.7'
        strokeLinecap='round'
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width='12' height='12' viewBox='0 0 12 12' fill='none' aria-hidden>
      <path
        d='M2.2 6.2 4.7 8.7 9.8 3.4'
        stroke='currentColor'
        strokeWidth='1.6'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}

function ChevronLeft() {
  return (
    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' aria-hidden>
      <path
        d='M14.5 5.5 8 12l6.5 6.5'
        stroke='currentColor'
        strokeWidth='1.8'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' aria-hidden>
      <path
        d='M9.5 5.5 16 12l-6.5 6.5'
        stroke='currentColor'
        strokeWidth='1.8'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}

function SpecIcon({ type }: { type: SpecItem['icon'] }) {
  if (type === 'year') return <YearIcon />;
  if (type === 'engine') return <EngineIcon />;
  if (type === 'transmission') return <TransmissionIcon />;
  return <MileageIcon />;
}

function padIndex(n: number) {
  return String(n).padStart(2, '0');
}

function indicatorWindow(active: number, total: number, max = MAX_DOTS): number[] {
  if (total <= max) return Array.from({ length: total }, (_, i) => i);
  const half = Math.floor(max / 2);
  let start = Math.max(0, active - half);
  const end = Math.min(total, start + max);
  start = Math.max(0, end - max);
  return Array.from({ length: end - start }, (_, i) => start + i);
}

export function CaseCard({ item }: Props) {
  const t = useTranslations('SuccessCases');
  const uid = useId().replace(/:/g, '');
  const [active, setActive] = useState(0);
  const [gallery, setGallery] = useState<SwiperType | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const images =
    item.images?.map((entry) => entry?.image).filter((image): image is Media => isMedia(image)) ??
    [];
  const title = item.title?.trim() ?? '';

  const onSlideChange = useCallback((swiper: SwiperType) => {
    setActive(swiper.realIndex);
  }, []);

  const goTo = useCallback(
    (index: number) => {
      if (!gallery) return;
      if (gallery.params.loop) gallery.slideToLoop(index);
      else gallery.slideTo(index);
    },
    [gallery],
  );

  const openLightbox = useCallback((index: number) => {
    setActive(index);
    setLightboxOpen(true);
  }, []);

  const onLightboxIndex = useCallback(
    (index: number) => {
      setActive(index);
      goTo(index);
    },
    [goTo],
  );

  const specs = useMemo(() => {
    const list: SpecItem[] = [];
    const year = item.year?.trim();
    const engine = item.engine?.trim();
    const mileage = item.mileage?.trim();
    const transmission = item.transmission?.trim();

    if (year) list.push({ key: 'year', value: year, label: t('specYear'), icon: 'year' });
    if (engine) list.push({ key: 'engine', value: engine, label: t('specEngine'), icon: 'engine' });
    if (mileage) {
      list.push({ key: 'mileage', value: mileage, label: t('specMileage'), icon: 'mileage' });
    } else if (transmission) {
      list.push({
        key: 'transmission',
        value: transmission,
        label: t('specTransmission'),
        icon: 'transmission',
      });
    }
    return list;
  }, [item.year, item.engine, item.mileage, item.transmission, t]);

  if (!title || !images.length) return null;

  const originLabel = t(`origin.${item.origin}`);
  const showGalleryNav = images.length > 1;
  const prevClass = `case-gallery-prev-${uid}`;
  const nextClass = `case-gallery-next-${uid}`;
  const dots = indicatorWindow(active, images.length);

  return (
    <article className={styles.card}>
      <div className={styles.mainMedia}>
        <span className={styles.statusBadge}>
          <CheckIcon />
          {t('delivered')}
        </span>

        <button
          type='button'
          className={styles.zoomBtn}
          onClick={() => openLightbox(active)}
          aria-label={t('zoomPhoto', { title })}
        >
          <ZoomIcon />
        </button>

        <Swiper
          className={styles.gallerySwiper}
          modules={showGalleryNav ? [Navigation] : []}
          nested
          speed={320}
          loop={showGalleryNav}
          onSwiper={setGallery}
          onSlideChange={onSlideChange}
          navigation={
            showGalleryNav
              ? {
                  prevEl: `.${prevClass}`,
                  nextEl: `.${nextClass}`,
                }
              : undefined
          }
        >
          {images.map((image, index) => (
            <SwiperSlide key={image.id ?? index} className={styles.gallerySlide}>
              <button
                type='button'
                className={styles.photoButton}
                onClick={() => openLightbox(index)}
                aria-label={t('openPhoto', { title, n: index + 1 })}
              >
                <CMSMedia
                  media={image}
                  className={styles.photo}
                  fill
                  sizes='(max-width: 767px) 92vw, (max-width: 1199px) 45vw, 360px'
                />
              </button>
            </SwiperSlide>
          ))}
        </Swiper>

        <div className={styles.mediaFade} aria-hidden />

        {showGalleryNav ? (
          <>
            <button
              type='button'
              className={`${styles.galleryCtrl} ${styles.galleryPrev} ${prevClass}`}
              aria-label={t('prevPhoto')}
            >
              <ChevronLeft />
            </button>
            <button
              type='button'
              className={`${styles.galleryCtrl} ${styles.galleryNext} ${nextClass}`}
              aria-label={t('nextPhoto')}
            >
              <ChevronRight />
            </button>
            <div className={styles.indicators} role='tablist' aria-label={t('photoIndicators')}>
              {dots.map((index) => {
                const isActive = active === index;
                return (
                  <button
                    key={index}
                    type='button'
                    role='tab'
                    className={
                      isActive ? `${styles.indicator} ${styles.indicatorActive}` : styles.indicator
                    }
                    aria-label={t('goToPhoto', { n: index + 1 })}
                    aria-selected={isActive}
                    onClick={() => goTo(index)}
                  />
                );
              })}
            </div>
            <span className={styles.counter} aria-live='polite'>
              {padIndex(active + 1)} / {padIndex(images.length)}
            </span>
          </>
        ) : null}
      </div>

      <div className={styles.body}>
        <h3 className={styles.cardTitle}>{title}</h3>

        {specs.length ? (
          <dl className={styles.specGrid}>
            {specs.map((spec) => (
              <div key={spec.key} className={styles.specItem}>
                <span className={styles.specIcon}>
                  <SpecIcon type={spec.icon} />
                </span>
                <div className={styles.specCopy}>
                  <dt className={styles.specValue}>{spec.value}</dt>
                  <dd className={styles.specLabel}>{spec.label}</dd>
                </div>
              </div>
            ))}
          </dl>
        ) : null}

        <div className={styles.footer}>
          <span className={styles.route}>
            <PinIcon />
            {originLabel}
          </span>
          <button
            type='button'
            className={styles.detailsBtn}
            onClick={() => openLightbox(active)}
          >
            {t('viewPhotos')}
          </button>
        </div>
      </div>

      <CaseLightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        images={images}
        index={active}
        onIndexChange={onLightboxIndex}
        title={title}
      />
    </article>
  );
}
