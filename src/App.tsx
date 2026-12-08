import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Building2,
  KeyRound,
  LogOut,
  Users,
  Car,
  CreditCard,
  Megaphone,
  Wrench,
  LayoutDashboard,
} from 'lucide-react';
import { apiFetch, getSessionToken, setSessionToken, setUnauthorizedHandler } from './api.ts';
import type {
  AnnouncementItem,
  AuthUser,
  DueRecord,
  FinanceData,
  MaintenanceItem,
  ManagedUser,
  ParkingData,
  PollItem,
  RecommendationItem,
  RulesData,
  VisitorRecord,
} from './types.ts';
import { LoginView } from './components/LoginView.tsx';
import { ChangePasswordModal } from './components/ChangePasswordModal.tsx';
import { ParkingMap } from './components/ParkingMap.tsx';
import { SecurityPanel } from './components/SecurityPanel.tsx';
import { AdminUsersSection } from './components/AdminUsersSection.tsx';
import { DuesSection, VisitorsSection } from './components/DuesAndVisitorsSection.tsx';
import { CommunitySection } from './components/CommunitySection.tsx';
import {
  FinanceSection,
  MaintenanceSection,
  RulesAndContactSection,
} from './components/FinanceMaintenanceRulesSection.tsx';

type PortalTab = 'genel' | 'otopark' | 'aidat' | 'topluluk' | 'ariza' | 'kullanicilar';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTab>('genel');
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Domain state (fetched strictly according to role)
  const [parking, setParking] = useState<ParkingData | null>(null);
  const [visitors, setVisitors] = useState<VisitorRecord[]>([]);
  const [dues, setDues] = useState<DueRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [polls, setPolls] = useState<PollItem[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [finance, setFinance] = useState<FinanceData | null>(null);
  const [maintenance, setMaintenance] = useState<MaintenanceItem[]>([]);
  const [rulesData, setRulesData] = useState<RulesData | null>(null);
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  const handleLogout = useCallback(() => {
    setSessionToken(null);
    setUser(null);
    setActiveTab('genel');
    setParking(null);
    setVisitors([]);
    setDues([]);
    setAnnouncements([]);
    setPolls([]);
    setRecommendations([]);
    setFinance(null);
    setMaintenance([]);
    setRulesData(null);
    setManagedUsers([]);
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(handleLogout);
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  const refreshParking = useCallback(async () => {
    const data = await apiFetch<ParkingData>('/api/parking');
    setParking(data);
  }, []);

  const refreshVisitors = useCallback(async () => {
    const data = await apiFetch<{ visitors: VisitorRecord[] }>('/api/visitors');
    setVisitors(data.visitors);
  }, []);

  const refreshAllData = useCallback(async (currentUser: AuthUser) => {
    setLoadingData(true);
    setLoadError('');
    try {
      if (currentUser.role === 'security') {
        const [pk, vis] = await Promise.all([
          apiFetch<ParkingData>('/api/parking'),
          apiFetch<{ visitors: VisitorRecord[] }>('/api/visitors'),
        ]);
        setParking(pk);
        setVisitors(vis.visitors);
        return;
      }

      const basePromises = Promise.all([
        apiFetch<ParkingData>('/api/parking'),
        apiFetch<{ visitors: VisitorRecord[] }>('/api/visitors'),
        apiFetch<{ dues: DueRecord[] }>('/api/dues'),
        apiFetch<{ announcements: AnnouncementItem[] }>('/api/announcements'),
        apiFetch<{ polls: PollItem[] }>('/api/polls'),
        apiFetch<{ recommendations: RecommendationItem[] }>('/api/recommendations'),
        apiFetch<FinanceData>('/api/finance'),
        apiFetch<{ requests: MaintenanceItem[] }>('/api/maintenance'),
        apiFetch<RulesData>('/api/rules'),
      ]);

      const [pk, vis, du, ann, pl, rec, fin, maint, rul] = await basePromises;
      setParking(pk);
      setVisitors(vis.visitors);
      setDues(du.dues);
      setAnnouncements(ann.announcements);
      setPolls(pl.polls);
      setRecommendations(rec.recommendations);
      setFinance(fin);
      setMaintenance(maint.requests);
      setRulesData(rul);

      if (currentUser.role === 'admin') {
        const usr = await apiFetch<{ users: ManagedUser[] }>('/api/users');
        setManagedUsers(usr.users);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Veriler yüklenirken bir sorun oluştu.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Real-time WebSocket connection for instant parking & visitor sync
  useEffect(() => {
    const token = getSessionToken();
    if (!user || !token) return;

    let cancelled = false;

    const connectWs = () => {
      if (cancelled) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        const currentToken = getSessionToken();
        if (currentToken) {
          ws.send(JSON.stringify({ type: 'auth', token: currentToken }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as { type?: string };
          if (msg.type === 'parking:changed') {
            refreshParking().catch(() => {});
          } else if (msg.type === 'visitors:changed') {
            refreshVisitors().catch(() => {});
          }
        } catch {
          // Ignore invalid payloads
        }
      };

      ws.onclose = () => {
        if (!cancelled && getSessionToken()) {
          reconnectTimerRef.current = window.setTimeout(connectWs, 2500);
        }
      };
    };

    connectWs();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [user, refreshParking, refreshVisitors]);

  const handleLoginSuccess = (token: string, loggedUser: AuthUser) => {
    setSessionToken(token);
    setUser(loggedUser);
    setActiveTab('genel');
    refreshAllData(loggedUser);
  };

  if (!user) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  const roleLabel =
    user.role === 'admin' ? 'Yönetici' : user.role === 'security' ? 'Güvenlik Personeli' : user.apartmentNo || 'Sakin';

  const navItems: Array<{ id: PortalTab; label: string; icon: React.ReactNode }> =
    user.role === 'security'
      ? []
      : [
          { id: 'genel', label: 'Genel Bakış', icon: <LayoutDashboard className="w-5 h-5" aria-hidden="true" /> },
          { id: 'otopark', label: 'Otopark ve Misafir', icon: <Car className="w-5 h-5" aria-hidden="true" /> },
          { id: 'aidat', label: 'Aidat ve Kasa', icon: <CreditCard className="w-5 h-5" aria-hidden="true" /> },
          { id: 'topluluk', label: 'Duyuru, Anket, Öneri', icon: <Megaphone className="w-5 h-5" aria-hidden="true" /> },
          { id: 'ariza', label: 'Arıza ve Kurallar', icon: <Wrench className="w-5 h-5" aria-hidden="true" /> },
          ...(user.role === 'admin'
            ? [{ id: 'kullanicilar' as PortalTab, label: 'Sakin & Personel', icon: <Users className="w-5 h-5" aria-hidden="true" /> }]
            : []),
        ];

  const unpaidDuesCount = dues.filter((d) => d.status === 'Ödenmedi').length;
  const openMaintenanceCount = maintenance.filter((m) => m.status !== 'Çözüldü').length;
  const emptyParkingCount = parking ? parking.spots.filter((s) => s.status === 'empty').length : 0;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Üst Başlık Çubuğu (Sade, Yüksek Kontrast, Yaşlı Dostu) */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-lg font-bold text-slate-900 truncate">
                {rulesData?.buildingName || 'Güneş Apartmanı'}
              </div>
              <div className="text-sm text-slate-600 truncate">
                {user.fullName} · <span className="font-semibold text-slate-900">{roleLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm sm:text-base font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>Şifre Değiştir</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm sm:text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Çıkış Yap</span>
            </button>
          </div>
        </div>

        {/* Basit, Büyük Tıklanabilir Navigasyon Sekmeleri (Güvenlik dışındaki roller için) */}
        {navItems.length > 0 && (
          <nav aria-label="Portal menüsü" className="border-t border-slate-200 bg-slate-50/70">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 overflow-x-auto">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 text-sm sm:text-base font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-white text-slate-800 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Ana İçerik */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-8">
        {loadError && (
          <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
            {loadError}
          </div>
        )}

        {loadingData && !parking ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-lg text-slate-600">
            Portal verileri yükleniyor...
          </div>
        ) : user.role === 'security' ? (
          <SecurityPanel
            parking={parking}
            visitors={visitors}
            onRefreshParking={refreshParking}
            onRefreshVisitors={refreshVisitors}
          />
        ) : (
          <>
            {activeTab === 'genel' && (
              <div className="space-y-8">
                {/* Özet Bilgi Kartları (Yüksek Kontrastlı, Büyük Rakamlı) */}
                <section aria-label="Hızlı durum özeti" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('otopark')}
                    className="text-left bg-white border border-slate-200 hover:border-slate-400 rounded-2xl p-5 space-y-1 transition-colors"
                  >
                    <div className="text-sm font-semibold text-slate-600">Otopark Boş Alan</div>
                    <div className="text-3xl font-bold text-emerald-700 font-mono-tabular">
                      {emptyParkingCount} / {parking?.spots.length ?? 0}
                    </div>
                    <div className="text-sm text-slate-500">Canlı krokiyi görüntüle →</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('aidat')}
                    className="text-left bg-white border border-slate-200 hover:border-slate-400 rounded-2xl p-5 space-y-1 transition-colors"
                  >
                    <div className="text-sm font-semibold text-slate-600">
                      {user.role === 'admin' ? 'Ödenmemiş Aidat Kaydı' : 'Ödenmemiş Aidatınız'}
                    </div>
                    <div className={`text-3xl font-bold font-mono-tabular ${unpaidDuesCount > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {unpaidDuesCount}
                    </div>
                    <div className="text-sm text-slate-500">Aidat ve kasa özeti →</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('ariza')}
                    className="text-left bg-white border border-slate-200 hover:border-slate-400 rounded-2xl p-5 space-y-1 transition-colors"
                  >
                    <div className="text-sm font-semibold text-slate-600">Açık Arıza Talebi</div>
                    <div className="text-3xl font-bold text-slate-900 font-mono-tabular">{openMaintenanceCount}</div>
                    <div className="text-sm text-slate-500">Arıza ve bakım takibi →</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('topluluk')}
                    className="text-left bg-white border border-slate-200 hover:border-slate-400 rounded-2xl p-5 space-y-1 transition-colors"
                  >
                    <div className="text-sm font-semibold text-slate-600">Duyuru &amp; Aktif Anket</div>
                    <div className="text-3xl font-bold text-slate-900 font-mono-tabular">
                      {announcements.length} / {polls.filter((p) => p.isActive).length}
                    </div>
                    <div className="text-sm text-slate-500">Duyuru ve oylamalar →</div>
                  </button>
                </section>

                <ParkingMap data={parking} role={user.role} onRefresh={refreshParking} />

                <DuesSection dues={dues} role={user.role} onRefresh={() => refreshAllData(user)} />

                <VisitorsSection visitors={visitors} role={user.role} onRefresh={refreshVisitors} />
              </div>
            )}

            {activeTab === 'otopark' && (
              <div className="space-y-8">
                <ParkingMap data={parking} role={user.role} onRefresh={refreshParking} />
                <VisitorsSection visitors={visitors} role={user.role} onRefresh={refreshVisitors} />
              </div>
            )}

            {activeTab === 'aidat' && (
              <div className="space-y-8">
                <DuesSection dues={dues} role={user.role} onRefresh={() => refreshAllData(user)} />
                <FinanceSection finance={finance} role={user.role} onRefresh={() => refreshAllData(user)} />
              </div>
            )}

            {activeTab === 'topluluk' && (
              <CommunitySection
                announcements={announcements}
                polls={polls}
                recommendations={recommendations}
                role={user.role}
                onRefreshAll={() => refreshAllData(user)}
              />
            )}

            {activeTab === 'ariza' && (
              <div className="space-y-8">
                <MaintenanceSection requests={maintenance} role={user.role} onRefresh={() => refreshAllData(user)} />
                <RulesAndContactSection rulesData={rulesData} role={user.role} onRefresh={() => refreshAllData(user)} />
              </div>
            )}

            {activeTab === 'kullanicilar' && user.role === 'admin' && (
              <AdminUsersSection
                users={managedUsers}
                currentUserId={user.id}
                onRefresh={() => refreshAllData(user)}
              />
            )}
          </>
        )}
      </main>

      {/* Zorunlu veya İsteğe Bağlı Şifre Değiştirme Penceresi */}
      {(user.mustChangePassword || showPasswordModal) && (
        <ChangePasswordModal
          forced={user.mustChangePassword}
          onClose={() => setShowPasswordModal(false)}
          onSuccess={() => {
            setUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
            setShowPasswordModal(false);
          }}
        />
      )}
    </div>
  );
}
