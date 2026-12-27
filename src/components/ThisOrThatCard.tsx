import { useState } from 'react';
import { Check, Coffee } from 'lucide-react';
import type { DailyPollState } from '../types';

interface ThisOrThatCardProps {
  poll: DailyPollState | null;
  onVote: (choice: 'a' | 'b') => Promise<void>;
}

export default function ThisOrThatCard({ poll, onVote }: ThisOrThatCardProps) {
  const [voting, setVoting] = useState<'a' | 'b' | null>(null);

  if (!poll) return null;

  const hasVoted = poll.userVote !== null;
  const pctA = poll.totalVotes > 0 ? Math.round((poll.votesA / poll.totalVotes) * 100) : 50;
  const pctB = poll.totalVotes > 0 ? 100 - pctA : 50;

  const isMajority =
    hasVoted &&
    ((poll.userVote === 'a' && poll.votesA >= poll.votesB) ||
      (poll.userVote === 'b' && poll.votesB >= poll.votesA));

  async function handlePick(choice: 'a' | 'b') {
    setVoting(choice);
    try {
      await onVote(choice);
    } finally {
      setVoting(null);
    }
  }

  return (
    <section
      className="bg-white border border-[#E5E2DC] rounded-2xl p-5 sm:p-6 space-y-4"
      aria-label="Daily This or That poll"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-[#9C542B] inline-flex items-center gap-1.5">
            <Coffee size={13} />
            <span>Daily This or That</span>
          </p>
          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1A17]">
            {poll.question}
          </h3>
        </div>
        <p className="text-xs text-[#6B625B] tabular-nums">
          {poll.totalVotes} {poll.totalVotes === 1 ? 'vote' : 'votes'} today
          {hasVoted ? ` · ${isMajority ? 'You’re with the majority' : 'Underdog pick'}` : ' · Takes 3 seconds'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(['a', 'b'] as const).map((side) => {
          const label = side === 'a' ? poll.optionA : poll.optionB;
          const pct = side === 'a' ? pctA : pctB;
          const votes = side === 'a' ? poll.votesA : poll.votesB;
          const selected = poll.userVote === side;
          const barColor = side === 'a' ? 'bg-[#E5ECE1]' : 'bg-[#FBF4EF]';
          const accentBorder = selected
            ? side === 'a'
              ? 'border-[#3F5E3A] ring-1 ring-[#3F5E3A]'
              : 'border-[#9C542B] ring-1 ring-[#9C542B]'
            : 'border-[#E5E2DC] hover:border-[#C5BFB6]';

          return (
            <button
              key={side}
              type="button"
              disabled={voting !== null}
              onClick={() => handlePick(side)}
              aria-pressed={selected}
              className={`relative overflow-hidden rounded-xl border p-4 text-left transition-all ${accentBorder} bg-[#FAF9F6]`}
            >
              {hasVoted && (
                <div
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 ${barColor} transition-all duration-500 ease-out`}
                  style={{ width: `${pct}%` }}
                />
              )}
              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 font-medium text-sm text-[#1F1A17]">
                  {selected && (
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-white shrink-0 ${
                        side === 'a' ? 'bg-[#3F5E3A]' : 'bg-[#9C542B]'
                      }`}
                    >
                      <Check size={12} />
                    </span>
                  )}
                  <span>{label}</span>
                </span>
                {hasVoted && (
                  <span className="text-right shrink-0 tabular-nums">
                    <span className="font-serif text-lg font-semibold text-[#1F1A17]">{pct}%</span>
                    <span className="block text-[10px] text-[#6B625B]">
                      {votes} {votes === 1 ? 'vote' : 'votes'}
                    </span>
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
