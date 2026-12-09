import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, MapPin, Menu, Search, User, X } from 'lucide-react';
import { formatDateTimeTR } from '../api.ts';
import type { PublicOverview } from '../types.ts';

interface LandingPageProps {
  overview: PublicOverview | null;
  onNavigateLogin: () => void;
}

const IMAGES = {
  hero: '/src/assets/images/hero_building_1796848583232.jpg',
  amenities: '/src/assets/images/amenities_facade_1796848582023.jpg',
  courtyard: '/src/assets/images/gallery_courtyard_1796848583240.jpg',
  parking: '/src/assets/images/gallery_parking_1796848583932.jpg',
  lobby: '/src/assets/images/login_architecture_1796848582167.jpg',
};

const AMENITIES = [
  {
    title: '7/24 GÜVENLİK',
    description: 'Ziyaretçi bildirim sistemi ve kontrollü bina giriş takibi ile kesintisiz güvenlik operasyonu.',
    highlighted: false,
  },
  {
    title: 'KAPALI OTOPARK',
    description: 'Canlı kuş bakışı doluluk haritası, düzenli sürüş koridorları ve ayrılmış misafir park cepleri.',
    highlighted: true,
  },
  {
    title: 'SOSYAL ALANLAR & BAHÇE',
    description: 'Peyzaj düzenlemeli ortak avlu, yürüyüş yolları ve komşuluk buluşmaları için dinlenme alanları.',
    highlighted: false,
  },
  {
    title: 'DİJİTAL SAKİN PORTALI',
    description: 'Aidat takibi, şeffaf gelir-gider özeti, arıza bildirimi ve anonim apartman anketleri tek yerde.',
    highlighted: false,
  },
];

const PORTAL_CAPABILITIES = [
  {
    title: 'AİDAT TAKİBİ',
    description: 'Yalnızca kendi dairenize ait aylık aidat ve ödeme geçmişinizi güvenle görüntüleyin.',
  },
  {
    title: 'CANLI OTOPARK',
    description: 'Kuş bakışı kroki üzerinden otopark boş ve dolu alanlarını anlık olarak takip edin.',
  },
  {
    title: 'ARIZA & TALEP',
    description: 'Bina veya daire arızalarını kategorize ederek yönetime iletin, yanıt notlarını izleyin.',
  },
  {
    title: 'GELİR-GİDER ŞEFFAFLIĞI',
    description: 'Aylık ve yıllık bina kasa özetini kategori toplamlarıyla şeffaf biçimde inceleyin.',
  },
  {
    title: 'KOMŞU ÖNERİLERİ',
    description: 'Güvenilir usta ve hizmet tavsiyelerini anonim olarak paylaşın ve keşfedin.',
  },
  {
    title: 'DUYURU & ANKETLER',
    description: 'Toplantı kararlarını okuyun ve daire başına 1 gizli oy hakkıyla anketlere katılın.',
  },
];

const GALLERY_ITEMS = [
  { src: IMAGES.hero, caption: 'MİMARİ DIŞ CEPHE' },
  { src: IMAGES.courtyard, caption: 'ORTAK BAHÇE & AVLU' },
  { src: IMAGES.parking, caption: 'KAPALI OTOPARK' },
  { src: IMAGES.lobby, caption: 'ANA GİRİŞ LOBİSİ' },
  { src: IMAGES.amenities, caption: 'BLOK GEOMETRİSİ' },
];

const RevealBlock: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal-section ${visible ? 'is-visible' : ''} ${className}`}>
      {children}
    </div>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({ overview, onNavigateLogin }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const buildingName = (overview?.buildingName || 'GÜNEŞ APARTMANI').toUpperCase();
  const nameWords = buildingName.split(' ');
  const heroLine1 = nameWords[0] || 'GÜNEŞ';
  const heroLine2 = nameWords.slice(1).join(' ') || 'APARTMANI';

  const stats = overview?.stats ?? {
    totalApartments: 48,
    totalParkingSpots: 60,
    totalBlocks: 2,
  };

  const publicAnnouncements = overview?.publicAnnouncements ?? [];

  const navLinks = [
    { href: '#ana-sayfa', label: 'ANA SAYFA' },
    { href: '#hakkimizda', label: 'HAKKIMIZDA' },
    { href: '#olanaklar', label: 'OLANAKLAR' },
    { href: '#galeri', label: 'GALERİ' },
    { href: '#duyurular', label: 'DUYURULAR' },
    { href: '#iletisim', label: 'İLETİŞİM' },
  ];

  const searchableItems = [
    ...AMENITIES.map((a) => ({ kind: 'OLANAK', title: a.title, text: a.description, href: '#olanaklar' })),
    ...PORTAL_CAPABILITIES.map((c) => ({ kind: 'PORTAL', title: c.title, text: c.description, href: '#portal-tanitim' })),
    ...publicAnnouncements.map((d) => ({ kind: 'DUYURU', title: d.title.toUpperCase(), text: d.content, href: '#duyurular' })),
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSearch = normalizedQuery
    ? searchableItems.filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.text.toLowerCase().includes(normalizedQuery)
      )
    : [];

  return (
    <div className="min-h-screen bg-[#F2F2F2] text-[#111111]">
      {/* 2. ÜST MENÜ (NAVBAR) */}
      <header className="sticky top-0 z-40 bg-[#F2F2F2]/90 backdrop-blur-md border-b border-[#E2E4E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-6">
          {/* Sol: Minimal çatı/ev ikonu + Site Adı */}
          <a
            href="#ana-sayfa"
            className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 group focus:outline-none"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="text-[#111111]"
            >
              <path
                d="M3 13L14 4L25 13"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M6.5 11V24H21.5V11"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="14" cy="17.5" r="2" fill="#4FA8DC" />
            </svg>
            <span className="font-display text-sm sm:text-base font-bold tracking-[0.08em] uppercase text-[#111111]">
              {buildingName}
            </span>
          </a>

          {/* Orta: Küçük büyük harf menü linkleri ve mavi nokta ayırıcılar */}
          <nav aria-label="Ana menü" className="hidden lg:flex items-center gap-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
            {navLinks.map((link, idx) => (
              <React.Fragment key={link.href}>
                {idx > 0 && <span className="w-1 h-1 rounded-full bg-[#4FA8DC]" aria-hidden="true" />}
                <a
                  href={link.href}
                  className="text-[#111111] hover:text-[#4FA8DC] transition-colors whitespace-nowrap shrink-0 py-1"
                >
                  {link.label}
                </a>
              </React.Fragment>
            ))}
          </nav>

          {/* Sağ: Siyah yuvarlak arama ikonu + Hap GİRİŞ YAP butonu */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Site içi arama"
              className="w-10 h-10 rounded-full bg-[#111111] text-white hover:bg-neutral-800 flex items-center justify-center transition-colors shrink-0"
            >
              {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onNavigateLogin}
              className="theme-pill-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase border border-[#111111] bg-white text-[#111111] hover:bg-[#111111] hover:text-white whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>GİRİŞ YAP</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Mobil menüyü aç"
              className="lg:hidden w-10 h-10 rounded-full border border-[#111111] bg-white text-[#111111] flex items-center justify-center shrink-0"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Arama Çubuğu Paneli */}
        {searchOpen && (
          <div className="border-t border-[#E2E4E7] bg-white px-4 sm:px-6 lg:px-10 py-5">
            <div className="max-w-3xl mx-auto space-y-3">
              <div className="flex items-center gap-3">
                <Search className="w-4 h-4 text-[#8E9BAA]" aria-hidden="true" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Duyuru, olanak veya portal özelliği ara..."
                  className="w-full py-2 text-sm bg-transparent border-b border-[#E2E4E7] focus:outline-none focus:border-[#111111]"
                />
              </div>
              {normalizedQuery && (
                <div className="space-y-2 pt-2">
                  {filteredSearch.length === 0 ? (
                    <p className="text-xs uppercase tracking-[0.12em] text-[#8E9BAA]">
                      Eşleşen sonuç bulunamadı.
                    </p>
                  ) : (
                    filteredSearch.slice(0, 5).map((item, idx) => (
                      <a
                        key={idx}
                        href={item.href}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between gap-4 p-3 rounded-xl hover:bg-[#F5F5F5] transition-colors"
                      >
                        <div>
                          <span className="text-[10px] font-semibold tracking-[0.14em] text-[#4FA8DC] uppercase">
                            {item.kind}
                          </span>
                          <div className="text-xs font-bold tracking-[0.06em] uppercase text-[#111111]">
                            {item.title}
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#4FA8DC] shrink-0" />
                      </a>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobil Hamburger Menü */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobil menü"
            className="lg:hidden border-t border-[#E2E4E7] bg-white px-6 py-5 flex flex-col gap-3"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs font-semibold tracking-[0.14em] uppercase text-[#111111] py-2 border-b border-[#F2F2F2]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-24 sm:space-y-32 pb-24">
        {/* 1. HERO BÖLÜMÜ */}
        <section id="ana-sayfa" className="pt-10 sm:pt-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            {/* Sol: Hap etiket ve kısa tanıtım */}
            <div className="lg:col-span-4 space-y-4">
              <span className="inline-block px-4 py-1.5 rounded-full border border-[#111111] text-[11px] font-semibold tracking-[0.14em] uppercase bg-white text-[#111111]">
                HUZURLU YAŞAMIN ADRESİ
              </span>
              <p className="text-xs uppercase tracking-[0.12em] text-[#8E9BAA] leading-relaxed max-w-sm">
                MİMARİ ESTETİK, ŞEFFAF YÖNETİM VE GÜVENLİ TOPLULUK YAŞAMI TEK ÇATI ALTINDA.
              </p>
            </div>

            {/* Sağ Üst: İstatistikler */}
            <div className="lg:col-span-8 flex flex-wrap lg:justify-end gap-8 sm:gap-12">
              <div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111] tabular-nums">
                  {stats.totalApartments} DAİRE
                </div>
                <div className="kicker-caps text-[#8E9BAA]">YAŞAM ALANI</div>
              </div>
              <div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111] tabular-nums">
                  {stats.totalParkingSpots} OTOPARK
                </div>
                <div className="kicker-caps text-[#8E9BAA]">KAPALI ALAN</div>
              </div>
              <div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111] tabular-nums">
                  {stats.totalBlocks} BLOK
                </div>
                <div className="kicker-caps text-[#8E9BAA]">MİMARİ YAPI</div>
              </div>
            </div>
          </div>

          {/* Çok büyük iki satırlı başlık + hafifçe üst üste binen yuvarlak köşeli bina görseli */}
          <div className="mt-8 sm:mt-10 relative">
            <h1 className="font-display text-[clamp(2.5rem,7.2vw,6.25rem)] font-bold uppercase leading-[0.95] tracking-[-0.02em] relative z-10 select-none">
              <span className="block text-[#111111]">{heroLine1}</span>
              <span className="block text-[#8E9BAA]">{heroLine2}</span>
            </h1>

            <div className="-mt-4 sm:-mt-8 lg:-mt-12 relative rounded-[20px] overflow-hidden border border-[#E2E4E7] bg-neutral-200 aspect-[16/9] max-h-[560px] w-full">
              <img
                src={IMAGES.hero}
                alt={`${buildingName} dış cephe mimarisi`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover grayscale contrast-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent"
              />
              <div className="absolute bottom-5 left-5 sm:bottom-8 sm:left-8 right-5 flex flex-wrap items-end justify-between gap-4">
                <p className="text-xs sm:text-sm font-semibold tracking-[0.16em] uppercase text-white">
                  MODERN YAŞAM, GÜVENLİ YUVA
                </p>
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="theme-pill-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase bg-white text-[#111111] hover:bg-[#111111] hover:text-white"
                >
                  <span>SAKİN PORTALI</span>
                  <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. MANİFESTO */}
        <RevealBlock>
          <section id="hakkimizda" className="max-w-5xl mx-auto text-center py-4 sm:py-8 space-y-6">
            <p className="kicker-caps text-[#8E9BAA]">MİMARİ VE YÖNETİM VİZYONU</p>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold uppercase leading-[1.15] tracking-[-0.01em]">
              <span className="text-[#111111]">MODERN BİR YAŞAM ALANI, </span>
              <span className="text-[#8E9BAA]">
                {buildingName} DİJİTAL YÖNETİMİ VE GÜÇLÜ KOMŞULUK İLİŞKİLERİNİ BİR ARAYA GETİRİR
              </span>
            </h2>
          </section>
        </RevealBlock>

        {/* 3. OLANAKLAR */}
        <RevealBlock>
          <section id="olanaklar" className="space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="kicker-caps text-[#8E9BAA]">BİNA STANDARTLARI</p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase leading-tight mt-2">
                  <span className="text-[#111111]">YAŞAM </span>
                  <span className="text-[#8E9BAA]">OLANAKLARI</span>
                </h2>
              </div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#8E9BAA] max-w-xs">
                GÜVENLİK, KONFOR VE ŞEFFAF DİJİTAL TAKİP BİR ARADA.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Sol: Alt alta 4 kart (2. kart siyah vurgulu) */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-4">
                {AMENITIES.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={onNavigateLogin}
                    className={`group text-left rounded-[20px] p-6 sm:p-7 border transition-all duration-200 flex flex-col justify-between gap-4 ${
                      item.highlighted
                        ? 'bg-[#111111] border-[#111111] text-white hover:bg-neutral-900'
                        : 'bg-white border-[#E2E4E7] text-[#111111] hover:border-[#111111]'
                    }`}
                  >
                    <div className="space-y-2">
                      <h3 className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide">
                        {item.title}
                      </h3>
                      <p
                        className={`text-xs uppercase tracking-[0.1em] leading-relaxed ${
                          item.highlighted ? 'text-neutral-300' : 'text-[#8E9BAA]'
                        }`}
                      >
                        {item.description}
                      </p>
                    </div>
                    <div className="flex justify-end">
                      <ArrowUpRight
                        className="w-5 h-5 text-[#4FA8DC] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                ))}
              </div>

              {/* Sağ: Büyük siyah-beyaz mimari fotoğraf */}
              <div className="lg:col-span-6 rounded-[20px] overflow-hidden border border-[#E2E4E7] bg-neutral-200 min-h-[380px] lg:h-full">
                <img
                  src={IMAGES.amenities}
                  alt="Mimari avlu ve cephe detayı"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover grayscale contrast-110"
                />
              </div>
            </div>
          </section>
        </RevealBlock>

        {/* 4. SAKİN PORTALI TANITIMI */}
        <RevealBlock>
          <section id="portal-tanitim" className="space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <p className="kicker-caps text-[#8E9BAA]">KAPALI SİTE SİSTEMİ</p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase leading-tight mt-2">
                  <span className="text-[#111111]">NEDEN </span>
                  <span className="text-[#8E9BAA]">{buildingName}?</span>
                </h2>
              </div>

              <button
                type="button"
                onClick={onNavigateLogin}
                className="theme-pill-btn inline-flex items-center gap-2.5 px-6 py-3.5 text-xs font-semibold tracking-[0.14em] uppercase bg-[#111111] text-white hover:bg-neutral-800 self-start md:self-auto"
              >
                <span>PORTALA GİRİŞ YAP</span>
                <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {PORTAL_CAPABILITIES.map((cap) => (
                <div
                  key={cap.title}
                  className="theme-card p-6 sm:p-7 flex flex-col justify-between gap-6 hover:border-[#111111] transition-colors"
                >
                  <div className="space-y-3">
                    <h3 className="font-display text-lg font-bold uppercase text-[#111111]">{cap.title}</h3>
                    <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA] leading-relaxed">
                      {cap.description}
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <ArrowUpRight className="w-5 h-5 text-[#4FA8DC]" aria-hidden="true" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </RevealBlock>

        {/* 5. GALERİ */}
        <RevealBlock>
          <section id="galeri" className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="kicker-caps text-[#8E9BAA]">MİMARİ SEÇKİ</p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase leading-tight mt-2">
                  <span className="text-[#111111]">MEKAN </span>
                  <span className="text-[#8E9BAA]">GALERİSİ</span>
                </h2>
              </div>
              <span className="text-xs uppercase tracking-[0.12em] text-[#8E9BAA]">
                YATAY KAYDIRARAK İNCELEYİN →
              </span>
            </div>

            <div className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory">
              {GALLERY_ITEMS.map((item) => (
                <figure
                  key={item.caption}
                  className="snap-start shrink-0 w-[280px] sm:w-[360px] rounded-[20px] overflow-hidden bg-white border border-[#E2E4E7]"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-neutral-200">
                    <img
                      src={item.src}
                      alt={item.caption}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover grayscale contrast-105 hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <figcaption className="px-5 py-4 flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-[0.12em] uppercase text-[#111111]">
                      {item.caption}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        </RevealBlock>

        {/* 6. SON DUYURULAR (Yönetici herkese açık işaretlediyse) */}
        <RevealBlock>
          <section id="duyurular" className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="kicker-caps text-[#8E9BAA]">BİLGİLENDİRME PANOSU</p>
                <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase leading-tight mt-2">
                  <span className="text-[#111111]">SON </span>
                  <span className="text-[#8E9BAA]">DUYURULAR</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={onNavigateLogin}
                className="theme-pill-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase border border-[#111111] bg-white hover:bg-[#111111] hover:text-white self-start sm:self-auto"
              >
                <span>TÜMÜ İÇİN GİRİŞ YAP</span>
                <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
              </button>
            </div>

            {publicAnnouncements.length === 0 ? (
              <div className="theme-card p-8 text-center">
                <p className="text-xs uppercase tracking-[0.12em] text-[#8E9BAA]">
                  HERKESE AÇIK DUYURU BULUNMAMAKTADIR. DAİRE İÇİ DUYURULAR İÇİN PORTALA GİRİŞ YAPINIZ.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {publicAnnouncements.map((item) => (
                  <article
                    key={item.id}
                    className="theme-card p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-[#111111] transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.12em] uppercase text-[#8E9BAA]">
                        <span>{item.category}</span>
                        <time className="font-mono-tabular">{formatDateTimeTR(item.createdAt)}</time>
                      </div>
                      <h3 className="font-display text-lg font-bold uppercase text-[#111111] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs uppercase tracking-[0.08em] text-[#3F4750] leading-relaxed">
                        {item.content}
                      </p>
                    </div>
                    <div className="flex justify-end">
                      <ArrowUpRight className="w-5 h-5 text-[#4FA8DC]" aria-hidden="true" />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </RevealBlock>

        {/* 7. KONUM & İLETİŞİM */}
        <RevealBlock>
          <section id="iletisim" className="space-y-8">
            <div>
              <p className="kicker-caps text-[#8E9BAA]">ULAŞIM VE YÖNETİM</p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase leading-tight mt-2">
                <span className="text-[#111111]">KONUM &amp; </span>
                <span className="text-[#8E9BAA]">İLETİŞİM</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Harita Alanı */}
              <div className="lg:col-span-7 theme-card p-6 sm:p-8 flex flex-col justify-between gap-6 bg-white">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#111111]">
                    <MapPin className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
                    <span>BİNA KONUMU</span>
                  </span>
                  <span className="font-mono-tabular text-xs text-[#8E9BAA]">39.9032° N · 32.8597° E</span>
                </div>

                {/* Minimal Mimari Harita Çizimi */}
                <div className="relative rounded-2xl border border-[#E2E4E7] bg-[#F5F5F5] h-56 overflow-hidden flex items-center justify-center">
                  <svg viewBox="0 0 600 220" className="w-full h-full" aria-hidden="true">
                    <path d="M0 60 H600 M0 150 H600 M140 0 V220 M310 0 V220 M470 0 V220" stroke="#D8DCE0" strokeWidth="2" />
                    <path d="M0 110 L600 95" stroke="#111111" strokeWidth="3" strokeDasharray="8 6" />
                    <rect x="275" y="75" width="70" height="55" rx="8" fill="#111111" />
                    <circle cx="310" cy="102" r="7" fill="#4FA8DC" />
                  </svg>
                  <div className="absolute bottom-3 left-3 bg-white/95 border border-[#E2E4E7] rounded-full px-4 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#111111]">
                    {overview?.buildingAddress || 'ÇANKAYA MAH. 1420. SOKAK NO: 12, ANKARA'}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
                    {overview?.buildingAddress || 'Çankaya Mah. 1420. Sokak No: 12, Ankara'}
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateLogin}
                    className="theme-pill-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase border border-[#111111] hover:bg-[#111111] hover:text-white"
                  >
                    <span>ZİYARETÇİ BİLDİRİMİ</span>
                    <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
                  </button>
                </div>
              </div>

              {/* Yönetici İletişim Kartı */}
              <div className="lg:col-span-5 theme-card p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[#111111] text-white border-[#111111]">
                <div className="space-y-4">
                  <p className="kicker-caps text-[#8E9BAA]">YÖNETİM İLETİŞİMİ</p>
                  {overview?.managerContact ? (
                    <div className="space-y-4">
                      <div>
                        <div className="text-[11px] uppercase tracking-[0.12em] text-[#8E9BAA]">SORUMLU YÖNETİCİ</div>
                        <div className="font-display text-xl font-bold mt-1">
                          {overview.managerContact.displayName}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] uppercase tracking-[0.12em] text-[#8E9BAA]">İLETİŞİM KANALI</div>
                        <div className="text-sm font-mono-tabular mt-1 text-white">
                          {overview.managerContact.contactChannel}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] uppercase tracking-[0.12em] text-[#8E9BAA]">GÖRÜŞME SAATLERİ</div>
                        <div className="text-xs uppercase tracking-[0.1em] text-neutral-300 mt-1">
                          {overview.managerContact.officeHours}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs uppercase tracking-[0.12em] text-neutral-300 leading-relaxed">
                      YÖNETİCİ İLETİŞİM BİLGİLERİ YALNIZCA KAYITLI SAKİNLERE PORTAL İÇİNDEN PAYLAŞILMAKTADIR.
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-neutral-800 flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.12em] text-[#8E9BAA]">
                    KAPALI SAKİN PORTALI
                  </span>
                  <button
                    type="button"
                    onClick={onNavigateLogin}
                    className="theme-pill-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase bg-white text-[#111111] hover:bg-neutral-200"
                  >
                    <span>GİRİŞ YAP</span>
                    <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </RevealBlock>
      </main>

      {/* 8. FOOTER */}
      <footer className="bg-[#EAEAEA] border-t border-[#E2E4E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-[#111111]">
              {buildingName}
            </h2>
            <div className="flex flex-wrap gap-5 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#111111]">
              {navLinks.map((link) => (
                <a key={link.href} href={link.href} className="hover:text-[#4FA8DC] transition-colors">
                  {link.label}
                </a>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-neutral-300 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] uppercase tracking-[0.12em] text-[#8E9BAA]">
            <span>© {new Date().getFullYear()} {buildingName} YÖNETİMİ · TÜM HAKLARI SAKLIDIR</span>
            <span>KVKK VERİ MİNİMİZASYONU İLKESİYLE KORUNMAKTADIR</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
