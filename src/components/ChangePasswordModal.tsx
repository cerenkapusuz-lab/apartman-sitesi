import React, { useState } from 'react';
import { Lock } from 'lucide-react';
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
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-xl space-y-5">
        <div className="space-y-2">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-amber-100 text-amber-800">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 id="password-dialog-title" className="text-xl font-bold text-slate-900">
            {forced ? 'İlk Giriş Şifre Değişikliği Zorunlu' : 'Şifrenizi Değiştirin'}
          </h2>
          <p className="text-base text-slate-600">
            {forced
              ? 'Güvenliğiniz için yönetici tarafından verilen tek kullanımlık geçici şifrenizi kendi belirleyeceğiniz kalıcı bir şifre ile değiştiriniz.'
              : 'Mevcut şifrenizi doğrulayarak yeni bir şifre belirleyebilirsiniz.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="cur-pw" className="block text-sm font-semibold text-slate-800 mb-1.5">
              {forced ? 'Geçici Şifreniz' : 'Mevcut Şifreniz'}
            </label>
            <input
              id="cur-pw"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full min-h-[46px] px-4 py-2.5 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="new-pw" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Yeni Şifre (En az 8 karakter)
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full min-h-[46px] px-4 py-2.5 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="confirm-pw" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Yeni Şifre Tekrar
            </label>
            <input
              id="confirm-pw"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full min-h-[46px] px-4 py-2.5 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 min-h-[48px] px-5 py-3 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-xl transition-colors"
            >
              {loading ? 'Kaydediliyor...' : 'Yeni Şifreyi Kaydet'}
            </button>
            {!forced && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] px-5 py-3 text-base font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Vazgeç
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
