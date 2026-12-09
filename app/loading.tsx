export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[75vh] w-full items-center justify-center p-4"
    >
      <span className="sr-only">Preparing your lab...</span>

      <style>{`
        @keyframes kirby-inhale-state {
          0%, 22% { opacity: 1; transform: scale(1, 1); }
          27% { opacity: 1; transform: scale(1.18, 1.11); }
          31%, 42% { opacity: 1; transform: scale(1.13, 1.07); }
          47% { opacity: 1; transform: scale(1.3, 1.19); }
          51%, 62% { opacity: 1; transform: scale(1.24, 1.14); }
          67% { opacity: 1; transform: scale(1.36, 1.24); }
          71%, 93% { opacity: 0; transform: scale(1.38, 1.26); }
          97%, 100% { opacity: 1; transform: scale(1, 1); }
        }
        @keyframes kirby-stuffed-state {
          0%, 66% { opacity: 0; transform: scale(1.15, 1.1); }
          71% { opacity: 1; transform: scale(1.38, 1.28); }
          76%, 88% { opacity: 1; transform: scale(1.3, 1.22); }
          93% { opacity: 0; transform: scale(0.95, 1.04); }
          100% { opacity: 0; transform: scale(1, 1); }
        }
        @keyframes inhale-wind {
          0% { transform: translateX(22px); opacity: 0; }
          30% { opacity: 0.85; }
          100% { transform: translateX(-26px); opacity: 0; }
        }
        @keyframes wind-fade {
          0%, 64% { opacity: 1; }
          70%, 94% { opacity: 0; }
          100% { opacity: 1; }
        }
        @keyframes eat-disk-1 {
          0%, 8% { transform: translate(0, 0) scale(1); opacity: 1; }
          24% { transform: translate(-92px, -2px) scale(0.5); opacity: 1; }
          28%, 93% { transform: translate(-106px, -2px) scale(0); opacity: 0; }
          100% { transform: translate(0, 0) scale(1); opacity: 1; }
        }
        @keyframes eat-disk-2 {
          0%, 28% { transform: translate(0, 0) scale(1); opacity: 1; }
          44% { transform: translate(-92px, -20px) scale(0.45); opacity: 1; }
          48%, 93% { transform: translate(-106px, -20px) scale(0); opacity: 0; }
          100% { transform: translate(0, 0) scale(1); opacity: 1; }
        }
        @keyframes eat-disk-3 {
          0%, 48% { transform: translate(0, 0) scale(1); opacity: 1; }
          64% { transform: translate(-92px, -38px) scale(0.4); opacity: 1; }
          68%, 93% { transform: translate(-106px, -38px) scale(0); opacity: 0; }
          100% { transform: translate(0, 0) scale(1); opacity: 1; }
        }
      `}</style>

      <div className="flex w-full max-w-xl flex-col items-center rounded-3xl border-[3px] border-ink bg-canvas px-6 py-9 text-center shadow-brutal-lg sm:px-12 sm:py-11">
        {/* DSA.LAB. Wordmark */}
        <div className="font-display text-xl font-extrabold tracking-tight text-primary">
          <span>DSA</span>
          <span className="text-accent-indigo">.</span>
          <span>LAB</span>
          <span className="text-accent-coral">.</span>
        </div>

        {/* Hero Centerpiece: Kirby Growing Larger Per Disk & Becoming Giant Full-Belly Kirby */}
        <div className="my-9 flex items-end justify-center gap-6 pt-8">
          {/* Kirby Stage (Grows Larger Per Disk -> Giant Stuffed-Belly Sprite) */}
          <div className="relative flex h-32 w-36 items-end justify-center">
            {/* Phase 1: Inhaling Kirby (Steps Up Size After Disk 1 & Disk 2) */}
            <div className="absolute bottom-0 origin-bottom animate-[kirby-inhale-state_6.5s_ease-in-out_infinite] motion-reduce:hidden">
              <svg
                width="104"
                height="104"
                viewBox="0 0 16 15"
                shapeRendering="crispEdges"
                aria-hidden="true"
                className="block drop-shadow-[3px_3px_0_var(--border-ink)]"
              >
                <path
                  fill="#1E1B18"
                  d="M5 1h6v1h2v1h1v2h1v5h-1v2h-1v1h1v2h-5v-1H7v1H2v-2h1v-1H2v-2H1V5h1V3h1V2h2V1z"
                />
                <path
                  fill="#FF85A1"
                  d="M5 2h6v1h2v2h1v5h-1v2H3v-2H2V5h1V3h2V2z"
                />
                <path fill="#FFB3C6" d="M5 3h3v1H4v2H3V4h2V3z" />
                <rect x="1" y="6" width="1" height="3" fill="#FF85A1" />
                <rect x="14" y="5" width="2" height="2" fill="#1E1B18" />
                <rect x="14" y="6" width="1" height="2" fill="#FF85A1" />
                <rect x="6" y="4" width="1" height="1" fill="#FFFFFF" />
                <rect x="6" y="5" width="1" height="2" fill="#1E1B18" />
                <rect x="10" y="4" width="1" height="1" fill="#FFFFFF" />
                <rect x="10" y="5" width="1" height="2" fill="#1E1B18" />
                <rect x="4" y="7" width="2" height="1" fill="#FF4D6D" />
                <rect x="12" y="7" width="1" height="1" fill="#FF4D6D" />
                <rect x="7" y="7" width="4" height="4" fill="#1E1B18" />
                <rect x="8" y="8" width="3" height="3" fill="#800F2F" />
                <rect x="9" y="9" width="2" height="2" fill="#FF4D6D" />
                <path fill="#E63946" d="M3 13h4v1H3v-1zm6 0h4v1H9v-1z" />
              </svg>
            </div>

            {/* Phase 2: Giant Full-Belly Stuffed Kirby (After Swallowing Disk 3) */}
            <div className="absolute bottom-0 origin-bottom animate-[kirby-stuffed-state_6.5s_ease-in-out_infinite] motion-reduce:opacity-100 motion-reduce:animate-none">
              <svg
                width="116"
                height="116"
                viewBox="0 0 20 19"
                shapeRendering="crispEdges"
                aria-hidden="true"
                className="block drop-shadow-[3px_3px_0_var(--border-ink)]"
              >
                {/* Wide Balloon Outline with High Stubby Shoulder Arms */}
                <path
                  fill="#1E1B18"
                  d="M2 1h3v1h2v-1h6v1h2V1h3v2h1v4h1v6h-1v2h-1v1h-1v2h-5v-1H8v1H3v-2H2v-1H1v-2H0V7h1V3h1V1z"
                />
                {/* Main Pink Balloon Body */}
                <path
                  fill="#FF85A1"
                  d="M3 2h2v1h2V2h6v1h2V2h2v2h1v3h1v6h-1v2H2v-2H1V7h1V4h1V2z"
                />
                {/* Soft Belly & Forehead Highlight */}
                <path
                  fill="#FFB3C6"
                  d="M7 3h6v1h2v2h1v5h-1v2H5v-2H4V6h1V4h2V3z"
                />
                {/* Bottom Belly Shading */}
                <path fill="#FF5C8A" d="M3 14h14v1H3v-1z" />
                {/* Tall Eyes with White Shine & Blue Bottom Iris */}
                <rect x="7" y="4" width="1" height="1" fill="#FFFFFF" />
                <rect x="7" y="5" width="1" height="2" fill="#1E1B18" />
                <rect x="7" y="7" width="1" height="1" fill="#2563EB" />
                <rect x="12" y="4" width="1" height="1" fill="#FFFFFF" />
                <rect x="12" y="5" width="1" height="2" fill="#1E1B18" />
                <rect x="12" y="7" width="1" height="1" fill="#2563EB" />
                {/* Puffed Rosy Cheeks */}
                <rect x="4" y="7" width="2" height="1" fill="#FF3366" />
                <rect x="14" y="7" width="2" height="1" fill="#FF3366" />
                {/* Tight Sealed Puffed-Cheek Mouth )-( */}
                <rect x="8" y="8" width="1" height="2" fill="#1E1B18" />
                <rect x="9" y="8" width="2" height="1" fill="#1E1B18" />
                <rect x="11" y="8" width="1" height="2" fill="#1E1B18" />
                {/* Red Feet Tucked Under Huge Belly */}
                <path fill="#E63946" d="M3 16h5v2H3v-2zm9 0h5v2h-5v-2z" />
                <rect x="4" y="17" width="1" height="1" fill="#FFB3C6" />
                <rect x="15" y="17" width="1" height="1" fill="#FFB3C6" />
              </svg>
            </div>
          </div>

          {/* Wind Vortex (Fades Out Once Stuffed) */}
          <div
            aria-hidden="true"
            className="pointer-events-none flex h-28 flex-col justify-center gap-2.5 pt-1 animate-[wind-fade_6.5s_linear_infinite] motion-reduce:hidden"
          >
            <span className="h-0.5 w-8 rounded-full bg-ink/60 animate-[inhale-wind_0.85s_linear_infinite]" />
            <span className="h-0.5 w-10 rounded-full bg-accent-indigo animate-[inhale-wind_0.85s_linear_0.28s_infinite]" />
            <span className="h-0.5 w-7 rounded-full bg-ink/60 animate-[inhale-wind_0.85s_linear_0.56s_infinite]" />
          </div>

          {/* 3-Peg Towers of Hanoi Stand */}
          <div className="relative flex h-28 w-52 items-end justify-between px-6 pb-[3px]">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-ink"
            />
            {/* Peg 1 with 3 Disks */}
            <div
              aria-hidden="true"
              className="relative flex h-24 w-14 flex-col items-center justify-end"
            >
              <span className="h-24 w-1 rounded-t-full bg-ink" />
              <span className="absolute bottom-[37px] h-4 w-9 rounded-full border-2 border-ink bg-accent-lime shadow-brutal-sm animate-[eat-disk-1_6.5s_ease-in_infinite] motion-reduce:animate-none" />
              <span className="absolute bottom-[19px] h-4 w-12 rounded-full border-2 border-ink bg-accent-yellow shadow-brutal-sm animate-[eat-disk-2_6.5s_ease-in_infinite] motion-reduce:animate-none" />
              <span className="absolute bottom-[1px] h-4 w-16 rounded-full border-2 border-ink bg-accent-coral shadow-brutal-sm animate-[eat-disk-3_6.5s_ease-in_infinite] motion-reduce:animate-none" />
            </div>
            {/* Peg 2 */}
            <div
              aria-hidden="true"
              className="relative flex h-24 w-14 flex-col items-center justify-end"
            >
              <span className="h-24 w-1 rounded-t-full bg-ink" />
            </div>
            {/* Peg 3 */}
            <div
              aria-hidden="true"
              className="relative flex h-24 w-14 flex-col items-center justify-end"
            >
              <span className="h-24 w-1 rounded-t-full bg-ink" />
            </div>
          </div>
        </div>

        {/* Supporting Label */}
        <h1 className="font-subheading text-lg font-bold tracking-tight text-primary sm:text-xl">
          Preparing your lab
        </h1>
        <p className="mt-1 font-sans text-xs text-secondary">
          Loading structures, challenges, and saved progress.
        </p>

        {/* Full-Width Pill Progress Bar */}
        <div className="mt-6 h-2.5 w-full overflow-hidden rounded-full border-2 border-ink bg-surface">
          <div className="h-full w-1/3 rounded-full bg-accent-indigo animate-[bar-slide_1.3s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}
