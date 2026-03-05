import React from "react";
import { PlayingCard } from "../game/types";
import { Heart, Diamond, Club, Spade } from "lucide-react";
import { motion } from "motion/react";

interface CardProps {
  card: PlayingCard;
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}

export function Card({ card, selected, onClick, disabled }: CardProps) {
  const isRed = card.suit === "Hearts" || card.suit === "Diamonds";
  const colorClass = isRed ? "text-red-500" : "text-slate-800";

  const SuitIcon = {
    Hearts: Heart,
    Diamonds: Diamond,
    Clubs: Club,
    Spades: Spade,
  }[card.suit];

  return (
    <motion.div
      onClick={disabled ? undefined : onClick}
      animate={{
        y: selected ? -20 : 0,
        scale: selected ? 1.05 : 1,
      }}
      whileHover={!disabled && !selected ? { y: -10 } : {}}
      className={`
        relative w-24 h-36 rounded-xl border-2 bg-white shadow-md
        flex flex-col justify-between p-2 select-none
        ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
        ${selected ? "border-blue-500 shadow-blue-200/50 shadow-xl" : "border-slate-200"}
        ${colorClass}
      `}
    >
      <div className="text-xl font-bold leading-none">{card.rank}</div>
      <div className="absolute top-2 right-2">
        <SuitIcon
          size={16}
          className={isRed ? "fill-red-500" : "fill-slate-800"}
        />
      </div>

      <div className="flex-grow flex items-center justify-center">
        <SuitIcon
          size={40}
          className={isRed ? "fill-red-500" : "fill-slate-800"}
        />
      </div>

      <div className="text-xl font-bold leading-none self-end rotate-180">
        {card.rank}
      </div>
      <div className="absolute bottom-2 left-2 rotate-180">
        <SuitIcon
          size={16}
          className={isRed ? "fill-red-500" : "fill-slate-800"}
        />
      </div>
      {(card.bonusChips || card.bonusMult) && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 text-[10px] font-bold z-10">
          {card.bonusChips ? <span className="bg-blue-500 text-white px-1.5 py-0.5 rounded shadow">+{card.bonusChips}</span> : null}
          {card.bonusMult ? <span className="bg-red-500 text-white px-1.5 py-0.5 rounded shadow">+{card.bonusMult}</span> : null}
        </div>
      )}
    </motion.div>
  );
}
