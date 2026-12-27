import {
  ArrowRight,
  BookOpen,
  Coffee,
  Compass,
  Croissant,
  Flame,
  Leaf,
  Lock,
} from 'lucide-react';
import { KAWAII_CHARACTERS, isCharacterUnlocked } from '../catalog/characters';
import { PASSPORT_SPOTS } from '../catalog/spots';
import type {
  CharacterUnlockStats,
  PassportSpotMeta,
  PassportStampEntry,
  WeeklyStreakState,
} from '../types';

interface ProfilePassportCardProps {
  stamps: PassportStampEntry[];
  unlockStats: CharacterUnlockStats;
  weeklyStreak?: WeeklyStreakState;
  onOpenPassport: () => void;
}

function MiniStampGlyph({
  motif,
  color,
}: {
  motif: PassportSpotMeta['stampMotif'];
  color: string;
}) {
  switch (motif) {
    case 'library':
      return <BookOpen size={13} strokeWidth={2} style={{ color }} />;
    case 'espresso':
      return <Coffee size={13} strokeWidth={2} style={{ color }} />;
    case 'croissant':
      return <Croissant size={13} strokeWidth={2} style={{ color }} />;
    case 'leaf':
      return <Leaf size={13} strokeWidth={2} style={{ color }} />;
    case 'compass':
      return <Compass size={13} strokeWidth={2} style={{ color }} />;
    case 'matcha':
    default:
      return <Coffee size={13} strokeWidth={2} style={{ color }} />;
  }
}

export default function ProfilePassportCard({
  stamps,
  unlockStats,
  weeklyStreak,
  onOpenPassport,
}: ProfilePassportCardProps) {
  const stampedSet = new Set(stamps.map((s) => s.spotKey));
  const stampedCount = PASSPORT_SPOTS.filter((s) => stampedSet.has(s.spotKey)).length;
  const unlockedFriends = KAWAII_CHARACTERS.filter((c) =>
    isCharacterUnlocked(c.key, unlockStats)
  );
  const previewFriends = unlockedFriends.slice(0, 5);

  return (
    <div className="rounded-2xl bg-[#FCF9F2] border border-[#E5DEC9] p-4 space-y-4">
      {/* Header badge row */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#3F5E3A]">
          <BookOpen size={12} />
          My Coffee Passport
        </span>
        <div className="flex items-center gap-2">
          {weeklyStreak && weeklyStreak.currentWeeks > 0 && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#9C542B] tabular-nums">
              <Flame size={11} className="fill-[#9C542B]/20" />
              {weeklyStreak.currentWeeks} wk
            </span>
          )}
          <span className="px-2 py-0.5 rounded-full bg-[#3F5E3A] text-white text-[10px] font-semibold tabular-nums">
            {stampedCount}/{PASSPORT_SPOTS.length} Stamps
          </span>
        </div>
      </div>

      {/* Tactile closed sage-green passport booklet with peeking stamped pages */}
      <button
        type="button"
        onClick={onOpenPassport}
        className="group w-full flex flex-col items-center justify-center py-2 focus-visible:outline-2 focus-visible:outline-[#3F5E3A] rounded-xl"
      >
        <div className="relative flex items-center justify-center w-[212px] h-[132px]">
          {/* Fanned cream stamped pages peeking out on the right */}
          <div
            aria-hidden="true"
            className="absolute right-[10px] top-[9px] bottom-[9px] w-[72px] rounded-r-xl bg-[#F5F0E4] border border-[#D8D0C0] shadow-xs transition-transform duration-300 group-hover:translate-x-3 group-hover:rotate-[2.5deg]"
          >
            <span className="absolute right-2.5 top-5 w-7 h-7 rounded-full border border-dashed border-[#8C6820]/60" />
            <span className="absolute right-2 bottom-4 w-6 h-6 rounded-full border border-dashed border-[#9C542B]/55" />
          </div>
          <div
            aria-hidden="true"
            className="absolute right-[20px] top-[6px] bottom-[6px] w-[78px] rounded-r-xl bg-[#FFFDF8] border border-[#DED6C6] shadow-xs transition-transform duration-300 group-hover:translate-x-2 group-hover:rotate-[1deg]"
          >
            <span className="absolute right-2.5 top-4 w-8 h-8 rounded-full border-2 border-dashed border-[#3F5E3A]/60 flex items-center justify-center">
              <Coffee size={10} className="text-[#3F5E3A]/70" />
            </span>
            <span className="absolute right-3 bottom-4 w-7 h-7 rounded-full border border-dashed border-[#6A4A33]/60" />
          </div>

          {/* Stitched sage-green front cover */}
          <div className="relative z-10 -translate-x-4 w-[144px] h-[126px] rounded-l-md rounded-r-2xl bg-gradient-to-br from-[#7F9B76] via-[#6C8863] to-[#56714E] border border-[#4E6947] shadow-md transition-transform duration-300 group-hover:-translate-x-5 group-hover:-rotate-[1.5deg] p-1.5 flex flex-col justify-between">
            {/* Spine crease */}
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-2.5 w-[1.5px] bg-black/15"
            />
            {/* Dashed leather stitching */}
            <div className="w-full h-full rounded-l-sm rounded-r-xl border border-dashed border-[#DCE8D4]/55 flex flex-col items-center justify-center px-2 gap-1.5">
              <span className="font-serif text-[32px] font-semibold tracking-tight leading-none passport-gold-foil drop-shadow-[0_1px_1px_rgba(0,0,0,0.22)]">
                M<span className="text-[24px] -mx-0.5 align-bottom">M</span>
              </span>
              <span className="text-[8.5px] font-medium tracking-[0.08em] uppercase text-[#EFF5EA]/95 text-center leading-tight">
                Matcha &amp; Macchiatos
              </span>
            </div>
          </div>
        </div>

        <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#3F5E3A] group-hover:text-[#2F482B] transition-colors">
          <span>Open &amp; Flip My Passport</span>
          <ArrowRight
            size={12}
            className="transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </span>
      </button>

      {/* 6-stamp circular row */}
      <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-dashed border-[#DFD8CA]">
        {PASSPORT_SPOTS.map((spot) => {
          const isStamped = stampedSet.has(spot.spotKey);
          return (
            <div
              key={spot.spotKey}
              title={isStamped ? `${spot.name} (stamped)` : `${spot.name} (locked)`}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform hover:scale-105 ${
                isStamped
                  ? 'border-2 shadow-2xs'
                  : 'border border-dashed border-[#CFC9BF] bg-white/70 text-[#A89F96]'
              }`}
              style={
                isStamped
                  ? {
                      borderColor: spot.stampColor,
                      backgroundColor: `${spot.stampColor}18`,
                    }
                  : undefined
              }
            >
              {isStamped ? (
                <MiniStampGlyph motif={spot.stampMotif} color={spot.stampColor} />
              ) : (
                <Lock size={11} />
              )}
            </div>
          );
        })}
      </div>

      {/* Unlocked Friends mini shelf */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-serif font-semibold text-[#1F1A17]">Unlocked Friends</span>
          <span className="text-[#6B625B] tabular-nums">
            {unlockedFriends.length} of {KAWAII_CHARACTERS.length}
          </span>
        </div>
        <div className="relative rounded-xl bg-white/80 border border-[#EAE2D3] px-3 pt-2 pb-1.5">
          <div className="flex items-end justify-around gap-1">
            {previewFriends.map((char) => (
              <div
                key={char.key}
                title={char.name}
                className="flex flex-col items-center gap-0.5 min-w-0"
              >
                <img
                  src={char.image}
                  alt={char.name}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-lg object-cover border border-white shadow-xs"
                />
              </div>
            ))}
            {unlockedFriends.length > previewFriends.length && (
              <span className="w-9 h-9 rounded-lg bg-[#F3F6F1] border border-[#DCE5D5] text-[10px] font-semibold text-[#3F5E3A] flex items-center justify-center tabular-nums">
                +{unlockedFriends.length - previewFriends.length}
              </span>
            )}
          </div>
          <div
            aria-hidden="true"
            className="mt-1.5 h-1 rounded-full bg-gradient-to-r from-[#E5DEC9] via-[#D8CEB8] to-[#E5DEC9]"
          />
        </div>
      </div>
    </div>
  );
}
