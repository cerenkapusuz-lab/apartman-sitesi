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
      {/* Üst Başlık & Özet */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kicker-caps text-[#8E9BAA] inline-flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
            <span>KISITLI OPERASYONEL YETKİ</span>
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase leading-tight">
            <span className="text-[#111111]">GÜVENLİK </span>
            <span className="text-[#8E9BAA]">PANELİ</span>
          </h1>
        </div>

        <div className="bg-white border border-[#E2E4E7] rounded-2xl px-6 py-4 self-start md:self-auto">
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111] font-mono-tabular">
            {visitors.length}
          </div>
          <div className="kicker-caps text-[#8E9BAA]">AKTİF MİSAFİR KAYDI</div>
        </div>
      </div>

      {/* Canlı Kuş Bakışı Otopark Haritası */}
      <ParkingMap data={parking} role="security" onRefresh={onRefreshParking} />

      {/* Aktif Misafir Takip Listesi */}
      <section aria-labelledby="sec-visitors-heading" className="theme-card p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 id="sec-visitors-heading" className="font-display text-2xl font-bold uppercase">
            <span className="text-[#111111]">AKTİF MİSAFİR </span>
            <span className="text-[#8E9BAA]">LİSTESİ</span>
          </h2>
          <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
            YALNIZCA GEÇERLİ ZAMAN DİLİMİNDEKİ MİSAFİRLER GÖSTERİLİR. SÜRESİ GEÇEN KAYITLAR OTOMATİK GİZLENİR.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
            {error}
          </div>
        )}

        {visitors.length === 0 ? (
          <div className="border border-[#E2E4E7] rounded-2xl p-8 text-center text-xs uppercase tracking-[0.12em] text-[#8E9BAA] bg-[#F5F5F5]">
            ŞU ANDA BEKLENEN VEYA İÇERİDE BULUNAN AKTİF MİSAFİR KAYDI YOK.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E4E7] border border-[#E2E4E7] rounded-2xl overflow-hidden">
            {visitors.map((visitor) => {
              const isBusy = updatingId === visitor.id;
              const isEntered = visitor.status === 'Giriş Yaptı';

              return (
                <div
                  key={visitor.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white hover:bg-[#F5F5F5]/60 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display text-lg font-bold uppercase text-[#111111]">
                        {visitor.guestName}
                      </span>
                      <span className="text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-1 rounded-full bg-[#111111] text-white">
                        {visitor.apartmentNo}
                      </span>
                      <span
                        className={`text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-1 rounded-full border ${
                          isEntered
                            ? 'bg-[#111111] text-white border-[#111111]'
                            : 'bg-white text-[#111111] border-[#111111]'
                        }`}
                      >
                        {visitor.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[#111111]">
                        <Clock className="w-3.5 h-3.5 text-[#4FA8DC]" aria-hidden="true" />
                        {formatDateTimeTR(visitor.visitDatetime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#111111]">
                        {visitor.arrivalMode === 'Araçlı' ? (
                          <Car className="w-3.5 h-3.5 text-[#4FA8DC]" aria-hidden="true" />
                        ) : (
                          <Footprints className="w-3.5 h-3.5 text-[#4FA8DC]" aria-hidden="true" />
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
                        className="theme-pill-btn inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800 disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
                        <span>GİRİŞ YAPTI</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleVisitorStatus(visitor.id, 'Çıkış Yaptı')}
                      className="theme-pill-btn inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-[#111111] bg-white border border-[#111111] hover:bg-[#F5F5F5] disabled:opacity-60"
                    >
                      <LogOut className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
                      <span>ÇIKIŞ YAPTI</span>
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
