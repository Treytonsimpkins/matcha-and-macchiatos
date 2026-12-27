import { useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  Calendar,
  ImagePlus,
  MapPin,
  Megaphone,
  Pin,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { formatRelativeTime } from '../catalog/spots';
import { compressImageFile } from '../lib/api';
import type { AnnouncementCategory, PublicAnnouncement } from '../types';

interface AnnouncementsViewProps {
  announcements: PublicAnnouncement[];
  isAdmin: boolean;
  onCreate: (payload: {
    title: string;
    message: string;
    category: AnnouncementCategory;
    eventDate?: string;
    eventLocation?: string;
    image?: string;
    pinned?: boolean;
    notifyMembers?: boolean;
  }) => Promise<void>;
  onTogglePin: (id: string, pinned: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onOpenAdminLogin: () => void;
  onNotify: (message: string) => void;
}

const CATEGORY_META: Record<
  AnnouncementCategory,
  { label: string; chipLabel: string; badgeClass: string; icon: typeof Trophy }
> = {
  winner: {
    label: 'Winner',
    chipLabel: 'Giveaway Winners',
    badgeClass: 'bg-[#FEF6E6] text-[#9A6314] border-[#EDD3A0]',
    icon: Trophy,
  },
  event: {
    label: 'Event',
    chipLabel: 'Events',
    badgeClass: 'bg-[#EEF3E8] text-[#3F5E3A] border-[#C9D8BC]',
    icon: Calendar,
  },
  update: {
    label: 'Update',
    chipLabel: 'Updates',
    badgeClass: 'bg-[#F3F1EC] text-[#574F49] border-[#E0DBD1]',
    icon: Megaphone,
  },
};

export default function AnnouncementsView({
  announcements,
  isAdmin,
  onCreate,
  onTogglePin,
  onDelete,
  onOpenAdminLogin,
  onNotify,
}: AnnouncementsViewProps) {
  const [filter, setFilter] = useState<'all' | AnnouncementCategory>('all');
  const [composerOpen, setComposerOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('winner');
  const [message, setMessage] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [image, setImage] = useState('');
  const [pinned, setPinned] = useState(false);
  const [notifyMembers, setNotifyMembers] = useState(true);
  const [compressing, setCompressing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const list =
      filter === 'all' ? announcements : announcements.filter((item) => item.category === filter);
    return [...list].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [announcements, filter]);

  async function handleImagePick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCompressing(true);
    setError('');
    try {
      const dataUrl = await compressImageFile(file);
      setImage(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setCompressing(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (title.trim().length < 2) {
      setError('Add a short title for the announcement.');
      return;
    }
    if (message.trim().length < 3) {
      setError('Write a brief announcement message.');
      return;
    }
    setBusy(true);
    try {
      await onCreate({
        title: title.trim(),
        category,
        message: message.trim(),
        eventDate: eventDate.trim() || undefined,
        eventLocation: eventLocation.trim() || undefined,
        image: image || undefined,
        pinned,
        notifyMembers,
      });
      setTitle('');
      setMessage('');
      setEventDate('');
      setEventLocation('');
      setImage('');
      setPinned(false);
      setNotifyMembers(true);
      setComposerOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish announcement.');
    } finally {
      setBusy(false);
    }
  }

  async function handlePin(item: PublicAnnouncement) {
    setActionBusyId(item.id);
    try {
      await onTogglePin(item.id, !item.pinned);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update pin state.');
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleRemove(item: PublicAnnouncement) {
    setActionBusyId(item.id);
    try {
      await onDelete(item.id);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not remove announcement.');
    } finally {
      setActionBusyId(null);
    }
  }

  return (
    <section className="space-y-8" aria-label="Community announcements">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#E5E2DC]">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#9C542B] inline-flex items-center gap-1.5">
            <Megaphone size={13} />
            <span>Community Board</span>
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1F1A17] leading-tight">
            Announcements &amp; Events
          </h2>
          <p className="text-sm text-[#6B625B] leading-relaxed">
            Official giveaway winners, campus coffee meetups, pop-ups, and community updates from
            Matcha &amp; Macchiatos moderators.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isAdmin ? (
            <button
              type="button"
              onClick={() => setComposerOpen((prev) => !prev)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#3F5E3A] hover:bg-[#2F482B] text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {composerOpen ? <X size={14} /> : <Plus size={14} />}
              <span>{composerOpen ? 'Close Composer' : 'Post Announcement'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white border border-[#E5E2DC] hover:border-[#3F5E3A] text-[#574F49] hover:text-[#3F5E3A] transition-colors whitespace-nowrap"
            >
              Moderator Sign In
            </button>
          )}
        </div>
      </div>

      {/* Moderator Composer */}
      {isAdmin && composerOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#E5E2DC] rounded-3xl p-6 space-y-5 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5E2DC]">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#1F1A17]">
                New Moderator Announcement
              </h3>
              <p className="text-xs text-[#6B625B] mt-0.5">
                Visible immediately to everyone on the Announcements page.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F5E3A] bg-[#EEF3E8] border border-[#C9D8BC] px-2.5 py-1 rounded-lg">
              <Sparkles size={12} />
              Moderator
            </span>
          </div>

          {error && (
            <p className="text-xs text-[#7F411E] bg-[#FBF4EF] border border-[#EBD1BF] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="ann-title" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Title *
              </label>
              <input
                id="ann-title"
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Finals Week Giveaway Winner or Friday Coffee Meetup"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="ann-cat" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Category
              </label>
              <select
                id="ann-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2.5 text-sm text-[#1F1A17] focus:bg-white"
              >
                <option value="winner">Giveaway Winner</option>
                <option value="event">Event / Meetup</option>
                <option value="update">Community Update</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ann-date" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Date &amp; Time (Optional)
              </label>
              <input
                id="ann-date"
                type="text"
                maxLength={80}
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                placeholder="e.g. Friday, Oct 24 · 2:00 PM"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="ann-loc" className="block text-xs font-medium text-[#1F1A17] mb-1.5">
                Location (Optional)
              </label>
              <input
                id="ann-loc"
                type="text"
                maxLength={100}
                value={eventLocation}
                onChange={(e) => setEventLocation(e.target.value)}
                placeholder="e.g. Union Perk (Student Union 1st Floor)"
                className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="ann-msg" className="text-xs font-medium text-[#1F1A17]">
                Details *
              </label>
              <span className="text-[11px] text-[#6B625B] tabular-nums">{message.length}/1000</span>
            </div>
            <textarea
              id="ann-msg"
              rows={4}
              required
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Announce who won, how to claim prizes, or share event details..."
              className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:bg-white resize-y"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#1F1A17] mb-1.5">
              Flyer or Photo (Optional)
            </span>
            {image ? (
              <div className="relative rounded-xl overflow-hidden border border-[#E5E2DC] max-w-md aspect-[16/9] bg-[#F3F1EC]">
                <img src={image} alt="Announcement attachment" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImage('')}
                  className="absolute top-2 right-2 bg-[#1F1A17]/85 hover:bg-[#1F1A17] text-white text-xs font-medium px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1"
                >
                  <Trash2 size={12} /> Remove
                </button>
              </div>
            ) : (
              <label className="inline-flex items-center gap-2 border border-dashed border-[#CFC9BF] hover:border-[#3F5E3A] bg-[#FAF9F6] rounded-xl py-2.5 px-4 cursor-pointer transition-colors">
                <ImagePlus size={16} className="text-[#6B625B]" />
                <span className="text-xs font-medium text-[#6B625B]">
                  {compressing ? 'Compressing image...' : 'Upload flyer or winner photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={compressing}
                  onChange={handleImagePick}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#E5E2DC]">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#352E2A]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="rounded border-[#CFC9BF] text-[#3F5E3A]"
                />
                <span>Pin to top</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyMembers}
                  onChange={(e) => setNotifyMembers(e.target.checked)}
                  className="rounded border-[#CFC9BF] text-[#3F5E3A]"
                />
                <span>Notify all members&apos; inboxes</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={busy || compressing}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white transition-colors"
            >
              {busy ? 'Publishing...' : 'Publish Announcement'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div
        className="flex items-center gap-1.5 p-1 bg-[#F3F1EC] rounded-lg w-fit overflow-x-auto max-w-full"
        role="tablist"
        aria-label="Filter announcements"
      >
        {(['all', 'winner', 'event', 'update'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filter === tab}
            onClick={() => setFilter(tab)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filter === tab
                ? 'bg-white text-[#1F1A17] shadow-xs'
                : 'text-[#6B625B] hover:text-[#1F1A17]'
            }`}
          >
            {tab === 'all' ? 'All' : CATEGORY_META[tab].chipLabel}
          </button>
        ))}
      </div>

      {/* Announcements List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-[#CFC9BF] rounded-3xl p-12 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF6F0] border border-[#E5DEC9] mx-auto flex items-center justify-center text-[#9C542B]">
            <Megaphone size={22} />
          </div>
          <h3 className="font-serif text-xl font-semibold text-[#1F1A17]">
            No announcements yet
          </h3>
          <p className="text-xs sm:text-sm text-[#6B625B] max-w-md mx-auto">
            {isAdmin
              ? 'Use “Post Announcement” above to announce giveaway winners, pop-up meetups, or campus news.'
              : 'Check back soon for giveaway winners, campus coffee meetups, and community updates.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((item) => {
            const meta = CATEGORY_META[item.category] ?? CATEGORY_META.update;
            const Icon = meta.icon;
            const isBusy = actionBusyId === item.id;

            return (
              <article
                key={item.id}
                className={`rounded-3xl overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md ${
                  item.pinned
                    ? 'bg-[#FFFDF8] border-2 border-[#D8C59B]'
                    : 'bg-white border border-[#E5E2DC]'
                }`}
              >
                <div>
                  {item.image && (
                    <div className="aspect-[16/9] w-full bg-[#F3F1EC] overflow-hidden border-b border-[#E5E2DC]">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-6 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          <Icon size={12} />
                          {meta.label}
                        </span>
                        {item.pinned && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9C542B]">
                            <Pin size={11} />
                            Pinned
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#6B625B] tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>

                    <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1A17] leading-snug">
                      {item.title}
                    </h3>

                    {(item.eventDate || item.eventLocation) && (
                      <div className="rounded-xl bg-[#FAF9F6] border border-[#E5E2DC] px-3.5 py-2.5 space-y-1 text-xs text-[#352E2A]">
                        {item.eventDate && (
                          <p className="inline-flex items-center gap-1.5 mr-4">
                            <Calendar size={12} className="text-[#3F5E3A] shrink-0" />
                            <span>{item.eventDate}</span>
                          </p>
                        )}
                        {item.eventLocation && (
                          <p className="inline-flex items-center gap-1.5">
                            <MapPin size={12} className="text-[#9C542B] shrink-0" />
                            <span>{item.eventLocation}</span>
                          </p>
                        )}
                      </div>
                    )}

                    <p className="text-sm text-[#352E2A] leading-relaxed whitespace-pre-line">
                      {item.message}
                    </p>
                  </div>
                </div>

                {isAdmin && (
                  <div className="px-6 py-3 bg-[#FAF9F6] border-t border-[#E5E2DC] flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handlePin(item)}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-medium border border-[#E5E2DC] bg-white hover:border-[#9C542B] text-[#352E2A] inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      <Pin size={11} />
                      {item.pinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemove(item)}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-medium border border-[#EBD1BF] bg-[#FBF4EF] hover:bg-[#F5E4D8] text-[#7F411E] inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      <Trash2 size={11} />
                      Delete
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
