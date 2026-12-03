import React, { useMemo, useRef, useState } from 'react';
import {
  computeScentMatches,
  type ScentFinderConfig,
  type ScentPerfumeSummary,
  type ScentQuizOption,
} from '../../lib/scentFinder';
import { priceLabel } from '../../data/fragrances';
import { resolvePublicImageUrl } from '../../data/images';
import { AddToCartButton } from '../cart/AddToCartButton';

interface ScentFinderQuizProps {
  config: ScentFinderConfig;
  perfumes: ScentPerfumeSummary[];
}

export const ScentFinderQuiz: React.FC<ScentFinderQuizProps> = ({ config, perfumes }) => {
  const questions = config.questions || [];
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Array<ScentQuizOption | null>>([]);
  const [isFinished, setIsFinished] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const activeQuestion = questions[stepIndex];

  const matches = useMemo(() => {
    if (!isFinished) return [];
    return computeScentMatches(selectedOptions, perfumes);
  }, [isFinished, selectedOptions, perfumes]);

  const winnerMatch = matches[0] || null;
  const runnerUpMatch = config.showRunnerUp && matches.length > 1 ? matches[1] : null;

  const handleSelectOption = (opt: ScentQuizOption) => {
    const next = [...selectedOptions];
    next[stepIndex] = opt;
    setSelectedOptions(next.slice(0, stepIndex + 1));

    if (stepIndex < questions.length - 1) {
      setStepIndex(stepIndex + 1);
    } else {
      setIsFinished(true);
    }
    panelRef.current?.focus({ preventScroll: true });
  };

  const handleBack = () => {
    if (isFinished) {
      setIsFinished(false);
      setStepIndex(Math.max(0, questions.length - 1));
      return;
    }
    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
    }
  };

  const handleRestart = () => {
    setSelectedOptions([]);
    setIsFinished(false);
    setStepIndex(0);
    panelRef.current?.focus({ preventScroll: true });
  };

  const progressRatio = isFinished
    ? 100
    : questions.length > 0
      ? Math.round(((stepIndex + 1) / questions.length) * 100)
      : 100;

  if (questions.length === 0 || perfumes.length === 0) {
    return (
      <div className="rounded-2xl border border-line/70 bg-bg-tint p-8 text-center">
        <p className="text-sm text-muted">
          Kuis aroma sedang disiapkan. Anda dapat melihat seluruh koleksi langsung di halaman koleksi.
        </p>
      </div>
    );
  }

  return (
    <div className="grid overflow-hidden rounded-2xl border border-line/70 lg:grid-cols-[5fr_7fr]">
      {/* Left Side Editorial Photography (follows active question or winner bottle on finish) */}
      <div
        className="relative aspect-[4/3] min-h-0 bg-surface lg:aspect-auto lg:min-h-[440px] lg:h-full overflow-hidden"
        aria-hidden="true"
      >
        {questions.map((q, idx) => {
          const isActive = !isFinished && idx === stepIndex;
          return (
            <div
              key={q.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-luxe ${
                isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <img
                src={resolvePublicImageUrl(q.image)}
                alt={q.alt || q.title}
                className="h-full w-full object-cover"
                loading={idx === 0 ? 'eager' : 'lazy'}
              />
            </div>
          );
        })}

        {winnerMatch && (
          <div
            className={`absolute inset-0 transition-opacity duration-700 ease-luxe ${
              isFinished ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <img
              src={resolvePublicImageUrl(winnerMatch.perfume.bottle)}
              alt={winnerMatch.perfume.bottleAlt}
              className="h-full w-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Right Side Interactive Quiz / Result Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className="bg-bg-tint p-6 md:p-10 lg:p-[clamp(2rem,4vw,4rem)] flex flex-col justify-between outline-none"
      >
        <div>
          {/* Top Progress & Controls */}
          <div className="space-y-3 border-b border-line pb-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[0.65rem] font-medium uppercase tracking-[0.14em] text-muted tabular-nums">
                {isFinished
                  ? 'Rekomendasi Untuk Anda'
                  : `Pertanyaan ${stepIndex + 1} dari ${questions.length}`}
              </p>

              <div className="flex items-center gap-4 text-[0.65rem] font-medium uppercase tracking-[0.12em]">
                {(stepIndex > 0 || isFinished) && (
                  <button
                    type="button"
                    onClick={handleBack}
                    className="text-muted transition-colors hover:text-ink cursor-pointer"
                  >
                    Kembali
                  </button>
                )}
                {(stepIndex > 0 || isFinished) && (
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="text-muted transition-colors hover:text-ink cursor-pointer"
                  >
                    Ulangi
                  </button>
                )}
              </div>
            </div>

            {/* Slim hairline progress indicator */}
            <div className="h-[2px] w-full bg-line/60 overflow-hidden rounded-full">
              <div
                className="h-full bg-accent transition-all duration-500 ease-luxe"
                style={{ width: `${progressRatio}%` }}
              />
            </div>
          </div>

          {/* Active Question View */}
          {!isFinished && activeQuestion && (
            <div className="mt-8">
              <h2 className="max-w-[16ch] pb-1 font-display text-[clamp(2rem,3.6vw,3.3rem)] font-light leading-[1.04] tracking-[-0.02em] text-ink">
                {activeQuestion.title}
              </h2>

              <div className="mt-7 grid border-b border-line">
                {activeQuestion.options.map((opt) => {
                  const wasPicked = selectedOptions[stepIndex]?.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectOption(opt)}
                      className="group flex items-center justify-between gap-6 border-t border-line py-5 text-left transition-colors duration-300 ease-luxe hover:text-accent cursor-pointer"
                    >
                      <span className="min-w-0">
                        <span
                          className={`block font-display text-[1.45rem] font-light leading-[1.2] tracking-[-0.015em] ${
                            wasPicked ? 'text-accent' : ''
                          }`}
                        >
                          {opt.label}
                        </span>
                        {opt.hint && (
                          <span className="mt-1 block text-[0.84rem] leading-snug text-muted">
                            {opt.hint}
                          </span>
                        )}
                      </span>

                      <span
                        className="shrink-0 text-[0.95rem] text-muted transition-all duration-300 ease-luxe group-hover:translate-x-1 group-hover:text-accent"
                        aria-hidden="true"
                      >
                        &rarr;
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Result View */}
          {isFinished && winnerMatch && (
            <div className="mt-7 space-y-6">
              <article className="space-y-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full border border-accent/40 bg-accent/15 px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-accent tabular-nums">
                    {winnerMatch.matchPercent}% Cocok
                  </span>
                  <span className="text-[0.65rem] font-medium uppercase tracking-[0.13em] text-muted">
                    {winnerMatch.perfume.edition} &middot; {winnerMatch.perfume.family}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-[clamp(2.2rem,3.8vw,3.4rem)] font-light leading-[0.98] tracking-[-0.02em] text-ink">
                    {winnerMatch.perfume.name}
                  </h2>
                  {winnerMatch.perfume.tagline && (
                    <p className="mt-2 font-display text-[1.15rem] font-light italic leading-snug text-ink/90">
                      {winnerMatch.perfume.tagline}
                    </p>
                  )}
                </div>

                {winnerMatch.perfume.description && (
                  <p className="max-w-[46ch] text-[0.9rem] leading-[1.7] text-muted">
                    {winnerMatch.perfume.description}
                  </p>
                )}

                {winnerMatch.matchedReasons.length > 0 && (
                  <div className="rounded-xl border border-line/70 bg-bg/60 p-3.5">
                    <span className="text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-muted block mb-1">
                      Alasan Rekomendasi
                    </span>
                    <p className="text-xs leading-relaxed text-ink">
                      Selaras dengan preferensi Anda: {winnerMatch.matchedReasons.join(' · ')}.
                    </p>
                  </div>
                )}

                {(winnerMatch.perfume.notes?.top?.length > 0 ||
                  winnerMatch.perfume.notes?.heart?.length > 0 ||
                  winnerMatch.perfume.notes?.base?.length > 0) && (
                  <p className="text-[0.7rem] uppercase leading-[1.7] tracking-[0.06em] text-muted">
                    {[
                      ...(winnerMatch.perfume.notes.top || []),
                      ...(winnerMatch.perfume.notes.heart || []),
                      ...(winnerMatch.perfume.notes.base || []),
                    ].join(' / ')}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <AddToCartButton
                    product={{
                      id: winnerMatch.perfume.id,
                      slug: winnerMatch.perfume.slug,
                      name: winnerMatch.perfume.name,
                      edition: winnerMatch.perfume.edition,
                      volume: winnerMatch.perfume.volume,
                      price: winnerMatch.perfume.price,
                      bottleImage: winnerMatch.perfume.bottle,
                      isAvailable: winnerMatch.perfume.isAvailable,
                    }}
                    openDrawerAfterAdd
                  />

                  <a
                    href={`/collection/${winnerMatch.perfume.slug}/`}
                    className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-bg transition-colors duration-300 hover:bg-accent"
                  >
                    <span>Lihat Parfum</span>
                    <span aria-hidden="true">&rarr;</span>
                  </a>

                  <span className="text-sm font-medium text-ink tabular-nums">
                    {priceLabel(winnerMatch.perfume.price)}
                  </span>

                  {!winnerMatch.perfume.isAvailable && (
                    <span className="rounded-full border border-line px-3 py-1 text-[0.6rem] uppercase tracking-[0.1em] text-muted">
                      Stok Habis
                    </span>
                  )}
                </div>
              </article>

              {/* Optional Runner-up Recommendation */}
              {runnerUpMatch && (
                <div className="border-t border-line/70 pt-5">
                  <span className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-muted block mb-3">
                    Alternatif Terdekat ({runnerUpMatch.matchPercent}% Cocok)
                  </span>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-line/70 bg-bg/50 p-3.5">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={resolvePublicImageUrl(runnerUpMatch.perfume.bottle)}
                        alt={runnerUpMatch.perfume.bottleAlt}
                        className="h-14 w-12 rounded-t-[24px] rounded-b-lg object-cover border border-line/60 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[0.58rem] uppercase tracking-[0.12em] text-muted">
                          {runnerUpMatch.perfume.family}
                        </p>
                        <a
                          href={`/collection/${runnerUpMatch.perfume.slug}/`}
                          className="font-display text-lg font-light text-ink hover:text-accent transition-colors block truncate"
                        >
                          {runnerUpMatch.perfume.name}
                        </a>
                        <span className="text-xs text-muted tabular-nums">
                          {priceLabel(runnerUpMatch.perfume.price)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <AddToCartButton
                        product={{
                          id: runnerUpMatch.perfume.id,
                          slug: runnerUpMatch.perfume.slug,
                          name: runnerUpMatch.perfume.name,
                          edition: runnerUpMatch.perfume.edition,
                          volume: runnerUpMatch.perfume.volume,
                          price: runnerUpMatch.perfume.price,
                          bottleImage: runnerUpMatch.perfume.bottle,
                          isAvailable: runnerUpMatch.perfume.isAvailable,
                        }}
                        openDrawerAfterAdd
                      />
                      <a
                        href={`/collection/${runnerUpMatch.perfume.slug}/`}
                        className="rounded-full border border-line px-3.5 py-2 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-ink hover:border-ink transition-colors"
                      >
                        Detail
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <p className="border-t border-line pt-4 text-[0.8rem] leading-relaxed text-muted">
                Ingin membandingkan langsung semua varian? Kunjungi{' '}
                <a className="underline underline-offset-4 transition-colors hover:text-ink" href="/collection/">
                  halaman koleksi
                </a>
                .
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
