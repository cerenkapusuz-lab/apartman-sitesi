import React, { useState } from 'react';
import { Check, Copy, KeyRound, Trash2, UserCheck, UserPlus, UserX } from 'lucide-react';
import { apiFetch } from '../api.ts';
import type { ManagedUser, UserRole } from '../types.ts';

interface AdminUsersSectionProps {
  users: ManagedUser[];
  currentUserId: number;
  onRefresh: () => Promise<void>;
}

export const AdminUsersSection: React.FC<AdminUsersSectionProps> = ({
  users,
  currentUserId,
  onRefresh,
}) => {
  const [role, setRole] = useState<UserRole>('resident');
  const [apartmentNo, setApartmentNo] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [issuedSecret, setIssuedSecret] = useState<{ label: string; email: string; tempPassword: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIssuedSecret(null);
    setSubmitting(true);
    try {
      const data = await apiFetch<{ user: ManagedUser; temporaryPassword: string }>('/api/users', {
        method: 'POST',
        body: JSON.stringify({
          role,
          apartmentNo: role === 'resident' ? apartmentNo : undefined,
          fullName,
          email,
        }),
      });
      setIssuedSecret({
        label: `${data.user.fullName} (${data.user.apartmentNo ?? ''})`,
        email: data.user.email,
        tempPassword: data.temporaryPassword,
      });
      setCopied(false);
      setApartmentNo('');
      setFullName('');
      setEmail('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kullanıcı oluşturulamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (u: ManagedUser) => {
    setBusyId(u.id);
    setError('');
    setIssuedSecret(null);
    try {
      const data = await apiFetch<{ temporaryPassword: string }>(`/api/users/${u.id}/reset-password`, {
        method: 'POST',
      });
      setIssuedSecret({
        label: `${u.fullName} (${u.apartmentNo ?? ''})`,
        email: u.email,
        tempPassword: data.temporaryPassword,
      });
      setCopied(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şifre sıfırlanamadı.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (u: ManagedUser) => {
    setBusyId(u.id);
    setError('');
    try {
      await apiFetch(`/api/users/${u.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hesap durumu güncellenemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (id: number) => {
    setBusyId(id);
    setError('');
    try {
      await apiFetch(`/api/users/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kullanıcı silinemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyPassword = async () => {
    if (!issuedSecret) return;
    try {
      await navigator.clipboard.writeText(issuedSecret.tempPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback handled visually by user selecting text
    }
  };

  const roleBadge = (r: UserRole) => {
    if (r === 'admin') return 'Yönetici';
    if (r === 'security') return 'Güvenlik Görevlisi';
    return 'Apartman Sakini';
  };

  return (
    <div className="space-y-8">
      {/* Yeni Kullanıcı / Sakin / Güvenlik Ekleme Kartı */}
      <section aria-labelledby="add-user-heading" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="space-y-1">
          <h2 id="add-user-heading" className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <UserPlus className="w-6 h-6 text-slate-800" aria-hidden="true" />
            <span>Yeni Sakin veya Personel Tanımla</span>
          </h2>
          <p className="text-base text-slate-600">
            Sistem yalnızca yönetici tarafından tanımlanan kişilere açıktır. Oluşturulan her hesap için tek kullanımlık geçici şifre üretilir; yeni sakin önceki sakinin geçmiş borç veya talep kayıtlarını göremez.
          </p>
        </div>

        <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="usr-role" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Kullanıcı Rolü
            </label>
            <select
              id="usr-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full min-h-[48px] px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl"
            >
              <option value="resident">Apartman Sakini</option>
              <option value="security">Güvenlik Personeli</option>
              <option value="admin">Yönetici</option>
            </select>
          </div>

          {role === 'resident' && (
            <div>
              <label htmlFor="usr-apt" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Daire No
              </label>
              <input
                id="usr-apt"
                type="text"
                required
                placeholder="Örn: Daire 2"
                value={apartmentNo}
                onChange={(e) => setApartmentNo(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl"
              />
            </div>
          )}

          <div>
            <label htmlFor="usr-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
              Ad Soyad
            </label>
            <input
              id="usr-name"
              type="text"
              required
              placeholder="Örn: Elif Demir"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl"
            />
          </div>

          <div>
            <label htmlFor="usr-email" className="block text-sm font-semibold text-slate-800 mb-1.5">
              E-posta Adresi
            </label>
            <input
              id="usr-email"
              type="email"
              required
              placeholder="ornek@gunesapartmani.local"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl"
            />
          </div>

          <div className={role === 'resident' ? 'md:col-span-2 lg:col-span-4' : ''}>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] px-6 py-3 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-xl transition-colors"
            >
              {submitting ? 'Hesap Oluşturuluyor...' : 'Hesap Oluştur ve Geçici Şifre Üret'}
            </button>
          </div>
        </form>

        {error && (
          <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
            {error}
          </div>
        )}

        {/* Tek Kullanımlık Geçici Şifre Kutusu */}
        {issuedSecret && (
          <div role="status" className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-emerald-900">
                  Tek Kullanımlık Geçici Şifre Oluşturuldu
                </div>
                <div className="text-base text-emerald-950 font-semibold mt-0.5">
                  {issuedSecret.label} — {issuedSecret.email}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyPassword}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-base font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Kopyalandı' : 'Şifreyi Kopyala'}</span>
              </button>
            </div>
            <div className="bg-white border border-emerald-200 rounded-xl px-4 py-3 font-mono-tabular text-lg font-bold text-slate-900 select-all">
              {issuedSecret.tempPassword}
            </div>
            <p className="text-sm text-emerald-900">
              Güvenlik gereği bu şifre yalnızca bir kez görüntülenir. Kullanıcı ilk girişinde kendi kalıcı şifresini belirleyecektir.
            </p>
          </div>
        )}
      </section>

      {/* Kayıtlı Kullanıcı Listesi */}
      <section aria-labelledby="user-list-heading" className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-5 sm:p-7 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 id="user-list-heading" className="text-xl font-bold text-slate-900">
              Kayıtlı Sakin ve Personel Listesi
            </h2>
            <p className="text-base text-slate-600 mt-0.5">
              Ayrılan sakinleri silebilir veya pasife alabilir, şifre sıfırlama taleplerini yanıtlayabilirsiniz.
            </p>
          </div>
          <span className="text-base font-semibold text-slate-700 bg-slate-100 px-4 py-2 rounded-xl font-mono-tabular self-start">
            {users.length} Hesap
          </span>
        </div>

        <div className="divide-y divide-slate-200">
          {users.map((u) => {
            const isSelf = u.id === currentUserId;
            const isBusy = busyId === u.id;

            return (
              <div key={u.id} className="p-5 sm:px-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-lg font-bold text-slate-900">{u.fullName}</span>
                    {u.apartmentNo && (
                      <span className="text-sm font-bold px-2.5 py-0.5 rounded-lg bg-slate-900 text-white">
                        {u.apartmentNo}
                      </span>
                    )}
                    <span className="text-sm font-semibold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800 border border-slate-200">
                      {roleBadge(u.role)}
                    </span>
                    <span
                      className={`text-sm font-semibold px-2.5 py-0.5 rounded-lg border ${
                        u.isActive
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-red-50 text-red-800 border-red-200'
                      }`}
                    >
                      {u.isActive ? 'Aktif' : 'Pasif'}
                    </span>
                    {u.hasPendingReset && (
                      <span className="text-sm font-bold px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-950 border border-amber-300">
                        Şifre Sıfırlama Talebi Var
                      </span>
                    )}
                  </div>
                  <div className="text-base text-slate-600 font-mono-tabular">{u.email}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleResetPassword(u)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    <span>Geçici Şifre Üret</span>
                  </button>

                  {!isSelf && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(u)}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl transition-colors"
                      >
                        {u.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        <span>{u.isActive ? 'Pasife Al' : 'Aktifleştir'}</span>
                      </button>

                      {confirmDeleteId === u.id ? (
                        <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5">
                          <span className="text-sm font-semibold text-red-900">Silinsin mi?</span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteUser(u.id)}
                            className="px-3 py-1.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg"
                          >
                            Evet, Sil
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg"
                          >
                            İptal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(u.id)}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          <span>Sil</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
