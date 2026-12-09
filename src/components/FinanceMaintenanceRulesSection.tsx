import React, { useState } from 'react';
import { ArrowUpRight, PlusCircle, Trash2 } from 'lucide-react';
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

  const maxCategoryAmount = Math.max(1, ...finance.categories.map((c) => Number(c.totalAmount)));

  return (
    <section aria-labelledby="finance-heading" className="theme-card p-6 sm:p-8 space-y-6">
      <div className="space-y-1.5">
        <p className="kicker-caps text-[#8E9BAA]">BİNA GENELİ ŞEFFAF KASA</p>
        <h2 id="finance-heading" className="font-display text-2xl sm:text-3xl font-bold uppercase">
          <span className="text-[#111111]">GELİR / GİDER </span>
          <span className="text-[#8E9BAA]">ÖZETİ</span>
        </h2>
        <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
          YALNIZCA AYLIK VE YILLIK KATEGORİ TOPLAMLARI GÖSTERİLİR; KİŞİ VEYA DAİRE DETAYI YER ALMAZ.
        </p>
      </div>

      {/* Kasa Özet Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5">
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111] font-mono-tabular">
            {formatCurrencyTRY(finance.summary.totalIncome)}
          </div>
          <div className="kicker-caps text-[#8E9BAA] mt-1">TOPLAM GELİR</div>
        </div>
        <div className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5">
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111] font-mono-tabular">
            {formatCurrencyTRY(finance.summary.totalExpense)}
          </div>
          <div className="kicker-caps text-[#8E9BAA] mt-1">TOPLAM GİDER</div>
        </div>
        <div className="bg-[#111111] text-white rounded-2xl p-5">
          <div className="font-display text-2xl sm:text-3xl font-bold font-mono-tabular">
            {formatCurrencyTRY(finance.summary.cashBalance)}
          </div>
          <div className="kicker-caps text-[#4FA8DC] mt-1">KASA BAKİYESİ</div>
        </div>
      </div>

      {/* Gri, Siyah ve Açık Mavi Vurgulu Kategori Dağılım Grafiği */}
      {finance.categories.length > 0 && (
        <div className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-[#111111]">
              KATEGORİ BAZLI DAĞILIM GRAFİĞİ
            </h3>
            <div className="flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8E9BAA]">
              <span className="inline-flex items-center gap-1.5 text-[#111111]">
                <span className="w-3 h-3 rounded-full bg-[#4FA8DC] inline-block" /> GELİR
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#111111]">
                <span className="w-3 h-3 rounded-full bg-[#111111] inline-block" /> GİDER
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {finance.categories.map((c, idx) => {
              const pct = Math.max(4, Math.round((Number(c.totalAmount) / maxCategoryAmount) * 100));
              const isIncome = c.entryType === 'Gelir';
              return (
                <div key={`bar-${idx}`} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold uppercase tracking-[0.08em] text-[#111111]">
                      {c.category} <span className="text-[#8E9BAA]">· {formatMonthYear(c.month, c.year)}</span>
                    </span>
                    <span className="font-mono-tabular font-bold text-[#111111]">
                      {formatCurrencyTRY(c.totalAmount)}
                    </span>
                  </div>
                  <div className="w-full h-3 bg-[#E2E4E7] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isIncome ? 'bg-[#4FA8DC]' : 'bg-[#111111]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {role === 'admin' && (
        <form onSubmit={handleAddEntry} className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold uppercase text-[#111111]">
            GELİR VEYA GİDER KALEMİ EKLE
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label htmlFor="fin-type" className="block kicker-caps text-[#111111] mb-1">
                TÜR
              </label>
              <select
                id="fin-type"
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as 'Gelir' | 'Gider')}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              >
                <option value="Gelir">Gelir</option>
                <option value="Gider">Gider</option>
              </select>
            </div>
            <div>
              <label htmlFor="fin-cat" className="block kicker-caps text-[#111111] mb-1">
                KATEGORİ
              </label>
              <input
                id="fin-cat"
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Örn: Ortak Elektrik"
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label htmlFor="fin-month" className="block kicker-caps text-[#111111] mb-1">
                AY
              </label>
              <select
                id="fin-month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              >
                {TURKISH_MONTHS.map((m, idx) => (
                  <option key={m} value={idx + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fin-year" className="block kicker-caps text-[#111111] mb-1">
                YIL
              </label>
              <input
                id="fin-year"
                type="number"
                required
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-tabular bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label htmlFor="fin-amt" className="block kicker-caps text-[#111111] mb-1">
                TUTAR (TL)
              </label>
              <input
                id="fin-amt"
                type="number"
                min={1}
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-tabular bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Kısa açıklama (kişi/daire bilgisi yazmayınız)"
              className="flex-1 min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
            />
            <button
              type="submit"
              disabled={busy}
              className="theme-pill-btn inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800 shrink-0"
            >
              <PlusCircle className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
              <span>KALEM EKLE</span>
            </button>
          </div>
        </form>
      )}

      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#111111] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#8E9BAA]">
              <th className="py-3.5 px-4">DÖNEM</th>
              <th className="py-3.5 px-4">TÜR</th>
              <th className="py-3.5 px-4">KATEGORİ</th>
              <th className="py-3.5 px-4 text-right">TOPLAM TUTAR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E4E7] text-sm">
            {finance.categories.map((c, idx) => (
              <tr key={`${c.year}-${c.month}-${c.entryType}-${c.category}-${idx}`} className="hover:bg-[#F5F5F5]/70">
                <td className="py-3.5 px-4 font-semibold uppercase text-[#111111] whitespace-nowrap">
                  {formatMonthYear(c.month, c.year)}
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-0.5 rounded-full border ${
                      c.entryType === 'Gelir'
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white text-[#111111] border-[#111111]'
                    }`}
                  >
                    {c.entryType}
                  </span>
                </td>
                <td className="py-3.5 px-4 font-medium text-[#3F4750]">{c.category}</td>
                <td className="py-3.5 px-4 text-right font-mono-tabular font-bold text-[#111111] whitespace-nowrap">
                  {formatCurrencyTRY(c.totalAmount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {role === 'admin' && finance.entries.length > 0 && (
        <div className="space-y-2">
          <h3 className="kicker-caps text-[#8E9BAA]">YÖNETİCİ KALEM DETAYLARI</h3>
          <div className="divide-y divide-[#E2E4E7] border border-[#E2E4E7] rounded-2xl overflow-hidden">
            {finance.entries.map((entry) => (
              <div key={entry.id} className="p-3.5 px-5 flex flex-wrap items-center justify-between gap-3 text-sm bg-white">
                <div>
                  <span className="font-bold text-[#111111]">{entry.category}</span>
                  <span className="text-[#8E9BAA]"> · {formatMonthYear(entry.month, entry.year)}</span>
                  {entry.description && <span className="text-[#8E9BAA]"> · {entry.description}</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular font-bold text-[#111111]">
                    {entry.entryType === 'Gelir' ? '+' : '-'}
                    {formatCurrencyTRY(entry.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteEntry(entry.id)}
                    className="text-red-700 hover:bg-red-50 p-1.5 rounded-full"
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
    <section aria-labelledby="maint-heading" className="theme-card p-6 sm:p-8 space-y-6">
      <div className="space-y-1.5">
        <p className="kicker-caps text-[#8E9BAA]">TEKNİK BAKIM VE DESTEK</p>
        <h2 id="maint-heading" className="font-display text-2xl sm:text-3xl font-bold uppercase">
          <span className="text-[#111111]">ARIZA &amp; </span>
          <span className="text-[#8E9BAA]">TALEPLER</span>
        </h2>
        <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
          {role === 'admin'
            ? 'SAKİNLERİN BİLDİRDİĞİ ARIZA KAYITLARINI İNCELEYİP DURUM VE NOT EKLEYEBİLİRSİNİZ.'
            : 'YALNIZCA KENDİ AÇTIĞINIZ ARIZA TALEPLERİNİ VE YÖNETİCİ YANIT NOTLARINI İZLEYEBİLİRSİNİZ.'}
        </p>
      </div>

      {role === 'resident' && (
        <form onSubmit={handleSubmit} className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold uppercase text-[#111111]">
            YENİ ARIZA VEYA BAKIM TALEBİ OLUŞTUR
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="m-cat" className="block kicker-caps text-[#111111] mb-1">
                KATEGORİ
              </label>
              <select
                id="m-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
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
              <label htmlFor="m-title" className="block kicker-caps text-[#111111] mb-1">
                KONU / BAŞLIK
              </label>
              <input
                id="m-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: 2. kat aydınlatma arızası"
                className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="m-desc" className="block kicker-caps text-[#111111] mb-1">
              AÇIKLAMA
            </label>
            <textarea
              id="m-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Sorunu kısaca açıklayınız..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
            />
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer text-xs uppercase tracking-[0.08em] text-[#3F4750]">
            <input
              type="checkbox"
              checked={isAnonymousCommon}
              onChange={(e) => setIsAnonymousCommon(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-[#8E9BAA]"
            />
            <span>
              <strong className="text-[#111111]">ORTAK ALAN ŞİKAYETİ (ANONİM):</strong> DAİRE NUMARAM YÖNETİCİ EKRANINDA GİZLENSİN.
            </span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="theme-pill-btn min-h-[46px] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800 inline-flex items-center gap-2"
          >
            <span>{busy ? 'GÖNDERİLİYOR...' : 'TALEP OLUŞTUR'}</span>
            <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
          </button>
        </form>
      )}

      {feedback && (
        <div role="status" className="p-4 rounded-2xl bg-neutral-100 border border-[#E2E4E7] text-sm font-medium text-[#111111]">
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="p-8 text-center text-xs uppercase tracking-[0.12em] text-[#8E9BAA] bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl">
          HENÜZ OLUŞTURULMUŞ BİR ARIZA VEYA BAKIM TALEBİ YOK.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((item) => (
            <div key={item.id} className="border border-[#E2E4E7] rounded-2xl p-5 sm:p-6 space-y-3 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-0.5 rounded-full bg-[#111111] text-white">
                    {item.category}
                  </span>
                  {role === 'admin' && (
                    <span className="text-[11px] font-semibold tracking-[0.1em] uppercase px-3 py-0.5 rounded-full bg-[#F5F5F5] text-[#111111] border border-[#E2E4E7]">
                      {item.apartmentNo}
                    </span>
                  )}
                  <span
                    className={`text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-0.5 rounded-full border ${
                      item.status === 'Çözüldü'
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : item.status === 'İnceleniyor'
                          ? 'bg-amber-50 text-amber-900 border-amber-200'
                          : 'bg-white text-[#111111] border-[#111111]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <time className="text-xs font-mono-tabular text-[#8E9BAA]">{formatDateTimeTR(item.createdAt)}</time>
              </div>

              <h3 className="font-display text-lg font-bold uppercase text-[#111111]">{item.title}</h3>
              <p className="text-sm text-[#3F4750]">{item.description}</p>

              {item.adminNote && role !== 'admin' && (
                <div className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-xl p-4 text-sm text-[#111111]">
                  <span className="kicker-caps text-[#8E9BAA] block mb-1">YÖNETİCİ NOTU</span>
                  {item.adminNote}
                </div>
              )}

              {role === 'admin' && (
                <div className="pt-3 border-t border-[#E2E4E7] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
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
                      className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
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
                      className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAdminUpdate(item)}
                      className="theme-pill-btn w-full min-h-[42px] px-4 py-2 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800"
                    >
                      GÜNCELLE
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
  const [buildingAddress, setBuildingAddress] = useState(
    rulesData?.buildingAddress ?? 'Çankaya Mah. 1420. Sokak No: 12, Ankara'
  );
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
    setBuildingAddress(rulesData.buildingAddress ?? 'Çankaya Mah. 1420. Sokak No: 12, Ankara');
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
          buildingAddress,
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
      <section aria-labelledby="rules-heading" className="lg:col-span-8 theme-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="kicker-caps text-[#8E9BAA]">YAŞAM STANDARTLARI</p>
            <h2 id="rules-heading" className="font-display text-2xl font-bold uppercase mt-1">
              <span className="text-[#111111]">ORTAK ALAN </span>
              <span className="text-[#8E9BAA]">KURALLARI</span>
            </h2>
          </div>
          {role === 'admin' && !editing && (
            <button
              type="button"
              onClick={startEdit}
              className="theme-pill-btn min-h-[42px] px-4 py-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#111111] border border-[#111111] bg-white hover:bg-[#111111] hover:text-white"
            >
              KURALLARI DÜZENLE
            </button>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4 bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="r-bname" className="block kicker-caps text-[#111111] mb-1">
                  APARTMAN / SİTE ADI
                </label>
                <input
                  id="r-bname"
                  type="text"
                  required
                  value={buildingName}
                  onChange={(e) => setBuildingName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl"
                />
              </div>
              <div>
                <label htmlFor="r-addr" className="block kicker-caps text-[#111111] mb-1">
                  BİNA ADRESİ
                </label>
                <input
                  id="r-addr"
                  type="text"
                  required
                  value={buildingAddress}
                  onChange={(e) => setBuildingAddress(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl"
                />
              </div>
            </div>

            <div>
              <label htmlFor="r-list" className="block kicker-caps text-[#111111] mb-1">
                KURALLAR (HER SATIRA 1 KURAL)
              </label>
              <textarea
                id="r-list"
                rows={6}
                required
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E4E7] rounded-xl"
              />
            </div>

            <div className="pt-2 border-t border-[#E2E4E7] space-y-3">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs uppercase tracking-[0.1em] font-semibold text-[#111111]">
                <input
                  type="checkbox"
                  checked={contactVisible}
                  onChange={(e) => setContactVisible(e.target.checked)}
                  className="w-4 h-4 rounded border-[#8E9BAA]"
                />
                <span>YÖNETİCİ İLETİŞİM BİLGİLERİM SAKİNLERE GÖRÜNÜR OLSUN (AÇIK RIZA)</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Görünecek İsim/Unvan"
                  className="min-h-[42px] px-3 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl"
                />
                <input
                  type="text"
                  value={contactChannel}
                  onChange={(e) => setContactChannel(e.target.value)}
                  placeholder="İletişim Kanalı"
                  className="min-h-[42px] px-3 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl"
                />
                <input
                  type="text"
                  value={officeHours}
                  onChange={(e) => setOfficeHours(e.target.value)}
                  placeholder="Görüşme Saatleri"
                  className="min-h-[42px] px-3 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl"
                />
              </div>
            </div>

            {error && <div className="text-red-700 text-sm font-semibold">{error}</div>}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={busy}
                className="theme-pill-btn min-h-[44px] px-5 py-2 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800"
              >
                KAYDET
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="theme-pill-btn min-h-[44px] px-5 py-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#111111] bg-white border border-[#111111]"
              >
                İPTAL
              </button>
            </div>
          </form>
        ) : (
          <ol className="space-y-3">
            {rulesData.rules.map((rule, idx) => (
              <li key={idx} className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#F5F5F5] border border-[#E2E4E7]">
                <span className="w-7 h-7 rounded-full bg-[#111111] text-white font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="text-sm text-[#111111] leading-relaxed">{rule}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <aside aria-labelledby="contact-heading" className="lg:col-span-4 rounded-[20px] p-6 sm:p-8 bg-[#111111] text-white space-y-5">
        <div>
          <p className="kicker-caps text-[#4FA8DC]">BİNA YÖNETİMİ</p>
          <h2 id="contact-heading" className="font-display text-xl font-bold uppercase mt-1">
            YÖNETİCİ İLETİŞİMİ
          </h2>
        </div>

        {rulesData.managerContact ? (
          <div className="space-y-4 pt-2 border-t border-neutral-800">
            <div>
              <div className="text-[11px] uppercase tracking-[0.12em] text-[#8E9BAA]">SORUMLU YÖNETİCİ</div>
              <div className="font-display text-base font-bold mt-0.5">{rulesData.managerContact.displayName}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.12em] text-[#8E9BAA]">İLETİŞİM KANALI</div>
              <div className="font-mono-tabular text-sm text-white break-words mt-0.5">
                {rulesData.managerContact.contactChannel}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.12em] text-[#8E9BAA]">GÖRÜŞME SAATLERİ</div>
              <div className="text-xs uppercase tracking-[0.08em] text-neutral-300 mt-0.5">
                {rulesData.managerContact.officeHours}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-xs uppercase tracking-[0.1em] text-neutral-300 leading-relaxed pt-2 border-t border-neutral-800">
            YÖNETİCİ İLETİŞİM BİLGİLERİ ŞU ANDA GİZLİ TUTULMAKTADIR. TALEPLERİNİZİ ARIZA VE BAKIM BÖLÜMÜNDEN İLETEBİLİRSİNİZ.
          </div>
        )}
      </aside>
    </div>
  );
};
