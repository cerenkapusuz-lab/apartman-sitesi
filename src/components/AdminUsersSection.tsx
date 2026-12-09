import React, { useState } from 'react';
import { ArrowUpRight, Check, Copy, KeyRound, Trash2, UserCheck, UserPlus, UserX } from 'lucide-react';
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
    if (r === 'admin') return 'YÖNETİCİ';
    if (r === 'security') return 'GÜVENLİK PERSONELİ';
    return 'APARTMAN SAKİNİ';
  };

  return (
    <div className="space-y-8">
      {/* Üst Başlık & İstatistik */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kicker-caps text-[#8E9BAA]">KAPALI SİTE YETKİLENDİRME</p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold uppercase">
            <span className="text-[#111111]">SAKİN &amp; </span>
            <span className="text-[#8E9BAA]">PERSONEL YÖNETİMİ</span>
          </h2>
        </div>

        <div className="bg-white border border-[#E2E4E7] rounded-2xl px-6 py-4 self-start md:self-auto">
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111] font-mono-tabular">
            {users.length}
          </div>
          <div className="kicker-caps text-[#8E9BAA]">TANIMLI HESAP</div>
        </div>
      </div>

      {/* Yeni Kullanıcı Ekleme Kartı */}
      <section aria-labelledby="add-user-heading" className="theme-card p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h3 id="add-user-heading" className="font-display text-lg sm:text-xl font-bold uppercase text-[#111111] flex items-center gap-2.5">
            <UserPlus className="w-5 h-5 text-[#4FA8DC]" aria-hidden="true" />
            <span>YENİ SAKİN VEYA PERSONEL TANIMLA</span>
          </h3>
          <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
            YENİ HESAP İÇİN TEK KULLANIMLIK GEÇİCİ ŞİFRE ÜRETİLİR; YENİ SAKİN ÖNCEKİ SAKİNİN GEÇMİŞ KAYITLARINI GÖREMEZ.
          </p>
        </div>

        <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="usr-role" className="block kicker-caps text-[#111111] mb-1.5">
              KULLANICI ROLÜ
            </label>
            <select
              id="usr-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-white border border-[#E2E4E7] rounded-2xl focus:outline-none focus:border-[#111111]"
            >
              <option value="resident">Apartman Sakini</option>
              <option value="security">Güvenlik Personeli</option>
              <option value="admin">Yönetici</option>
            </select>
          </div>

          {role === 'resident' && (
            <div>
              <label htmlFor="usr-apt" className="block kicker-caps text-[#111111] mb-1.5">
                DAİRE NO
              </label>
              <input
                id="usr-apt"
                type="text"
                required
                placeholder="Örn: Daire 2"
                value={apartmentNo}
                onChange={(e) => setApartmentNo(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-white border border-[#E2E4E7] rounded-2xl focus:outline-none focus:border-[#111111]"
              />
            </div>
          )}

          <div>
            <label htmlFor="usr-name" className="block kicker-caps text-[#111111] mb-1.5">
              AD SOYAD
            </label>
            <input
              id="usr-name"
              type="text"
              required
              placeholder="Örn: Elif Demir"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-white border border-[#E2E4E7] rounded-2xl focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label htmlFor="usr-email" className="block kicker-caps text-[#111111] mb-1.5">
              E-POSTA ADRESİ
            </label>
            <input
              id="usr-email"
              type="email"
              required
              placeholder="ornek@gunesapartmani.local"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 text-sm bg-white border border-[#E2E4E7] rounded-2xl focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div className={role === 'resident' ? 'md:col-span-2 lg:col-span-4' : ''}>
            <button
              type="submit"
              disabled={submitting}
              className="theme-pill-btn min-h-[48px] px-6 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-white bg-[#111111] hover:bg-neutral-800 disabled:opacity-60 inline-flex items-center gap-2"
            >
              <span>{submitting ? 'OLUŞTURULUYOR...' : 'HESAP OLUŞTUR VE ŞİFRE ÜRET'}</span>
              <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
            </button>
          </div>
        </form>

        {error && (
          <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
            {error}
          </div>
        )}

        {issuedSecret && (
          <div role="status" className="bg-[#111111] text-white rounded-2xl p-5 sm:p-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="kicker-caps text-[#4FA8DC]">TEK KULLANIMLIK GEÇİCİ ŞİFRE</div>
                <div className="font-display text-base font-bold mt-0.5">
                  {issuedSecret.label} — {issuedSecret.email}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyPassword}
                className="theme-pill-btn inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold tracking-[0.12em] uppercase bg-white text-[#111111] hover:bg-neutral-200 shrink-0"
              >
                {copied ? <Check className="w-4 h-4 text-[#4FA8DC]" /> : <Copy className="w-4 h-4 text-[#4FA8DC]" />}
                <span>{copied ? 'KOPYALANDI' : 'ŞİFREYİ KOPYALA'}</span>
              </button>
            </div>
            <div className="bg-neutral-900 border border-neutral-700 rounded-xl px-4 py-3 font-mono-tabular text-lg font-bold text-white select-all">
              {issuedSecret.tempPassword}
            </div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[#8E9BAA]">
              BU ŞİFRE YALNIZCA BİR KEZ GÖRÜNTÜLENİR. KULLANICI İLK GİRİŞTE KENDİ ŞİFRESİNİ BELİRLEYECEKTİR.
            </p>
          </div>
        )}
      </section>

      {/* Kayıtlı Kullanıcı Listesi */}
      <section aria-labelledby="user-list-heading" className="theme-card overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-[#E2E4E7]">
          <h3 id="user-list-heading" className="font-display text-xl font-bold uppercase text-[#111111]">
            KAYITLI SAKİN VE PERSONEL LİSTESİ
          </h3>
          <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA] mt-1">
            AYRILAN SAKİNLERİ SİLEBİLİR VEYA PASİFE ALABİLİR, ŞİFRE SIFIRLAMA TALEPLERİNİ YANITLAYABİLİRSİNİZ.
          </p>
        </div>

        <div className="divide-y divide-[#E2E4E7]">
          {users.map((u) => {
            const isSelf = u.id === currentUserId;
            const isBusy = busyId === u.id;

            return (
              <div key={u.id} className="p-5 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F5F5F5]/60 transition-colors">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold uppercase text-[#111111]">{u.fullName}</span>
                    {u.apartmentNo && (
                      <span className="text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-0.5 rounded-full bg-[#111111] text-white">
                        {u.apartmentNo}
                      </span>
                    )}
                    <span className="text-[11px] font-semibold tracking-[0.1em] uppercase px-3 py-0.5 rounded-full border border-[#E2E4E7] bg-[#F5F5F5] text-[#111111]">
                      {roleBadge(u.role)}
                    </span>
                    <span
                      className={`text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-0.5 rounded-full border ${
                        u.isActive
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {u.isActive ? 'AKTİF' : 'PASİF'}
                    </span>
                    {u.hasPendingReset && (
                      <span className="text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300">
                        ŞİFRE SIFIRLAMA TALEBİ
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-[#8E9BAA] font-mono-tabular">{u.email}</div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleResetPassword(u)}
                    className="theme-pill-btn inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#111111] border border-[#111111] bg-white hover:bg-[#111111] hover:text-white"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#4FA8DC]" aria-hidden="true" />
                    <span>GEÇİCİ ŞİFRE</span>
                  </button>

                  {!isSelf && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(u)}
                        className="theme-pill-btn inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#111111] bg-[#F5F5F5] border border-[#E2E4E7] hover:border-[#111111]"
                      >
                        {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                        <span>{u.isActive ? 'PASİFE AL' : 'AKTİFLEŞTİR'}</span>
                      </button>

                      {confirmDeleteId === u.id ? (
                        <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 rounded-full px-3 py-1">
                          <span className="text-[11px] font-bold uppercase text-red-800">SİLİNSİN Mİ?</span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteUser(u.id)}
                            className="px-3 py-1 text-[11px] font-bold uppercase text-white bg-red-600 hover:bg-red-700 rounded-full"
                          >
                            EVET
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1 text-[11px] font-semibold uppercase text-[#111111] bg-white border border-[#E2E4E7] rounded-full"
                          >
                            İPTAL
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(u.id)}
                          className="theme-pill-btn inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 text-[11px] font-semibold tracking-[0.1em] uppercase text-red-700 bg-red-50 hover:bg-red-100 border border-red-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>SİL</span>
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
