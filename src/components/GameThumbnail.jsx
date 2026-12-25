export default function GameThumbnail({ game, className = "h-full" }) {
  return (
    <div className={`relative w-full overflow-hidden bg-slate-950 ${className}`}>
      <img
        src={game.coverImage}
        alt={game.title}
        className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-110"
      />

      {/* Holographic diagonal light-sheen sweep on hover */}
      <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full" />

      {/* Rich bottom vignette so white poster text always pops */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030816] via-[#030816]/35 to-transparent" />
    </div>
  );
}