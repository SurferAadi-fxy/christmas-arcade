import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Heart, Flame, Save, Gift, Sparkles, Trophy } from "lucide-react";

const KID_CARDS = [
  { kid: "Aarav", deed: "Shared his last chocolate bar with his little sister", nice: true, icon: "🍫" },
  { kid: "Riya", deed: "Hid her brother's left shoes inside the freezer", nice: false, icon: "👟" },
  { kid: "Kabir", deed: "Built a cozy blanket fort for a stray puppy", nice: true, icon: "🐶" },
  { kid: "Max", deed: "Swapped the kitchen sugar jar with salt on Christmas Eve", nice: false, icon: "🧂" },
  { kid: "Niharika", deed: "Helped decorate the whole tree without breaking a single ornament", nice: true, icon: "🎄" },
  { kid: "Leo", deed: "Put plastic spiders inside Grandma's slippers", nice: false, icon: "🕷️" },
  { kid: "Maya", deed: "Left extra hot cocoa and cookies out for Santa & Rudolph", nice: true, icon: "🍪" },
  { kid: "Vikram", deed: "Shook every present under the tree to guess what's inside", nice: false, icon: "📦" },
  { kid: "Zoya", deed: "Donated her old winter jacket to someone who needed it", nice: true, icon: "🧥" },
  { kid: "Sam", deed: "Threw a mega snowball right at the neighbor's snowman", nice: false, icon: "⛄" },
  { kid: "Ananya", deed: "Finished all her homework early without being asked", nice: true, icon: "📚" },
  { kid: "Dev", deed: "Set 14 alarm clocks around the house for 3:00 AM", nice: false, icon: "⏰" },
  { kid: "Chloe", deed: "Fed the winter birds outside every single morning", nice: true, icon: "🐦" },
  { kid: "Rohan", deed: "Blamed the family cat for eating half the holiday cake", nice: false, icon: "🎂" },
];

export default function WorkshopRushGame({
  game,
  mode,
  savedRun,
  settings,
  onSaveCheckpoint,
  onFinishRun,
  onExit,
  onUiSound,
}) {
  const isStory = mode === "story";
  const targetCount = isStory ? 12 : 999;

  const [score, setScore] = useState(mode === "continue" && savedRun ? savedRun.score : 0);
  const [sorted, setSorted] = useState(mode === "continue" && savedRun ? (savedRun.level - 1) * 4 : 0);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const [cardIndex, setCardIndex] = useState(() => Math.floor(Math.random() * KID_CARDS.length));
  const [timeLeft, setTimeLeft] = useState(100);
  const [feedback, setFeedback] = useState(null);
  const [gameOver, setGameOver] = useState(false);

  const currentCard = KID_CARDS[cardIndex];
  const wave = Math.floor(sorted / 4) + 1;
  const speedBase = settings.difficulty === "Hard" ? 1.55 : settings.difficulty === "Cozy" ? 0.78 : 1.12;
  const drainPerTick = (speedBase + wave * 0.22) * 1.15;

  const pickNextCard = useCallback((prevIdx) => {
    let next = Math.floor(Math.random() * KID_CARDS.length);
    if (next === prevIdx) next = (next + 1) % KID_CARDS.length;
    setCardIndex(next);
    setTimeLeft(100);
  }, []);

  const handleDecision = useCallback(
    (choseNice) => {
      if (gameOver) return;
      const correct = choseNice === currentCard.nice;

      if (correct) {
        const nextCombo = combo + 1;
        const pts = 150 + nextCombo * 40 + Math.round(timeLeft * 1.5);
        setScore((s) => s + pts);
        setCombo(nextCombo);
        setSorted((n) => {
          const nextCount = n + 1;
          if (isStory && nextCount >= targetCount) setGameOver(true);
          return nextCount;
        });
        setFeedback({ ok: true, text: `+${pts} ${choseNice ? "NICE GIFT!" : "COAL SENT!"}` });
        onUiSound("start");
      } else {
        setCombo(0);
        setLives((l) => {
          const nextLives = l - 1;
          if (nextLives <= 0) setGameOver(true);
          return nextLives;
        });
        setFeedback({ ok: false, text: "WRONG BIN! -1 ❤️" });
        onUiSound("click");
      }

      pickNextCard(cardIndex);
    },
    [gameOver, currentCard.nice, combo, timeLeft, isStory, targetCount, onUiSound, pickNextCard, cardIndex]
  );

  // Conveyor timer
  useEffect(() => {
    if (gameOver) return;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev - drainPerTick <= 0) {
          setCombo(0);
          setLives((l) => {
            const nextL = l - 1;
            if (nextL <= 0) setGameOver(true);
            return nextL;
          });
          setFeedback({ ok: false, text: "CONVEYOR JAMMED! -1 ❤️" });
          pickNextCard(cardIndex);
          return 100;
        }
        return prev - drainPerTick;
      });
    }, 60);
    return () => clearInterval(id);
  }, [gameOver, drainPerTick, pickNextCard, cardIndex]);

  // Keyboard support (Left/A = NICE, Right/D = COAL)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") handleDecision(true);
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") handleDecision(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleDecision]);

  const earnedStars = score >= 3600 ? 3 : score >= 2000 ? 2 : score >= 800 ? 1 : 0;

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 py-6">
      {/* Top Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="flex items-center gap-2 rounded-2xl border border-white/20 bg-slate-950/75 px-4 py-2 text-sm font-bold text-slate-200 backdrop-blur-md hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" /> Lobby
        </button>

        <div className="flex items-center gap-3 rounded-2xl border border-sky-300/25 bg-slate-950/75 px-4 py-2 backdrop-blur-md">
          <div className="flex items-center gap-1">
            {[1, 2, 3].map((i) => (
              <Heart
                key={i}
                className={`h-5 w-5 ${i <= lives ? "fill-rose-500 text-rose-500" : "text-slate-700"}`}
              />
            ))}
          </div>
          <span className="text-sm font-bold text-amber-300">
            Score: {score.toLocaleString()}
          </span>
          {combo >= 2 && (
            <span className="flex items-center gap-1 rounded-full bg-orange-500/25 px-2.5 py-0.5 text-xs font-extrabold text-orange-300">
              <Flame className="h-3.5 w-3.5" /> {combo}x
            </span>
          )}
        </div>

        <button
          onClick={() =>
            onSaveCheckpoint(game.id, {
              mode: isStory ? "Story" : "Arcade",
              level: wave,
              score,
            })
          }
          className="flex items-center gap-1.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
        >
          <Save className="h-4 w-4" /> Save & Pause
        </button>
      </div>

      {/* Main Workshop Arena */}
      <div className="ice-card relative overflow-hidden rounded-3xl p-6 text-center sm:p-8">
        <div className="mb-4 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-sky-200">
          <span>Wave {wave} • {isStory ? `Sorted ${sorted}/${targetCount}` : `Sorted ${sorted}`}</span>
          <span>Controls: ← / A (Nice) • → / D (Coal)</span>
        </div>

        {/* Conveyor Speed Bar */}
        <div className="mb-6 h-3 w-full overflow-hidden rounded-full bg-slate-900/90">
          <div
            className={`h-full transition-all duration-75 ${
              timeLeft > 45 ? "bg-emerald-400" : timeLeft > 22 ? "bg-amber-400" : "bg-rose-500"
            }`}
            style={{ width: `${timeLeft}%` }}
          />
        </div>

        {gameOver ? (
          <div className="py-8">
            <Trophy className="mx-auto mb-3 h-14 w-14 text-amber-400" />
            <h2 className="font-christmas text-5xl font-bold text-amber-300">
              {lives > 0 ? "Shift Complete!" : "Conveyor Jammed!"}
            </h2>
            <p className="mt-2 text-base text-slate-200">
              Final Score:{" "}
              <span className="font-bold text-amber-300">{score.toLocaleString()}</span> •
              Sorted {sorted} packages
            </p>
            <button
              onClick={() =>
                onFinishRun(game, {
                  mode: isStory ? "Story" : "Arcade",
                  score,
                  stars: Math.max(1, earnedStars),
                })
              }
              className="mt-6 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-8 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl hover:scale-105"
            >
              Claim Score, Stars & Candy Canes!
            </button>
          </div>
        ) : (
          <>
            {/* Feedback Banner */}
            <div className="mb-4 h-7">
              {feedback && (
                <span
                  className={`inline-block rounded-full px-4 py-1 text-xs font-extrabold ${
                    feedback.ok
                      ? "bg-emerald-500/25 text-emerald-300"
                      : "bg-rose-500/25 text-rose-300"
                  }`}
                >
                  {feedback.text}
                </span>
              )}
            </div>

            {/* Active Kid Clue Card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${cardIndex}-${sorted}`}
                initial={{ x: -80, opacity: 0, rotate: -3 }}
                animate={{ x: 0, opacity: 1, rotate: 0 }}
                exit={{ x: 80, opacity: 0, rotate: 3 }}
                transition={{ duration: 0.16 }}
                className="mx-auto max-w-lg rounded-3xl border-2 border-amber-300/40 bg-gradient-to-b from-slate-900/95 to-slate-950 p-6 shadow-2xl"
              >
                <div className="mb-3 text-5xl">{currentCard.icon}</div>
                <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
                  North Pole File • {currentCard.kid}
                </p>
                <p className="mt-2 text-lg font-bold text-white sm:text-xl">
                  &ldquo;{currentCard.deed}&rdquo;
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Big Arcade Sort Buttons */}
            <div className="mt-8 grid grid-cols-2 gap-4">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => handleDecision(true)}
                className="flex flex-col items-center justify-center gap-1 rounded-3xl border-2 border-emerald-400/60 bg-gradient-to-b from-emerald-500/30 to-emerald-700/30 py-5 text-emerald-200 shadow-lg hover:from-emerald-500/45"
              >
                <Gift className="h-8 w-8 text-emerald-300" />
                <span className="text-lg font-extrabold text-white">NICE — SEND GIFT</span>
                <span className="text-xs text-emerald-200/80">Press ← or A</span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => handleDecision(false)}
                className="flex flex-col items-center justify-center gap-1 rounded-3xl border-2 border-rose-400/60 bg-gradient-to-b from-rose-500/30 to-rose-800/30 py-5 text-rose-200 shadow-lg hover:from-rose-500/45"
              >
                <Sparkles className="h-8 w-8 text-rose-300" />
                <span className="text-lg font-extrabold text-white">NAUGHTY — COAL!</span>
                <span className="text-xs text-rose-200/80">Press → or D</span>
              </motion.button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}