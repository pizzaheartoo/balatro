import { motion } from "motion/react";

export function JokerArea() {
  const MAX_JOKERS = 5;
  const jokers = []; // Empty for now

  return (
    <div className="absolute top-8 left-1/2 -translate-x-1/2 flex gap-4">
      {Array.from({ length: MAX_JOKERS }).map((_, i) => (
        <div
          key={i}
          className="w-24 h-36 rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-800/50 flex items-center justify-center"
        >
          {jokers[i] ? (
            <div className="text-white">Joker</div>
          ) : (
            <div className="text-zinc-700 font-bold text-sm uppercase tracking-widest">
              Empty
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
