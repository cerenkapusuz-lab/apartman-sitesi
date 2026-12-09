import React, { useState } from 'react';
import { ArrowLeftRight, Car, Settings2 } from 'lucide-react';
import { apiFetch } from '../api.ts';
import type { ParkingData, ParkingSpot, UserRole } from '../types.ts';

interface ParkingMapProps {
  data: ParkingData | null;
  role: UserRole;
  onRefresh: () => Promise<void>;
}

export const ParkingMap: React.FC<ParkingMapProps> = ({ data, role, onRefresh }) => {
  const canToggle = role === 'admin' || role === 'security';
  const canConfigure = role === 'admin';

  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [showConfig, setShowConfig] = useState(false);
  const [blockName, setBlockName] = useState(data?.config.blockName ?? 'A Blok Kapalı Otopark');
  const [floorLabel, setFloorLabel] = useState(data?.config.floorLabel ?? '-1. Kat Otoparkı');
  const [totalSpots, setTotalSpots] = useState(String(data?.config.totalSpots ?? 14));
  const [guestSpotsCount, setGuestSpotsCount] = useState(String(data?.config.guestSpotsCount ?? 2));
  const [savingConfig, setSavingConfig] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (!data) {
    return (
      <div className="theme-card p-8 text-center text-xs uppercase tracking-[0.12em] text-[#8E9BAA]">
        OTOPARK KROKİSİ YÜKLENİYOR...
      </div>
    );
  }

  const northSpots = data.spots.filter((s) => s.rowSide === 'north');
  const southSpots = data.spots.filter((s) => s.rowSide === 'south');
  const emptyCount = data.spots.filter((s) => s.status === 'empty').length;
  const occupiedCount = data.spots.filter((s) => s.status === 'occupied').length;
  const guestEmptyCount = data.spots.filter((s) => s.spotType === 'guest' && s.status === 'empty').length;
  const guestTotalCount = data.spots.filter((s) => s.spotType === 'guest').length;

  const handleToggleSpot = async (spot: ParkingSpot) => {
    if (!canToggle || busyCode) return;
    setBusyCode(spot.spotCode);
    setError('');
    try {
      const nextStatus = spot.status === 'empty' ? 'occupied' : 'empty';
      await apiFetch(`/api/parking/${encodeURIComponent(spot.spotCode)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Park yeri güncellenemedi.');
    } finally {
      setBusyCode(null);
    }
  };

  const handleOpenConfig = () => {
    setBlockName(data.config.blockName);
    setFloorLabel(data.config.floorLabel);
    setTotalSpots(String(data.config.totalSpots));
    setGuestSpotsCount(String(data.config.guestSpotsCount));
    setShowConfig(!showConfig);
    setMessage('');
    setError('');
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setError('');
    setMessage('');
    try {
      await apiFetch('/api/parking/config', {
        method: 'PUT',
        body: JSON.stringify({
          blockName,
          floorLabel,
          totalSpots: Number(totalSpots),
          guestSpotsCount: Number(guestSpotsCount),
        }),
      });
      await onRefresh();
      setMessage('Otopark düzeni güncellendi ve tüm ekranlara yansıtıldı.');
      setShowConfig(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Otopark ayarları kaydedilemedi.');
    } finally {
      setSavingConfig(false);
    }
  };

  const renderSpotTile = (spot: ParkingSpot) => {
    const isEmpty = spot.status === 'empty';
    const isGuest = spot.spotType === 'guest';
    const isBusy = busyCode === spot.spotCode;

    let styleClass = '';
    if (isGuest) {
      styleClass = isEmpty
        ? 'bg-amber-50 border-amber-500 text-amber-950 hover:bg-amber-100'
        : 'bg-red-50 border-red-600 text-red-950 hover:bg-red-100';
    } else {
      styleClass = isEmpty
        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 hover:bg-emerald-100'
        : 'bg-red-50 border-red-500 text-red-950 hover:bg-red-100';
    }

    const commonContent = (
      <div className="flex flex-col items-center justify-between gap-2 h-full w-full">
        <div className="flex items-center justify-between w-full gap-1">
          <span className="font-mono-tabular text-sm font-bold">{spot.spotCode}</span>
          {isGuest && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-amber-200/90 text-amber-950">
              MİSAFİR
            </span>
          )}
        </div>
        <Car className={`w-6 h-6 ${isEmpty ? 'opacity-30' : 'opacity-95'}`} aria-hidden="true" />
        <span
          className={`w-full text-center text-[11px] font-bold tracking-[0.1em] py-1 rounded-full ${
            isEmpty ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
          }`}
        >
          {isEmpty ? 'BOŞ' : 'DOLU'}
        </span>
      </div>
    );

    if (canToggle) {
      return (
        <button
          key={spot.id}
          type="button"
          disabled={isBusy}
          onClick={() => handleToggleSpot(spot)}
          aria-label={`${spot.spotCode} ${isGuest ? 'Misafir park alanı' : 'Park alanı'}, şu an ${
            isEmpty ? 'Boş' : 'Dolu'
          }. Değiştirmek için dokunun.`}
          className={`min-h-[120px] p-3 rounded-2xl border-2 transition-colors text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${styleClass} ${
            isBusy ? 'opacity-60' : ''
          }`}
        >
          {commonContent}
        </button>
      );
    }

    return (
      <div
        key={spot.id}
        aria-label={`${spot.spotCode} ${isGuest ? 'Misafir park alanı' : 'Park alanı'}, ${isEmpty ? 'Boş' : 'Dolu'}`}
        className={`min-h-[120px] p-3 rounded-2xl border-2 ${styleClass}`}
      >
        {commonContent}
      </div>
    );
  };

  return (
    <section aria-labelledby="parking-map-heading" className="theme-card p-6 sm:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kicker-caps text-[#8E9BAA]">
            {data.config.blockName} · {data.config.floorLabel}
          </p>
          <h2 id="parking-map-heading" className="font-display text-2xl sm:text-3xl font-bold uppercase">
            <span className="text-[#111111]">OTOPARK </span>
            <span className="text-[#8E9BAA]">KROKİSİ</span>
          </h2>
          <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
            {canToggle
              ? 'PARK ALANINA DOKUNARAK BOŞ / DOLU DURUMUNU ANLIK GÜNCELLEYEBİLİRSİNİZ.'
              : 'SALT OKUNUR CANLI GÖRÜNÜM — ANLIK OLARAK GÜNCELLENİR.'}
          </p>
        </div>

        {canConfigure && (
          <button
            type="button"
            onClick={handleOpenConfig}
            className="theme-pill-btn inline-flex items-center gap-2 min-h-[44px] px-5 py-2 text-xs font-semibold tracking-[0.12em] uppercase border border-[#111111] bg-white text-[#111111] hover:bg-[#111111] hover:text-white self-start whitespace-nowrap shrink-0"
          >
            <Settings2 className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
            <span>KROKİ DÜZENİNİ AYARLA</span>
          </button>
        )}
      </div>

      {canConfigure && showConfig && (
        <form onSubmit={handleSaveConfig} className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold uppercase text-[#111111]">
            OTOPARK KAPASİTE VE BLOK DÜZENİ
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="pk-block" className="block kicker-caps text-[#111111] mb-1">
                BLOK / ALAN ADI
              </label>
              <input
                id="pk-block"
                type="text"
                required
                value={blockName}
                onChange={(e) => setBlockName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label htmlFor="pk-floor" className="block kicker-caps text-[#111111] mb-1">
                KAT BİLGİSİ
              </label>
              <input
                id="pk-floor"
                type="text"
                required
                value={floorLabel}
                onChange={(e) => setFloorLabel(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label htmlFor="pk-total" className="block kicker-caps text-[#111111] mb-1">
                TOPLAM PARK ALANI (4-48)
              </label>
              <input
                id="pk-total"
                type="number"
                min={4}
                max={48}
                required
                value={totalSpots}
                onChange={(e) => setTotalSpots(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono-tabular bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label htmlFor="pk-guest" className="block kicker-caps text-[#111111] mb-1">
                MİSAFİR ALANI SAYISI
              </label>
              <input
                id="pk-guest"
                type="number"
                min={0}
                max={12}
                required
                value={guestSpotsCount}
                onChange={(e) => setGuestSpotsCount(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono-tabular bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={savingConfig}
              className="theme-pill-btn min-h-[44px] px-5 py-2 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800"
            >
              {savingConfig ? 'KAYDEDİLİYOR...' : 'DÜZENİ KAYDET'}
            </button>
            <button
              type="button"
              onClick={() => setShowConfig(false)}
              className="theme-pill-btn min-h-[44px] px-5 py-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#111111] bg-white border border-[#111111] hover:bg-[#F5F5F5]"
            >
              İPTAL
            </button>
          </div>
        </form>
      )}

      {message && (
        <div role="status" className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Büyük Rakamlı Özet İstatistikler */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-4">
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#111111] font-mono-tabular">
            {data.spots.length}
          </div>
          <div className="kicker-caps text-[#8E9BAA] mt-1">TOPLAM ALAN</div>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4">
          <div className="font-display text-2xl sm:text-3xl font-bold text-emerald-800 font-mono-tabular">
            {emptyCount}
          </div>
          <div className="kicker-caps text-emerald-700 mt-1">BOŞ YER (YEŞİL)</div>
        </div>
        <div className="bg-red-50/70 border border-red-200 rounded-2xl p-4">
          <div className="font-display text-2xl sm:text-3xl font-bold text-red-800 font-mono-tabular">
            {occupiedCount}
          </div>
          <div className="kicker-caps text-red-700 mt-1">DOLU YER (KIRMIZI)</div>
        </div>
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4">
          <div className="font-display text-2xl sm:text-3xl font-bold text-amber-900 font-mono-tabular">
            {guestEmptyCount} / {guestTotalCount}
          </div>
          <div className="kicker-caps text-amber-800 mt-1">MİSAFİR ALANI</div>
        </div>
      </div>

      {/* Kuş Bakışı Mimari Kroki Alanı */}
      <div className="border border-[#111111] rounded-[20px] bg-[#F5F5F5] p-4 sm:p-6 overflow-x-auto">
        <div className="min-w-[600px] space-y-4">
          <div>
            <div className="kicker-caps text-[#8E9BAA] mb-2">KUZEY PARK SIRASI</div>
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: `repeat(${Math.max(1, northSpots.length)}, minmax(82px, 1fr))` }}
            >
              {northSpots.map(renderSpotTile)}
            </div>
          </div>

          <div className="bg-[#111111] text-white rounded-2xl px-4 py-4 flex items-center justify-between gap-4 border-y border-dashed border-neutral-600">
            <div className="flex items-center gap-2.5 bg-neutral-900 px-3.5 py-2 rounded-full border border-neutral-700 shrink-0">
              <ArrowLeftRight className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-[0.12em] uppercase">GİRİŞ / ÇIKIŞ</span>
            </div>

            <div className="flex-1 flex items-center justify-center gap-4 text-neutral-300 text-xs font-semibold tracking-[0.16em] uppercase">
              <span aria-hidden="true">← ← ←</span>
              <span>ARAÇ SÜRÜŞ KORİDORU</span>
              <span aria-hidden="true">→ → →</span>
            </div>

            <div className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#8E9BAA] shrink-0">
              ÇİFT YÖNLÜ
            </div>
          </div>

          <div>
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: `repeat(${Math.max(1, southSpots.length)}, minmax(82px, 1fr))` }}
            >
              {southSpots.map(renderSpotTile)}
            </div>
            <div className="kicker-caps text-[#8E9BAA] mt-2">GÜNEY PARK SIRASI</div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
        <div className="flex flex-wrap items-center gap-4 text-[#111111]">
          <span className="inline-flex items-center gap-2 font-semibold">
            <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 inline-block" aria-hidden="true" />
            YEŞİL = BOŞ
          </span>
          <span className="inline-flex items-center gap-2 font-semibold">
            <span className="w-3.5 h-3.5 rounded-full bg-red-600 inline-block" aria-hidden="true" />
            KIRMIZI = DOLU
          </span>
          <span className="inline-flex items-center gap-2 font-semibold">
            <span className="w-3.5 h-3.5 rounded-full bg-amber-400 border border-amber-600 inline-block" aria-hidden="true" />
            MİSAFİR ALANI
          </span>
        </div>
        <span>GİZLİLİK KURALI: DAİRE NO VEYA PLAKA EŞLEŞTİRİLMEZ.</span>
      </div>
    </section>
  );
};
