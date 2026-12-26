import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, Play, FastForward, Gamepad2, TreePine } from "lucide-react";

const ADITYA_SCRIPTS = {
  "workshop-rush": {
    role: "Workshop Floor Lead",
    controls: [
      "← / A : Nice Sleigh",
      "→ / D : Naughty Coal",
      "SPACE / Click Box : Thaw Ice",
      "SHIFT : Frost 2x Slow-Mo",
    ],
    lines: [
      "Hey! I'm Aditya—welcome inside Santa's 3D Workshop! The conveyor belts are rolling at midnight speed and presents are pouring out of the toy tunnel.",
      "Read each kid's deed on the glowing overhead scanner and launch parcels into the green NICE Sleigh Chute or the crimson NAUGHTY Coal Furnace!",
      "Watch out for frozen crystal boxes—tap SPACE or click the 3D box directly to shatter the ice! Build streaks to unleash Snowman Frost Slow-Mo!",
    ],
  },
  "north-pole-siege": {
    role: "Fortress Defense Commander",
    controls: ["Mouse : Aim 3D Blaster", "Left Click : Rapid Fire", "Right Click / Space : Frost Grenade"],
    lines: [
      "Yo! Aditya here—we've got an emergency at the North Pole Fortress! Rogue snowmen, armored gingerbread golems, and frost bosses are marching on the gates!",
      "Grab Santa's 3D Candy-Cane Plasma Blaster! Aim with your mouse and hold Left-Click to shatter incoming waves before they breach the wall.",
      "When they swarm together, tap Spacebar or Right-Click to launch an Ornament Frost-Nova Grenade for a massive 3D shockwave. Lock and load!",
    ],
  },
  "shortest-route": {
    role: "Sleigh Flight Navigator",
    controls: ["Click Villages : Fly Arc", "Drag Sky : Orbit 3D Valley", "SPACE : Aurora Shield"],
    lines: [
      "Welcome to Flight Control—I'm Aditya! Blizzards are locking down airspace across the winter valley and Santa needs the sharpest pathfinder.",
      "Click glowing villages to fly Santa's 3D sleigh along golden stardust arcs and light up every rooftop before your fuel runs dry.",
      "Trigger your Aurora Shield to cut straight through spinning blizzard tornadoes at half the fuel cost!",
    ],
  },
  "sleigh-drift": {
    role: "Turbo Sleigh Crew Chief",
    controls: ["A / D or ← / → : Steer", "Hold SHIFT / SPACE : Power-Drift & Nitro", "Grab Gold Crates"],
    lines: [
      "What's up! I'm Aditya—strap into Santa's twin-turbo 3D sleigh! Black ice just froze the entire Alpine Expressway.",
      "Steer with A/D or Arrow keys to dodge jagged ice boulders and rogue snowmen while scooping up spinning Golden Gift Crates.",
      "Pro tip: Hold SPACE or SHIFT while turning to kick into a glowing ice Power-Drift! Release once your Nitro bar charges to ignite Hyper-Turbo!",
    ],
  },
  "chimney-drop": {
    role: "Aerial Drop Spotter",
    controls: ["Space / Click : Drop Present", "← / → : Adjust Sleigh", "Watch Wind Gauge"],
    lines: [
      "Hey! Aditya on comms—we're cruising low over the sleeping winter village and it's time for precision Chimney Drops!",
      "Check the live crosswind gauge before you release. Press Spacebar or click the sky to drop presents straight down the brick chimneys.",
      "Keep your eyes peeled for glowing Golden VIP Chimneys—they pay triple points and skyrocket your combo!",
    ],
  },
  "rooftop-grapple": {
    role: "Night Courier Tactician",
    controls: ["Click / Space : Grapple & Swing", "Wall-Jump Across Skylines"],
    lines: [
      "Aditya here—it's 5:40 AM, dawn is breaking, and the sleigh's magic just ran dry with one VIP present left!",
      "Time to go full parkour! Swing across the neon winter skyscrapers using your golden grapple cable and chain mid-air boosts.",
      "Don't look down, stick every rooftop landing, and deliver the final gift before sunrise!",
    ],
  },
  "retro-ascii": {
    role: "Secret Terminal Hacker",
    controls: ["← / → : Move Terminal Sleigh", "Catch Gifts • Dodge Icicles"],
    lines: [
      "Whoa—you found the secret cabinet! I'm Aditya, and this glowing phosphor terminal has been running in Santa's basement since 1989.",
      "Dive into pure retro arcade chaos: catch falling ASCII presents, dodge razor-sharp icicles, and survive the escalating glitch blizzard.",
      "Set a legend-tier high score on the mainframe—good luck!",
    ],
  },
};

function AdityaPortraitCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.src = "/images/aditya-guide.png";

    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);

      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;
      if (data[3] < 200) return;

      const sumCorner = data[0] + data[1] + data[2];
      const isWhiteBg = sumCorner > 710;
      const isDarkBg = sumCorner < 65;

      if (isWhiteBg || isDarkBg) {
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const matchesBg = (idx) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          if (isWhiteBg) {
            return Math.min(r, g, b) > 238 && Math.max(r, g, b) - Math.min(r, g, b) < 16;
          }
          return Math.max(r, g, b) < 28;
        };

        const enqueue = (x, y) => {
          const idx = y * w + x;
          if (visited[idx] || !matchesBg(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const x = idx % w;
          const y = (idx - x) / w;
          data[idx * 4 + 3] = 0;
          if (x > 0) enqueue(x - 1, y);
          if (x < w - 1) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y < h - 1) enqueue(x, y + 1);
        }

        ctx.putImageData(imgData, 0, 0);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Aditya, your North Pole game guide"
      className="h-full w-auto max-w-full object-contain drop-shadow-[0_18px_38px_rgba(2,10,28,0.88)]"
    />
  );
}

export default function GameIntroCutscene({
  game,
  mode,
  onStartGame,
  onExit,
  onUiSound,
}) {
  const script = ADITYA_SCRIPTS[game.id] || ADITYA_SCRIPTS["workshop-rush"];
  const [lineIdx, setLineIdx] = useState(0);
  const [typedChars, setTypedChars] = useState(0);

  const fullText = script.lines[lineIdx] || "";
  const isTyping = typedChars < fullText.length;
  const isLastLine = lineIdx === script.lines.length - 1;

  useEffect(() => {
    setTypedChars(0);
  }, [lineIdx, game.id]);

  useEffect(() => {
    if (!isTyping) return;
    const timer = setTimeout(() => {
      setTypedChars((c) => Math.min(fullText.length, c + 2));
    }, 18);
    return () => clearTimeout(timer);
  }, [typedChars, isTyping, fullText.length]);

  const handleAdvance = () => {
    if (isTyping) {
      setTypedChars(fullText.length);
      return;
    }
    if (!isLastLine) {
      onUiSound("click");
      setLineIdx((i) => i + 1);
    } else {
      onUiSound("start");
      onStartGame();
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Enter" || e.code === "Space") {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === "Escape") {
        onExit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-4 sm:p-8"
    >
      {/* Snowy North Pole Village Twilight Backdrop (No more pitch-black void!) */}
      <div
        className="absolute -inset-4 scale-105 bg-cover bg-center blur-[3px] brightness-[0.62]"
        style={{ backgroundImage: "url('/images/bg-christmas.png')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#030d21]/92 via-[#071c40]/62 to-[#041129]/78" />

      {/* Top-Right Controls */}
      <div className="fixed right-5 top-5 z-30 flex items-center gap-2.5">
        <button
          onClick={() => {
            onUiSound("click");
            onExit();
          }}
          className="ice-glass rounded-full px-4 py-2 text-xs font-bold text-[#fff9eb]"
        >
          Back
        </button>
        <button
          onClick={() => {
            onUiSound("start");
            onStartGame();
          }}
          className="ice-glass flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#fde68a]"
        >
          Skip Intro <FastForward className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Properly Centered Two-Column Cutscene Stage (Aditya Never Cropped!) */}
      <div className="relative z-20 mx-auto flex w-full max-w-5xl flex-col items-center justify-center gap-6 lg:flex-row lg:items-end">
        {/* LEFT: Full Visible 3D Aditya Character */}
        <motion.div
          initial={{ x: -50, opacity: 0, scale: 0.94 }}
          animate={{ x: 0, opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex shrink-0 justify-center lg:w-[340px]"
        >
          <div className="pointer-events-none absolute bottom-10 h-44 w-44 rounded-full bg-amber-300/30 blur-3xl" />
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ repeat: Infinity, duration: 3.4, ease: "easeInOut" }}
            className="relative h-60 sm:h-72 lg:h-[410px]"
          >
            <AdityaPortraitCanvas />
          </motion.div>
        </motion.div>

        {/* RIGHT: Royal Sapphire & Gold Briefing Card */}
        <motion.div
          initial={{ y: 36, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-2xl flex-1"
        >
          <div className="royal-panel relative overflow-hidden rounded-[30px] p-6 sm:p-8">
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#fff3d1]/90 to-transparent" />

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="rounded-full border border-[#f4c66a]/90 bg-[#f4c66a] px-3.5 py-1 text-xs font-black uppercase tracking-[0.18em] text-[#061634]">
                  Aditya
                </span>
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#fde68a]">
                  <TreePine className="h-3.5 w-3.5 text-emerald-300" />
                  {script.role}
                </span>
              </div>
              <span className="rounded-full border border-[#f4c66a]/50 bg-[#061634]/85 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-200">
                Stage 0{game.stage} • {mode.toUpperCase()}
              </span>
            </div>

            <h2 className="font-christmas bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-2xl font-black text-transparent sm:text-3xl">
              {game.title}
            </h2>

            <div
              onClick={handleAdvance}
              className="ice-glass mt-4 min-h-[122px] cursor-pointer rounded-2xl p-5"
            >
              <AnimatePresence mode="wait">
                <motion.p
                  key={lineIdx}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  className="text-base font-medium leading-relaxed text-[#fff9eb] sm:text-lg"
                >
                  &ldquo;{fullText.slice(0, typedChars)}
                  {isTyping && (
                    <span className="ml-0.5 inline-block h-5 w-1.5 animate-pulse bg-[#f4c66a] align-middle" />
                  )}
                  &rdquo;
                </motion.p>
              </AnimatePresence>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#f4c66a]">
                <Gamepad2 className="h-4 w-4" /> Controls:
              </span>
              {script.controls.map((ctrl) => (
                <span
                  key={ctrl}
                  className="rounded-lg border border-[#f4c66a]/40 bg-[#061634]/90 px-2.5 py-1 text-[11px] font-bold text-sky-100"
                >
                  {ctrl}
                </span>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {script.lines.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setLineIdx(i)}
                    aria-label={`Dialogue step ${i + 1}`}
                    className={`h-2.5 rounded-full transition-all ${
                      i === lineIdx
                        ? "w-8 bg-[#f4c66a]"
                        : "w-2.5 bg-white/25 hover:bg-white/45"
                    }`}
                  />
                ))}
              </div>

              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={handleAdvance}
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#fde68a] bg-gradient-to-r from-[#fff3d1] via-[#f4c66a] to-[#eab308] px-6 py-2.5 text-xs font-black uppercase tracking-[0.18em] text-[#061634] shadow-[0_0_26px_rgba(244,198,106,0.45)] sm:text-sm"
              >
                {isTyping ? (
                  <>Continue</>
                ) : !isLastLine ? (
                  <>
                    Next <ChevronRight className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-[#061634]" /> Launch 3D Mission
                  </>
                )}
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}