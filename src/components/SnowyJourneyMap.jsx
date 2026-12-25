import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Star,
  Play,
  ChevronRight,
  Lock,
  Clock,
  Trophy,
  Compass,
  Snowflake,
} from "lucide-react";
import GameThumbnail from "./GameThumbnail";

const JOURNEY_STOPS = [
  {
    time: "11:00 PM",
    zone: "North Pole Workshop",
    note: "Sort the final holiday rush before the sleigh leaves the hangar.",
  },
  {
    time: "12:15 AM",
    zone: "Glacial Fortress Gates",
    note: "Hold the outer ice walls against marching snowmen and golems.",
  },
  {
    time: "01:40 AM",
    zone: "Arctic Sky Grid",
    note: "Chart the fastest stardust route through swirling winter storms.",
  },
  {
    time: "02:55 AM",
    zone: "Alpine Black Ice Highway",
    note: "Ignite twin boosters and power-drift down the frozen mountain pass.",
  },
  {
    time: "04:10 AM",
    zone: "Sleeping Valley Rooftops",
    note: "Read the midnight crosswinds and drop presents straight down the chimneys.",
  },
  {
    time: "05:35 AM",
    zone: "Dawn Neon Skyline",
    note: "Grapple across snowy skyscrapers to deliver the final VIP gift.",
  },
  {
    time: "BONUS STOP",
    zone: "Santa's Basement Terminal",
    note: "Step off the main trail into a hidden 1989 phosphor arcade cabinet.",
  },
];

// Cleanly renders road-snowman.png & road-tree.png (auto-removes white/black box if browser flattened transparency)
function RoadsideProp({ src, alt, className = "", flip = false }) {
  const canvasRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    const img = new Image();
    img.src = src;

    img.onerror = () => setFailed(true);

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

      // Already native transparent PNG — leave crisp snow completely untouched
      if (data[3] < 200) return;

      const cornerSum = data[0] + data[1] + data[2];
      const isWhiteBg = cornerSum > 715;
      const isDarkBg = cornerSum < 60;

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
            const minC = Math.min(r, g, b);
            const maxC = Math.max(r, g, b);
            return minC > 243 && maxC - minC < 12;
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
  }, [src]);

  if (failed) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-label={alt}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      className={className}
    />
  );
}

function JourneyPosterCard({
  game,
  index,
  stars,
  isPlayable,
  is3D,
  storyLocked,
  isCurrentFrontier,
  onHover,
  onPlayNow,
  onOpenLobby,
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 10, ry: px * 10 });
  };

  return (
    <div className="relative flex flex-col items-center">
      {/* Floating 3-Star Arch & Stage Medallion perched above card */}
      <div className="relative z-30 -mb-4 flex flex-col items-center">
        <div className="mb-1 flex items-end gap-1.5">
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              className={`drop-shadow-[0_2px_8px_rgba(2,10,28,0.95)] ${
                n === 2 ? "h-5 w-5 -translate-y-1" : "h-4 w-4"
              } ${
                n <= stars
                  ? "fill-[#fde68a] text-[#f4c66a]"
                  : "fill-[#061634]/90 text-[#f4c66a]/40"
              }`}
            />
          ))}
        </div>

        <div
          className={`flex items-center gap-2 rounded-full border-2 px-3.5 py-1 text-[11px] font-black tracking-[0.18em] shadow-[0_8px_24px_rgba(2,10,28,0.85)] ${
            isCurrentFrontier
              ? "border-[#fff3d1] bg-gradient-to-r from-[#fff3d1] via-[#f4c66a] to-[#eab308] text-[#061634] shadow-[0_0_24px_rgba(244,198,106,0.7)]"
              : storyLocked
              ? "border-sky-300/45 bg-[#061634]/95 text-sky-200/80"
              : "border-[#f4c66a]/90 bg-gradient-to-b from-[#0f2e61] to-[#061634] text-[#fde68a]"
          }`}
        >
          <span>{game.stage <= 6 ? `STAGE 0${game.stage}` : "BONUS 07"}</span>
          {isCurrentFrontier && (
            <span className="h-2 w-2 animate-ping rounded-full bg-[#061634]" />
          )}
        </div>
      </div>

      {/* 3D Tiltable Vertical Poster Card */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5, delay: Math.min(index * 0.04, 0.2) }}
        onMouseEnter={onHover}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        style={{
          transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: "transform 180ms ease-out",
        }}
        className={`group relative aspect-[3/4] w-[256px] overflow-hidden rounded-[26px] border-2 bg-slate-950 shadow-[0_24px_55px_rgba(2,12,32,0.82)] transition-shadow sm:w-[268px] ${
          isCurrentFrontier
            ? "border-[#fde68a] shadow-[0_24px_65px_rgba(2,12,32,0.88),0_0_38px_rgba(244,198,106,0.45)]"
            : "border-white/35 hover:border-[#f4c66a] hover:shadow-[0_28px_65px_rgba(2,12,32,0.88),0_0_32px_rgba(244,198,106,0.35)]"
        }`}
      >
        <div onClick={onOpenLobby} className="absolute inset-0 cursor-pointer">
          <GameThumbnail game={game} className="h-full w-full" />
        </div>

        {/* Top Badges */}
        <div className="pointer-events-none absolute left-3 right-3 top-5 z-20 flex items-center justify-between gap-2">
          {is3D ? (
            <span className="rounded-full bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-2.5 py-1 text-[10px] font-black text-[#061634] shadow">
              3D PLAYABLE
            </span>
          ) : isPlayable ? (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-[#071c3a] shadow">
              PLAYABLE NOW
            </span>
          ) : (
            <span className="rounded-full border border-white/25 bg-slate-950/70 px-2.5 py-1 text-[10px] font-semibold text-sky-100/90 backdrop-blur-md">
              3D COMING NEXT
            </span>
          )}

          {storyLocked && (
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-slate-950/75 text-sky-100 backdrop-blur-md">
              <Lock className="h-3.5 w-3.5" />
            </div>
          )}
        </div>

        {/* Bottom Poster Actions */}
        <div className="absolute inset-x-0 bottom-0 z-20 p-4">
          <span className="mb-1.5 inline-block rounded-md bg-slate-950/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-100 backdrop-blur-sm">
            {game.genre}
          </span>

          <h3 className="text-lg font-extrabold leading-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
            {game.shortTitle}
          </h3>
          <p className="mt-1 line-clamp-2 text-[11px] font-medium text-sky-50/90 drop-shadow">
            {game.subtitle}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              onClick={onPlayNow}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] py-2 text-xs font-extrabold text-[#0a1d3b] shadow-lg transition hover:brightness-105 active:scale-95"
            >
              <Play className="h-3.5 w-3.5 fill-[#0a1d3b]" /> Play Now
            </button>

            <button
              onClick={onOpenLobby}
              className="flex items-center justify-center gap-1 rounded-xl border border-white/35 bg-slate-950/60 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-95"
            >
              Lobby <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function SnowyJourneyMap({
  games,
  starsByGame,
  storyUnlockedStage,
  playableIds,
  full3DIds,
  onHover,
  onPlayNow,
  onOpenLobby,
}) {
  // Desktop serpentine coordinate layout (generous spacing for roadside trees & snowmen)
  const ROW_H = 385;
  const TOP_Y = 260;
  const LAST_Y = TOP_Y + (games.length - 1) * ROW_H;
  const FINISH_Y = LAST_Y + 265;
  const TOTAL_H = FINISH_Y + 100;

  const nodes = games.map((game, idx) => ({
    game,
    idx,
    x: idx % 2 === 0 ? 225 : 775,
    y: TOP_Y + idx * ROW_H,
    stop: JOURNEY_STOPS[idx] || JOURNEY_STOPS[0],
  }));

  // Build smooth C1-continuous cubic Bezier road segments
  const segments = [];
  if (nodes.length > 0) {
    segments.push({
      id: "seg-entry",
      d: `M 500 38 C 500 145, ${nodes[0].x} 118, ${nodes[0].x} ${nodes[0].y}`,
      unlocked: true,
    });

    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      segments.push({
        id: `seg-${i}`,
        d: `M ${a.x} ${a.y} C ${a.x} ${a.y + 215}, ${b.x} ${b.y - 215}, ${b.x} ${b.y}`,
        unlocked: b.game.category === "bonus" || b.game.stage <= storyUnlockedStage,
      });
    }

    const last = nodes[nodes.length - 1];
    segments.push({
      id: "seg-finish",
      d: `M ${last.x} ${last.y} C ${last.x} ${last.y + 165}, 500 ${FINISH_Y - 145}, 500 ${FINISH_Y}`,
      unlocked: storyUnlockedStage >= 6,
    });
  }

  const fullRoadD = segments
    .map((seg, i) => (i === 0 ? seg.d : seg.d.replace(/^M\s+[\d.]+\s+[\d.]+\s+/, "")))
    .join(" ");

  // Carefully placed roadside Snowmen & Christmas Trees along every snowy curve (zero overlap with cards or signposts)
  const roadsideScenery = [
    // Trailhead greeting near top start
    { id: "start-snowman", type: "snowman", x: 642, y: 108, h: 122, flip: true },
    { id: "start-tree", type: "tree", x: 778, y: 102, h: 142, flip: false },
  ];

  // Alternate Snowmen & Christmas Trees hugging the snowbanks between every stage curve
  for (let i = 0; i < nodes.length - 1; i++) {
    const midY = (nodes[i].y + nodes[i + 1].y) / 2;
    const even = i % 2 === 0;

    if (i % 2 === 0) {
      roadsideScenery.push(
        {
          id: `bend-a-${i}`,
          type: "tree",
          x: even ? 580 : 420,
          y: midY - 64,
          h: 138,
          flip: !even,
        },
        {
          id: `bend-b-${i}`,
          type: "snowman",
          x: even ? 426 : 574,
          y: midY + 56,
          h: 118,
          flip: !even,
        }
      );
    } else {
      roadsideScenery.push(
        {
          id: `bend-a-${i}`,
          type: "snowman",
          x: even ? 574 : 426,
          y: midY - 62,
          h: 118,
          flip: even,
        },
        {
          id: `bend-b-${i}`,
          type: "tree",
          x: even ? 420 : 580,
          y: midY + 58,
          h: 144,
          flip: even,
        }
      );
    }
  }

  // Festive trees & snowman flanking the North Pole Summit finish
  roadsideScenery.push(
    { id: "finish-tree-mid", type: "tree", x: 586, y: LAST_Y + 128, h: 132, flip: false },
    { id: "finish-snowman", type: "snowman", x: 280, y: FINISH_Y - 10, h: 124, flip: false },
    { id: "finish-tree-right", type: "tree", x: 735, y: FINISH_Y - 14, h: 150, flip: true }
  );

  // Fluffy snowdrift mounds nestled along the curves for extra snowy depth
  const snowDrifts = nodes.slice(0, -1).flatMap((n, i) => {
    const midY = (n.y + nodes[i + 1].y) / 2;
    return [
      { cx: 455, cy: midY - 22, rx: 46, ry: 18 },
      { cx: 545, cy: midY + 24, rx: 52, ry: 19 },
      { cx: i % 2 === 0 ? 335 : 665, cy: midY - 70, rx: 38, ry: 15 },
    ];
  });

  // Sparkling frost glints along the road curves
  const frostSparkles = nodes.slice(0, -1).flatMap((n, i) => {
    const midY = (n.y + nodes[i + 1].y) / 2;
    return [
      { x: 472, y: midY - 10, r: 2.6 },
      { x: 528, y: midY + 12, r: 2.2 },
      { x: 502, y: midY - 28, r: 1.9 },
      { x: 492, y: midY + 26, r: 2.4 },
    ];
  });

  const totalStars = Object.values(starsByGame).reduce((s, n) => s + n, 0);
  const maxStars = games.length * 3;

  return (
    <section aria-label="Christmas Eve Snowy Journey Path" className="relative w-full">
      {/* ==================== DESKTOP SERPENTINE SNOWY ROAD MAP ==================== */}
      <div
        className="relative mx-auto hidden w-full max-w-5xl md:block"
        style={{ height: `${TOTAL_H}px` }}
      >
        {/* Multi-Layered Freshly-Fallen Snowy Road SVG */}
        <svg
          viewBox={`0 0 1000 ${TOTAL_H}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
        >
          <defs>
            {/* Bright packed snow surface gradient */}
            <linearGradient id="packedSnowGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="28%" stopColor="#f0f9ff" />
              <stop offset="50%" stopColor="#e0f2fe" />
              <stop offset="72%" stopColor="#f0f9ff" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>

            {/* Fluffy snowdrift outer bank */}
            <linearGradient id="snowBankGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.96" />
            </linearGradient>

            {/* Organic puffy snow edge turbulence filter */}
            <filter id="fluffySnowEdge" x="-12%" y="-4%" width="124%" height="108%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.022 0.014"
                numOctaves="3"
                seed="7"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="18"
                xChannelSelector="R"
                yChannelSelector="G"
                result="puffy"
              />
              <feDropShadow
                dx="0"
                dy="14"
                stdDeviation="13"
                floodColor="#020a1c"
                floodOpacity="0.82"
              />
            </filter>

            <filter id="goldGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Soft snowdrift pillows hugging the bends underneath the road */}
          {snowDrifts.map((d, i) => (
            <ellipse
              key={`drift-${i}`}
              cx={d.cx}
              cy={d.cy}
              rx={d.rx}
              ry={d.ry}
              fill="#e0f2fe"
              opacity="0.55"
            />
          ))}

          {/* Layer 1: Organic Puffy Snowbanks on Both Sides of Road */}
          <path
            d={fullRoadD}
            fill="none"
            stroke="url(#snowBankGrad)"
            strokeWidth="92"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#fluffySnowEdge)"
          />

          {/* Layer 2: Soft Icy-Blue Snowbank Inner Shadow */}
          <path
            d={fullRoadD}
            fill="none"
            stroke="#7dd3fc"
            strokeWidth="66"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.55"
          />

          {/* Layer 3: Crisp Packed-Snow Roadway */}
          <path
            d={fullRoadD}
            fill="none"
            stroke="url(#packedSnowGrad)"
            strokeWidth="56"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Layer 4: Pure White Sunlit Snow Rim Highlights */}
          <path
            d={fullRoadD}
            fill="none"
            stroke="#ffffff"
            strokeWidth="44"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="2 14"
            opacity="0.7"
          />

          {/* Layer 5: Subtle Pressed Sleigh-Runner Grooves in the Snow */}
          <path
            d={fullRoadD}
            fill="none"
            stroke="#93c5fd"
            strokeWidth="22"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.34"
          />
          <path
            d={fullRoadD}
            fill="none"
            stroke="#f8fafc"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.92"
          />

          {/* Layer 6: Glowing Golden Sleigh Stardust Trail on Unlocked Segments */}
          {segments.map((seg) => (
            <g key={seg.id}>
              {seg.unlocked && (
                <path
                  d={seg.d}
                  fill="none"
                  stroke="#f4c66a"
                  strokeWidth="12"
                  strokeLinecap="round"
                  opacity="0.38"
                  filter="url(#goldGlow)"
                />
              )}
              <path
                d={seg.d}
                fill="none"
                stroke={seg.unlocked ? "#f59e0b" : "#38bdf8"}
                strokeWidth={seg.unlocked ? "5" : "4"}
                strokeLinecap="round"
                strokeDasharray="13 18"
                opacity={seg.unlocked ? "0.95" : "0.65"}
                className={seg.unlocked ? "animate-sleigh-trail" : ""}
              />
            </g>
          ))}

          {/* Frost Crystal Sparkles on the Snowy Surface */}
          {frostSparkles.map((s, idx) => (
            <circle
              key={`spark-${idx}`}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="#ffffff"
              opacity="0.9"
            />
          ))}

         {/* Mid-Curve Lantern Milestone Pins */}
          {nodes.slice(0, -1).map((n, i) => {
            const next = nodes[i + 1];
            const midY = (n.y + next.y) / 2;
            return (
              <g key={`lantern-${i}`} filter="url(#goldGlow)">
                <circle
                  cx="500"
                  cy={midY}
                  r="10"
                  fill="#061634"
                  stroke="#f4c66a"
                  strokeWidth="2.5"
                />
                <circle cx="500" cy={midY} r="4.2" fill="#fff3d1" />
              </g>
            );
          })}
        </svg>

        {/* ROADSIDE 3D SNOWMEN & CHRISTMAS TREES STANDING ALONG THE SNOWY PATH */}
        {roadsideScenery.map((prop, idx) => {
          const isSnowman = prop.type === "snowman";
          return (
            <motion.div
              key={prop.id}
              initial={{ opacity: 0, y: 18, scale: 0.9 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: (idx % 3) * 0.08 }}
              style={{
                left: `${(prop.x / 1000) * 100}%`,
                top: `${prop.y}px`,
                height: `${prop.h}px`,
              }}
              className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-end justify-center"
            >
              {/* Soft warm lantern/fairy-light ambient glow */}
              <div
                className={`absolute bottom-3 h-14 w-16 rounded-full blur-2xl ${
                  isSnowman ? "bg-amber-300/35" : "bg-amber-200/30"
                }`}
              />
              {/* Grounding snow shadow */}
              <div className="absolute bottom-1 h-4 w-20 rounded-full bg-[#020a1c]/55 blur-md" />

              <motion.div
                animate={
                  isSnowman
                    ? { y: [0, -3, 0], rotate: [-1.5, 1.5, -1.5] }
                    : { rotate: [-0.9, 0.9, -0.9] }
                }
                transition={{
                  repeat: Infinity,
                  duration: isSnowman ? 3.4 : 4.6,
                  delay: (idx % 4) * 0.4,
                  ease: "easeInOut",
                }}
                style={{ transformOrigin: "bottom center" }}
                className="relative h-full w-auto"
              >
                <RoadsideProp
                  src={isSnowman ? "/images/road-snowman.png" : "/images/road-tree.png"}
                  alt={isSnowman ? "Roadside lantern snowman" : "Roadside snowy Christmas tree"}
                  flip={prop.flip}
                  className="h-full w-auto object-contain drop-shadow-[0_12px_18px_rgba(2,10,28,0.75)]"
                />
              </motion.div>
            </motion.div>
          );
        })}

        {/* START SIGNPOST AT TOP OF SNOWY ROAD */}
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
          <div className="royal-panel flex items-center gap-2.5 rounded-full px-5 py-2 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#fde68a]">
            <Compass className="h-4 w-4 text-[#f4c66a]" />
            Christmas Eve Trail • Start Shift
          </div>
        </div>

        {/* STAGE NODES + OPPOSITE-SIDE NORTH POLE SIGNPOSTS */}
        {nodes.map(({ game, idx, x, y, stop }) => {
          const isLeft = idx % 2 === 0;
          const stars = starsByGame[game.id] || 0;
          const storyLocked =
            game.category === "story" && game.stage > storyUnlockedStage;
          const isCurrentFrontier =
            game.category === "story" && game.stage === storyUnlockedStage;

          return (
            <div key={game.id}>
              {/* Poster Card Anchored Right on the Road Bend */}
              <div
                style={{
                  left: `${(x / 1000) * 100}%`,
                  top: `${y}px`,
                }}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 hover:z-30"
              >
                <JourneyPosterCard
                  game={game}
                  index={idx}
                  stars={stars}
                  isPlayable={playableIds.has(game.id)}
                  is3D={full3DIds.has(game.id)}
                  storyLocked={storyLocked}
                  isCurrentFrontier={isCurrentFrontier}
                  onHover={onHover}
                  onPlayNow={() => onPlayNow(game)}
                  onOpenLobby={() => onOpenLobby(game)}
                />
              </div>

              {/* Opposite-Side Glowing Winter Signpost / Lore Plaque */}
              <motion.div
                initial={{ opacity: 0, x: isLeft ? 24 : -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.55 }}
                style={{
                  left: isLeft ? "75.5%" : "24.5%",
                  top: `${y}px`,
                }}
                className="pointer-events-none absolute z-20 w-[265px] -translate-x-1/2 -translate-y-1/2 lg:w-[295px]"
              >
                <div className="royal-panel relative overflow-hidden rounded-2xl p-4 text-left">
                  <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#fff3d1]/80 to-transparent" />
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.18em] text-[#f4c66a]">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" /> {stop.time}
                    </span>
                    <Snowflake className="h-3.5 w-3.5 text-sky-200/80" />
                  </div>
                  <p className="font-christmas text-base font-black text-[#fff9eb]">
                    {stop.zone}
                  </p>
                  <p className="font-poetic mt-1 text-base italic leading-snug text-sky-100/90">
                    &ldquo;{stop.note}&rdquo;
                  </p>
                </div>
              </motion.div>
            </div>
          );
        })}

        {/* FINISH MILESTONE AT BOTTOM OF THE SNOWY PATH */}
        <div
          style={{ top: `${FINISH_Y}px` }}
          className="absolute left-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
        >
          <div className="royal-panel flex items-center gap-3.5 rounded-full px-6 py-3 shadow-[0_14px_40px_rgba(2,10,28,0.85)]">
            <Trophy className="h-5 w-5 text-[#f4c66a]" />
            <div className="text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#f4c66a]">
                North Pole Summit
              </p>
              <p className="text-xs font-bold text-[#fff9eb]">
                {totalStars} / {maxStars} Holiday Stars Collected
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== MOBILE VERTICAL SNOWY ROAD MAP ==================== */}
      <div className="relative mx-auto flex max-w-sm flex-col items-center gap-10 py-4 md:hidden">
        {/* Fluffy Vertical Snowy Road Behind Cards */}
        <div className="pointer-events-none absolute bottom-10 top-6 left-1/2 z-0 w-12 -translate-x-1/2 rounded-full border-4 border-white bg-gradient-to-b from-white via-sky-100 to-white shadow-[0_0_28px_rgba(2,12,32,0.85)]">
          <div className="mx-auto h-full w-1 border-l-4 border-dashed border-[#f59e0b]" />
        </div>

        <div className="royal-panel relative z-10 flex items-center gap-2 rounded-full px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#fde68a]">
          <Compass className="h-3.5 w-3.5 text-[#f4c66a]" />
          Christmas Eve Trail
        </div>

        {nodes.map(({ game, idx, stop }) => {
          const stars = starsByGame[game.id] || 0;
          const storyLocked =
            game.category === "story" && game.stage > storyUnlockedStage;
          const isCurrentFrontier =
            game.category === "story" && game.stage === storyUnlockedStage;
          const isSnowmanNext = idx % 2 === 0;

          return (
            <div key={game.id} className="relative z-10 flex w-full flex-col items-center">
              <span className="mb-2 rounded-full border border-[#f4c66a]/70 bg-[#061634]/95 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#fde68a]">
                {stop.time} • {stop.zone}
              </span>
              <JourneyPosterCard
                game={game}
                index={idx}
                stars={stars}
                isPlayable={playableIds.has(game.id)}
                is3D={full3DIds.has(game.id)}
                storyLocked={storyLocked}
                isCurrentFrontier={isCurrentFrontier}
                onHover={onHover}
                onPlayNow={() => onPlayNow(game)}
                onOpenLobby={() => onOpenLobby(game)}
              />

              {/* Roadside Tree / Snowman standing between stops on Mobile */}
              {idx < nodes.length - 1 && (
                <div
                  className={`pointer-events-none mt-4 flex w-full items-center px-6 ${
                    isSnowmanNext ? "justify-end" : "justify-start"
                  }`}
                >
                  <RoadsideProp
                    src={isSnowmanNext ? "/images/road-snowman.png" : "/images/road-tree.png"}
                    alt={isSnowmanNext ? "Roadside snowman" : "Roadside Christmas tree"}
                    className="h-24 w-auto object-contain drop-shadow-[0_10px_14px_rgba(2,10,28,0.8)]"
                  />
                </div>
              )}
            </div>
          );
        })}

        <div className="royal-panel relative z-10 flex items-center gap-2.5 rounded-full px-5 py-2.5 text-xs font-bold text-[#fff9eb]">
          <Trophy className="h-4 w-4 text-[#f4c66a]" />
          {totalStars} / {maxStars} Stars Collected
        </div>
      </div>
    </section>
  );
}