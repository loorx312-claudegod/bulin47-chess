"use client";

import { motion } from "motion/react";

const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
  const dist = 70 + (i % 3) * 18;
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, size: 4 + (i % 3) * 2 };
});

/** Destello dorado al capturar una pieza. */
export function CaptureBurst() {
  return (
    <div className="absolute inset-0 overflow-visible">
      <motion.div
        className="absolute inset-[10%] rounded-full border-2 border-gold-light"
        initial={{ scale: 0.3, opacity: 0.9 }}
        animate={{ scale: 1.8, opacity: 0 }}
        transition={{ duration: 0.6, delay: 0.12, ease: "easeOut" }}
      />
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(255,236,170,0.85), rgba(212,175,55,0) 65%)" }}
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: [0.2, 1.3, 1.6], opacity: [0, 0.9, 0] }}
        transition={{ duration: 0.55, delay: 0.1 }}
      />
      {SPARKS.map((s, i) => (
        <motion.span
          key={i}
          className="absolute top-1/2 left-1/2 rounded-full bg-gold-light shadow-[0_0_8px_rgba(255,220,130,0.9)]"
          style={{ width: s.size, height: s.size, marginLeft: -s.size / 2, marginTop: -s.size / 2 }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 1 }}
          animate={{ x: `${s.x}%`, y: `${s.y}%`, opacity: [0, 1, 0], scale: 0.3 }}
          transition={{ duration: 0.65, delay: 0.12, ease: [0.2, 0.8, 0.4, 1] }}
        />
      ))}
    </div>
  );
}

/** Onda expansiva al dar jaque mate. */
export function CheckmateBurst() {
  return (
    <div className="absolute inset-0 overflow-visible">
      {[0, 0.25, 0.5].map((d) => (
        <motion.div
          key={d}
          className="absolute inset-0 rounded-full border-[3px] border-gold-light"
          style={{ boxShadow: "0 0 30px rgba(243,217,139,0.8), inset 0 0 20px rgba(243,217,139,0.6)" }}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 6, opacity: [0, 0.9, 0] }}
          transition={{ duration: 1.6, delay: 0.3 + d, ease: "easeOut" }}
        />
      ))}
      <motion.div
        className="absolute -inset-[150%] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(255,215,120,0.55), rgba(212,175,55,0) 60%)" }}
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: [0, 1, 0], scale: 1.2 }}
        transition={{ duration: 1.8, delay: 0.3 }}
      />
    </div>
  );
}
