import React, { useState } from 'react';
import { ArrowUpRight, Car, Footprints, PlusCircle, Trash2 } from 'lucide-react';
import { apiFetch, formatCurrencyTRY, formatDateTimeTR, formatMonthYear, TURKISH_MONTHS } from '../api.ts';
import type { DueRecord, UserRole, VisitorRecord } from '../types.ts';

interface DuesSectionProps {
  dues: DueRecord[];
  role: UserRole;
  onRefresh: () => Promise<void>;
}

export const DuesSection: React.FC<DuesSectionProps> = ({ dues, role, onRefresh }) => {
  const now = new Date();
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [amount, setAmount] = useState('1600');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleGenerateDues = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch<{ createdCount: number }>('/api/dues/generate', {
        method: 'POST',
        body: JSON.stringify({ year: Number(year), month: Number(month), amount: Number(amount) }),
      });
      setMessage(
        res.createdCount > 0
          ? `${res.createdCount} aktif daire için aylık aidat kaydı oluşturuldu.`
          : 'Seçili dönem için tüm aktif dairelerin aidat kaydı zaten mevcut.'
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Aidat oluşturulamadı.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (due: DueRecord) => {
    setBusyId(due.id);
    setError('');
    try {
      const nextStatus = due.status === 'Ödendi' ? 'Ödenmedi' : 'Ödendi';
      await apiFetch(`/api/dues/${due.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Aidat durumu güncellenemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const unpaidTotal = dues
    .filter((d) => d.status === 'Ödenmedi')
    .reduce((sum, d) => sum + Number(d.amount), 0);

  return (
    <section aria-labelledby="dues-heading" className="theme-card p-6 sm:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kicker-caps text-[#8E9BAA]">
            {role === 'admin' ? 'YÖNETİM TAHSİLAT TAKİBİ' : 'DAİRE ÖDEME GEÇMİŞİ'}
          </p>
          <h2 id="dues-heading" className="font-display text-2xl sm:text-3xl font-bold uppercase">
            <span className="text-[#111111]">AİDAT </span>
            <span className="text-[#8E9BAA]">TAKİBİ</span>
          </h2>
          <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
            {role === 'admin'
              ? 'AYLIK AİDAT DÖNEMLERİ TANIMLAYABİLİR VE ÖDEME DURUMUNU GÜNCELLEYEBİLİRSİNİZ.'
              : 'YALNIZCA KENDİ DAİRENİZE AİT AİDAT KAYITLARI GÖRÜNTÜLENİR.'}
          </p>
        </div>

        {/* Büyük Rakamlı Özet Etiketi */}
        <div className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl px-6 py-4 self-start md:self-auto">
          <div className="font-display text-2xl sm:text-3xl font-bold font-mono-tabular text-[#111111]">
            ₺{new Intl.NumberFormat('tr-TR').format(unpaidTotal)}
          </div>
          <div className="kicker-caps text-[#8E9BAA] mt-0.5">
            {role === 'admin' ? 'BEKLEYEN TAHSİLAT' : 'TOPLAM BORÇ'}
          </div>
        </div>
      </div>

      {role === 'admin' && (
        <form onSubmit={handleGenerateDues} className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold uppercase text-[#111111]">
            AYLIK AİDAT DÖNEMİ OLUŞTUR
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="due-month" className="block kicker-caps text-[#111111] mb-1">
                AY
              </label>
              <select
                id="due-month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              >
                {TURKISH_MONTHS.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="due-year" className="block kicker-caps text-[#111111] mb-1">
                YIL
              </label>
              <input
                id="due-year"
                type="number"
                min={2020}
                max={2100}
                required
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-sm font-mono-tabular bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label htmlFor="due-amount" className="block kicker-caps text-[#111111] mb-1">
                AİDAT TUTARI (TL)
              </label>
              <input
                id="due-amount"
                type="number"
                min={1}
                step="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-sm font-mono-tabular bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="theme-pill-btn inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800 disabled:opacity-60"
          >
            <PlusCircle className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
            <span>{creating ? 'OLUŞTURULUYOR...' : 'AKTİF DAİRELERE TANIMLA'}</span>
          </button>
        </form>
      )}

      {message && (
        <div role="status" className="p-4 rounded-2xl bg-neutral-100 border border-[#E2E4E7] text-sm font-medium text-[#111111]">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      {dues.length === 0 ? (
        <div className="p-8 text-center text-xs uppercase tracking-[0.12em] text-[#8E9BAA] bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl">
          HENÜZ TANIMLANMIŞ AİDAT KAYDI BULUNMAMAKTADIR.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#111111] text-[11px] font-semibold tracking-[0.14em] uppercase text-[#8E9BAA]">
                <th className="py-3.5 px-4">DÖNEM</th>
                {role === 'admin' && <th className="py-3.5 px-4">DAİRE / SAKİN</th>}
                <th className="py-3.5 px-4 text-right">TUTAR</th>
                <th className="py-3.5 px-4">DURUM</th>
                {role === 'admin' && <th className="py-3.5 px-4 text-right">İŞLEM</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E4E7] text-sm">
              {dues.map((d) => {
                const isPaid = d.status === 'Ödendi';
                return (
                  <tr key={d.id} className="hover:bg-[#F5F5F5]/70 transition-colors">
                    <td className="py-4 px-4 font-semibold uppercase tracking-[0.04em] text-[#111111] whitespace-nowrap">
                      {formatMonthYear(d.month, d.year)}
                    </td>
                    {role === 'admin' && (
                      <td className="py-4 px-4 text-[#3F4750]">
                        <span className="font-bold text-[#111111]">{d.apartmentNo}</span>
                        {d.residentName && <span className="text-[#8E9BAA]"> · {d.residentName}</span>}
                      </td>
                    )}
                    <td className="py-4 px-4 text-right font-mono-tabular font-bold text-[#111111] whitespace-nowrap">
                      {formatCurrencyTRY(d.amount)}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-3.5 py-1 rounded-full text-[11px] font-bold tracking-[0.12em] uppercase border ${
                          isPaid
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {isPaid ? 'ÖDENDİ' : 'ÖDENMEDİ'}
                      </span>
                    </td>
                    {role === 'admin' && (
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleToggleStatus(d)}
                          className={`theme-pill-btn min-h-[38px] px-4 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase border ${
                            isPaid
                              ? 'bg-white text-[#111111] border-[#111111] hover:bg-[#F5F5F5]'
                              : 'bg-[#111111] text-white border-[#111111] hover:bg-neutral-800'
                          }`}
                        >
                          {isPaid ? 'ÖDENMEDİ YAP' : 'ÖDENDİ İŞARETLE'}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

interface VisitorsSectionProps {
  visitors: VisitorRecord[];
  role: UserRole;
  onRefresh: () => Promise<void>;
}

function defaultVisitDateTime(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const VisitorsSection: React.FC<VisitorsSectionProps> = ({ visitors, role, onRefresh }) => {
  const [guestName, setGuestName] = useState('');
  const [visitDatetime, setVisitDatetime] = useState(defaultVisitDateTime());
  const [arrivalMode, setArrivalMode] = useState<'Yaya' | 'Araçlı'>('Yaya');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleCreateVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/visitors', {
        method: 'POST',
        body: JSON.stringify({ guestName, visitDatetime, arrivalMode }),
      });
      setGuestName('');
      setMessage('Misafir kaydınız güvenliğe anlık olarak iletildi.');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Misafir kaydı oluşturulamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteVisitor = async (id: number) => {
    setError('');
    try {
      await apiFetch(`/api/visitors/${id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Misafir kaydı silinemedi.');
    }
  };

  return (
    <section aria-labelledby="visitors-heading" className="theme-card p-6 sm:p-8 space-y-6">
      <div className="space-y-1.5">
        <p className="kicker-caps text-[#8E9BAA]">GÜVENLİK İLE ANLIK SENKRONİZASYON</p>
        <h2 id="visitors-heading" className="font-display text-2xl sm:text-3xl font-bold uppercase">
          <span className="text-[#111111]">MİSAFİR </span>
          <span className="text-[#8E9BAA]">BİLDİRİMİ</span>
        </h2>
        <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
          {role === 'resident'
            ? 'BEKLEDİĞİNİZ MİSAFİRİ GÜVENLİĞE BİLDİRİN. PLAKA VEYA TELEFON BİLGİSİ İSTENMEZ.'
            : 'APARTMAN SAKİNLERİNİN OLUŞTURDUĞU MİSAFİR BİLDİRİMLERİ.'}
        </p>
      </div>

      {role === 'resident' && (
        <form onSubmit={handleCreateVisitor} className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold uppercase text-[#111111]">
            YENİ MİSAFİR BİLDİR
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="vis-name" className="block kicker-caps text-[#111111] mb-1">
                MİSAFİR ADI SOYADI
              </label>
              <input
                id="vis-name"
                type="text"
                required
                placeholder="Örn: Caner Yıldız"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label htmlFor="vis-dt" className="block kicker-caps text-[#111111] mb-1">
                GELİŞ TARİHİ VE SAATİ
              </label>
              <input
                id="vis-dt"
                type="datetime-local"
                required
                value={visitDatetime}
                onChange={(e) => setVisitDatetime(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-sm font-mono-tabular bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="block kicker-caps text-[#111111] mb-1">GELİŞ ŞEKLİ</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setArrivalMode('Yaya')}
                  className={`theme-pill-btn min-h-[46px] px-3 py-2 text-xs font-semibold tracking-[0.1em] uppercase border inline-flex items-center justify-center gap-2 ${
                    arrivalMode === 'Yaya'
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#111111] border-[#111111] hover:bg-[#EAEAEA]'
                  }`}
                >
                  <Footprints className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>YAYA</span>
                </button>
                <button
                  type="button"
                  onClick={() => setArrivalMode('Araçlı')}
                  className={`theme-pill-btn min-h-[46px] px-3 py-2 text-xs font-semibold tracking-[0.1em] uppercase border inline-flex items-center justify-center gap-2 ${
                    arrivalMode === 'Araçlı'
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#111111] border-[#111111] hover:bg-[#EAEAEA]'
                  }`}
                >
                  <Car className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ARAÇLI</span>
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="theme-pill-btn min-h-[46px] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800 disabled:opacity-60 inline-flex items-center gap-2"
          >
            <span>{submitting ? 'GÖNDERİLYOR...' : 'GÜVENLİĞE BİLDİR'}</span>
            <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
          </button>
        </form>
      )}

      {message && (
        <div role="status" className="p-4 rounded-2xl bg-neutral-100 border border-[#E2E4E7] text-sm font-medium text-[#111111]">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      {visitors.length === 0 ? (
        <div className="p-8 text-center text-xs uppercase tracking-[0.12em] text-[#8E9BAA] bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl">
          HENÜZ KAYITLI MİSAFİR BİLDİRİMİ BULUNMAMAKTADIR.
        </div>
      ) : (
        <div className="divide-y divide-[#E2E4E7] border border-[#E2E4E7] rounded-2xl overflow-hidden">
          {visitors.map((v) => (
            <div key={v.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F5F5F5]/60">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-display text-base font-bold uppercase text-[#111111]">{v.guestName}</span>
                  {role === 'admin' && (
                    <span className="text-[11px] font-bold tracking-[0.1em] uppercase px-2.5 py-0.5 rounded-full bg-[#111111] text-white">
                      {v.apartmentNo}
                    </span>
                  )}
                  <span
                    className={`text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-0.5 rounded-full border ${
                      v.status === 'Giriş Yaptı'
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white text-[#111111] border-[#111111]'
                    }`}
                  >
                    {v.status}
                  </span>
                </div>
                <div className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA] font-mono-tabular">
                  {formatDateTimeTR(v.visitDatetime)} · {v.arrivalMode}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDeleteVisitor(v.id)}
                className="theme-pill-btn inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 self-start sm:self-center"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>İPTAL ET</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
