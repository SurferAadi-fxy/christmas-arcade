import { useEffect, useRef, useState } from "react";

export default function ChristmasWorldBg({ intensity = "Gentle" }) {
  const canvasRef = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * -16;
      const ny = (e.clientY / window.innerHeight - 0.5) * -10;
      setOffset({ x: nx, y: ny });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let W = (canvas.width = window.innerWidth);
    let H = (canvas.height = window.innerHeight);
    let rafId;
    let time = 0;

    const snowCount =
      intensity === "Off" ? 0 : intensity === "Blizzard" ? 185 : 90;

    const flakes = Array.from({ length: snowCount }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 3.2 + 0.9,
      vy: Math.random() * (intensity === "Blizzard" ? 2.8 : 1.15) + 0.35,
      vx: (Math.random() - 0.5) * (intensity === "Blizzard" ? 2.2 : 0.6),
      alpha: Math.random() * 0.72 + 0.25,
      phase: Math.random() * Math.PI * 2,
      gold: Math.random() < 0.16,
    }));

    const onResize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const render = () => {
      time += 0.016;
      ctx.clearRect(0, 0, W, H);

      for (const f of flakes) {
        f.phase += 0.02;
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.phase) * 0.38;

        if (f.y > H + 12) {
          f.y = -12;
          f.x = Math.random() * W;
        }
        if (f.x > W + 12) f.x = -12;
        if (f.x < -12) f.x = W + 12;

        const twinkle = f.gold ? 0.55 + 0.45 * Math.sin(time * 4 + f.phase) : 1;
        ctx.save();
        if (f.gold) {
          ctx.shadowColor = "#fef08a";
          ctx.shadowBlur = 12;
          ctx.fillStyle = `rgba(254, 249, 195, ${f.alpha * twinkle})`;
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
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
  }, [intensity]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0c264d]">
      {/* Bright, Radiant Parallax Christmas Wonderland */}
      <div
        className="absolute -inset-6 bg-cover bg-center bg-no-repeat brightness-[1.2] contrast-[1.05] saturate-[1.12] transition-transform duration-300 ease-out"
        style={{
          backgroundImage: `url('/images/bg-christmas.png')`,
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(1.06)`,
        }}
      />

      {/* Light Luminous Winter Haze (keeps scene bright & vibrant) */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky-200/10 via-transparent to-[#071833]/55" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(255,250,220,0.16),transparent_55%)]" />

      {/* Live 60 FPS Snowfall & Magic Stardust */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}