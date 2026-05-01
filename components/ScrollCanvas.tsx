'use client';

/**
 * ScrollCanvas — image-sequence scrubber.
 *
 * Preloads /public/sequence/frame_*.webp, then GSAP ScrollTrigger maps
 * scroll position → frame index, drawing the current frame to a canvas.
 * Lenis (wired in src/useLenis.ts) drives the scroll loop, so input feels
 * like the Apple AirPods Pro / Igloo scroll experience.
 */

import { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const FRAME_COUNT = 307;
const SEQUENCE_PATH = '/sequence/frame_';
const SEQUENCE_EXT = '.webp';
// How many viewport-heights of scroll the entire sequence consumes.
// Higher = slower / more cinematic.
const SCROLL_LENGTH_VH = 600;

export default function ScrollCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const frameRef = useRef({ index: 0 });

  const [isLoaded, setIsLoaded] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);

  // ── PRELOAD ALL FRAMES ──
  useEffect(() => {
    let loaded = 0;
    const images: HTMLImageElement[] = new Array(FRAME_COUNT);

    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.src = `${SEQUENCE_PATH}${i}${SEQUENCE_EXT}`;
      const done = () => {
        loaded++;
        setLoadProgress(Math.round((loaded / FRAME_COUNT) * 100));
        if (loaded === FRAME_COUNT) {
          imagesRef.current = images;
          setIsLoaded(true);
        }
      };
      img.onload = done;
      img.onerror = done;
      images[i] = img;
    }
  }, []);

  // ── DRAW HELPER (cover-fit) ──
  const drawCover = useCallback((
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    cW: number,
    cH: number,
  ) => {
    const sW = img.naturalWidth;
    const sH = img.naturalHeight;
    if (!sW || !sH) return;
    const scale = Math.max(cW / sW, cH / sH);
    const dW = sW * scale;
    const dH = sH * scale;
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, cW, cH);
    ctx.drawImage(img, (cW - dW) / 2, (cH - dH) / 2, dW, dH);
  }, []);

  // ── GSAP SCRUB ──
  useEffect(() => {
    if (!isLoaded) return;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let cssW = window.innerWidth;
    let cssH = window.innerHeight;

    const renderFrame = () => {
      const i = Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(frameRef.current.index)));
      const img = imagesRef.current[i];
      if (img) drawCover(ctx, img, cssW, cssH);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      canvas.width = cssW * dpr;
      canvas.height = cssH * dpr;
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderFrame();
    };
    resize();
    window.addEventListener('resize', resize);

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: () => `+=${window.innerHeight * (SCROLL_LENGTH_VH / 100)}`,
      pin: true,
      pinSpacing: true,
      scrub: 0.4,
      invalidateOnRefresh: true,
      animation: gsap.to(frameRef.current, {
        index: FRAME_COUNT - 1,
        ease: 'none',
        onUpdate: renderFrame,
      }),
    });

    ScrollTrigger.refresh();

    return () => {
      window.removeEventListener('resize', resize);
      trigger.kill();
    };
  }, [isLoaded, drawCover]);

  return (
    <div ref={containerRef} className="relative bg-[#050505] selection:bg-white/10 selection:text-white">

      {/* ── LOADER ── */}
      <AnimatePresence>
        {!isLoaded && (
          <motion.div
            exit={{ opacity: 0 }}
            transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#050505]"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              className="w-12 h-12 rounded-full border-t-2 border-white/40 border-r-2 border-r-transparent border-b-2 border-b-transparent border-l-2 border-l-transparent mb-12"
            />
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

      <section
        ref={sectionRef}
        className="relative h-screen w-full overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full"
        />
      </section>
    </div>
  );
}
