import { fragrances, priceLabel } from '../data/fragrances';
import { resolvePublicImageUrl } from '../data/images';

export interface HeroCarouselSlide {
  id: string;
  slug: string;
  tabLabel: string;
  typedText: string;
  desktopImage: string;
  mobileImage: string;
  linkUrl: string;
  ctaLabel: string;
}

export interface HeroCarouselConfig {
  autoplayMs: number;
  slides: HeroCarouselSlide[];
}

export const HERO_BACKDROP_PRESETS: Record<string, string> = {
  emerald: '/images/hero/hero-emerald.webp',
  'golden-de-brume': '/images/hero/hero-golden.webp',
  rare: '/images/hero/hero-rare.webp',
  'youth-lumina': '/images/hero/hero-youth.webp',
};

export const DEFAULT_HERO_CAROUSEL_SLIDES: HeroCarouselSlide[] = fragrances.map((f, idx) => ({
  id: `hero-slide-${f.slug || idx + 1}`,
  slug: f.slug,
  tabLabel: f.name,
  typedText: `${f.name} — ${f.tagline}`,
  desktopImage: HERO_BACKDROP_PRESETS[f.slug] || resolvePublicImageUrl(f.macro || f.bottle),
  mobileImage: resolvePublicImageUrl(f.bottle),
  linkUrl: `/collection/${f.slug}/`,
  ctaLabel: `Lihat ${f.name} (${priceLabel(f.price)})`,
}));

export const DEFAULT_HERO_CAROUSEL_CONFIG: HeroCarouselConfig = {
  autoplayMs: 5600,
  slides: DEFAULT_HERO_CAROUSEL_SLIDES,
};

export function buildHeroCarouselDefaultsFromPerfumes(perfumes?: any[] | null): HeroCarouselConfig {
  const source = Array.isArray(perfumes) && perfumes.length > 0 ? perfumes : fragrances;
  return {
    autoplayMs: 5600,
    slides: source.map((p: any, idx: number) => {
      const staticMatch = fragrances.find((f) => f.slug === p.slug);
      const desktopFallback =
        HERO_BACKDROP_PRESETS[p.slug] ||
        resolvePublicImageUrl(p.macroImage || p.macro || staticMatch?.macro || p.bottleImage || p.bottle);
      const mobileFallback = resolvePublicImageUrl(
        p.bottleImage || p.bottle || staticMatch?.bottle || desktopFallback
      );
      const name = String(p.name || staticMatch?.name || `Varian ${idx + 1}`).trim();
      const tagline = String(p.tagline || staticMatch?.tagline || '').trim();
      const price = Number(p.price ?? staticMatch?.price ?? 0);

      return {
        id: `hero-slide-${p.slug || idx + 1}`,
        slug: String(p.slug || `slide-${idx + 1}`),
        tabLabel: name,
        typedText: tagline ? `${name} — ${tagline}` : name,
        desktopImage: desktopFallback,
        mobileImage: mobileFallback,
        linkUrl: p.slug ? `/collection/${p.slug}/` : '/collection/',
        ctaLabel: price > 0 ? `Lihat ${name} (${priceLabel(price)})` : `Lihat ${name}`,
      };
    }),
  };
}

export function resolveHeroCarouselConfig(
  raw?: unknown,
  fallbackPerfumes?: any[] | null
): HeroCarouselConfig {
  const fallbackConfig = buildHeroCarouselDefaultsFromPerfumes(fallbackPerfumes);
  const source =
    raw && typeof raw === 'object' && 'heroCarousel' in (raw as any)
      ? (raw as any).heroCarousel
      : raw;

  if (!source || typeof source !== 'object') {
    return fallbackConfig;
  }

  const rawAutoplay = Number((source as any).autoplayMs);
  const autoplayMs =
    Number.isFinite(rawAutoplay) && rawAutoplay >= 2000 && rawAutoplay <= 20000
      ? Math.round(rawAutoplay)
      : fallbackConfig.autoplayMs;

  const rawSlides = Array.isArray((source as any).slides) ? (source as any).slides : [];
  const slides: HeroCarouselSlide[] = rawSlides
    .filter((s: any) => s && typeof s === 'object')
    .map((s: any, idx: number) => {
      const def = fallbackConfig.slides[idx] || fallbackConfig.slides[0];
      const desktopImg = resolvePublicImageUrl(
        String(s.desktopImage || s.moodImage || def?.desktopImage || '/images/hero/hero-emerald.webp').trim()
      );
      const mobileImg = resolvePublicImageUrl(
        String(s.mobileImage || s.bottleImage || desktopImg).trim()
      );
      const tabLabel = String(s.tabLabel || s.name || def?.tabLabel || `Slide ${idx + 1}`).trim();
      const typedText = String(s.typedText || s.tagline || def?.typedText || tabLabel).trim();

      return {
        id: String(s.id || `hero-slide-${idx + 1}`).trim(),
        slug: String(s.slug || `slide-${idx + 1}`).trim(),
        tabLabel,
        typedText,
        desktopImage: desktopImg,
        mobileImage: mobileImg,
        linkUrl: String(s.linkUrl || def?.linkUrl || '/collection/').trim(),
        ctaLabel: String(s.ctaLabel || def?.ctaLabel || `Lihat ${tabLabel}`).trim(),
      };
    })
    .filter((s: HeroCarouselSlide) => s.tabLabel.length > 0 && s.typedText.length > 0);

  return {
    autoplayMs,
    slides: slides.length > 0 ? slides : fallbackConfig.slides,
  };
}
