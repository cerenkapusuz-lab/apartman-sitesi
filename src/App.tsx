import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Car,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Users,
  Wrench,
  X,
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
  PublicOverview,
  RecommendationItem,
  RulesData,
  VisitorRecord,
} from './types.ts';
import { LandingPage } from './components/LandingPage.tsx';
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
  const [routePath, setRoutePath] = useState<'/' | '/giris'>(() =>
    window.location.pathname === '/giris' ? '/giris' : '/'
  );
  const [publicOverview, setPublicOverview] = useState<PublicOverview | null>(null);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTab>('genel');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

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

  const navigateTo = useCallback((path: '/' | '/giris') => {
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
    setRoutePath(path);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoutePath(window.location.pathname === '/giris' ? '/giris' : '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadPublicOverview = useCallback(async () => {
    try {
      const data = await apiFetch<PublicOverview>('/api/public/overview');
      setPublicOverview(data);
    } catch {
      // Public overview falls back cleanly if unavailable
    }
  }, []);

  useEffect(() => {
    loadPublicOverview();
  }, [loadPublicOverview]);

  const handleLogout = useCallback(() => {
    setSessionToken(null);
    setUser(null);
    setActiveTab('genel');
    setMobileSidebarOpen(false);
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
    navigateTo('/');
    loadPublicOverview();
  }, [loadPublicOverview, navigateTo]);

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

      const [pk, vis, du, ann, pl, rec, fin, maint, rul] = await Promise.all([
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

  // Real-time WebSocket sync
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
          // Ignore malformed payloads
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

  // Unauthenticated views: Public Landing Page (/) or Dedicated Login Page (/giris)
  if (!user) {
    if (routePath === '/giris') {
      return (
        <LoginView
          buildingName={publicOverview?.buildingName?.toUpperCase() || 'GÜNEŞ APARTMANI'}
          onLoginSuccess={handleLoginSuccess}
          onBackHome={() => navigateTo('/')}
        />
      );
    }
    return <LandingPage overview={publicOverview} onNavigateLogin={() => navigateTo('/giris')} />;
  }

  const buildingName = (rulesData?.buildingName || publicOverview?.buildingName || 'GÜNEŞ APARTMANI').toUpperCase();
  const roleLabel =
    user.role === 'admin' ? 'YÖNETİCİ' : user.role === 'security' ? 'GÜVENLİK' : (user.apartmentNo || 'SAKİN').toUpperCase();

  // Security staff gets restricted operational view only
  if (user.role === 'security') {
    return (
      <div className="min-h-screen bg-[#F2F2F2] text-[#111111] flex flex-col">
        <header className="bg-white border-b border-[#E2E4E7] sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <path d="M3 13L14 4L25 13" stroke="#111111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M6.5 11V24H21.5V11" stroke="#111111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="14" cy="17.5" r="2" fill="#4FA8DC" />
              </svg>
              <div>
                <div className="font-display text-sm font-bold tracking-[0.08em] uppercase">{buildingName}</div>
                <div className="text-[11px] uppercase tracking-[0.12em] text-[#8E9BAA]">
                  {user.fullName} · {roleLabel}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowPasswordModal(true)}
                className="theme-pill-btn inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase border border-[#111111] bg-white hover:bg-[#F5F5F5]"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#4FA8DC]" />
                <span className="hidden sm:inline">ŞİFRE</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="theme-pill-btn inline-flex items-center gap-1.5 px-5 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase bg-[#111111] text-white hover:bg-neutral-800"
              >
                <LogOut className="w-3.5 h-3.5 text-[#4FA8DC]" />
                <span>ÇIKIŞ</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8">
          <SecurityPanel
            parking={parking}
            visitors={visitors}
            onRefreshParking={refreshParking}
            onRefreshVisitors={refreshVisitors}
          />
        </main>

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

  const navItems: Array<{ id: PortalTab; label: string; icon: React.ReactNode }> = [
    { id: 'genel', label: 'GENEL BAKIŞ', icon: <LayoutDashboard className="w-4 h-4" aria-hidden="true" /> },
    { id: 'otopark', label: 'OTOPARK & MİSAFİR', icon: <Car className="w-4 h-4" aria-hidden="true" /> },
    { id: 'aidat', label: 'AİDAT & KASA', icon: <CreditCard className="w-4 h-4" aria-hidden="true" /> },
    { id: 'topluluk', label: 'DUYURU & ANKET', icon: <Megaphone className="w-4 h-4" aria-hidden="true" /> },
    { id: 'ariza', label: 'ARIZA & KURALLAR', icon: <Wrench className="w-4 h-4" aria-hidden="true" /> },
    ...(user.role === 'admin'
      ? [{ id: 'kullanicilar' as PortalTab, label: 'SAKİN & PERSONEL', icon: <Users className="w-4 h-4" aria-hidden="true" /> }]
      : []),
  ];

  const tabHeadingMap: Record<PortalTab, { first: string; second: string }> = {
    genel: { first: 'GENEL', second: 'BAKIŞ' },
    otopark: { first: 'OTOPARK &', second: 'MİSAFİR' },
    aidat: { first: 'AİDAT &', second: 'KASA' },
    topluluk: { first: 'DUYURU &', second: 'TOPLULUK' },
    ariza: { first: 'ARIZA &', second: 'KURALLAR' },
    kullanicilar: { first: 'KULLANICI', second: 'YÖNETİMİ' },
  };

  const unpaidDuesCount = dues.filter((d) => d.status === 'Ödenmedi').length;
  const openMaintenanceCount = maintenance.filter((m) => m.status !== 'Çözüldü').length;
  const emptyParkingCount = parking ? parking.spots.filter((s) => s.status === 'empty').length : 0;

  return (
    <div className="min-h-screen bg-[#F2F2F2] text-[#111111] flex">
      {/* Sol İnce Sidebar (Masaüstü) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#E2E4E7] z-30">
        <div className="h-20 px-6 flex items-center gap-3 border-b border-[#E2E4E7]">
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M3 13L14 4L25 13" stroke="#111111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M6.5 11V24H21.5V11" stroke="#111111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="14" cy="17.5" r="2" fill="#4FA8DC" />
          </svg>
          <span className="font-display text-xs font-bold tracking-[0.08em] uppercase text-[#111111] truncate">
            {buildingName}
          </span>
        </div>

        <nav aria-label="Yan menü" className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`theme-pill-btn w-full flex items-center justify-between gap-2 px-4 py-3 text-[11px] font-semibold tracking-[0.12em] uppercase text-left ${
                  isActive
                    ? 'bg-[#111111] text-white'
                    : 'text-[#3F4750] hover:bg-[#F5F5F5] hover:text-[#111111]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <span className={isActive ? 'text-[#4FA8DC]' : 'text-[#8E9BAA]'}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                {isActive && <ArrowUpRight className="w-3.5 h-3.5 text-[#4FA8DC] shrink-0" />}
              </button>
            );
          })}
        </nav>

        <div className="p-5 border-t border-[#E2E4E7] space-y-1">
          <div className="text-[11px] font-bold tracking-[0.1em] uppercase text-[#111111] truncate">
            {user.fullName}
          </div>
          <div className="text-[11px] uppercase tracking-[0.1em] text-[#8E9BAA]">{roleLabel}</div>
        </div>
      </aside>

      {/* Mobil Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-full bg-white h-full flex flex-col border-r border-[#E2E4E7] z-10">
            <div className="h-20 px-5 flex items-center justify-between border-b border-[#E2E4E7]">
              <span className="font-display text-xs font-bold tracking-[0.08em] uppercase">{buildingName}</span>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label="Menüyü kapat"
                className="w-9 h-9 rounded-full border border-[#E2E4E7] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileSidebarOpen(false);
                    }}
                    className={`theme-pill-btn w-full flex items-center gap-3 px-4 py-3 text-[11px] font-semibold tracking-[0.12em] uppercase text-left ${
                      isActive ? 'bg-[#111111] text-white' : 'text-[#111111] hover:bg-[#F5F5F5]'
                    }`}
                  >
                    <span className={isActive ? 'text-[#4FA8DC]' : 'text-[#8E9BAA]'}>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Sağ Ana İçerik Alanı */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Üst Çubuk: Kullanıcı adı + Hap Şifre/Çıkış butonları */}
        <header className="sticky top-0 z-20 bg-[#F2F2F2]/90 backdrop-blur-md border-b border-[#E2E4E7]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Menüyü aç"
                className="lg:hidden w-10 h-10 rounded-full border border-[#111111] bg-white flex items-center justify-center shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="kicker-caps text-[#8E9BAA] truncate">
                  {user.role === 'admin' ? 'YÖNETİM PANELİ' : 'SAKİN PORTALI'}
                </div>
                <div className="text-xs font-semibold uppercase tracking-[0.1em] text-[#111111] truncate">
                  {roleLabel}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="hidden sm:inline text-xs font-semibold uppercase tracking-[0.1em] text-[#3F4750] mr-1">
                {user.fullName}
              </span>
              <button
                type="button"
                onClick={() => setShowPasswordModal(true)}
                className="theme-pill-btn inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase border border-[#111111] bg-white text-[#111111] hover:bg-[#F5F5F5] whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#4FA8DC]" aria-hidden="true" />
                <span className="hidden sm:inline">ŞİFRE</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="theme-pill-btn inline-flex items-center gap-1.5 px-5 py-2 text-[11px] font-semibold tracking-[0.12em] uppercase bg-[#111111] text-white hover:bg-neutral-800 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 text-[#4FA8DC]" aria-hidden="true" />
                <span>ÇIKIŞ</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
          {/* Sayfa İki Tonlu Başlığı */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2">
            <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase leading-none">
              <span className="text-[#111111]">{tabHeadingMap[activeTab].first} </span>
              <span className="text-[#8E9BAA]">{tabHeadingMap[activeTab].second}</span>
            </h1>
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#8E9BAA]">
              {buildingName} · {roleLabel}
            </div>
          </div>

          {loadError && (
            <div role="alert" className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm font-medium text-red-800">
              {loadError}
            </div>
          )}

          {loadingData && !parking ? (
            <div className="theme-card p-10 text-center text-xs uppercase tracking-[0.14em] text-[#8E9BAA]">
              PORTAL VERİLERİ YÜKLENİYOR...
            </div>
          ) : (
            <>
              {activeTab === 'genel' && (
                <div className="space-y-8">
                  {/* Sağ Üst Stilinde Büyük Rakamlı Özet Kartları (biri siyah vurgulu) */}
                  <section aria-label="Hızlı durum özeti" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab('otopark')}
                      className="group text-left theme-card p-6 hover:border-[#111111] transition-colors flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="font-display text-3xl font-bold text-[#111111] font-mono-tabular">
                          {emptyParkingCount} / {parking?.spots.length ?? 0}
                        </div>
                        <div className="kicker-caps text-[#8E9BAA] mt-1">BOŞ OTOPARK</div>
                      </div>
                      <div className="flex justify-end">
                        <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('aidat')}
                      className="group text-left rounded-[20px] p-6 bg-[#111111] text-white border border-[#111111] hover:bg-neutral-900 transition-colors flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="font-display text-3xl font-bold font-mono-tabular">
                          {unpaidDuesCount}
                        </div>
                        <div className="kicker-caps text-[#8E9BAA] mt-1">
                          {user.role === 'admin' ? 'ÖDENMEMİŞ AİDAT' : 'BEKLEYEN AİDAT'}
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('ariza')}
                      className="group text-left theme-card p-6 hover:border-[#111111] transition-colors flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="font-display text-3xl font-bold text-[#111111] font-mono-tabular">
                          {openMaintenanceCount}
                        </div>
                        <div className="kicker-caps text-[#8E9BAA] mt-1">AÇIK ARIZA TALEBİ</div>
                      </div>
                      <div className="flex justify-end">
                        <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('topluluk')}
                      className="group text-left theme-card p-6 hover:border-[#111111] transition-colors flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="font-display text-3xl font-bold text-[#111111] font-mono-tabular">
                          {announcements.length} / {polls.filter((p) => p.isActive).length}
                        </div>
                        <div className="kicker-caps text-[#8E9BAA] mt-1">DUYURU &amp; ANKET</div>
                      </div>
                      <div className="flex justify-end">
                        <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
                      </div>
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
      </div>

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
