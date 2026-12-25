import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Type,
} from "lucide-react";
import { SANTA_BOOKS } from "../data/stories";

export default function SantaTalesModal({ isOpen, onClose, onUiSound }) {
  const [activeBook, setActiveBook] = useState(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [largeText, setLargeText] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setActiveBook(null);
      setPageIdx(0);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        if (activeBook) setActiveBook(null);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, activeBook, onClose]);

  const openBook = (book) => {
    onUiSound("click");
    setActiveBook(book);
    setPageIdx(0);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-4 sm:p-6"
          style={{ perspective: "1400px" }}
          onClick={onClose}
        >
          {/* Deep Twilight Backdrop */}
          <div className="absolute inset-0 bg-[#030d21]/80 backdrop-blur-md" />

          {/* LEFT 3D PARTING ICE CURTAIN */}
          <motion.div
            initial={{ x: "0%", rotateY: 0, opacity: 1 }}
            animate={{ x: "-104%", rotateY: 22, opacity: 0.92 }}
            exit={{ x: "0%", rotateY: 0, opacity: 1 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "left center" }}
            className="pointer-events-none fixed inset-y-0 left-0 z-40 w-1/2 overflow-hidden shadow-[14px_0_40px_rgba(0,0,0,0.65)]"
          >
            <img
              src="/images/ice-curtain.png"
              alt=""
              className="absolute left-0 top-0 h-screen w-screen max-w-none object-cover object-center"
            />
            <div className="absolute inset-y-0 right-0 w-1.5 bg-gradient-to-b from-white via-cyan-200 to-white shadow-[0_0_24px_#bae6fd]" />
          </motion.div>

          {/* RIGHT 3D PARTING ICE CURTAIN */}
          <motion.div
            initial={{ x: "0%", rotateY: 0, opacity: 1 }}
            animate={{ x: "104%", rotateY: -22, opacity: 0.92 }}
            exit={{ x: "0%", rotateY: 0, opacity: 1 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "right center" }}
            className="pointer-events-none fixed inset-y-0 right-0 z-40 w-1/2 overflow-hidden shadow-[-14px_0_40px_rgba(0,0,0,0.65)]"
          >
            <img
              src="/images/ice-curtain.png"
              alt=""
              className="absolute right-0 top-0 h-screen w-screen max-w-none object-cover object-center"
            />
            <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-white via-cyan-200 to-white shadow-[0_0_24px_#bae6fd]" />
          </motion.div>

          {/* ROYAL SAPPHIRE & CHAMPAGNE GOLD LIBRARY PANEL */}
          <motion.div
            initial={{ scale: 0.84, opacity: 0, rotateX: 14, y: 20 }}
            animate={{ scale: 1, opacity: 1, rotateX: 0, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 14 }}
            transition={{ duration: 0.6, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="royal-panel relative z-30 max-h-[86vh] w-full max-w-2xl overflow-hidden rounded-[30px]"
          >
            {/* Top Champagne-Gold Rim Sheen */}
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#fff3d1]/85 to-transparent" />

            <div className="relative z-10 max-h-[86vh] overflow-y-auto p-6 sm:p-8">
              {/* Close Button */}
              <button
                onClick={() => {
                  onUiSound("click");
                  onClose();
                }}
                aria-label="Close Santa's Tales"
                className="ice-glass absolute right-5 top-5 rounded-xl p-2 text-[#fde68a]"
              >
                <X className="h-5 w-5" />
              </button>

              {!activeBook ? (
                /* BOOKSHELF LIBRARY VIEW */
                <div>
                  <div className="mb-6 text-center">
                    <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#f4c66a]">
                      North Pole Winter Library
                    </p>
                    <h2 className="font-christmas mt-2 bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-3xl font-black text-transparent drop-shadow sm:text-4xl">
                      Santa&apos;s Tales
                    </h2>
                    <p className="font-poetic mx-auto mt-2.5 max-w-md text-lg italic leading-relaxed text-[#fff9eb]/90">
                      &ldquo;Pull up a chair beside the frosted hearth and step
                      into the stories of Christmas Eve.&rdquo;
                    </p>
                    <div className="mx-auto mt-4 flex items-center justify-center gap-3">
                      <span className="h-[1px] w-16 bg-gradient-to-r from-transparent to-[#f4c66a]/85" />
                      <span className="h-1.5 w-1.5 rotate-45 bg-[#fde68a]" />
                      <span className="h-[1px] w-16 bg-gradient-to-l from-transparent to-[#f4c66a]/85" />
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    {SANTA_BOOKS.map((book, idx) => (
                      <motion.button
                        key={book.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.06 }}
                        whileHover={{ y: -2 }}
                        onClick={() => openBook(book)}
                        className="ice-glass group flex w-full items-center justify-between gap-4 rounded-2xl p-4 text-left transition"
                      >
                        <div className="flex items-start gap-3.5">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#f4c66a]/55 bg-[#061634]/85 text-[#f4c66a] shadow-inner">
                            <BookOpen className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="text-base font-extrabold text-[#fff9eb] group-hover:text-[#fde68a]">
                              {book.title}
                            </h3>
                            <p className="mt-0.5 text-xs text-sky-100/85">
                              {book.tagline}
                            </p>
                            <div className="mt-2 flex items-center gap-3 text-[11px] font-semibold text-[#f4c66a]/90">
                              <span>{book.author}</span>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {book.readTime}
                              </span>
                            </div>
                          </div>
                        </div>

                        <ChevronRight className="h-5 w-5 shrink-0 text-[#f4c66a] transition-transform group-hover:translate-x-1" />
                      </motion.button>
                    ))}
                  </div>
                </div>
              ) : (
                /* BOOK PAGE READER VIEW */
                <div>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2 pr-10">
                    <button
                      onClick={() => {
                        onUiSound("click");
                        setActiveBook(null);
                      }}
                      className="ice-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#fff9eb]"
                    >
                      <ChevronLeft className="h-4 w-4 text-[#f4c66a]" /> All Books
                    </button>

                    <button
                      onClick={() => {
                        onUiSound("click");
                        setLargeText((prev) => !prev);
                      }}
                      className="ice-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#fff9eb]"
                    >
                      <Type className="h-3.5 w-3.5 text-[#f4c66a]" />
                      {largeText ? "Normal Text" : "Larger Text"}
                    </button>
                  </div>

                  <div className="mb-5 text-center">
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#f4c66a]">
                      {activeBook.author}
                    </p>
                    <h2 className="font-christmas mt-1 bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-2xl font-black text-transparent sm:text-3xl">
                      {activeBook.title}
                    </h2>
                  </div>

                  {/* Reading Surface */}
                  <div className="ice-glass min-h-[200px] rounded-2xl p-6 sm:p-7">
                    <p
                      className={`font-poetic leading-relaxed text-[#fff9eb] ${
                        largeText ? "text-2xl" : "text-xl"
                      }`}
                    >
                      {activeBook.pages[pageIdx]}
                    </p>
                  </div>

                  {/* Page Controls */}
                  <div className="mt-5 flex items-center justify-between">
                    <button
                      disabled={pageIdx === 0}
                      onClick={() => {
                        onUiSound("click");
                        setPageIdx((p) => Math.max(0, p - 1));
                      }}
                      className="ice-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#fff9eb] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4 text-[#f4c66a]" /> Previous
                    </button>

                    <span className="text-xs font-bold tracking-wider text-[#fde68a]">
                      Page {pageIdx + 1} of {activeBook.pages.length}
                    </span>

                    <button
                      disabled={pageIdx >= activeBook.pages.length - 1}
                      onClick={() => {
                        onUiSound("click");
                        setPageIdx((p) =>
                          Math.min(activeBook.pages.length - 1, p + 1)
                        );
                      }}
                      className="ice-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#fff9eb] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next <ChevronRight className="h-4 w-4 text-[#f4c66a]" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}