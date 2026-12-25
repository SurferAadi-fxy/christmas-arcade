import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Menu,
  X,
  Star,
  Settings,
  Gift,
  Crown,
  BookOpen,
  Gem,
  ChevronRight,
  Lock,
  Check,
  Volume2,
  Snowflake,
  Trash2,
} from "lucide-react";

const RANKS = [
  { name: "Workshop Rookie", minStars: 0 },
  { name: "Senior Elf", minStars: 3 },
  { name: "Sleigh Captain", minStars: 9 },
  { name: "Master Santa", minStars: 15 },
];

const OPTION_META = {
  rank: {
    eyebrow: "North Pole Honor Roll",
    title: "Player Rank",
    message:
      "Every legend of the North Pole begins with a single spark of holiday spirit. Rise through the ranks and let your starlight guide Santa's sleigh tonight.",
  },
  canes: {
    eyebrow: "Winter Wonderland Treasury",
    title: "Candy Cane Vault",
    message:
      "Sweet rewards for the kindest hearts of the season—spend your North Pole Candy Canes to summon winter blizzards or unlock the chapters ahead.",
  },
  stars: {
    eyebrow: "Constellation of Joy",
    title: "Star Collection",
    message:
      "Just like the brightest star atop the Christmas tree, every victory illuminates the winter sky. Gather all 21 stars to complete the holiday miracle.",
  },
  chapters: {
    eyebrow: "Christmas Eve Chronicle",
    title: "Story Chapters",
    message:
      "Six magical hours, one unforgettable winter night. Follow Santa's journey from the bustling midnight workshop to the final rooftop before sunrise.",
  },
  gift: {
    eyebrow: "A Surprise Wrapped in Frost",
    title: "Daily Christmas Gift",
    message:
      "The truest magic of Christmas lives in the wonder of unwrapping a present made just for you. May your stocking stay overflowing with warmth and joy!",
  },
  settings: {
    eyebrow: "North Pole Sanctuary",
    title: "Winter Settings",
    message:
      "Craft your perfect snowy night—tune the festive chimes, summon gentle flakes or a swirling blizzard, and make this holiday world truly yours.",
  },
};

function playIcePortalChime(settings) {
  try {
    const vol = (settings?.masterVolume ?? 0.75) * (settings?.sfxVolume ?? 0.85);
    if (vol <= 0.01) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 739.99, 880, 1174.66];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.0001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.06 * vol, now + i * 0.06 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.7);
    });
  } catch {
    // Ignore autoplay errors
  }
}

export default function SnowmanNavMenu({
  games,
  appState,
  totalStars,
  maxStars,
  candyCanes,
  onClaimGift,
  onReplayIntro,
  onSelectGame,
  onLaunchStory,
  onSpendCandyCanes,
  onUpdateSettings,
  onResetProgress,
  onUiSound,
  giftNotice,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activePortal, setActivePortal] = useState(null);
  const [giftClaimedNow, setGiftClaimedNow] = useState(false);

  const currentRank =
    [...RANKS].reverse().find((r) => totalStars >= r.minStars) || RANKS[0];
  const nextRank = RANKS.find((r) => r.minStars > totalStars) || null;
  const storyGames = games.filter((g) => g.stage <= 6);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (activePortal) setActivePortal(null);
        else setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePortal]);

  const openPortal = (id) => {
    playIcePortalChime(appState.settings);
    setGiftClaimedNow(false);
    setDrawerOpen(false);
    setActivePortal(id);
  };

  const updateSetting = (key, val) => {
    onUpdateSettings({ ...appState.settings, [key]: val });
  };

  const menuItems = [
    {
      id: "rank",
      label: "Player Rank",
      value: currentRank.name,
      icon: Crown,
    },
    {
      id: "canes",
      label: "Candy Cane Vault",
      value: `${candyCanes.toLocaleString()} Candy Canes`,
      icon: Gem,
    },
    {
      id: "stars",
      label: "Star Collection",
      value: `${totalStars} / ${maxStars} Stars Earned`,
      icon: Star,
    },
    {
      id: "chapters",
      label: "Story Progress",
      value: `Chapter ${appState.storyUnlockedStage} / 6 Unlocked`,
      icon: BookOpen,
    },
    {
      id: "gift",
      label: "Daily Christmas Gift",
      value: "Unwrap +50 Candy Canes",
      icon: Gift,
    },
    {
      id: "settings",
      label: "Winter Settings",
      value: `${appState.settings.difficulty} • ${appState.settings.snowIntensity} Snow`,
      icon: Settings,
    },
  ];

  const portalInfo = activePortal ? OPTION_META[activePortal] : null;

  return (
    <>
      {/* Top-Right Royal Sapphire & Champagne Gold Snowman Menu Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          onUiSound("click");
          setDrawerOpen((prev) => !prev);
        }}
        aria-label="Open Snowman Menu"
        className="fixed right-5 top-5 z-40 flex items-center gap-3 rounded-2xl border-2 border-[#f4c66a]/90 bg-gradient-to-b from-[#0f2e61]/95 to-[#061634]/95 px-4 py-2.5 text-white shadow-[0_12px_32px_rgba(2,12,32,0.85),0_0_24px_rgba(244,198,106,0.3),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition hover:border-[#fde68a] hover:shadow-[0_14px_36px_rgba(2,12,32,0.9),0_0_30px_rgba(244,198,106,0.52)]"
      >
        <span className="text-xl leading-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
          ☃️
        </span>
        <div className="h-5 w-px bg-[#f4c66a]/50" />
        {drawerOpen ? (
          <X className="h-5 w-5 text-[#fde68a]" />
        ) : (
          <Menu className="h-5 w-5 text-[#fff8e7]" />
        )}
      </motion.button>

      {/* ROYAL SAPPHIRE & CHAMPAGNE GOLD SNOWMAN DRAWER */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-[#030d21]/75 backdrop-blur-sm"
            />

            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="royal-panel fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-sm flex-col overflow-hidden rounded-none border-y-0 border-r-0 border-l-2 border-[#f4c66a]/85"
            >
              <div className="relative z-10 flex h-full flex-col overflow-y-auto p-6">
                {/* Header */}
                <div className="mb-6 flex items-center justify-between border-b border-[#f4c66a]/30 pb-5">
                  <div className="flex items-center gap-3.5">
                    <div className="ice-glass flex h-12 w-12 items-center justify-center rounded-2xl text-2xl">
                      ☃️
                    </div>
                    <div>
                      <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-xl font-black tracking-wide text-transparent">
                        Snowman Hub
                      </h2>
                      <p className="font-poetic mt-0.5 text-sm italic text-[#fde68a]/90">
                        Winter Wonderland Menu
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      onUiSound("click");
                      setDrawerOpen(false);
                    }}
                    className="ice-glass rounded-xl p-2 text-[#fde68a]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Unified Royal Sapphire & Gold Menu Items */}
                <div className="flex-1 space-y-3">
                  {menuItems.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <motion.button
                        key={item.id}
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.045 }}
                        whileHover={{ x: -3 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => openPortal(item.id)}
                        className="ice-glass group flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left transition"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#f4c66a]/55 bg-[#061634]/85 text-[#f4c66a] shadow-inner transition group-hover:border-[#fde68a] group-hover:text-[#fde68a]">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#f4c66a]">
                              {item.label}
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-[#fff9eb]">
                              {item.value}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#f4c66a] transition-transform group-hover:translate-x-1" />
                      </motion.button>
                    );
                  })}
                </div>

                {/* Bottom Replay Opening Button */}
                <div className="mt-5 border-t border-[#f4c66a]/30 pt-4">
                  <button
                    onClick={() => {
                      onUiSound("click");
                      setDrawerOpen(false);
                      onReplayIntro();
                    }}
                    className="ice-glass flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-extrabold uppercase tracking-[0.18em] text-[#fff9eb]"
                  >
                    <Snowflake className="h-4 w-4 text-[#f4c66a]" />
                    Replay Ice Curtain Opening
                  </button>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* CINEMATIC 3D ICE CURTAIN PORTAL (Royal Sapphire & Gold Design) */}
      <AnimatePresence>
        {activePortal && portalInfo && (
          <motion.div
            key={activePortal}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-4 sm:p-6"
            style={{ perspective: "1400px" }}
            onClick={() => setActivePortal(null)}
          >
            <div className="absolute inset-0 bg-[#030d21]/80 backdrop-blur-md" />

            <motion.div
              initial={{ x: "0%", rotateY: 0, opacity: 1 }}
              animate={{ x: "-104%", rotateY: 22, opacity: 0.92 }}
              exit={{ x: "0%", rotateY: 0, opacity: 1 }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "left center" }}
              className="pointer-events-none fixed inset-y-0 left-0 z-40 w-1/2 overflow-hidden shadow-[14px_0_40px_rgba(0,0,0,0.65)]"
            >
              <img
                src="/images/ice-curtain.png"
                alt=""
                className="absolute left-0 top-0 h-screen w-screen max-w-none object-cover object-center"
              />
              <div className="absolute inset-y-0 right-0 w-1.5 bg-gradient-to-b from-white via-cyan-200 to-white shadow-[0_0_24px_#bae6fd]" />
            </motion.div>

            <motion.div
              initial={{ x: "0%", rotateY: 0, opacity: 1 }}
              animate={{ x: "104%", rotateY: -22, opacity: 0.92 }}
              exit={{ x: "0%", rotateY: 0, opacity: 1 }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "right center" }}
              className="pointer-events-none fixed inset-y-0 right-0 z-40 w-1/2 overflow-hidden shadow-[-14px_0_40px_rgba(0,0,0,0.65)]"
            >
              <img
                src="/images/ice-curtain.png"
                alt=""
                className="absolute right-0 top-0 h-screen w-screen max-w-none object-cover object-center"
              />
              <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-white via-cyan-200 to-white shadow-[0_0_24px_#bae6fd]" />
            </motion.div>

            <motion.div
              initial={{ scale: 0.82, opacity: 0, rotateX: 16, y: 24 }}
              animate={{ scale: 1, opacity: 1, rotateX: 0, y: 0 }}
              exit={{ scale: 0.88, opacity: 0, y: 16 }}
              transition={{ duration: 0.6, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="royal-panel relative z-30 max-h-[88vh] w-full max-w-xl overflow-hidden rounded-[32px]"
            >
              {/* Top Champagne-Gold Rim Sheen */}
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#fff3d1]/85 to-transparent" />

              <div className="relative z-10 max-h-[88vh] overflow-y-auto p-6 sm:p-8">
                <button
                  onClick={() => {
                    onUiSound("click");
                    setActivePortal(null);
                  }}
                  className="ice-glass absolute right-5 top-5 rounded-xl p-2 text-[#fde68a]"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="mb-6 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#f4c66a]">
                    {portalInfo.eyebrow}
                  </p>
                  <h2 className="font-christmas mt-2 bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-3xl font-black text-transparent drop-shadow sm:text-4xl">
                    {portalInfo.title}
                  </h2>
                  <p className="font-poetic mx-auto mt-3 max-w-md text-lg italic leading-relaxed text-[#fff9eb]/90">
                    &ldquo;{portalInfo.message}&rdquo;
                  </p>
                  <div className="mx-auto mt-4 flex items-center justify-center gap-3">
                    <span className="h-[1px] w-16 bg-gradient-to-r from-transparent to-[#f4c66a]/85" />
                    <span className="h-1.5 w-1.5 rotate-45 bg-[#fde68a]" />
                    <span className="h-[1px] w-16 bg-gradient-to-l from-transparent to-[#f4c66a]/85" />
                  </div>
                </div>

                {giftNotice && (
                  <div className="ice-glass mb-4 rounded-2xl px-4 py-2.5 text-center text-xs font-bold text-[#fde68a]">
                    {giftNotice}
                  </div>
                )}

                {activePortal === "rank" && (
                  <div className="space-y-2.5">
                    {RANKS.map((r) => {
                      const unlocked = totalStars >= r.minStars;
                      return (
                        <div
                          key={r.name}
                          className={`ice-glass flex items-center justify-between rounded-2xl px-4 py-3.5 ${
                            unlocked ? "opacity-100" : "opacity-55"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Crown className="h-5 w-5 text-[#f4c66a]" />
                            <span className="text-sm font-bold text-[#fff9eb]">
                              {r.name}
                            </span>
                          </div>
                          <span className="flex items-center gap-1.5 text-xs font-bold text-[#fde68a]">
                            {unlocked ? (
                              <>
                                <Check className="h-4 w-4 text-[#fde68a]" /> Unlocked
                              </>
                            ) : (
                              `${r.minStars} ★ Required`
                            )}
                          </span>
                        </div>
                      );
                    })}
                    {nextRank && (
                      <p className="pt-2 text-center text-xs font-semibold text-sky-100/90">
                        Earn {nextRank.minStars - totalStars} more star(s) to
                        achieve{" "}
                        <span className="text-[#fde68a]">{nextRank.name}</span>.
                      </p>
                    )}
                  </div>
                )}

                {activePortal === "canes" && (
                  <div className="space-y-3">
                    <div className="ice-glass rounded-2xl p-4 text-center">
                      <p className="text-xs font-bold uppercase tracking-widest text-[#f4c66a]">
                        Available Balance
                      </p>
                      <p className="mt-1 text-3xl font-extrabold text-[#fff9eb]">
                        {candyCanes.toLocaleString()} Candy Canes
                      </p>
                    </div>

                    <button
                      disabled={
                        candyCanes < 150 || appState.storyUnlockedStage >= 6
                      }
                      onClick={() => onSpendCandyCanes("unlock-chapter", 150)}
                      className="ice-glass flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#fff9eb]">
                          {appState.storyUnlockedStage >= 6
                            ? "All 6 Story Chapters Unlocked"
                            : `Unlock Story Chapter ${
                                appState.storyUnlockedStage + 1
                              }`}
                        </p>
                        <p className="text-xs text-sky-100/80">
                          Instant North Pole sleigh clearance
                        </p>
                      </div>
                      <span className="rounded-xl border border-[#f4c66a]/70 bg-[#061634]/90 px-3 py-1 text-xs font-extrabold text-[#fde68a]">
                        150 🍬
                      </span>
                    </button>

                    <button
                      disabled={candyCanes < 50}
                      onClick={() => onSpendCandyCanes("toggle-blizzard", 50)}
                      className="ice-glass flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#fff9eb]">
                          {appState.settings.snowIntensity === "Blizzard"
                            ? "Switch to Gentle Snowfall"
                            : "Summon Arctic Blizzard"}
                        </p>
                        <p className="text-xs text-sky-100/80">
                          Transform the sky across the entire wonderland
                        </p>
                      </div>
                      <span className="rounded-xl border border-[#f4c66a]/70 bg-[#061634]/90 px-3 py-1 text-xs font-extrabold text-[#fde68a]">
                        50 🍬
                      </span>
                    </button>
                  </div>
                )}

                {activePortal === "stars" && (
                  <div className="space-y-2">
                    {games.map((g) => {
                      const s = appState.starsByGame[g.id] || 0;
                      return (
                        <button
                          key={g.id}
                          onClick={() => {
                            onUiSound("click");
                            setActivePortal(null);
                            onSelectGame(g.id);
                          }}
                          className="ice-glass flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition"
                        >
                          <span className="text-sm font-bold text-[#fff9eb]">
                            {g.shortTitle}
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3].map((n) => (
                              <Star
                                key={n}
                                className={`h-4 w-4 ${
                                  n <= s
                                    ? "fill-[#f4c66a] text-[#f4c66a]"
                                    : "text-white/25"
                                }`}
                              />
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activePortal === "chapters" && (
                  <div className="space-y-2.5">
                    {storyGames.map((g) => {
                      const unlocked = g.stage <= appState.storyUnlockedStage;
                      return (
                        <button
                          key={g.id}
                          disabled={!unlocked}
                          onClick={() => {
                            onUiSound("start");
                            setActivePortal(null);
                            onLaunchStory(g);
                          }}
                          className="ice-glass flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#f4c66a]">
                              Chapter 0{g.stage}
                            </p>
                            <p className="text-sm font-bold text-[#fff9eb]">
                              {g.shortTitle}
                            </p>
                          </div>
                          {unlocked ? (
                            <span className="flex items-center gap-1 text-xs font-bold text-[#fde68a]">
                              Enter <ChevronRight className="h-4 w-4" />
                            </span>
                          ) : (
                            <Lock className="h-4 w-4 text-[#f4c66a]/55" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {activePortal === "gift" && (
                  <div className="flex flex-col items-center py-3 text-center">
                    <motion.div
                      animate={{ y: [0, -8, 0] }}
                      transition={{ repeat: Infinity, duration: 2.6 }}
                      className="ice-glass mb-5 flex h-24 w-24 items-center justify-center rounded-3xl"
                    >
                      <Gift className="h-12 w-12 text-[#f4c66a]" />
                    </motion.div>

                    <button
                      onClick={() => {
                        onClaimGift();
                        setGiftClaimedNow(true);
                      }}
                      className="ice-glass rounded-full border-2 border-[#f4c66a]/90 px-8 py-3.5 text-xs font-extrabold uppercase tracking-[0.2em] text-[#fff9eb] transition hover:scale-105 active:scale-95"
                    >
                      {giftClaimedNow
                        ? "Claim Another +50 Candy Canes"
                        : "Unwrap +50 Candy Canes"}
                    </button>
                  </div>
                )}

                {activePortal === "settings" && (
                  <div className="space-y-4">
                    <div className="ice-glass space-y-3 rounded-2xl p-4">
                      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#f4c66a]">
                        <Volume2 className="h-4 w-4" /> Audio Levels
                      </p>
                      {[
                        { label: "Master Volume", key: "masterVolume" },
                        { label: "Music Volume", key: "musicVolume" },
                        { label: "Sound Effects", key: "sfxVolume" },
                      ].map((item) => (
                        <div key={item.key}>
                          <div className="mb-1 flex justify-between text-xs font-semibold text-[#fff9eb]">
                            <span>{item.label}</span>
                            <span className="text-[#fde68a]">
                              {Math.round(appState.settings[item.key] * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={appState.settings[item.key]}
                            onChange={(e) =>
                              updateSetting(item.key, parseFloat(e.target.value))
                            }
                            className="w-full accent-[#f4c66a]"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="ice-glass rounded-2xl p-3.5">
                        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#f4c66a]">
                          Difficulty
                        </p>
                        <div className="flex gap-1.5">
                          {["Cozy", "Normal", "Hard"].map((lvl) => (
                            <button
                              key={lvl}
                              onClick={() => updateSetting("difficulty", lvl)}
                              className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                                appState.settings.difficulty === lvl
                                  ? "bg-[#f4c66a] text-[#061634]"
                                  : "bg-[#061634]/80 text-[#fff9eb] hover:bg-white/15"
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="ice-glass rounded-2xl p-3.5">
                        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#f4c66a]">
                          Snowfall
                        </p>
                        <div className="flex gap-1.5">
                          {["Off", "Gentle", "Blizzard"].map((mode) => (
                            <button
                              key={mode}
                              onClick={() => updateSetting("snowIntensity", mode)}
                              className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                                appState.settings.snowIntensity === mode
                                  ? "bg-[#f4c66a] text-[#061634]"
                                  : "bg-[#061634]/80 text-[#fff9eb] hover:bg-white/15"
                              }`}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        onClick={() => {
                          setActivePortal(null);
                          onResetProgress();
                        }}
                        className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-white/15 hover:text-[#fff9eb]"
                      >
                        <Trash2 className="h-4 w-4 text-[#f4c66a]" /> Reset All Saves
                      </button>
                      <button
                        onClick={() => setActivePortal(null)}
                        className="rounded-xl bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#061634] transition hover:brightness-105"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}