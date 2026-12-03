import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  Image as ImageIcon,
  Play,
  Plus,
  Power,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  computeScentMatches,
  DEFAULT_SCENT_FINDER_CONFIG,
  resolveScentFinderConfig,
  type ScentFinderConfig,
  type ScentPerfumeSummary,
  type ScentQuizOption,
  type ScentQuizQuestion,
} from '../../lib/scentFinder';
import { fragrances } from '../../data/fragrances';
import { resolvePublicImageUrl } from '../../data/images';
import { Button } from '../../components/ui/react/Button';
import { Input } from '../../components/ui/react/Input';
import { Modal } from '../../components/ui/react/Modal';

const SCORE_LEVELS = [
  { value: 0, label: '— (0)' },
  { value: 1, label: '+1' },
  { value: 2, label: '+2' },
  { value: 3, label: '+3 Utama' },
] as const;

const PRESET_IMAGES = [
  { label: 'Trio Editorial', url: '/images/products/trio-editorial.webp' },
  { label: 'Trio Flatlay', url: '/images/products/trio-flatlay.webp' },
  { label: 'Emerald Lifestyle', url: '/images/products/emerald-lifestyle.webp' },
  { label: 'Rare Mood', url: '/images/products/rare-mood.webp' },
  { label: 'Golden de Brume', url: '/images/products/golden-de-brume-mood.webp' },
  { label: 'Youth & Lumina', url: '/images/products/youth-lumina-mood.webp' },
];

export const ScentFinderTab: React.FC = () => {
  const queryClient = useQueryClient();
  const [config, setConfig] = useState<ScentFinderConfig>(DEFAULT_SCENT_FINDER_CONFIG);
  const [expandedQuestionId, setExpandedQuestionId] = useState<string>('q1');
  const [uploadingQuestionId, setUploadingQuestionId] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewStep, setPreviewStep] = useState(0);
  const [previewSelections, setPreviewSelections] = useState<Array<ScentQuizOption | null>>([]);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const { data: settingsData, isLoading: isLoadingSettings } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const res = await api.getSettings();
      return res?.data || {};
    },
  });

  const { data: perfumesRaw } = useQuery({
    queryKey: ['admin-scent-finder-perfumes'],
    queryFn: async () => {
      const res = await api.getPerfumes();
      return res?.data || [];
    },
  });

  const catalogPerfumes: ScentPerfumeSummary[] = useMemo(() => {
    const source = Array.isArray(perfumesRaw) && perfumesRaw.length > 0 ? perfumesRaw : fragrances;
    return source.map((item: any) => {
      const fallback = fragrances.find((f) => f.slug === item.slug);
      return {
        id: item.id,
        slug: item.slug,
        edition: item.edition || '',
        name: item.name,
        family: item.family || '',
        tagline: item.tagline || '',
        description: item.description || '',
        price: Number(item.price) || 0,
        volume: item.volume || '30 ml',
        isAvailable: item.isAvailable !== false,
        bottle: resolvePublicImageUrl(item.bottleImage || item.bottle || fallback?.bottle),
        bottleAlt: item.bottleAlt || `${item.name} Bottle`,
        notes: (item.notes as any) || fallback?.notes || { top: [], heart: [], base: [] },
      };
    });
  }, [perfumesRaw]);

  useEffect(() => {
    if (settingsData) {
      const resolved = resolveScentFinderConfig(settingsData);
      setConfig(resolved);
      if (resolved.questions[0]?.id) {
        setExpandedQuestionId((prev) =>
          resolved.questions.some((q) => q.id === prev) ? prev : resolved.questions[0].id
        );
      }
    }
  }, [settingsData]);

  const saveMutation = useMutation({
    mutationFn: async (nextConfig: ScentFinderConfig) => {
      return api.updateSettings({ scentFinder: nextConfig });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      toast.success(res?.message || 'Konfigurasi Kuis Aroma berhasil disimpan.');
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Gagal menyimpan konfigurasi Kuis Aroma.');
    },
  });

  const handleToggleEnabled = () => {
    const nextEnabled = !config.enabled;
    const nextConfig: ScentFinderConfig = { ...config, enabled: nextEnabled };
    setConfig(nextConfig);
    saveMutation.mutate(nextConfig, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
        toast.success(
          nextEnabled
            ? 'Halaman & fitur Find Your Scent kini AKTIF di website.'
            : 'Halaman & tautan Find Your Scent kini DINONAKTIFKAN di website.'
        );
      },
    });
  };

  const updateQuestion = (qIndex: number, updater: (q: ScentQuizQuestion) => ScentQuizQuestion) => {
    setConfig((prev) => ({
      ...prev,
      questions: prev.questions.map((q, idx) => (idx === qIndex ? updater(q) : q)),
    }));
  };

  const addQuestion = () => {
    const newId = `q-${Date.now()}`;
    const defaultSlug = catalogPerfumes[0]?.slug || 'emerald';
    const newQuestion: ScentQuizQuestion = {
      id: newId,
      title: 'Pertanyaan baru seputar aroma',
      image: '/images/products/trio-editorial.webp',
      alt: 'Ilustrasi pertanyaan aroma OMOO',
      options: [
        {
          id: `${newId}-opt1`,
          label: 'Pilihan jawaban pertama',
          hint: 'Deskripsi singkat karakter atau situasi yang cocok.',
          scores: { [defaultSlug]: 3 },
        },
        {
          id: `${newId}-opt2`,
          label: 'Pilihan jawaban kedua',
          hint: 'Deskripsi singkat pilihan alternatif.',
          scores: catalogPerfumes[1]?.slug ? { [catalogPerfumes[1].slug]: 3 } : {},
        },
      ],
    };

    setConfig((prev) => ({
      ...prev,
      questions: [...prev.questions, newQuestion],
    }));
    setExpandedQuestionId(newId);
    toast.success('Pertanyaan baru ditambahkan. Jangan lupa klik Simpan Perubahan.');
  };

  const removeQuestion = (qIndex: number) => {
    if (config.questions.length <= 1) {
      toast.error('Kuis minimal harus memiliki 1 pertanyaan.');
      return;
    }
    const target = config.questions[qIndex];
    const nextQuestions = config.questions.filter((_, idx) => idx !== qIndex);
    setConfig((prev) => ({ ...prev, questions: nextQuestions }));
    if (expandedQuestionId === target.id && nextQuestions[0]) {
      setExpandedQuestionId(nextQuestions[0].id);
    }
  };

  const moveQuestion = (qIndex: number, dir: -1 | 1) => {
    const targetIdx = qIndex + dir;
    if (targetIdx < 0 || targetIdx >= config.questions.length) return;
    setConfig((prev) => {
      const next = [...prev.questions];
      [next[qIndex], next[targetIdx]] = [next[targetIdx], next[qIndex]];
      return { ...prev, questions: next };
    });
  };

  const addOption = (qIndex: number) => {
    updateQuestion(qIndex, (q) => ({
      ...q,
      options: [
        ...q.options,
        {
          id: `${q.id}-opt-${Date.now()}`,
          label: 'Opsi jawaban baru',
          hint: 'Catatan singkat untuk membantu pembeli memilih.',
          scores: {},
        },
      ],
    }));
  };

  const removeOption = (qIndex: number, oIndex: number) => {
    const q = config.questions[qIndex];
    if (q.options.length <= 2) {
      toast.error('Setiap pertanyaan minimal memiliki 2 opsi jawaban.');
      return;
    }
    updateQuestion(qIndex, (curr) => ({
      ...curr,
      options: curr.options.filter((_, idx) => idx !== oIndex),
    }));
  };

  const moveOption = (qIndex: number, oIndex: number, dir: -1 | 1) => {
    updateQuestion(qIndex, (q) => {
      const targetIdx = oIndex + dir;
      if (targetIdx < 0 || targetIdx >= q.options.length) return q;
      const next = [...q.options];
      [next[oIndex], next[targetIdx]] = [next[targetIdx], next[oIndex]];
      return { ...q, options: next };
    });
  };

  const setOptionScore = (qIndex: number, oIndex: number, slug: string, value: number) => {
    updateQuestion(qIndex, (q) => ({
      ...q,
      options: q.options.map((opt, idx) => {
        if (idx !== oIndex) return opt;
        const nextScores = { ...opt.scores };
        if (value <= 0) {
          delete nextScores[slug];
        } else {
          nextScores[slug] = value;
        }
        return { ...opt, scores: nextScores };
      }),
    }));
  };

  const handleImageUpload = async (qIndex: number, questionId: string, file?: File | null) => {
    if (!file) return;
    setUploadingQuestionId(questionId);
    try {
      const res = await api.uploadFile(file, 'gallery');
      if (!res?.success || !res.url) {
        throw new Error(res?.message || 'Upload foto gagal');
      }
      updateQuestion(qIndex, (q) => ({ ...q, image: res.url }));
      toast.success('Foto pertanyaan berhasil diunggah.');
    } catch (err: any) {
      toast.error(err?.message || 'Gagal mengunggah foto.');
    } finally {
      setUploadingQuestionId(null);
    }
  };

  const handleResetDefault = () => {
    const resetCopy = resolveScentFinderConfig(DEFAULT_SCENT_FINDER_CONFIG);
    setConfig(resetCopy);
    setExpandedQuestionId(resetCopy.questions[0]?.id || 'q1');
    toast.info('Draft dikembalikan ke 3 pertanyaan bawaan. Klik Simpan Perubahan untuk menerapkan.');
  };

  const handleSave = () => {
    const invalidQ = config.questions.find(
      (q) => !q.title.trim() || q.options.length < 2 || q.options.some((o) => !o.label.trim())
    );
    if (invalidQ) {
      toast.error('Pastikan setiap pertanyaan dan opsi jawaban sudah terisi label yang jelas.');
      return;
    }
    saveMutation.mutate(config);
  };

  const openSimulation = () => {
    setPreviewStep(0);
    setPreviewSelections([]);
    setIsPreviewOpen(true);
  };

  const previewResults = useMemo(() => {
    if (previewSelections.length < config.questions.length) return [];
    return computeScentMatches(previewSelections, catalogPerfumes);
  }, [previewSelections, config.questions.length, catalogPerfumes]);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header & Main Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-line pb-6">
        <div>
          <span className="text-[0.65rem] uppercase tracking-[0.14em] text-accent font-semibold block mb-1">
            Interactive Scent Quiz CMS
          </span>
          <h2 className="font-display text-3xl font-light text-ink flex items-center gap-2.5">
            <Compass className="w-7 h-7 text-accent shrink-0" />
            <span>Kelola Kuis Aroma (Find Your Scent)</span>
          </h2>
          <p className="text-xs text-muted mt-1 max-w-2xl">
            Atur jumlah pertanyaan, urutan langkah, foto pendamping, opsi jawaban, dan bobot kecocokan ke seluruh{' '}
            <strong className="text-ink font-semibold">{catalogPerfumes.length} parfum</strong> dari Katalog Database.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={openSimulation}>
            <Play className="w-3.5 h-3.5 mr-1.5" />
            Tes Simulasi
          </Button>
          <a
            href="/find"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-line bg-surface/30 hover:border-ink text-ink text-[0.7rem] uppercase tracking-[0.1em] font-semibold transition-colors"
          >
            <span>Lihat /find</span>
            <ExternalLink className="w-3.5 h-3.5 text-muted" />
          </a>
          <Button variant="ghost" size="sm" onClick={handleResetDefault}>
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset Default
          </Button>
          <Button variant="primary" size="sm" isLoading={saveMutation.isPending} onClick={handleSave}>
            <Save className="w-3.5 h-3.5 mr-1.5" />
            Simpan Perubahan
          </Button>
        </div>
      </div>

      {/* Status Toggle Banner (Enable / Disable Find Your Scent across Site) */}
      <div
        className={`border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          config.enabled
            ? 'border-emerald-600/35 bg-emerald-500/5'
            : 'border-amber-500/40 bg-amber-500/10'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
              config.enabled
                ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-600'
                : 'border-amber-600/40 bg-amber-500/10 text-amber-600'
            }`}
          >
            <Power className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                Status Fitur Find Your Scent
              </span>
              <span
                className={`px-2 py-0.5 text-[0.58rem] font-bold uppercase tracking-wider rounded-full ${
                  config.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-600 text-white'
                }`}
              >
                {config.enabled ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              {config.enabled
                ? 'Halaman /find, bagian Kuis di Beranda, dan tombol Find Your Scent di Hero/Footer sedang tampil untuk pengunjung.'
                : 'Saat dimatikan, seluruh tautan Find Your Scent disembunyikan dari Hero, Beranda, Koleksi, Footer, dan Sitemap, serta halaman /find ditutup sementara.'}
            </p>
          </div>
        </div>

        <Button
          variant={config.enabled ? 'secondary' : 'primary'}
          size="sm"
          isLoading={saveMutation.isPending}
          onClick={handleToggleEnabled}
          className="shrink-0"
        >
          <Power className="w-3.5 h-3.5 mr-1.5" />
          {config.enabled ? 'Matikan Fitur' : 'Aktifkan Fitur'}
        </Button>
      </div>

      {/* Info & Result Behavior Settings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="border border-line bg-surface/20 p-4 flex items-center justify-between">
          <div>
            <span className="text-[0.62rem] uppercase tracking-[0.12em] text-muted block">Total Pertanyaan</span>
            <p className="font-display text-2xl font-light text-ink mt-0.5">
              {config.questions.length} Langkah
            </p>
          </div>
          <Sparkles className="w-5 h-5 text-accent" />
        </div>

        <div className="border border-line bg-surface/20 p-4 flex items-center justify-between">
          <div>
            <span className="text-[0.62rem] uppercase tracking-[0.12em] text-muted block">Parfum Terhubung</span>
            <p className="font-display text-2xl font-light text-ink mt-0.5">
              {catalogPerfumes.length} Varian Katalog
            </p>
          </div>
          <Compass className="w-5 h-5 text-accent" />
        </div>

        <label className="border border-line bg-surface/20 p-4 flex items-center justify-between gap-4 cursor-pointer hover:border-ink/40 transition-colors">
          <div>
            <span className="text-[0.65rem] uppercase tracking-[0.1em] font-semibold text-ink block">
              Tampilkan Alternatif (#2)
            </span>
            <span className="text-[0.7rem] text-muted block mt-0.5">
              Sertakan 1 rekomendasi terdekat selain hasil utama.
            </span>
          </div>
          <input
            type="checkbox"
            checked={config.showRunnerUp}
            onChange={(e) => setConfig((prev) => ({ ...prev, showRunnerUp: e.target.checked }))}
            className="w-4 h-4 accent-[var(--color-accent)] cursor-pointer shrink-0"
          />
        </label>
      </div>

      {isLoadingSettings ? (
        <div className="py-16 text-center text-xs uppercase tracking-[0.12em] text-muted animate-pulse">
          Memuat konfigurasi kuis...
        </div>
      ) : (
        <div className="space-y-4">
          {config.questions.map((question, qIdx) => {
            const isExpanded = expandedQuestionId === question.id;
            const isUploading = uploadingQuestionId === question.id;

            return (
              <div key={question.id} className="border border-line bg-surface/15 overflow-hidden">
                {/* Accordion Header */}
                <div className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface/30 border-b border-line/60">
                  <button
                    type="button"
                    onClick={() => setExpandedQuestionId(isExpanded ? '' : question.id)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span className="w-8 h-8 border border-line bg-bg flex items-center justify-center font-display text-sm font-medium text-accent shrink-0">
                      {qIdx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="text-[0.6rem] uppercase tracking-[0.12em] text-muted block">
                        Langkah {qIdx + 1} · {question.options.length} Pilihan Jawaban
                      </span>
                      <h3 className="font-display text-xl font-light text-ink truncate">
                        {question.title || '(Pertanyaan belum diisi)'}
                      </h3>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-muted shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted shrink-0" />
                    )}
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => moveQuestion(qIdx, -1)}
                      disabled={qIdx === 0}
                      className="p-1.5 border border-line bg-bg hover:border-ink disabled:opacity-35 text-muted hover:text-ink cursor-pointer"
                      title="Geser Naik"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveQuestion(qIdx, 1)}
                      disabled={qIdx === config.questions.length - 1}
                      className="p-1.5 border border-line bg-bg hover:border-ink disabled:opacity-35 text-muted hover:text-ink cursor-pointer"
                      title="Geser Turun"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeQuestion(qIdx)}
                      className="p-1.5 border border-line bg-bg hover:border-red-500 text-muted hover:text-red-600 cursor-pointer"
                      title="Hapus Pertanyaan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expanded Body */}
                {isExpanded && (
                  <div className="p-5 sm:p-6 space-y-6 bg-bg/50">
                    {/* Question Text + Image Picker */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-7 space-y-4">
                        <Input
                          label="Teks Pertanyaan"
                          value={question.title}
                          onChange={(e) =>
                            updateQuestion(qIdx, (curr) => ({ ...curr, title: e.target.value }))
                          }
                          placeholder="Contoh: Suasana apa yang paling Anda sukai?"
                        />
                        <Input
                          label="Deskripsi Foto (Alt Text SEO)"
                          value={question.alt}
                          onChange={(e) =>
                            updateQuestion(qIdx, (curr) => ({ ...curr, alt: e.target.value }))
                          }
                          placeholder="Deskripsi singkat foto pendamping"
                        />
                        <div>
                          <label className="block text-[0.65rem] uppercase tracking-[0.12em] font-semibold text-muted mb-2">
                            Pilih Cepat Foto Koleksi
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {PRESET_IMAGES.map((preset) => (
                              <button
                                key={preset.url}
                                type="button"
                                onClick={() =>
                                  updateQuestion(qIdx, (curr) => ({ ...curr, image: preset.url }))
                                }
                                className={`px-2.5 py-1 text-[0.65rem] border transition-colors cursor-pointer ${
                                  question.image === preset.url
                                    ? 'border-ink bg-ink text-bg'
                                    : 'border-line bg-surface/40 text-muted hover:border-ink hover:text-ink'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-5 border border-line bg-surface/20 p-3.5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[0.65rem] uppercase tracking-[0.12em] font-semibold text-muted flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-accent" />
                            <span>Foto Sisi Kiri</span>
                          </span>
                          <input
                            ref={(el) => {
                              fileInputRefs.current[question.id] = el;
                            }}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              handleImageUpload(qIdx, question.id, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                          <Button
                            variant="secondary"
                            size="sm"
                            isLoading={isUploading}
                            onClick={() => fileInputRefs.current[question.id]?.click()}
                          >
                            <Upload className="w-3 h-3 mr-1" />
                            Upload Foto
                          </Button>
                        </div>

                        <div className="aspect-[16/10] w-full overflow-hidden border border-line bg-bg">
                          <img
                            src={resolvePublicImageUrl(question.image)}
                            alt={question.alt || question.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Answer Options List */}
                    <div className="space-y-3 border-t border-line pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                            Pilihan Jawaban &amp; Bobot Kecocokan Parfum
                          </h4>
                          <p className="text-[0.7rem] text-muted">
                            Tentukan poin kecocokan (+1 sampai +3 Utama) untuk setiap varian katalog saat pembeli memilih jawaban ini.
                          </p>
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => addOption(qIdx)}>
                          <Plus className="w-3.5 h-3.5 mr-1" />
                          Tambah Opsi
                        </Button>
                      </div>

                      <div className="space-y-3">
                        {question.options.map((opt, oIdx) => (
                          <div
                            key={opt.id}
                            className="border border-line bg-surface/20 p-4 space-y-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                                <Input
                                  label={`Opsi ${oIdx + 1} — Label`}
                                  value={opt.label}
                                  onChange={(e) =>
                                    updateQuestion(qIdx, (curr) => ({
                                      ...curr,
                                      options: curr.options.map((item, idx) =>
                                        idx === oIdx ? { ...item, label: e.target.value } : item
                                      ),
                                    }))
                                  }
                                />
                                <Input
                                  label="Keterangan Singkat (Hint)"
                                  value={opt.hint}
                                  onChange={(e) =>
                                    updateQuestion(qIdx, (curr) => ({
                                      ...curr,
                                      options: curr.options.map((item, idx) =>
                                        idx === oIdx ? { ...item, hint: e.target.value } : item
                                      ),
                                    }))
                                  }
                                />
                              </div>

                              <div className="flex items-center gap-1 pt-5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => moveOption(qIdx, oIdx, -1)}
                                  disabled={oIdx === 0}
                                  className="p-1.5 border border-line bg-bg hover:border-ink disabled:opacity-35 text-muted hover:text-ink cursor-pointer"
                                  title="Naikkan Opsi"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveOption(qIdx, oIdx, 1)}
                                  disabled={oIdx === question.options.length - 1}
                                  className="p-1.5 border border-line bg-bg hover:border-ink disabled:opacity-35 text-muted hover:text-ink cursor-pointer"
                                  title="Turunkan Opsi"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeOption(qIdx, oIdx)}
                                  className="p-1.5 border border-line bg-bg hover:border-red-500 text-muted hover:text-red-600 cursor-pointer"
                                  title="Hapus Opsi"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {/* Perfume Weight Selector */}
                            <div className="border-t border-line/60 pt-3">
                              <span className="text-[0.6rem] uppercase tracking-[0.12em] font-semibold text-muted block mb-2">
                                Poin Kecocokan Ke Parfum:
                              </span>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                {catalogPerfumes.map((perfume) => {
                                  const currScore = Number(opt.scores?.[perfume.slug] || 0);
                                  return (
                                    <div
                                      key={perfume.slug}
                                      className="flex items-center justify-between gap-2 border border-line/80 bg-bg/70 px-3 py-2"
                                    >
                                      <div className="min-w-0">
                                        <p className="text-xs font-medium text-ink truncate">
                                          {perfume.name}
                                        </p>
                                        <span className="text-[0.6rem] uppercase tracking-wider text-muted block truncate">
                                          {perfume.family || perfume.edition}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0">
                                        {SCORE_LEVELS.map((lvl) => {
                                          const active = currScore === lvl.value;
                                          return (
                                            <button
                                              key={lvl.value}
                                              type="button"
                                              onClick={() =>
                                                setOptionScore(qIdx, oIdx, perfume.slug, lvl.value)
                                              }
                                              className={`px-2 py-1 text-[0.62rem] font-semibold border transition-colors cursor-pointer ${
                                                active
                                                  ? lvl.value > 0
                                                    ? 'border-ink bg-ink text-bg'
                                                    : 'border-ink/40 bg-surface text-ink'
                                                  : 'border-line bg-bg text-muted hover:border-ink/40 hover:text-ink'
                                              }`}
                                            >
                                              {lvl.label}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <Button variant="secondary" onClick={addQuestion}>
              <Plus className="w-4 h-4 mr-2" />
              Tambah Pertanyaan Baru
            </Button>

            <Button variant="primary" isLoading={saveMutation.isPending} onClick={handleSave}>
              <Save className="w-4 h-4 mr-2" />
              Simpan Perubahan Kuis
            </Button>
          </div>
        </div>
      )}

      {/* Live Quiz Simulator Modal */}
      <Modal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title="Simulasi Kuis Aroma (Draft Saat Ini)"
        maxWidth="lg"
      >
        <div className="space-y-5">
          {previewSelections.length < config.questions.length ? (
            <>
              <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.12em] text-muted border-b border-line pb-3">
                <span>
                  Pertanyaan {previewStep + 1} dari {config.questions.length}
                </span>
                {previewStep > 0 && (
                  <button
                    type="button"
                    onClick={() => setPreviewStep((s) => Math.max(0, s - 1))}
                    className="text-ink hover:text-accent cursor-pointer"
                  >
                    &larr; Kembali
                  </button>
                )}
              </div>

              <h3 className="font-display text-2xl font-light text-ink">
                {config.questions[previewStep]?.title}
              </h3>

              <div className="divide-y divide-line border-y border-line">
                {config.questions[previewStep]?.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const nextSel = [...previewSelections];
                      nextSel[previewStep] = opt;
                      setPreviewSelections(nextSel.slice(0, previewStep + 1));
                      if (previewStep < config.questions.length - 1) {
                        setPreviewStep(previewStep + 1);
                      }
                    }}
                    className="w-full py-3.5 text-left flex items-center justify-between gap-4 hover:text-accent transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="font-display text-lg font-light text-ink">{opt.label}</p>
                      {opt.hint && <p className="text-xs text-muted mt-0.5">{opt.hint}</p>}
                    </div>
                    <span className="text-sm text-muted">&rarr;</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-[0.68rem] uppercase tracking-[0.12em] font-semibold text-accent">
                  Peringkat Skor Hasil Simulasi
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewStep(0);
                    setPreviewSelections([]);
                  }}
                  className="text-xs underline text-muted hover:text-ink cursor-pointer"
                >
                  Ulangi Simulasi
                </button>
              </div>

              <div className="space-y-2.5">
                {previewResults.map((item, idx) => (
                  <div
                    key={item.perfume.slug}
                    className={`flex items-center justify-between gap-4 p-3.5 border ${
                      idx === 0 ? 'border-accent bg-accent/10' : 'border-line bg-surface/20'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 flex items-center justify-center border border-line bg-bg text-xs font-bold shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-ink truncate">
                          {item.perfume.name} {idx === 0 && <span className="text-accent text-xs">(Juara #1)</span>}
                        </p>
                        {item.matchedReasons.length > 0 && (
                          <p className="text-[0.68rem] text-muted truncate">
                            Cocok dari: {item.matchedReasons.join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-sm font-semibold text-ink tabular-nums">
                        {item.score} Poin
                      </span>
                      <span className="block text-[0.65rem] text-muted tabular-nums">
                        ~{item.matchPercent}% match
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
