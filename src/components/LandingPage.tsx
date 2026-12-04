import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  FolderOpen,
  Layers,
  LogIn,
  Menu,
  Pause,
  Play,
  Shapes,
  Type,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  ArticulatedCharacterRig,
  DEFAULT_CHARACTER_CONFIGS,
} from './ArticulatedCharacterRig';
import { BanimoraLandingLogo } from './BanimoraLandingLogo';
import type {
  CharacterConfig,
  CharacterExpressionType,
  CharacterPoseType,
} from '../types/studio';

interface LandingPageProps {
  onSignUp: () => void;
  onSignIn: () => void;
  onOpenDemo: () => void;
}

interface StudioPoseOption {
  id: CharacterPoseType;
  label: string;
  expression: CharacterExpressionType;
  speech: string;
}

const ELVAN_POSE_SEQUENCE: StudioPoseOption[] = [
  {
    id: 'wave',
    label: 'El Salla',
    expression: 'happy',
    speech: 'Merhaba! Bugün doğrusal grafikleri birlikte keşfedelim.',
  },
  {
    id: 'explain',
    label: 'Konu Anlat',
    expression: 'excited',
    speech: 'y = 2x + 4 denkleminde eğim her adımda 2 birim artar!',
  },
  {
    id: 'presentation',
    label: 'Tahtayı Göster',
    expression: 'happy',
    speech: 'Tablodaki değerlerin grafikte nasıl yükseldiğine dikkat edin.',
  },
  {
    id: 'cheer',
    label: 'Kutla',
    expression: 'excited',
    speech: 'Harika! Şimdi sıra sizin interaktif sorunuzda.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onSignUp,
  onSignIn,
  onOpenDemo,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [animTime, setAnimTime] = useState(0);
  const [manualPoseIndex, setManualPoseIndex] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      setAnimTime((prev) => (prev + dt) % 12);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const activePoseIndex =
    manualPoseIndex !== null
      ? manualPoseIndex
      : Math.floor(animTime / 3) % ELVAN_POSE_SEQUENCE.length;

  const activePoseItem = ELVAN_POSE_SEQUENCE[activePoseIndex];

  const elvanConfig: CharacterConfig = useMemo(
    () => ({
      ...DEFAULT_CHARACTER_CONFIGS['char-pro-elvan'],
      pose: activePoseItem.id,
      expression: activePoseItem.expression,
      headDirection:
        activePoseItem.id === 'presentation' ? 'right' : 'center',
      lipSyncEnabled: isPlaying,
      ttsScript: activePoseItem.speech,
      actionSpeed: 1.05,
      actionIntensity: 1.0,
    }),
    [activePoseItem, isPlaying]
  );

  const playheadPercent = ((animTime % 12) / 12) * 100;
  const formattedTime = `00:0${Math.floor(animTime % 10)}.${Math.floor(
    ((animTime % 1) * 10) % 10
  )}`;

  return (
    <div
      className="banimora-landing relative min-h-screen w-full overflow-x-hidden overflow-y-auto text-[#191538] selection:bg-[#7C3AED]/20 selection:text-[#191538]"
      style={
        {
          '--lp-midnight': '#191538',
          '--lp-deep-purple': '#29205C',
          '--lp-purple': '#7C3AED',
          '--lp-violet': '#9333EA',
          '--lp-lavender': '#C4B5FD',
          '--lp-coral': '#FF6474',
          '--lp-sunset': '#FF805C',
          '--lp-lilac': '#F3E8FF',
          '--lp-bg': '#F7F5FC',
          '--lp-surface': '#FFFFFF',
          '--lp-text-primary': '#191538',
          '--lp-text-secondary': '#525773',
          '--lp-border': '#E6E0F5',
          background:
            'linear-gradient(180deg, #F7F5FC 0%, #FAF8FF 52%, #FFFFFF 100%)',
        } as React.CSSProperties
      }
    >
      {/* Yumuşak Arka Plan Animasyonları & Scoped Landing Stilleri */}
      <style>{`
        @keyframes banimoraFloatSlow {
          0%, 100% { transform: translate3d(0px, 0px, 0) scale(1); }
          50% { transform: translate3d(18px, -14px, 0) scale(1.04); }
        }
        @keyframes banimoraFloatReverse {
          0%, 100% { transform: translate3d(0px, 0px, 0) scale(1); }
          50% { transform: translate3d(-16px, 12px, 0) scale(1.03); }
        }
        @keyframes banimoraFadeUp {
          from { opacity: 0; transform: translate3d(0, 12px, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .banimora-drift-1 { animation: banimoraFloatSlow 16s ease-in-out infinite; }
        .banimora-drift-2 { animation: banimoraFloatReverse 19s ease-in-out infinite; }
        .banimora-fade-up { animation: banimoraFadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .banimora-demo-frame {
          box-shadow: 0 24px 60px rgba(124, 58, 237, 0.20), 0 12px 30px rgba(255, 100, 116, 0.12);
        }
        @media (prefers-reduced-motion: reduce) {
          .banimora-drift-1, .banimora-drift-2, .banimora-fade-up {
            animation: none !important;
          }
        }
      `}</style>

      {/* Sayfa Arka Plan Dekorasyonları (Açık Lavanta Tabanlı, Etkileşimi Engellemez) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {/* Seyrek nokta deseni */}
        <div
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(124, 58, 237, 0.14) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        {/* Sağ üst yumuşak mor gradient şekli */}
        <div
          className="banimora-drift-1 absolute -top-28 -right-24 h-[440px] w-[440px] rounded-full blur-3xl sm:h-[560px] sm:w-[560px]"
          style={{
            background:
              'radial-gradient(circle, rgba(124, 58, 237, 0.18) 0%, rgba(147, 51, 234, 0.08) 45%, rgba(247, 245, 252, 0) 75%)',
          }}
        />
        {/* Sol alt düşük opaklıklı lavanta dekorasyonu */}
        <div
          className="banimora-drift-2 absolute -bottom-32 -left-24 h-[380px] w-[380px] rounded-full blur-3xl sm:h-[480px] sm:w-[480px]"
          style={{
            background:
              'radial-gradient(circle, rgba(196, 181, 253, 0.28) 0%, rgba(243, 232, 255, 0) 72%)',
          }}
        />
        {/* Sağ alt mercan ve pembe geçişli dekoratif şekil */}
        <div
          className="banimora-drift-1 absolute -bottom-24 right-1/6 h-[320px] w-[360px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 100, 116, 0.14) 0%, rgba(255, 128, 92, 0.06) 50%, transparent 75%)',
          }}
        />
      </div>

      {/* Üst Navigasyon — Koyu İndigo & Mor Navbar (76–80px) */}
      <header
        className="sticky top-0 z-30 w-full border-b border-white/10 shadow-md shadow-[#191538]/15"
        style={{
          background:
            'linear-gradient(90deg, #191538 0%, #29205C 52%, #1E1747 100%)',
        }}
      >
        <div className="mx-auto flex h-[76px] w-full max-w-[1440px] items-center justify-between px-4 sm:h-[80px] sm:px-6 lg:px-10">
          {/* Sol: Yeni Banimora Gradient Logo + Ayırıcı + Gerçek Sayfa İçi Bağlantılar */}
          <div className="flex items-center gap-4 lg:gap-6">
            <div className="flex items-center gap-3">
              <BanimoraLandingLogo
                size={40}
                className="shadow-md shadow-[#7C3AED]/30"
              />
              <div className="flex flex-col leading-tight">
                <span className="text-[18px] font-extrabold tracking-tight text-white">
                  Banimora
                </span>
                <span className="hidden text-[10px] font-semibold tracking-[0.14em] text-[#C4B5FD] uppercase sm:block">
                  Eğitim Animasyon Stüdyosu
                </span>
              </div>
            </div>

            <span
              className="hidden h-7 w-px bg-white/15 md:inline-block"
              aria-hidden="true"
            />

            <nav
              aria-label="Ana gezinme"
              className="hidden items-center gap-6 md:flex"
            >
              <a
                href="#canli-demo"
                className="text-[14px] font-semibold text-white/80 transition-colors duration-200 hover:text-white focus:outline-none focus:text-white"
              >
                Canlı Demo
              </a>
              <a
                href="#ozellikler"
                className="text-[14px] font-semibold text-white/80 transition-colors duration-200 hover:text-white focus:outline-none focus:text-white"
              >
                Özellikler
              </a>
            </nav>
          </div>

          {/* Sağ: Aksiyon Butonları */}
          <div className="hidden items-center gap-2.5 sm:flex">
            <button
              type="button"
              onClick={onOpenDemo}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#F3E8FF] px-4 text-[14px] font-semibold text-[#29205C] transition duration-200 hover:-translate-y-0.5 hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#C4B5FD] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-[#7C3AED] text-[#7C3AED]" />
              <span>Stüdyoyu Dene</span>
            </button>

            <button
              type="button"
              onClick={onSignIn}
              data-testid="landing-signin-btn"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FFFFFF] px-4 text-[14px] font-semibold text-[#191538] shadow-xs transition duration-200 hover:-translate-y-0.5 hover:bg-[#F7F5FC] focus:outline-none focus:ring-2 focus:ring-[#C4B5FD] cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5 text-[#7C3AED]" />
              <span>Giriş Yap</span>
            </button>

            <button
              type="button"
              onClick={onSignUp}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-[14px] font-bold text-white shadow-md shadow-[#FF6474]/25 transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-[#FF805C] cursor-pointer"
              style={{
                background: 'linear-gradient(135deg, #FF6474 0%, #FF805C 100%)',
              }}
            >
              <span>Ücretsiz Başla</span>
            </button>
          </div>

          {/* Mobil Menü Butonu */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/15 sm:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobil Açılır Menü */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#191538] px-4 py-4 sm:hidden">
            <div className="flex flex-col gap-2.5">
              <a
                href="#canli-demo"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-white/85 hover:bg-white/10"
              >
                Canlı Demo
              </a>
              <a
                href="#ozellikler"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-white/85 hover:bg-white/10"
              >
                Özellikler
              </a>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenDemo();
                  }}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#F3E8FF] px-3 text-xs font-bold text-[#29205C] cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-[#7C3AED] text-[#7C3AED]" />
                  Stüdyoyu Dene
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignIn();
                  }}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-xs font-bold text-[#191538] cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5 text-[#7C3AED]" />
                  Giriş Yap
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignUp();
                }}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-sm font-bold text-white cursor-pointer"
                style={{
                  background: 'linear-gradient(135deg, #FF6474 0%, #FF805C 100%)',
                }}
              >
                Ücretsiz Başla
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Ana Hero Alanı (Maks. 1440px, Masaüstünde %42 Sol / %58 Sağ) */}
      <main className="relative z-10 mx-auto w-full max-w-[1440px] px-4 pb-16 pt-6 sm:px-6 sm:pt-10 lg:px-10 lg:pt-10 xl:pt-12">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10 xl:gap-12">
          {/* SOL SÜTUN (%42 -> 5/12): Üst Etiket, Yeni Slogan, Açıklama, 3 Özellik, 2 CTA */}
          <div className="banimora-fade-up lg:col-span-5">
            {/* 6.1 Küçük Üst Etiket */}
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E6E0F5] bg-[#F3E8FF]/90 px-3.5 py-1.5 text-[13px] font-semibold text-[#7C3AED] shadow-2xs">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#7C3AED] text-white">
                <Play className="h-2.5 w-2.5 fill-white text-white ml-0.5" />
              </span>
              <span>Animasyonla güçlenen eğitim içerikleri</span>
            </div>

            {/* 6.2 Yeni Ana Slogan */}
            <h1 className="mt-4 text-[34px] font-extrabold leading-[1.1] tracking-[-0.025em] text-[#191538] sm:text-[44px] lg:text-[48px] xl:text-[56px]">
              <span className="block">Ders içeriklerinizi</span>
              <span
                className="block bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    'linear-gradient(135deg, #7C3AED 0%, #B34ACB 55%, #FF6474 100%)',
                }}
              >
                dakikalar içinde
              </span>
              <span
                className="block bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    'linear-gradient(135deg, #FF6474 0%, #D9468F 100%)',
                }}
              >
                etkileyici animasyonlara
              </span>
              <span className="block">dönüştürün.</span>
            </h1>

            {/* 6.3 Açıklama Metni */}
            <p className="mt-5 max-w-[520px] text-[16px] leading-[1.6] text-[#525773] sm:text-[17.5px]">
              Banimora ile öğretmen karakterleri, sahne tabanlı anlatım ve etkileşimli
              öğeleri tek bir stüdyoda birleştirin. Konuları daha anlaşılır, dikkat
              çekici ve akılda kalıcı hale getirin.
            </p>

            {/* 6.4 Özellik Göstergeleri (3 Pastel Kart) */}
            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="flex items-center gap-2.5 rounded-xl border border-[#E6E0F5] bg-[#F3E8FF]/65 px-3 py-2.5 transition duration-200 hover:border-[#C4B5FD]">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFFFFF] text-[#7C3AED] shadow-2xs">
                  <Volume2 className="h-4 w-4" />
                </span>
                <span className="text-[12.5px] font-bold leading-snug text-[#191538]">
                  Otomatik Dudak Senkronu
                </span>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-[#FFD6DC] bg-[#FFF0F2]/80 px-3 py-2.5 transition duration-200 hover:border-[#FF6474]/60">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFFFFF] text-[#FF6474] shadow-2xs">
                  <Users className="h-4 w-4" />
                </span>
                <span className="text-[12.5px] font-bold leading-snug text-[#191538]">
                  Akıllı Karakter Hareketleri
                </span>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-[#E6E0F5] bg-[#F3E8FF]/65 px-3 py-2.5 transition duration-200 hover:border-[#9333EA]/50">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFFFFF] text-[#9333EA] shadow-2xs">
                  <Layers className="h-4 w-4" />
                </span>
                <span className="text-[12.5px] font-bold leading-snug text-[#191538]">
                  Etkileşimli Ders Akışları
                </span>
              </div>
            </div>

            {/* 6.5 Hero Aksiyon Butonları (2 Temel Buton, 54px Yükseklik) */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onSignUp}
                data-testid="landing-signup-btn"
                className="inline-flex h-[54px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-[16px] px-7 text-[16px] font-bold text-white shadow-lg shadow-[#7C3AED]/25 transition duration-200 hover:-translate-y-0.5 hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:ring-offset-2 sm:w-auto cursor-pointer"
                style={{
                  background:
                    'linear-gradient(135deg, #FF6474 0%, #B34ACB 52%, #7C3AED 100%)',
                }}
              >
                <span>Ücretsiz Başla</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenDemo}
                data-testid="landing-demo-btn"
                className="inline-flex h-[54px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-[16px] border border-[#E6E0F5] bg-[#FFFFFF] px-6 text-[16px] font-bold text-[#191538] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#C4B5FD] hover:bg-[#F7F5FC] focus:outline-none focus:ring-2 focus:ring-[#C4B5FD] focus:ring-offset-2 sm:w-auto cursor-pointer"
              >
                <Play className="h-4 w-4 shrink-0 fill-[#7C3AED] text-[#7C3AED]" />
                <span>Demo Görüntüle</span>
              </button>
            </div>
          </div>

          {/* SAĞ SÜTUN (%58 -> 7/12): Canlı Banimora Uygulama Tasarım Ekranı & Hareket Eden Elvan Hanım */}
          <div id="canli-demo" className="relative scroll-mt-24 lg:col-span-7">
            {/* Mor & Mercan Düşük Opaklıklı Ambient Glow */}
            <div
              className="pointer-events-none absolute -inset-5 rounded-[28px] opacity-80 blur-3xl"
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(circle at 30% 35%, rgba(124, 58, 237, 0.24) 0%, rgba(255, 100, 116, 0.16) 55%, rgba(247, 245, 252, 0) 78%)',
              }}
            />
            <div className="banimora-demo-frame relative overflow-hidden rounded-[20px] border border-white/20 bg-[#191538] ring-1 ring-[#7C3AED]/20">
              {/* 1. Uygulama Üst Çubuğu (TopHeader Simülasyonu) */}
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-3 py-2 text-white sm:px-4 sm:py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#e06d53]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="ml-1.5 truncate text-xs font-bold tracking-tight text-slate-100 sm:text-sm">
                    Banimora Stüdyo — Doğrusal Fonksiyonlar Dersi
                  </span>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <span className="hidden rounded-md bg-[#7C3AED]/25 px-2 py-0.5 text-[10px] font-semibold text-[#C4B5FD] border border-[#7C3AED]/40 sm:inline-block">
                    Sahne 1 / 3
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#e06d53] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#d15b41] cursor-pointer"
                    title={isPlaying ? 'Önizlemeyi Duraklat' : 'Önizlemeyi Oynat'}
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3 w-3 fill-white" />
                        <span>Duraklat</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 fill-white" />
                        <span>Oynat</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 2. Orta Tasarım Çalışma Alanı (Sol Kütüphane + Orta Sahne + Sağ Denetçi) */}
              <div className="grid grid-cols-1 md:grid-cols-12 bg-slate-100">
                {/* Sol Kütüphane İkon Şeridi (Masaüstünde görünür) */}
                <div className="hidden md:col-span-2 md:flex flex-col items-center justify-between border-r border-slate-200 bg-white py-3 px-1.5">
                  <div className="flex flex-col items-center gap-2 w-full">
                    {[
                      { icon: Users, label: 'Karakter', active: true },
                      { icon: Shapes, label: 'Nesneler', active: false },
                      { icon: Layers, label: 'Grafikler', active: false },
                      { icon: Type, label: 'Metin', active: false },
                      { icon: Volume2, label: 'Sesler', active: false },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.label}
                          className={`flex w-full flex-col items-center justify-center rounded-xl py-2 text-[10px] font-bold transition ${
                            item.active
                              ? 'bg-gradient-to-br from-violet-600 to-[#e06d53] text-white shadow-xs'
                              : 'text-slate-500'
                          }`}
                        >
                          <Icon className="h-4 w-4 mb-0.5" />
                          <span>{item.label}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-lg bg-violet-50 px-2 py-1 text-center text-[9px] font-bold text-violet-700 border border-violet-200">
                    16:9 HD Sahne
                  </div>
                </div>

                {/* Orta Sahne Tuvali: Elvan Öğretmen + Ders Tahtası */}
                <div className="md:col-span-7 px-2.5 pb-2.5 pt-6 sm:px-3.5 sm:pb-3.5 sm:pt-7 flex flex-col justify-center">
                  <div className="relative">
                    {/* Elvan Öğretmen Konuşma Balonu (Karakterin Başının Üstünde) */}
                    <div className="absolute left-2 -top-5 z-20 max-w-[215px] rounded-xl border border-[#e06d53]/40 bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur-xs sm:left-3 sm:-top-6 sm:max-w-[245px]">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#c8563d]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#e06d53] animate-ping" />
                        <span>Elvan Öğretmen</span>
                      </div>
                      <p className="mt-0.5 text-[10px] font-medium leading-snug text-slate-700 sm:text-[10.5px]">
                        {activePoseItem.speech}
                      </p>
                    </div>

                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200/90 bg-gradient-to-b from-[#fdf8f6] via-white to-violet-50/60 shadow-inner">
                    {/* Sınıf Arka Plan Dekoru & Akıllı Tahta */}
                    <svg
                      viewBox="0 0 420 262"
                      className="absolute inset-0 h-full w-full select-none"
                      aria-hidden="true"
                    >
                      {/* Sınıf Zemin Çizgisi ve Halı */}
                      <rect x="0" y="216" width="420" height="46" fill="#f3eef8" />
                      <line
                        x1="0"
                        y1="216"
                        x2="420"
                        y2="216"
                        stroke="#d8cce8"
                        strokeWidth="2"
                      />
                      <ellipse
                        cx="120"
                        cy="234"
                        rx="68"
                        ry="10"
                        fill="#e06d53"
                        opacity="0.16"
                      />

                      {/* Etkileşimli Akıllı Ders Tahtası (Sağ Taraf) */}
                      <g transform="translate(186, 26)">
                        <rect
                          x="0"
                          y="0"
                          width="212"
                          height="136"
                          rx="10"
                          fill="#ffffff"
                          stroke="#7c3aed"
                          strokeWidth="2.5"
                        />
                        {/* Tahta Üst Başlığı */}
                        <rect
                          x="0"
                          y="0"
                          width="212"
                          height="24"
                          rx="8"
                          fill="#4f46e5"
                        />
                        <circle cx="14" cy="12" r="3.5" fill="#e06d53" />
                        <circle cx="25" cy="12" r="3.5" fill="#fbbf24" />
                        <text
                          x="38"
                          y="15.5"
                          fontSize="9.5"
                          fontWeight="700"
                          fill="#ffffff"
                        >
                          Doğrusal Fonksiyon: y = 2x + 4
                        </text>

                        {/* Koordinat Ekseni ve Canlı Grafik */}
                        <line
                          x1="24"
                          y1="114"
                          x2="122"
                          y2="114"
                          stroke="#94a3b8"
                          strokeWidth="1.6"
                        />
                        <line
                          x1="24"
                          y1="38"
                          x2="24"
                          y2="114"
                          stroke="#94a3b8"
                          strokeWidth="1.6"
                        />
                        {/* Izgara çizgileri */}
                        <line
                          x1="24"
                          y1="88"
                          x2="122"
                          y2="88"
                          stroke="#e2e8f0"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        <line
                          x1="24"
                          y1="62"
                          x2="122"
                          y2="62"
                          stroke="#e2e8f0"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        {/* Sütunlar */}
                        <rect
                          x="38"
                          y="88"
                          width="14"
                          height="26"
                          rx="3"
                          fill="#c4b5fd"
                        />
                        <rect
                          x="64"
                          y="68"
                          width="14"
                          height="46"
                          rx="3"
                          fill="#8b5cf6"
                        />
                        <rect
                          x="90"
                          y="46"
                          width="14"
                          height="68"
                          rx="3"
                          fill="#e06d53"
                        />
                        {/* Doğrusal Eğim Çizgisi */}
                        <path
                          d="M 32 102 L 60 80 L 88 58 L 112 40"
                          fill="none"
                          stroke="#e06d53"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        <circle cx="60" cy="80" r="3.5" fill="#4f46e5" />
                        <circle cx="88" cy="58" r="3.5" fill="#4f46e5" />
                        <circle cx="112" cy="40" r="4.5" fill="#e06d53" />

                        {/* Sağ Bilgi Kartı */}
                        <rect
                          x="132"
                          y="38"
                          width="68"
                          height="34"
                          rx="6"
                          fill="#fdf2ef"
                          stroke="#f5c2b6"
                          strokeWidth="1.2"
                        />
                        <text
                          x="166"
                          y="52"
                          textAnchor="middle"
                          fontSize="8"
                          fontWeight="700"
                          fill="#9c3b26"
                        >
                          Eğim (m) = 2
                        </text>
                        <text
                          x="166"
                          y="64"
                          textAnchor="middle"
                          fontSize="7.5"
                          fontWeight="600"
                          fill="#e06d53"
                        >
                          Sabit = +4
                        </text>

                        <rect
                          x="132"
                          y="80"
                          width="68"
                          height="34"
                          rx="6"
                          fill="#f5f3ff"
                          stroke="#ddd6fe"
                          strokeWidth="1.2"
                        />
                        <text
                          x="166"
                          y="95"
                          textAnchor="middle"
                          fontSize="8"
                          fontWeight="700"
                          fill="#5b21b6"
                        >
                          Soru Noktası
                        </text>
                        <text
                          x="166"
                          y="106"
                          textAnchor="middle"
                          fontSize="7.5"
                          fontWeight="600"
                          fill="#7c3aed"
                        >
                          00:08&apos;de Açılır
                        </text>
                      </g>
                    </svg>

                    {/* Gerçek ArticulatedCharacterRig ile Hareket Eden Elvan Öğretmen */}
                    <div className="absolute bottom-1 left-2 z-10 h-[75%] w-[44%] sm:left-4">
                      {/* Seçili Karakter Çerçevesi (Tasarım Ekranı Hissi) */}
                      <div className="pointer-events-none absolute inset-x-3 inset-y-2 rounded-xl border border-dashed border-[#e06d53]/60 bg-[#e06d53]/[0.02]">
                        <span className="absolute -top-2 left-2 rounded bg-[#e06d53] px-1.5 py-0.2 text-[8.5px] font-bold text-white shadow-2xs">
                          Elvan Öğretmen • {activePoseItem.label}
                        </span>
                        <span className="absolute -left-1 -top-1 h-2 w-2 rounded-full border border-white bg-[#e06d53]" />
                        <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full border border-white bg-[#e06d53]" />
                        <span className="absolute -bottom-1 -left-1 h-2 w-2 rounded-full border border-white bg-[#e06d53]" />
                        <span className="absolute -bottom-1 -right-1 h-2 w-2 rounded-full border border-white bg-[#e06d53]" />
                      </div>

                      <div className="h-full w-full">
                        <ArticulatedCharacterRig
                          config={elvanConfig}
                          animTime={animTime}
                          assetId="char-pro-elvan"
                        />
                      </div>
                    </div>
                  </div>
                  </div>
                </div>

                {/* Sağ Denetçi Paneli (Canlı Hareket Seçici - Mobil ve Masaüstü Uyumlu) */}
                <div className="md:col-span-3 border-t md:border-t-0 md:border-l border-slate-200 bg-white p-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div>
                        <span className="text-[9.5px] font-extrabold tracking-wider text-[#e06d53] uppercase">
                          KARAKTER DENETÇİSİ
                        </span>
                        <h3 className="text-xs font-bold text-slate-900">
                          Elvan Öğretmen
                        </h3>
                      </div>
                      <span
                        className="h-4 w-4 rounded-full border border-slate-200 shadow-2xs"
                        style={{ backgroundColor: '#e06d53' }}
                        title="Elvan Öğretmen Süveter Teması (#e06d53)"
                      />
                    </div>

                    <p className="mt-2 text-[10px] font-semibold text-slate-500">
                      Hareketi Canlı Test Et:
                    </p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5 md:grid-cols-1">
                      {ELVAN_POSE_SEQUENCE.map((poseOpt, idx) => {
                        const isSelected = activePoseIndex === idx;
                        return (
                          <button
                            key={poseOpt.id}
                            type="button"
                            onClick={() => {
                              setManualPoseIndex(idx);
                              setIsPlaying(true);
                            }}
                            className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-bold transition cursor-pointer ${
                              isSelected
                                ? 'border-[#e06d53] bg-gradient-to-r from-[#e06d53] to-violet-600 text-white shadow-xs'
                                : 'border-slate-200 bg-slate-50/80 text-slate-700 hover:border-violet-300 hover:bg-violet-50/50'
                            }`}
                          >
                            <span className="truncate">{poseOpt.label}</span>
                            <span
                              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                isSelected ? 'bg-white' : 'bg-[#e06d53]'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-3 rounded-lg border border-violet-100 bg-violet-50/70 p-2">
                    <div className="flex items-center justify-between text-[10px] font-bold text-violet-900">
                      <span>Dudak Senkronu</span>
                      <span className="text-[#e06d53]">Aktif</span>
                    </div>
                    <div className="mt-1 flex items-center gap-0.5 h-2.5">
                      {[40, 85, 60, 95, 50, 80, 65, 90, 45, 75, 55, 85].map(
                        (h, i) => (
                          <span
                            key={i}
                            className="flex-1 rounded-full bg-gradient-to-t from-violet-600 to-[#e06d53] transition-all duration-300"
                            style={{
                              height: isPlaying
                                ? `${Math.max(25, ((h + Math.floor(animTime * 40 + i * 13)) % 100))}%`
                                : '30%',
                            }}
                          />
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Alt Zaman Çizelgesi (BottomTimeline Simülasyonu) */}
              <div className="border-t border-slate-200 bg-slate-900 px-3 py-2.5 text-slate-200 sm:px-4">
                <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-bold">Zaman Çizelgesi</span>
                    <span className="rounded bg-[#e06d53]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#ff9b85] border border-[#e06d53]/30">
                      {formattedTime} / 00:12.0
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setManualPoseIndex(null)}
                    className="text-[10px] font-semibold text-violet-300 hover:text-white transition cursor-pointer"
                  >
                    {manualPoseIndex !== null
                      ? 'Otomatik Döngüye Dön'
                      : 'Otomatik Senaryo Akışı'}
                  </button>
                </div>

                <div className="relative space-y-1.5 overflow-hidden rounded-lg bg-slate-800/90 p-2">
                  {/* Hareketli Playhead İmleci */}
                  <div
                    className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-[#e06d53] shadow-[0_0_8px_#e06d53]"
                    style={{
                      left: `calc(76px + (100% - 84px) * ${
                        playheadPercent / 100
                      })`,
                    }}
                  >
                    <div className=" -ml-1.5 h-2.5 w-3.5 rounded-b bg-[#e06d53]" />
                  </div>

                  {/* Kanal 1: Elvan Öğretmen Hareket */}
                  <div className="flex items-center gap-2">
                    <span className="w-16 shrink-0 truncate text-[10px] font-semibold text-slate-300">
                      Elvan Öğretmen
                    </span>
                    <div className="grid h-4 flex-1 grid-cols-4 gap-1 rounded bg-slate-900/80 p-0.5">
                      {ELVAN_POSE_SEQUENCE.map((p, idx) => (
                        <div
                          key={p.id}
                          className={`flex items-center justify-center rounded px-1 text-[8.5px] font-bold text-white truncate transition ${
                            activePoseIndex === idx
                              ? 'bg-[#e06d53]'
                              : 'bg-[#e06d53]/60'
                          }`}
                        >
                          {p.label}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Kanal 2: Akıllı Tahta & Grafik */}
                  <div className="flex items-center gap-2">
                    <span className="w-16 shrink-0 truncate text-[10px] font-semibold text-slate-300">
                      Ders Tahtası
                    </span>
                    <div className="h-3.5 flex-1 rounded bg-slate-900/80 p-0.5">
                      <div className="h-full w-5/6 rounded bg-gradient-to-r from-indigo-500 to-violet-500 px-2 text-[8px] font-bold text-white flex items-center">
                        Doğrusal Grafik Çizimi &amp; Soru Kartı
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 9. Alt Bölümdeki Üç Kart (İkon Solda, Metin Sağda, Alt Renkli Vurgu Çizgili) */}
        <section
          id="ozellikler"
          className="mt-12 grid scroll-mt-24 gap-5 sm:mt-14 md:grid-cols-3 lg:gap-6"
        >
          {/* Kart 1 — Yeni animasyon oluştur */}
          <div className="group relative flex items-start gap-4 overflow-hidden rounded-[20px] border border-[#E6E0F5] bg-[#FFFFFF] p-6 shadow-sm shadow-[#191538]/5 transition duration-200 hover:-translate-y-0.5 hover:border-[#C4B5FD] hover:shadow-md">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F3E8FF] text-[#7C3AED]">
              <Play className="h-5 w-5 fill-[#7C3AED] text-[#7C3AED] ml-0.5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-[19px] font-bold leading-snug text-[#191538]">
                Yeni animasyon oluştur
              </h2>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#525773]">
                Ücretsiz hesap açarak veya demoyu deneyerek Elvan Öğretmen ve diğer
                eğitim karakterleriyle ilk ders sahnenizi hemen hazırlayın.
              </p>
            </div>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]"
              style={{
                background: 'linear-gradient(90deg, #7C3AED 0%, #C4B5FD 100%)',
              }}
            />
          </div>

          {/* Kart 2 — Mevcut projelerine ulaş */}
          <div className="group relative flex items-start gap-4 overflow-hidden rounded-[20px] border border-[#E6E0F5] bg-[#FFFFFF] p-6 shadow-sm shadow-[#191538]/5 transition duration-200 hover:-translate-y-0.5 hover:border-[#FF6474]/50 hover:shadow-md">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0F2] text-[#FF6474]">
              <FolderOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-[19px] font-bold leading-snug text-[#191538]">
                Mevcut projelerine ulaş
              </h2>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#525773]">
                Hesabınıza giriş yaparak bulutta veya cihazınızda kaydettiğiniz
                tüm ders animasyonlarını tek ekrandan yönetin.
              </p>
            </div>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]"
              style={{
                background: 'linear-gradient(90deg, #FF6474 0%, #FF805C 100%)',
              }}
            />
          </div>

          {/* Kart 3 — Son çalışmalarına devam et */}
          <div className="group relative flex items-start gap-4 overflow-hidden rounded-[20px] border border-[#E6E0F5] bg-[#FFFFFF] p-6 shadow-sm shadow-[#191538]/5 transition duration-200 hover:-translate-y-0.5 hover:border-[#C4B5FD] hover:shadow-md">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F3E8FF] text-[#9333EA]">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-[19px] font-bold leading-snug text-[#191538]">
                Son çalışmalarına devam et
              </h2>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#525773]">
                Yarım kalan sahnelerinizi, zaman çizelgesi kurgunuzu ve etkileşimli
                sorularınızı kaldığınız yerden düzenlemeye devam edin.
              </p>
            </div>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]"
              style={{
                background: 'linear-gradient(90deg, #9333EA 0%, #C4B5FD 100%)',
              }}
            />
          </div>
        </section>
      </main>
    </div>
  );
};
