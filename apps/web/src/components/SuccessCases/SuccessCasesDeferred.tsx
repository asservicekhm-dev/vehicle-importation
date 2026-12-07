'use client';

import { Container } from '@/components/Container';
import { LazyMount } from '@/components/LazyMount';
import type { SuccessCasesBlockFields } from '@autosearch/cms/payload-types';

import styles from './SuccessCases.module.scss';

type Props = SuccessCasesBlockFields;

const loadSuccessCases = () => import('./SuccessCases').then((m) => m.SuccessCases);

function sectionIdFrom(props: Props) {
  return (props.blockName || props.id || 'cases').toString();
}

function hashTargets(sectionId: string) {
  if (typeof window === 'undefined') return false;
  return window.location.hash.replace(/^#/, '') === sectionId;
}

// Warm the chunk before React paints when landing on `/#cases`.
if (typeof window !== 'undefined' && hashTargets('cases')) {
  void loadSuccessCases();
}

function hasRenderableCase(
  item: NonNullable<SuccessCasesBlockFields['cases']>[number],
): boolean {
  const title = item?.title?.trim();
  const images =
    item?.images?.filter((entry) => entry?.image && typeof entry.image !== 'string') ?? [];
  return Boolean(title && images.length);
}

function SuccessCasesShell({ eyebrow, title, titleAccent, intro, cases }: Props) {
  const heading = title?.trim() ?? '';
  const accent = titleAccent?.trim() ?? '';
  const list = cases?.filter(hasRenderableCase) ?? [];
  const headingId = 'cases-title';

  if (!heading && !accent && !list.length) return null;

  return (
    <section
      className={styles.section}
      aria-labelledby={heading || accent ? headingId : undefined}
      data-ac-shell
      aria-busy
    >
      <Container>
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
              </div>
            ) : null}
          </div>
          {list.length ? (
            <ul className={styles.shellList}>
              {list.map((item) => {
                const specs = [item.year, item.engine, item.mileage ?? item.transmission]
                  .map((value) => value?.trim())
                  .filter(Boolean);
                return (
                  <li key={item.id ?? item.title} className={styles.shellItem}>
                    <p className={styles.shellTitle}>{item.title}</p>
                    {specs.length ? <p className={styles.shellSpecs}>{specs.join(' • ')}</p> : null}
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

export function SuccessCasesDeferred(props: Props) {
  const sectionId = sectionIdFrom(props);

  return (
    <LazyMount
      id={sectionId}
      className={styles.anchor}
      load={loadSuccessCases}
      props={props}
      shell={<SuccessCasesShell {...props} />}
    />
  );
}
