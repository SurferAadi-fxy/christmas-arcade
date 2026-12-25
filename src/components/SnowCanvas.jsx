import { useEffect, useRef } from "react";

export default function SnowCanvas({ intensity = "Gentle" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (intensity === "Off") {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let animationId;
    const count = intensity === "Blizzard" ? 160 : 75;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.8 + 0.8,
      speedY: Math.random() * (intensity === "Blizzard" ? 2.4 : 1.1) + 0.4,
      driftX: (Math.random() - 0.5) * (intensity === "Blizzard" ? 2.2 : 0.6),
      alpha: Math.random() * 0.55 + 0.25,
      wobble: Math.random() * Math.PI * 2,
    }));

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.wobble += 0.015;
        f.y += f.speedY;
        f.x += f.driftX + Math.sin(f.wobble) * 0.35;

        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 10) f.x = -10;
        if (f.x < -10) f.x = width + 10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();
      }
      animationId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", handleResize);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
}