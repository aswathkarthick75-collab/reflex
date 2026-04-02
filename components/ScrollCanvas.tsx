'use client';

/**
 * ══════════════════════════════════════════════════════════════════════════════
 *  ScrollCanvas — Awwwards-Level Scroll-Linked Canvas Animation
 * ══════════════════════════════════════════════════════════════════════════════
 *  
 *  This component handles both Image Sequences and Video Scrubbing.
 *  It prioritizes image sequences from /public/sequence/ if available.
 * 
 *  Tech: Framer Motion (useScroll, useSpring, useTransform)
 */

import { useRef, useEffect, useState, useMemo, useCallback } from 'react';

import { useScroll, useTransform, useSpring, motion, AnimatePresence, type MotionValue } from 'framer-motion';

// CONFIGURATION
const FRAME_COUNT = 120;
const SEQUENCE_PATH = '/sequence/frame_';
const SEQUENCE_EXT = '.webp';
const VIDEO_FILES = ['/hero section.mp4', '/next video.mp4'];




export default function ScrollCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const videoRefs = useRef<HTMLVideoElement[]>([]);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);


  const [isLoaded, setIsLoaded] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [useSequence, setUseSequence] = useState(false);

  // 1. TRACK SCROLL PROGRESS
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // 2. SMOOTH INTERPOLATION (Awwwards-level smoothness)
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  // 3. PRELOADING SYSTEM
  useEffect(() => {
    let cancelled = false;

    // Check if frame_0 exists to decide between Sequence or Video mode
    const probe = new Image();
    probe.src = `${SEQUENCE_PATH}0${SEQUENCE_EXT}`;
    
    probe.onload = () => {
      if (cancelled) return;
      setUseSequence(true);
      preloadImages(cancelled);
    };

    probe.onerror = () => {
      if (cancelled) return;
      setUseSequence(false);
      preloadVideos();

    };

    return () => { cancelled = true; };
  }, []);

  const preloadImages = useCallback((cancelled: boolean) => {
    let loadedCount = 0;
    const images: HTMLImageElement[] = [];

    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.src = `${SEQUENCE_PATH}${i}${SEQUENCE_EXT}`;
      img.onload = () => {
        if (cancelled) return;
        loadedCount++;
        setLoadProgress(Math.round((loadedCount / FRAME_COUNT) * 100));
        if (loadedCount === FRAME_COUNT) {
          imagesRef.current = images;
          setIsLoaded(true);
        }
      };
      img.onerror = () => {
        if (cancelled) return;
        loadedCount++;
        setLoadProgress(Math.round((loadedCount / FRAME_COUNT) * 100));
      };
      images[i] = img;
    }
  }, []);

  const preloadVideos = useCallback(() => {
    let loadedCount = 0;
    const count = VIDEO_FILES.length;

    VIDEO_FILES.forEach((_, i) => {
      const video = videoRefs.current[i];
      if (!video) return;

      const onCanPlay = () => {
        loadedCount++;
        setLoadProgress(Math.round((loadedCount / count) * 100));
        if (loadedCount === count) {
          setIsLoaded(true);
        }
        video.removeEventListener('canplaythrough', onCanPlay);
      };

      video.addEventListener('canplaythrough', onCanPlay);
      video.load();
    });
  }, []);


  // 4. ANIMATION DRAW LOOP
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isLoaded) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    ctxRef.current = ctx;

    const render = (progress: number) => {
      const p = Math.max(0, Math.min(1, progress));
      const cW = canvas.width;
      const cH = canvas.height;

      // Draw helper: cover fit logic
      const drawWithCover = (source: HTMLImageElement | HTMLVideoElement, sW: number, sH: number) => {
        const scale = Math.max(cW / sW, cH / sH);
        const dW = sW * scale;
        const dH = sH * scale;
        const x = (cW - dW) / 2;
        const y = (cH - dH) / 2;

        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, cW, cH);
        ctx.drawImage(source, x, y, dW, dH);
      };

      if (useSequence) {
        const frameIndex = Math.floor(p * (FRAME_COUNT - 1));
        const img = imagesRef.current[frameIndex];
        if (img?.complete && img.naturalWidth > 0) {
          drawWithCover(img, img.naturalWidth, img.naturalHeight);
        }
      } else {
        const totalVideos = VIDEO_FILES.length;
        const videoIndex = Math.min(
          Math.floor(p * totalVideos),
          totalVideos - 1
        );
        const video = videoRefs.current[videoIndex];
        
        if (!video || isNaN(video.duration)) return;
        
        // Progress within this specific video segment
        const segmentProgress = (p * totalVideos) - videoIndex;
        const targetTime = segmentProgress * video.duration;
        
        if (Math.abs(video.currentTime - targetTime) > 0.05) {
          video.currentTime = targetTime;
        }
        
        if (video.readyState >= 2) {
          drawWithCover(video, video.videoWidth, video.videoHeight);
        }
      }

    };

    // Responsive sizing
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(smoothProgress.get());
    };

    window.addEventListener('resize', resize);
    resize();

    // Subscribe to smoothProgress (Framer Motion 11+ API)
    const unsubscribe = smoothProgress.on("change", (v) => {
      render(v);
    });

    return () => {
      window.removeEventListener('resize', resize);
      unsubscribe();
      ctxRef.current = null;
    };
  }, [isLoaded, useSequence, smoothProgress]);

  // STORY BEATS DATA
  const beats = useMemo(() => [
    { range: [0, 0.2] as const, title: 'PURE REFLEX', sub: 'Experience the flow of future.', pos: 'center' as const },
    { range: [0.25, 0.45] as const, title: 'MODULAR DESIGN', sub: 'Precision-assembled carbon framework.', pos: 'left' as const },
    { range: [0.5, 0.7] as const, title: 'CARBON CORE', sub: 'Engineered for absolute lightness.', pos: 'right' as const },
    { range: [0.75, 0.95] as const, title: 'GO BEYOND', sub: 'Join the next wave of innovation.', pos: 'center' as const }
  ], []);

  return (
    <div ref={containerRef} className="relative h-[400vh] bg-[#050505] selection:bg-white/10 selection:text-white">
      
      {/* ── LOADER ── */}
      <AnimatePresence>
        {!isLoaded && (
          <motion.div
            exit={{ opacity: 0 }}
            transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#050505]"
          >
            {/* Spinner */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 rounded-full border-t-2 border-white/40 border-r-2 border-r-transparent border-b-2 border-b-transparent border-l-2 border-l-transparent mb-12"
            />
            {/* Progress Bar */}
            <div className="w-64 h-[1px] bg-white/10 relative overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: loadProgress / 100 }}
                className="absolute inset-0 bg-white origin-left"
              />
            </div>
            <p className="mt-6 text-[10px] tracking-[0.4em] font-medium text-white/50 uppercase italic">
              Experience Refined — {loadProgress}%
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Hidden video element (if in video mode) */}
        {!useSequence && VIDEO_FILES.map((src, i) => (
          <video
            key={src}
            ref={el => { if (el) videoRefs.current[i] = el; }}
            src={src}
            muted
            playsInline
            preload="auto"
            className="hidden"
          />
        ))}


        {/* Viewport Canvas */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

        {/* Story beats */}
        {beats.map((beat, i) => (
          <TextBeat key={i} beat={beat} progress={smoothProgress} />
        ))}

        {/* Scroll Hint */}
        <motion.div
          style={{
            opacity: useTransform(scrollYProgress, [0, 0.08], [0.6, 0]),
            y: useTransform(scrollYProgress, [0, 0.08], [0, 20])
          }}
          className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 pointer-events-none"
        >
          <div className="w-[1px] h-12 bg-gradient-to-b from-white to-transparent opacity-20" />
          <span className="text-[10px] tracking-[0.5em] text-white/40 uppercase font-light">Scroll to Explore</span>
        </motion.div>
      </div>
    </div>
  );
}

/**
 * TextBeat: Handles timing and motion for each story segment
 */
function TextBeat({ beat, progress }: { beat: any, progress: MotionValue<number> }) {
  const { range, title, sub, pos } = beat;

  const opacity = useTransform(
    progress,
    [range[0], range[0] + 0.1, range[1] - 0.1, range[1]],
    [0, 1, 1, 0]
  );
  
  const y = useTransform(
    progress,
    [range[0], range[1]],
    [20, -20]
  );

  const alignments = {
    center: 'items-center text-center px-6',
    left: 'items-start text-left px-[12%]',
    right: 'items-end text-right px-[12%]'
  };

  return (
    <motion.div
      style={{ opacity, y }}
      className={`absolute inset-0 z-20 flex flex-col justify-center pointer-events-none ${alignments[pos as keyof typeof alignments]}`}
    >
      <h2 className="text-6xl md:text-9xl font-bold tracking-tighter text-white/95 leading-[0.9]">
        {title}
      </h2>
      <p className="mt-8 text-lg md:text-2xl font-light text-white/50 tracking-tight max-w-lg">
        {sub}
      </p>
    </motion.div>
  );
}
