import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Save, Trophy, Wind, Flame } from "lucide-react";

export default function ChimneyDropGame({
  game,
  mode,
  savedRun,
  settings,
  onSaveCheckpoint,
  onFinishRun,
  onExit,
  onUiSound,
}) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    score: mode === "continue" && savedRun ? savedRun.score : 0,
    delivered: 0,
    missed: 0,
    combo: 0,
    wind: 0.6,
    sleighX: 220,
    sleighDir: 1,
    gifts: [],
    houses: [],
    particles: [],
    popups: [],
    shake: 0,
    over: false,
  });

  const [hud, setHud] = useState({
    score: stateRef.current.score,
    delivered: 0,
    missed: 0,
    combo: 0,
    wind: 0.6,
    over: false,
  });

  const maxMisses = 5;
  const isStory = mode === "story";
  const storyGoal = 12;

  const dropPresent = () => {
    const s = stateRef.current;
    if (s.over) return;
    if (s.gifts.length >= 4) return;
    const colors = ["#ef4444", "#22c55e", "#38bdf8", "#f59e0b", "#ec4899"];
    s.gifts.push({
      x: s.sleighX,
      y: 96,
      vx: s.sleighDir * 0.9,
      vy: 1.5,
      rot: 0,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
    onUiSound("click");
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = (canvas.width = 860);
    const H = (canvas.height = 480);

    const s = stateRef.current;
    const speedMult =
      settings.difficulty === "Hard" ? 1.35 : settings.difficulty === "Cozy" ? 0.75 : 1;

    // Seed initial scrolling village houses
    s.houses = Array.from({ length: 5 }, (_, i) => ({
      x: i * 210 + 40,
      w: 148,
      h: 115 + (i % 3) * 22,
      chimneyOffset: 30 + (i % 3) * 32,
      chimneyW: i === 2 ? 38 : 44,
      vip: i === 3,
      hit: false,
    }));

    const onKey = (e) => {
      if (e.code === "Space" || e.key === "ArrowDown") {
        e.preventDefault();
        dropPresent();
      }
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") s.sleighX = Math.max(80, s.sleighX - 32);
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") s.sleighX = Math.min(W - 80, s.sleighX + 32);
    };
    window.addEventListener("keydown", onKey);

    let rafId;
    let frame = 0;

    const spawnBurst = (x, y, color, count = 22) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = Math.random() * 4.5 + 1.2;
        s.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.5,
          life: 1,
          color,
        });
      }
    };

    const syncHud = () => {
      setHud({
        score: s.score,
        delivered: s.delivered,
        missed: s.missed,
        combo: s.combo,
        wind: s.wind,
        over: s.over,
      });
    };

    const loop = () => {
      frame++;
      ctx.save();
      if (s.shake > 0 && settings.screenShake) {
        ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
        s.shake *= 0.85;
      }

      // Sky gradient
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#04122c");
      bg.addColorStop(0.65, "#0d3559");
      bg.addColorStop(1, "#0f172a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Moon
      ctx.fillStyle = "#fef9c3";
      ctx.shadowColor = "#fde047";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(W - 95, 78, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Move Santa's Sleigh smoothly
      if (!s.over) {
        s.sleighX += s.sleighDir * 2.5 * speedMult;
        if (s.sleighX > W - 110) s.sleighDir = -1;
        if (s.sleighX < 110) s.sleighDir = 1;

        // Shift wind gently every 4 seconds
        if (frame % 240 === 0) {
          s.wind = Number(((Math.random() - 0.5) * 2.6).toFixed(1));
          syncHud();
        }
      }

      // Draw & scroll houses + chimneys
      const houseSpeed = (2.1 + s.delivered * 0.08) * speedMult;
      s.houses.forEach((h) => {
        if (!s.over) h.x -= houseSpeed;
        if (h.x + h.w < -40) {
          const maxX = Math.max(...s.houses.map((o) => o.x));
          h.x = maxX + 195 + Math.random() * 55;
          h.vip = Math.random() < 0.24;
          h.hit = false;
          h.chimneyW = h.vip ? 36 : 44;
        }

        const roofY = H - h.h;
        // House body
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(h.x, roofY, h.w, h.h);
        // Snowy roof
        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath();
        ctx.moveTo(h.x - 10, roofY + 6);
        ctx.lineTo(h.x + h.w / 2, roofY - 38);
        ctx.lineTo(h.x + h.w + 10, roofY + 6);
        ctx.closePath();
        ctx.fill();
        // Warm glowing windows
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(h.x + 24, roofY + 28, 28, 30);
        ctx.fillRect(h.x + h.w - 52, roofY + 28, 28, 30);

        // Chimney
        const cx = h.x + h.chimneyOffset;
        const cy = roofY - 50;
        ctx.fillStyle = h.hit ? "#22c55e" : h.vip ? "#f59e0b" : "#b91c1c";
        ctx.fillRect(cx, cy, h.chimneyW, 44);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx - 4, cy - 5, h.chimneyW + 8, 8);

        if (h.vip && !h.hit) {
          ctx.fillStyle = "#fef08a";
          ctx.font = "bold 12px Fredoka, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("VIP 3x", cx + h.chimneyW / 2, cy - 12);
        }
      });

      // Draw Santa Sleigh
      const sy = 74 + Math.sin(frame * 0.08) * 5;
      ctx.save();
      ctx.translate(s.sleighX, sy);
      ctx.scale(s.sleighDir, 1);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(-34, -8, 68, 24);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(-40, 17, 80, 5);
      // Santa head + hat
      ctx.fillStyle = "#fed7aa";
      ctx.beginPath();
      ctx.arc(-4, -18, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(8, -22);
      ctx.lineTo(-8, -36);
      ctx.fill();
      ctx.restore();

      // Update & draw falling gifts
      for (let i = s.gifts.length - 1; i >= 0; i--) {
        const g = s.gifts[i];
        g.vx += s.wind * 0.032;
        g.vy += 0.19;
        g.x += g.vx;
        g.y += g.vy;
        g.rot += 0.06;

        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.rot);
        ctx.fillStyle = g.color;
        ctx.fillRect(-12, -12, 24, 24);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(-2.5, -12, 5, 24);
        ctx.fillRect(-12, -2.5, 24, 5);
        ctx.restore();

        // Check chimney hit
        let hitSomething = false;
        for (const h of s.houses) {
          const cx = h.x + h.chimneyOffset;
          const cy = H - h.h - 50;
          if (!h.hit && g.x > cx - 10 && g.x < cx + h.chimneyW + 10 && g.y > cy - 10 && g.y < cy + 32) {
            h.hit = true;
            hitSomething = true;
            s.combo += 1;
            s.delivered += 1;
            const pts = (h.vip ? 450 : 180) + s.combo * 50;
            s.score += pts;
            s.shake = h.vip ? 12 : 6;
            spawnBurst(cx + h.chimneyW / 2, cy, h.vip ? "#fde047" : "#4ade80", 26);
            s.popups.push({ x: cx + 20, y: cy - 14, text: `+${pts}!`, life: 1, color: "#fde047" });
            onUiSound("start");
            if (isStory && s.delivered >= storyGoal) s.over = true;
            syncHud();
            break;
          }
        }

        if (hitSomething) {
          s.gifts.splice(i, 1);
        } else if (g.y > H + 10) {
          s.gifts.splice(i, 1);
          s.combo = 0;
          s.missed += 1;
          s.popups.push({ x: Math.min(W - 60, Math.max(60, g.x)), y: H - 40, text: "MISSED!", life: 1, color: "#f87171" });
          if (s.missed >= maxMisses) s.over = true;
          syncHud();
        }
      }

      // Particles & Floating Score Popups
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.1;
        p.life -= 0.03;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        if (p.life <= 0) s.particles.splice(i, 1);
      }
      ctx.globalAlpha = 1;

      for (let i = s.popups.length - 1; i >= 0; i--) {
        const pop = s.popups[i];
        pop.y -= 1.2;
        pop.life -= 0.025;
        ctx.globalAlpha = Math.max(0, pop.life);
        ctx.fillStyle = pop.color;
        ctx.font = "bold 20px Fredoka, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(pop.text, pop.x, pop.y);
        if (pop.life <= 0) s.popups.splice(i, 1);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = requestAnimationFrame(loop);
    };

    loop();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKey);
    };
  }, [isStory, settings.difficulty, settings.screenShake, onUiSound]);

  const earnedStars = hud.score >= 3000 ? 3 : hud.score >= 1500 ? 2 : hud.score >= 400 ? 1 : 0;

  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="flex items-center gap-2 rounded-2xl border border-white/20 bg-slate-950/75 px-4 py-2 text-sm font-bold text-slate-200 backdrop-blur-md hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" /> Lobby
        </button>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-300/25 bg-slate-950/80 px-4 py-2 text-xs font-bold backdrop-blur-md">
          <span className="text-amber-300">Score: {hud.score.toLocaleString()}</span>
          <span className="text-emerald-300">
            Delivered: {hud.delivered}{isStory ? `/${storyGoal}` : ""}
          </span>
          <span className="text-rose-300">Misses: {hud.missed}/{maxMisses}</span>
          <span className="flex items-center gap-1 text-sky-300">
            <Wind className="h-3.5 w-3.5" />
            Wind: {hud.wind > 0 ? `→ ${hud.wind}` : hud.wind < 0 ? `← ${Math.abs(hud.wind)}` : "Calm"}
          </span>
          {hud.combo >= 2 && (
            <span className="flex items-center gap-1 text-orange-300">
              <Flame className="h-3.5 w-3.5" /> {hud.combo}x
            </span>
          )}
        </div>

        <button
          onClick={() =>
            onSaveCheckpoint(game.id, {
              mode: isStory ? "Story" : "Arcade",
              level: Math.floor(hud.delivered / 4) + 1,
              score: hud.score,
            })
          }
          className="flex items-center gap-1.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
        >
          <Save className="h-4 w-4" /> Save & Pause
        </button>
      </div>

      <div className="ice-card relative overflow-hidden rounded-3xl p-3">
        <canvas
          ref={canvasRef}
          onClick={dropPresent}
          className="w-full cursor-pointer rounded-2xl border border-sky-200/20"
        />

        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/85 p-6 text-center backdrop-blur-md">
            <Trophy className="mb-3 h-14 w-14 text-amber-400" />
            <h2 className="font-christmas text-5xl font-bold text-amber-300">
              {hud.missed < maxMisses ? "Town Delivered!" : "Out of Presents!"}
            </h2>
            <p className="mt-2 text-base text-slate-200">
              Score:{" "}
              <span className="font-bold text-amber-300">{hud.score.toLocaleString()}</span> •{" "}
              {hud.delivered} Chimneys Hit
            </p>
            <button
              onClick={() =>
                onFinishRun(game, {
                  mode: isStory ? "Story" : "Arcade",
                  score: hud.score,
                  stars: Math.max(1, earnedStars),
                })
              }
              className="mt-6 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-8 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl hover:scale-105"
            >
              Claim Score, Stars & Candy Canes!
            </button>
          </div>
        )}
      </div>

      <p className="mt-3 text-center text-xs font-semibold text-sky-200/80">
        Click anywhere on the sky or press <span className="text-amber-300">SPACE</span> to drop presents • Use ← / → to adjust Santa&apos;s sleigh!
      </p>
    </div>
  );
}