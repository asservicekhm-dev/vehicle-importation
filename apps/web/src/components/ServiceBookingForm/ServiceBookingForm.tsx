'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';

import { sendForm } from '@/actions/sendForm';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Select } from '@/components/Select';
import { Textarea } from '@/components/Textarea';
import { useGlobals } from '@/contexts/GlobalsContext';
import { estimateTurnkeyFee, formatMoney } from '@/lib/booking/priceEstimate';
import { subscribeBookingServiceDeepLink } from '@/lib/booking/serviceDeepLink';
import { FORM_HONEYPOT_FIELD } from '@/lib/formSpam';
import {
  formatUaPhoneMask,
  isCompleteUaPhone,
  normalizeUaPhoneDigits,
  phoneDigits,
  UA_PHONE_PLACEHOLDER,
} from '@/lib/phoneMask';
import { prefersReducedMotion } from '@/lib/smoothScrollTo';
import type { Form } from '@autosearch/cms/payload-types';
import {
  type BookingServiceMode,
  carBrands,
  carTypes,
  isBookingServiceMode,
  isImportBookingServiceMode,
  localizeOptions,
} from '@autosearch/config';

import styles from './ServiceBookingForm.module.scss';

const MIN_NAME = 3;
const MAX_NAME = 50;
const MAX_MESSAGE = 500;

type FormValues = {
  service: BookingServiceMode;
  name: string;
  phone: string;
  message: string;
  carType: string;
  carBrand: string;
  /** Honeypot — must stay empty. */
  companyWebsite: string;
};

type Props = {
  form: Form;
  initialMode?: BookingServiceMode;
  /** Pitch (top): required fields only + import estimate. Callback (bottom): full field set. */
  compact?: boolean;
  className?: string;
};

/** Matches `--space-4` — numeric so motion can interpolate (calc()/var() snaps). */
const FIELDS_GAP_PX = 16;

const modeTransition = { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const };

/**
 * Height tween for callback (non-compact) mode fields via AnimatePresence.
 * Negative margin cancels `.fields` flex gap while collapsed so unmount does
 * not snap the submit button.
 */
const modeMotion = {
  initial: { opacity: 0, height: 0, marginTop: -FIELDS_GAP_PX },
  animate: { opacity: 1, height: 'auto', marginTop: 0 },
  exit: { opacity: 0, height: 0, marginTop: -FIELDS_GAP_PX },
  transition: modeTransition,
};

/** Pitch form: always-mounted slot — avoids AnimatePresence height:auto exit sticks. */
const compactModeOpen = { height: 'auto' as const, opacity: 1, marginTop: 0 };
const compactModeClosed = { height: 0, opacity: 0, marginTop: -FIELDS_GAP_PX };

const priceMotion = {
  initial: { opacity: 0, y: 12, height: 0 },
  animate: { opacity: 1, y: 0, height: 'auto' },
  exit: { opacity: 0, y: -6, height: 0 },
  transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
};

const priceValueMotion = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
};

function CheckIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox='0 0 12 12' fill='none' aria-hidden>
      <path
        d='M2.5 6.2 4.8 8.5 9.5 3.5'
        stroke='currentColor'
        strokeWidth='1.75'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}

export function ServiceBookingForm({
  form,
  initialMode = 'consultation',
  compact = false,
  className,
}: Props) {
  const t = useTranslations('Form');
  const locale = useLocale() === 'en' ? 'en' : 'ua';
  const { priceList } = useGlobals();
  const [status, setStatus] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (status?.kind !== 'success') return;
    const node = successRef.current;
    if (!node) return;

    const scrollToSuccess = () => {
      const headerRaw = getComputedStyle(document.documentElement)
        .getPropertyValue('--header-offset')
        .trim();
      const headerPx = Number.parseFloat(headerRaw) || 96;
      const breathingRoom = 24;
      const top =
        window.scrollY + node.getBoundingClientRect().top - headerPx - breathingRoom;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    };

    // Wait for the tall form to unmount and success layout to settle.
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(scrollToSuccess);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [status?.kind]);

  const {
    control,
    handleSubmit,
    register,
    watch,
    setValue,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    mode: 'onChange',
    defaultValues: {
      service: initialMode,
      name: '',
      phone: '',
      message: '',
      carType: '',
      carBrand: '',
      companyWebsite: '',
    },
  });

  useEffect(() => {
    if (isBookingServiceMode(initialMode)) {
      setValue('service', initialMode);
    }
  }, [initialMode, setValue]);

  useEffect(() => {
    return subscribeBookingServiceDeepLink((mode) => {
      setValue('service', mode);
    });
  }, [setValue]);

  const service = watch('service');
  const isImport = isImportBookingServiceMode(service);

  const serviceOptions = useMemo(
    () => [
      { value: 'consultation', label: t('modeConsultation') },
      { value: 'usa', label: t('modeUsa') },
      { value: 'korea', label: t('modeKorea') },
      { value: 'europe', label: t('modeEurope') },
    ],
    [t],
  );

  const typeOptions = useMemo(() => localizeOptions(carTypes, locale), [locale]);
  const brandOptions = useMemo(() => localizeOptions(carBrands, locale), [locale]);

  const importEstimate = useMemo(() => {
    if (!isImport) return null;
    return estimateTurnkeyFee(priceList, service);
  }, [isImport, priceList, service]);

  /** Keep last import quote mounted while the pitch slot collapses, so height can tween. */
  const lastImportEstimateRef = useRef(importEstimate);
  if (importEstimate) lastImportEstimateRef.current = importEstimate;
  const pitchEstimate = importEstimate ?? lastImportEstimateRef.current;

  const onSubmit = handleSubmit(async (data) => {
    setStatus(null);
    const formId = form.id;
    if (!formId) {
      setStatus({ kind: 'error', text: t('notConfigured') });
      return;
    }

    const rows: { field: string; value: string }[] = [
      { field: 'service', value: data.service },
      { field: 'type', value: data.service },
      { field: 'name', value: data.name.trim() },
      {
        field: 'phone',
        value: normalizeUaPhoneDigits(data.phone) || phoneDigits(data.phone),
      },
    ];

    if (!compact && data.message.trim()) {
      rows.push({ field: 'message', value: data.message.trim().slice(0, MAX_MESSAGE) });
    }

    if (isImportBookingServiceMode(data.service)) {
      rows.push({ field: 'origin', value: data.service });
      if (!compact && data.carType) rows.push({ field: 'carType', value: data.carType });
      if (!compact && data.carBrand) rows.push({ field: 'carBrand', value: data.carBrand });
      const estimate = estimateTurnkeyFee(priceList, data.service);
      if (estimate) {
        rows.push({
          field: 'expectedPrice',
          value: formatMoney(estimate.amount, estimate.currency, estimate.from),
        });
      }
    }

    if (typeof window !== 'undefined' && window.location.href) {
      rows.push({ field: 'source', value: window.location.href });
    }

    rows.push({
      field: FORM_HONEYPOT_FIELD,
      value: data.companyWebsite?.trim() ?? '',
    });

    const result = await sendForm({ form: formId, submissionData: rows });
    if (!result.ok) {
      setStatus({
        kind: 'error',
        text: result.message?.trim() || result.title || t('errorGeneric'),
      });
      return;
    }

    reset({
      service: data.service,
      name: '',
      phone: '',
      message: '',
      companyWebsite: '',
      carType: '',
      carBrand: '',
    });
    setStatus({
      kind: 'success',
      text: form.successMessage?.trim() || t('successFallback'),
    });
  });

  if (status?.kind === 'success') {
    return (
      <motion.div
        ref={successRef}
        className={styles.success}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      >
        <motion.span
          className={styles.successIcon}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 16, delay: 0.05 }}
        >
          <CheckIcon />
        </motion.span>
        <h3 className={styles.successTitle}>{t('successTitle')}</h3>
        <p className={styles.successText}>{status.text}</p>
        <Button
          type='button'
          variant='outline'
          className={styles.successReset}
          onClick={() => setStatus(null)}
        >
          {t('successAgain')}
        </Button>
      </motion.div>
    );
  }

  return (
    <form
      className={[styles.root, compact ? styles.rootCompact : '', className].filter(Boolean).join(' ')}
      noValidate
      onSubmit={onSubmit}
    >
      <div className={styles.honeypot} aria-hidden='true'>
        <label htmlFor={`hp-${form.id}`}>
          Company website
          <input
            id={`hp-${form.id}`}
            type='text'
            tabIndex={-1}
            autoComplete='off'
            {...register('companyWebsite')}
          />
        </label>
      </div>
      <div className={styles.fields}>
        <Controller
          control={control}
          name='service'
          render={({ field }) => (
            <Select
              label={compact ? undefined : t('labelService')}
              options={serviceOptions}
              value={field.value}
              onChange={(value) => field.onChange(value as BookingServiceMode)}
              searchable={false}
              creatable={false}
              size={compact ? 'sm' : 'md'}
              placeholder={t('placeholderService')}
              className={compact ? styles.serviceCompact : undefined}
            />
          )}
        />

        <div className={compact ? styles.rowCompact : styles.row}>
          <Controller
            control={control}
            name='name'
            rules={{
              required: t('required'),
              validate: (raw) => {
                const value = String(raw ?? '').trim();
                if (value.length < MIN_NAME) return t('nameMin', { min: MIN_NAME });
                if (value.length > MAX_NAME) return t('nameMax', { max: MAX_NAME });
                return true;
              },
            }}
            render={({ field, fieldState }) => (
              <Input
                {...field}
                label={`* ${t('labelName')}`}
                placeholder={t('placeholderName')}
                autoComplete='name'
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name='phone'
            rules={{
              required: t('required'),
              validate: (raw) => isCompleteUaPhone(String(raw ?? '')) || t('phoneInvalid'),
            }}
            render={({ field, fieldState }) => (
              <Input
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={(e) => field.onChange(formatUaPhoneMask(e.target.value))}
                type='tel'
                inputMode='tel'
                autoComplete='tel'
                label={`* ${t('labelPhone')}`}
                placeholder={t('placeholderPhone') || UA_PHONE_PLACEHOLDER}
                error={fieldState.error?.message}
              />
            )}
          />
        </div>

        {compact ? (
          <motion.div
            className={styles.modeFields}
            initial={false}
            animate={isImport ? compactModeOpen : compactModeClosed}
            transition={modeTransition}
            aria-hidden={!isImport}
          >
            {/*
              Single height tween on this slot. Nested height:0→auto on the price
              card was re-measuring mid-tween and snapping the submit button.
              Last quote stays mounted so collapse still has measurable content.
            */}
            {pitchEstimate ? (
              <div className={styles.price}>
                <p className={styles.priceTitle}>{t('expectedPrice')}</p>
                <div className={styles.priceValueSwap}>
                  <AnimatePresence mode='wait' initial={false}>
                    <motion.p
                      key={`${pitchEstimate.amount}-${pitchEstimate.currency}-${pitchEstimate.from}`}
                      className={styles.priceValue}
                      {...priceValueMotion}
                    >
                      {formatMoney(
                        pitchEstimate.amount,
                        pitchEstimate.currency,
                        pitchEstimate.from,
                      )}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>
            ) : null}
          </motion.div>
        ) : (
          <AnimatePresence initial={false}>
            {isImport ? (
              <motion.div key='import' className={styles.modeFields} {...modeMotion}>
                <div className={styles.row}>
                  <Controller
                    control={control}
                    name='carType'
                    render={({ field }) => (
                      <Select
                        label={t('labelCarType')}
                        options={typeOptions}
                        value={field.value}
                        onChange={field.onChange}
                        searchable
                        creatable
                        placeholder={t('placeholderCarType')}
                        searchPlaceholder={t('searchPlaceholder')}
                        createLabel={(q) => t('useCustom', { value: q })}
                        emptyLabel={t('emptyOptions')}
                      />
                    )}
                  />
                  <Controller
                    control={control}
                    name='carBrand'
                    render={({ field }) => (
                      <Select
                        label={t('labelCarBrand')}
                        options={brandOptions}
                        value={field.value}
                        onChange={field.onChange}
                        searchable
                        creatable
                        placeholder={t('placeholderCarBrand')}
                        searchPlaceholder={t('searchPlaceholder')}
                        createLabel={(q) => t('useCustom', { value: q })}
                        emptyLabel={t('emptyOptions')}
                      />
                    )}
                  />
                </div>

                <AnimatePresence initial={false}>
                  {importEstimate ? (
                    <motion.div key='import-price' className={styles.price} {...priceMotion}>
                      <p className={styles.priceTitle}>{t('expectedPrice')}</p>
                      <div className={styles.priceValueSwap}>
                        <AnimatePresence mode='wait' initial={false}>
                          <motion.p
                            key={`${importEstimate.amount}-${importEstimate.currency}-${importEstimate.from}`}
                            className={styles.priceValue}
                            {...priceValueMotion}
                          >
                            {formatMoney(
                              importEstimate.amount,
                              importEstimate.currency,
                              importEstimate.from,
                            )}
                          </motion.p>
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                <Controller
                  control={control}
                  name='message'
                  rules={{
                    validate: (raw) =>
                      String(raw ?? '').length <= MAX_MESSAGE ||
                      t('messageMax', { max: MAX_MESSAGE }),
                  }}
                  render={({ field, fieldState }) => (
                    <Textarea
                      {...field}
                      label={t('labelMessage')}
                      placeholder={t('placeholderMessage')}
                      rows={3}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </motion.div>
            ) : (
              <motion.div key='consultation' className={styles.modeFields} {...modeMotion}>
                <Controller
                  control={control}
                  name='message'
                  rules={{
                    validate: (raw) =>
                      String(raw ?? '').length <= MAX_MESSAGE ||
                      t('messageMax', { max: MAX_MESSAGE }),
                  }}
                  render={({ field, fieldState }) => (
                    <Textarea
                      {...field}
                      label={t('labelMessage')}
                      placeholder={t('placeholderMessage')}
                      rows={4}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {status?.kind === 'error' ? (
        <p className={`${styles.status} ${styles.statusError}`} role='status'>
          {status.text}
        </p>
      ) : null}

      <Button className={styles.submit} type='submit' disabled={isSubmitting}>
        {isSubmitting ? t('submitting') : form.submitButtonLabel?.trim() || t('submitFallback')}
      </Button>
    </form>
  );
}
