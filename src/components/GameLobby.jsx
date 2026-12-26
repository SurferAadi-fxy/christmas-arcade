import { motion } from "motion/react";
import {
  ArrowLeft,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Trophy,
  Lock,
  BookOpen,
  TreePine,
  Snowflake,
  Crown,
} from "lucide-react";

function SnowmanIcon({ className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="8.5" y="2.2" width="7" height="3.2" rx="0.8" fill="currentColor" />
      <rect x="7" y="5" width="10" height="1.4" rx="0.7" fill="currentColor" />
      <circle cx="12" cy="9.2" r="3" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="16.5" r="4.8" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 9.4l2.4.5" stroke="#f97316" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="12" cy="15.2" r="0.75" fill="currentColor" />
      <circle cx="12" cy="17.8" r="0.75" fill="currentColor" />
    </svg>
  );
}

// Gentle foreground snow specks floating across the Lobby backdrop
const LOBBY_FLAKES = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  size: 4 + (i % 4) * 2.2,
  dur: 7 + (i % 6) * 2,
  delay: -(i * 0.7),
  opacity: 0.35 + (i % 4) * 0.15,
}));

export default function GameLobby({
  game,
  appState,
  onBack,
  onLaunch,
  onOpenSettings,
  onUiSound,
}) {
  const savedRun = appState.savesByGame[game.id];
  const highScores = appState.highScoresByGame[game.id] || [];
  const stars = appState.starsByGame[game.id] || 0;
  const storyLocked =
    game.category === "story" && game.stage > appState.storyUnlockedStage;

  const volPercent = Math.round((appState.settings?.masterVolume ?? 0.75) * 100);

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.4 }}
      className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6"
    >
      {/* Extra Snowy Frosted Atmosphere Behind Lobby */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35 blur-[2px]"
          style={{ backgroundImage: "url('/images/bg-christmas.png')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#041129]/75 via-[#071d42]/55 to-[#041026]/88" />
        {LOBBY_FLAKES.map((f) => (
          <motion.span
            key={f.id}
            initial={{ y: -20 }}
            animate={{ y: "105vh", x: [0, 14, -10, 0] }}
            transition={{
              repeat: Infinity,
              duration: f.dur,
              delay: f.delay,
              ease: "linear",
            }}
            style={{
              left: f.left,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
            }}
            className="absolute top-0 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
          />
        ))}
      </div>

      {/* Top Back Bar */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <button
          onClick={() => {
            onUiSound("click");
            onBack();
          }}
          className="royal-panel flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#fff9eb] transition hover:border-[#fde68a]"
        >
          <ArrowLeft className="h-4 w-4 text-[#f4c66a]" /> Back to Snowy Path
        </button>

        <div className="ice-glass flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-[#fde68a]">
          <TreePine className="h-4 w-4 text-emerald-300" />
          <span>{game.stage <= 6 ? `STAGE 0${game.stage}` : "BONUS STAGE 07"}</span>
          <span className="text-white/40">•</span>
          <SnowmanIcon className="h-4 w-4 text-sky-200" />
          <span className="text-sky-100">{game.genre}</span>
        </div>
      </div>

      {/* Main Frosted Lobby Frame */}
      <div className="royal-panel relative overflow-hidden rounded-[32px] shadow-[0_30px_80px_rgba(2,10,28,0.88)]">
        {/* Hero Banner Header with Snowy Gradient Vignette */}
        <div className="relative overflow-hidden border-b border-[#f4c66a]/40 px-6 pb-7 pt-8 sm:px-9">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-45"
            style={{ backgroundImage: `url('${game.coverImage}')` }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#041129]/95 via-[#071d42]/80 to-[#051533]/88" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#fde68a]/80 to-transparent" />

          <div className="relative z-10 flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-2xl">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#f4c66a]/65 bg-[#061634]/85 px-3.5 py-1 text-[10px] font-black uppercase tracking-[0.22em] text-[#fde68a]">
                <Snowflake className="h-3.5 w-3.5 text-sky-300" />
                North Pole 3D Mission Briefing
              </div>
              <h1 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-3xl font-black leading-tight text-transparent sm:text-4xl lg:text-5xl">
                {game.title}
              </h1>
              <p className="font-poetic mt-2 text-lg italic leading-snug text-sky-100/95 sm:text-xl">
                {game.description || game.subtitle}
              </p>
            </div>

            {/* 3-Star Trophy Medallion */}
            <div className="ice-glass flex flex-col items-center rounded-2xl px-5 py-3">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#f4c66a]">
                Stage Stars
              </span>
              <div className="mt-1.5 flex items-center gap-1.5">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-6 w-6 drop-shadow ${
                      n <= stars
                        ? "fill-[#fde68a] text-[#f4c66a]"
                        : "text-white/25"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Two-Column Body: Mode Selector + Redesigned Snowy Hall of Frost Leaderboard */}
        <div className="grid grid-cols-1 gap-7 p-6 sm:p-8 lg:grid-cols-12">
          {/* LEFT: Mode Selection */}
          <div className="flex flex-col gap-3.5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-christmas flex items-center gap-2 text-lg font-black tracking-wide text-[#fde68a]">
                <TreePine className="h-5 w-5 text-emerald-300" />
                Select Mission Mode
              </h2>
              <span className="text-[11px] font-bold uppercase tracking-widest text-sky-200/80">
                3D WebGL Ready
              </span>
            </div>

            {/* Continue Saved Checkpoint */}
            <button
              disabled={!savedRun}
              onClick={() => {
                onUiSound("start");
                onLaunch(game, "continue");
              }}
              className="group flex items-center justify-between gap-4 rounded-2xl border border-sky-200/25 bg-[#051430]/85 p-4 text-left transition hover:border-sky-300/65 disabled:cursor-not-allowed disabled:opacity-55"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-300/40 bg-sky-500/15 text-sky-300">
                  <RotateCcw className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-christmas text-base font-bold text-[#fff9eb]">
                    Continue Shift
                  </p>
                  <p className="text-xs font-medium text-sky-200/80">
                    {savedRun
                      ? `Resume Wave ${savedRun.level} • ${savedRun.score.toLocaleString()} PTS (${savedRun.mode})`
                      : "No saved checkpoint yet"}
                  </p>
                </div>
              </div>
              {savedRun && (
                <span className="rounded-full border border-sky-300/60 bg-sky-400/20 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-sky-100">
                  Resume
                </span>
              )}
            </button>

            {/* Story Mode */}
            <button
              disabled={storyLocked}
              onClick={() => {
                onUiSound("start");
                onLaunch(game, "story");
              }}
              className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl border-2 border-[#f4c66a]/90 bg-gradient-to-r from-[#2c2519]/90 via-[#1b294b]/90 to-[#0e234a]/90 p-4 text-left shadow-[0_12px_30px_rgba(2,10,28,0.65)] transition hover:scale-[1.01] hover:border-[#fff3d1] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#fde68a]/80 bg-[#f4c66a]/20 text-[#fde68a]">
                  {storyLocked ? (
                    <Lock className="h-5 w-5" />
                  ) : (
                    <BookOpen className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <p className="font-christmas text-lg font-black text-[#fff9eb]">
                    Story Mode
                  </p>
                  <p className="text-xs font-medium text-sky-100/90">
                    {storyLocked
                      ? `Complete Stage 0${game.stage - 1} in Story Mode to unlock`
                      : "Play this chapter of Santa's Christmas Eve Shift"}
                  </p>
                </div>
              </div>
              {!storyLocked && (
                <span className="rounded-full bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-5 py-2 text-xs font-black uppercase tracking-[0.16em] text-[#061634] shadow-lg">
                  Play
                </span>
              )}
            </button>

            {/* Arcade Mode */}
            <button
              onClick={() => {
                onUiSound("start");
                onLaunch(game, "new");
              }}
              className="group flex items-center justify-between gap-4 rounded-2xl border border-sky-200/45 bg-gradient-to-r from-[#0a234f]/90 to-[#061736]/90 p-4 text-left transition hover:scale-[1.01] hover:border-[#f4c66a]"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-300/60 bg-cyan-400/15 text-cyan-200">
                  <Play className="h-5 w-5 fill-cyan-200" />
                </div>
                <div>
                  <p className="font-christmas text-lg font-black text-[#fff9eb]">
                    New Game (Arcade)
                  </p>
                  <p className="text-xs font-medium text-sky-100/85">
                    Endless 3D rush built for massive combos &amp; leaderboard records
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-white/40 bg-white/15 px-5 py-2 text-xs font-black uppercase tracking-[0.16em] text-white backdrop-blur-sm transition group-hover:bg-[#f4c66a] group-hover:text-[#061634]">
                Start
              </span>
            </button>

            {/* Settings Row */}
            <button
              onClick={() => {
                onUiSound("click");
                onOpenSettings();
              }}
              className="mt-1 flex items-center justify-between rounded-2xl border border-white/20 bg-[#041026]/85 px-4 py-3.5 text-left transition hover:border-[#f4c66a]/70"
            >
              <span className="flex items-center gap-2.5 text-xs font-bold text-sky-100">
                <SlidersHorizontal className="h-4 w-4 text-[#f4c66a]" />
                Audio, Controls &amp; Difficulty Settings
              </span>
              <span className="font-retro rounded-full border border-[#f4c66a]/40 bg-[#091c3d] px-3 py-1 text-[11px] font-bold text-[#fde68a]">
                {appState.settings?.difficulty || "Normal"} • {volPercent}% Vol
              </span>
            </button>
          </div>

          {/* RIGHT: REDESIGNED SNOWY "HALL OF FROST" LEADERBOARD */}
          <div className="relative lg:col-span-5">
            {/* Fluffy Snow Cap Draped Over Top Edge of the Leaderboard */}
            <svg
              viewBox="0 0 400 28"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none relative z-20 -mb-3 h-6 w-full drop-shadow-[0_4px_6px_rgba(2,10,28,0.65)]"
            >
              <path
                d="M 16 14 Q 32 2, 62 11 Q 95 0, 134 10 Q 178 2, 212 12 Q 252 0, 294 11 Q 338 2, 376 12 Q 394 16, 392 24 Q 368 20, 344 26 Q 315 16, 282 24 Q 246 15, 208 25 Q 170 15, 130 25 Q 92 16, 56 24 Q 28 17, 10 24 Q 4 17, 16 14 Z"
                fill="#f0f9ff"
              />
            </svg>

            <div className="relative overflow-hidden rounded-[26px] border-2 border-[#bae6fd]/75 bg-gradient-to-b from-[#0b2554]/95 via-[#071a3d]/96 to-[#041026]/98 p-5 shadow-[0_22px_50px_rgba(2,10,28,0.85),inset_0_1px_22px_rgba(186,230,253,0.22)]">
              {/* Subtle frost crystal corner glow */}
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-sky-300/15 blur-2xl" />

              {/* Leaderboard Header with Snowman & Christmas Tree Icons (ZERO Gemini Stars!) */}
              <div className="mb-4 flex items-center justify-between border-b border-[#f4c66a]/30 pb-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-[#f4c66a]" />
                    <h2 className="font-christmas bg-gradient-to-r from-[#fff9eb] via-[#fde68a] to-[#f4c66a] bg-clip-text text-xl font-black tracking-wide text-transparent">
                      Hall of Frost
                    </h2>
                  </div>
                  <p className="font-poetic mt-0.5 text-sm italic text-sky-200/85">
                    North Pole Official High-Score Ledger
                  </p>
                </div>

                <div className="flex items-center gap-1.5 rounded-full border border-sky-200/35 bg-[#041026]/90 px-2.5 py-1.5">
                  <TreePine className="h-4 w-4 text-emerald-300" />
                  <SnowmanIcon className="h-4 w-4 text-sky-200" />
                </div>
              </div>

              {/* Ranked Score Entries */}
              <div className="space-y-2.5">
                {highScores.slice(0, 5).map((entry, idx) => {
                  const isFirst = idx === 0;
                  const isSecond = idx === 1;
                  const isThird = idx === 2;

                  const rowStyle = isFirst
                    ? "border-[#fde68a]/85 bg-gradient-to-r from-[#f4c66a]/22 via-[#122d5c]/90 to-[#091c3d]/95 shadow-[0_0_20px_rgba(244,198,106,0.2)]"
                    : isSecond
                    ? "border-sky-200/55 bg-gradient-to-r from-sky-300/15 via-[#0d244d]/90 to-[#081938]/95"
                    : isThird
                    ? "border-amber-400/45 bg-gradient-to-r from-amber-500/12 via-[#0c2046]/90 to-[#071633]/95"
                    : "border-white/15 bg-[#061634]/80";

                  const badgeStyle = isFirst
                    ? "bg-gradient-to-b from-[#fff3d1] to-[#f4c66a] text-[#061634] border-[#fff9eb]"
                    : isSecond
                    ? "bg-gradient-to-b from-[#f8fafc] to-[#93c5fd] text-[#061634] border-white"
                    : isThird
                    ? "bg-gradient-to-b from-[#fed7aa] to-[#d97706] text-[#061634] border-amber-200"
                    : "bg-[#0a1f45] text-sky-200 border-sky-300/30";

                  return (
                    <div
                      key={`${entry.name}-${entry.score}-${idx}`}
                      className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 transition ${rowStyle}`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-black shadow ${badgeStyle}`}
                        >
                          {isFirst ? (
                            <Crown className="h-4 w-4" />
                          ) : isSecond ? (
                            <SnowmanIcon className="h-4 w-4" />
                          ) : isThird ? (
                            <TreePine className="h-4 w-4" />
                          ) : (
                            `#${idx + 1}`
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-christmas text-sm font-black tracking-wide text-[#fff9eb]">
                              {entry.name}
                            </span>
                            {isFirst && (
                              <span className="rounded-full bg-[#f4c66a]/25 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#fde68a]">
                                Champion
                              </span>
                            )}
                          </div>
                          <span className="font-poetic text-xs font-semibold italic text-sky-200/80">
                            {entry.mode} Shift
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <p
                          className={`font-retro text-base font-extrabold tracking-tight ${
                            isFirst
                              ? "text-[#fde68a] drop-shadow-[0_0_8px_rgba(244,198,106,0.55)]"
                              : "text-[#fff9eb]"
                          }`}
                        >
                          {entry.score.toLocaleString()}
                        </p>
                        <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-sky-300/70">
                          PTS
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Decorative Snowman & Tree Footer Strip */}
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] font-semibold text-sky-200/80">
                <span className="flex items-center gap-1.5">
                  <SnowmanIcon className="h-4 w-4 text-sky-200" />
                  Beat #1 to claim the Frost Crown
                </span>
                <span className="flex items-center gap-1 text-emerald-300">
                  <TreePine className="h-4 w-4" /> Live Sync
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}