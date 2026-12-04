import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Monitor,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  buildHeroCarouselDefaultsFromPerfumes,
  DEFAULT_HERO_CAROUSEL_CONFIG,
  resolveHeroCarouselConfig,
  type HeroCarouselConfig,
  type HeroCarouselSlide,
} from '../../lib/heroCarousel';
import { resolvePublicImageUrl } from '../../data/images';
import { Button } from '../../components/ui/react/Button';
import { Input, Textarea } from '../../components/ui/react/Input';

const HERO_PRESETS = [
  { label: 'Hero Emerald', desktop: '/images/hero/hero-emerald.webp', mobile: '/images/emerald/1.png' },
  { label: 'Hero Golden', desktop: '/images/hero/hero-golden.webp', mobile: '/images/golden/1.png' },
  { label: 'Hero Rare', desktop: '/images/hero/hero-rare.webp', mobile: '/images/rare/1.png' },
  { label: 'Hero Youth', desktop: '/images/hero/hero-youth.webp', mobile: '/images/youth&lamina/1.png' },
  { label: 'Trio Editorial', desktop: '/images/products/trio-editorial.webp', mobile: '/images/products/trio-editorial.webp' },
  { label: 'Trio Flatlay', desktop: '/images/products/trio-flatlay.webp', mobile: '/images/products/trio-flatlay.webp' },
];

const AUTOPLAY_PRESETS = [
  { label: 'Cepat (4 dtk)', ms: 4000 },
  { label: 'Normal (5.6 dtk)', ms: 5600 },
  { label: 'Santai (7.5 dtk)', ms: 7500 },
  { label: 'Lambat (10 dtk)', ms: 10000 },
];

export const HeroCarouselTab: React.FC = () => {
  const queryClient = useQueryClient();
  const [config, setConfig] = useState<HeroCarouselConfig>(DEFAULT_HERO_CAROUSEL_CONFIG);
  const [expandedId, setExpandedId] = useState<string>(DEFAULT_HERO_CAROUSEL_CONFIG.slides[0]?.id || '');
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [previewIdx, setPreviewIdx] = useState<number>(0);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const { data: settingsData, isLoading: isLoadingSettings } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const res = await api.getSettings();
      return res?.data || {};
    },
  });

  const { data: perfumesRaw } = useQuery({
    queryKey: ['admin-hero-perfumes'],
    queryFn: async () => {
      const res = await api.getPerfumes();
      return res?.data || [];
    },
  });

  useEffect(() => {
    if (settingsData) {
      const resolved = resolveHeroCarouselConfig(settingsData, perfumesRaw);
      setConfig(resolved);
      if (resolved.slides[0]?.id) {
        setExpandedId((prev) =>
          resolved.slides.some((s) => s.id === prev) ? prev : resolved.slides[0].id
        );
      }
    }
  }, [settingsData, perfumesRaw]);

  const saveMutation = useMutation({
    mutationFn: async (nextConfig: HeroCarouselConfig) => {
      return api.updateSettings({ heroCarousel: nextConfig });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      toast.success(res?.message || 'Konfigurasi Hero Carousel berhasil disimpan.');
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Gagal menyimpan Hero Carousel.');
    },
  });

  const updateSlide = (idx: number, updater: (s: HeroCarouselSlide) => HeroCarouselSlide) => {
    setConfig((prev) => ({
      ...prev,
      slides: prev.slides.map((s, i) => (i === idx ? updater(s) : s)),
    }));
  };

  const addSlide = () => {
    const newId = `hero-slide-${Date.now()}`;
    const newSlide: HeroCarouselSlide = {
      id: newId,
      slug: 'collection',
      tabLabel: `Slide ${config.slides.length + 1}`,
      typedText: 'Komposisi baru — Aromatik lembut yang menyatu hangat di kulit.',
      desktopImage: '/images/hero/hero-emerald.webp',
      mobileImage: '/images/emerald/1.png',
      linkUrl: '/collection/',
      ctaLabel: 'Jelajahi Koleksi 30 ml',
    };
    setConfig((prev) => ({ ...prev, slides: [...prev.slides, newSlide] }));
    setExpandedId(newId);
    setPreviewIdx(config.slides.length);
    toast.success('Slide Hero baru ditambahkan. Jangan lupa klik Simpan Perubahan.');
  };

  const removeSlide = (idx: number) => {
    if (config.slides.length <= 1) {
      toast.error('Hero minimal harus memiliki 1 slide.');
      return;
    }
    const target = config.slides[idx];
    const next = config.slides.filter((_, i) => i !== idx);
    setConfig((prev) => ({ ...prev, slides: next }));
    if (expandedId === target.id && next[0]) {
      setExpandedId(next[0].id);
    }
    setPreviewIdx((prev) => Math.min(prev, Math.max(0, next.length - 1)));
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.slides.length) return;
    setConfig((prev) => {
      const next = [...prev.slides];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, slides: next };
    });
  };

  const handleImageUpload = async (
    idx: number,
    slideId: string,
    field: 'desktopImage' | 'mobileImage',
    file?: File | null
  ) => {
    if (!file) return;
    const key = `${slideId}-${field}`;
    setUploadingTarget(key);
    try {
      const res = await api.uploadFile(file, 'hero');
      if (!res?.success || !res.url) {
        throw new Error(res?.message || 'Gagal mengunggah gambar');
      }
      updateSlide(idx, (curr) => ({ ...curr, [field]: res.url }));
      toast.success('Gambar berhasil diunggah dan dikonversi ke WebP.');
    } catch (err: any) {
      toast.error(err?.message || 'Gagal mengunggah gambar.');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleResetDefault = () => {
    const defaults = buildHeroCarouselDefaultsFromPerfumes(perfumesRaw);
    setConfig(defaults);
    setExpandedId(defaults.slides[0]?.id || '');
    setPreviewIdx(0);
    toast.info('Draft dikembalikan ke daftar bawaan katalog. Klik Simpan Perubahan untuk menerapkan.');
  };

  const handleSave = () => {
    const invalid = config.slides.find(
      (s) => !s.tabLabel.trim() || !s.typedText.trim() || !s.desktopImage.trim()
    );
    if (invalid) {
      toast.error('Pastikan label tab, kalimat animasi ketik, dan gambar background desktop terisi.');
      return;
    }
    saveMutation.mutate(config);
  };

  const activePreviewSlide = useMemo(
    () => config.slides[previewIdx % Math.max(1, config.slides.length)] || config.slides[0],
    [config.slides, previewIdx]
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-line pb-6">
        <div>
          <span className="text-[0.65rem] uppercase tracking-[0.14em] text-accent font-semibold block mb-1">
            Homepage Hero Carousel CMS
          </span>
          <h2 className="font-display text-3xl font-light text-ink flex items-center gap-2.5">
            <Layers className="w-7 h-7 text-accent shrink-0" />
            <span>Hero Carousel &amp; Kalimat Ketik</span>
          </h2>
          <p className="text-xs text-muted mt-1 max-w-2xl">
            Atur kalimat animasi ketik, foto background desktop widescreen, foto background mobile, serta urutan slide
            yang tampil di bagian paling atas halaman depan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-line bg-surface/30 hover:border-ink text-ink text-[0.7rem] uppercase tracking-[0.1em] font-semibold transition-colors"
          >
            <span>Lihat Beranda</span>
            <ExternalLink className="w-3.5 h-3.5 text-muted" />
          </a>
          <Button variant="ghost" size="sm" onClick={handleResetDefault}>
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset Bawaan
          </Button>
          <Button variant="primary" size="sm" isLoading={saveMutation.isPending} onClick={handleSave}>
            <Save className="w-3.5 h-3.5 mr-1.5" />
            Simpan Perubahan
          </Button>
        </div>
      </div>

      {/* Live Preview Banner + Autoplay Setting */}
      {activePreviewSlide && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 border border-line bg-surface/20 p-5">
          <div className="lg:col-span-8 relative overflow-hidden rounded-xl border border-line/80 min-h-[210px] bg-bg flex flex-col justify-between p-6">
            <img
              src={resolvePublicImageUrl(activePreviewSlide.desktopImage)}
              alt={activePreviewSlide.tabLabel}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div className="hero-scrim-x absolute inset-0" />
            <div className="hero-scrim-y absolute inset-0" />

            <div className="relative z-10 max-w-md space-y-2 my-auto">
              <span className="text-[0.6rem] uppercase tracking-[0.14em] text-muted block">
                Pratinjau Slide 0{(previewIdx % config.slides.length) + 1}
              </span>
              <p className="font-display text-2xl sm:text-3xl font-light text-ink leading-tight">
                Wear what cannot be seen.
              </p>
              <p className="font-display text-lg sm:text-xl italic text-accent leading-snug">
                {activePreviewSlide.typedText}
                <span className="ml-0.5 inline-block h-[0.86em] w-[2px] translate-y-[0.08em] bg-accent animate-omoo-caret" />
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap gap-3 pt-4 border-t border-line/60 mt-4">
              {config.slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setPreviewIdx(idx);
                    setExpandedId(s.id);
                  }}
                  className={`text-xs pb-0.5 border-b cursor-pointer transition-colors ${
                    previewIdx === idx
                      ? 'border-accent text-ink font-semibold'
                      : 'border-transparent text-muted hover:text-ink'
                  }`}
                >
                  0{idx + 1} {s.tabLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[0.65rem] uppercase tracking-[0.12em] font-semibold text-ink block">
                Kecepatan Pergantian Slide Otomatis
              </span>
              <p className="text-[0.72rem] text-muted leading-relaxed">
                Interval jeda sebelum hero berpindah ke slide dan kalimat ketik berikutnya.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {AUTOPLAY_PRESETS.map((preset) => (
                  <button
                    key={preset.ms}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, autoplayMs: preset.ms }))}
                    className={`px-3 py-2 text-[0.68rem] font-semibold border transition-colors cursor-pointer ${
                      config.autoplayMs === preset.ms
                        ? 'border-ink bg-ink text-bg'
                        : 'border-line bg-bg text-muted hover:border-ink/50 hover:text-ink'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-line pt-3 text-[0.7rem] text-muted">
              Total aktif: <strong className="text-ink">{config.slides.length} slide</strong>. Tips: klik label slide
              pada kotak pratinjau di kiri untuk langsung membuka editornya.
            </div>
          </div>
        </div>
      )}

      {/* Slides Editor List */}
      {isLoadingSettings ? (
        <div className="py-16 text-center text-xs uppercase tracking-[0.12em] text-muted animate-pulse">
          Memuat konfigurasi Hero Carousel...
        </div>
      ) : (
        <div className="space-y-4">
          {config.slides.map((slide, idx) => {
            const isExpanded = expandedId === slide.id;
            const desktopKey = `${slide.id}-desktopImage`;
            const mobileKey = `${slide.id}-mobileImage`;

            return (
              <div key={slide.id} className="border border-line bg-surface/15 overflow-hidden">
                {/* Accordion Header */}
                <div className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface/30 border-b border-line/60">
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedId(isExpanded ? '' : slide.id);
                      setPreviewIdx(idx);
                    }}
                    className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span className="w-8 h-8 border border-line bg-bg flex items-center justify-center font-mono text-xs font-semibold text-accent shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="text-[0.6rem] uppercase tracking-[0.12em] text-muted block">
                        Tab: {slide.tabLabel}
                      </span>
                      <h3 className="font-display text-lg sm:text-xl italic font-light text-ink truncate">
                        {slide.typedText || '(Kalimat ketik belum diisi)'}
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
                      onClick={() => moveSlide(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 border border-line bg-bg hover:border-ink disabled:opacity-35 text-muted hover:text-ink cursor-pointer"
                      title="Geser Naik"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlide(idx, 1)}
                      disabled={idx === config.slides.length - 1}
                      className="p-1.5 border border-line bg-bg hover:border-ink disabled:opacity-35 text-muted hover:text-ink cursor-pointer"
                      title="Geser Turun"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSlide(idx)}
                      className="p-1.5 border border-line bg-bg hover:border-red-500 text-muted hover:text-red-600 cursor-pointer"
                      title="Hapus Slide"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expanded Body */}
                {isExpanded && (
                  <div className="p-5 sm:p-6 space-y-6 bg-bg/50">
                    {/* Text & Typed Animation Copy */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent">
                        <Type className="w-4 h-4" />
                        <span>Teks Animasi Ketik &amp; Navigasi Slide</span>
                      </div>

                      <Textarea
                        label="Kalimat Animasi Ketik (Typewriter Italic di bawah Headline)"
                        value={slide.typedText}
                        onChange={(e) =>
                          updateSlide(idx, (curr) => ({ ...curr, typedText: e.target.value }))
                        }
                        rows={2}
                        placeholder="Contoh: Emerald — Teh hijau hangat, bergamot segar, dan embun pagi."
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <Input
                          label="Nama Tab Bawah (e.g. Emerald)"
                          value={slide.tabLabel}
                          onChange={(e) =>
                            updateSlide(idx, (curr) => ({ ...curr, tabLabel: e.target.value }))
                          }
                        />
                        <Input
                          label="Teks Link Detail Bawah"
                          value={slide.ctaLabel}
                          onChange={(e) =>
                            updateSlide(idx, (curr) => ({ ...curr, ctaLabel: e.target.value }))
                          }
                          placeholder="Lihat Emerald (Rp 485.000)"
                        />
                        <Input
                          label="URL Tujuan Saat Link Diklik"
                          value={slide.linkUrl}
                          onChange={(e) =>
                            updateSlide(idx, (curr) => ({ ...curr, linkUrl: e.target.value }))
                          }
                          placeholder="/collection/emerald/"
                        />
                      </div>
                    </div>

                    {/* Background Photography: Desktop & Mobile */}
                    <div className="border-t border-line pt-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent">
                          <ImageIcon className="w-4 h-4" />
                          <span>Background Gambar Slide</span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {HERO_PRESETS.map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() =>
                                updateSlide(idx, (curr) => ({
                                  ...curr,
                                  desktopImage: preset.desktop,
                                  mobileImage: preset.mobile,
                                }))
                              }
                              className="px-2.5 py-1 text-[0.64rem] border border-line bg-surface/40 text-muted hover:border-ink hover:text-ink transition-colors cursor-pointer"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {/* Desktop 16:9 Background */}
                        <div className="border border-line bg-surface/20 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[0.65rem] uppercase tracking-[0.12em] font-semibold text-ink flex items-center gap-1.5">
                              <Monitor className="w-3.5 h-3.5 text-accent" />
                              <span>Background Desktop (Widescreen)</span>
                            </span>
                            <input
                              ref={(el) => {
                                fileInputRefs.current[desktopKey] = el;
                              }}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                handleImageUpload(idx, slide.id, 'desktopImage', e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              isLoading={uploadingTarget === desktopKey}
                              onClick={() => fileInputRefs.current[desktopKey]?.click()}
                            >
                              <Upload className="w-3 h-3 mr-1" />
                              Upload Desktop
                            </Button>
                          </div>

                          <div className="aspect-[16/9] w-full overflow-hidden border border-line bg-bg">
                            <img
                              src={resolvePublicImageUrl(slide.desktopImage)}
                              alt={`Desktop ${slide.tabLabel}`}
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <Input
                            label="URL / Path Foto Desktop"
                            value={slide.desktopImage}
                            onChange={(e) =>
                              updateSlide(idx, (curr) => ({ ...curr, desktopImage: e.target.value }))
                            }
                          />
                        </div>

                        {/* Mobile Background */}
                        <div className="border border-line bg-surface/20 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[0.65rem] uppercase tracking-[0.12em] font-semibold text-ink flex items-center gap-1.5">
                              <Smartphone className="w-3.5 h-3.5 text-accent" />
                              <span>Background Mobile (HP)</span>
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateSlide(idx, (curr) => ({ ...curr, mobileImage: curr.desktopImage }))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[0.64rem] font-semibold uppercase tracking-wider border border-line bg-bg hover:border-ink text-muted hover:text-ink cursor-pointer"
                                title="Gunakan gambar desktop untuk tampilan mobile juga"
                              >
                                <Copy className="w-3 h-3" />
                                <span>Samakan Desktop</span>
                              </button>
                              <input
                                ref={(el) => {
                                  fileInputRefs.current[mobileKey] = el;
                                }}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  handleImageUpload(idx, slide.id, 'mobileImage', e.target.files?.[0]);
                                  e.target.value = '';
                                }}
                              />
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                isLoading={uploadingTarget === mobileKey}
                                onClick={() => fileInputRefs.current[mobileKey]?.click()}
                              >
                                <Upload className="w-3 h-3 mr-1" />
                                Upload Mobile
                              </Button>
                            </div>
                          </div>

                          <div className="aspect-[16/9] w-full overflow-hidden border border-line bg-bg">
                            <img
                              src={resolvePublicImageUrl(slide.mobileImage)}
                              alt={`Mobile ${slide.tabLabel}`}
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <Input
                            label="URL / Path Foto Mobile"
                            value={slide.mobileImage}
                            onChange={(e) =>
                              updateSlide(idx, (curr) => ({ ...curr, mobileImage: e.target.value }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <Button variant="secondary" onClick={addSlide}>
              <Plus className="w-4 h-4 mr-2" />
              Tambah Slide Hero Baru
            </Button>

            <Button variant="primary" isLoading={saveMutation.isPending} onClick={handleSave}>
              <Save className="w-4 h-4 mr-2" />
              Simpan Perubahan Hero
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
