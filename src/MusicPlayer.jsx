import { useEffect, useRef, useState } from "react";

export default function MusicPlayer() {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const audio = new Audio("/bg-music.mp3");
    audio.loop = true;
    audio.volume = 0.35; // Nice background volume (0.0 to 1.0)
    audioRef.current = audio;

    // Start music on the user's very first click anywhere on the site
    const startOnFirstClick = () => {
      audio.play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
      window.removeEventListener("click", startOnFirstClick);
    };

    window.addEventListener("click", startOnFirstClick);

    return () => {
      window.removeEventListener("click", startOnFirstClick);
      audio.pause();
    };
  }, []);

  const toggleMusic = (e) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  return (
    <button
      onClick={toggleMusic}
      style={{
        position: "fixed",
        bottom: "20px",
        right: "20px",
        zIndex: 9999,
        padding: "10px 16px",
        borderRadius: "999px",
        border: "2px solid rgba(255, 255, 255, 0.3)",
        background: "rgba(15, 23, 42, 0.8)",
        color: "#ffffff",
        fontWeight: "bold",
        cursor: "pointer",
        backdropFilter: "blur(6px)",
      }}
    >
      {isPlaying ? "🔊 Music On" : "🔇 Music Off"}
    </button>
  );
}