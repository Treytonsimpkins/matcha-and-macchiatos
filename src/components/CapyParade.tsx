import { useState } from 'react';
import { Pause, Play } from 'lucide-react';

const CAPY_NOTES = [
  'Off to JPL 3rd floor!',
  'Oatmilk matcha break!',
  'Found an open outlet!',
  'Cozy autumn stroll',
  'Squeak! Wait for us!',
  'Time for a study sprint',
];

function MamaCapySvg() {
  return (
    <svg
      viewBox="0 0 92 64"
      className="w-[74px] h-[52px] overflow-visible"
      aria-hidden="true"
    >
      {/* Back legs */}
      <rect
        x="22"
        y="44"
        width="8"
        height="15"
        rx="4"
        fill="#7C5134"
        className="animate-leg-b"
      />
      <rect
        x="52"
        y="44"
        width="8"
        height="15"
        rx="4"
        fill="#7C5134"
        className="animate-leg-a"
      />

      {/* Body */}
      <ellipse cx="42" cy="37" rx="25" ry="16" fill="#A6714B" />
      {/* Subtle belly highlight */}
      <ellipse cx="40" cy="42" rx="17" ry="8" fill="#B8835C" opacity="0.55" />

      {/* Front legs */}
      <rect
        x="27"
        y="45"
        width="8"
        height="15"
        rx="4"
        fill="#8E5E3D"
        className="animate-leg-a"
      />
      <rect
        x="57"
        y="45"
        width="8"
        height="15"
        rx="4"
        fill="#8E5E3D"
        className="animate-leg-b"
      />

      {/* Head (facing right) */}
      <path
        d="M 54 22 C 58 14, 73 14, 80 18 C 85 21, 86 29, 82 34 C 78 38, 66 39, 57 36 Z"
        fill="#A6714B"
      />
      {/* Snout shading */}
      <path
        d="M 76 19 C 83 20, 85 27, 82 33 C 79 35, 75 35, 74 32 Z"
        fill="#7C5134"
        opacity="0.45"
      />
      {/* Ear */}
      <ellipse cx="60" cy="17" rx="4.5" ry="3.5" fill="#7C5134" />
      <ellipse cx="60.5" cy="17.5" rx="2.2" ry="1.8" fill="#C4926B" />
      {/* Eye & calm smile */}
      <circle cx="71" cy="23.5" r="2.2" fill="#1F1A17" />
      <circle cx="71.6" cy="22.8" r="0.6" fill="#FFFFFF" />
      <path
        d="M 75 30 Q 79 31.5 82 29.5"
        stroke="#4B2E1B"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Cozy rust-autumn scarf */}
      <path
        d="M 51 28 Q 59 35 67 33 L 65 39 Q 57 41 49 34 Z"
        fill="#9C542B"
      />
      <path
        d="M 52 33 L 43 43 L 48 45 L 56 36 Z"
        fill="#7F411E"
      />

      {/* Tiny iced matcha cup balanced on Mama Capy's back */}
      <g transform="translate(33, 8)">
        <line
          x1="7"
          y1="-4"
          x2="8.5"
          y2="4"
          stroke="#7C5134"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <rect
          x="2"
          y="2"
          width="11"
          height="13"
          rx="2.5"
          fill="#FAF9F6"
          stroke="#3F5E3A"
          strokeWidth="1.2"
        />
        <rect x="3.2" y="6" width="8.6" height="7.8" rx="1.5" fill="#6F9463" />
        <rect x="3.2" y="10.5" width="8.6" height="3.3" rx="1" fill="#E5ECE1" />
      </g>
    </svg>
  );
}

function BabyCapySvg({ hasLeaf = true }: { hasLeaf?: boolean }) {
  return (
    <svg
      viewBox="0 0 72 52"
      className="w-[46px] h-[34px] overflow-visible"
      aria-hidden="true"
    >
      {/* Back legs */}
      <rect
        x="17"
        y="34"
        width="6.5"
        height="12"
        rx="3.2"
        fill="#8A5C3D"
        className="animate-baby-leg-b"
      />
      <rect
        x="39"
        y="34"
        width="6.5"
        height="12"
        rx="3.2"
        fill="#8A5C3D"
        className="animate-baby-leg-a"
      />

      {/* Body */}
      <ellipse cx="32" cy="29" rx="19" ry="12.5" fill="#B8835C" />

      {/* Front legs */}
      <rect
        x="21"
        y="35"
        width="6.5"
        height="12"
        rx="3.2"
        fill="#9D6B48"
        className="animate-baby-leg-a"
      />
      <rect
        x="43"
        y="35"
        width="6.5"
        height="12"
        rx="3.2"
        fill="#9D6B48"
        className="animate-baby-leg-b"
      />

      {/* Head */}
      <path
        d="M 41 18 C 44 11, 56 11, 62 15 C 66 17, 67 24, 63 27 C 60 30, 50 31, 43 29 Z"
        fill="#B8835C"
      />
      {/* Ear */}
      <ellipse cx="46" cy="14" rx="3.5" ry="2.8" fill="#8A5C3D" />
      {/* Eye */}
      <circle cx="55" cy="19.5" r="2" fill="#1F1A17" />
      <circle cx="55.6" cy="18.9" r="0.6" fill="#FFFFFF" />

      {/* Tiny autumn leaf or matcha sprout on baby's head */}
      {hasLeaf ? (
        <path
          d="M 52 12 Q 55 5 61 8 Q 57 13 52 12 Z"
          fill="#9C542B"
        />
      ) : (
        <path
          d="M 52 12 Q 55 5 60 7 Q 57 13 52 12 Z"
          fill="#3F5E3A"
        />
      )}
    </svg>
  );
}

export default function CapyParade() {
  const [paused, setPaused] = useState(false);
  const [hopId, setHopId] = useState<string | null>(null);
  const [noteIndex, setNoteIndex] = useState<number | null>(null);
  const [noteKey, setNoteKey] = useState(0);

  function triggerHop(who: string) {
    setHopId(who);
    setNoteIndex((prev) => (prev === null ? 0 : (prev + 1) % CAPY_NOTES.length));
    setNoteKey((k) => k + 1);
    window.setTimeout(() => {
      setHopId((current) => (current === who ? null : current));
    }, 440);
  }

  return (
    <div
      className="relative w-full overflow-hidden border-b border-[#E5E2DC] bg-[#F5F2EC]/75"
      aria-label="Matcha Capy and two baby capybaras strolling across campus"
    >
      <div className="relative h-[74px] w-full flex items-end">
        {/* Subtle stone walkway baseline */}
        <div
          className="absolute bottom-2 inset-x-0 border-b border-dashed border-[#D8D2C7]"
          aria-hidden="true"
        />

        {/* Subtle scattered autumn leaves along the path */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
          aria-hidden="true"
        >
          <ellipse cx="14%" cy="62" rx="5" ry="2.2" fill="#9C542B" transform="rotate(-12 140 62)" />
          <ellipse cx="38%" cy="64" rx="4.5" ry="2" fill="#3F5E3A" transform="rotate(10 380 64)" />
          <ellipse cx="67%" cy="63" rx="5" ry="2.2" fill="#B5754A" transform="rotate(-8 670 63)" />
          <ellipse cx="86%" cy="64" rx="4" ry="1.8" fill="#9C542B" transform="rotate(14 860 64)" />
        </svg>

        {/* Walking Capybara Family */}
        <div
          className={`animate-capy-march relative z-10 flex items-end gap-2 pb-1.5 ${
            paused ? 'capy-paused' : ''
          }`}
        >
          {/* Floating speech note when tapped */}
          {noteIndex !== null && (
            <div
              key={noteKey}
              className="animate-float-up absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-white border border-[#E5E2DC] text-[#1F1A17] text-[11px] font-medium px-2.5 py-1 rounded-lg shadow-xs pointer-events-none"
            >
              {CAPY_NOTES[noteIndex]}
            </div>
          )}

          {/* Baby Capy #2 (smallest, trailing behind) */}
          <button
            type="button"
            onClick={() => triggerHop('baby2')}
            title="Say hi to Baby Capy"
            aria-label="Tap smallest baby capybara"
            className={`cursor-pointer focus-visible:outline-none hover:brightness-105 transition-transform ${
              hopId === 'baby2' ? 'animate-capy-hop' : ''
            }`}
          >
            <div className="animate-baby-bob scale-90 origin-bottom">
              <BabyCapySvg hasLeaf={false} />
            </div>
          </button>

          {/* Baby Capy #1 (following right behind Mama) */}
          <button
            type="button"
            onClick={() => triggerHop('baby1')}
            title="Say hi to Baby Capy"
            aria-label="Tap baby capybara"
            className={`cursor-pointer focus-visible:outline-none hover:brightness-105 transition-transform ${
              hopId === 'baby1' ? 'animate-capy-hop' : ''
            }`}
          >
            <div className="animate-baby-bob">
              <BabyCapySvg hasLeaf />
            </div>
          </button>

          {/* Mama Matcha Capy leading the way */}
          <button
            type="button"
            onClick={() => triggerHop('mama')}
            title="Say hi to Matcha Capy"
            aria-label="Tap Matcha Capy"
            className={`cursor-pointer focus-visible:outline-none hover:brightness-105 transition-transform ml-1 ${
              hopId === 'mama' ? 'animate-capy-hop' : ''
            }`}
          >
            <div className="animate-capy-bob">
              <MamaCapySvg />
            </div>
          </button>
        </div>

        {/* Quiet Pause / Play control in the corner */}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Resume capybara walk' : 'Pause capybara walk'}
          title={paused ? 'Resume capybara walk' : 'Pause capybara walk'}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-20 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#6B625B] hover:text-[#1F1A17] bg-[#FAF9F6]/90 hover:bg-white border border-[#E5E2DC] px-2.5 py-1.5 rounded-lg transition-colors"
        >
          {paused ? <Play size={12} /> : <Pause size={12} />}
          <span className="hidden sm:inline">{paused ? 'Walk' : 'Pause'}</span>
        </button>
      </div>
    </div>
  );
}
