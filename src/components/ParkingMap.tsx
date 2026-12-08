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
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-base text-slate-600">
        Otopark krokisi yükleniyor...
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
          <span className="font-mono-tabular text-sm sm:text-base font-bold">{spot.spotCode}</span>
          {isGuest && (
            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950">
              Misafir
            </span>
          )}
        </div>
        <Car
          className={`w-7 h-7 ${isEmpty ? 'opacity-30' : 'opacity-95'}`}
          aria-hidden="true"
        />
        <span
          className={`w-full text-center text-xs sm:text-sm font-bold py-1 rounded-md ${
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
          className={`min-h-[124px] p-3 rounded-xl border-2 transition-colors text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${styleClass} ${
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
        className={`min-h-[124px] p-3 rounded-xl border-2 ${styleClass}`}
      >
        {commonContent}
      </div>
    );
  };

  return (
    <section aria-labelledby="parking-map-heading" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
      {/* Üst Başlık ve Yetkili Ayar Butonu */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <h2 id="parking-map-heading" className="text-xl sm:text-2xl font-bold text-slate-900">
            Canlı Kuş Bakışı Otopark Krokisi
          </h2>
          <p className="text-base text-slate-600">
            {data.config.blockName} · {data.config.floorLabel} —{' '}
            {canToggle
              ? 'Park alanına dokunarak Boş / Dolu durumunu anlık güncelleyebilirsiniz.'
              : 'Salt okunur canlı görünüm (Anlık olarak güncellenir).'}
          </p>
        </div>

        {canConfigure && (
          <button
            type="button"
            onClick={handleOpenConfig}
            className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 text-sm sm:text-base font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors self-start whitespace-nowrap shrink-0"
          >
            <Settings2 className="w-5 h-5" aria-hidden="true" />
            <span>Kroki Düzenini Ayarla</span>
          </button>
        )}
      </div>

      {/* Yönetici Kroki Yapılandırma Formu */}
      {canConfigure && showConfig && (
        <form onSubmit={handleSaveConfig} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Otopark Kapasite ve Blok Düzeni</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="pk-block" className="block text-sm font-semibold text-slate-800 mb-1">
                Blok / Alan Adı
              </label>
              <input
                id="pk-block"
                type="text"
                required
                value={blockName}
                onChange={(e) => setBlockName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="pk-floor" className="block text-sm font-semibold text-slate-800 mb-1">
                Kat Bilgisi
              </label>
              <input
                id="pk-floor"
                type="text"
                required
                value={floorLabel}
                onChange={(e) => setFloorLabel(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="pk-total" className="block text-sm font-semibold text-slate-800 mb-1">
                Toplam Park Alanı (4-48)
              </label>
              <input
                id="pk-total"
                type="number"
                min={4}
                max={48}
                required
                value={totalSpots}
                onChange={(e) => setTotalSpots(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-base font-mono-tabular bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="pk-guest" className="block text-sm font-semibold text-slate-800 mb-1">
                Misafir Alanı Sayısı
              </label>
              <input
                id="pk-guest"
                type="number"
                min={0}
                max={12}
                required
                value={guestSpotsCount}
                onChange={(e) => setGuestSpotsCount(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-base font-mono-tabular bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={savingConfig}
              className="min-h-[46px] px-5 py-2.5 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
            >
              {savingConfig ? 'Kaydediliyor...' : 'Düzeni Kaydet'}
            </button>
            <button
              type="button"
              onClick={() => setShowConfig(false)}
              className="min-h-[46px] px-5 py-2.5 text-base font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl"
            >
              İptal
            </button>
          </div>
        </form>
      )}

      {message && (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-base font-medium text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Özet Sayaç Şeridi */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <div className="text-sm font-medium text-slate-600">Toplam Park Yeri</div>
          <div className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">{data.spots.length}</div>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="text-sm font-semibold text-emerald-800">Boş Yer (Yeşil)</div>
          <div className="text-2xl font-bold text-emerald-900 font-mono-tabular mt-1">{emptyCount}</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="text-sm font-semibold text-red-800">Dolu Yer (Kırmızı)</div>
          <div className="text-2xl font-bold text-red-900 font-mono-tabular mt-1">{occupiedCount}</div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="text-sm font-semibold text-amber-900">Misafir Alanı (Boş/Toplam)</div>
          <div className="text-2xl font-bold text-amber-950 font-mono-tabular mt-1">
            {guestEmptyCount} / {guestTotalCount}
          </div>
        </div>
      </div>

      {/* Kuş Bakışı Mimari Kroki Alanı */}
      <div className="border-2 border-slate-300 rounded-2xl bg-slate-100/80 p-4 sm:p-6 overflow-x-auto">
        <div className="min-w-[600px] space-y-4">
          {/* Üst Park Cepleri (Kuzey Cephe) */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Kuzey Park Sırası
            </div>
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: `repeat(${Math.max(1, northSpots.length)}, minmax(82px, 1fr))` }}
            >
              {northSpots.map(renderSpotTile)}
            </div>
          </div>

          {/* Orta Araç Sürüş Koridoru ve Giriş / Çıkış Yönü */}
          <div className="bg-slate-800 text-white rounded-xl px-4 py-4 flex items-center justify-between gap-4 border-y-2 border-dashed border-slate-500">
            <div className="flex items-center gap-2.5 bg-slate-900 px-3.5 py-2 rounded-lg border border-slate-600 shrink-0">
              <ArrowLeftRight className="w-5 h-5 text-emerald-400" aria-hidden="true" />
              <span className="text-sm font-bold tracking-wide">GİRİŞ / ÇIKIŞ KAPISI</span>
            </div>

            <div className="flex-1 flex items-center justify-center gap-4 text-slate-300 text-sm font-semibold tracking-widest">
              <span aria-hidden="true">← ← ←</span>
              <span>ARAÇ SÜRÜŞ KORİDORU</span>
              <span aria-hidden="true">→ → →</span>
            </div>

            <div className="text-xs font-medium text-slate-300 bg-slate-900/80 px-3 py-1.5 rounded-lg shrink-0">
              Çift Yönlü Geçiş
            </div>
          </div>

          {/* Alt Park Cepleri (Güney Cephe) */}
          <div>
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: `repeat(${Math.max(1, southSpots.length)}, minmax(82px, 1fr))` }}
            >
              {southSpots.map(renderSpotTile)}
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-2">
              Güney Park Sırası
            </div>
          </div>
        </div>
      </div>

      {/* Renk Anahtarı ve Gizlilik Notu */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-sm text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 font-medium text-slate-800">
            <span className="w-4 h-4 rounded bg-emerald-600 inline-block" aria-hidden="true" />
            Yeşil = Boş Yer
          </span>
          <span className="inline-flex items-center gap-2 font-medium text-slate-800">
            <span className="w-4 h-4 rounded bg-red-600 inline-block" aria-hidden="true" />
            Kırmızı = Dolu Yer
          </span>
          <span className="inline-flex items-center gap-2 font-medium text-slate-800">
            <span className="w-4 h-4 rounded bg-amber-400 border border-amber-600 inline-block" aria-hidden="true" />
            Sarı Çerçeve = Misafir Park Alanı
          </span>
        </div>
        <span className="text-xs sm:text-sm text-slate-500">
          Gizlilik kuralı: Park alanları daire no veya plaka ile eşleştirilmez.
        </span>
      </div>
    </section>
  );
};
