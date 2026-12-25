import { useEffect } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  BookOpen,
  Play,
  RotateCcw,
  Trophy,
  Settings,
  Star,
  Lock,
  Sparkles,
} from "lucide-react";
import GameThumbnail from "./GameThumbnail";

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
  const isStoryUnlocked =
    game.category === "bonus" || game.stage <= appState.storyUnlockedStage;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onBack]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6"
    >
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => {
            onUiSound("click");
            onBack();
          }}
          className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-900/75 px-4 py-2.5 text-sm font-semibold text-slate-200 backdrop-blur-md transition hover:border-amber-400/50 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Arcade Hub
        </button>

        <button
          onClick={() => {
            onUiSound("click");
            onOpenSettings();
          }}
          className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-900/75 px-4 py-2.5 text-sm font-semibold text-slate-200 backdrop-blur-md transition hover:border-amber-400/50 hover:text-white"
        >
          <Settings className="h-4 w-4" /> Settings
        </button>
      </div>

      <div className="overflow-hidden rounded-3xl border border-white/15 bg-slate-900/80 shadow-2xl backdrop-blur-xl">
        <div className="relative">
          <GameThumbnail game={game} className="h-56 sm:h-72" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/20 bg-slate-950/70 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300 backdrop-blur-md">
                {game.category === "bonus"
                  ? "Secret Mode"
                  : `Chapter ${game.stage} of 6`}
              </span>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur-md">
                {game.genre}
              </span>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur-md">
                Difficulty: {appState.settings.difficulty}
              </span>
            </div>

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {game.title}
                </h1>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-300 sm:text-base">
                  {game.storyBrief}
                </p>
              </div>

              <div className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/70 px-4 py-2.5 backdrop-blur-md">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-5 w-5 ${
                      n <= stars
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-600"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-3">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-400">
              Select Mode
            </h2>

            <button
              disabled={!savedRun}
              onMouseEnter={() => savedRun && onUiSound("hover")}
              onClick={() => {
                onUiSound("start");
                onLaunch(game, "continue");
              }}
              className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                savedRun
                  ? "border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25"
                  : "cursor-not-allowed border-white/5 bg-slate-950/40 opacity-50"
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                  <RotateCcw className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-base font-bold text-white">Continue</p>
                  <p className="text-xs text-slate-300">
                    {savedRun
                      ? `Resume ${savedRun.mode} • Wave ${savedRun.level} • Score ${savedRun.score.toLocaleString()}`
                      : "No saved checkpoint yet"}
                  </p>
                </div>
              </div>
              {savedRun && (
                <span className="rounded-lg bg-emerald-400 px-3 py-1 text-xs font-bold text-slate-950">
                  RESUME
                </span>
              )}
            </button>

            <button
              disabled={!isStoryUnlocked}
              onMouseEnter={() => isStoryUnlocked && onUiSound("hover")}
              onClick={() => {
                onUiSound("start");
                onLaunch(game, "story");
              }}
              className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                isStoryUnlocked
                  ? "border-amber-400/50 bg-gradient-to-r from-amber-500/20 to-rose-500/15 hover:from-amber-500/30 hover:to-rose-500/25"
                  : "cursor-not-allowed border-white/5 bg-slate-950/40 opacity-55"
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                  {isStoryUnlocked ? (
                    <BookOpen className="h-6 w-6" />
                  ) : (
                    <Lock className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <p className="text-base font-bold text-white">Story Mode</p>
                  <p className="text-xs text-slate-300">
                    {isStoryUnlocked
                      ? "Play this chapter of Santa's Christmas Eve Shift"
                      : `Complete Chapter ${game.stage - 1} in Story Mode to unlock`}
                  </p>
                </div>
              </div>
              {isStoryUnlocked && (
                <span className="rounded-lg bg-amber-400 px-3 py-1 text-xs font-bold text-slate-950">
                  PLAY
                </span>
              )}
            </button>

            <button
              onMouseEnter={() => onUiSound("hover")}
              onClick={() => {
                onUiSound("start");
                onLaunch(game, "new");
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-white/15 bg-white/5 p-4 text-left transition hover:border-sky-400/50 hover:bg-sky-500/15"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-400/20 text-sky-300">
                  <Play className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-base font-bold text-white">
                    New Game (Arcade)
                  </p>
                  <p className="text-xs text-slate-300">
                    Fresh run focused on combos & climbing the leaderboard
                  </p>
                </div>
              </div>
              <span className="rounded-lg border border-white/20 px-3 py-1 text-xs font-semibold text-white">
                START
              </span>
            </button>

            <button
              onMouseEnter={() => onUiSound("hover")}
              onClick={() => {
                onUiSound("click");
                onOpenSettings();
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-left text-sm text-slate-300 transition hover:border-white/25 hover:text-white"
            >
              <span className="flex items-center gap-2.5 font-medium">
                <Settings className="h-4 w-4 text-slate-400" />
                Audio, Controls & Difficulty Settings
              </span>
              <span className="text-xs text-slate-400">
                {appState.settings.difficulty} •{" "}
                {Math.round(appState.settings.masterVolume * 100)}% Vol
              </span>
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-amber-300">
                <Trophy className="h-4 w-4" /> High Scores
              </h2>
              <Sparkles className="h-4 w-4 text-slate-500" />
            </div>

            <div className="space-y-2.5">
              {highScores.slice(0, 5).map((entry, idx) => (
                <div
                  key={`${entry.name}-${entry.score}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-white/5 bg-white/5 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold ${
                        idx === 0
                          ? "bg-amber-400 text-slate-950"
                          : idx === 1
                          ? "bg-slate-300 text-slate-950"
                          : idx === 2
                          ? "bg-amber-700 text-white"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {entry.name}
                      </p>
                      <p className="text-[11px] text-slate-400">{entry.mode}</p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-amber-300">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}