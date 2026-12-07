'use client';

import { useId, useSyncExternalStore, type MouseEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Navigation, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import { AnimatedContent } from '@/components/AnimatedContent';
import { Button } from '@/components/Button';
import { Container } from '@/components/Container';
import { routing } from '@/i18n/routing';
import { smoothScrollToHash } from '@/lib/smoothScrollTo';
import type { SuccessCasesBlockFields } from '@autosearch/cms/payload-types';

import { CaseCard } from './CaseCard';

import styles from './SuccessCases.module.scss';

import 'swiper/css';
import 'swiper/css/pagination';

const TABLET_UP = '(min-width: 768px)';

function subscribeTabletUp(onChange: () => void) {
  const mq = window.matchMedia(TABLET_UP);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

/** Mobile = vertical list; tablet+ = carousel. SSR assumes mobile (list). */
function useTabletUp() {
  return useSyncExternalStore(
    subscribeTabletUp,
    () => window.matchMedia(TABLET_UP).matches,
    () => false,
  );
}

type Props = SuccessCasesBlockFields;

function hasRenderableCase(
  item: NonNullable<SuccessCasesBlockFields['cases']>[number],
): boolean {
  const title = item?.title?.trim();
  const images =
    item?.images?.filter((entry) => entry?.image && typeof entry.image !== 'string') ?? [];
  return Boolean(title && images.length);
}

function ChevronLeft() {
  return (
    <svg width='20' height='20' viewBox='0 0 24 24' fill='none' aria-hidden>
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
    <svg width='20' height='20' viewBox='0 0 24 24' fill='none' aria-hidden>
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

function CarMarkIcon() {
  return <span className={styles.carMark} aria-hidden />;
}

export function SuccessCases({
  id,
  blockName,
  eyebrow,
  title,
  titleAccent,
  intro,
  cases,
}: Props) {
  const t = useTranslations('SuccessCases');
  const locale = useLocale();
  const uid = useId().replace(/:/g, '');
  const tabletUp = useTabletUp();

  const heading = title?.trim() ?? '';
  const accent = titleAccent?.trim() ?? '';
  const list = cases?.filter(hasRenderableCase) ?? [];
  const sectionId = (blockName || id || 'cases').toString();
  const headingId = `${sectionId}-title`;
  const showNav = list.length > 1;
  const prevClass = `cases-prev-${uid}`;
  const nextClass = `cases-next-${uid}`;
  const callbackHref =
    locale === routing.defaultLocale ? '/#callback' : `/${locale}/#callback`;

  const onCallbackClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    // Same-document hash — next-intl <Link> drops the hash / jumps without Lenis.
    smoothScrollToHash('#callback');
  };

  if (!heading && !accent && !list.length) return null;

  return (
    <section
      className={styles.section}
      aria-labelledby={heading || accent ? headingId : undefined}
    >
      <Container>
        <AnimatedContent distance={72} duration={0.95}>
          <div className={styles.panel}>
            <div className={styles.topBar}>
              <div className={styles.headingGroup}>
                {eyebrow?.trim() ? (
                  <p className={styles.eyebrow}>
                    <span className={styles.eyebrowMark} aria-hidden />
                    {eyebrow.trim()}
                  </p>
                ) : null}
                {heading || accent ? (
                  <h2 id={headingId} className={styles.title}>
                    {heading ? <span className={styles.titleMain}>{heading}</span> : null}
                    {accent ? <span className={styles.titleAccent}>{accent}</span> : null}
                  </h2>
                ) : null}
              </div>
              {intro?.trim() ? (
                <div className={styles.introWrap}>
                  <p className={styles.intro}>{intro.trim()}</p>
                  <span className={styles.introDecor} aria-hidden />
                </div>
              ) : null}
            </div>

            {list.length ? (
              tabletUp ? (
                <div className={styles.sliderWrap}>
                  {showNav ? (
                    <>
                      <button
                        type='button'
                        className={`${styles.navBtn} ${styles.navPrev} ${prevClass}`}
                        aria-label={t('prev')}
                      >
                        <ChevronLeft />
                      </button>
                      <button
                        type='button'
                        className={`${styles.navBtn} ${styles.navNext} ${nextClass}`}
                        aria-label={t('next')}
                      >
                        <ChevronRight />
                      </button>
                    </>
                  ) : null}

                  <Swiper
                    className={styles.slider}
                    modules={[Navigation, Pagination]}
                    spaceBetween={16}
                    slidesPerView={2}
                    speed={500}
                    watchOverflow
                    rewind={list.length > 1}
                    navigation={
                      showNav
                        ? {
                            prevEl: `.${prevClass}`,
                            nextEl: `.${nextClass}`,
                          }
                        : undefined
                    }
                    pagination={
                      list.length > 1
                        ? {
                            clickable: true,
                            horizontalClass: styles.bullets,
                            bulletClass: `swiper-pagination-bullet ${styles.bullet}`,
                            bulletActiveClass: `swiper-pagination-bullet-active ${styles.bulletActive}`,
                          }
                        : false
                    }
                    breakpoints={{
                      1200: { slidesPerView: 3, spaceBetween: 22 },
                    }}
                  >
                    {list.map((item, index) => (
                      <SwiperSlide key={item.id ?? index} className={styles.slideOuter}>
                        <CaseCard item={item} />
                      </SwiperSlide>
                    ))}
                  </Swiper>
                </div>
              ) : (
                <ul className={styles.caseList}>
                  {list.map((item, index) => (
                    <li key={item.id ?? index} className={styles.caseListItem}>
                      <CaseCard item={item} />
                    </li>
                  ))}
                </ul>
              )
            ) : null}

            <div className={styles.cta}>
              <span className={styles.ctaIcon}>
                <CarMarkIcon />
              </span>
              <div className={styles.ctaCopy}>
                <p className={styles.ctaTitle}>{t('ctaTitle')}</p>
                <p className={styles.ctaBody}>{t('ctaBody')}</p>
              </div>
              <Button asChild className={styles.ctaButton}>
                <a href={callbackHref} onClick={onCallbackClick}>
                  {t('ctaButton')}
                </a>
              </Button>
            </div>
          </div>
        </AnimatedContent>
      </Container>
    </section>
  );
}
