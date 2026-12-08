import React, { useState } from 'react';
import { Building2, KeyRound, Lock, Mail, ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react';
import { apiFetch } from '../api.ts';
import type { AuthUser } from '../types.ts';

interface LoginViewProps {
  onLoginSuccess: (token: string, user: AuthUser) => void;
}

const SEED_ACCOUNTS = [
  {
    roleLabel: 'Yönetici',
    email: 'yonetici@gunesapartmani.local',
    detail: 'Tüm yönetim yetkileri',
  },
  {
    roleLabel: 'Güvenlik Görevlisi',
    email: 'guvenlik@gunesapartmani.local',
    detail: 'Otopark kroki & günlük misafir takibi',
  },
  {
    roleLabel: 'Sakin (Daire 1)',
    email: 'daire1@gunesapartmani.local',
    detail: 'Yalnızca Daire 1 verileri ve ortak alanlar',
  },
  {
    roleLabel: 'Sakin (Daire 4)',
    email: 'daire4@gunesapartmani.local',
    detail: 'Yalnızca Daire 4 verileri ve ortak alanlar',
  },
];

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
        body: JSON.stringify({ email, password }),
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

  const fillSeedAccount = (seedEmail: string) => {
    setMode('login');
    setEmail(seedEmail);
    setPassword('Gunes2026!');
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-lg space-y-6">
          {/* Kurumsal Başlık */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-slate-900 text-white">
              <Building2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Güneş Apartmanı Yönetim Portalı
            </h1>
            <p className="text-base text-slate-600">
              Yalnızca apartman yönetimi tarafından tanımlanan sakin, yönetici ve güvenlik personeli giriş yapabilir.
            </p>
          </div>

          {/* Giriş / Şifre Sıfırlama Kartı */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-2">
                  <label htmlFor="login-email" className="block text-base font-semibold text-slate-900">
                    E-posta Adresi
                  </label>
                  <div className="relative">
                    <Mail className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ornek@gunesapartmani.local"
                      className="w-full min-h-[48px] pl-11 pr-4 py-3 text-base bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="block text-base font-semibold text-slate-900">
                      Şifre
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError('');
                        setInfoMessage('');
                      }}
                      className="text-sm font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-4 py-1"
                    >
                      Şifremi Unuttum
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="login-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Şifrenizi giriniz"
                      className="w-full min-h-[48px] pl-11 pr-4 py-3 text-base bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    />
                  </div>
                </div>

                {error && (
                  <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[52px] px-6 py-3.5 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                >
                  {loading ? 'Giriş Yapılıyor...' : 'Güvenli Giriş Yap'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-5">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-slate-700" aria-hidden="true" />
                    <span>Şifre Sıfırlama Talebi</span>
                  </h2>
                  <p className="text-base text-slate-600">
                    Kapalı sistem güvenliği gereği şifre sıfırlama talebiniz apartman yöneticisine iletilir. Yönetici tek kullanımlık geçici şifrenizi size iletecektir.
                  </p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="forgot-email" className="block text-base font-semibold text-slate-900">
                    Kayıtlı E-posta Adresiniz
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="ornek@gunesapartmani.local"
                    className="w-full min-h-[48px] px-4 py-3 text-base bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                {error && (
                  <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
                    {error}
                  </div>
                )}

                {infoMessage && (
                  <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-base font-medium text-emerald-900">
                    {infoMessage}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 min-h-[48px] px-5 py-3 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-xl transition-colors"
                  >
                    {loading ? 'Gönderiliyor...' : 'Yöneticiye Talep İlet'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                      setInfoMessage('');
                    }}
                    className="min-h-[48px] px-5 py-3 text-base font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                  >
                    Girişe Dön
                  </button>
                </div>
              </form>
            )}

            {/* Kapalı sistem hatırlatması */}
            <div className="pt-4 border-t border-slate-200 flex items-start gap-3 text-sm text-slate-600">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Bu portalda dışarıdan serbest kayıt bulunmamaktadır. Hesabınız yoksa lütfen apartman yöneticinizle iletişime geçiniz.
              </p>
            </div>
          </div>

          {/* İlk Kurulum Test Hesapları (Seed Data) */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSeedHelp(!showSeedHelp)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <span>Test Verileri (Otomatik Oluşturulan Örnek Hesaplar)</span>
              {showSeedHelp ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showSeedHelp && (
              <div className="px-5 pb-4 pt-2 border-t border-slate-200 space-y-2.5 text-sm">
                <p className="text-slate-600">
                  Tüm test hesapları için başlangıç şifresi: <code className="font-mono-tabular font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">Gunes2026!</code>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SEED_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => fillSeedAccount(acc.email)}
                      className="text-left p-3 rounded-lg border border-slate-200 hover:border-slate-400 hover:bg-slate-50 transition-colors"
                    >
                      <div className="font-semibold text-slate-900">{acc.roleLabel}</div>
                      <div className="text-xs font-mono-tabular text-slate-600 truncate">{acc.email}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{acc.detail}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KVKK Aydınlatma Metni */}
      <footer className="max-w-3xl mx-auto w-full mt-8 pt-6 border-t border-slate-200 text-center space-y-1.5">
        <p className="text-sm font-semibold text-slate-800">KVKK Aydınlatma ve Veri Minimizasyonu Bildirimi</p>
        <p className="text-sm text-slate-600 leading-relaxed">
          6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında; sistemde yalnızca daire numarası, ad-soyad ve e-posta bilgileriniz işlenmektedir. TC kimlik numarası, plaka, telefon, finansal gelir veya özel nitelikli kişisel veriler kesinlikle toplanmaz; otopark ve anket işlemleri anonimlik ilkesiyle yürütülür.
        </p>
      </footer>
    </div>
  );
};
