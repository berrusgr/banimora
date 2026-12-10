import type { FeatureGuideConfig, TourStepConfig, WhatsNewItem } from './types';

export const MAIN_TOUR_STEPS: TourStepConfig[] = [
  {
    id: 'welcome-overview',
    title: "Banimora'ya Hoş Geldin",
    description:
      'Banimora ile eğitsel animasyonlar, ders videoları ve görsel anlatımlar oluşturabilirsin. Stüdyonun sunduğu araçları birlikte keşfedelim.',
    icon: 'sparkles',
    placement: 'center',
  },
  {
    id: 'content-library',
    title: 'Zengin İçerik Kütüphanesi',
    description:
      'Hazır karakterleri, eğitsel nesneleri, matematik ve fen materyallerini, teknoloji çerçevelerini, canlı büyüteci ve 3D modelleri kullan. Kendi görsellerini, SVG dosyalarını ve videolarını da sahnene ekleyebilirsin.',
    icon: 'library',
    target: 'left-library-panel',
    placement: 'right',
    requiredPanel: 'left',
    requiredTab: 'objects',
    tip: 'Üstteki filtrelerden 3D Modeller veya Teknoloji & Çerçeveler alanına tek tıkla geçebilirsin.',
  },
  {
    id: 'learning-environment',
    title: 'Öğrenme Ortamını Oluştur',
    description:
      'Hazır sınıf, laboratuvar ve diğer arka planlarla öğrenme ortamını tasarla. Seslendirme ve müzik ekle; karakterlerini otomatik dudak senkronizasyonuyla konuştur.',
    icon: 'palette',
    target: 'left-library-panel',
    additionalTargets: ['left-tab-audio'],
    placement: 'right',
    requiredPanel: 'left',
    requiredTab: 'backgrounds',
    tip: 'Sesler sekmesinden seslendirme eklediğinde karakterin ağzı konuşmaya otomatik senkron olur.',
  },
  {
    id: 'stage-design',
    title: 'Sahneni Özgürce Tasarla',
    description:
      'Nesneleri sürükle, konumlandır, renklendir ve sahneni özgürce düzenle. Sağ tık menüsüyle görselleri kırpabilir ve katman sıralarını yönetebilirsin.',
    icon: 'stage',
    target: 'stage-canvas',
    placement: 'bottom',
    tip: 'Nesneleri seçtiğinde üstte açılan hızlı çubuktan renklerini ve opaklığını anında değiştirebilirsin.',
  },
  {
    id: 'right-design',
    title: 'Her Ayrıntıyı Özelleştir',
    description:
      'Nesnelerin boyutunu, konumunu, ölçeğini ve açısını hassas şekilde düzenle. 3D modelleri farklı eksenlerde döndür, kamera hareketleriyle önemli ayrıntıları vurgula.',
    icon: 'sliders',
    target: 'right-inspector-panel',
    placement: 'left',
    requiredPanel: 'right',
    requiredTab: 'design',
    tip: 'Genişlik/yükseklik alanındaki kilit simgesi oranı koruyarak boyutlandırmanı sağlar.',
  },
  {
    id: 'right-animate',
    title: 'Sahneni Canlandır',
    description:
      'Karakterlerine hazır hareketler ve pozlar kazandır veya kemik sistemiyle kendi hareketlerini oluştur. Nesnelerine giriş, vurgulama ve çıkış animasyonları ekle.',
    icon: 'wand',
    target: 'right-inspector-panel',
    placement: 'left',
    requiredPanel: 'right',
    requiredTab: 'animate',
    tip: 'Hareket Stüdyosu ile karakterlerinin pozlarını ve kafa yönünü kliplere özel ayarlayabilirsin.',
  },
  {
    id: 'timeline-scenes',
    title: 'Zamanı ve Sahneleri Yönet',
    description:
      'Nesnelerin, karakter hareketlerinin, seslerin ve kamera hareketlerinin zamanlamasını düzenle. Yeni sahneler oluştur ve sahneler arasında geçiş efektleri kullan.',
    icon: 'timeline',
    target: 'timeline-panel',
    placement: 'top',
    requiredPanel: 'timeline',
    tip: 'Zaman çizelgesindeki klipleri sürükleyerek başlangıç ve sürelerini saniye hassasiyetinde ayarla.',
  },
  {
    id: 'preview-save',
    title: 'Önizle, Düzenle ve Kaydet',
    description:
      'Çalışmanı anlık olarak önizle, değişikliklerini geri al ve projeni kaydet. Bulut kayıt, Dashboard ve .banimora.json proje dosyası seçenekleriyle çalışmalarını yönet.',
    demoDescription:
      'Çalışmanı anlık olarak önizleyip düzenleyebilirsin. Bulut kayıt, Dashboard ve .banimora.json indirme özellikleri oturum açtığında aktif olur.',
    icon: 'save',
    target: 'header-playback-save',
    placement: 'bottom',
  },
  {
    id: 'export-video',
    title: 'Animasyonunu Videoya Dönüştür',
    description:
      "Hazırladığın animasyonları sesler, hareketli SVG'ler, 3D modeller ve diğer sahne bileşenleriyle birlikte MP4 videoya dönüştür. Eğitsel içeriklerini öğrencilerinle paylaş.",
    demoDescription:
      "Hazırladığın animasyonları sesler, hareketli SVG'ler ve 3D modellerle birlikte MP4 videoya dönüştürebilirsin. Video dışa aktarma özelliği ücretsiz oturum açtığında açılır.",
    icon: 'video',
    target: 'header-export-mp4',
    placement: 'bottom',
    ctaLabel: 'Hadi Başlayalım!',
  },
];

export const FEATURE_GUIDES: FeatureGuideConfig[] = [
  {
    id: 'guide-library',
    title: 'Karakterler ve Nesne Kütüphanesi',
    category: 'İçerik',
    keywords: ['karakter', 'nesne', 'kütüphane', 'svg', 'kalem', 'sandalye', 'fraktal'],
    step: {
      id: 'fg-library',
      title: 'Karakterler ve Nesne Kütüphanesi',
      description:
        'Sol panelden hazır karakterleri, eğitsel nesneleri, fraktalleri, sandalyeleri ve kalemleri sahneye sürükleyip bırakabilirsin.',
      icon: 'library',
      target: 'left-library-panel',
      placement: 'right',
      requiredPanel: 'left',
      requiredTab: 'objects',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-backgrounds',
    title: 'Arka Planlar',
    category: 'İçerik',
    keywords: ['arka plan', 'sınıf', 'laboratuvar', 'sahne'],
    step: {
      id: 'fg-backgrounds',
      title: 'Arka Planlar',
      description:
        'Hazır sınıf, fen laboratuvarı, bilişim atölyesi arka planlarını tek tıkla uygula veya kendi arka plan görselini yükle.',
      icon: 'palette',
      target: 'left-library-panel',
      placement: 'right',
      requiredPanel: 'left',
      requiredTab: 'backgrounds',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-audio',
    title: 'Seslendirme ve Dudak Senkronizasyonu',
    category: 'Ses',
    keywords: ['ses', 'müzik', 'dudak', 'konuşma', 'lip sync', 'mikrofon'],
    step: {
      id: 'fg-audio',
      title: 'Seslendirme ve Dudak Senkronizasyonu',
      description:
        'Sesler sekmesinden ses efekti, müzik veya kendi ses kaydını ekle. Karakterler konuşma sesine göre ağız hareketlerini otomatik senkronize eder.',
      icon: 'volume',
      target: 'left-library-panel',
      additionalTargets: ['left-tab-audio'],
      placement: 'right',
      requiredPanel: 'left',
      requiredTab: 'audio',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-stage-layers',
    title: 'Sahne Tasarımı ve Katmanlar',
    category: 'Sahne',
    keywords: ['sahne', 'katman', 'kırp', 'crop', 'renk', 'hızlı çubuk'],
    step: {
      id: 'fg-stage-layers',
      title: 'Sahne Tasarımı ve Katmanlar',
      description:
        'Nesneleri sahnede sürüklerken canlı X/Y koordinatlarını gör. Seçili nesnenin üstündeki renk daireleriyle rengini değiştir, sağ tıkla kırp veya katman sırasını ayarla.',
      icon: 'layers',
      target: 'stage-canvas',
      placement: 'bottom',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-bone-rig',
    title: 'Karakter Kemik Sistemi',
    category: 'Animasyon',
    keywords: ['kemik', 'rig', 'iskelet', 'eklem', 'karakter'],
    step: {
      id: 'fg-bone-rig',
      title: 'Karakter Kemik Sistemi (2D Rig)',
      description:
        'Karakter seçiliyken üst araç çubuğundan "2D İskelet (Rig)" modunu açarak kol, bacak ve baş eklemlerini fareyle tutup özgürce döndürebilirsin.',
      icon: 'bone',
      target: 'stage-canvas',
      placement: 'bottom',
      tip: 'Kemik açıları zaman çizelgesine anahtar kare (keyframe) olarak kaydedilebilir.',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-motion-studio',
    title: 'Poz ve Hareket Stüdyosu',
    category: 'Animasyon',
    keywords: ['poz', 'hareket', 'animasyon', 'kafa yönü', 'yürüme'],
    step: {
      id: 'fg-motion-studio',
      title: 'Poz ve Hareket Stüdyosu',
      description:
        'Sağ paneldeki Animasyon sekmesinden karakterine hazır pozlar ve hareket klipleri ekle; her klibin hızını, tekrarını ve kafa yönünü bağımsız ayarla.',
      icon: 'wand',
      target: 'right-inspector-panel',
      placement: 'left',
      requiredPanel: 'right',
      requiredTab: 'animate',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-3d-models',
    title: '3D Modeller',
    category: 'İçerik',
    keywords: ['3d', 'glb', 'model', 'sandalye', 'döndürme', '360'],
    step: {
      id: 'fg-3d-models',
      title: '3D Modeller (.glb)',
      description:
        'Nesneler altındaki 3D Modeller filtresinden 3D modelleri sahnene ekle. Sağ panelden X/Y/Z açılarını ayarlayabilir ve 360° otomatik dönüş verebilirsin.',
      icon: 'box',
      target: 'left-library-panel',
      placement: 'right',
      requiredPanel: 'left',
      requiredTab: 'objects:3d-models',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-magnifier',
    title: 'Canlı Büyüteç',
    category: 'İçerik',
    keywords: ['büyüteç', 'yakınlaştır', '2.6x', 'mercek', 'zoom'],
    step: {
      id: 'fg-magnifier',
      title: 'Canlı Büyüteç (2.6x)',
      description:
        'Nesneler kütüphanesindeki Canlı Büyüteç nesnesini herhangi bir görselin, fraktalın veya yazının üstüne koyduğunda altındaki alanı gerçek zamanlı 2.6x büyütür.',
      icon: 'search',
      target: 'left-library-panel',
      placement: 'right',
      requiredPanel: 'left',
      requiredTab: 'objects',
      tip: 'Büyütece hareket yolu (Motion Path) vererek görsel üzerinde gezdirebilirsin.',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-tech-frames',
    title: 'Teknoloji Çerçeveleri',
    category: 'İçerik',
    keywords: ['çerçeve', 'laptop', 'telefon', 'tablet', 'monitör', 'tarayıcı', 'reels'],
    step: {
      id: 'fg-tech-frames',
      title: 'Teknoloji Çerçeveleri',
      description:
        'Laptop, telefon, tablet, monitör, web tarayıcısı ve video oynatıcı çerçevelerini şeffaf ekran alanlarıyla görsellerinin üzerine yerleştir.',
      icon: 'monitor',
      target: 'left-library-panel',
      placement: 'right',
      requiredPanel: 'left',
      requiredTab: 'objects:tech-frames',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-animated-svg',
    title: "Animasyonlu SVG'ler",
    category: 'İçerik',
    keywords: ['svg', 'hareketli', 'animasyonlu', 'smil', 'keyframes', 'yükle'],
    step: {
      id: 'fg-animated-svg',
      title: "Animasyonlu SVG'ler",
      description:
        'Dışarıdan yüklediğin SMIL veya CSS @keyframes içeren hareketli SVG dosyaları sahnede oynar ve MP4 dışa aktarımda kare kare eksiksiz işlenir.',
      icon: 'sparkles',
      target: 'left-library-panel',
      placement: 'right',
      requiredPanel: 'left',
      requiredTab: 'objects',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-camera',
    title: 'Kamera Hareketleri',
    category: 'Sahne',
    keywords: ['kamera', 'zoom', 'pan', 'yakınlaştırma'],
    step: {
      id: 'fg-camera',
      title: 'Kamera Hareketleri',
      description:
        'Üst çubuktan veya sağ panelden sahneye kamera ekleyerek belirli alanlara akıcı yakınlaştırma (zoom) ve kaydırma (pan) hareketleri oluşturabilirsin.',
      icon: 'camera',
      target: 'right-inspector-panel',
      placement: 'left',
      requiredPanel: 'right',
      requiredTab: 'design',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-timeline',
    title: 'Zaman Çizelgesi',
    category: 'Zamanlama',
    keywords: ['timeline', 'zaman', 'süre', 'klip', 'şerit'],
    step: {
      id: 'fg-timeline',
      title: 'Zaman Çizelgesi (Timeline)',
      description:
        'Her nesnenin, karakter hareket klibinin, sesin ve kameranın sahnedeki görünme aralığını şeritleri sürükleyerek ayarla.',
      icon: 'timeline',
      target: 'timeline-panel',
      placement: 'top',
      requiredPanel: 'timeline',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-scene-transitions',
    title: 'Sahne Geçişleri',
    category: 'Zamanlama',
    keywords: ['sahne', 'geçiş', 'fade', 'slide', 'dissolve'],
    step: {
      id: 'fg-scene-transitions',
      title: 'Sahneler ve Geçiş Efektleri',
      description:
        'Alt sahne şeridinden yeni sahneler ekleyebilir, sahne sırasını düzenleyebilir ve sağ panelden sahneler arası geçiş efekti seçebilirsin.',
      icon: 'film',
      target: 'timeline-panel',
      placement: 'top',
      requiredPanel: 'timeline',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-save-backup',
    title: 'Proje Kaydetme ve Yedekleme',
    category: 'Kayıt',
    keywords: ['kaydet', 'bulut', 'json', 'yedek', 'dashboard'],
    step: {
      id: 'fg-save-backup',
      title: 'Proje Kaydetme ve Yedekleme',
      description:
        'Projelerini buluta kaydedebilir, Dashboard üzerinden yönetebilir veya .banimora.json dosyası olarak bilgisayarına yedekleyebilirsin.',
      demoDescription:
        'Bulut kayıt, Dashboard ve .banimora.json yedekleme özellikleri oturum açtığında aktif olur.',
      icon: 'save',
      target: 'header-playback-save',
      placement: 'bottom',
      ctaLabel: 'Anladım',
    },
  },
  {
    id: 'guide-export-mp4',
    title: 'MP4 Video Dışa Aktarma',
    category: 'Çıktı',
    keywords: ['mp4', 'video', 'indir', 'export', 'dışa aktar'],
    step: {
      id: 'fg-export-mp4',
      title: 'MP4 Video Dışa Aktarma',
      description:
        "Tüm sahneleri sesler, hareketli SVG'ler, 3D modeller ve canlı büyüteçle birlikte tek tıkla 30/60 FPS MP4 video olarak indirebilirsin.",
      demoDescription:
        'MP4 video dışa aktarma özelliği ücretsiz hesapla giriş yaptığında açılır.',
      icon: 'video',
      target: 'header-export-mp4',
      placement: 'bottom',
      ctaLabel: 'Anladım',
    },
  },
];

export const WHATS_NEW_ITEMS: WhatsNewItem[] = [
  {
    id: 'wn-3d-models',
    title: '3D Modeller (.glb) Desteği',
    description:
      'Nesneler altında 3D Modeller alanı eklendi. X/Y/Z ekseninde açı ver ve 360° otomatik dönüşle MP4 videoya aktar.',
    version: 'Yeni',
    icon: 'box',
    featureGuideId: 'guide-3d-models',
  },
  {
    id: 'wn-color-palette',
    title: 'Hızlı Renk Daireleri & Palet',
    description:
      'Sahnedeki vektörel SVG ve şekil nesnelerini seçtiğinde üst çubukta açılan renkli dairelerden anında renklendir.',
    version: 'Yeni',
    icon: 'palette',
    featureGuideId: 'guide-stage-layers',
  },
  {
    id: 'wn-live-magnifier',
    title: 'Canlı Büyüteç (2.6x)',
    description:
      'Altındaki görseli, fraktalı veya metni gerçek zamanlı 2.6x büyüten mercek hem sahnede hem MP4 çıktısında çalışır.',
    version: 'Yeni',
    icon: 'search',
    featureGuideId: 'guide-magnifier',
  },
  {
    id: 'wn-crop-tool',
    title: 'Sağ Tık ile Nesne Kırpma (Crop)',
    description:
      'Herhangi bir görsele sağ tıklayıp Kırp seçeneğiyle kenar boşluklarını sahnede etkileşimli olarak kes.',
    version: 'Yeni',
    icon: 'layers',
    featureGuideId: 'guide-stage-layers',
  },
];

export const STUDIO_KEYBOARD_SHORTCUTS: Array<{ keys: string; label: string }> = [
  { keys: 'Space', label: 'Oynat / Duraklat' },
  { keys: 'Ctrl + Z', label: 'Geri Al' },
  { keys: 'Ctrl + Y / Shift + Z', label: 'Yinele' },
  { keys: 'Delete / Backspace', label: 'Seçili Nesneyi Sil' },
  { keys: 'Ok Tuşları', label: 'Seçili Nesneyi Hassas Kaydır' },
  { keys: 'Shift + Tıkla', label: 'Çoklu Nesne Seçimi' },
  { keys: 'Sağ Tık', label: 'Kırp, Aynala, Katman ve Sahne Menüsü' },
  { keys: 'Esc', label: 'Kırpma / Aktif Moddan Çık' },
];
