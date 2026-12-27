import { useState } from 'react';
import { Trophy, Users } from 'lucide-react';
import { BATTLE_TEAMS } from '../data/spots';
import type { CampusBattlesState, StudentUser } from '../types';

interface CampusBattlesCardProps {
  battles: CampusBattlesState | null;
  user: StudentUser | null;
  onSelectTeam: (team: string) => Promise<void>;
  onRequestAuth: () => void;
}

export default function CampusBattlesCard({
  battles,
  user,
  onSelectTeam,
  onRequestAuth,
}: CampusBattlesCardProps) {
  const [filter, setFilter] = useState<'all' | 'Major' | 'Dorm'>('all');
  const [savingTeam, setSavingTeam] = useState(false);

  if (!battles) return null;

  const visible = battles.standings.filter(
    (row) => filter === 'all' || row.category === filter
  );
  const topScore = Math.max(1, ...visible.map((r) => r.spotsVisited));

  const cs = battles.standings.find((s) => s.team === 'Computer Science');
  const eng = battles.standings.find((s) => s.team === 'Engineering');

  async function handleTeamChange(team: string) {
    if (!user) {
      onRequestAuth();
      return;
    }
    setSavingTeam(true);
    try {
      await onSelectTeam(team);
    } finally {
      setSavingTeam(false);
    }
  }

  return (
    <section
      className="bg-white border border-[#E5E2DC] rounded-3xl p-6 sm:p-7 space-y-6"
      aria-label="Campus Battles monthly leaderboard"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5E2DC]">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#9C542B] inline-flex items-center gap-1.5">
            <Trophy size={13} />
            <span>Campus Battles · {battles.monthLabel}</span>
          </p>
          <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F1A17]">
            Which major or dorm drinks the most?
          </h3>
          <p className="text-xs sm:text-sm text-[#6B625B]">
            Every study check-in, drink rating, and passport stamp adds a point to your team this
            month.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <label className="sr-only" htmlFor="battle-team-select">
            Your battle team
          </label>
          <select
            id="battle-team-select"
            disabled={savingTeam}
            value={battles.userTeam || ''}
            onChange={(e) => {
              if (e.target.value) handleTeamChange(e.target.value);
            }}
            className="bg-[#FAF9F6] border border-[#E5E2DC] rounded-lg px-3 py-2 text-xs font-medium text-[#1F1A17] focus:border-[#3F5E3A]"
          >
            <option value="" disabled>
              {user ? 'Pick your team...' : 'Sign in to join a team'}
            </option>
            {BATTLE_TEAMS.map((t) => (
              <option key={t.name} value={t.name}>
                {t.name} ({t.category})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
            {(['all', 'Major', 'Dorm'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === tab
                    ? 'bg-white text-[#1F1A17] shadow-2xs'
                    : 'text-[#6B625B] hover:text-[#1F1A17]'
                }`}
              >
                {tab === 'all' ? 'All' : `${tab}s`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Spotlight Rivalry Strip: CS vs Engineering */}
      {cs && eng && (
        <div className="rounded-2xl bg-[#FCF9F2] border border-dashed border-[#D8D0C0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs font-semibold text-[#6B625B]">Spotlight Rivalry</div>
          <div className="flex items-center gap-4 text-sm font-serif font-semibold">
            <span className="text-[#3F5E3A] tabular-nums">
              CS · {cs.spotsVisited}
            </span>
            <span className="text-xs font-sans font-medium text-[#9A918A]">vs.</span>
            <span className="text-[#9C542B] tabular-nums">
              Engineering · {eng.spotsVisited}
            </span>
          </div>
        </div>
      )}

      {/* Ranked Leaderboard */}
      <ol className="space-y-2.5">
        {visible.map((row, idx) => {
          const widthPct =
            row.spotsVisited > 0 ? Math.max(8, Math.round((row.spotsVisited / topScore) * 100)) : 0;
          const isMine = battles.userTeam === row.team;

          return (
            <li
              key={row.team}
              className={`rounded-xl border px-4 py-3 space-y-2 transition-colors ${
                isMine
                  ? 'bg-[#F3F6F1] border-[#3F5E3A]'
                  : 'bg-[#FAF9F6]/70 border-[#E8E4DC]'
              }`}
            >
              <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 font-serif font-semibold text-[#6B625B] tabular-nums shrink-0">
                    #{idx + 1}
                  </span>
                  <span className="font-semibold text-[#1F1A17] truncate">{row.team}</span>
                  <span className="text-[11px] text-[#6B625B] hidden sm:inline">
                    {row.category}
                  </span>
                  {isMine && (
                    <span className="text-[11px] font-semibold text-[#3F5E3A] shrink-0">
                      Your team
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0 tabular-nums">
                  <span className="text-[11px] text-[#6B625B] inline-flex items-center gap-1">
                    <Users size={11} />
                    {row.members}
                  </span>
                  <span className="font-serif font-semibold text-[#1F1A17]">
                    {row.spotsVisited} {row.spotsVisited === 1 ? 'visit' : 'visits'}
                  </span>
                </div>
              </div>

              <div className="h-2 rounded-full bg-[#ECE8E1] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${widthPct}%`, backgroundColor: row.color }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
