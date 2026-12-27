import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  Megaphone,
  Send,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { formatRelativeTime } from '../catalog/spots';
import {
  deleteAdminAnnouncement,
  fetchAdminMembers,
  sendAdminMessage,
} from '../lib/api';
import type { AdminAnnouncementRecord, AdminMemberSummary } from '../types';
import AvatarBadge from './AvatarBadge';

interface AdminContactPanelProps {
  onSent?: () => void;
  onNotify: (message: string) => void;
}

export default function AdminContactPanel({ onSent, onNotify }: AdminContactPanelProps) {
  const [members, setMembers] = useState<AdminMemberSummary[]>([]);
  const [announcements, setAnnouncements] = useState<AdminAnnouncementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [targetType, setTargetType] = useState<'all' | 'user'>('all');
  const [targetUserId, setTargetUserId] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [confirmingAll, setConfirmingAll] = useState(false);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [activeView, setActiveView] = useState<'compose' | 'members' | 'history'>('compose');

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetchAdminMembers();
      setMembers(res.members);
      setAnnouncements(res.announcements);
      if (res.members.length > 0 && !targetUserId) {
        setTargetUserId(res.members[0].id);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load members.');
    } finally {
      setLoading(false);
    }
  }, [targetUserId]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const savedEmails = useMemo(
    () => members.map((m) => m.email.trim()).filter(Boolean),
    [members]
  );

  const selectedMember = useMemo(
    () => members.find((m) => m.id === targetUserId) ?? null,
    [members, targetUserId]
  );

  const mailtoHref = useMemo(() => {
    if (savedEmails.length === 0) return '';
    const subject = encodeURIComponent(
      title.trim() || 'Matcha & Macchiatos Giveaway Is Live!'
    );
    const body = encodeURIComponent(
      message.trim() ||
        'Hey Roadrunners! Our Matcha & Macchiatos giveaway has started—hop on and post your favorite study spot or coffee photo to enter.'
    );
    return `mailto:?bcc=${encodeURIComponent(savedEmails.join(','))}&subject=${subject}&body=${body}`;
  }, [savedEmails, title, message]);

  function applyGiveawayTemplate() {
    setTitle('Giveaway Started');
    setMessage(
      'Our giveaway is officially live! Post a campus study spot, coffee review, or meal hack to enter—every post counts. Good luck and stay cozy!'
    );
    setFormError('');
    setConfirmingAll(false);
  }

  async function handleCopyEmails() {
    if (savedEmails.length === 0) {
      onNotify('No members have added an email address yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(savedEmails.join(', '));
      setCopiedEmails(true);
      onNotify(`Copied ${savedEmails.length} email${savedEmails.length === 1 ? '' : 's'}.`);
      window.setTimeout(() => setCopiedEmails(false), 2000);
    } catch {
      onNotify('Could not copy automatically. Select emails manually from the Members tab.');
    }
  }

  function handleMessageMember(member: AdminMemberSummary) {
    setTargetType('user');
    setTargetUserId(member.id);
    setConfirmingAll(false);
    setFormError('');
    setActiveView('compose');
  }

  async function submitMessage() {
    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 3) {
      setFormError('Write a short message before sending.');
      return;
    }
    if (targetType === 'all' && members.length === 0) {
      setFormError('No student accounts have signed up yet.');
      return;
    }
    if (targetType === 'user' && !targetUserId) {
      setFormError('Pick a member to message.');
      return;
    }
    if (targetType === 'all' && !confirmingAll) {
      setConfirmingAll(true);
      setFormError('');
      return;
    }

    setSending(true);
    setFormError('');
    try {
      const res = await sendAdminMessage({
        targetType,
        targetUserId: targetType === 'user' ? targetUserId : undefined,
        title: title.trim() || undefined,
        message: trimmedMessage,
      });
      setAnnouncements(res.announcements);
      setTitle('');
      setMessage('');
      setConfirmingAll(false);
      onNotify(
        res.recipientCount === 1
          ? `Sent in-app message to ${res.announcement.targetUsername ?? '1 member'}.`
          : `Sent in-app announcement to ${res.recipientCount} members.`
      );
      onSent?.();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  }

  async function handleDeleteAnnouncement(id: string) {
    try {
      const res = await deleteAdminAnnouncement(id);
      setAnnouncements(res.announcements);
      onNotify('Removed announcement from sent history.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not remove announcement.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-[#FAF9F6] border border-[#E5E2DC] px-3 py-2.5 text-center">
          <p className="text-base font-semibold text-[#1F1A17] tabular-nums">{members.length}</p>
          <p className="text-[11px] text-[#6B625B]">Members</p>
        </div>
        <div className="rounded-xl bg-[#FAF9F6] border border-[#E5E2DC] px-3 py-2.5 text-center">
          <p className="text-base font-semibold text-[#1F1A17] tabular-nums">
            {savedEmails.length}
          </p>
          <p className="text-[11px] text-[#6B625B]">Saved emails</p>
        </div>
        <div className="rounded-xl bg-[#FAF9F6] border border-[#E5E2DC] px-3 py-2.5 text-center">
          <p className="text-base font-semibold text-[#1F1A17] tabular-nums">
            {announcements.length}
          </p>
          <p className="text-[11px] text-[#6B625B]">Sent notes</p>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
        {(
          [
            { id: 'compose', label: 'Message Users', icon: Megaphone },
            { id: 'members', label: 'Directory', icon: Users },
            { id: 'history', label: 'Sent', icon: Send },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveView(tab.id);
                setConfirmingAll(false);
              }}
              className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-[#1F1A17] shadow-2xs'
                  : 'text-[#6B625B] hover:text-[#1F1A17]'
              }`}
            >
              <Icon size={13} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loadError && (
        <div className="p-3 rounded-lg bg-[#FCF1EE] border border-[#F0CBC2] text-xs text-[#873720]">
          {loadError}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-[#6B625B] py-6 text-center">Loading member directory...</p>
      ) : activeView === 'compose' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1 p-0.5 bg-[#EFEBE2] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setTargetType('all');
                  setConfirmingAll(false);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                  targetType === 'all'
                    ? 'bg-white text-[#1F1A17] shadow-2xs'
                    : 'text-[#6B625B] hover:text-[#1F1A17]'
                }`}
              >
                <Users size={12} />
                <span>All ({members.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTargetType('user');
                  setConfirmingAll(false);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                  targetType === 'user'
                    ? 'bg-white text-[#1F1A17] shadow-2xs'
                    : 'text-[#6B625B] hover:text-[#1F1A17]'
                }`}
              >
                <UserCheck size={12} />
                <span>One user</span>
              </button>
            </div>

            <button
              type="button"
              onClick={applyGiveawayTemplate}
              className="px-2.5 py-1.5 rounded-lg bg-[#FCF6E8] hover:bg-[#F7EBD0] border border-[#E8D6B0] text-[11px] font-semibold text-[#6E4D14] inline-flex items-center gap-1 transition-colors"
            >
              <Sparkles size={12} />
              <span>Use giveaway template</span>
            </button>
          </div>

          {targetType === 'user' && (
            <div>
              <label htmlFor="admin-msg-user" className="block text-xs font-medium text-[#1F1A17] mb-1">
                Recipient
              </label>
              {members.length === 0 ? (
                <p className="text-xs text-[#6B625B]">No registered student accounts yet.</p>
              ) : (
                <select
                  id="admin-msg-user"
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2 text-xs text-[#1F1A17]"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.username} · {m.campus}
                      {m.email ? ` (${m.email})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div>
            <label htmlFor="admin-msg-title" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Label (Optional)
            </label>
            <input
              id="admin-msg-title"
              type="text"
              maxLength={60}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setConfirmingAll(false);
              }}
              placeholder="e.g. Giveaway Started"
              className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2 text-xs text-[#1F1A17]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="admin-msg-body" className="block text-xs font-medium text-[#1F1A17]">
                In-App Message
              </label>
              <span className="text-[11px] text-[#9A918A] tabular-nums">{message.length}/400</span>
            </div>
            <textarea
              id="admin-msg-body"
              rows={3}
              maxLength={400}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setConfirmingAll(false);
                if (formError) setFormError('');
              }}
              placeholder="Let students know the giveaway has started and invite them to post..."
              className="w-full bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2 text-xs text-[#1F1A17] resize-none"
            />
          </div>

          {formError && (
            <p className="text-xs text-[#9C422B] font-medium">{formError}</p>
          )}

          {confirmingAll && targetType === 'all' ? (
            <div className="p-3 rounded-xl bg-[#FCF6E8] border border-[#E8D6B0] space-y-2.5">
              <p className="text-xs text-[#4F3913] font-medium">
                Send this announcement to all {members.length} registered{' '}
                {members.length === 1 ? 'member' : 'members'}? It will appear immediately in their
                inbox banner.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={sending}
                  onClick={submitMessage}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                >
                  {sending ? 'Sending...' : `Confirm & Send (${members.length})`}
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => setConfirmingAll(false)}
                  className="py-2 px-3 rounded-lg border border-[#D8C7A4] bg-white text-[#4F3913] text-xs font-medium hover:bg-[#FAF6ED]"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={sending || members.length === 0}
              onClick={submitMessage}
              className="w-full py-2.5 px-4 rounded-lg bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Send size={13} />
              <span>
                {sending
                  ? 'Sending...'
                  : targetType === 'all'
                    ? `Send to All ${members.length} ${members.length === 1 ? 'Member' : 'Members'}`
                    : `Send to ${selectedMember?.username ?? 'Member'}`}
              </span>
            </button>
          )}

          {savedEmails.length > 0 && (
            <div className="pt-2 border-t border-[#E5E2DC] flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyEmails}
                className="flex-1 min-w-[140px] py-2 px-3 rounded-lg border border-[#E5E2DC] bg-[#FAF9F6] hover:bg-[#F3F1EC] text-xs font-medium text-[#1F1A17] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                {copiedEmails ? <Check size={13} className="text-[#3F5E3A]" /> : <Copy size={13} />}
                <span>
                  {copiedEmails
                    ? 'Copied emails'
                    : `Copy ${savedEmails.length} saved ${savedEmails.length === 1 ? 'email' : 'emails'}`}
                </span>
              </button>
              <a
                href={mailtoHref}
                className="py-2 px-3 rounded-lg border border-[#E5E2DC] bg-white hover:bg-[#F3F1EC] text-xs font-medium text-[#1F1A17] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Mail size={13} />
                <span>Open in Email App</span>
              </a>
            </div>
          )}
          {savedEmails.length === 0 && (
            <p className="text-[11px] text-[#6B625B] leading-relaxed">
              In-app messages reach every member immediately—no email connection needed. Once
              members sign up with their email, you can also copy their addresses here for your own
              email app.
            </p>
          )}
        </div>
      ) : activeView === 'members' ? (
        <div className="space-y-3">
          {savedEmails.length > 0 && (
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E2DC]">
              <p className="text-[11px] text-[#6B625B]">
                {savedEmails.length} of {members.length} saved an email
              </p>
              <button
                type="button"
                onClick={handleCopyEmails}
                className="text-[11px] font-semibold text-[#3F5E3A] hover:underline inline-flex items-center gap-1"
              >
                {copiedEmails ? <Check size={12} /> : <Copy size={12} />}
                <span>{copiedEmails ? 'Copied' : 'Copy all emails'}</span>
              </button>
            </div>
          )}

          {members.length === 0 ? (
            <p className="text-xs text-[#6B625B] py-6 text-center">
              No student accounts registered yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#E5E2DC] max-h-64 overflow-y-auto pr-1">
              {members.map((member) => (
                <li
                  key={member.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarBadge avatar={member.avatar} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1F1A17] truncate">
                        {member.username}
                      </p>
                      <p className="text-[11px] text-[#6B625B] truncate">
                        {member.campus} · {member.postCount}p · {member.stampCount}s
                        {member.email ? ` · ${member.email}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleMessageMember(member)}
                    className="shrink-0 px-2.5 py-1.5 rounded-lg border border-[#E5E2DC] hover:bg-[#F3F6F1] hover:border-[#CCD9C4] text-[11px] font-medium text-[#2F482B] transition-colors"
                  >
                    Message
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : announcements.length === 0 ? (
        <p className="text-xs text-[#6B625B] py-6 text-center">
          No announcements sent yet. Send a giveaway note from Message Users.
        </p>
      ) : (
        <ul className="divide-y divide-[#E5E2DC] max-h-64 overflow-y-auto pr-1">
          {announcements.map((item) => (
            <li key={item.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2">
              <div className="flex-1 min-w-0 space-y-0.5">
                <p className="text-xs font-semibold text-[#1F1A17]">
                  {item.title || 'Moderator Note'} ·{' '}
                  <span className="font-normal text-[#6B625B]">
                    {item.targetType === 'all'
                      ? `All (${item.recipientCount})`
                      : item.targetUsername || 'Direct'}
                  </span>
                </p>
                <p className="text-xs text-[#3D352E] leading-relaxed">{item.message}</p>
                <p className="text-[11px] text-[#9A918A] tabular-nums">
                  {formatRelativeTime(item.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteAnnouncement(item.id)}
                title="Remove from history"
                aria-label="Remove announcement from history"
                className="p-1.5 rounded-lg text-[#9A918A] hover:text-[#9C422B] hover:bg-[#FCF1EE] shrink-0 transition-colors"
              >
                <Trash2 size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
