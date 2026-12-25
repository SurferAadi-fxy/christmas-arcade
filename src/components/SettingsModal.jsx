import { motion, AnimatePresence } from "motion/react";
import { X, Volume2, Sliders, Trash2, Snowflake } from "lucide-react";

export default function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onResetProgress,
}) {
  const update = (key, value) => onUpdateSettings({ ...settings, [key]: value });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-white/15 bg-slate-900/95 p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                  <Sliders className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Game Settings</h2>
                  <p className="text-xs text-slate-400">
                    Applies across all 7 Christmas games
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="rounded-xl border border-white/10 p-2 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                  <Volume2 className="h-4 w-4" /> Audio Levels
                </div>
                {[
                  { label: "Master Volume", key: "masterVolume" },
                  { label: "Music Volume", key: "musicVolume" },
                  { label: "Sound Effects (SFX)", key: "sfxVolume" },
                ].map((item) => (
                  <div key={item.key}>
                    <div className="mb-1 flex justify-between text-xs text-slate-300">
                      <span>{item.label}</span>
                      <span>{Math.round(settings[item.key] * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={settings[item.key]}
                      onChange={(e) =>
                        update(item.key, parseFloat(e.target.value))
                      }
                      className="w-full accent-amber-400"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Difficulty
                  </p>
                  <div className="flex gap-1.5">
                    {["Cozy", "Normal", "Hard"].map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => update("difficulty", lvl)}
                        className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                          settings.difficulty === lvl
                            ? "bg-amber-400 text-slate-950"
                            : "bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <Snowflake className="h-3.5 w-3.5" /> Snowfall
                  </p>
                  <div className="flex gap-1.5">
                    {["Off", "Gentle", "Blizzard"].map((mode) => (
                      <button
                        key={mode}
                        onClick={() => update("snowIntensity", mode)}
                        className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                          settings.snowIntensity === mode
                            ? "bg-sky-400 text-slate-950"
                            : "bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-white">
                    Impact Screen Shake
                  </p>
                  <p className="text-xs text-slate-400">
                    Adds kinetic punch on combos and hits
                  </p>
                </div>
                <button
                  onClick={() => update("screenShake", !settings.screenShake)}
                  className={`h-7 w-12 rounded-full p-1 transition ${
                    settings.screenShake ? "bg-emerald-500" : "bg-slate-700"
                  }`}
                >
                  <div
                    className={`h-5 w-5 rounded-full bg-white transition-transform ${
                      settings.screenShake ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
              <button
                onClick={onResetProgress}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="h-4 w-4" /> Reset All Saves
              </button>
              <button
                onClick={onClose}
                className="rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
              >
                Save & Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}