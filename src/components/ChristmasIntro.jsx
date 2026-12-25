import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

function TransparentSantaRider() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.src = "/images/santa-reindeer-ride.png";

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
      const isDarkBg = sumCorner < 95;
      const isWhiteBg = sumCorner > 690;

      if (isDarkBg || isWhiteBg) {
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const matchesBg = (idx) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          if (isDarkBg) return Math.max(r, g, b) < 42;
          // Preserve warm golden stardust while catching pure/neutral white background
          const minC = Math.min(r, g, b);
          const sat = Math.max(r, g, b) - minC;
          return minC > 232 && sat < 24;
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

        // Clean inner cutouts & eliminate muddy brownish halo on stardust trail
        for (let i = 0; i < w * h; i++) {
          const p = i * 4;
          if (data[p + 3] === 0) continue;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];

          if (isDarkBg) {
            const maxC = Math.max(r, g, b);
            if (maxC < 26) {
              data[p + 3] = 0;
            } else if (maxC < 88) {
              // Un-premultiply dark edge pixels so golden glow stays pure gold instead of brown
              const alphaNorm = (maxC - 26) / 62;
              const boost = Math.min(2.2, 1 / Math.max(0.35, alphaNorm));
              data[p] = Math.min(255, Math.round(r * boost));
              data[p + 1] = Math.min(255, Math.round(g * boost));
              data[p + 2] = Math.min(255, Math.round(b * boost));
              data[p + 3] = Math.round(alphaNorm * 255);
            }
          } else if (isWhiteBg) {
            const minC = Math.min(r, g, b);
            const maxC = Math.max(r, g, b);
            const sat = maxC - minC;

            if (minC > 240 && sat < 18) {
              data[p + 3] = 0;
            } else if (minC > 205 && sat < 38) {
              // Smoothly feather bright edge & lift golden warmth
              const alphaNorm = Math.max(0, (240 - minC) / 35);
              data[p + 3] = Math.round(alphaNorm * 255);
            } else if (r > b + 16 && r > 150 && g > 115 && maxC < 225) {
              // Brighten shadowed stardust edges toward luminous champagne gold
              data[p] = Math.min(255, r + 26);
              data[p + 1] = Math.min(255, g + 22);
              data[p + 2] = Math.min(255, b + 10);
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Santa Claus riding flying Rudolph the reindeer"
      className="h-full w-full object-contain drop-shadow-[0_0_24px_rgba(253,224,71,0.45)]"
    />
  );
}

function CornerFrost({ className = "" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute h-11 w-11 text-cyan-100/60 ${className}`}
    >
      <path
        d="M3 45V13C3 7.5 7.5 3 13 3H45"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M9 33V14C9 11.2 11.2 9 14 9H33"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M15 15L21 21M15 21L21 15"
        stroke="currentColor"
        strokeOpacity="0.7"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <circle cx="18" cy="18" r="1.6" fill="currentColor" />
    </svg>
  );
}

function playCurtainMagicChime(settings) {
  try {
    const vol = (settings?.masterVolume ?? 0.75) * (settings?.sfxVolume ?? 0.85);
    if (vol <= 0.01) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    const now = ctx.currentTime;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.0001, now + i * 0.075);
      gain.gain.linearRampToValueAtTime(0.08 * vol, now + i * 0.075 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.075 + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.95);
    });
  } catch {
    // Ignore autoplay restrictions
  }
}

export default function ChristmasIntro({ settings, onComplete }) {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState("loading");
  const [tension, setTension] = useState(0);
  const fxCanvasRef = useRef(null);
  const burstRef = useRef([]);

  useEffect(() => {
    const duration = 3000;
    const start = performance.now();
    let rafId;

    const step = (now) => {
      const elapsed = now - start;
      const linear = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - linear, 2.2);
      setProgress(Math.round(eased * 100));

      if (linear < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setPhase((prev) => (prev === "loading" ? "ready" : prev));
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const canvas = fxCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let W = (canvas.width = window.innerWidth);
    let H = (canvas.height = window.innerHeight);
    let rafId;

    const flakes3D = Array.from({ length: 120 }, () => ({
      x: (Math.random() - 0.5) * W * 1.4,
      y: (Math.random() - 0.5) * H * 1.4,
      z: Math.random() * 900 + 80,
      gold: Math.random() < 0.22,
    }));

    const onResize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const render = () => {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2;
      const cy = H / 2;

      for (const f of flakes3D) {
        f.z -= phase === "opening" ? 18 : 5.2;
        if (f.z <= 20) {
          f.z = 950;
          f.x = (Math.random() - 0.5) * W * 1.4;
          f.y = (Math.random() - 0.5) * H * 1.4;
        }
        const scale = 320 / f.z;
        const sx = cx + f.x * scale;
        const sy = cy + f.y * scale;
        const r = Math.max(0.7, scale * 2.1);
        const alpha = Math.min(0.9, (1 - f.z / 980) * 1.1);

        ctx.save();
        if (f.gold) {
          ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
          ctx.shadowColor = "#fde047";
          ctx.shadowBlur = 10;
        } else {
          ctx.fillStyle = `rgba(224, 242, 254, ${alpha})`;
          ctx.shadowColor = "#7dd3fc";
          ctx.shadowBlur = 6;
        }
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const bursts = burstRef.current;
      for (let i = bursts.length - 1; i >= 0; i--) {
        const p = bursts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.life -= 0.018;
        if (p.life <= 0) {
          bursts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [phase]);

  const spawnIceBurst = (originX, originY) => {
    const colors = ["#ffffff", "#bae6fd", "#38bdf8", "#fde047", "#fbbf24"];
    for (let i = 0; i < 65; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.random() * 11 + 2.5;
      burstRef.current.push({
        x: originX,
        y: originY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: Math.random() * 5 + 2,
        life: 1,
        color: colors[i % colors.length],
      });
    }
  };

  // Interactive curtain tension when ready (#6)
  const handleMouseMove = (e) => {
    if (phase !== "ready") return;
    const distFromCenter = Math.abs(e.clientX / window.innerWidth - 0.5) * 2;
    const nextTension = Number((1 - distFromCenter * 0.65).toFixed(2));
    setTension(nextTension);
  };

  const handleMouseLeave = () => {
    if (phase === "ready") setTension(0);
  };

  const handleScreenClick = (e) => {
    if (phase === "opening") return;

    setProgress(100);
    setPhase("opening");
    playCurtainMagicChime(settings);
    spawnIceBurst(e.clientX, e.clientY);
    spawnIceBurst(window.innerWidth / 2, window.innerHeight / 2);

    setTimeout(() => {
      onComplete();
    }, 1350);
  };

  const statusText =
    progress < 30
      ? "Crystallizing the Ice Curtains..."
      : progress < 65
      ? "Saddling Rudolph & Gathering Stardust..."
      : progress < 99
      ? "Illuminating the North Pole..."
      : "The Ice Gates Are Ready!";

  const readyPull = 1.5 + tension * 2.2;
  const readyRotate = 1.5 + tension * 3.2;

  const leftCurtainAnim =
    phase === "opening"
      ? { x: "-106%", rotateY: 22, opacity: 0.9 }
      : phase === "ready"
      ? { x: `-${readyPull}%`, rotateY: readyRotate, opacity: 1 }
      : { x: "0%", rotateY: 0, opacity: 1 };

  const rightCurtainAnim =
    phase === "opening"
      ? { x: "106%", rotateY: -22, opacity: 0.9 }
      : phase === "ready"
      ? { x: `${readyPull}%`, rotateY: -readyRotate, opacity: 1 }
      : { x: "0%", rotateY: 0, opacity: 1 };

  const curtainTransition =
    phase === "opening"
      ? { duration: 1.25, ease: [0.22, 1, 0.36, 1] }
      : phase === "ready"
      ? { duration: 0.38, ease: "easeOut" }
      : { duration: 0.95, ease: [0.22, 1, 0.36, 1] };

  return (
    <div
      onClick={handleScreenClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`fixed inset-0 z-50 select-none overflow-hidden ${
        phase === "ready" ? "cursor-pointer" : "cursor-wait"
      }`}
      style={{ perspective: "1400px" }}
    >
      {/* Glowing Moonlight Shaft Behind the Center Ice Seam */}
      <motion.div
        animate={{
          opacity:
            phase === "opening"
              ? 0
              : phase === "ready"
              ? 0.8 + tension * 0.2
              : 0.4,
          scaleX:
            phase === "opening"
              ? 4
              : phase === "ready"
              ? 1.4 + tension * 0.75
              : 0.7,
        }}
        transition={{ duration: phase === "ready" ? 0.35 : 0.9 }}
        className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-24 -translate-x-1/2 bg-gradient-to-r from-transparent via-cyan-100/90 to-transparent blur-xl"
      />

      {/* LEFT ICE CURTAIN PANEL */}
      <motion.div
        initial={{ x: "-18%", opacity: 0 }}
        animate={leftCurtainAnim}
        transition={curtainTransition}
        style={{ transformOrigin: "left center" }}
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1/2 overflow-hidden shadow-[14px_0_45px_rgba(0,0,0,0.7)]"
      >
        <img
          src="/images/ice-curtain.png"
          alt=""
          className="absolute left-0 top-0 h-screen w-screen max-w-none object-cover object-center brightness-100"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-sky-950/35 via-transparent to-cyan-200/15" />
        <div className="absolute inset-y-0 right-0 w-1.5 bg-gradient-to-b from-white/85 via-cyan-300/75 to-white/85 shadow-[0_0_24px_#7dd3fc]" />
      </motion.div>

      {/* RIGHT ICE CURTAIN PANEL */}
      <motion.div
        initial={{ x: "18%", opacity: 0 }}
        animate={rightCurtainAnim}
        transition={curtainTransition}
        style={{ transformOrigin: "right center" }}
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-1/2 overflow-hidden shadow-[-14px_0_45px_rgba(0,0,0,0.7)]"
      >
        <img
          src="/images/ice-curtain.png"
          alt=""
          className="absolute right-0 top-0 h-screen w-screen max-w-none object-cover object-center brightness-100"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-sky-950/35 via-transparent to-cyan-200/15" />
        <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-white/85 via-cyan-300/75 to-white/85 shadow-[0_0_24px_#7dd3fc]" />
      </motion.div>

      {/* 3D Depth Snow & Crystal Burst Canvas */}
      <canvas
        ref={fxCanvasRef}
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />

      {/* CENTER STAGE */}
      <div className="relative z-30 flex h-full w-full flex-col items-center justify-center px-4 text-center">
        {/* Santa Sitting & Riding Rudolph */}
        <motion.div
          initial={{ x: "-46vw", y: 26, scale: 0.68, opacity: 0, rotate: -8 }}
          animate={
            phase === "opening"
              ? { x: "65vw", y: -90, scale: 1.12, opacity: 0, rotate: -10 }
              : {
                  x: `${-24 + (progress / 100) * 24}vw`,
                  y: [0, -12, 0],
                  scale: 0.85 + (progress / 100) * 0.15,
                  opacity: 1,
                  rotate: [-2.2, 2, -2.2],
                }
          }
          transition={{
            x: { duration: phase === "opening" ? 0.9 : 0.35, ease: "easeOut" },
            y: { repeat: Infinity, duration: 2.4, ease: "easeInOut" },
            rotate: { repeat: Infinity, duration: 2.4, ease: "easeInOut" },
            opacity: { duration: 0.6 },
          }}
          className="pointer-events-none relative -mb-2 h-44 w-full max-w-md sm:h-52"
        >
          <div className="absolute inset-x-16 bottom-6 h-14 rounded-full bg-amber-200/30 blur-3xl" />
          <TransparentSantaRider />
        </motion.div>

        {/* FROSTED CRYSTAL ICE PLAQUE (#2) */}
        <motion.div
          initial={{ scale: 0.74, opacity: 0, rotateX: 20 }}
          animate={
            phase === "opening"
              ? { scale: 1.18, opacity: 0, y: -20 }
              : { scale: 1, opacity: 1, rotateX: 0 }
          }
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-lg overflow-hidden rounded-[30px] border border-cyan-100/55 shadow-[0_26px_80px_rgba(2,14,38,0.78),0_0_38px_rgba(125,211,252,0.22),inset_0_1px_1px_rgba(255,255,255,0.72),inset_0_-1px_1px_rgba(125,211,252,0.35)]"
        >
          {/* Sculpted Glacial Ice Texture Layer */}
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
            style={{ backgroundImage: `url('/images/ice-panel-bg.png')` }}
          />
          {/* Translucent Crystal Readability Glaze */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b2a52]/72 via-[#071f3f]/68 to-[#05152e]/84 backdrop-blur-md" />
          {/* Top Diamond Rim Highlight */}
          <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent" />

          {/* Corner Frost Filigree */}
          <CornerFrost className="left-3 top-3" />
          <CornerFrost className="right-3 top-3 scale-x-[-1]" />
          <CornerFrost className="bottom-3 left-3 scale-y-[-1]" />
          <CornerFrost className="bottom-3 right-3 scale-[-1]" />

          {/* Plaque Inner Content */}
          <div className="relative z-10 px-7 py-6 sm:px-9 sm:py-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-cyan-100/90 drop-shadow-sm">
              North Pole Winter Wonderland
            </p>

            <h1 className="font-christmas mt-1.5 bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-4xl font-black leading-tight tracking-wide text-transparent drop-shadow-[0_6px_22px_rgba(251,191,36,0.35)] sm:text-5xl">
              Merry Christmas!
            </h1>

            {/* Ice-Gold Ornamental Divider (#5) */}
            <div className="mx-auto my-3 flex items-center justify-center gap-3">
              <span className="h-[1px] w-16 bg-gradient-to-r from-transparent via-cyan-100/75 to-[#f4c66a]/90 sm:w-20" />
              <span className="h-1.5 w-1.5 rotate-45 bg-[#fde68a] shadow-[0_0_10px_#fde68a]" />
              <span className="h-[1px] w-16 bg-gradient-to-l from-transparent via-cyan-100/75 to-[#f4c66a]/90 sm:w-20" />
            </div>

            {/* Luxury Editorial Holiday Greeting (#5) */}
            <p className="font-poetic mx-auto max-w-md text-lg italic leading-relaxed text-sky-50/95 sm:text-[1.22rem]">
              May this snowy night fill your world with warmth, joy, laughter,
              and pure North Pole magic. Your Christmas Eve adventure awaits
              behind the ice.
            </p>

            {/* Smooth Loading -> Royal Velvet Enter Transition (#3) */}
            <div className="mt-6 flex min-h-[62px] items-center justify-center">
              <AnimatePresence mode="wait">
                {phase === "loading" ? (
                  <motion.div
                    key="loading-bar"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ duration: 0.35 }}
                    className="w-full"
                  >
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold tracking-wide">
                      <span className="text-cyan-100/90">{statusText}</span>
                      <span className="font-mono text-[#fde68a]">
                        {progress}%
                      </span>
                    </div>

                   <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-cyan-100/40 bg-slate-950/75 p-0.5 shadow-inner">
                      <motion.div
                        className="relative h-full rounded-full bg-gradient-to-r from-cyan-300 via-sky-100 to-[#f4c66a] shadow-[0_0_16px_rgba(125,211,252,0.85)]"
                        style={{ width: `${progress}%` }}
                      >
                        <div className="absolute right-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-white shadow-[0_0_12px_#fde047]" />
                      </motion.div>
                    </div>

                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-sky-200/70">
                      Click anywhere to skip
                    </p>
                  </motion.div>
                ) : (
                     
                  <motion.div
                    key="enter-btn"
                    initial={{ opacity: 0, scale: 0.88, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-col items-center"
                  >
                    <motion.div
                      animate={{
                        scale: [1, 1.035, 1],
                        boxShadow: [
                          "0 12px 32px rgba(2, 12, 32, 0.82), 0 0 22px rgba(244, 198, 106, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.45)",
                          "0 14px 36px rgba(2, 12, 32, 0.92), 0 0 34px rgba(244, 198, 106, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.55)",
                          "0 12px 32px rgba(2, 12, 32, 0.82), 0 0 22px rgba(244, 198, 106, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.45)",
                        ],
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: 2.2,
                        ease: "easeInOut",
                      }}
                      className="relative overflow-hidden rounded-full border-2 border-[#f4c66a]/90 bg-gradient-to-b from-[#0f2e61]/95 to-[#061634]/95 px-7 py-2.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#fff9eb] backdrop-blur-xl sm:text-xs"
                    >
                      <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#fff3d1]/80 to-transparent" />
                      Click Anywhere on Screen to Enter
                    </motion.div>
                  </motion.div>
                   
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}