import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Flag,
  KeyRound,
  Mail,
  Megaphone,
  Send,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { PASSPORT_SPOTS, formatRelativeTime } from '../catalog/spots';
import {
  deleteAdminAnnouncement,
  deleteAdminStampProof,
  dismissAdminReport,
  fetchAdminMembers,
  fetchAdminReports,
  fetchAdminStampProofs,
  resetMemberPassword,
  sendAdminMessage,
} from '../lib/api';
import type {
  AdminAnnouncementRecord,
  AdminMemberSummary,
  AdminStampProofRecord,
  PostReportRecord,
} from '../types';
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
  const [activeView, setActiveView] = useState<
    'compose' | 'members' | 'proofs' | 'reports' | 'history'
  >('compose');
  const [proofs, setProofs] = useState<AdminStampProofRecord[]>([]);
  const [reports, setReports] = useState<PostReportRecord[]>([]);
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [resetPasswordDraft, setResetPasswordDraft] = useState('');
  const [resettingPw, setResettingPw] = useState(false);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const [membersResult, proofsResult, reportsResult] = await Promise.allSettled([
      fetchAdminMembers(),
      fetchAdminStampProofs(),
      fetchAdminReports(),
    ]);

    const errors: string[] = [];

    if (membersResult.status === 'fulfilled') {
      const safeMembers = Array.isArray(membersResult.value?.members)
        ? membersResult.value.members
        : [];
      const safeAnnouncements = Array.isArray(membersResult.value?.announcements)
        ? membersResult.value.announcements
        : [];
      setMembers(safeMembers);
      setAnnouncements(safeAnnouncements);
      if (safeMembers.length > 0) {
        setTargetUserId((prev) => prev || safeMembers[0].id);
      }
    } else {
      setMembers([]);
      setAnnouncements([]);
      errors.push(
        membersResult.reason instanceof Error
          ? membersResult.reason.message
          : 'Could not load members.'
      );
    }

    if (proofsResult.status === 'fulfilled') {
      setProofs(Array.isArray(proofsResult.value?.proofs) ? proofsResult.value.proofs : []);
    } else {
      setProofs([]);
      errors.push(
        proofsResult.reason instanceof Error
          ? proofsResult.reason.message
          : 'Could not load stamp proofs.'
      );
    }

    if (reportsResult.status === 'fulfilled') {
      setReports(Array.isArray(reportsResult.value?.reports) ? reportsResult.value.reports : []);
    } else {
      setReports([]);
      errors.push(
        reportsResult.reason instanceof Error
          ? reportsResult.reason.message
          : 'Could not load reports.'
      );
    }

    if (errors.length > 0) {
      setLoadError(errors[0]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  async function handleRemoveStampProof(proof: AdminStampProofRecord) {
    try {
      await deleteAdminStampProof(proof.userId, proof.spotKey);
      setProofs((prev) =>
        prev.filter((p) => !(p.userId === proof.userId && p.spotKey === proof.spotKey))
      );
      setMembers((prev) =>
        prev.map((m) =>
          m.id === proof.userId ? { ...m, stampCount: Math.max(0, m.stampCount - 1) } : m
        )
      );
      onNotify(`Removed stamp for ${proof.username}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not remove stamp.');
    }
  }

  async function handleDismissReport(reportId: string) {
    try {
      await dismissAdminReport(reportId);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
      onNotify('Report dismissed.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not dismiss report.');
    }
  }

  async function handleSubmitPasswordReset(userId: string, username: string) {
    if (resetPasswordDraft.length < 6) {
      onNotify('Temporary password must be at least 6 characters.');
      return;
    }
    setResettingPw(true);
    try {
      await resetMemberPassword(userId, resetPasswordDraft);
      setResetUserId(null);
      setResetPasswordDraft('');
      onNotify(`Temporary password saved for ${username}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setResettingPw(false);
    }
  }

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
      setAnnouncements(Array.isArray(res?.announcements) ? res.announcements : []);
      setTitle('');
      setMessage('');
      setConfirmingAll(false);
      onNotify(
        res.recipientCount === 1
          ? `Sent in-app message to ${res.announcement?.targetUsername ?? '1 member'}.`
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
      setAnnouncements(Array.isArray(res?.announcements) ? res.announcements : []);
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

      <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg overflow-x-auto">
        {(
          [
            { id: 'compose', label: 'Message', icon: Megaphone },
            { id: 'members', label: 'Directory', icon: Users },
            { id: 'proofs', label: `Proofs (${proofs.length})`, icon: Camera },
            { id: 'reports', label: `Reports (${reports.length})`, icon: Flag },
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
              className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                active
                  ? 'bg-white text-[#1F1A17] shadow-2xs'
                  : 'text-[#6B625B] hover:text-[#1F1A17]'
              }`}
            >
              <Icon size={12} />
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
              {members.map((member) => {
                const isResetting = resetUserId === member.id;
                return (
                  <li key={member.id} className="py-2.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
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
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setResetUserId(isResetting ? null : member.id);
                            setResetPasswordDraft('');
                          }}
                          title="Set temporary password"
                          className="p-1.5 rounded-lg border border-[#E5E2DC] hover:bg-[#FCF6E8] hover:border-[#E8D6B0] text-[#6B625B] hover:text-[#6E4D14] transition-colors"
                        >
                          <KeyRound size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMessageMember(member)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E5E2DC] hover:bg-[#F3F6F1] hover:border-[#CCD9C4] text-[11px] font-medium text-[#2F482B] transition-colors"
                        >
                          Message
                        </button>
                      </div>
                    </div>
                    {isResetting && (
                      <div className="flex items-center gap-1.5 pl-10">
                        <input
                          type="text"
                          value={resetPasswordDraft}
                          onChange={(e) => setResetPasswordDraft(e.target.value)}
                          placeholder="New temp password (6+ chars)"
                          className="flex-1 bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-2.5 py-1 text-[11px] text-[#1F1A17]"
                        />
                        <button
                          type="button"
                          disabled={resettingPw || resetPasswordDraft.length < 6}
                          onClick={() => handleSubmitPasswordReset(member.id, member.username)}
                          className="px-2.5 py-1 rounded-lg bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-50 text-white text-[11px] font-semibold"
                        >
                          {resettingPw ? '...' : 'Set'}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : activeView === 'proofs' ? (
        proofs.length === 0 ? (
          <p className="text-xs text-[#6B625B] py-6 text-center">
            No Passport stamp photos uploaded yet. When students upload drink photos to earn stamps,
            they’ll appear here for review.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
            {proofs.map((proof) => {
              const spotName =
                PASSPORT_SPOTS.find((s) => s.spotKey === proof.spotKey)?.name ?? proof.spotKey;
              return (
                <div
                  key={`${proof.userId}-${proof.spotKey}`}
                  className="rounded-xl border border-[#E5E2DC] bg-[#FAF9F6] overflow-hidden flex flex-col"
                >
                  <img
                    src={proof.proofImage}
                    alt={proof.proofNote || `${proof.username}'s stamp at ${spotName}`}
                    className="w-full h-28 object-cover bg-white"
                  />
                  <div className="p-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-semibold text-[#1F1A17] truncate">
                        {proof.username} · {spotName}
                      </p>
                      {proof.proofNote && (
                        <p className="text-[11px] text-[#574F49] italic line-clamp-2">
                          &ldquo;{proof.proofNote}&rdquo;
                        </p>
                      )}
                      <p className="text-[10px] text-[#8C8277] tabular-nums">
                        {formatRelativeTime(proof.lastVisitedAt)} · {proof.visitCount}{' '}
                        {proof.visitCount === 1 ? 'visit' : 'visits'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveStampProof(proof)}
                      title="Revoke stamp"
                      aria-label={`Revoke ${proof.username}'s ${spotName} stamp`}
                      className="p-1.5 rounded-lg text-[#9A918A] hover:text-[#9C422B] hover:bg-[#FCF1EE] shrink-0 transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : activeView === 'reports' ? (
        reports.length === 0 ? (
          <p className="text-xs text-[#6B625B] py-6 text-center">
            No flagged posts right now. Clean sailing!
          </p>
        ) : (
          <ul className="divide-y divide-[#E5E2DC] max-h-64 overflow-y-auto pr-1">
            {reports.map((report) => (
              <li key={report.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2">
                <div className="flex-1 min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-[#1F1A17]">
                    {report.postLocation}{' '}
                    <span className="font-normal text-[#6B625B]">by {report.postAuthor}</span>
                  </p>
                  <p className="text-xs text-[#873720]">{report.reason}</p>
                  <p className="text-[11px] text-[#9A918A] tabular-nums">
                    Flagged by {report.reporterUsername} · {formatRelativeTime(report.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDismissReport(report.id)}
                  className="px-2.5 py-1 rounded-lg border border-[#E5E2DC] text-[11px] font-medium text-[#6B625B] hover:text-[#1F1A17] hover:bg-[#F3F1EC] shrink-0"
                >
                  Dismiss
                </button>
              </li>
            ))}
          </ul>
        )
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
