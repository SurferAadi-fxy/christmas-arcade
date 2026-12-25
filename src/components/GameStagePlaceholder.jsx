import { motion } from "motion/react";
import { ArrowLeft, CheckCircle2, Save, Gamepad2 } from "lucide-react";

export default function GameStagePlaceholder({
  game,
  mode,
  savedRun,
  onSaveCheckpoint,
  onFinishRun,
  onExit,
}) {
  const startScore = mode === "continue" && savedRun ? savedRun.score : 0;
  const startLevel = mode === "continue" && savedRun ? savedRun.level : 1;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      className="relative z-10 mx-auto flex min-h-[82vh] max-w-5xl flex-col px-4 py-6"
    >
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={onExit}
          className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-900/80 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" /> Pause & Return to Lobby
        </button>
        <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
          {game.shortTitle} • {mode.toUpperCase()} MODE
        </span>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-white/15 bg-slate-900/85 p-8 text-center shadow-2xl backdrop-blur-xl">
        <div
          className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/20 bg-slate-950/80"
          style={{ boxShadow: `0 0 40px ${game.accent}44` }}
        >
          <Gamepad2 className="h-10 w-10" style={{ color: game.accent }} />
        </div>

        <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
          {game.title} — Ready for Step 2
        </h2>
        <p className="mt-2 max-w-md text-sm text-slate-300">
          Starting from Wave {startLevel} with score{" "}
          <span className="font-mono font-bold text-amber-300">
            {startScore.toLocaleString()}
          </span>
          . This viewport is where the playable HD game canvas will mount.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() =>
              onSaveCheckpoint(game.id, {
                mode: mode === "story" ? "Story" : "Arcade",
                level: startLevel + 1,
                score: startScore + 1250,
              })
            }
            className="flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 px-5 py-3 text-sm font-bold text-emerald-200 hover:bg-emerald-500/30"
          >
            <Save className="h-4 w-4" /> Test Save Checkpoint (Unlocks Continue)
          </button>

          <button
            onClick={() =>
              onFinishRun(game, {
                mode: mode === "story" ? "Story" : "Arcade",
                score: startScore + 5600,
                stars: 3,
              })
            }
            className="flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            <CheckCircle2 className="h-4 w-4" /> Test Victory (+High Score &
            Unlock Next Chapter)
          </button>
        </div>
      </div>
    </motion.div>
  );
}