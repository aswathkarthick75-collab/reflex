import ScrollCanvas from '../components/ScrollCanvas';

/**
 * Main Scrollytelling Page
 * High-End Product Aesthetic (Awwwards-Level)
 */
export default function LandingPage() {
  return (
    <main className="bg-[#050505] min-h-screen text-white antialiased">
      {/* 
        World-Class Scroll-Linked Canvas 
        Using existing 'hero section.mp4' for the image sequence effect.
        Matches the background #050505 for seamless blending.
      */}
      <ScrollCanvas 
        frameCount={120} 
        videoSrc="/hero section.mp4" 
      />
      
      {/* Footer Content Segment */}
      <section className="relative z-10 px-6 py-32 flex flex-col items-center justify-center border-t border-white/5">
        <h3 className="text-sm tracking-[0.4em] text-white/40 uppercase mb-12">REFLEX LABS / 2026</h3>
        <p className="text-white/20 text-xs uppercase tracking-widest max-w-sm text-center leading-loose">
          Designed for the next wave of human-machine interaction. All rights reserved.
        </p>
      </section>
    </main>
  );
}
