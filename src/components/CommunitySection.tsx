import React, { useState } from 'react';
import { BarChart3, Check, Megaphone, MessageSquareHeart, PlusCircle, Trash2, Vote, X } from 'lucide-react';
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
        body: JSON.stringify({ title: annTitle, category: annCategory, content: annContent }),
      });
      setAnnTitle('');
      setAnnContent('');
      setFeedback('Duyuru yayınlandı.');
      await onRefreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Duyuru eklenemedi.');
    } finally {
      setBusy(false);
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
        <div role="status" className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-base font-medium text-emerald-900">
          {feedback}
        </div>
      )}
      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-base font-medium text-red-800">
          {error}
        </div>
      )}

      {/* 1. DUYURULAR VE TOPLANTI KARARLARI */}
      <section aria-labelledby="announcements-heading" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
        <div>
          <h2 id="announcements-heading" className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Megaphone className="w-6 h-6 text-slate-800" aria-hidden="true" />
            <span>Duyurular ve Toplantı Kararları</span>
          </h2>
          <p className="text-base text-slate-600 mt-0.5">
            Apartman yönetimi tarafından paylaşılan güncel duyuru, bakım takvimi ve toplantı kararları.
          </p>
        </div>

        {role === 'admin' && (
          <form onSubmit={handleCreateAnnouncement} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Yeni Duyuru veya Karar Yayınla</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="ann-title" className="block text-sm font-semibold text-slate-800 mb-1">
                  Başlık
                </label>
                <input
                  id="ann-title"
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Örn: Bahçe Düzenleme Toplantı Kararı"
                  className="w-full min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label htmlFor="ann-cat" className="block text-sm font-semibold text-slate-800 mb-1">
                  Kategori
                </label>
                <select
                  id="ann-cat"
                  value={annCategory}
                  onChange={(e) => setAnnCategory(e.target.value as 'Duyuru' | 'Toplantı Kararı' | 'Acil' | 'Bakım')}
                  className="w-full min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
                >
                  <option value="Duyuru">Duyuru</option>
                  <option value="Toplantı Kararı">Toplantı Kararı</option>
                  <option value="Bakım">Bakım</option>
                  <option value="Acil">Acil</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="ann-body" className="block text-sm font-semibold text-slate-800 mb-1">
                Açıklama
              </label>
              <textarea
                id="ann-body"
                rows={3}
                required
                value={annContent}
                onChange={(e) => setAnnContent(e.target.value)}
                className="w-full px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
            >
              <PlusCircle className="w-5 h-5" aria-hidden="true" />
              <span>Yayınla</span>
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {announcements.map((a) => (
            <article key={a.id} className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 bg-slate-50/40">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-sm text-slate-600">
                  <span
                    className={`font-bold px-2.5 py-0.5 rounded-lg border ${
                      a.category === 'Acil'
                        ? 'bg-red-50 text-red-800 border-red-200'
                        : a.category === 'Bakım'
                          ? 'bg-amber-50 text-amber-900 border-amber-200'
                          : 'bg-slate-100 text-slate-800 border-slate-300'
                    }`}
                  >
                    {a.category}
                  </span>
                  <time className="font-mono-tabular">{formatDateTimeTR(a.createdAt)}</time>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{a.title}</h3>
                <p className="text-base text-slate-700 leading-relaxed">{a.content}</p>
              </div>
              {role === 'admin' && (
                <div className="pt-2 border-t border-slate-200 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleDeleteAnnouncement(a.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Kaldır</span>
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* 2. APARTMAN ANKETLERİ (Daire başına 1 gizli oy) */}
      <section aria-labelledby="polls-heading" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
        <div>
          <h2 id="polls-heading" className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Vote className="w-6 h-6 text-slate-800" aria-hidden="true" />
            <span>Apartman Anketleri (Daire Başına 1 Gizli Oy)</span>
          </h2>
          <p className="text-base text-slate-600 mt-0.5">
            Oylar tamamen gizlidir; hangi dairenin hangi seçeneğe oy verdiği yönetici dahil kimse tarafından görüntülenemez.
          </p>
        </div>

        {role === 'admin' && (
          <form onSubmit={handleCreatePoll} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Yeni Anket Başlat</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="poll-q" className="block text-sm font-semibold text-slate-800 mb-1">
                  Anket Sorusu
                </label>
                <input
                  id="poll-q"
                  type="text"
                  required
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="Örn: Dış cephe boyası rengi tercihiniz nedir?"
                  className="w-full min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label htmlFor="poll-close" className="block text-sm font-semibold text-slate-800 mb-1">
                  Son Oy Tarihi
                </label>
                <input
                  id="poll-close"
                  type="date"
                  required
                  value={pollClosesAt}
                  onChange={(e) => setPollClosesAt(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2 text-base font-mono-tabular bg-white border border-slate-300 rounded-xl"
                />
              </div>
            </div>
            <div>
              <label htmlFor="poll-opts" className="block text-sm font-semibold text-slate-800 mb-1">
                Seçenekler (Her satıra bir seçenek yazınız)
              </label>
              <textarea
                id="poll-opts"
                rows={3}
                required
                value={pollOptionsText}
                onChange={(e) => setPollOptionsText(e.target.value)}
                className="w-full px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[46px] px-5 py-2.5 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
            >
              Anketi Yayınla
            </button>
          </form>
        )}

        <div className="space-y-4">
          {polls.map((poll) => (
            <div key={poll.id} className="border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-slate-900">{poll.question}</h3>
                <div className="flex items-center gap-3 text-sm text-slate-600 shrink-0">
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <BarChart3 className="w-4 h-4" aria-hidden="true" />
                    {poll.totalVotes} Toplam Oy
                  </span>
                  <span className="font-mono-tabular">Son: {poll.closesAt}</span>
                  {role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => handleDeletePoll(poll.id)}
                      className="text-red-700 hover:underline font-semibold"
                    >
                      Sil
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                {poll.options.map((opt) => {
                  const pct = poll.totalVotes > 0 ? Math.round((opt.voteCount / poll.totalVotes) * 100) : 0;
                  const canVote = role === 'resident' && poll.isActive && !poll.hasVoted;

                  return (
                    <div key={opt.id} className="border border-slate-200 rounded-xl p-3.5 space-y-2 bg-slate-50/50">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span className="text-base font-semibold text-slate-900">{opt.optionText}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-mono-tabular font-bold text-slate-700">
                            {opt.voteCount} oy (%{pct})
                          </span>
                          {canVote && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleVote(poll.id, opt.id)}
                              className="min-h-[40px] px-4 py-1.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                            >
                              Oy Ver
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-slate-800 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {role === 'resident' && poll.hasVoted && (
                <div className="text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-lg inline-block">
                  Daireniz bu ankette gizli oyunu kullanmıştır.
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 3. KOMŞU TAVSİYELERİ (Hizmet Öneri Panosu - Tamamen Anonim) */}
      <section aria-labelledby="rec-heading" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
        <div>
          <h2 id="rec-heading" className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <MessageSquareHeart className="w-6 h-6 text-slate-800" aria-hidden="true" />
            <span>Komşu Tavsiyeleri (Hizmet Öneri Panosu)</span>
          </h2>
          <p className="text-base text-slate-600 mt-0.5">
            Memnun kalınan usta, tesisatçı ve hizmet önerileri daire bilgisi gizli tutularak &ldquo;Apartman Sakini Önerisi&rdquo; olarak yönetici onayı sonrası yayınlanır.
          </p>
        </div>

        {role === 'resident' && (
          <form onSubmit={handleCreateRecommendation} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Anonim Hizmet Önerisi Paylaş</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="rec-type" className="block text-sm font-semibold text-slate-800 mb-1">
                  Hizmet Türü
                </label>
                <input
                  id="rec-type"
                  type="text"
                  required
                  value={recServiceType}
                  onChange={(e) => setRecServiceType(e.target.value)}
                  placeholder="Örn: Su Tesisatçısı, Temizlik"
                  className="w-full min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label htmlFor="rec-provider" className="block text-sm font-semibold text-slate-800 mb-1">
                  Firma / Kişi Adı
                </label>
                <input
                  id="rec-provider"
                  type="text"
                  required
                  value={recProviderName}
                  onChange={(e) => setRecProviderName(e.target.value)}
                  placeholder="Örn: Yıldız Teknik"
                  className="w-full min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label htmlFor="rec-contact" className="block text-sm font-semibold text-slate-800 mb-1">
                  İletişim Bilgisi
                </label>
                <input
                  id="rec-contact"
                  type="text"
                  required
                  value={recContactInfo}
                  onChange={(e) => setRecContactInfo(e.target.value)}
                  placeholder="Firma/Usta telefonu"
                  className="w-full min-h-[46px] px-3.5 py-2 text-base bg-white border border-slate-300 rounded-xl"
                />
              </div>
            </div>
            <div>
              <label htmlFor="rec-comment" className="block text-sm font-semibold text-slate-800 mb-1">
                Kısa Yorumunuz
              </label>
              <textarea
                id="rec-comment"
                rows={2}
                required
                value={recComment}
                onChange={(e) => setRecComment(e.target.value)}
                placeholder="Deneyiminizi kısaca paylaşınız..."
                className="w-full px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[46px] px-5 py-2.5 text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
            >
              Onaya Gönder (Anonim)
            </button>
          </form>
        )}

        {recommendations.length === 0 ? (
          <div className="p-8 text-center text-base text-slate-600 bg-slate-50 border border-slate-200 rounded-xl">
            Henüz yayınlanmış komşu tavsiyesi bulunmamaktadır.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((r) => (
              <div key={r.id} className="border border-slate-200 rounded-xl p-5 space-y-3 bg-slate-50/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold px-2.5 py-1 rounded-lg bg-slate-900 text-white">
                    {r.serviceType}
                  </span>
                  <span className="text-sm font-medium text-slate-600">{r.authorLabel}</span>
                </div>
                <div>
                  <div className="text-lg font-bold text-slate-900">{r.providerName}</div>
                  <div className="text-base font-mono-tabular font-semibold text-slate-700 mt-0.5">{r.contactInfo}</div>
                </div>
                <p className="text-base text-slate-700 leading-relaxed">{r.comment}</p>

                {role === 'admin' && (
                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-sm font-bold px-2.5 py-0.5 rounded-lg border ${
                        r.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : r.status === 'rejected'
                            ? 'bg-red-50 text-red-800 border-red-200'
                            : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}
                    >
                      {r.status === 'approved' ? 'Onaylı' : r.status === 'rejected' ? 'Reddedildi' : 'Onay Bekliyor'}
                    </span>

                    <div className="flex items-center gap-2">
                      {r.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleModerateRec(r.id, 'approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                        >
                          <Check className="w-4 h-4" />
                          <span>Onayla</span>
                        </button>
                      )}
                      {r.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleModerateRec(r.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-semibold text-slate-800 bg-slate-200 hover:bg-slate-300 rounded-lg"
                        >
                          <X className="w-4 h-4" />
                          <span>Reddet</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteRec(r.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Sil</span>
                      </button>
                    </div>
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
