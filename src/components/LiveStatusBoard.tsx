import { useState } from 'react';
import { MapPin, Plug } from 'lucide-react';
import { LIVE_CHECKIN_SPOTS, STATUS_OPTIONS, formatRelativeTime } from '../catalog/spots';
import type { PostCampus, SpotStatusKind, SpotStatusSummary } from '../types';

interface LiveStatusBoardProps {
  statuses: SpotStatusSummary[];
  onCheckIn: (payload: {
    location: string;
    campus: PostCampus;
    status: SpotStatusKind;
  }) => Promise<void>;
}

const FEATURED_KEYS = [
  'jpl-3rd-floor',
  'java-hut-jpl',
  'starbucks-su',
  'buena-vista-cafe',
];

export default function LiveStatusBoard({ statuses, onCheckIn }: LiveStatusBoardProps) {
  const [busySpot, setBusySpot] = useState<string | null>(null);
  const statusMap = new Map(statuses.map((s) => [s.spotKey, s]));

  const rows = FEATURED_KEYS.map((key) => {
    const meta = LIVE_CHECKIN_SPOTS.find((p) => p.spotKey === key)!;
    const summary = statusMap.get(key) || null;
    return { meta, summary };
  });

  async function handleTap(
    spotKey: string,
    location: string,
    campus: PostCampus,
    status: SpotStatusKind
  ) {
    setBusySpot(`${spotKey}-${status}`);
    try {
      await onCheckIn({ location, campus, status });
    } finally {
      setBusySpot(null);
    }
  }

  return (
    <section
      className="bg-white border border-[#E5E2DC] rounded-2xl p-6 space-y-5"
      aria-label="Live study spot check-ins"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#E5E2DC]">
        <div>
          <p className="text-xs font-semibold text-[#3F5E3A]">Live Spot Check-Ins</p>
          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1A17] mt-0.5">
            How busy is campus right now?
          </h3>
        </div>
        <p className="text-xs text-[#6B625B]">
          One tap updates live crowd &amp; outlet status for everyone.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.map(({ meta, summary }) => {
          const crowdOpt = summary?.latestCrowd
            ? STATUS_OPTIONS.find((o) => o.id === summary.latestCrowd)
            : null;

          return (
            <div
              key={meta.spotKey}
              className="border border-[#E5E2DC] rounded-xl p-4 bg-[#FAF9F6]/60 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="font-semibold text-sm text-[#1F1A17] truncate">
                    {meta.name}
                  </h4>
                  <p className="text-xs text-[#6B625B] inline-flex items-center gap-1 mt-0.5">
                    <MapPin size={11} />
                    <span>{meta.campus}</span>
                  </p>
                </div>

                <div className="text-right shrink-0 space-y-0.5">
                  {summary ? (
                    <>
                      <p className="text-xs font-semibold text-[#1F1A17] inline-flex items-center gap-1.5">
                        {crowdOpt ? crowdOpt.label : 'Checked in'}
                        {summary.outletsOpen && (
                          <span className="inline-flex items-center gap-0.5 text-[#2C4B52] font-medium">
                            · <Plug size={11} /> Outlets open
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#6B625B] tabular-nums">
                        {formatRelativeTime(summary.lastUpdated)} · {summary.todayCount}{' '}
                        {summary.todayCount === 1 ? 'check-in' : 'check-ins'}
                      </p>
                    </>
                  ) : (
                    <p className="text-[11px] text-[#9A918A]">No recent reports</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {STATUS_OPTIONS.map((opt) => {
                  const isActive =
                    opt.id === 'outlets'
                      ? Boolean(summary?.outletsOpen)
                      : summary?.latestCrowd === opt.id;
                  const isBusy = busySpot === `${meta.spotKey}-${opt.id}`;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTap(meta.spotKey, meta.name, meta.campus, opt.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap disabled:opacity-60 ${
                        isActive ? opt.activeClass : opt.idleClass
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
