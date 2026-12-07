'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';
import * as Dialog from '@radix-ui/react-dialog';
import type { Swiper as SwiperType } from 'swiper';
import { Swiper, SwiperSlide } from 'swiper/react';

import { CMSMedia } from '@/components/CMSMedia';
import { getMediaUrl } from '@/lib/cms/resolveMediaUrl';
import type { Media } from '@autosearch/cms/payload-types';

import { ZoomableFrame } from './ZoomableFrame';

import styles from './CaseLightbox.module.scss';

import 'swiper/css';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  images: Media[];
  index: number;
  onIndexChange: (index: number) => void;
  title: string;
};

function ChevronLeft() {
  return (
    <svg width='22' height='22' viewBox='0 0 24 24' fill='none' aria-hidden>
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
    <svg width='22' height='22' viewBox='0 0 24 24' fill='none' aria-hidden>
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

function prefetchNeighbors(images: Media[], index: number) {
  if (typeof window === 'undefined' || !images.length) return;
  const total = images.length;
  const targets = [index, (index - 1 + total) % total, (index + 1) % total];
  const seen = new Set<number>();
  for (const i of targets) {
    if (seen.has(i)) continue;
    seen.add(i);
    const url = getMediaUrl(images[i]);
    if (!url) continue;
    const img = new window.Image();
    img.decoding = 'async';
    img.src = url;
  }
}

export function CaseLightbox({
  open,
  onOpenChange,
  images,
  index,
  onIndexChange,
  title,
}: Props) {
  const t = useTranslations('SuccessCases');
  const reduceMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [swiper, setSwiper] = useState<SwiperType | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const syncingRef = useRef(false);
  const total = images.length;
  const showNav = total > 1;
  const activeIndex = Math.min(Math.max(index, 0), Math.max(total - 1, 0));

  const goPrev = useCallback(() => {
    swiper?.slidePrev();
  }, [swiper]);

  const goNext = useCallback(() => {
    swiper?.slideNext();
  }, [swiper]);

  const goTo = useCallback(
    (target: number) => {
      if (!swiper) return;
      syncingRef.current = true;
      if (swiper.params.loop) swiper.slideToLoop(target);
      else swiper.slideTo(target);
      onIndexChange(target);
      requestAnimationFrame(() => {
        syncingRef.current = false;
      });
    },
    [swiper, onIndexChange],
  );

  useEffect(() => {
    if (!open) {
      setZoomed(false);
      return;
    }
    prefetchNeighbors(images, activeIndex);
  }, [open, images, activeIndex]);

  useEffect(() => {
    if (!swiper || swiper.destroyed) return;
    swiper.allowTouchMove = !zoomed;
  }, [swiper, zoomed]);

  // Keep Swiper aligned when the card gallery changes the controlled index.
  useEffect(() => {
    if (!open || !swiper || swiper.destroyed) return;
    const current = swiper.realIndex;
    if (current === activeIndex) return;
    syncingRef.current = true;
    if (swiper.params.loop) swiper.slideToLoop(activeIndex, reduceMotion ? 0 : 350);
    else swiper.slideTo(activeIndex, reduceMotion ? 0 : 350);
    requestAnimationFrame(() => {
      syncingRef.current = false;
    });
  }, [open, swiper, activeIndex, reduceMotion]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, goPrev, goNext]);

  const onSlideChange = useCallback(
    (instance: SwiperType) => {
      setZoomed(false);
      if (syncingRef.current) return;
      onIndexChange(instance.realIndex);
      prefetchNeighbors(images, instance.realIndex);
    },
    [images, onIndexChange],
  );

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal forceMount>
        <AnimatePresence>
          {open ? (
            <>
              <Dialog.Overlay asChild forceMount>
                <motion.div
                  key='case-lightbox-overlay'
                  className={styles.overlay}
                  data-lenis-prevent
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0.01 : 0.22 }}
                />
              </Dialog.Overlay>
              <Dialog.Content
                asChild
                forceMount
                onOpenAutoFocus={(event) => {
                  event.preventDefault();
                  closeRef.current?.focus();
                }}
              >
                <motion.div
                  key='case-lightbox-content'
                  className={styles.content}
                  data-lenis-prevent
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                  transition={
                    reduceMotion
                      ? { duration: 0.01 }
                      : { type: 'spring', stiffness: 380, damping: 28, mass: 0.85 }
                  }
                >
                  <Dialog.Title className={styles.srOnly}>
                    {t('lightboxTitle', { title })}
                  </Dialog.Title>

                  <div className={styles.stage}>
                    <div className={styles.toolbar}>
                      <p className={styles.caption}>
                        <span className={styles.captionTitle}>{title}</span>
                        {showNav ? (
                          <span className={styles.captionCount}>
                            {t('photoOf', { n: activeIndex + 1, total })}
                          </span>
                        ) : null}
                        <span className={styles.captionHint}>{t('zoomHint')}</span>
                      </p>
                      <Dialog.Close
                        ref={closeRef}
                        className={styles.close}
                        aria-label={t('closeLightbox')}
                      >
                        <span aria-hidden>×</span>
                      </Dialog.Close>
                    </div>

                    <div className={styles.viewer}>
                      {showNav ? (
                        <button
                          type='button'
                          className={`${styles.nav} ${styles.navPrev}`}
                          onClick={goPrev}
                          aria-label={t('prevPhoto')}
                        >
                          <ChevronLeft />
                        </button>
                      ) : null}

                      <div className={styles.frame}>
                        <Swiper
                          className={styles.swiper}
                          initialSlide={activeIndex}
                          speed={reduceMotion ? 0 : 350}
                          loop={showNav}
                          allowTouchMove={!zoomed}
                          onSwiper={setSwiper}
                          onSlideChange={onSlideChange}
                          watchSlidesProgress
                        >
                          {images.map((image, slideIndex) => (
                            <SwiperSlide key={image.id ?? slideIndex} className={styles.slide}>
                              <ZoomableFrame
                                resetKey={`${open}-${activeIndex}`}
                                onZoomChange={
                                  slideIndex === activeIndex ? setZoomed : undefined
                                }
                                ariaLabel={t('openPhoto', {
                                  title,
                                  n: slideIndex + 1,
                                })}
                              >
                                <CMSMedia
                                  media={image}
                                  className={styles.image}
                                  fill
                                  sizes='(max-width: 1199px) 100vw, min(1600px, 100vw)'
                                  priority={slideIndex === activeIndex}
                                />
                              </ZoomableFrame>
                            </SwiperSlide>
                          ))}
                        </Swiper>
                      </div>

                      {showNav ? (
                        <button
                          type='button'
                          className={`${styles.nav} ${styles.navNext}`}
                          onClick={goNext}
                          aria-label={t('nextPhoto')}
                        >
                          <ChevronRight />
                        </button>
                      ) : null}
                    </div>

                    {showNav ? (
                      <div
                        className={styles.indicators}
                        role='tablist'
                        aria-label={t('photoIndicators')}
                      >
                        {images.map((image, dotIndex) => {
                          const isActive = activeIndex === dotIndex;
                          return (
                            <button
                              key={image.id ?? dotIndex}
                              type='button'
                              role='tab'
                              className={
                                isActive
                                  ? `${styles.indicator} ${styles.indicatorActive}`
                                  : styles.indicator
                              }
                              aria-label={t('goToPhoto', { n: dotIndex + 1 })}
                              aria-selected={isActive}
                              onClick={() => goTo(dotIndex)}
                            />
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </motion.div>
              </Dialog.Content>
            </>
          ) : null}
        </AnimatePresence>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
