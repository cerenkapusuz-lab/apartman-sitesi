import React, { useState } from 'react';
import { ArrowUpRight, BarChart3, Check, Globe, PlusCircle, Trash2, X } from 'lucide-react';
import { apiFetch, formatDateTimeTR } from '../api.ts';
import type { AnnouncementItem, PollItem, RecommendationItem, UserRole } from '../types.ts';

interface CommunitySectionProps {
  announcements: AnnouncementItem[];
  polls: PollItem[];
  recommendations: RecommendationItem[];
  role: UserRole;
  onRefreshAll: () => Promise<void>;
}

export const CommunitySection: React.FC<CommunitySectionProps> = ({
  announcements,
  polls,
  recommendations,
  role,
  onRefreshAll,
}) => {
  // Duyuru formu (Admin)
  const [annTitle, setAnnTitle] = useState('');
  const [annCategory, setAnnCategory] = useState<'Duyuru' | 'Toplantı Kararı' | 'Acil' | 'Bakım'>('Duyuru');
  const [annContent, setAnnContent] = useState('');
  const [annPublic, setAnnPublic] = useState(false);

  // Anket formu (Admin)
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollClosesAt, setPollClosesAt] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [pollOptionsText, setPollOptionsText] = useState('Evet\nHayır');

  // Komşu tavsiyesi formu (Resident)
  const [recServiceType, setRecServiceType] = useState('');
  const [recProviderName, setRecProviderName] = useState('');
  const [recContactInfo, setRecContactInfo] = useState('');
  const [recComment, setRecComment] = useState('');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await apiFetch('/api/announcements', {
        method: 'POST',
        body: JSON.stringify({
          title: annTitle,
          category: annCategory,
          content: annContent,
          isPublic: annPublic,
        }),
      });
      setAnnTitle('');
      setAnnContent('');
      setAnnPublic(false);
      setFeedback('Duyuru yayınlandı.');
      await onRefreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Duyuru eklenemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePublic = async (item: AnnouncementItem) => {
    setError('');
    try {
      await apiFetch(`/api/announcements/${item.id}/public`, {
        method: 'PATCH',
        body: JSON.stringify({ isPublic: !item.isPublic }),
      });
      await onRefreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yayın görünürlüğü güncellenemedi.');
    }
  };

  const handleDeleteAnnouncement = async (id: number) => {
    setError('');
    try {
      await apiFetch(`/api/announcements/${id}`, { method: 'DELETE' });
      await onRefreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Duyuru silinemedi.');
    }
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const options = pollOptionsText
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      await apiFetch('/api/polls', {
        method: 'POST',
        body: JSON.stringify({ question: pollQuestion, closesAt: pollClosesAt, options }),
      });
      setPollQuestion('');
      setPollOptionsText('Evet\nHayır');
      setFeedback('Yeni anket oluşturuldu.');
      await onRefreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Anket oluşturulamadı.');
    } finally {
      setBusy(false);
    }
  };

  const handleVote = async (pollId: number, optionId: number) => {
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await apiFetch(`/api/polls/${pollId}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionId }),
      });
      setFeedback('Daireniz adına gizli oyunuz kaydedildi.');
      await onRefreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Oy kaydedilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePoll = async (pollId: number) => {
    setError('');
    try {
      await apiFetch(`/api/polls/${pollId}`, { method: 'DELETE' });
      await onRefreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Anket silinemedi.');
    }
  };

  const handleCreateRecommendation = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      const res = await apiFetch<{ message: string }>('/api/recommendations', {
        method: 'POST',
        body: JSON.stringify({
          serviceType: recServiceType,
          providerName: recProviderName,
          contactInfo: recContactInfo,
          comment: recComment,
        }),
      });
      setRecServiceType('');
      setRecProviderName('');
      setRecContactInfo('');
      setRecComment('');
      setFeedback(res.message);
      await onRefreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tavsiye gönderilemedi.');
    } finally {
      setBusy(false);
    }
  };

  const handleModerateRec = async (id: number, status: 'approved' | 'rejected') => {
    setError('');
    try {
      await apiFetch(`/api/recommendations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await onRefreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tavsiye durumu güncellenemedi.');
    }
  };

  const handleDeleteRec = async (id: number) => {
    setError('');
    try {
      await apiFetch(`/api/recommendations/${id}`, { method: 'DELETE' });
      await onRefreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tavsiye silinemedi.');
    }
  };

  return (
    <div className="space-y-8">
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

      {/* 1. DUYURULAR VE TOPLANTI KARARLARI */}
      <section aria-labelledby="announcements-heading" className="theme-card p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="kicker-caps text-[#8E9BAA]">YÖNETİM BİLDİRİMLERİ</p>
          <h2 id="announcements-heading" className="font-display text-2xl sm:text-3xl font-bold uppercase">
            <span className="text-[#111111]">DUYURULAR &amp; </span>
            <span className="text-[#8E9BAA]">TOPLANTI KARARLARI</span>
          </h2>
        </div>

        {role === 'admin' && (
          <form onSubmit={handleCreateAnnouncement} className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5 space-y-4">
            <h3 className="font-display text-base font-bold uppercase text-[#111111]">
              YENİ DUYURU VEYA KARAR YAYINLA
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="ann-title" className="block kicker-caps text-[#111111] mb-1">
                  BAŞLIK
                </label>
                <input
                  id="ann-title"
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Örn: Bahçe Düzenleme Toplantı Kararı"
                  className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label htmlFor="ann-cat" className="block kicker-caps text-[#111111] mb-1">
                  KATEGORİ
                </label>
                <select
                  id="ann-cat"
                  value={annCategory}
                  onChange={(e) => setAnnCategory(e.target.value as 'Duyuru' | 'Toplantı Kararı' | 'Acil' | 'Bakım')}
                  className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
                >
                  <option value="Duyuru">Duyuru</option>
                  <option value="Toplantı Kararı">Toplantı Kararı</option>
                  <option value="Bakım">Bakım</option>
                  <option value="Acil">Acil</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="ann-body" className="block kicker-caps text-[#111111] mb-1">
                AÇIKLAMA
              </label>
              <textarea
                id="ann-body"
                rows={3}
                required
                value={annContent}
                onChange={(e) => setAnnContent(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
            <label className="inline-flex items-center gap-2.5 cursor-pointer text-xs uppercase tracking-[0.1em] text-[#111111]">
              <input
                type="checkbox"
                checked={annPublic}
                onChange={(e) => setAnnPublic(e.target.checked)}
                className="w-4 h-4 rounded border-[#8E9BAA]"
              />
              <span>ANA SAYFADA HERKESE AÇIK GÖSTER</span>
            </label>
            <div>
              <button
                type="submit"
                disabled={busy}
                className="theme-pill-btn inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800"
              >
                <PlusCircle className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
                <span>YAYINLA</span>
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {announcements.map((a) => (
            <article key={a.id} className="border border-[#E2E4E7] rounded-2xl p-6 flex flex-col justify-between gap-4 bg-white hover:border-[#111111] transition-colors">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.12em] uppercase">
                  <span
                    className={`px-3 py-0.5 rounded-full border ${
                      a.category === 'Acil'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-[#F5F5F5] text-[#111111] border-[#E2E4E7]'
                    }`}
                  >
                    {a.category}
                  </span>
                  <time className="font-mono-tabular text-[#8E9BAA]">{formatDateTimeTR(a.createdAt)}</time>
                </div>
                <h3 className="font-display text-lg font-bold uppercase text-[#111111]">{a.title}</h3>
                <p className="text-sm text-[#3F4750] leading-relaxed">{a.content}</p>
              </div>
              <div className="pt-3 border-t border-[#E2E4E7] flex items-center justify-between gap-3">
                {role === 'admin' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTogglePublic(a)}
                      className={`theme-pill-btn inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold tracking-[0.1em] uppercase border ${
                        a.isPublic
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#8E9BAA] border-[#E2E4E7] hover:border-[#111111] hover:text-[#111111]'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5 text-[#4FA8DC]" aria-hidden="true" />
                      <span>{a.isPublic ? 'HERKESE AÇIK' : 'SADECE SAKİNLER'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAnnouncement(a.id)}
                      className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-semibold uppercase text-red-700 hover:bg-red-50 rounded-full"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>KALDIR</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#8E9BAA]">DUYURU KAYDI</span>
                )}
                <ArrowUpRight className="w-4 h-4 text-[#4FA8DC] shrink-0" aria-hidden="true" />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 2. APARTMAN ANKETLERİ */}
      <section aria-labelledby="polls-heading" className="theme-card p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="kicker-caps text-[#8E9BAA]">DAİRE BAŞINA 1 GİZLİ OY</p>
          <h2 id="polls-heading" className="font-display text-2xl sm:text-3xl font-bold uppercase">
            <span className="text-[#111111]">APARTMAN </span>
            <span className="text-[#8E9BAA]">ANKETLERİ</span>
          </h2>
          <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
            OYLAR TAMAMEN GİZLİDİR; HANGİ DAİRENİN HANGİ SEÇENEĞE OY VERDİĞİ GÖRÜNTÜLENEMEZ.
          </p>
        </div>

        {role === 'admin' && (
          <form onSubmit={handleCreatePoll} className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5 space-y-4">
            <h3 className="font-display text-base font-bold uppercase text-[#111111]">YENİ ANKET BAŞLAT</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="poll-q" className="block kicker-caps text-[#111111] mb-1">
                  ANKET SORUSU
                </label>
                <input
                  id="poll-q"
                  type="text"
                  required
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Örn: Dış cephe boyası rengi tercihiniz nedir?"
                  className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label htmlFor="poll-close" className="block kicker-caps text-[#111111] mb-1">
                  SON OY TARİHİ
                </label>
                <input
                  id="poll-close"
                  type="date"
                  required
                  value={pollClosesAt}
                  onChange={(e) => setPollClosesAt(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2 text-sm font-mono-tabular bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="poll-opts" className="block kicker-caps text-[#111111] mb-1">
                SEÇENEKLER (HER SATIRA BİR SEÇENEK)
              </label>
              <textarea
                id="poll-opts"
                rows={3}
                required
                value={pollOptionsText}
                onChange={(e) => setPollOptionsText(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="theme-pill-btn min-h-[46px] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800"
            >
              ANKETİ YAYINLA
            </button>
          </form>
        )}

        <div className="space-y-4">
          {polls.map((poll) => (
            <div key={poll.id} className="border border-[#E2E4E7] rounded-2xl p-5 sm:p-6 space-y-4 bg-white">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold uppercase text-[#111111]">{poll.question}</h3>
                <div className="flex items-center gap-3 text-xs uppercase tracking-[0.1em] text-[#8E9BAA] shrink-0">
                  <span className="inline-flex items-center gap-1 font-mono-tabular text-[#111111] font-semibold">
                    <BarChart3 className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
                    {poll.totalVotes} OY
                  </span>
                  <span className="font-mono-tabular">SON: {poll.closesAt}</span>
                  {role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => handleDeletePoll(poll.id)}
                      className="text-red-700 hover:underline font-semibold"
                    >
                      SİL
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                {poll.options.map((opt) => {
                  const pct = poll.totalVotes > 0 ? Math.round((opt.voteCount / poll.totalVotes) * 100) : 0;
                  const canVote = role === 'resident' && poll.isActive && !poll.hasVoted;

                  return (
                    <div key={opt.id} className="border border-[#E2E4E7] rounded-2xl p-4 space-y-2.5 bg-[#F5F5F5]/60">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#111111]">{opt.optionText}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono-tabular font-bold text-[#111111]">
                            {opt.voteCount} OY (%{pct})
                          </span>
                          {canVote && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleVote(poll.id, opt.id)}
                              className="theme-pill-btn min-h-[38px] px-4 py-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-white bg-[#111111] hover:bg-neutral-800"
                            >
                              OY VER
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="w-full h-2 bg-[#E2E4E7] rounded-full overflow-hidden">
                        <div className="h-full bg-[#111111] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {role === 'resident' && poll.hasVoted && (
                <div className="text-[11px] font-bold tracking-[0.12em] uppercase text-white bg-[#111111] px-4 py-1.5 rounded-full inline-block">
                  DAİRENİZ BU ANKETTE GİZLİ OYUNU KULLANMIŞTIR
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 3. KOMŞU TAVSİYELERİ */}
      <section aria-labelledby="rec-heading" className="theme-card p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="kicker-caps text-[#8E9BAA]">ANONİM HİZMET ÖNERİ PANOSU</p>
          <h2 id="rec-heading" className="font-display text-2xl sm:text-3xl font-bold uppercase">
            <span className="text-[#111111]">KOMŞU </span>
            <span className="text-[#8E9BAA]">TAVSİYELERİ</span>
          </h2>
          <p className="text-xs uppercase tracking-[0.1em] text-[#8E9BAA]">
            DAİRE BİLGİSİ GİZLİ TUTULARAK &ldquo;APARTMAN SAKİNİ ÖNERİSİ&rdquo; OLARAK YÖNETİCİ ONAYI SONRASI YAYINLANIR.
          </p>
        </div>

        {role === 'resident' && (
          <form onSubmit={handleCreateRecommendation} className="bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl p-5 space-y-4">
            <h3 className="font-display text-base font-bold uppercase text-[#111111]">
              ANONİM HİZMET ÖNERİSİ PAYLAŞ
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="rec-type" className="block kicker-caps text-[#111111] mb-1">
                  HİZMET TÜRÜ
                </label>
                <input
                  id="rec-type"
                  type="text"
                  required
                  value={recServiceType}
                  onChange={(e) => setRecServiceType(e.target.value)}
                  placeholder="Örn: Su Tesisatçısı"
                  className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label htmlFor="rec-provider" className="block kicker-caps text-[#111111] mb-1">
                  FİRMA / KİŞİ ADI
                </label>
                <input
                  id="rec-provider"
                  type="text"
                  required
                  value={recProviderName}
                  onChange={(e) => setRecProviderName(e.target.value)}
                  placeholder="Örn: Yıldız Teknik"
                  className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label htmlFor="rec-contact" className="block kicker-caps text-[#111111] mb-1">
                  İLETİŞİM BİLGİSİ
                </label>
                <input
                  id="rec-contact"
                  type="text"
                  required
                  value={recContactInfo}
                  onChange={(e) => setRecContactInfo(e.target.value)}
                  placeholder="Firma/Usta telefonu"
                  className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="rec-comment" className="block kicker-caps text-[#111111] mb-1">
                KISA YORUMUNUZ
              </label>
              <textarea
                id="rec-comment"
                rows={2}
                required
                value={recComment}
                onChange={(e) => setRecComment(e.target.value)}
                placeholder="Deneyiminizi kısaca paylaşınız..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E4E7] rounded-xl focus:outline-none focus:border-[#111111]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="theme-pill-btn min-h-[46px] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-white bg-[#111111] hover:bg-neutral-800 inline-flex items-center gap-2"
            >
              <span>ONAYA GÖNDER (ANONİM)</span>
              <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" />
            </button>
          </form>
        )}

        {recommendations.length === 0 ? (
          <div className="p-8 text-center text-xs uppercase tracking-[0.12em] text-[#8E9BAA] bg-[#F5F5F5] border border-[#E2E4E7] rounded-2xl">
            HENÜZ YAYINLANMIŞ KOMŞU TAVSİYESİ BULUNMAMAKTADIR.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((r) => (
              <div key={r.id} className="border border-[#E2E4E7] rounded-2xl p-6 space-y-3 bg-white hover:border-[#111111] transition-colors flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-1 rounded-full bg-[#111111] text-white">
                      {r.serviceType}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8E9BAA]">
                      {r.authorLabel}
                    </span>
                  </div>
                  <div>
                    <div className="font-display text-lg font-bold uppercase text-[#111111]">{r.providerName}</div>
                    <div className="text-sm font-mono-tabular font-semibold text-[#3F4750] mt-0.5">{r.contactInfo}</div>
                  </div>
                  <p className="text-sm text-[#3F4750] leading-relaxed">{r.comment}</p>
                </div>

                {role === 'admin' ? (
                  <div className="pt-3 border-t border-[#E2E4E7] flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-bold tracking-[0.1em] uppercase px-3 py-0.5 rounded-full border ${
                        r.status === 'approved'
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : r.status === 'rejected'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-white text-[#111111] border-[#111111]'
                      }`}
                    >
                      {r.status === 'approved' ? 'ONAYLI' : r.status === 'rejected' ? 'REDDEDİLDİ' : 'BEKLİYOR'}
                    </span>

                    <div className="flex items-center gap-2">
                      {r.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleModerateRec(r.id, 'approved')}
                          className="theme-pill-btn inline-flex items-center gap-1 px-3.5 py-1.5 text-[11px] font-semibold uppercase text-white bg-[#111111] hover:bg-neutral-800"
                        >
                          <Check className="w-3.5 h-3.5 text-[#4FA8DC]" />
                          <span>ONAYLA</span>
                        </button>
                      )}
                      {r.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleModerateRec(r.id, 'rejected')}
                          className="theme-pill-btn inline-flex items-center gap-1 px-3.5 py-1.5 text-[11px] font-semibold uppercase text-[#111111] border border-[#111111] bg-white hover:bg-[#F5F5F5]"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>REDDET</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteRec(r.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold uppercase text-red-700 hover:bg-red-50 rounded-full"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>SİL</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end pt-1">
                    <ArrowUpRight className="w-4 h-4 text-[#4FA8DC]" aria-hidden="true" />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
