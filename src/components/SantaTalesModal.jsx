import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Type,
  Users,
  Compass,
  Sparkles,
  CheckCircle2,
  MapPin,
  Bookmark,
} from "lucide-react";
import {
  SANTA_BOOKS,
  CHARACTER_DOSSIERS,
  SHIFT_ALMANAC,
} from "../data/stories";

const READ_STORAGE_KEY = "santa_tales_read_books_v1";

export default function SantaTalesModal({ isOpen, onClose, onUiSound }) {
  const [activeTab, setActiveTab] = useState("books"); // books | dossiers | almanac
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [activeBook, setActiveBook] = useState(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [largeText, setLargeText] = useState(false);

  const [readBooks, setReadBooks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(READ_STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!isOpen) {
      setActiveBook(null);
      setPageIdx(0);
    }
  }, [isOpen]);

  // Mark a book as read once the reader reaches its final page
  useEffect(() => {
    if (!activeBook) return;
    if (pageIdx >= activeBook.pages.length - 1) {
      setReadBooks((prev) => {
        if (prev.includes(activeBook.id)) return prev;
        const next = [...prev, activeBook.id];
        try {
          localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    }
  }, [activeBook, pageIdx]);

  // Keyboard shortcuts: Escape to back/close, Left/Right arrows to flip pages
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        if (activeBook) setActiveBook(null);
        else onClose?.();
      } else if (activeBook && e.key === "ArrowRight") {
        setPageIdx((p) => Math.min(activeBook.pages.length - 1, p + 1));
      } else if (activeBook && e.key === "ArrowLeft") {
        setPageIdx((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, activeBook, onClose]);

  const filteredBooks = useMemo(() => {
    if (categoryFilter === "All") return SANTA_BOOKS;
    return SANTA_BOOKS.filter((b) => b.category === categoryFilter);
  }, [categoryFilter]);

  const openBook = (book) => {
    onUiSound?.("click");
    setActiveBook(book);
    setPageIdx(0);
  };

  const openNextBook = () => {
    if (!activeBook) return;
    const idx = SANTA_BOOKS.findIndex((b) => b.id === activeBook.id);
    const next = SANTA_BOOKS[(idx + 1) % SANTA_BOOKS.length];
    openBook(next);
  };

  const readPercent = Math.round(
    (readBooks.length / Math.max(1, SANTA_BOOKS.length)) * 100
  );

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
            className="royal-panel relative z-30 max-h-[88vh] w-full max-w-3xl overflow-hidden rounded-[30px]"
          >
            {/* Top Champagne-Gold Rim Sheen */}
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#fff3d1]/85 to-transparent" />

            <div className="relative z-10 max-h-[88vh] overflow-y-auto p-6 sm:p-8">
              {/* Close Button */}
              <button
                onClick={() => {
                  onUiSound?.("click");
                  onClose?.();
                }}
                aria-label="Close Santa's Tales"
                className="ice-glass absolute right-5 top-5 rounded-xl p-2 text-[#fde68a]"
              >
                <X className="h-5 w-5" />
              </button>

              {!activeBook ? (
                /* ==================== MAIN LIBRARY VIEW ==================== */
                <div>
                  <div className="mb-5 text-center">
                    <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-[#f4c66a]">
                      North Pole Winter Library
                    </p>
                    <h2 className="font-christmas mt-1.5 bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-3xl font-black text-transparent drop-shadow sm:text-4xl">
                      Santa&apos;s Tales
                    </h2>
                    <p className="font-poetic mx-auto mt-2 max-w-lg text-base italic leading-relaxed text-[#fff9eb]/90 sm:text-lg">
                      &ldquo;Pull up a chair beside the frosted hearth—explore
                      all seven Christmas Eve stories, character dossiers, and
                      midnight shift secrets.&rdquo;
                    </p>
                    <div className="mx-auto mt-3.5 flex items-center justify-center gap-3">
                      <span className="h-[1px] w-16 bg-gradient-to-r from-transparent to-[#f4c66a]/85" />
                      <span className="h-1.5 w-1.5 rotate-45 bg-[#fde68a]" />
                      <span className="h-[1px] w-16 bg-gradient-to-l from-transparent to-[#f4c66a]/85" />
                    </div>
                  </div>

                  {/* 3 Library Section Tabs */}
                  <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
                    {[
                      {
                        id: "books",
                        label: `Storybooks (${SANTA_BOOKS.length})`,
                        icon: BookOpen,
                      },
                      {
                        id: "dossiers",
                        label: `Characters (${CHARACTER_DOSSIERS.length})`,
                        icon: Users,
                      },
                      {
                        id: "almanac",
                        label: "Shift Almanac",
                        icon: Compass,
                      },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        onClick={() => {
                          onUiSound?.("click");
                          setActiveTab(id);
                        }}
                        className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                          activeTab === id
                            ? "border border-[#fde68a] bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] text-[#061634] shadow-lg"
                            : "ice-glass text-[#fff9eb] hover:border-[#f4c66a]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" /> {label}
                      </button>
                    ))}
                  </div>

                  {/* ==================== TAB 1: STORYBOOKS ==================== */}
                  {activeTab === "books" && (
                    <div>
                      {/* Reading Progress + Category Filter Strip */}
                      <div className="ice-glass mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Bookmark className="h-4 w-4 text-[#f4c66a]" />
                          <div>
                            <p className="text-xs font-extrabold text-[#fff9eb]">
                              Library Progress: {readBooks.length} /{" "}
                              {SANTA_BOOKS.length} Tales Completed ({readPercent}
                              %)
                            </p>
                            <div className="mt-1 h-1.5 w-44 overflow-hidden rounded-full bg-[#040d21]">
                              <div
                                className="h-full bg-gradient-to-r from-[#f4c66a] to-emerald-400 transition-all"
                                style={{ width: `${readPercent}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-1.5">
                          {["All", "Shift Chronicles", "Folklore"].map(
                            (cat) => (
                              <button
                                key={cat}
                                onClick={() => {
                                  onUiSound?.("click");
                                  setCategoryFilter(cat);
                                }}
                                className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition ${
                                  categoryFilter === cat
                                    ? "bg-[#f4c66a] text-[#061634]"
                                    : "bg-[#061634]/80 text-sky-200 hover:bg-white/15"
                                }`}
                              >
                                {cat}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <div className="space-y-3">
                        {filteredBooks.map((book, idx) => {
                          const isRead = readBooks.includes(book.id);
                          return (
                            <motion.button
                              key={book.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: idx * 0.04 }}
                              whileHover={{ y: -2 }}
                              onClick={() => openBook(book)}
                              className="ice-glass group flex w-full items-center justify-between gap-4 rounded-2xl p-4 text-left transition hover:border-[#fde68a]"
                            >
                              <div className="flex items-start gap-3.5">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#f4c66a]/55 bg-[#061634]/85 text-[#f4c66a] shadow-inner">
                                  {isRead ? (
                                    <CheckCircle2 className="h-6 w-6 text-emerald-300" />
                                  ) : (
                                    <BookOpen className="h-6 w-6" />
                                  )}
                                </div>
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-full bg-[#f4c66a]/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#fde68a]">
                                      {book.stageTag}
                                    </span>
                                    {isRead && (
                                      <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-200">
                                        Read ✓
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="mt-1 text-base font-extrabold text-[#fff9eb] group-hover:text-[#fde68a]">
                                    {book.title}
                                  </h3>
                                  <p className="mt-0.5 text-xs text-sky-100/85">
                                    {book.tagline}
                                  </p>
                                  <div className="mt-2 flex flex-wrap items-center gap-2.5 text-[11px] font-semibold text-[#f4c66a]/90">
                                    <span>{book.author}</span>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="h-3 w-3" />{" "}
                                      {book.readTime}
                                    </span>
                                    <span>•</span>
                                    <span>{book.pages.length} Pages</span>
                                  </div>
                                </div>
                              </div>

                              <ChevronRight className="h-5 w-5 shrink-0 text-[#f4c66a] transition-transform group-hover:translate-x-1" />
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* ==================== TAB 2: CHARACTER DOSSIERS ==================== */}
                  {activeTab === "dossiers" && (
                    <div className="grid gap-3.5 sm:grid-cols-2">
                      {CHARACTER_DOSSIERS.map((char, idx) => (
                        <motion.div
                          key={char.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.04 }}
                          className="ice-glass flex flex-col justify-between rounded-2xl p-4"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="font-christmas text-xl font-black text-[#fff9eb]">
                                  {char.name}
                                </h3>
                                <p className="text-xs font-bold text-cyan-300">
                                  {char.role}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-full border border-[#f4c66a]/50 bg-[#061634]/90 px-2.5 py-0.5 text-[10px] font-extrabold text-[#fde68a]">
                                {char.rating}
                              </span>
                            </div>

                            <p className="mt-2.5 text-xs leading-relaxed text-sky-100/90">
                              {char.blurb}
                            </p>
                          </div>

                          <div className="mt-3.5 space-y-1 border-t border-white/10 pt-2.5 text-[11px]">
                            <p className="text-sky-200/80">
                              <span className="font-bold text-[#f4c66a]">
                                Base:
                              </span>{" "}
                              {char.origin}
                            </p>
                            <p className="text-sky-200/80">
                              <span className="font-bold text-[#f4c66a]">
                                Signature:
                              </span>{" "}
                              {char.signature}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {/* ==================== TAB 3: SHIFT ALMANAC ==================== */}
                  {activeTab === "almanac" && (
                    <div className="space-y-2.5">
                      <div className="ice-glass mb-3 rounded-2xl px-4 py-3 text-center text-xs font-semibold text-sky-100/90">
                        Complete Christmas Eve flight schedule, controls, and
                        pro strategies across all 7 North Pole stages.
                      </div>

                      {SHIFT_ALMANAC.map((entry, idx) => (
                        <motion.div
                          key={entry.stage}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.04 }}
                          className="ice-glass rounded-2xl p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#f4c66a]/60 bg-[#061634] font-mono text-xs font-black text-[#fde68a]">
                                {entry.stage}
                              </span>
                              <div>
                                <p className="text-sm font-black text-[#fff9eb]">
                                  {entry.name}
                                </p>
                                <p className="text-[11px] font-bold text-cyan-300">
                                  Shift Window: {entry.time}
                                </p>
                              </div>
                            </div>

                            <span className="rounded-xl border border-[#f4c66a]/45 bg-[#061634]/90 px-3 py-1 font-mono text-[11px] font-bold text-[#fde68a]">
                              {entry.controls}
                            </span>
                          </div>

                          <p className="mt-2.5 flex items-start gap-1.5 text-xs text-emerald-200/95">
                            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                            <span>{entry.tip}</span>
                          </p>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* ==================== BOOK PAGE READER VIEW ==================== */
                <div>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pr-10">
                    <button
                      onClick={() => {
                        onUiSound?.("click");
                        setActiveBook(null);
                      }}
                      className="ice-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#fff9eb]"
                    >
                      <ChevronLeft className="h-4 w-4 text-[#f4c66a]" /> All
                      Books
                    </button>

                    <button
                      onClick={() => {
                        onUiSound?.("click");
                        setLargeText((prev) => !prev);
                      }}
                      className="ice-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#fff9eb]"
                    >
                      <Type className="h-3.5 w-3.5 text-[#f4c66a]" />
                      {largeText ? "Normal Text" : "Larger Text"}
                    </button>
                  </div>

                  {/* Book Title & Scene Metadata */}
                  <div className="mb-4 text-center">
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#f4c66a]">
                      {activeBook.stageTag} • {activeBook.author}
                    </p>
                    <h2 className="font-christmas mt-1 bg-gradient-to-b from-white via-[#fff6dc] to-[#f4c66a] bg-clip-text text-2xl font-black text-transparent sm:text-3xl">
                      {activeBook.title}
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-sky-200/90">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-cyan-300" />{" "}
                        {activeBook.time}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-rose-300" />{" "}
                        {activeBook.location}
                      </span>
                    </div>
                  </div>

                  {/* Reading Surface with Smooth Page Transition */}
                  <div className="ice-glass min-h-[210px] rounded-2xl p-6 sm:p-7">
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={`${activeBook.id}-${pageIdx}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.22 }}
                        className={`font-poetic leading-relaxed text-[#fff9eb] ${
                          largeText ? "text-2xl" : "text-xl"
                        }`}
                      >
                        {activeBook.pages[pageIdx]}
                      </motion.p>
                    </AnimatePresence>

                    {/* Unlockable Elf's Field Secret on the Final Page */}
                    {pageIdx === activeBook.pages.length - 1 &&
                      activeBook.secretTip && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.12 }}
                          className="mt-6 rounded-xl border border-emerald-400/45 bg-emerald-950/45 p-3.5"
                        >
                          <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-300">
                            <Sparkles className="h-3.5 w-3.5" /> North Pole
                            Field Secret Unlocked
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-emerald-100">
                            {activeBook.secretTip}
                          </p>
                        </motion.div>
                      )}
                  </div>

                  {/* Featured Cast Strip */}
                  {activeBook.cast?.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                        Featured:
                      </span>
                      {activeBook.cast.map((name) => (
                        <span
                          key={name}
                          className="rounded-full border border-[#f4c66a]/35 bg-[#061634]/85 px-2.5 py-0.5 text-[11px] font-bold text-[#fde68a]"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Page Controls + Clickable Page Dots */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <button
                      disabled={pageIdx === 0}
                      onClick={() => {
                        onUiSound?.("click");
                        setPageIdx((p) => Math.max(0, p - 1));
                      }}
                      className="ice-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#fff9eb] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4 text-[#f4c66a]" />{" "}
                      Previous
                    </button>

                    <div className="flex flex-col items-center gap-1.5">
                      <div className="flex items-center gap-1.5">
                        {activeBook.pages.map((_, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              onUiSound?.("click");
                              setPageIdx(idx);
                            }}
                            aria-label={`Go to page ${idx + 1}`}
                            className={`h-2 rounded-full transition-all ${
                              idx === pageIdx
                                ? "w-6 bg-[#f4c66a]"
                                : "w-2 bg-white/30 hover:bg-white/60"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] font-bold tracking-wider text-[#fde68a]">
                        Page {pageIdx + 1} of {activeBook.pages.length} • Use ←
                        / → keys
                      </span>
                    </div>

                    {pageIdx < activeBook.pages.length - 1 ? (
                      <button
                        onClick={() => {
                          onUiSound?.("click");
                          setPageIdx((p) =>
                            Math.min(activeBook.pages.length - 1, p + 1)
                          );
                        }}
                        className="ice-glass inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#fff9eb]"
                      >
                        Next <ChevronRight className="h-4 w-4 text-[#f4c66a]" />
                      </button>
                    ) : (
                      <button
                        onClick={openNextBook}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#fff3d1] to-[#f4c66a] px-4 py-2.5 text-xs font-black text-[#061634] transition hover:brightness-105"
                      >
                        Next Tale <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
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