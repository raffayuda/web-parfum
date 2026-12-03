export interface ScentQuizOption {
  id: string;
  label: string;
  hint: string;
  scores: Record<string, number>;
}

export interface ScentQuizQuestion {
  id: string;
  title: string;
  image: string;
  alt: string;
  options: ScentQuizOption[];
}

export interface ScentFinderConfig {
  enabled: boolean;
  showRunnerUp: boolean;
  questions: ScentQuizQuestion[];
}

export interface ScentPerfumeSummary {
  id?: string;
  slug: string;
  edition: string;
  name: string;
  family: string;
  tagline: string;
  description: string;
  price: number;
  volume: string;
  isAvailable: boolean;
  bottle: string;
  bottleAlt: string;
  notes: {
    top: string[];
    heart: string[];
    base: string[];
  };
}

export interface ScentMatchItem {
  perfume: ScentPerfumeSummary;
  score: number;
  matchPercent: number;
  matchedReasons: string[];
}

export const DEFAULT_SCENT_FINDER_QUESTIONS: ScentQuizQuestion[] = [
  {
    id: 'q1',
    title: 'Suasana apa yang Anda cari?',
    image: '/images/products/trio-editorial.webp',
    alt: 'Koleksi tiga box OMOO Eau de Parfum 30 ml',
    options: [
      {
        id: 'q1-opt1',
        label: 'Hangat dan memeluk',
        hint: 'Seperti cahaya senja keemasan di gurun atau kain beludru.',
        scores: { 'golden-de-brume': 3, rare: 2, 'youth-lumina': 1 },
      },
      {
        id: 'q1-opt2',
        label: 'Segar, hijau, dan tenang',
        hint: 'Seperti pagi tenang dengan secangkir teh hijau hangat.',
        scores: { emerald: 3, 'youth-lumina': 1, 'golden-de-brume': 1 },
      },
      {
        id: 'q1-opt3',
        label: 'Cerah, ekspresif, dan berani',
        hint: 'Bunga berkilau atau citrus berpadu madu yang memikat.',
        scores: { rare: 3, 'youth-lumina': 2, 'golden-de-brume': 1 },
      },
    ],
  },
  {
    id: 'q2',
    title: 'Material apa yang paling Anda sukai?',
    image: '/images/products/emerald-lifestyle.webp',
    alt: 'OMOO Emerald 30 ml bersama teh hijau hangat',
    options: [
      {
        id: 'q2-opt1',
        label: 'Teh hijau dan embun pagi',
        hint: 'Green tea, bergamot, white cedar.',
        scores: { emerald: 3, 'youth-lumina': 1 },
      },
      {
        id: 'q2-opt2',
        label: 'Amber emas dan kayu cendana',
        hint: 'Saffron, golden amber, sandalwood.',
        scores: { 'golden-de-brume': 3, rare: 2 },
      },
      {
        id: 'q2-opt3',
        label: 'Jeruk pahit dan madu liar',
        hint: 'Bitter orange, neroli, smoked oud.',
        scores: { rare: 3, 'golden-de-brume': 1, emerald: 1 },
      },
      {
        id: 'q2-opt4',
        label: 'Kelopak peony dan buah segar',
        hint: 'Pink peony, white peach, soft musk.',
        scores: { 'youth-lumina': 3, emerald: 1 },
      },
    ],
  },
  {
    id: 'q3',
    title: 'Seberapa kuat jejak yang Anda inginkan?',
    image: '/images/products/rare-mood.webp',
    alt: 'OMOO Rare 30 ml bersama jeruk segar dan madu',
    options: [
      {
        id: 'q3-opt1',
        label: 'Dekat dan menenangkan',
        hint: 'Bersih, jernih, cocok untuk aktivitas harian.',
        scores: { emerald: 3, 'youth-lumina': 2, 'golden-de-brume': 1 },
      },
      {
        id: 'q3-opt2',
        label: 'Memikat lembut saat mendekat',
        hint: 'Manis-floral yang berkilau elegan.',
        scores: { 'youth-lumina': 3, 'golden-de-brume': 2, emerald: 1 },
      },
      {
        id: 'q3-opt3',
        label: 'Memenuhi ruangan dan tahan lama',
        hint: 'Jejak yang berani, hangat, dan berkarakter.',
        scores: { rare: 3, 'golden-de-brume': 2, 'youth-lumina': 1 },
      },
    ],
  },
];

export const DEFAULT_SCENT_FINDER_CONFIG: ScentFinderConfig = {
  enabled: true,
  showRunnerUp: true,
  questions: DEFAULT_SCENT_FINDER_QUESTIONS,
};

function sanitizeScores(rawScores: unknown): Record<string, number> {
  if (!rawScores || typeof rawScores !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [slug, val] of Object.entries(rawScores as Record<string, unknown>)) {
    const num = Number(val);
    if (slug && Number.isFinite(num) && num > 0) {
      result[String(slug).trim()] = Math.min(10, Math.max(0, Math.round(num)));
    }
  }
  return result;
}

export function resolveScentFinderConfig(raw?: unknown): ScentFinderConfig {
  const source =
    raw && typeof raw === 'object' && 'scentFinder' in (raw as any)
      ? (raw as any).scentFinder
      : raw;

  if (!source || typeof source !== 'object') {
    return {
      enabled: true,
      showRunnerUp: true,
      questions: DEFAULT_SCENT_FINDER_QUESTIONS.map((q) => ({
        ...q,
        options: q.options.map((o) => ({ ...o, scores: { ...o.scores } })),
      })),
    };
  }

  const rawQuestions = Array.isArray((source as any).questions)
    ? (source as any).questions
    : [];

  const questions: ScentQuizQuestion[] = rawQuestions
    .filter((q: any) => q && typeof q === 'object')
    .map((q: any, qIdx: number) => {
      const rawOptions = Array.isArray(q.options) ? q.options : [];
      const options: ScentQuizOption[] = rawOptions
        .filter((o: any) => o && typeof o === 'object')
        .map((o: any, oIdx: number) => ({
          id: String(o.id || `q${qIdx + 1}-opt${oIdx + 1}`).trim(),
          label: String(o.label || `Pilihan ${oIdx + 1}`).trim(),
          hint: String(o.hint || '').trim(),
          scores: sanitizeScores(o.scores),
        }))
        .filter((o: ScentQuizOption) => o.label.length > 0);

      return {
        id: String(q.id || `q${qIdx + 1}`).trim(),
        title: String(q.title || `Pertanyaan ${qIdx + 1}`).trim(),
        image: String(q.image || '/images/products/trio-editorial.webp').trim(),
        alt: String(q.alt || q.title || 'Ilustrasi pertanyaan aroma OMOO').trim(),
        options,
      };
    })
    .filter((q: ScentQuizQuestion) => q.title.length > 0 && q.options.length > 0);

  return {
    enabled: (source as any).enabled !== false,
    showRunnerUp: (source as any).showRunnerUp !== false,
    questions:
      questions.length > 0
        ? questions
        : DEFAULT_SCENT_FINDER_QUESTIONS.map((q) => ({
            ...q,
            options: q.options.map((o) => ({ ...o, scores: { ...o.scores } })),
          })),
  };
}

export function isScentFinderEnabled(raw?: unknown): boolean {
  return resolveScentFinderConfig(raw).enabled;
}

/**
 * Computes ranked perfume matches from selected quiz options.
 * Uses total weighted score first, then breaks ties by the most recent answers.
 */
export function computeScentMatches(
  selectedOptions: Array<ScentQuizOption | null | undefined>,
  perfumes: ScentPerfumeSummary[]
): ScentMatchItem[] {
  if (!Array.isArray(perfumes) || perfumes.length === 0) return [];

  const totals: Record<string, number> = {};
  const maxPossible: Record<string, number> = {};

  for (const p of perfumes) {
    totals[p.slug] = 0;
    maxPossible[p.slug] = 0;
  }

  selectedOptions.forEach((opt) => {
    if (!opt) return;
    const stepMax = Math.max(0, ...Object.values(opt.scores || {}));
    for (const p of perfumes) {
      const pts = Number(opt.scores?.[p.slug] || 0);
      totals[p.slug] = (totals[p.slug] ?? 0) + pts;
      maxPossible[p.slug] = (maxPossible[p.slug] ?? 0) + Math.max(stepMax, 3);
    }
  });

  const ranked = [...perfumes].sort((a, b) => {
    const scoreDiff = (totals[b.slug] ?? 0) - (totals[a.slug] ?? 0);
    if (scoreDiff !== 0) return scoreDiff;

    for (let i = selectedOptions.length - 1; i >= 0; i -= 1) {
      const opt = selectedOptions[i];
      if (!opt) continue;
      const aStep = Number(opt.scores?.[a.slug] || 0);
      const bStep = Number(opt.scores?.[b.slug] || 0);
      if (bStep !== aStep) return bStep - aStep;
    }

    return a.edition.localeCompare(b.edition);
  });

  const topScore = Math.max(1, totals[ranked[0]?.slug] ?? 1);

  return ranked.map((perfume, idx) => {
    const score = totals[perfume.slug] ?? 0;
    const denominator = Math.max(topScore, maxPossible[perfume.slug] || 1);
    const rawPct = idx === 0
      ? Math.min(99, Math.max(82, Math.round((score / denominator) * 100) + 12))
      : Math.min(95, Math.max(52, Math.round((score / Math.max(1, topScore)) * 90)));

    const matchedReasons = selectedOptions
      .filter((opt): opt is ScentQuizOption => Boolean(opt && (opt.scores?.[perfume.slug] || 0) > 0))
      .sort((a, b) => (b.scores?.[perfume.slug] || 0) - (a.scores?.[perfume.slug] || 0))
      .map((opt) => opt.label);

    return {
      perfume,
      score,
      matchPercent: score > 0 ? rawPct : 50,
      matchedReasons: Array.from(new Set(matchedReasons)),
    };
  });
}
