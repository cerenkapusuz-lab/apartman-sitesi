import React, { useState } from 'react';
import { ArrowLeft, ArrowUpRight, KeyRound, Lock, Mail, ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react';
import { apiFetch } from '../api.ts';
import type { AuthUser } from '../types.ts';

interface LoginViewProps {
  buildingName?: string;
  onLoginSuccess: (token: string, user: AuthUser) => void;
  onBackHome: () => void;
}

const LOGIN_IMAGE = '/src/assets/images/login_architecture_1796848582167.jpg';

const SEED_ACCOUNTS = [
  {
    tab: 'resident' as const,
    roleLabel: 'Sakin · Daire 1',
    email: 'daire1@gunesapartmani.local',
    detail: 'Yalnızca Daire 1 verileri ve ortak alanlar',
  },
  {
    tab: 'resident' as const,
    roleLabel: 'Sakin · Daire 4',
    email: 'daire4@gunesapartmani.local',
    detail: 'Yalnızca Daire 4 verileri ve ortak alanlar',
  },
  {
    tab: 'admin' as const,
    roleLabel: 'Yönetici',
    email: 'yonetici@gunesapartmani.local',
    detail: 'Tüm yönetim yetkileri',
  },
  {
    tab: 'admin' as const,
    roleLabel: 'Güvenlik Görevlisi',
    email: 'guvenlik@gunesapartmani.local',
    detail: 'Otopark kroki & günlük misafir takibi',
  },
];

export const LoginView: React.FC<LoginViewProps> = ({
  buildingName = 'GÜNEŞ APARTMANI',
  onLoginSuccess,
  onBackHome,
}) => {
  const [loginTab, setLoginTab] = useState<'resident' | 'admin'>('resident');
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [showSeedHelp, setShowSeedHelp] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const data = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, rememberMe }),
      });
      onLoginSuccess(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Giriş yapılamadı.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const data = await apiFetch<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail }),
      });
      setInfoMessage(data.message);
      setForgotEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Talep gönderilemedi.');
    } finally {
      setLoading(false);
    }
  };

  const fillSeedAccount = (seedEmail: string, tab: 'resident' | 'admin') => {
    setMode('login');
    setLoginTab(tab);
    setEmail(seedEmail);
    setPassword('Gunes2026!');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F2F2F2] text-[#111111] flex flex-col justify-between p-4 sm:p-6 lg:p-10">
      {/* Üst Ana Sayfa Dönüş Bağlantısı */}
      <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-4 pb-6">
        <button
          type="button"
          onClick={onBackHome}
          className="theme-pill-btn inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold tracking-[0.14em] uppercase border border-[#111111] bg-white hover:bg-[#111111] hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>ANA SAYFA</span>
        </button>

        <span className="font-display text-xs sm:text-sm font-bold tracking-[0.1em] uppercase text-[#111111]">
          {buildingName}
        </span>
      </div>

      {/* İkiye Bölünmüş Ana Giriş Alanı */}
      <div className="max-w-7xl mx-auto w-full flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Sol: Büyük Yuvarlak Köşeli Bina Fotoğrafı ve HOŞ GELDİNİZ Başlığı */}
        <div className="lg:col-span-6 relative rounded-[20px] overflow-hidden border border-[#E2E4E7] min-h-[280px] lg:min-h-[600px] bg-neutral-200">
          <img
            src={LOGIN_IMAGE}
            alt="Apartman giriş lobisi mimarisi"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover grayscale contrast-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15"
          />
          <div className="absolute inset-x-6 bottom-6 sm:inset-x-10 sm:bottom-10 space-y-3 text-white">
            <span className="inline-block px-4 py-1 rounded-full border border-white/50 text-[11px] font-semibold tracking-[0.14em] uppercase">
              KAPALI SAKİN &amp; YÖNETİM PORTALI
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase leading-[1.02]">
              <span className="block text-white">HOŞ</span>
              <span className="block text-neutral-300">GELDİNİZ</span>
            </h1>
            <p className="text-xs uppercase tracking-[0.12em] text-neutral-200 max-w-md leading-relaxed">
              YALNIZCA YÖNETİCİ TARAFINDAN TANIMLANAN SAKİNLER VE GÖREVLİ PERSONEL GİRİŞ YAPABİLİR.
            </p>
          </div>
        </div>

        {/* Sağ: Sade Beyaz Giriş Kartı */}
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <div className="theme-card p-6 sm:p-10 space-y-7 bg-white">
            {/* Hap Sekmeler: SAKİN GİRİŞİ | YÖNETİCİ GİRİŞİ */}
            <div role="tablist" aria-label="Giriş türü" className="grid grid-cols-2 gap-3">
              <button
                type="button"
                role="tab"
                aria-selected={loginTab === 'resident'}
                onClick={() => {
                  setLoginTab('resident');
                  setMode('login');
                  setError('');
                }}
                className={`theme-pill-btn min-h-[48px] px-4 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase border ${
                  loginTab === 'resident'
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#111111] border-[#111111] hover:bg-[#F5F5F5]'
                }`}
              >
                SAKİN GİRİŞİ
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={loginTab === 'admin'}
                onClick={() => {
                  setLoginTab('admin');
                  setMode('login');
                  setError('');
                }}
                className={`theme-pill-btn min-h-[48px] px-4 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase border ${
                  loginTab === 'admin'
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#111111] border-[#111111] hover:bg-[#F5F5F5]'
                }`}
              >
                YÖNETİCİ GİRİŞİ
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-2">
                  <label htmlFor="login-email" className="block kicker-caps text-[#111111]">
                    E-POSTA ADRESİ
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#8E9BAA] absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={
                        loginTab === 'resident'
                          ? 'daire1@gunesapartmani.local'
                          : 'yonetici@gunesapartmani.local'
                      }
                      className="w-full min-h-[50px] pl-11 pr-4 py-3 text-base bg-white border border-[#E2E4E7] rounded-2xl text-[#111111] placeholder:text-[#8E9BAA] focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="login-password" className="block kicker-caps text-[#111111]">
                    ŞİFRE
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8E9BAA] absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="login-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Şifrenizi giriniz"
                      className="w-full min-h-[50px] pl-11 pr-4 py-3 text-base bg-white border border-[#E2E4E7] rounded-2xl text-[#111111] placeholder:text-[#8E9BAA] focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs uppercase tracking-[0.1em] text-[#3F4750]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-[#8E9BAA] text-[#111111]"
                    />
                    <span>BENİ HATIRLA</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setInfoMessage('');
                    }}
                    className="text-xs font-semibold tracking-[0.1em] uppercase text-[#111111] hover:text-[#4FA8DC] underline underline-offset-4"
                  >
                    ŞİFREMİ UNUTTUM
                  </button>
                </div>

                {error && (
                  <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="theme-pill-btn w-full min-h-[54px] px-6 py-3.5 text-xs font-semibold tracking-[0.16em] uppercase text-white bg-[#111111] hover:bg-neutral-800 disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  <span>{loading ? 'GİRİŞ YAPILIYOR...' : 'GİRİŞ YAP'}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-bold uppercase text-[#111111] flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-[#4FA8DC]" aria-hidden="true" />
                    <span>ŞİFRE SIFIRLAMA TALEBİ</span>
                  </h2>
                  <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA] leading-relaxed">
                    KAPALI SİSTEM GÜVENLİĞİ GEREĞİ TALEBİNİZ YÖNETİCİYE İLETİLİR. YÖNETİCİ TEK KULLANIMLIK GEÇİCİ ŞİFRE OLUŞTURACAKTIR.
                  </p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="forgot-email" className="block kicker-caps text-[#111111]">
                    KAYITLI E-POSTA ADRESİNİZ
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="ornek@gunesapartmani.local"
                    className="w-full min-h-[50px] px-4 py-3 text-base bg-white border border-[#E2E4E7] rounded-2xl text-[#111111] focus:outline-none focus:border-[#111111]"
                  />
                </div>

                {error && (
                  <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
                    {error}
                  </div>
                )}

                {infoMessage && (
                  <div role="status" className="p-4 rounded-2xl bg-neutral-100 border border-[#E2E4E7] text-sm font-medium text-[#111111]">
                    {infoMessage}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="theme-pill-btn flex-1 min-h-[48px] px-5 py-3 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800 disabled:opacity-60"
                  >
                    {loading ? 'GÖNDERİLİYOR...' : 'YÖNETİCİYE TALEP İLET'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                      setInfoMessage('');
                    }}
                    className="theme-pill-btn min-h-[48px] px-5 py-3 text-xs font-semibold tracking-[0.12em] uppercase text-[#111111] border border-[#111111] bg-white hover:bg-[#F5F5F5]"
                  >
                    GİRİŞE DÖN
                  </button>
                </div>
              </form>
            )}

            <div className="pt-4 border-t border-[#E2E4E7] flex items-start gap-3 text-xs uppercase tracking-[0.08em] text-[#8E9BAA]">
              <ShieldCheck className="w-4 h-4 text-[#4FA8DC] shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                DIŞARIDAN SERBEST KAYIT YOKTUR. GÜVENLİK PERSONELİ DE YÖNETİCİ GİRİŞİNDEN KENDİ HESABIYLA OTURUM AÇABİLİR.
              </p>
            </div>
          </div>

          {/* İlk Kurulum Test Hesapları */}
          <div className="theme-card overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setShowSeedHelp(!showSeedHelp)}
              className="w-full px-6 py-3.5 flex items-center justify-between text-xs font-semibold tracking-[0.12em] uppercase text-[#111111] hover:bg-[#F5F5F5] transition-colors"
            >
              <span>TEST HESAPLARI (OTOMATİK ÖRNEK VERİLER)</span>
              {showSeedHelp ? <ChevronUp className="w-4 h-4 text-[#4FA8DC]" /> : <ChevronDown className="w-4 h-4 text-[#4FA8DC]" />}
            </button>
            {showSeedHelp && (
              <div className="px-6 pb-5 pt-3 border-t border-[#E2E4E7] space-y-3 text-xs">
                <p className="uppercase tracking-[0.08em] text-[#8E9BAA]">
                  BAŞLANGIÇ ŞİFRESİ:{' '}
                  <code className="font-mono-tabular font-bold text-[#111111] bg-[#F2F2F2] px-2 py-0.5 rounded">
                    Gunes2026!
                  </code>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SEED_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => fillSeedAccount(acc.email, acc.tab)}
                      className="text-left p-3 rounded-xl border border-[#E2E4E7] hover:border-[#111111] transition-colors"
                    >
                      <div className="font-bold uppercase tracking-[0.06em] text-[#111111]">{acc.roleLabel}</div>
                      <div className="font-mono-tabular text-[11px] text-[#3F4750] truncate mt-0.5">{acc.email}</div>
                      <div className="text-[11px] text-[#8E9BAA] mt-0.5">{acc.detail}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Alt KVKK Aydınlatma Metni */}
      <footer className="max-w-7xl mx-auto w-full pt-8 mt-6 border-t border-[#E2E4E7] text-center">
        <p className="text-[11px] uppercase tracking-[0.1em] text-[#8E9BAA] leading-relaxed">
          KVKK AYDINLATMA: 6698 SAYILI KANUN KAPSAMINDA YALNIZCA DAİRE NO, AD-SOYAD VE E-POSTA BİLGİLERİ İŞLENİR. TC KİMLİK, PLAKA, TELEFON VEYA ÖZEL VERİLER TOPLANMAZ.
        </p>
      </footer>
    </div>
  );
};
