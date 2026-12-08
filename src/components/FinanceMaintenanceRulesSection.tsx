import React, { useState } from 'react';
import { BookOpen, Phone, PlusCircle, Trash2, Wallet, Wrench } from 'lucide-react';
import { apiFetch, formatCurrencyTRY, formatDateTimeTR, formatMonthYear, TURKISH_MONTHS } from '../api.ts';
import type { FinanceData, MaintenanceItem, RulesData, UserRole } from '../types.ts';

interface FinanceMaintenanceRulesProps {
  finance: FinanceData | null;
  maintenance: MaintenanceItem[];
  rulesData: RulesData | null;
  role: UserRole;
  onRefreshAll: () => Promise<void>;
}

export const FinanceSection: React.FC<{
  finance: FinanceData | null;
  role: UserRole;
  onRefresh: () => Promise<void>;
}> = ({ finance, role, onRefresh }) => {
  const now = new Date();
  const [entryType, setEntryType] = useState<'Gelir' | 'Gider'>('Gider');
  const [category, setCategory] = useState('Ortak Elektrik');
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiFetch('/api/finance', {
        method: 'POST',
        body: JSON.stringify({
          entryType,
          category,
          year: Number(year),
          month: Number(month),
          amount: Number(amount),
          description,
        }),
      });
      setAmount('');
      setDescription('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt eklenemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteEntry = async (id: number) => {
    setError('');
    try {
      await apiFetch(`/api/finance/${id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt silinemedi.');
    }
  };

  if (!finance) return null;

  return (
    <section aria-labelledby="finance-heading" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
      <div>
        <h2 id="finance-heading" className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          <Wallet className="w-6 h-6 text-slate-800" aria-hidden="true" />
          <span>Toplam Gelir / Gider Özeti</span>
        </h2>
        <p className="text-base text-slate-600 mt-0.5">
          Yalnızca bina geneli aylık ve yıllık kategori toplamları gösterilir; kişi veya daire bazlı detay yer almaz.
        </p>
      </div>

      {/* Kasa Özet Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
          <div className="text-sm font-semibold text-emerald-800">Toplam Gelir</div>
          <div className="text-2xl font-bold text-emerald-950 font-mono-tabular mt-1">
            {formatCurrencyTRY(finance.summary.totalIncome)}
          </div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
          <div className="text-sm font-semibold text-amber-900">Toplam Gider</div>
          <div className="text-2xl font-bold text-amber-950 font-mono-tabular mt-1">
            {formatCurrencyTRY(finance.summary.totalExpense)}
          </div>
        </div>
        <div className="bg-slate-900 text-white rounded-xl p-5">
          <div className="text-sm font-medium text-slate-300">Güncel Kasa Bakiyesi</div>
          <div className="text-2xl font-bold font-mono-tabular mt-1">
            {formatCurrencyTRY(finance.summary.cashBalance)}
          </div>
        </div>
      </div>

      {role === 'admin' && (
        <form onSubmit={handleAddEntry} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Gelir veya Gider Kalemi Ekle</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label htmlFor="fin-type" className="block text-sm font-semibold text-slate-800 mb-1">
                Tür
              </label>
              <select
                id="fin-type"
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as 'Gelir' | 'Gider')}
                className="w-full min-h-[46px] px-3 py-2 text-base bg-white border border-slate-300 rounded-xl"
              >
                <option value="Gelir">Gelir</option>
                <option value="Gider">Gider</option>
              </select>
            </div>
            <div>
              <label htmlFor="fin-cat" className="block text-sm font-semibold text-slate-800 mb-1">
                Kategori
              </label>
              <input
                id="fin-cat"
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Örn: Ortak Elektrik"
                className="w-full min-h-[46px] px-3 py-2 text-base bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="fin-month" className="block text-sm font-semibold text-slate-800 mb-1">
                Ay
              </label>
              <select
                id="fin-month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full min-h-[46px] px-3 py-2 text-base bg-white border border-slate-300 rounded-xl"
              >
                {TURKISH_MONTHS.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fin-year" className="block text-sm font-semibold text-slate-800 mb-1">
                Yıl
              </label>
              <input
                id="fin-year"
                type="number"
                required
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full min-h-[46px] px-3 py-2 text-base font-mono-tabular bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="fin-amt" className="block text-sm font-semibold text-slate-800 mb-1">
                Tutar (TL)
              </label>
              <input
                id="fin-amt"
                type="number"
                min={1}
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[46px] px-3 py-2 text-base font-mono-tabular bg-white border border-slate-300 rounded-xl"
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Kısa açıklama (isteğe bağlı, kişi/daire bilgisi yazmayınız)"
              className="flex-1 min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shrink-0"
            >
              <PlusCircle className="w-5 h-5" aria-hidden="true" />
              <span>Kalem Ekle</span>
            </button>
          </div>
        </form>
      )}

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Kategori Özeti Tablosu */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-200 text-sm font-bold text-slate-700">
              <th className="py-3.5 px-4">Dönem</th>
              <th className="py-3.5 px-4">Tür</th>
              <th className="py-3.5 px-4">Kategori</th>
              <th className="py-3.5 px-4 text-right">Toplam Tutar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-base">
            {finance.categories.map((c, idx) => (
              <tr key={`${c.year}-${c.month}-${c.entryType}-${c.category}-${idx}`} className="hover:bg-slate-50">
                <td className="py-3.5 px-4 font-medium text-slate-700 whitespace-nowrap">
                  {formatMonthYear(c.month, c.year)}
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`text-sm font-bold px-2.5 py-0.5 rounded-lg border ${
                      c.entryType === 'Gelir'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-900 border-amber-200'
                    }`}
                  >
                    {c.entryType}
                  </span>
                </td>
                <td className="py-3.5 px-4 font-semibold text-slate-900">{c.category}</td>
                <td className="py-3.5 px-4 text-right font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                  {formatCurrencyTRY(c.totalAmount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {role === 'admin' && finance.entries.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-base font-bold text-slate-800">Yönetici Kalem Detayları</h3>
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
            {finance.entries.map((entry) => (
              <div key={entry.id} className="p-3.5 px-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <span className="font-bold text-slate-900">{entry.category}</span>
                  <span className="text-slate-600"> · {formatMonthYear(entry.month, entry.year)}</span>
                  {entry.description && <span className="text-slate-500"> · {entry.description}</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular font-bold text-slate-900">
                    {entry.entryType === 'Gelir' ? '+' : '-'}
                    {formatCurrencyTRY(entry.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteEntry(entry.id)}
                    className="text-red-700 hover:bg-red-50 p-1.5 rounded-lg"
                    aria-label="Kalemi sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export const MaintenanceSection: React.FC<{
  requests: MaintenanceItem[];
  role: UserRole;
  onRefresh: () => Promise<void>;
}> = ({ requests, role, onRefresh }) => {
  const [category, setCategory] = useState('Asansör');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isAnonymousCommon, setIsAnonymousCommon] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Admin inline editing map
  const [notesDraft, setNotesDraft] = useState<Record<number, string>>({});
  const [statusDraft, setStatusDraft] = useState<Record<number, 'Beklemede' | 'İnceleniyor' | 'Çözüldü'>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await apiFetch('/api/maintenance', {
        method: 'POST',
        body: JSON.stringify({ category, title, description, isAnonymousCommon }),
      });
      setTitle('');
      setDescription('');
      setIsAnonymousCommon(false);
      setFeedback('Arıza/bakım talebiniz yönetime iletildi.');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Talep gönderilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdminUpdate = async (item: MaintenanceItem) => {
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/api/maintenance/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: statusDraft[item.id] ?? item.status,
          adminNote: notesDraft[item.id] ?? item.adminNote,
        }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Talep güncellenemedi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="maint-heading" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
      <div>
        <h2 id="maint-heading" className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          <Wrench className="w-6 h-6 text-slate-800" aria-hidden="true" />
          <span>Arıza ve Bakım Talepleri</span>
        </h2>
        <p className="text-base text-slate-600 mt-0.5">
          {role === 'admin'
            ? 'Sakinlerin bildirdiği arıza kayıtlarını inceleyip durum ve yönetici notu ekleyebilirsiniz.'
            : 'Yalnızca kendi açtığınız arıza taleplerini ve yönetici yanıt notlarını takip edebilirsiniz.'}
        </p>
      </div>

      {role === 'resident' && (
        <form onSubmit={handleSubmit} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Yeni Arıza veya Bakım Talebi Oluştur</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="m-cat" className="block text-sm font-semibold text-slate-800 mb-1">
                Kategori
              </label>
              <select
                id="m-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
              >
                <option value="Asansör">Asansör</option>
                <option value="Su/Tesisat">Su/Tesisat</option>
                <option value="Elektrik">Elektrik</option>
                <option value="Temizlik">Temizlik</option>
                <option value="Ortak Alan">Ortak Alan</option>
                <option value="Diğer">Diğer</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="m-title" className="block text-sm font-semibold text-slate-800 mb-1">
                Konu / Başlık
              </label>
              <input
                id="m-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: 2. kat aydınlatma arızası"
                className="w-full min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label htmlFor="m-desc" className="block text-sm font-semibold text-slate-800 mb-1">
              Açıklama
            </label>
            <textarea
              id="m-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Sorunu kısaca açıklayınız..."
              className="w-full px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl"
            />
          </div>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={isAnonymousCommon}
              onChange={(e) => setIsAnonymousCommon(e.target.checked)}
              className="w-5 h-5 mt-0.5 rounded border-slate-300 text-slate-900"
            />
            <span className="text-base text-slate-700">
              <strong>Ortak Alan Şikayeti (Anonim):</strong> Daire numaram yönetici ekranında gizlensin.
            </span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="min-h-[48px] px-6 py-3 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
          >
            {busy ? 'Gönderiliyor...' : 'Talep Oluştur'}
          </button>
        </form>
      )}

      {feedback && (
        <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-base font-medium text-emerald-900">
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
          {error}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="p-8 text-center text-base text-slate-600 bg-slate-50 border border-slate-200 rounded-xl">
          Henüz oluşturulmuş bir arıza veya bakım talebi yok.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((item) => (
            <div key={item.id} className="border border-slate-200 rounded-xl p-5 space-y-3 bg-slate-50/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold px-2.5 py-0.5 rounded-lg bg-slate-900 text-white">
                    {item.category}
                  </span>
                  {role === 'admin' && (
                    <span className="text-sm font-semibold px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-800 border border-slate-300">
                      {item.apartmentNo}
                    </span>
                  )}
                  <span
                    className={`text-sm font-bold px-2.5 py-0.5 rounded-lg border ${
                      item.status === 'Çözüldü'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : item.status === 'İnceleniyor'
                          ? 'bg-amber-50 text-amber-900 border-amber-200'
                          : 'bg-slate-100 text-slate-800 border-slate-300'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <time className="text-sm font-mono-tabular text-slate-500">{formatDateTimeTR(item.createdAt)}</time>
              </div>

              <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="text-base text-slate-700">{item.description}</p>

              {item.adminNote && role !== 'admin' && (
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 text-base text-slate-800">
                  <span className="font-bold text-slate-900">Yönetici Notu: </span>
                  {item.adminNote}
                </div>
              )}

              {role === 'admin' && (
                <div className="pt-3 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-3">
                    <select
                      aria-label="Arıza durumu"
                      value={statusDraft[item.id] ?? item.status}
                      onChange={(e) =>
                        setStatusDraft((prev) => ({
                          ...prev,
                          [item.id]: e.target.value as 'Beklemede' | 'İnceleniyor' | 'Çözüldü',
                        }))
                      }
                      className="w-full min-h-[44px] px-3 py-2 text-base bg-white border border-slate-300 rounded-xl"
                    >
                      <option value="Beklemede">Beklemede</option>
                      <option value="İnceleniyor">İnceleniyor</option>
                      <option value="Çözüldü">Çözüldü</option>
                    </select>
                  </div>
                  <div className="md:col-span-6">
                    <input
                      type="text"
                      aria-label="Yönetici yanıt notu"
                      value={notesDraft[item.id] ?? item.adminNote}
                      onChange={(e) => setNotesDraft((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="Sakin için yanıt notu yazınız..."
                      className="w-full min-h-[44px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAdminUpdate(item)}
                      className="w-full min-h-[44px] px-4 py-2 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
                    >
                      Güncelle
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export const RulesAndContactSection: React.FC<
  Pick<FinanceMaintenanceRulesProps, 'rulesData' | 'role'> & { onRefresh: () => Promise<void> }
> = ({ rulesData, role, onRefresh }) => {
  const [editing, setEditing] = useState(false);
  const [buildingName, setBuildingName] = useState(rulesData?.buildingName ?? 'Güneş Apartmanı');
  const [rulesText, setRulesText] = useState(rulesData?.rules.join('\n') ?? '');
  const [contactVisible, setContactVisible] = useState(rulesData?.managerContactVisible ?? true);
  const [displayName, setDisplayName] = useState(rulesData?.managerContact?.displayName ?? '');
  const [contactChannel, setContactChannel] = useState(rulesData?.managerContact?.contactChannel ?? '');
  const [officeHours, setOfficeHours] = useState(rulesData?.managerContact?.officeHours ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!rulesData) return null;

  const startEdit = () => {
    setBuildingName(rulesData.buildingName);
    setRulesText(rulesData.rules.join('\n'));
    setContactVisible(rulesData.managerContactVisible);
    setDisplayName(rulesData.managerContact?.displayName ?? '');
    setContactChannel(rulesData.managerContact?.contactChannel ?? '');
    setOfficeHours(rulesData.managerContact?.officeHours ?? '');
    setEditing(true);
    setError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiFetch('/api/rules', {
        method: 'PUT',
        body: JSON.stringify({
          buildingName,
          rules: rulesText.split('\n').map((r) => r.trim()).filter(Boolean),
          managerContactVisible: contactVisible,
          managerDisplayName: displayName,
          managerContactChannel: contactChannel,
          managerOfficeHours: officeHours,
        }),
      });
      setEditing(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kurallar kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section aria-labelledby="rules-heading" className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="rules-heading" className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-slate-800" aria-hidden="true" />
            <span>Ortak Alan Kuralları</span>
          </h2>
          {role === 'admin' && !editing && (
            <button
              type="button"
              onClick={startEdit}
              className="min-h-[44px] px-4 py-2 text-base font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl"
            >
              Kuralları &amp; İletişimi Düzenle
            </button>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4 bg-slate-50 border border-slate-200 rounded-xl p-5">
            <div>
              <label htmlFor="r-bname" className="block text-sm font-semibold text-slate-800 mb-1">
                Apartman / Site Adı
              </label>
              <input
                id="r-bname"
                type="text"
                required
                value={buildingName}
                onChange={(e) => setBuildingName(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="r-list" className="block text-sm font-semibold text-slate-800 mb-1">
                Kurallar (Her satıra 1 kural yazınız)
              </label>
              <textarea
                id="r-list"
                rows={6}
                required
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                className="w-full px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={contactVisible}
                  onChange={(e) => setContactVisible(e.target.checked)}
                  className="w-5 h-5 rounded border-slate-300"
                />
                <span className="text-base font-semibold text-slate-900">
                  Yönetici iletişim bilgilerim sakinlere görünür olsun (Açık Rıza)
                </span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Görünecek İsim/Unvan"
                  className="min-h-[44px] px-3 py-2 text-base bg-white border border-slate-300 rounded-xl"
                />
                <input
                  type="text"
                  value={contactChannel}
                  onChange={(e) => setContactChannel(e.target.value)}
                  placeholder="İletişim Kanalı"
                  className="min-h-[44px] px-3 py-2 text-base bg-white border border-slate-300 rounded-xl"
                />
                <input
                  type="text"
                  value={officeHours}
                  onChange={(e) => setOfficeHours(e.target.value)}
                  placeholder="Görüşme Saatleri"
                  className="min-h-[44px] px-3 py-2 text-base bg-white border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            {error && <div className="text-red-700 text-sm font-semibold">{error}</div>}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={busy}
                className="min-h-[46px] px-5 py-2.5 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
              >
                Kaydet
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[46px] px-5 py-2.5 text-base font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl"
              >
                İptal
              </button>
            </div>
          </form>
        ) : (
          <ol className="space-y-3">
            {rulesData.rules.map((rule, idx) => (
              <li key={idx} className="flex items-start gap-3.5 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-mono-tabular text-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="text-base text-slate-800 leading-relaxed">{rule}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <aside aria-labelledby="contact-heading" className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-4">
        <h2 id="contact-heading" className="text-xl font-bold text-slate-900 flex items-center gap-2.5">
          <Phone className="w-5 h-5 text-slate-800" aria-hidden="true" />
          <span>Yönetici İletişim Bilgisi</span>
        </h2>

        {rulesData.managerContact ? (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-base">
            <div>
              <div className="text-xs font-semibold text-slate-500">Sorumlu Yönetici</div>
              <div className="font-bold text-slate-900">{rulesData.managerContact.displayName}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">İletişim Kanalı</div>
              <div className="font-semibold text-slate-800 break-words">{rulesData.managerContact.contactChannel}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Görüşme Saatleri</div>
              <div className="text-slate-700">{rulesData.managerContact.officeHours}</div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-base text-slate-600">
            Yönetici iletişim bilgileri şu anda gizli tutulmaktadır. Taleplerinizi Arıza ve Bakım bölümünden iletebilirsiniz.
          </div>
        )}
      </aside>
    </div>
  );
};
