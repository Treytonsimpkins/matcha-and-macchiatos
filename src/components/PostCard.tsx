import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ExternalLink,
  Flag,
  Heart,
  MessageSquare,
  Pencil,
  Plug,
  Send,
  Trash2,
} from 'lucide-react';
import { getCharacterByKey, getStickerPositionMeta } from '../catalog/characters';
import { STATUS_OPTIONS, formatRelativeTime } from '../catalog/spots';
import { isSafeHttpUrl } from '../lib/api';
import type { CommunityPost, PostCampus, SpotStatusKind, StudentUser } from '../types';
import AvatarBadge from './AvatarBadge';
import MediaImage from './MediaImage';

interface PostCardProps {
  post: CommunityPost;
  currentUser: StudentUser | null;
  isAdmin: boolean;
  onLike: (postId: string) => void;
  onEdit: (post: CommunityPost) => void;
  onDelete: (postId: string) => void;
  onAddComment: (postId: string, text: string) => Promise<void>;
  onDeleteComment: (postId: string, commentId: string) => void;
  onCheckIn: (payload: {
    location: string;
    campus: PostCampus;
    status: SpotStatusKind;
  }) => Promise<void>;
  onRequestAuth: () => void;
  onViewProfile?: (username: string) => void;
  onReport?: (postId: string, reason?: string) => Promise<void>;
}

export default function PostCard({
  post,
  currentUser,
  isAdmin,
  onLike,
  onEdit,
  onDelete,
  onAddComment,
  onDeleteComment,
  onCheckIn,
  onRequestAuth,
  onViewProfile,
  onReport,
}: PostCardProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reporting, setReporting] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(post.comments.length > 0);
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [checkingIn, setCheckingIn] = useState<SpotStatusKind | null>(null);

  const isOwner = Boolean(currentUser && currentUser.id === post.authorId);
  const canManage = isOwner || isAdmin;
  const showStatusBar = post.category === 'Study Spots' || post.category === 'Coffee Corner';

  const mapsHref = isSafeHttpUrl(post.mapUrl)
    ? post.mapUrl
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${post.location} ${post.campus}`
      )}`;

  async function handleCommentSubmit(e: FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequestAuth();
      return;
    }
    const trimmed = commentText.trim();
    if (!trimmed) return;

    setSendingComment(true);
    try {
      await onAddComment(post.id, trimmed);
      setCommentText('');
      setCommentsOpen(true);
    } finally {
      setSendingComment(false);
    }
  }

  async function handleQuickCheckIn(status: SpotStatusKind) {
    setCheckingIn(status);
    try {
      await onCheckIn({ location: post.location, campus: post.campus, status });
    } finally {
      setCheckingIn(null);
    }
  }

  const crowdLabel = post.spotStatus?.latestCrowd
    ? STATUS_OPTIONS.find((o) => o.id === post.spotStatus?.latestCrowd)?.label
    : null;

  return (
    <article
      id={`post-${post.id}`}
      className="bg-white border border-[#E5E2DC] rounded-2xl overflow-hidden flex flex-col justify-between transition-shadow duration-200 hover:shadow-md scroll-mt-24"
    >
      <div>
        {post.image && (() => {
          const stickerChar = getCharacterByKey(post.characterSticker);
          const posMeta = getStickerPositionMeta(post.stickerPosition);
          return (
            <div className="relative aspect-[4/3] w-full bg-[#F3F1EC] overflow-hidden border-b border-[#E5E2DC]">
              <MediaImage
                src={post.image}
                alt={`${post.location} — ${post.category}`}
                fallbackTitle={post.location}
                className="w-full h-full object-cover"
              />
              {stickerChar && (
                <div
                  title={`${stickerChar.name} Passport Sticker`}
                  className={`absolute ${posMeta.containerClass} ${posMeta.tiltClass} transition-transform hover:scale-105`}
                >
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white p-1 border border-[#E5DEC9] shadow-lg overflow-hidden">
                    <img
                      src={stickerChar.image}
                      alt={`${stickerChar.name} sticker`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        <div className="p-6 space-y-4">
          {/* Quiet unboxed metadata kicker */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center flex-wrap gap-1.5 text-xs text-[#6B625B]">
              <span className="font-medium text-[#3F5E3A]">{post.category}</span>
              <span aria-hidden="true">·</span>
              <span>{post.campus}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatRelativeTime(post.createdAt)}</span>
              {post.updatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Edited</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {canManage ? (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit(post)}
                    aria-label="Edit post"
                    title="Edit post"
                    className="p-1.5 rounded-md text-[#6B625B] hover:text-[#1F1A17] hover:bg-[#F3F1EC] transition-colors"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(post.id)}
                    aria-label="Delete post"
                    title="Delete post"
                    className="p-1.5 rounded-md text-[#6B625B] hover:text-[#7F411E] hover:bg-[#FBF4EF] transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              ) : (
                onReport && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser) {
                        onRequestAuth();
                        return;
                      }
                      setReportOpen((prev) => !prev);
                    }}
                    aria-label="Report post"
                    title="Report post"
                    className={`p-1.5 rounded-md transition-colors ${
                      reportOpen
                        ? 'text-[#9C422B] bg-[#FCF1EE]'
                        : 'text-[#A0978E] hover:text-[#9C422B] hover:bg-[#FCF1EE]'
                    }`}
                  >
                    <Flag size={13} />
                  </button>
                )
              )}
            </div>
          </div>

          {reportOpen && onReport && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setReporting(true);
                try {
                  await onReport(post.id, reportReason.trim() || undefined);
                  setReportOpen(false);
                  setReportReason('');
                } finally {
                  setReporting(false);
                }
              }}
              className="rounded-xl bg-[#FCF1EE]/70 border border-[#F0CBC2] p-3 space-y-2"
            >
              <p className="text-[11px] font-semibold text-[#873720]">
                Flag this post for moderators
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={200}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Optional reason (spam, fake info, etc.)"
                  className="flex-1 bg-white border border-[#E5CFC9] rounded-lg px-2.5 py-1.5 text-[11px] text-[#1F1A17] placeholder:text-[#9A918A]"
                />
                <button
                  type="submit"
                  disabled={reporting}
                  className="px-2.5 py-1.5 rounded-lg bg-[#9C422B] hover:bg-[#7F3421] disabled:opacity-60 text-white text-[11px] font-semibold shrink-0"
                >
                  {reporting ? '...' : 'Report'}
                </button>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-2 py-1.5 rounded-lg text-[11px] text-[#6B625B] hover:text-[#1F1A17] shrink-0"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <h3 className="font-serif text-xl font-semibold text-[#1F1A17] leading-snug">
            {post.location}
          </h3>

          <p className="text-[15px] text-[#352E2A] leading-relaxed whitespace-pre-line">
            {post.content}
          </p>

          {/* Live Study / Cafe Spot Check-in Bar */}
          {showStatusBar && (
            <div className="pt-3 border-t border-[#ECE8E1] space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#1F1A17]">
                  {post.spotStatus ? (
                    <span className="inline-flex items-center flex-wrap gap-1.5">
                      <span>{crowdLabel || 'Checked in'}</span>
                      {post.spotStatus.outletsOpen && (
                        <span className="inline-flex items-center gap-0.5 text-[#2C4B52]">
                          · <Plug size={11} /> Outlets open
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-[#6B625B]">Be the first to report live status</span>
                  )}
                </span>
                {post.spotStatus && (
                  <span className="text-[11px] text-[#6B625B] tabular-nums shrink-0">
                    {formatRelativeTime(post.spotStatus.lastUpdated)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {STATUS_OPTIONS.map((opt) => {
                  const isActive =
                    opt.id === 'outlets'
                      ? Boolean(post.spotStatus?.outletsOpen)
                      : post.spotStatus?.latestCrowd === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={checkingIn === opt.id}
                      onClick={() => handleQuickCheckIn(opt.id)}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap disabled:opacity-60 ${
                        isActive ? opt.activeClass : opt.idleClass
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Author & Maps line */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => onViewProfile?.(post.author)}
              className="group flex items-center gap-2.5 min-w-0 text-left rounded-lg hover:bg-[#FAF6F0] pr-2 -ml-1 pl-1 py-0.5 transition-colors"
            >
              <AvatarBadge avatar={post.authorAvatar} size="sm" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1F1A17] group-hover:text-[#3F5E3A] group-hover:underline truncate">
                  {post.author}
                </p>
                <p className="text-[11px] text-[#6B625B] truncate">{post.authorCampus}</p>
              </div>
            </button>

            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3F5E3A] hover:text-[#233720] underline underline-offset-4 decoration-[#CCD9C4] hover:decoration-[#3F5E3A] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open in Maps</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>

      {/* Interactive footer & comments */}
      <div className="border-t border-[#E5E2DC] bg-[#FAF9F6]/60 px-6 py-4 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onLike(post.id)}
            aria-pressed={post.likedByMe}
            className={`inline-flex items-center gap-1.5 text-xs font-medium py-1.5 px-2.5 -ml-2.5 rounded-lg transition-colors ${
              post.likedByMe
                ? 'text-[#9C542B] bg-[#FBF4EF]'
                : 'text-[#6B625B] hover:text-[#1F1A17] hover:bg-[#F3F1EC]'
            }`}
          >
            <Heart
              size={15}
              className={post.likedByMe ? 'fill-[#9C542B] text-[#9C542B]' : ''}
            />
            <span className="tabular-nums">
              {post.likes} {post.likes === 1 ? 'Like' : 'Likes'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B625B] hover:text-[#1F1A17] py-1.5 px-2.5 -mr-2.5 rounded-lg hover:bg-[#F3F1EC] transition-colors"
          >
            <MessageSquare size={14} />
            <span className="tabular-nums">
              {post.comments.length} {post.comments.length === 1 ? 'Comment' : 'Comments'}
            </span>
          </button>
        </div>

        {commentsOpen && (
          <div className="space-y-3 pt-2 border-t border-[#E5E2DC]/80">
            {post.comments.length === 0 ? (
              <p className="text-xs text-[#6B625B]">
                No notes yet. Add a tip or question about this spot.
              </p>
            ) : (
              <ul className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {post.comments.map((comment) => {
                  const canDeleteComment =
                    isAdmin ||
                    isOwner ||
                    Boolean(currentUser && currentUser.id === comment.authorId);

                  return (
                    <li
                      key={comment.id}
                      className="flex items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[#1F1A17]">{comment.author}</span>
                        <span className="text-[#9A918A] mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#352E2A] leading-relaxed">{comment.text}</span>
                      </div>
                      {canDeleteComment && (
                        <button
                          type="button"
                          onClick={() => onDeleteComment(post.id, comment.id)}
                          aria-label="Delete comment"
                          className="text-[11px] text-[#6B625B] hover:text-[#7F411E] shrink-0 font-medium"
                        >
                          Remove
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                maxLength={500}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  currentUser
                    ? `Reply as ${currentUser.username}...`
                    : 'Sign in to leave a comment...'
                }
                className="flex-1 bg-white border border-[#E5E2DC] rounded-lg px-3 py-2 text-xs text-[#1F1A17] placeholder:text-[#9A918A] focus:border-[#3F5E3A]"
              />
              <button
                type="submit"
                disabled={sendingComment}
                aria-label="Send comment"
                className="h-8 px-3 rounded-lg bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
              >
                <Send size={12} />
                <span>Reply</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
