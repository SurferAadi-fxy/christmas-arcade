import { GAMES } from "../data/games";

const STORAGE_KEY = "christmas_arcade_hub_v1";

export const DEFAULT_STATE = {
  giftOpened: false,
  settings: {
    masterVolume: 0.75,
    musicVolume: 0.55,
    sfxVolume: 0.85,
    difficulty: "Normal",
    snowIntensity: "Gentle",
    screenShake: true,
  },
  storyUnlockedStage: 1,
  starsByGame: {},
  savesByGame: {},
  highScoresByGame: Object.fromEntries(
    GAMES.map((g) => [g.id, g.defaultScores])
  ),
};

export function loadAppState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
      starsByGame: { ...(parsed.starsByGame || {}) },
      savesByGame: { ...(parsed.savesByGame || {}) },
      highScoresByGame: {
        ...DEFAULT_STATE.highScoresByGame,
        ...(parsed.highScoresByGame || {}),
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveAppState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore private-mode storage quota errors
  }
}

export function resetAppState() {
  localStorage.removeItem(STORAGE_KEY);
  return { ...DEFAULT_STATE, giftOpened: true };
}

let audioCtx = null;

export function playUiSound(type, settings) {
  try {
    const gainLevel =
      (settings?.masterVolume ?? 0.75) * (settings?.sfxVolume ?? 0.85);
    if (gainLevel <= 0.01) return;

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === "hover") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);
      gain.gain.setValueAtTime(0.04 * gainLevel, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === "start") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.07);
      osc.frequency.setValueAtTime(783.99, now + 0.14);
      gain.gain.setValueAtTime(0.12 * gainLevel, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.32);
    } else {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.07);
      gain.gain.setValueAtTime(0.08 * gainLevel, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  } catch {
    // Audio blocked before first user gesture
  }
}