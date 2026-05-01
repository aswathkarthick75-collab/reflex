/** 
 *  REFLEX — PRODUCTION ENTRY POINT
 *  Awwwards-Level Scrollytelling Experience
 */

import ScrollCanvas from '../components/ScrollCanvas'
import { useLenis } from './useLenis'
import './App.css'

export default function App() {
  useLenis()

  return (
    <main className="bg-[#050505]">
      {/* Primary Experience Container */}
      <ScrollCanvas />

      {/* Minimalism Footer Section */}
      <footer className="relative bg-[#050505] py-40 border-t border-white/5 flex flex-col items-center gap-6 selection:bg-white/10 selection:text-white">
        <div className="text-[10px] tracking-[0.6em] text-white/20 uppercase">Reflex / 2026</div>
        <p className="text-white/40 text-[11px] uppercase tracking-widest max-w-md text-center leading-relaxed">
          Designed for the future of immersive interfaces. <br /> Built with absolute precision.
        </p>
        <div className="mt-8 w-12 h-[1px] bg-white/5" />
      </footer>
    </main>
  )
}
