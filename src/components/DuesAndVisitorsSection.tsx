import React, { useState } from 'react';
import { CalendarClock, Car, CheckCircle2, CreditCard, Footprints, PlusCircle, Trash2 } from 'lucide-react';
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
    <section aria-labelledby="dues-heading" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 id="dues-heading" className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <CreditCard className="w-6 h-6 text-slate-800" aria-hidden="true" />
            <span>{role === 'admin' ? 'Tüm Daireler Aidat Yönetimi' : 'Dairem Aidat Takibi'}</span>
          </h2>
          <p className="text-base text-slate-600">
            {role === 'admin'
              ? 'Aylık aidat dönemleri tanımlayabilir ve dairelerin ödeme durumunu güncelleyebilirsiniz.'
              : 'Yalnızca kendi dairenize ve dönemlerinize ait aidat kayıtları listelenir. Diğer dairelerin bilgileri gizlidir.'}
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 self-start">
          <div className="text-xs font-semibold text-slate-500">
            {role === 'admin' ? 'Toplam Bekleyen Tahsilat' : 'Güncel Borç Bakiyeniz'}
          </div>
          <div className={`text-xl font-bold font-mono-tabular ${unpaidTotal > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
            {formatCurrencyTRY(unpaidTotal)}
          </div>
        </div>
      </div>

      {role === 'admin' && (
        <form onSubmit={handleGenerateDues} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Aylık Aidat Dönemi Oluştur</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="due-month" className="block text-sm font-semibold text-slate-800 mb-1">
                Ay
              </label>
              <select
                id="due-month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
              >
                {TURKISH_MONTHS.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="due-year" className="block text-sm font-semibold text-slate-800 mb-1">
                Yıl
              </label>
              <input
                id="due-year"
                type="number"
                min={2020}
                max={2100}
                required
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-base font-mono-tabular bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label htmlFor="due-amount" className="block text-sm font-semibold text-slate-800 mb-1">
                Aidat Tutarı (TL)
              </label>
              <input
                id="due-amount"
                type="number"
                min={1}
                step="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 text-base font-mono-tabular bg-white border border-slate-300 rounded-xl"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-xl"
          >
            <PlusCircle className="w-5 h-5" aria-hidden="true" />
            <span>{creating ? 'Oluşturuluyor...' : 'Aktif Dairelere Aidat Tanımla'}</span>
          </button>
        </form>
      )}

      {message && (
        <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-base font-medium text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
          {error}
        </div>
      )}

      {dues.length === 0 ? (
        <div className="p-8 text-center text-base text-slate-600 bg-slate-50 border border-slate-200 rounded-xl">
          Henüz tanımlanmış aidat kaydı bulunmamaktadır.
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-sm font-bold text-slate-700">
                <th className="py-3.5 px-4">Dönem</th>
                {role === 'admin' && <th className="py-3.5 px-4">Daire / Sakin</th>}
                <th className="py-3.5 px-4 text-right">Tutar</th>
                <th className="py-3.5 px-4">Durum</th>
                {role === 'admin' && <th className="py-3.5 px-4 text-right">İşlem</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-base">
              {dues.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="py-4 px-4 font-semibold text-slate-900 whitespace-nowrap">
                    {formatMonthYear(d.month, d.year)}
                  </td>
                  {role === 'admin' && (
                    <td className="py-4 px-4 text-slate-800">
                      <span className="font-bold">{d.apartmentNo}</span>
                      {d.residentName && <span className="text-slate-600"> · {d.residentName}</span>}
                    </td>
                  )}
                  <td className="py-4 px-4 text-right font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                    {formatCurrencyTRY(d.amount)}
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-bold border ${
                        d.status === 'Ödendi'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-900 border-amber-300'
                      }`}
                    >
                      {d.status === 'Ödendi' && <CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
                      {d.status}
                    </span>
                  </td>
                  {role === 'admin' && (
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={busyId === d.id}
                        onClick={() => handleToggleStatus(d)}
                        className={`min-h-[42px] px-4 py-2 text-sm font-semibold rounded-xl transition-colors ${
                          d.status === 'Ödendi'
                            ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {d.status === 'Ödendi' ? 'Ödenmedi Yap' : 'Ödendi İşaretle'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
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
    <section aria-labelledby="visitors-heading" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="space-y-1">
        <h2 id="visitors-heading" className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          <CalendarClock className="w-6 h-6 text-slate-800" aria-hidden="true" />
          <span>Misafir Bildirimi ve Takibi</span>
        </h2>
        <p className="text-base text-slate-600">
          {role === 'resident'
            ? 'Beklediğiniz misafiri güvenlik ekibine bildirin. Gizlilik gereği araç plakası veya telefon numarası istenmez.'
            : 'Apartman sakinlerinin oluşturduğu tüm misafir bildirimleri.'}
        </p>
      </div>

      {role === 'resident' && (
        <form onSubmit={handleCreateVisitor} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Yeni Misafir Bildir</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="vis-name" className="block text-sm font-semibold text-slate-800 mb-1">
                Misafir Adı Soyadı
              </label>
              <input
                id="vis-name"
                type="text"
                required
                placeholder="Örn: Caner Yıldız"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label htmlFor="vis-dt" className="block text-sm font-semibold text-slate-800 mb-1">
                Geliş Tarihi ve Saati
              </label>
              <input
                id="vis-dt"
                type="datetime-local"
                required
                value={visitDatetime}
                onChange={(e) => setVisitDatetime(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2.5 text-base font-mono-tabular bg-white border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1">Geliş Şekli</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setArrivalMode('Yaya')}
                  className={`min-h-[48px] px-3 py-2 text-base font-semibold rounded-xl border inline-flex items-center justify-center gap-2 transition-colors ${
                    arrivalMode === 'Yaya'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <Footprints className="w-4 h-4" aria-hidden="true" />
                  <span>Yaya</span>
                </button>
                <button
                  type="button"
                  onClick={() => setArrivalMode('Araçlı')}
                  className={`min-h-[48px] px-3 py-2 text-base font-semibold rounded-xl border inline-flex items-center justify-center gap-2 transition-colors ${
                    arrivalMode === 'Araçlı'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <Car className="w-4 h-4" aria-hidden="true" />
                  <span>Araçlı</span>
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] px-6 py-3 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-xl"
          >
            {submitting ? 'Gönderiliyor...' : 'Güvenliğe Misafir Bildir'}
          </button>
        </form>
      )}

      {message && (
        <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-base font-medium text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
          {error}
        </div>
      )}

      {visitors.length === 0 ? (
        <div className="p-8 text-center text-base text-slate-600 bg-slate-50 border border-slate-200 rounded-xl">
          Henüz kayıtlı misafir bildiriminiz bulunmamaktadır.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
          {visitors.map((v) => (
            <div key={v.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-lg font-bold text-slate-900">{v.guestName}</span>
                  {role === 'admin' && (
                    <span className="text-sm font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                      {v.apartmentNo}
                    </span>
                  )}
                  <span
                    className={`text-sm font-semibold px-2.5 py-0.5 rounded-lg border ${
                      v.status === 'Giriş Yaptı'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : v.status === 'Çıkış Yaptı'
                          ? 'bg-slate-100 text-slate-700 border-slate-300'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                    }`}
                  >
                    {v.status}
                  </span>
                </div>
                <div className="text-base text-slate-600 font-mono-tabular">
                  {formatDateTimeTR(v.visitDatetime)} · {v.arrivalMode}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDeleteVisitor(v.id)}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl self-start sm:self-center"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>İptal Et</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
