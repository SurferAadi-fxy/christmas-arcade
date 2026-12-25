import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { BookOpen, ChevronRight } from "lucide-react";

function TransparentCanvasImage({ src, alt, className, protectWhiteDetails = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const img = new Image();
    img.src = src;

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
      const isDarkBg = sumCorner < 90;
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
          if (isDarkBg) return Math.max(r, g, b) < 38;
          if (protectWhiteDetails) {
            return Math.min(r, g, b) > 244 && Math.max(r, g, b) - Math.min(r, g, b) < 10;
          }
          return Math.min(r, g, b) > 228;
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

        if (!protectWhiteDetails) {
          for (let i = 0; i < w * h; i++) {
            const p = i * 4;
            if (data[p + 3] === 0) continue;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];

            if (isDarkBg) {
              const maxC = Math.max(r, g, b);
              if (maxC < 22) data[p + 3] = 0;
              else if (maxC < 68)
                data[p + 3] = Math.round(((maxC - 22) / 46) * 255);
            } else if (isWhiteBg) {
              const minC = Math.min(r, g, b);
              if (minC > 240) data[p + 3] = 0;
              else if (minC > 215)
                data[p + 3] = Math.round(((240 - minC) / 25) * 255);
            }
          }
        } else if (isWhiteBg) {
          for (let i = 0; i < w * h; i++) {
            const p = i * 4;
            if (data[p + 3] === 0) continue;
            if (data[p] > 251 && data[p + 1] > 251 && data[p + 2] > 251) {
              data[p + 3] = 0;
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
      }
    };
  }, [src, protectWhiteDetails]);

  return <canvas ref={canvasRef} aria-label={alt} className={className} />;
}

export default function SantaHeroHeader({ onOpenTales }) {
  return (
    <header className="relative mb-7 flex flex-col items-center text-center">
      {/* Floating Transparent Santa Carriage */}
      <motion.div
        animate={{ y: [0, -7, 0], rotate: [-0.7, 0.7, -0.7] }}
        transition={{ repeat: Infinity, duration: 4.4, ease: "easeInOut" }}
        className="relative mx-auto -mb-3 w-full max-w-md"
      >
        <div className="pointer-events-none absolute inset-x-16 bottom-3 h-10 rounded-full bg-amber-300/25 blur-3xl" />
        <TransparentCanvasImage
          src="/images/santa-carriage.png"
          alt="Santa Claus sitting in his Christmas carriage pulled by reindeer"
          className="relative z-10 mx-auto max-h-36 w-auto object-contain drop-shadow-[0_14px_26px_rgba(2,10,28,0.65)] sm:max-h-44"
        />
      </motion.div>

      {/* Compact Disney-Style Icy 3D Title Logo */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-20 mx-auto mt-1 w-full max-w-md px-4 sm:max-w-xl"
      >
        <div className="pointer-events-none absolute inset-x-8 inset-y-2 -z-10 rounded-full bg-[#04122b]/55 blur-2xl" />
        <h1 className="sr-only">Santa&apos;s Christmas Eve Shift</h1>
        <TransparentCanvasImage
          src="/images/santa-title.png"
          alt="Santa's Christmas Eve Shift in Disney-style icy letters with a snowman"
          protectWhiteDetails={true}
          className="mx-auto max-h-24 w-auto max-w-full object-contain drop-shadow-[0_10px_24px_rgba(2,12,32,0.88)] sm:max-h-28 md:max-h-32"
        />
      </motion.div>

      {/* High-Visibility Royal Sapphire & Gold "Santa's Tales" Button */}
      <motion.button
        whileHover={{ scale: 1.05, y: -2 }}
        whileTap={{ scale: 0.97 }}
        onClick={onOpenTales}
        className="group relative mt-3.5 inline-flex items-center gap-2.5 overflow-hidden rounded-full border-2 border-[#f4c66a]/90 bg-gradient-to-b from-[#0f2e61]/95 to-[#061634]/95 px-6 py-2.5 text-xs font-extrabold uppercase tracking-[0.22em] text-[#fff9eb] shadow-[0_12px_32px_rgba(2,12,32,0.8),0_0_24px_rgba(244,198,106,0.32),inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition hover:border-[#fde68a] hover:shadow-[0_14px_36px_rgba(2,12,32,0.9),0_0_32px_rgba(244,198,106,0.55)] sm:text-sm"
      >
        <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#fff3d1]/80 to-transparent" />
        <BookOpen className="h-4 w-4 text-[#f4c66a] transition-transform group-hover:scale-110" />
        <span>Santa&apos;s Tales</span>
        <ChevronRight className="h-4 w-4 text-[#f4c66a] transition-transform group-hover:translate-x-1" />
      </motion.button>
    </header>
  );
}