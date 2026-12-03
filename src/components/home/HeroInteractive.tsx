import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { resolvePublicImageUrl } from '../../data/images';

export interface HeroPerfumeOption {
  slug: string;
  edition: string;
  name: string;
  family: string;
  tagline: string;
  moodImage: string;
  bottleImage: string;
  priceLabel: string;
  notesPreview?: string;
}

interface HeroInteractiveProps {
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  secondaryText: string;
  secondaryLink: string;
  showSecondaryCta?: boolean;
  heroBackdropUrl?: string;
  perfumes: HeroPerfumeOption[];
}

const DEFAULT_HERO_BACKDROP = '/images/hero/hero-emerald.webp';

const POETIC_PHRASES = [
  'yang menyatu tenang dengan kulit Anda.',
  'diracik batch kecil di studio Jakarta.',
  'meninggalkan jejak aroma yang jujur.',
  'empat karakter 30 ml untuk setiap momen.',
];

export const HeroInteractive: React.FC<HeroInteractiveProps> = ({
  title,
  subtitle,
  ctaText,
  ctaLink,
  secondaryText,
  secondaryLink,
  showSecondaryCta = true,
  heroBackdropUrl,
  perfumes,
}) => {
  const safePerfumes = useMemo(() => (perfumes || []).slice(0, 4), [perfumes]);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [isAutoCycling, setIsAutoCycling] = useState<boolean>(true);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  const selectedPerfume = safePerfumes[activeSlideIndex] || null;

  const currentTargetText = useMemo(() => {
    if (selectedPerfume) {
      return `${selectedPerfume.name} — ${selectedPerfume.tagline}`;
    }
    return POETIC_PHRASES[0];
  }, [selectedPerfume]);

  const [typedText, setTypedText] = useState<string>(currentTargetText);
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncEdit = () => {
      setIsEditMode(localStorage.getItem('omoo_visual_edit_mode') === 'true');
    };
    syncEdit();
    setPrefersReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    window.addEventListener('omoo:toggle-edit-mode', syncEdit);
    window.addEventListener('storage', syncEdit);
    return () => {
      window.removeEventListener('omoo:toggle-edit-mode', syncEdit);
      window.removeEventListener('storage', syncEdit);
    };
  }, []);

  useEffect(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    if (isEditMode || prefersReducedMotion) {
      setTypedText(currentTargetText);
      setIsTyping(false);
      return;
    }

    setIsTyping(true);
    let charIndex = 0;
    setTypedText('');

    const typeNext = () => {
      charIndex += 1;
      setTypedText(currentTargetText.slice(0, charIndex));
      if (charIndex < currentTargetText.length) {
        const ch = currentTargetText.charAt(charIndex);
        const speed = ch === ' ' ? 20 : ch === ',' || ch === '.' ? 85 : 28;
        typingTimerRef.current = setTimeout(typeNext, speed);
      } else {
        setIsTyping(false);
      }
    };

    typingTimerRef.current = setTimeout(typeNext, 120);

    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, [currentTargetText, isEditMode, prefersReducedMotion]);

  useEffect(() => {
    if (!isAutoCycling || isEditMode || prefersReducedMotion || safePerfumes.length <= 1) return;

    const timer = setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % safePerfumes.length);
    }, 5600);

    return () => clearInterval(timer);
  }, [isAutoCycling, isEditMode, prefersReducedMotion, safePerfumes.length]);

  return (
    <section
      className="relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden bg-bg pt-24 pb-8 sm:pt-28 sm:pb-12"
      data-section-template="HERO_EDITORIAL"
      data-section-name="Hero Editorial"
    >
      {/* Full-Bleed High-Resolution 16:9 Photographic Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" data-editable-img="hero-bottle">
        {safePerfumes.length > 0 ? (
          safePerfumes.map((perfume, idx) => (
            <img
              key={perfume.slug}
              src={resolvePublicImageUrl(perfume.moodImage)}
              alt={`${perfume.name} — OMOO Eau de Parfum 30 ml`}
              loading="eager"
              className={`absolute inset-0 h-full w-full object-cover object-right md:object-center transition-opacity duration-1000 ease-out animate-omoo-kenburns dark:brightness-[0.82] dark:contrast-[1.06] ${
                activeSlideIndex === idx ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))
        ) : (
          <img
            src={resolvePublicImageUrl(heroBackdropUrl || DEFAULT_HERO_BACKDROP)}
            alt="Koleksi OMOO Eau de Parfum 30 ml"
            className="absolute inset-0 h-full w-full object-cover object-center animate-omoo-kenburns dark:brightness-[0.82]"
          />
        )}

        {/* Theme-Adaptive Atmospheric Scrims (Light ivory fade in Light Mode, Deep obsidian fade in Dark Mode) */}
        <div className="hero-scrim-x absolute inset-0" />
        <div className="hero-scrim-y absolute inset-0" />
      </div>

      {/* Main Centered Editorial Content Stage */}
      <div className="relative z-10 mx-auto my-auto w-full max-w-page px-gutter py-6">
        <div className="max-w-[44rem] space-y-6">
          <h1 className="font-display text-[clamp(3rem,6.6vw,6.2rem)] font-light leading-[1.0] tracking-[-0.024em] text-ink text-balance">
            <span data-editable-id="hero-title" className="block">
              {title}
            </span>
            <span
              aria-live="polite"
              className="mt-2 block min-h-[1.35em] pb-1 font-display text-[clamp(1.75rem,3.6vw,3.35rem)] italic leading-[1.12] text-accent"
            >
              {typedText}
              {!isEditMode && !prefersReducedMotion && (
                <span
                  aria-hidden="true"
                  className={`ml-0.5 inline-block h-[0.86em] w-[2px] translate-y-[0.08em] bg-accent ${
                    isTyping ? 'opacity-100' : 'animate-omoo-caret'
                  }`}
                />
              )}
            </span>
          </h1>

          <p
            data-editable-id="hero-subtitle"
            className="max-w-[42ch] text-[clamp(0.95rem,1.2vw,1.08rem)] leading-[1.7] text-ink/80"
          >
            {subtitle}
          </p>

          {/* Clean Dual Pill CTAs (zero decorative AI icons) */}
          <div className="flex flex-col items-start gap-3.5 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
            <a
              href={ctaLink}
              className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-ink bg-ink px-7 py-3.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-bg shadow-[0_14px_30px_-14px_color-mix(in_srgb,var(--color-ink)_45%,transparent)] transition-all duration-300 ease-luxe hover:border-accent hover:bg-accent active:scale-[0.98] whitespace-nowrap"
            >
              <span data-editable-id="hero-cta">{ctaText}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </a>

            {showSecondaryCta && secondaryText && (
              <a
                href={secondaryLink}
                className="group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-ink/25 bg-bg/65 px-7 py-3.5 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-ink backdrop-blur-md transition-all duration-300 ease-luxe hover:border-ink hover:bg-bg active:scale-[0.98] whitespace-nowrap"
              >
                <span data-editable-id="hero-secondary">{secondaryText}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Subtle Edge-Aligned Editorial Scent Selector (Does not cover bottles) */}
      {safePerfumes.length > 0 && (
        <div className="relative z-10 mx-auto w-full max-w-page px-gutter pt-4">
          <div className="flex flex-col gap-3 border-t border-line/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <nav aria-label="Sorotan varian hero" className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {safePerfumes.map((p, idx) => {
                const isActive = activeSlideIndex === idx;
                return (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => {
                      setIsAutoCycling(false);
                      setActiveSlideIndex(idx);
                    }}
                    className={`group inline-flex items-baseline gap-2 pb-1 text-left border-b transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'border-accent text-ink'
                        : 'border-transparent text-muted hover:text-ink'
                    }`}
                  >
                    <span className={`font-mono text-[0.6rem] tabular-nums ${isActive ? 'text-accent font-semibold' : 'text-muted'}`}>
                      0{idx + 1}
                    </span>
                    <span className={`font-display text-base sm:text-lg ${isActive ? 'italic text-ink' : 'text-ink/75 group-hover:text-ink'}`}>
                      {p.name}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-4 text-[0.62rem] uppercase tracking-[0.14em] text-muted">
              {selectedPerfume && (
                <a
                  href={`/collection/${selectedPerfume.slug}/`}
                  className="font-medium text-ink hover:text-accent transition-colors underline underline-offset-4"
                >
                  Lihat {selectedPerfume.name} ({selectedPerfume.priceLabel})
                </a>
              )}
              <button
                type="button"
                onClick={() => setIsAutoCycling((prev) => !prev)}
                className="text-muted hover:text-ink transition-colors cursor-pointer"
              >
                {isAutoCycling ? 'Jeda' : 'Putar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
