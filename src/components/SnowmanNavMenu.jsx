import { useEffect, useMemo, useState } from "react";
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
  ChevronLeft,
  Lock,
  Check,
  Volume2,
  VolumeX,
  Snowflake,
  Trash2,
  Sparkles,
  Trophy,
  Award,
  Play,
  Flame,
  Sliders,
} from "lucide-react";

const RANKS = [
  { name: "Workshop Rookie", minStars: 0, perk: "Fresh off the Polar Express" },
  { name: "Senior Elf", minStars: 3, perk: "Trusted Toy Assembly Specialist" },
  { name: "Sleigh Captain", minStars: 9, perk: "Midnight Rooftop Flight Clearance" },
  { name: "Master Santa", minStars: 15, perk: "Commander of the Aurora Fleet" },
  { name: "Legend of Christmas Eve", minStars: 21, perk: "All 21 Stars Illuminated" },
];

const VAULT_BOUTIQUE = [
  {
    id: "title-aurora-ace",
    type: "Title",
    title: "Aurora Ace",
    desc: "Equip as your custom display title in Snowman Hub.",
    cost: 250,
  },
  {
    id: "title-web-slinger",
    type: "Title",
    title: "Midtown Web-Slinger",
    desc: "Honors rooftop rescues across snowy Midtown.",
    cost: 450,
  },
  {
    id: "title-crt-legend",
    type: "Title",
    title: "1986 CRT Legend",
    desc: "For champions of the North Pole ASCII Cabinet.",
    cost: 650,
  },
  {
    id: "relic-golden-bell",
    type: "Keepsake",
    title: "Golden Sleigh Bell",
    desc: "A rare North Pole keepsake stored in your Vault.",
    cost: 800,
  },
  {
    id: "relic-vip-key",
    type: "Keepsake",
    title: "Workshop Master Key",
    desc: "Prestige collector emblem for high Candy Cane earners.",
    cost: 1500,
  },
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
      "Sweet rewards for the kindest hearts of the season—spend your North Pole Candy Canes to unlock chapters, summon blizzards, or claim rare titles.",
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
      "Six magical hours across Christmas Eve—plus the secret 1986 Attic Arcade finale. Jump straight into any unlocked chapter of Santa's shift.",
  },
  gift: {
    eyebrow: "A Surprise Wrapped in Frost",
    title: "Daily Christmas Gift",
    message:
      "The truest magic of Christmas lives in the wonder of unwrapping a present made just for you. Keep your holiday streak glowing!",
  },
  settings: {
    eyebrow: "North Pole Sanctuary",
    title: "Winter Settings",
    message:
      "Craft your perfect snowy night—tune the festive chimes, adjust challenge level, and summon gentle flakes or a swirling arctic blizzard.",
  },
};

const VAULT_STORAGE_KEY = "snowman_hub_vault_v1";
const STREAK_STORAGE_KEY = "snowman_hub_gift_streak_v1";

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function playIcePortalChime(settings, burst = false) {
  try {
    const vol = (settings?.masterVolume ?? 0.75) * (settings?.sfxVolume ?? 0.85);
    if (vol <= 0.01) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = burst
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [587.33, 739.99, 880, 1174.66];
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
  games = [],
  appState,
  totalStars = 0,
  maxStars = 21,
  candyCanes = 0,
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
  const [confirmReset, setConfirmReset] = useState(false);
  const [localNotice, setLocalNotice] = useState("");

  // Persistent Vault Cosmetics (owned IDs + equipped custom title)
  const [vaultState, setVaultState] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(VAULT_STORAGE_KEY) || "{}");
      return {
        owned: Array.isArray(parsed.owned) ? parsed.owned : [],
        equippedTitle: parsed.equippedTitle || "",
      };
    } catch {
      return { owned: [], equippedTitle: "" };
    }
  });

  // Persistent Daily Gift Streak tracker
  const [streakState, setStreakState] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STREAK_STORAGE_KEY) || "{}");
      return {
        lastClaimDate: parsed.lastClaimDate || "",
        streak: Number(parsed.streak || 0),
        totalClaims: Number(parsed.totalClaims || 0),
      };
    } catch {
      return { lastClaimDate: "", streak: 0, totalClaims: 0 };
    }
  });

  const safeSettings = {
    masterVolume: appState?.settings?.masterVolume ?? 0.75,
    musicVolume: appState?.settings?.musicVolume ?? 0.65,
    sfxVolume: appState?.settings?.sfxVolume ?? 0.85,
    difficulty: appState?.settings?.difficulty ?? "Cozy",
    snowIntensity: appState?.settings?.snowIntensity ?? "Gentle",
    screenShake: appState?.settings?.screenShake ?? true,
    graphicsQuality: appState?.settings?.graphicsQuality ?? "High",
  };

  const starsByGame = appState?.starsByGame || {};
  const highScores =
    appState?.highScores || appState?.bestScores || appState?.scoresByGame || {};
  const unlockedStage = appState?.storyUnlockedStage ?? 1;

  const currentRank =
    [...RANKS].reverse().find((r) => totalStars >= r.minStars) || RANKS[0];
  const nextRank = RANKS.find((r) => r.minStars > totalStars) || null;
  const displayRank = vaultState.equippedTitle || currentRank.name;

  const storyGames = useMemo(
    () => games.filter((g) => (g.stage ?? 0) >= 1 && (g.stage ?? 0) <= 6),
    [games]
  );
  const bonusGames = useMemo(
    () => games.filter((g) => (g.stage ?? 0) > 6 || !g.stage),
    [games]
  );

  const perfectedCount = useMemo(
    () => games.filter((g) => (starsByGame[g.id] || 0) >= 3).length,
    [games, starsByGame]
  );

  const combinedBestScore = useMemo(
    () =>
      games.reduce((sum, g) => sum + Number(highScores[g.id] || 0), 0),
    [games, highScores]
  );

  const badges = useMemo(
    () => [
      {
        id: "first-star",
        label: "First Starlight",
        hint: "Earn at least 1 star",
        earned: totalStars >= 1,
      },
      {
        id: "perfectionist",
        label: "3-Star Ace",
        hint: "Perfect any stage (3★)",
        earned: perfectedCount >= 1,
      },
      {
        id: "sleigh-vet",
        label: "Sleigh Veteran",
        hint: "Reach 9+ total stars",
        earned: totalStars >= 9,
      },
      {
        id: "cane-tycoon",
        label: "Candy Tycoon",
        hint: "Hold 500+ Candy Canes",
        earned: candyCanes >= 500,
      },
      {
        id: "arcade-clear",
        label: "CRT Challenger",
        hint: "Earn a star in Retro ASCII",
        earned: bonusGames.some((g) => (starsByGame[g.id] || 0) >= 1),
      },
      {
        id: "all-stars",
        label: "Holiday Miracle",
        hint: `Collect all ${maxStars} stars`,
        earned: totalStars >= maxStars,
      },
    ],
    [totalStars, perfectedCount, candyCanes, bonusGames, starsByGame, maxStars]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (activePortal) {
          setActivePortal(null);
          setConfirmReset(false);
        } else {
          setDrawerOpen(false);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePortal]);

  const showTempNotice = (msg) => {
    setLocalNotice(msg);
    setTimeout(() => {
      setLocalNotice((prev) => (prev === msg ? "" : prev));
    }, 3200);
  };

  const openPortal = (id) => {
    playIcePortalChime(safeSettings);
    setGiftClaimedNow(false);
    setConfirmReset(false);
    setLocalNotice("");
    setDrawerOpen(false);
    setActivePortal(id);
  };

  const returnToHub = () => {
    onUiSound?.("click");
    setActivePortal(null);
    setConfirmReset(false);
    setDrawerOpen(true);
  };

  const updateSetting = (key, val) => {
    onUpdateSettings?.({ ...safeSettings, [key]: val });
  };

  const saveVault = (next) => {
    setVaultState(next);
    try {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleBoutiqueAction = (item) => {
    const owned = vaultState.owned.includes(item.id);
    if (owned) {
      if (item.type === "Title") {
        const nextTitle =
          vaultState.equippedTitle === item.title ? "" : item.title;
        saveVault({ ...vaultState, equippedTitle: nextTitle });
        onUiSound?.("click");
        showTempNotice(
          nextTitle
            ? `Equipped title: ${nextTitle}`
            : `Restored rank title: ${currentRank.name}`
        );
      }
      return;
    }

    if (candyCanes < item.cost) {
      showTempNotice(`Need ${item.cost - candyCanes} more Candy Canes!`);
      return;
    }

    onSpendCandyCanes?.(`vault-${item.id}`, item.cost);
    playIcePortalChime(safeSettings, true);
    const nextOwned = [...vaultState.owned, item.id];
    const nextTitle =
      item.type === "Title" ? item.title : vaultState.equippedTitle;
    saveVault({ owned: nextOwned, equippedTitle: nextTitle });
    showTempNotice(`Unlocked ${item.title}!`);
  };

  const handleGiftClaim = () => {
    onClaimGift?.();
    playIcePortalChime(safeSettings, true);
    setGiftClaimedNow(true);

    const today = getTodayKey();
    const nextStreak =
      streakState.lastClaimDate === today
        ? Math.max(1, streakState.streak)
        : Math.min(7, streakState.streak + 1);
    const updated = {
      lastClaimDate: today,
      streak: nextStreak,
      totalClaims: streakState.totalClaims + 1,
    };
    setStreakState(updated);
    try {
      localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  };

  const claimedToday = streakState.lastClaimDate === getTodayKey();
  const isMuted = safeSettings.masterVolume <= 0.01;

  const menuItems = [
    {
      id: "rank",
      label: "Player Rank",
      value: displayRank,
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
      value: `Chapter ${Math.min(unlockedStage, storyGames.length || 6)} / ${
        storyGames.length || 6
      } • +Arcade Finale`,
      icon: BookOpen,
    },
    {
      id: "gift",
      label: "Daily Christmas Gift",
      value: claimedToday
        ? `Day ${Math.max(1, streakState.streak)} Streak Active`
        : "Unwrap +50 Candy Canes",
      icon: Gift,
    },
    {
      id: "settings",
      label: "Winter Settings",
      value: `${safeSettings.difficulty} • ${safeSettings.snowIntensity} Snow`,
      icon: Settings,
    },
  ];

  const portalInfo = activePortal ? OPTION_META[activePortal] : null;
  const activeNotice = localNotice || giftNotice;

  return (
    <>
      {/* Top-Right Royal Sapphire & Champagne Gold Snowman Menu Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          onUiSound?.("click");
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
                      onUiSound?.("click");
                      setDrawerOpen(false);
                    }}
                    className="ice-glass rounded-xl p-2 text-[#fde68a]"
                    aria-label="Close Snowman Hub"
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
                      onUiSound?.("click");
                      setDrawerOpen(false);
                      onReplayIntro?.();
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
              className="royal-panel relative z-30 max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-[32px]"
            >
              {/* Top Champagne-Gold Rim Sheen */}
              <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#fff3d1]/85 to-transparent" />

              <div className="relative z-10 max-h-[88vh] overflow-y-auto p-6 sm:p-8">
                {/* Back to Hub & Close Controls */}
                <button
                  onClick={returnToHub}
                  className="ice-glass absolute left-5 top-5 flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-extrabold text-[#fde68a]"
                >
                  <ChevronLeft className="h-4 w-4" /> Hub
                </button>

                <button
                  onClick={() => {
                    onUiSound?.("click");
                    setActivePortal(null);
                  }}
                  className="ice-glass absolute right-5 top-5 rounded-xl p-2 text-[#fde68a]"
                  aria-label="Close Portal"
                >
                  <X className="h-5 w-5" />
                </button>

                <div className="mb-6 mt-4 text-center sm:mt-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#f4c66a]">
                    {portalInfo.eyebrow}
                  </p>
                  <h2 className="font-christmas mt-2 bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-3xl font-black text-transparent drop-shadow sm:text-4xl">
                    {portalInfo.title}
                  </h2>
                  <p className="font-poetic mx-auto mt-2.5 max-w-md text-base italic leading-relaxed text-[#fff9eb]/90 sm:text-lg">
                    &ldquo;{portalInfo.message}&rdquo;
                  </p>
                  <div className="mx-auto mt-4 flex items-center justify-center gap-3">
                    <span className="h-[1px] w-16 bg-gradient-to-r from-transparent to-[#f4c66a]/85" />
                    <span className="h-1.5 w-1.5 rotate-45 bg-[#fde68a]" />
                    <span className="h-[1px] w-16 bg-gradient-to-l from-transparent to-[#f4c66a]/85" />
                  </div>
                </div>

                {activeNotice && (
                  <div className="ice-glass mb-4 rounded-2xl border border-[#fde68a]/60 px-4 py-2.5 text-center text-xs font-bold text-[#fde68a]">
                    {activeNotice}
                  </div>
                )}

                {/* ==================== 1. PLAYER RANK ==================== */}
                {activePortal === "rank" && (
                  <div className="space-y-4">
                    {/* Hero Rank Card */}
                    <div className="ice-glass rounded-2xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#f4c66a]/70 bg-[#061634]">
                            <Crown className="h-6 w-6 text-[#fde68a]" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-[#f4c66a]">
                              Active Standing
                            </p>
                            <p className="text-lg font-black text-[#fff9eb]">
                              {displayRank}
                            </p>
                            <p className="text-xs text-sky-200/85">
                              {currentRank.perk}
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <div className="rounded-xl bg-[#061634]/85 px-3 py-2 text-center">
                            <p className="text-[10px] font-bold uppercase text-sky-300">
                              Stars
                            </p>
                            <p className="text-sm font-black text-[#fde68a]">
                              {totalStars}/{maxStars}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#061634]/85 px-3 py-2 text-center">
                            <p className="text-[10px] font-bold uppercase text-sky-300">
                              3★ Stages
                            </p>
                            <p className="text-sm font-black text-emerald-300">
                              {perfectedCount}/{games.length || 7}
                            </p>
                          </div>
                          {combinedBestScore > 0 && (
                            <div className="rounded-xl bg-[#061634]/85 px-3 py-2 text-center">
                              <p className="text-[10px] font-bold uppercase text-sky-300">
                                Total Score
                              </p>
                              <p className="text-sm font-black text-cyan-200">
                                {combinedBestScore.toLocaleString()}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {nextRank ? (
                        <div className="mt-4">
                          <div className="mb-1 flex justify-between text-xs font-bold">
                            <span className="text-sky-100">
                              Progress to{" "}
                              <span className="text-[#fde68a]">
                                {nextRank.name}
                              </span>
                            </span>
                            <span className="text-[#fde68a]">
                              {totalStars} / {nextRank.minStars} ★
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-[#040d21]">
                            <div
                              className="h-full bg-gradient-to-r from-[#f4c66a] via-amber-300 to-emerald-400 transition-all"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.round(
                                    (totalStars / nextRank.minStars) * 100
                                  )
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="mt-3 rounded-xl bg-emerald-400/20 py-1.5 text-center text-xs font-extrabold text-emerald-200">
                          Maximum North Pole Rank Conquered!
                        </p>
                      )}
                    </div>

                    {/* 5-Tier Ladder */}
                    <div className="space-y-2">
                      {RANKS.map((r) => {
                        const unlocked = totalStars >= r.minStars;
                        const isCurrent = currentRank.name === r.name;
                        return (
                          <div
                            key={r.name}
                            className={`ice-glass flex items-center justify-between rounded-2xl px-4 py-3 ${
                              isCurrent
                                ? "border-[#fde68a] ring-1 ring-[#fde68a]/40"
                                : unlocked
                                ? "opacity-95"
                                : "opacity-55"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <Crown className="h-4 w-4 text-[#f4c66a]" />
                              <div>
                                <p className="text-sm font-bold text-[#fff9eb]">
                                  {r.name}
                                </p>
                                <p className="text-[11px] text-sky-200/80">
                                  {r.perk}
                                </p>
                              </div>
                            </div>
                            <span className="flex items-center gap-1.5 text-xs font-bold text-[#fde68a]">
                              {unlocked ? (
                                <>
                                  <Check className="h-4 w-4 text-emerald-300" />{" "}
                                  {isCurrent ? "Current" : "Unlocked"}
                                </>
                              ) : (
                                `${r.minStars} ★`
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    {/* Achievement Badges */}
                    <div>
                      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-[#f4c66a]">
                        <Award className="h-4 w-4" /> Holiday Badges (
                        {badges.filter((b) => b.earned).length}/{badges.length})
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {badges.map((b) => (
                          <div
                            key={b.id}
                            className={`rounded-2xl border px-3 py-2.5 text-left ${
                              b.earned
                                ? "border-[#f4c66a]/70 bg-[#0b2654]/90"
                                : "border-white/10 bg-[#040e24]/70 opacity-55"
                            }`}
                          >
                            <p className="flex items-center gap-1 text-xs font-extrabold text-[#fff9eb]">
                              {b.earned ? (
                                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#fde68a]" />
                              ) : (
                                <Lock className="h-3.5 w-3.5 shrink-0 text-sky-300/60" />
                              )}
                              <span className="truncate">{b.label}</span>
                            </p>
                            <p className="mt-0.5 text-[10px] text-sky-200/80">
                              {b.hint}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ==================== 2. CANDY CANE VAULT ==================== */}
                {activePortal === "canes" && (
                  <div className="space-y-3.5">
                    <div className="ice-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-[#f4c66a]">
                          Available Balance
                        </p>
                        <p className="mt-0.5 text-3xl font-extrabold text-[#fff9eb]">
                          {candyCanes.toLocaleString()} Candy Canes
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#f4c66a]/40 bg-[#061634]/85 px-3.5 py-2 text-right">
                        <p className="text-[10px] font-bold uppercase text-sky-300">
                          Boutique Owned
                        </p>
                        <p className="text-sm font-black text-[#fde68a]">
                          {vaultState.owned.length} / {VAULT_BOUTIQUE.length}
                        </p>
                      </div>
                    </div>

                    {/* Core World Powers (directly wired to App.jsx) */}
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#f4c66a]">
                      North Pole Powers
                    </p>
                    <div className="space-y-2.5">
                      <button
                        disabled={
                          candyCanes < 150 ||
                          unlockedStage >= (storyGames.length || 6)
                        }
                        onClick={() => onSpendCandyCanes?.("unlock-chapter", 150)}
                        className="ice-glass flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#fff9eb]">
                            {unlockedStage >= (storyGames.length || 6)
                              ? "All 6 Story Chapters Unlocked"
                              : `Unlock Story Chapter ${unlockedStage + 1}`}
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
                        onClick={() =>
                          onSpendCandyCanes?.("toggle-blizzard", 50)
                        }
                        className="ice-glass flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#fff9eb]">
                            {safeSettings.snowIntensity === "Blizzard"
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

                    {/* Custom Titles & Keepsakes Boutique */}
                    <p className="pt-1 text-[11px] font-extrabold uppercase tracking-widest text-[#f4c66a]">
                      Titles &amp; Keepsakes Boutique
                    </p>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {VAULT_BOUTIQUE.map((item) => {
                        const owned = vaultState.owned.includes(item.id);
                        const equipped =
                          item.type === "Title" &&
                          vaultState.equippedTitle === item.title;
                        const canAfford = candyCanes >= item.cost;

                        return (
                          <div
                            key={item.id}
                            className="ice-glass flex flex-col justify-between rounded-2xl p-3.5"
                          >
                            <div>
                              <span className="rounded-full bg-[#f4c66a]/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#fde68a]">
                                {item.type}
                              </span>
                              <p className="mt-1.5 text-sm font-black text-[#fff9eb]">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-sky-100/80">
                                {item.desc}
                              </p>
                            </div>
                            <button
                              disabled={!owned && !canAfford}
                              onClick={() => handleBoutiqueAction(item)}
                              className={`mt-3 w-full rounded-xl py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                                equipped
                                  ? "bg-emerald-400 text-[#061634]"
                                  : owned
                                  ? "border border-[#f4c66a]/70 bg-[#061634]/90 text-[#fde68a] hover:bg-[#0d2859]"
                                  : canAfford
                                  ? "bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] text-[#061634] hover:brightness-105"
                                  : "cursor-not-allowed bg-white/10 text-sky-200/45"
                              }`}
                            >
                              {equipped
                                ? "Equipped (Tap to Unequip)"
                                : owned
                                ? item.type === "Title"
                                  ? "Equip Title"
                                  : "Collected ✓"
                                : `Unlock • ${item.cost} 🍬`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ==================== 3. STAR COLLECTION ==================== */}
                {activePortal === "stars" && (
                  <div className="space-y-3">
                    <div className="ice-glass rounded-2xl p-4">
                      <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
                        <span className="flex items-center gap-1.5 text-[#fff9eb]">
                          <Trophy className="h-4 w-4 text-[#f4c66a]" />{" "}
                          Constellation Progress
                        </span>
                        <span className="text-[#fde68a]">
                          {totalStars} / {maxStars} ★ (
                          {Math.round((totalStars / Math.max(1, maxStars)) * 100)}
                          %)
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#040d21]">
                        <div
                          className="h-full bg-gradient-to-r from-[#f4c66a] via-amber-300 to-cyan-300 transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round((totalStars / Math.max(1, maxStars)) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      {games.map((g, idx) => {
                        const s = starsByGame[g.id] || 0;
                        const best = Number(highScores[g.id] || 0);
                        return (
                          <button
                            key={g.id}
                            onClick={() => {
                              onUiSound?.("click");
                              setActivePortal(null);
                              onSelectGame?.(g.id);
                            }}
                            className="ice-glass group flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition hover:border-[#fde68a]"
                          >
                            <div className="min-w-0 pr-3">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-bold text-[#f4c66a]">
                                  0{g.stage || idx + 1}
                                </span>
                                <span className="truncate text-sm font-bold text-[#fff9eb]">
                                  {g.shortTitle || g.title}
                                </span>
                                {s >= 3 && (
                                  <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-200">
                                    Perfected
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-[11px] text-sky-200/80">
                                {best > 0
                                  ? `Best Score: ${best.toLocaleString()} PTS`
                                  : "Tap to jump straight to lobby"}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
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
                              <Play className="h-3.5 w-3.5 text-[#fde68a] opacity-70 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ==================== 4. STORY CHAPTERS ==================== */}
                {activePortal === "chapters" && (
                  <div className="space-y-3">
                    <div className="ice-glass rounded-2xl p-3.5">
                      <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
                        <span className="text-[#fff9eb]">
                          Main Christmas Eve Campaign
                        </span>
                        <span className="text-[#fde68a]">
                          {Math.min(unlockedStage, storyGames.length || 6)} /{" "}
                          {storyGames.length || 6} Unlocked
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#040d21]">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-400 to-[#f4c66a]"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (unlockedStage / Math.max(1, storyGames.length)) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      {storyGames.map((g) => {
                        const unlocked = g.stage <= unlockedStage;
                        const s = starsByGame[g.id] || 0;
                        return (
                          <button
                            key={g.id}
                            disabled={!unlocked}
                            onClick={() => {
                              onUiSound?.("start");
                              setActivePortal(null);
                              onLaunchStory?.(g);
                            }}
                            className="ice-glass flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <div className="min-w-0 pr-3">
                              <div className="flex items-center gap-2">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#f4c66a]">
                                  Chapter 0{g.stage}
                                </p>
                                {s > 0 && (
                                  <span className="text-[11px] font-bold text-[#fde68a]">
                                    {"★".repeat(s)}
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-sm font-bold text-[#fff9eb]">
                                {g.shortTitle || g.title}
                              </p>
                              {(g.subtitle || g.tagline) && (
                                <p className="truncate text-[11px] text-sky-200/80">
                                  {g.subtitle || g.tagline}
                                </p>
                              )}
                            </div>
                            {unlocked ? (
                              <span className="flex shrink-0 items-center gap-1 rounded-xl bg-[#f4c66a]/20 px-3 py-1.5 text-xs font-extrabold text-[#fde68a]">
                                {s > 0 ? "Replay" : "Enter"}{" "}
                                <ChevronRight className="h-3.5 w-3.5" />
                              </span>
                            ) : (
                              <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-[#f4c66a]/60">
                                <Lock className="h-3.5 w-3.5" /> Locked
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Stage 07 Bonus / Finale Chapter */}
                    {bonusGames.length > 0 && (
                      <div className="pt-1">
                        <p className="mb-2 text-[11px] font-extrabold uppercase tracking-widest text-emerald-300">
                          Bonus Arcade Finale
                        </p>
                        {bonusGames.map((g) => {
                          const s = starsByGame[g.id] || 0;
                          return (
                            <button
                              key={g.id}
                              onClick={() => {
                                onUiSound?.("start");
                                setActivePortal(null);
                                onLaunchStory?.(g);
                              }}
                              className="ice-glass flex w-full items-center justify-between rounded-2xl border-emerald-400/50 px-4 py-3 text-left transition hover:border-[#fde68a]"
                            >
                              <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                                  Stage 0{g.stage || 7} • Attic CRT Finale{" "}
                                  {s > 0 ? `• ${"★".repeat(s)}` : ""}
                                </p>
                                <p className="text-sm font-bold text-[#fff9eb]">
                                  {g.shortTitle || g.title}
                                </p>
                              </div>
                              <span className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-3 py-1.5 text-xs font-black text-[#061634]">
                                Play <ChevronRight className="h-3.5 w-3.5" />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Quick Unlock Next Chapter */}
                    {unlockedStage < (storyGames.length || 6) && (
                      <button
                        disabled={candyCanes < 150}
                        onClick={() => onSpendCandyCanes?.("unlock-chapter", 150)}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#f4c66a]/70 bg-[#061634]/85 py-3 text-xs font-extrabold text-[#fde68a] transition hover:bg-[#0d2759] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                       <Sparkles className="h-4 w-4" />
                        Fast-Unlock Chapter {unlockedStage + 1} for 150 🍬
                      </button>
                    )}
                  </div>
                )}

                {/* ==================== 5. DAILY CHRISTMAS GIFT ==================== */}
                {activePortal === "gift" && (
                  <div className="flex flex-col items-center py-2 text-center">
                    <motion.div
                      animate={
                        giftClaimedNow
                          ? { scale: [1, 1.15, 1], rotate: [0, -6, 6, 0] }
                          : { y: [0, -8, 0] }
                      }
                      transition={
                        giftClaimedNow
                          ? { duration: 0.5 }
                          : { repeat: Infinity, duration: 2.6 }
                      }
                      className="ice-glass mb-4 flex h-24 w-24 items-center justify-center rounded-3xl border-2 border-[#f4c66a]/80"
                    >
                      {giftClaimedNow ? (
                        <Sparkles className="h-12 w-12 text-emerald-300" />
                      ) : (
                        <Gift className="h-12 w-12 text-[#f4c66a]" />
                      )}
                    </motion.div>

                    <div className="mb-4 flex items-center gap-2 rounded-full bg-[#061634]/85 px-4 py-1.5 text-xs font-extrabold text-[#fde68a]">
                      <Flame className="h-4 w-4 text-amber-400" />
                      Holiday Streak: Day {Math.max(1, streakState.streak)} / 7
                    </div>

                    {/* 7-Day Holiday Countdown Strip */}
                    <div className="mb-5 grid w-full max-w-md grid-cols-7 gap-1.5">
                      {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                        const done = day <= streakState.streak;
                        return (
                          <div
                            key={day}
                            className={`rounded-xl border py-2 text-center ${
                              done
                                ? "border-[#fde68a] bg-[#f4c66a]/25 text-[#fde68a]"
                                : "border-white/15 bg-[#040d21]/75 text-sky-200/55"
                            }`}
                          >
                            <p className="text-[10px] font-bold">D{day}</p>
                            <p className="mt-0.5 text-xs font-black">
                              {done ? "✓" : "+50"}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      onClick={handleGiftClaim}
                      className="rounded-full border-2 border-[#fde68a] bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-8 py-3.5 text-xs font-black uppercase tracking-[0.2em] text-[#061634] shadow-xl transition hover:scale-105 active:scale-95"
                    >
                      {giftClaimedNow
                        ? "Unwrapped! Tap to Check Again"
                        : "Unwrap +50 Candy Canes"}
                    </button>

                    <p className="mt-3 text-xs text-sky-200/80">
                      Current Vault Balance:{" "}
                      <span className="font-bold text-[#fde68a]">
                        {candyCanes.toLocaleString()} Candy Canes
                      </span>
                    </p>
                  </div>
                )}

                {/* ==================== 6. WINTER SETTINGS ==================== */}
                {activePortal === "settings" && (
                  <div className="space-y-4">
                    <div className="ice-glass space-y-3 rounded-2xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#f4c66a]">
                          {isMuted ? (
                            <VolumeX className="h-4 w-4 text-rose-300" />
                          ) : (
                            <Volume2 className="h-4 w-4" />
                          )}
                          Audio Levels
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => playIcePortalChime(safeSettings, true)}
                            className="rounded-lg border border-[#f4c66a]/60 bg-[#061634] px-2.5 py-1 text-[11px] font-bold text-[#fde68a] hover:bg-[#0f2e61]"
                          >
                            Test Chime
                          </button>
                          <button
                            onClick={() =>
                              updateSetting("masterVolume", isMuted ? 0.75 : 0)
                            }
                            className="rounded-lg border border-white/20 bg-[#061634] px-2.5 py-1 text-[11px] font-bold text-sky-100 hover:bg-[#0f2e61]"
                          >
                            {isMuted ? "Unmute" : "Mute All"}
                          </button>
                        </div>
                      </div>

                      {[
                        { label: "Master Volume", key: "masterVolume" },
                        { label: "Music Volume", key: "musicVolume" },
                        { label: "Sound Effects", key: "sfxVolume" },
                      ].map((item) => (
                        <div key={item.key}>
                          <div className="mb-1 flex justify-between text-xs font-semibold text-[#fff9eb]">
                            <span>{item.label}</span>
                            <span className="text-[#fde68a]">
                              {Math.round(safeSettings[item.key] * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={safeSettings[item.key]}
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
                        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#f4c66a]">
                          <Sliders className="h-3.5 w-3.5" /> Difficulty
                        </p>
                        <div className="flex gap-1.5">
                          {["Cozy", "Normal", "Hard"].map((lvl) => (
                            <button
                              key={lvl}
                              onClick={() => updateSetting("difficulty", lvl)}
                              className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                                safeSettings.difficulty === lvl
                                  ? "bg-[#f4c66a] text-[#061634]"
                                  : "bg-[#061634]/80 text-[#fff9eb] hover:bg-white/15"
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                        <p className="mt-2 text-[11px] text-sky-200/80">
                          {safeSettings.difficulty === "Cozy"
                            ? "Relaxed enemy speed & forgiving timers."
                            : safeSettings.difficulty === "Hard"
                            ? "Faster waves & sharper arcade challenge."
                            : "Balanced North Pole holiday pacing."}
                        </p>
                      </div>

                      <div className="ice-glass rounded-2xl p-3.5">
                        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#f4c66a]">
                          <Snowflake className="h-3.5 w-3.5" /> Snowfall
                        </p>
                        <div className="flex gap-1.5">
                          {["Off", "Gentle", "Blizzard"].map((mode) => (
                            <button
                              key={mode}
                              onClick={() => updateSetting("snowIntensity", mode)}
                              className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                                safeSettings.snowIntensity === mode
                                  ? "bg-[#f4c66a] text-[#061634]"
                                  : "bg-[#061634]/80 text-[#fff9eb] hover:bg-white/15"
                              }`}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>
                        <p className="mt-2 text-[11px] text-sky-200/80">
                          Controls live snowfall density across the hub.
                        </p>
                      </div>
                    </div>

                    {/* Visual & Performance Preferences */}
                    <div className="ice-glass grid grid-cols-1 gap-2 rounded-2xl p-3.5 sm:grid-cols-2">
                      <button
                        onClick={() =>
                          updateSetting("screenShake", !safeSettings.screenShake)
                        }
                        className="flex items-center justify-between rounded-xl bg-[#061634]/80 px-3 py-2 text-xs font-bold text-[#fff9eb]"
                      >
                        <span>Camera Shake</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                            safeSettings.screenShake
                              ? "bg-emerald-400 text-[#061634]"
                              : "bg-slate-700 text-slate-300"
                          }`}
                        >
                          {safeSettings.screenShake ? "ON" : "OFF"}
                        </span>
                      </button>

                      <button
                        onClick={() =>
                          updateSetting(
                            "graphicsQuality",
                            safeSettings.graphicsQuality === "High"
                              ? "Performance"
                              : "High"
                          )
                        }
                        className="flex items-center justify-between rounded-xl bg-[#061634]/80 px-3 py-2 text-xs font-bold text-[#fff9eb]"
                      >
                        <span>3D Quality</span>
                        <span className="rounded-full bg-[#f4c66a] px-2 py-0.5 text-[10px] font-black text-[#061634]">
                          {safeSettings.graphicsQuality}
                        </span>
                      </button>
                    </div>

                    {/* Safe 2-Step Reset + Done */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      {!confirmReset ? (
                        <button
                          onClick={() => setConfirmReset(true)}
                          className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-white/15 hover:text-[#fff9eb]"
                        >
                          <Trash2 className="h-4 w-4 text-[#f4c66a]" /> Reset All
                          Saves
                        </button>
                      ) : (
                        <div className="flex items-center gap-2 rounded-xl border border-rose-400/70 bg-rose-950/70 px-3 py-1.5">
                          <span className="text-xs font-bold text-rose-100">
                            Wipe all progress?
                          </span>
                          <button
                            onClick={() => setConfirmReset(false)}
                            className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => {
                              setConfirmReset(false);
                              setActivePortal(null);
                              onResetProgress?.();
                            }}
                            className="rounded-lg bg-rose-500 px-2.5 py-1 text-[11px] font-black text-white"
                          >
                            Confirm
                          </button>
                        </div>
                      )}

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