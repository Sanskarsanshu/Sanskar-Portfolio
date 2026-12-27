"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { AnimatePresence, motion } from "framer-motion";
import LithosSpotlightBackground, {
  LITHOS_BG_ID,
} from "@/components/LithosSpotlightBackground";
import AxonParticleBackground, {
  AXON_BG_ID,
} from "@/components/AxonParticleBackground";

export function SlideshowBackground() {
  const { id: seasonId, setGalleryImage } = useSeason();
  const [images, setImages] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const userExplicitlyMuted = useRef(false);
  const indexRef = useRef(0);
  indexRef.current = currentIndex;

  // Sync current image to context for dynamic palette overrides
  useEffect(() => {
    if (images.length > 0) {
      setGalleryImage(images[currentIndex]);
    }
  }, [currentIndex, images, setGalleryImage]);

  // Fetch the list of images when the component mounts
  useEffect(() => {
    async function fetchImages() {
      try {
        const res = await fetch(`/api/backgrounds?t=${Date.now()}`, { cache: "no-store" });
        const data = await res.json();
        if (data.images && data.images.length > 0) {
          setImages(data.images);
        }
      } catch (err) {
        console.error("Failed to load backgrounds for slideshow", err);
      }
    }
    fetchImages();
  }, []);

  // Listen for user interaction to unblock browser autoplay policy if needed
  useEffect(() => {
    const handleInteraction = () => {
      if (
        videoRef.current &&
        !videoRef.current.dataset.ambientMuted &&
        !userExplicitlyMuted.current &&
        videoRef.current.muted
      ) {
        videoRef.current.muted = false;
        setIsMuted(false);
        videoRef.current.play().catch(() => {});
      }
    };

    window.addEventListener("pointerdown", handleInteraction, { once: true });
    window.addEventListener("keydown", handleInteraction, { once: true });
    window.addEventListener("touchstart", handleInteraction, { once: true });
    return () => {
      window.removeEventListener("pointerdown", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
      window.removeEventListener("touchstart", handleInteraction);
    };
  }, []);

  // Advance backgrounds: keep the 2nd (index 1), 3rd (index 2), and 4th (index 3)
  // featured backgrounds for 30s, others for 15s.
  // Pauses rotation when `isPaused` is true so the current background stays locked.
  useEffect(() => {
    if (images.length <= 1 || seasonId !== "gallery" || isPaused) return;

    let timer: ReturnType<typeof setTimeout>;
    const scheduleNext = () => {
      const durationMs =
        indexRef.current === 1 || indexRef.current === 2 || indexRef.current === 3
          ? 30000
          : 15000;
      timer = setTimeout(() => {
        const next = (indexRef.current + 1) % images.length;
        indexRef.current = next;
        setCurrentIndex(next);
        scheduleNext();
      }, durationMs);
    };

    scheduleNext();

    return () => clearTimeout(timer);
  }, [images.length, seasonId, isPaused]);

  const currentMedia = images[currentIndex];
  const isLithosSpotlight = currentMedia === LITHOS_BG_ID;
  const isAxonParticles = currentMedia === AXON_BG_ID;
  const isVideo = Boolean(currentMedia && /\.mp4(\?|$)/i.test(currentMedia));
  const isAmbientMutedVideo = Boolean(
    currentMedia && currentMedia.includes("hf_20260514_135830_bb6491d1")
  );

  // Manage video playback & unmuted sound
  useEffect(() => {
    if (seasonId !== "gallery" || !isVideo) return;
    const video = videoRef.current;
    if (!video) return;

    if (isAmbientMutedVideo) {
      video.muted = true;
      video.play().catch(() => {});
      return () => {
        video.pause();
      };
    }

    video.muted = userExplicitlyMuted.current ? true : isMuted;
    video.volume = 1.0;

    const tryPlay = async () => {
      try {
        await video.play();
      } catch (err: unknown) {
        const error = err as { name?: string };
        if (error?.name === "NotAllowedError") {
          // Browser blocked unmuted autoplay: fall back to muted and wait for interaction
          video.muted = true;
          setIsMuted(true);
          try {
            await video.play();
          } catch {}
        }
      }
    };

    tryPlay();

    return () => {
      video.pause();
    };
  }, [currentIndex, isVideo, isAmbientMutedVideo, seasonId, isMuted]);

  // If not in gallery mode or no images, render nothing
  if (seasonId !== "gallery" || images.length === 0) return null;

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current) {
      const nextMuted = !videoRef.current.muted;
      videoRef.current.muted = nextMuted;
      userExplicitlyMuted.current = nextMuted;
      setIsMuted(nextMuted);
      if (!nextMuted) {
        videoRef.current.play().catch(() => {});
      }
    } else {
      setIsMuted((prev) => {
        const next = !prev;
        userExplicitlyMuted.current = next;
        return next;
      });
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[-2] w-full h-full bg-black pointer-events-none overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
            className="absolute inset-0 w-full h-full"
          >
            {isLithosSpotlight ? (
              <LithosSpotlightBackground />
            ) : isAxonParticles ? (
              <AxonParticleBackground />
            ) : isVideo ? (
              <video
                ref={videoRef}
                src={currentMedia}
                data-ambient-muted={isAmbientMutedVideo ? "true" : undefined}
                autoPlay
                loop
                muted={isAmbientMutedVideo ? true : isMuted}
                playsInline
                className="object-cover w-full h-full"
                onLoadedMetadata={(e) => {
                  e.currentTarget.muted = isAmbientMutedVideo
                    ? true
                    : userExplicitlyMuted.current
                      ? true
                      : isMuted;
                  e.currentTarget.volume = 1.0;
                }}
              />
            ) : (
              <Image
                src={images[currentIndex]}
                alt={`Background slideshow ${currentIndex + 1}`}
                fill
                sizes="100vw"
                quality={90}
                unoptimized
                priority
                style={{ objectFit: "cover" }}
              />
            )}
          </motion.div>
        </AnimatePresence>
        
        {/* Optional: Add a subtle overlay so text remains readable across different images */}
        <div
          className={`absolute inset-0 transition-colors duration-700 ${
            isAxonParticles
              ? "bg-transparent"
              : isLithosSpotlight
                ? "bg-black/25"
                : "bg-black/40"
          }`}
        />
      </div>

      {/* Floating Gallery Controls (Pause/Play slideshow + Audio toggle when applicable) */}
      <div className="fixed bottom-4 left-4 md:bottom-6 md:left-6 z-40 pointer-events-auto flex items-center gap-2">
        {images.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsPaused((prev) => !prev);
            }}
            data-cursor="hover"
            data-tubes-ignore
            aria-pressed={isPaused}
            aria-label={isPaused ? "Resume background slideshow" : "Pause background slideshow"}
            title={isPaused ? "Resume background rotation" : "Lock current background"}
            className={`group flex items-center justify-center w-9 h-9 rounded-full backdrop-blur-md shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 border ${
              isPaused
                ? "bg-purple-500/25 border-purple-400/70 text-white shadow-[0_0_16px_-4px_rgba(168,85,247,0.8)]"
                : "bg-black/40 hover:bg-black/60 border-white/20 hover:border-white/45 text-ice-200 hover:text-white"
            }`}
          >
            {isPaused ? (
              <Play className="size-3.5 fill-current translate-x-[0.5px]" />
            ) : (
              <Pause className="size-3.5 fill-current" />
            )}
          </button>
        )}

        {isVideo && !isAmbientMutedVideo && (
          <button
            type="button"
            onClick={toggleSound}
            data-cursor="hover"
            data-tubes-ignore
            className="group flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-ink-1/80 hover:bg-ink-1 border border-ink-3/80 hover:border-ice-200/50 text-ice-200 hover:text-white backdrop-blur-md shadow-xl transition-all duration-300 hover:scale-105 active:scale-95"
            aria-label={isMuted ? "Unmute audio" : "Mute audio"}
            title={isMuted ? "Click to unmute video audio" : "Click to mute audio"}
          >
            {isMuted ? (
              <>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-ice-400 group-hover:text-ice-200 transition-colors"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
                <span className="text-[11px] font-mono tracking-wider uppercase text-ice-400 group-hover:text-ice-200">
                  Audio Muted
                </span>
              </>
            ) : (
              <>
                <div className="flex items-end gap-[3px] h-3.5">
                  <span className="w-[3px] h-2 bg-ice-300 rounded-full animate-[pulse_1s_ease-in-out_infinite]" />
                  <span className="w-[3px] h-3.5 bg-ice-100 rounded-full animate-[pulse_0.7s_ease-in-out_infinite]" />
                  <span className="w-[3px] h-2.5 bg-ice-300 rounded-full animate-[pulse_1.2s_ease-in-out_infinite]" />
                </div>
                <span className="text-[11px] font-mono tracking-wider uppercase text-ice-100 group-hover:text-white">
                  Audio Playing
                </span>
              </>
            )}
          </button>
        )}
      </div>
    </>
  );
}
