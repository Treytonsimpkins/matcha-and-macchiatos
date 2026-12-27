import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Circle,
  Coffee,
  Flame,
  Gift,
  Sparkles,
} from 'lucide-react';
import { getTodayDateKey } from '../catalog/spots';
import type {
  CafeProgressState,
  DailyDeckState,
  DailyPollState,
  DailySpinResult,
  WeeklyStreakState,
} from '../types';

export const WHEEL_SLICES: {
  label: string;
  shortLabel: string;
  subLabel: string;
  fill: string;
  textColor: string;
  beans: number;
  dare: string | null;
}[] = [
  {
    label: '+25 Beans',
    shortLabel: '+25',
    subLabel: 'Beans',
    fill: '#F3F6F1',
    textColor: '#233720',
    beans: 25,
    dare: null,
  },
  {
    label: '+50 Beans',
    shortLabel: '+50',
    subLabel: 'Beans',
    fill: '#FAF6F0',
    textColor: '#5B4026',
    beans: 50,
    dare: null,
  },
  {
    label: '+75 Beans',
    shortLabel: '+75',
    subLabel: '+ Dare',
    fill: '#E5ECE1',
    textColor: '#233720',
    beans: 75,
    dare: 'Order Dare: Try your next iced latte with oat milk!',
  },
  {
    label: '+40 Beans',
    shortLabel: '+40',
    subLabel: '+ Dare',
    fill: '#FBF4EF',
    textColor: '#7F411E',
    beans: 40,
    dare: 'Study Dare: Grab a window seat at JPL for 25 min!',
  },
  {
    label: '+150 Jackpot!',
    shortLabel: '+150',
    subLabel: 'Jackpot',
    fill: '#3F5E3A',
    textColor: '#FAF9F6',
    beans: 150,
    dare: null,
  },
  {
    label: '+60 Beans',
    shortLabel: '+60',
    subLabel: '+ Dare',
    fill: '#F3EAE0',
    textColor: '#6A4424',
    beans: 60,
    dare: 'Menu Dare: Try the January Pistachio Shaken or Salted Maple!',
  },
];

const CAFE_RANKS = [
  { title: 'Sipper', minBeans: 0 },
  { title: 'Regular', minBeans: 100 },
  { title: 'Espresso Scout', minBeans: 250 },
  { title: 'Barista Bestie', minBeans: 500 },
  { title: 'Campus Legend', minBeans: 900 },
];

function getCafeRank(beans: number) {
  let current = CAFE_RANKS[0];
  let next: (typeof CAFE_RANKS)[number] | null = CAFE_RANKS[1];
  for (let i = 0; i < CAFE_RANKS.length; i++) {
    if (beans >= CAFE_RANKS[i].minBeans) {
      current = CAFE_RANKS[i];
      next = CAFE_RANKS[i + 1] ?? null;
    }
  }
  const progressPct = next
    ? Math.min(100, Math.round(((beans - current.minBeans) / (next.minBeans - current.minBeans)) * 100))
    : 100;
  return { current, next, progressPct };
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function slicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 0 0 ${end.x} ${end.y} Z`;
}

interface DailySpinAndQuestsProps {
  progress: CafeProgressState;
  dailyDeck: DailyDeckState;
  dailyPoll: DailyPollState | null;
  weeklyStreak: WeeklyStreakState;
  isSignedIn: boolean;
  onSpin: () => Promise<DailySpinResult | null>;
  onClaimQuestBonus: () => Promise<void>;
  onGoToMatcher: () => void;
  onFocusPoll: () => void;
}

export default function DailySpinAndQuests({
  progress,
  dailyDeck,
  dailyPoll,
  weeklyStreak,
  isSignedIn,
  onSpin,
  onClaimQuestBonus,
  onGoToMatcher,
  onFocusPoll,
}: DailySpinAndQuestsProps) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [latestDare, setLatestDare] = useState<string | null>(null);
  const [latestReward, setLatestReward] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const spinTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current !== null) {
        window.clearTimeout(spinTimeoutRef.current);
      }
    };
  }, []);

  const todayKey = getTodayDateKey();
  const alreadySpun = progress.lastSpinDateKey === todayKey;
  const bonusClaimed = progress.lastQuestBonusDateKey === todayKey;

  const swipedCount = Math.min(3, dailyDeck.swipedIds.length);
  const questSwipeDone = dailyDeck.swipedIds.length >= 3;
  const questMysteryDone = Boolean(dailyDeck.mysteryRevealed);
  const questPollDone = Boolean(dailyPoll?.userVote);
  const completedQuests = [questSwipeDone, questMysteryDone, questPollDone].filter(Boolean).length;
  const allQuestsDone = completedQuests === 3;

  const { current: rank, next: nextRank, progressPct } = getCafeRank(progress.beans);

  async function handleSpinClick() {
    if (spinning || alreadySpun) return;
    setSpinning(true);
    setLatestDare(null);
    const result = await onSpin();
    if (!result) {
      setSpinning(false);
      return;
    }

    // Center of slice `i` is i * 60 + 30 degrees clockwise from top.
    // Rotate wheel clockwise so that slice center aligns under top pointer (0°).
    const sliceCenter = result.prizeIndex * 60 + 30;
    const targetMod = (360 - sliceCenter) % 360;
    setRotation((prev) => {
      const currentMod = ((prev % 360) + 360) % 360;
      const delta = (targetMod - currentMod + 360) % 360;
      return prev + 360 * 5 + delta;
    });

    spinTimeoutRef.current = window.setTimeout(() => {
      setSpinning(false);
      setLatestReward(result.label);
      setLatestDare(result.dare);
    }, 3250);
  }

  async function handleClaimClick() {
    if (!allQuestsDone || bonusClaimed || claiming) return;
    setClaiming(true);
    try {
      await onClaimQuestBonus();
    } finally {
      setClaiming(false);
    }
  }

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Card: Daily Cafe Spin Wheel */}
      <div className="lg:col-span-5 rounded-3xl border border-[#E5DEC9] bg-white p-6 flex flex-col justify-between gap-5 shadow-2xs">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9C542B]">
              <Gift size={14} />
              <span>Daily Cafe Spin</span>
            </span>
            <span className="text-[11px] font-medium text-[#6B625B]">
              1 free spin / day
            </span>
          </div>
          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1A17]">
            Spin for Matcha Beans &amp; Dares
          </h3>
        </div>

        {/* SVG Wheel */}
        <div className="relative flex flex-col items-center justify-center py-1">
          {/* Top Pointer */}
          <div
            aria-hidden="true"
            className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-[#9C542B] -mb-2 z-10 drop-shadow-2xs"
          />
          <div
            className="w-[216px] h-[216px] rounded-full border-4 border-[#E5DEC9] shadow-sm overflow-hidden bg-[#FAF9F6]"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning
                ? 'transform 3.2s cubic-bezier(0.16, 0.88, 0.22, 1)'
                : 'none',
            }}
          >
            <svg viewBox="0 0 220 220" className="w-full h-full" role="img" aria-label="Six-slice daily prize wheel">
              {WHEEL_SLICES.map((slice, idx) => {
                const startAngle = idx * 60;
                const endAngle = startAngle + 60;
                const midAngle = startAngle + 30;
                const labelPos = polarToCartesian(110, 110, 68, midAngle);
                return (
                  <g key={slice.label}>
                    <path
                      d={slicePath(110, 110, 110, startAngle, endAngle)}
                      fill={slice.fill}
                      stroke="#E5DEC9"
                      strokeWidth="1.5"
                    />
                    <g transform={`translate(${labelPos.x}, ${labelPos.y}) rotate(${midAngle})`}>
                      <text
                        x="0"
                        y="-3"
                        textAnchor="middle"
                        fill={slice.textColor}
                        fontSize="14"
                        fontWeight="700"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {slice.shortLabel}
                      </text>
                      <text
                        x="0"
                        y="11"
                        textAnchor="middle"
                        fill={slice.textColor}
                        fontSize="9"
                        fontWeight="600"
                        opacity="0.82"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {slice.subLabel}
                      </text>
                    </g>
                  </g>
                );
              })}
              <circle cx="110" cy="110" r="20" fill="#FFFFFF" stroke="#E5DEC9" strokeWidth="2.5" />
              <circle cx="110" cy="110" r="6" fill="#3F5E3A" />
            </svg>
          </div>
        </div>

        <div className="space-y-3">
          {!spinning && (latestDare || (alreadySpun && progress.lastSpinRewardLabel)) && (
            <div className="rounded-xl bg-[#FAF6F0] border border-[#E5DEC9] px-3.5 py-2.5 text-center space-y-1">
              <p className="text-xs font-semibold text-[#1F1A17]">
                Today&apos;s spin: {latestReward ?? progress.lastSpinRewardLabel}
              </p>
              {latestDare && (
                <p className="text-[11px] text-[#6B625B] leading-snug">{latestDare}</p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleSpinClick}
            disabled={spinning || alreadySpun}
            className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors ${
              alreadySpun
                ? 'bg-[#F3F1EC] text-[#6B625B] cursor-default'
                : spinning
                  ? 'bg-[#2F482B] text-white cursor-wait'
                  : 'bg-[#3F5E3A] hover:bg-[#2F482B] text-white'
            }`}
          >
            {spinning
              ? 'Spinning...'
              : alreadySpun
                ? 'Spun Today · Come Back Tomorrow'
                : 'Spin Daily Wheel'}
          </button>

          {!isSignedIn && (
            <p className="text-[11px] text-center text-[#7C736A]">
              Saved on this device · Sign in to keep your Beans synced.
            </p>
          )}
        </div>
      </div>

      {/* Right Card: Matcha Beans, Cafe Rank & Today's 3 Cozy Quests */}
      <div className="lg:col-span-7 rounded-3xl border border-[#E5DEC9] bg-white p-6 flex flex-col justify-between gap-6 shadow-2xs">
        {/* Rank & Beans Header */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3F5E3A]">
                <Award size={14} />
                <span>Cafe Rank &amp; Daily Ritual</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F1A17]">
                {rank.title}
              </h3>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-[#F3F6F1] border border-[#CCD9C4] px-3.5 py-2 text-right">
                <p className="text-[10px] font-medium text-[#2F482B] uppercase tracking-wider">
                  Matcha Beans
                </p>
                <p className="text-lg font-bold text-[#1F1A17] tabular-nums inline-flex items-center gap-1">
                  <Coffee size={15} className="text-[#3F5E3A]" />
                  {progress.beans}
                </p>
              </div>
              {weeklyStreak.currentWeeks > 0 && (
                <div className="rounded-xl bg-[#FBF4EF] border border-[#EBD1BF] px-3 py-2 text-right">
                  <p className="text-[10px] font-medium text-[#7F411E] uppercase tracking-wider">
                    Streak
                  </p>
                  <p className="text-lg font-bold text-[#7F411E] tabular-nums inline-flex items-center gap-1">
                    <Flame size={15} />
                    {weeklyStreak.currentWeeks}w
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#6B625B] tabular-nums">
              <span>{rank.title}</span>
              <span>
                {nextRank
                  ? `${nextRank.minBeans - progress.beans} Beans to ${nextRank.title}`
                  : 'Top rank reached!'}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#F3F1EC] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#3F5E3A] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Today's 3 Cozy Quests */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#1F1A17] uppercase tracking-wider">
              Today&apos;s 3 Cozy Quests
            </p>
            <span className="text-xs font-medium text-[#6B625B] tabular-nums">
              {completedQuests} of 3 complete
            </span>
          </div>

          <ul className="space-y-2.5">
            <li
              className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                questSwipeDone
                  ? 'bg-[#F3F6F1] border-[#CCD9C4]'
                  : 'bg-[#FAF9F6] border-[#E5E2DC]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {questSwipeDone ? (
                  <CheckCircle2 size={18} className="text-[#3F5E3A] shrink-0" />
                ) : (
                  <Circle size={18} className="text-[#B8B0A6] shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1F1A17] truncate">
                    Swipe 3 Daily Drinks
                  </p>
                  <p className="text-[11px] text-[#6B625B] tabular-nums">
                    {swipedCount}/3 swiped in today&apos;s Matcha Match deck
                  </p>
                </div>
              </div>
              {!questSwipeDone && (
                <button
                  type="button"
                  onClick={onGoToMatcher}
                  className="text-xs font-semibold text-[#3F5E3A] hover:text-[#233720] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Go</span>
                  <ArrowRight size={13} />
                </button>
              )}
            </li>

            <li
              className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                questMysteryDone
                  ? 'bg-[#F3F6F1] border-[#CCD9C4]'
                  : 'bg-[#FAF9F6] border-[#E5E2DC]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {questMysteryDone ? (
                  <CheckCircle2 size={18} className="text-[#3F5E3A] shrink-0" />
                ) : (
                  <Circle size={18} className="text-[#B8B0A6] shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1F1A17] truncate">
                    Unwrap Today&apos;s Mystery Card
                  </p>
                  <p className="text-[11px] text-[#6B625B]">
                    {questMysteryDone
                      ? 'Rare card revealed!'
                      : 'Hidden inside today’s 5-card deck'}
                  </p>
                </div>
              </div>
              {!questMysteryDone && (
                <button
                  type="button"
                  onClick={onGoToMatcher}
                  className="text-xs font-semibold text-[#3F5E3A] hover:text-[#233720] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Unwrap</span>
                  <ArrowRight size={13} />
                </button>
              )}
            </li>

            <li
              className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                questPollDone
                  ? 'bg-[#F3F6F1] border-[#CCD9C4]'
                  : 'bg-[#FAF9F6] border-[#E5E2DC]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {questPollDone ? (
                  <CheckCircle2 size={18} className="text-[#3F5E3A] shrink-0" />
                ) : (
                  <Circle size={18} className="text-[#B8B0A6] shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1F1A17] truncate">
                    Vote in This or That
                  </p>
                  <p className="text-[11px] text-[#6B625B]">
                    {questPollDone
                      ? 'Vote counted — see how campus voted!'
                      : 'Takes 3 seconds right below'}
                  </p>
                </div>
              </div>
              {!questPollDone && (
                <button
                  type="button"
                  onClick={onFocusPoll}
                  className="text-xs font-semibold text-[#3F5E3A] hover:text-[#233720] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <span>Vote</span>
                  <ArrowRight size={13} />
                </button>
              )}
            </li>
          </ul>
        </div>

        {/* Bonus Claim Button */}
        <button
          type="button"
          onClick={handleClaimClick}
          disabled={!allQuestsDone || bonusClaimed || claiming}
          className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
            bonusClaimed
              ? 'bg-[#E5ECE1] text-[#233720] cursor-default'
              : allQuestsDone
                ? 'bg-[#9C542B] hover:bg-[#7F411E] text-white'
                : 'bg-[#F3F1EC] text-[#7C736A] cursor-not-allowed'
          }`}
        >
          {bonusClaimed ? (
            <>
              <Check size={15} />
              <span>+50 Bonus Beans Claimed Today</span>
            </>
          ) : claiming ? (
            <span>Claiming Bonus...</span>
          ) : allQuestsDone ? (
            <>
              <Sparkles size={15} />
              <span>Claim +50 Bonus Beans</span>
            </>
          ) : (
            <span>Complete All 3 Quests for +50 Bonus Beans</span>
          )}
        </button>
      </div>
    </section>
  );
}
