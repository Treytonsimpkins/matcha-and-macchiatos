import { useState } from 'react';
import type { FormEvent } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { MASCOT_IMAGE } from '../catalog/drinks';
import { formatRelativeTime } from '../catalog/spots';
import type { CommunityPost, StudentUser } from '../types';
import AvatarBadge from './AvatarBadge';
import MediaImage from './MediaImage';

interface WeeklyPromptCardProps {
  prompt: CommunityPost;
  currentUser: StudentUser | null;
  onReply: (postId: string, text: string) => Promise<void>;
  onRequestAuth: () => void;
}

export default function WeeklyPromptCard({
  prompt,
  currentUser,
  onReply,
  onRequestAuth,
}: WeeklyPromptCardProps) {
  const [answer, setAnswer] = useState('');
  const [sending, setSending] = useState(false);
  const [showAll, setShowAll] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequestAuth();
      return;
    }
    const trimmed = answer.trim();
    if (!trimmed) return;
    setSending(true);
    try {
      await onReply(prompt.id, trimmed);
      setAnswer('');
      setShowAll(true);
    } finally {
      setSending(false);
    }
  }

  const visibleReplies = showAll ? prompt.comments : prompt.comments.slice(-3);

  return (
    <section
      id={`post-${prompt.id}`}
      className="bg-[#FAF6F0] border border-[#E3DDD2] rounded-2xl p-6 sm:p-7 space-y-5"
      aria-label="Weekly community prompt"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#E3DDD2] bg-white shrink-0">
            <MediaImage
              src={MASCOT_IMAGE}
              alt="Matcha Capy"
              fallbackTitle="Matcha Capy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#9C542B]">
              This Week&apos;s Campus Prompt · {prompt.comments.length}{' '}
              {prompt.comments.length === 1 ? 'reply' : 'replies'}
            </p>
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1A17] leading-snug">
              {prompt.location}
            </h3>
            <p className="text-sm text-[#574F49] leading-relaxed max-w-2xl">
              {prompt.content}
            </p>
          </div>
        </div>
      </div>

      {/* Replies list */}
      {prompt.comments.length > 0 && (
        <div className="space-y-2.5 pt-1">
          {prompt.comments.length > 3 && !showAll && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="text-xs font-medium text-[#3F5E3A] hover:text-[#233720] inline-flex items-center gap-1.5"
            >
              <MessageSquare size={12} />
              <span>View all {prompt.comments.length} answers</span>
            </button>
          )}
          <ul className="space-y-2">
            {visibleReplies.map((reply) => (
              <li
                key={reply.id}
                className="bg-white border border-[#E8E2D9] rounded-xl px-4 py-3 flex items-start gap-3"
              >
                <AvatarBadge avatar={reply.authorAvatar} size="sm" />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#1F1A17]">{reply.author}</span>
                    <span className="text-[#9A918A]" aria-hidden="true">·</span>
                    <span className="text-[#6B625B] tabular-nums">
                      {formatRelativeTime(reply.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-[#352E2A] leading-relaxed">{reply.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Quick Reply Input */}
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          maxLength={500}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder={
            currentUser
              ? `Share your answer as ${currentUser.username}...`
              : 'Sign in to add your answer to this week’s prompt...'
          }
          className="flex-1 bg-white border border-[#E3DDD2] rounded-lg px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder:text-[#9A918A] focus:border-[#3F5E3A]"
        />
        <button
          type="submit"
          disabled={sending}
          className="bg-[#3F5E3A] hover:bg-[#2F482B] disabled:opacity-60 text-white text-sm font-medium px-4 py-2.5 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Send size={14} />
          <span>{sending ? 'Posting...' : 'Answer Prompt'}</span>
        </button>
      </form>
    </section>
  );
}
