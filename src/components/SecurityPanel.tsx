import React, { useState } from 'react';
import { Car, CheckCircle2, Clock, Footprints, LogOut, Shield } from 'lucide-react';
import { apiFetch, formatDateTimeTR } from '../api.ts';
import type { ParkingData, VisitorRecord } from '../types.ts';
import { ParkingMap } from './ParkingMap.tsx';

interface SecurityPanelProps {
  parking: ParkingData | null;
  visitors: VisitorRecord[];
  onRefreshParking: () => Promise<void>;
  onRefreshVisitors: () => Promise<void>;
}

export const SecurityPanel: React.FC<SecurityPanelProps> = ({
  parking,
  visitors,
  onRefreshParking,
  onRefreshVisitors,
}) => {
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const handleVisitorStatus = async (id: number, status: 'Giriş Yaptı' | 'Çıkış Yaptı') => {
    setUpdatingId(id);
    setError('');
    try {
      await apiFetch(`/api/visitors/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await onRefreshVisitors();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Misafir durumu güncellenemedi.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Kısıtlı Operasyonel Yetki Bilgilendirmesi */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6 text-emerald-400" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">Güvenlik Operasyon Paneli</h1>
            <p className="text-sm sm:text-base text-slate-300 mt-0.5">
              Otopark doluluk durumunu anlık güncelleyebilir ve gün içindeki aktif misafir giriş-çıkışlarını yönetebilirsiniz.
            </p>
          </div>
        </div>
      </div>

      {/* Canlı Kuş Bakışı Otopark Haritası */}
      <ParkingMap data={parking} role="security" onRefresh={onRefreshParking} />

      {/* Aktif Misafir Takip Listesi */}
      <section aria-labelledby="sec-visitors-heading" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 id="sec-visitors-heading" className="text-xl sm:text-2xl font-bold text-slate-900">
              Aktif Misafir Listesi
            </h2>
            <p className="text-base text-slate-600 mt-0.5">
              Yalnızca geçerli zaman dilimindeki misafirler gösterilir. Süresi geçen kayıtlar otomatik gizlenir.
            </p>
          </div>
          <div className="text-base font-semibold text-slate-700 bg-slate-100 px-4 py-2 rounded-xl font-mono-tabular self-start">
            {visitors.length} Aktif Kayıt
          </div>
        </div>

        {error && (
          <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
            {error}
          </div>
        )}

        {visitors.length === 0 ? (
          <div className="border border-slate-200 rounded-xl p-8 text-center text-base text-slate-600 bg-slate-50">
            Şu anda beklenen veya içeride bulunan aktif misafir kaydı yok.
          </div>
        ) : (
          <div className="space-y-3">
            {visitors.map((visitor) => {
              const isBusy = updatingId === visitor.id;
              const isEntered = visitor.status === 'Giriş Yaptı';

              return (
                <div
                  key={visitor.id}
                  className="border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50/60"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-lg font-bold text-slate-900">{visitor.guestName}</span>
                      <span className="text-sm font-bold px-2.5 py-1 rounded-lg bg-slate-900 text-white">
                        {visitor.apartmentNo}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-sm font-semibold px-2.5 py-1 rounded-lg border ${
                          isEntered
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-900 border-amber-200'
                        }`}
                      >
                        {visitor.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-base text-slate-600">
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                        <Clock className="w-4 h-4 text-slate-500" aria-hidden="true" />
                        {formatDateTimeTR(visitor.visitDatetime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        {visitor.arrivalMode === 'Araçlı' ? (
                          <Car className="w-4 h-4 text-slate-700" aria-hidden="true" />
                        ) : (
                          <Footprints className="w-4 h-4 text-slate-700" aria-hidden="true" />
                        )}
                        {visitor.arrivalMode}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {visitor.status === 'Bekleniyor' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleVisitorStatus(visitor.id, 'Giriş Yaptı')}
                        className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 text-base font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-xl transition-colors"
                      >
                        <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                        <span>Giriş Yaptı</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleVisitorStatus(visitor.id, 'Çıkış Yaptı')}
                      className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 text-base font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-60 rounded-xl transition-colors"
                    >
                      <LogOut className="w-5 h-5" aria-hidden="true" />
                      <span>Çıkış Yaptı</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
