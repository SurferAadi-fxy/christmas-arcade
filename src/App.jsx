import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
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
import SnowyJourneyMap from "./components/SnowyJourneyMap";
import GameLobby from "./components/GameLobby";
import GameStagePlaceholder from "./components/GameStagePlaceholder";
import SettingsModal from "./components/SettingsModal";
import WorkshopRush3D from "./games/WorkshopRush3D";
import NorthPoleSiege3D from "./games/NorthPoleSiege3D";
import ShortestRoute3D from "./games/ShortestRoute3D";
import SleighDrift3D from "./games/SleighDrift3D";
import ChimneyDrop3D from "./games/ChimneyDrop3D";
import RooftopGrapple3D from "./games/RooftopGrapple3D";
import RetroArcadeCabinet3D from "./games/RetroArcadeCabinet3D";
import MusicPlayer from "./MusicPlayer";

const PLAYABLE_IDS = new Set([
  "workshop-rush",
  "north-pole-siege",
  "shortest-route",
  "sleigh-drift",
  "chimney-drop",
  "rooftop-grapple",
  "retro-ascii",
]);

const FULL_3D_IDS = new Set([
  "workshop-rush",
  "north-pole-siege",
  "shortest-route",
  "sleigh-drift",
  "chimney-drop",
  "rooftop-grapple",
  "retro-ascii",
]);

export default function App() {
  const [appState, setAppState] = useState(loadAppState);
  const [showIntro, setShowIntro] = useState(true);
  const [talesOpen, setTalesOpen] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState(null);
  const [activeSession, setActiveSession] = useState(null);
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
  return <WorkshopRush3D key="workshop-rush" {...commonProps} />;
}
if (activeSession.game.id === "north-pole-siege") {
  return <NorthPoleSiege3D key="north-pole-siege" {...commonProps} />;
}
if (activeSession.game.id === "shortest-route") {
  return <ShortestRoute3D key="shortest-route" {...commonProps} />;
}
if (activeSession.game.id === "sleigh-drift") {
  return <SleighDrift3D key="sleigh-drift" {...commonProps} />;
}
if (activeSession.game.id === "chimney-drop") {
  return <ChimneyDrop3D key="chimney-drop" {...commonProps} />;
}
if (activeSession.game.id === "retro-ascii") {
  return <RetroArcadeCabinet3D key="retro-ascii" {...commonProps} />;
}
if (activeSession.game.id === "rooftop-grapple") {
  return <RooftopGrapple3D key="rooftop-grapple" {...commonProps} />;
}
return <GameStagePlaceholder key="stage" {...commonProps} />; 
  };

  return (
    <div className="relative min-h-screen text-slate-100">

      <ChristmasWorldBg intensity={appState.settings.snowIntensity} />
      <MusicPlayer/>
      {showIntro && (
        <ChristmasIntro
          settings={appState.settings}
          onComplete={() => setShowIntro(false)}
        />
      )}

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
              className="relative z-10 mx-auto max-w-7xl px-4 pb-24 pt-4 sm:px-6 lg:px-8"
            >
              <SantaHeroHeader
                onOpenTales={() => {
                  triggerSound("start");
                  setTalesOpen(true);
                }}
              />

              {/* Winding Snowy Journey Path connecting all 7 Games */}
              <SnowyJourneyMap
                games={GAMES}
                starsByGame={appState.starsByGame}
                storyUnlockedStage={appState.storyUnlockedStage}
                playableIds={PLAYABLE_IDS}
                full3DIds={FULL_3D_IDS}
                onHover={() => triggerSound("hover")}
                onPlayNow={(game) => {
                  triggerSound("start");
                  handleLaunchGame(game, "new");
                }}
                onOpenLobby={(game) => {
                  triggerSound("click");
                  window.scrollTo({ top: 0, behavior: "instant" });
                  setSelectedGameId(game.id);
                }}
              />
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