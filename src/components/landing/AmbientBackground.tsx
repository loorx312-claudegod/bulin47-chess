"use client";

import { motion } from "motion/react";

const DUST = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 53) % 100,
  top: (i * 29 + 11) % 100,
  size: 1.5 + ((i * 7) % 4) * 0.8,
  duration: 9 + ((i * 3) % 7),
  delay: (i % 10) * 0.7,
  drift: ((i % 5) - 2) * 14,
}));

/** Fondo ambiental: niebla dorada, suelo en perspectiva y polvo luminoso. */
export function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(110%_70%_at_50%_0%,#1b1b22_0%,#0c0c0f_50%,#050506_100%)]" />

      {/* Halo central */}
      <motion.div
        className="absolute top-[8%] left-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(212,175,55,0.16), rgba(212,175,55,0.04) 45%, transparent 70%)" }}
        animate={{ scale: [1, 1.08, 1], opacity: [0.8, 1, 0.8] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Niebla */}
      <motion.div
        className="absolute bottom-[-10%] left-[-20%] h-[60vh] w-[80vw] rounded-full bg-[radial-gradient(circle,rgba(120,100,60,0.12),transparent_60%)] blur-3xl"
        animate={{ x: ["0%", "12%", "0%"] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute right-[-25%] bottom-[5%] h-[50vh] w-[70vw] rounded-full bg-[radial-gradient(circle,rgba(90,90,110,0.12),transparent_60%)] blur-3xl"
        animate={{ x: ["0%", "-10%", "0%"] }}
        transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Suelo de tablero en perspectiva */}
      <div className="absolute inset-x-0 bottom-0 h-[46vh] [perspective:600px]">
        <motion.div
          className="absolute inset-x-[-50%] bottom-[-30%] h-[160%] origin-bottom"
          style={{
            transform: "rotateX(62deg)",
            backgroundImage:
              "linear-gradient(rgba(212,175,55,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(212,175,55,0.18) 1px, transparent 1px), conic-gradient(rgba(255,255,255,0.025) 25%, transparent 0 50%, rgba(255,255,255,0.025) 0 75%, transparent 0)",
            backgroundSize: "80px 80px, 80px 80px, 160px 160px",
            maskImage: "linear-gradient(to top, black 10%, transparent 85%)",
            WebkitMaskImage: "linear-gradient(to top, black 10%, transparent 85%)",
          }}
          animate={{ backgroundPositionY: ["0px", "160px"] }}
          transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
        />
      </div>

      {/* Polvo dorado */}
      {DUST.map((d, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-gold-light"
          style={{
            left: `${d.left}%`,
            top: `${d.top}%`,
            width: d.size,
            height: d.size,
            boxShadow: "0 0 8px rgba(243,217,139,0.8)",
          }}
          animate={{ y: [0, -60, 0], x: [0, d.drift, 0], opacity: [0, 0.8, 0] }}
          transition={{ duration: d.duration, delay: d.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.75)_100%)]" />
      <div className="grain absolute inset-0" />
    </div>
  );
}
