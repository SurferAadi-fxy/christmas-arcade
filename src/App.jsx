import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Star, Play, ChevronRight, Lock } from "lucide-react";
import { GAMES } from "./data/games";
import {
  loadAppState,
  saveAppState,
  resetAppState,
  playUiSound,
} from "./utils/storage";
import ChristmasWorldBg from "./components/ChristmasWorldBg";
import ChristmasIntro from "./components/ChristmasIntro";
import SantaHeroHeader from "./components/SantaHeroHeader";
import SnowmanNavMenu from "./components/SnowmanNavMenu";
import SantaTalesModal from "./components/SantaTalesModal";
import GameIntroCutscene from "./components/GameIntroCutscene";
import GameThumbnail from "./components/GameThumbnail";
import GameLobby from "./components/GameLobby";
import GameStagePlaceholder from "./components/GameStagePlaceholder";
import SettingsModal from "./components/SettingsModal";
import WorkshopRushGame from "./games/WorkshopRushGame";
import NorthPoleSiege3D from "./games/NorthPoleSiege3D";
import SleighDrift3D from "./games/SleighDrift3D";
import ChimneyDropGame from "./games/ChimneyDropGame";

const PLAYABLE_IDS = new Set([
  "workshop-rush",
  "north-pole-siege",
  "sleigh-drift",
  "chimney-drop",
]);

const FULL_3D_IDS = new Set(["north-pole-siege", "sleigh-drift"]);

function VerticalPosterCard({
  game,
  index,
  stars,
  isPlayable,
  is3D,
  storyLocked,
  onHover,
  onPlayNow,
  onOpenLobby,
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 11, ry: px * 11 });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.055 }}
      onMouseEnter={onHover}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: "transform 180ms ease-out",
      }}
      className="group relative aspect-[3/4] w-full overflow-hidden rounded-[26px] border border-white/30 bg-slate-950 shadow-[0_24px_55px_rgba(3,16,38,0.65)] hover:border-[#f4c66a] hover:shadow-[0_28px_65px_rgba(3,16,38,0.75),0_0_32px_rgba(244,198,106,0.35)]"
    >
      <div onClick={onOpenLobby} className="absolute inset-0 cursor-pointer">
        <GameThumbnail game={game} className="h-full w-full" />
      </div>

      <div className="pointer-events-none absolute left-3.5 right-3.5 top-3.5 z-20 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-white/30 bg-slate-950/65 px-2.5 py-1 text-[10px] font-bold tracking-wider text-sky-100 backdrop-blur-md">
            STAGE 0{game.stage}
          </span>
          {is3D ? (
            <span className="rounded-full bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-2.5 py-1 text-[10px] font-black text-[#061634] shadow">
              3D PLAYABLE
            </span>
          ) : isPlayable ? (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-[#071c3a] shadow">
              PLAYABLE NOW
            </span>
          ) : (
            <span className="rounded-full border border-white/25 bg-slate-950/60 px-2.5 py-1 text-[10px] font-semibold text-sky-100/90 backdrop-blur-md">
              3D COMING NEXT
            </span>
          )}
        </div>

        {storyLocked && (
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-sky-100 backdrop-blur-md">
            <Lock className="h-3.5 w-3.5" />
          </div>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-20 p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="rounded-md bg-slate-950/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-100 backdrop-blur-sm">
            {game.genre}
          </span>
          <div className="flex items-center gap-0.5">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`h-3.5 w-3.5 drop-shadow ${
                  n <= stars ? "fill-amber-300 text-amber-300" : "text-white/30"
                }`}
              />
            ))}
          </div>
        </div>

        <h3 className="text-xl font-extrabold leading-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          {game.shortTitle}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs font-medium text-sky-50/90 drop-shadow">
          {game.subtitle}
        </p>

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <button
            onClick={onPlayNow}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] py-2.5 text-xs font-extrabold text-[#0a1d3b] shadow-lg transition hover:brightness-105 active:scale-95"
          >
            <Play className="h-3.5 w-3.5 fill-[#0a1d3b]" /> Play Now
          </button>

          <button
            onClick={onOpenLobby}
            className="flex items-center justify-center gap-1 rounded-xl border border-white/35 bg-slate-950/55 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-95"
          >
            Lobby <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function App() {
  const [appState, setAppState] = useState(loadAppState);
  const [showIntro, setShowIntro] = useState(true);
  const [talesOpen, setTalesOpen] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState(null);
  const [activeSession, setActiveSession] = useState(null); // { game, mode, showBriefing }
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [giftNotice, setGiftNotice] = useState("");

  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  const selectedGame = GAMES.find((g) => g.id === selectedGameId) || null;
  const totalStars = Object.values(appState.starsByGame).reduce(
    (s, n) => s + n,
    0
  );
  const maxStars = GAMES.length * 3;
  const candyCanes = appState.candyCanes || 150;

  const triggerSound = (type) => playUiSound(type, appState.settings);

  const showToast = (msg) => {
    setGiftNotice(msg);
    setTimeout(() => setGiftNotice(""), 3000);
  };

  const handleLaunchGame = (game, mode) => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setSelectedGameId(game.id);
    setActiveSession({ game, mode, showBriefing: true });
  };

  const handleClaimMysteryGift = () => {
    triggerSound("start");
    setAppState((prev) => ({
      ...prev,
      candyCanes: (prev.candyCanes || 150) + 50,
    }));
    showToast("🎁 Santa added +50 Candy Canes to your vault!");
  };

  const handleSpendCandyCanes = (perk, cost) => {
    if (candyCanes < cost) return;
    triggerSound("start");

    if (perk === "unlock-chapter" && appState.storyUnlockedStage < 6) {
      const nextChapter = appState.storyUnlockedStage + 1;
      setAppState((prev) => ({
        ...prev,
        candyCanes: (prev.candyCanes || 150) - cost,
        storyUnlockedStage: nextChapter,
      }));
      showToast(`❄ Story Chapter ${nextChapter} is now unlocked!`);
    } else if (perk === "toggle-blizzard") {
      const nextSnow =
        appState.settings.snowIntensity === "Blizzard" ? "Gentle" : "Blizzard";
      setAppState((prev) => ({
        ...prev,
        candyCanes: (prev.candyCanes || 150) - cost,
        settings: { ...prev.settings, snowIntensity: nextSnow },
      }));
      showToast(`❄ Snowfall shifted to ${nextSnow} mode!`);
    }
  };

  const handleSaveCheckpoint = (gameId, checkpoint) => {
    triggerSound("click");
    setAppState((prev) => ({
      ...prev,
      savesByGame: { ...prev.savesByGame, [gameId]: checkpoint },
    }));
    setActiveSession(null);
  };

  const handleFinishRun = (game, result) => {
    triggerSound("start");
    setAppState((prev) => {
      const existingScores = prev.highScoresByGame[game.id] || [];
      const updatedScores = [
        ...existingScores,
        { name: "YOU", score: result.score, mode: result.mode },
      ]
        .sort((a, b) => b.score - a.score)
        .slice(0, 6);

      const updatedSaves = { ...prev.savesByGame };
      delete updatedSaves[game.id];

      const nextStage =
        result.mode === "Story" && game.category === "story"
          ? Math.max(prev.storyUnlockedStage, Math.min(6, game.stage + 1))
          : prev.storyUnlockedStage;

      return {
        ...prev,
        candyCanes: (prev.candyCanes || 150) + Math.round(result.score / 20),
        storyUnlockedStage: nextStage,
        starsByGame: {
          ...prev.starsByGame,
          [game.id]: Math.max(prev.starsByGame[game.id] || 0, result.stars),
        },
        savesByGame: updatedSaves,
        highScoresByGame: {
          ...prev.highScoresByGame,
          [game.id]: updatedScores,
        },
      };
    });
    setActiveSession(null);
  };

  const renderPlayableGame = () => {
    const commonProps = {
      game: activeSession.game,
      mode: activeSession.mode,
      savedRun: appState.savesByGame[activeSession.game.id],
      settings: appState.settings,
      onSaveCheckpoint: handleSaveCheckpoint,
      onFinishRun: handleFinishRun,
      onUiSound: triggerSound,
      onExit: () => {
        triggerSound("click");
        setActiveSession(null);
      },
    };

    if (activeSession.game.id === "workshop-rush") {
      return <WorkshopRushGame key="workshop-rush" {...commonProps} />;
    }
    if (activeSession.game.id === "north-pole-siege") {
      return <NorthPoleSiege3D key="north-pole-siege" {...commonProps} />;
    }
    if (activeSession.game.id === "sleigh-drift") {
      return <SleighDrift3D key="sleigh-drift" {...commonProps} />;
    }
    if (activeSession.game.id === "chimney-drop") {
      return <ChimneyDropGame key="chimney-drop" {...commonProps} />;
    }
    return <GameStagePlaceholder key="stage" {...commonProps} />;
  };

  return (
    <div className="relative min-h-screen text-slate-100">
      <ChristmasWorldBg intensity={appState.settings.snowIntensity} />

      {/* Opening Ice Curtain Intro */}
      {showIntro && (
        <ChristmasIntro
          settings={appState.settings}
          onComplete={() => setShowIntro(false)}
        />
      )}

      {/* Top-Right Snowman Menu (outside motion wrapper so it stays truly fixed) */}
      {!showIntro && !selectedGame && !activeSession && (
        <SnowmanNavMenu
          games={GAMES}
          appState={appState}
          totalStars={totalStars}
          maxStars={maxStars}
          candyCanes={candyCanes}
          onClaimGift={handleClaimMysteryGift}
          onReplayIntro={() => setShowIntro(true)}
          onSelectGame={(id) => {
            window.scrollTo({ top: 0, behavior: "instant" });
            setSelectedGameId(id);
          }}
          onLaunchStory={(game) => handleLaunchGame(game, "story")}
          onSpendCandyCanes={handleSpendCandyCanes}
          onUpdateSettings={(nextSettings) =>
            setAppState((prev) => ({ ...prev, settings: nextSettings }))
          }
          onResetProgress={() => {
            triggerSound("click");
            setAppState(resetAppState());
            setSelectedGameId(null);
            setActiveSession(null);
          }}
          onUiSound={triggerSound}
          giftNotice={giftNotice}
        />
      )}

      {/* Aditya's Full-Screen Game Briefing Cutscene (outside motion wrapper!) */}
      <AnimatePresence>
        {activeSession?.showBriefing && (
          <GameIntroCutscene
            key={`briefing-${activeSession.game.id}`}
            game={activeSession.game}
            mode={activeSession.mode}
            onStartGame={() => {
              window.scrollTo({ top: 0, behavior: "instant" });
              setActiveSession((prev) =>
                prev ? { ...prev, showBriefing: false } : null
              );
            }}
            onExit={() => {
              triggerSound("click");
              setActiveSession(null);
            }}
            onUiSound={triggerSound}
          />
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <motion.div
        animate={{
          scale: showIntro ? 0.95 : 1,
          filter: showIntro ? "blur(3px)" : "none",
        }}
        transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
        className="min-h-screen"
      >
        <AnimatePresence mode="wait">
          {activeSession && !activeSession.showBriefing ? (
            renderPlayableGame()
          ) : selectedGame ? (
            <GameLobby
              key={`lobby-${selectedGame.id}`}
              game={selectedGame}
              appState={appState}
              onBack={() => setSelectedGameId(null)}
              onLaunch={(game, mode) => handleLaunchGame(game, mode)}
              onOpenSettings={() => setSettingsOpen(true)}
              onUiSound={triggerSound}
            />
          ) : (
            <motion.main
              key="hub"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative z-10 mx-auto max-w-7xl px-4 pb-28 pt-4 sm:px-6 lg:px-8"
            >
              <SantaHeroHeader
                onOpenTales={() => {
                  triggerSound("start");
                  setTalesOpen(true);
                }}
              />

              <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {GAMES.map((game, index) => (
                  <VerticalPosterCard
                    key={game.id}
                    game={game}
                    index={index}
                    stars={appState.starsByGame[game.id] || 0}
                    isPlayable={PLAYABLE_IDS.has(game.id)}
                    is3D={FULL_3D_IDS.has(game.id)}
                    storyLocked={
                      game.category === "story" &&
                      game.stage > appState.storyUnlockedStage
                    }
                    onHover={() => triggerSound("hover")}
                    onPlayNow={() => {
                      triggerSound("start");
                      handleLaunchGame(game, "new");
                    }}
                    onOpenLobby={() => {
                      triggerSound("click");
                      window.scrollTo({ top: 0, behavior: "instant" });
                      setSelectedGameId(game.id);
                    }}
                  />
                ))}
              </div>
            </motion.main>
          )}
        </AnimatePresence>
      </motion.div>

      <SantaTalesModal
        isOpen={talesOpen}
        onClose={() => setTalesOpen(false)}
        onUiSound={triggerSound}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={appState.settings}
        onUpdateSettings={(nextSettings) =>
          setAppState((prev) => ({ ...prev, settings: nextSettings }))
        }
        onResetProgress={() => {
          triggerSound("click");
          setAppState(resetAppState());
          setSettingsOpen(false);
          setSelectedGameId(null);
          setActiveSession(null);
        }}
      />
    </div>
  );
}