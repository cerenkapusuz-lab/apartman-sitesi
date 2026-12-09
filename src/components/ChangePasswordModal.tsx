import React, { useState } from 'react';
import { ArrowUpRight, Lock } from 'lucide-react';
import { apiFetch } from '../api.ts';

interface ChangePasswordModalProps {
  forced: boolean;
  onSuccess: () => void;
  onClose?: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ forced, onSuccess, onClose }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Yeni şifreniz en az 8 karakter uzunluğunda olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Yeni şifre ve şifre tekrarı birbiriyle uyuşmuyor.');
      return;
    }

    setLoading(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şifre değiştirilemedi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="password-dialog-title"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="theme-card bg-white max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#111111] text-white">
            <Lock className="w-5 h-5 text-[#4FA8DC]" aria-hidden="true" />
          </div>
          <h2 id="password-dialog-title" className="font-display text-xl sm:text-2xl font-bold uppercase text-[#111111]">
            {forced ? 'İLK GİRİŞ ŞİFRE DEĞİŞİKLİĞİ' : 'ŞİFRE DEĞİŞTİR'}
          </h2>
          <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA] leading-relaxed">
            {forced
              ? 'GÜVENLİĞİNİZ İÇİN TEK KULLANIMLIK GEÇİCİ ŞİFRENİZİ KALICI ŞİFRE İLE DEĞİŞTİRİNİZ.'
              : 'MEVCUT ŞİFRENİZİ DOĞRULAYARAK YENİ ŞİFRE BELİRLEYEBİLİRSİNİZ.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="cur-pw" className="block kicker-caps text-[#111111] mb-1.5">
              {forced ? 'GEÇİCİ ŞİFRENİZ' : 'MEVCUT ŞİFRENİZ'}
            </label>
            <input
              id="cur-pw"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full min-h-[46px] px-4 py-2.5 text-base bg-white border border-[#E2E4E7] rounded-2xl focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label htmlFor="new-pw" className="block kicker-caps text-[#111111] mb-1.5">
              YENİ ŞİFRE (EN AZ 8 KARAKTER)
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full min-h-[46px] px-4 py-2.5 text-base bg-white border border-[#E2E4E7] rounded-2xl focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label htmlFor="confirm-pw" className="block kicker-caps text-[#111111] mb-1.5">
              YENİ ŞİFRE TEKRAR
            </label>
            <input
              id="confirm-pw"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full min-h-[46px] px-4 py-2.5 text-base bg-white border border-[#E2E4E7] rounded-2xl focus:outline-none focus:border-[#111111]"
            />
          </div>

          {error && (
            <div role="alert" className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="theme-pill-btn flex-1 min-h-[48px] px-5 py-3 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <span>{loading ? 'KAYDEDİLİYOR...' : 'YENİ ŞİFREYİ KAYDET'}</span>
              <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
            </button>
            {!forced && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="theme-pill-btn min-h-[48px] px-5 py-3 text-xs font-semibold tracking-[0.12em] uppercase text-[#111111] border border-[#111111] bg-white hover:bg-[#F5F5F5]"
              >
                VAZGEÇ
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
