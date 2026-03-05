export type Suit = "Hearts" | "Diamonds" | "Clubs" | "Spades";
export type Rank =
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "J"
  | "Q"
  | "K"
  | "A";

export interface PlayingCard {
  id: string;
  suit: Suit;
  rank: Rank;
  chips: number;
  bonusChips?: number;
  bonusMult?: number;
}

export type HandType =
  | "高牌"
  | "对子"
  | "两对"
  | "三条"
  | "顺子"
  | "同花"
  | "葫芦"
  | "四条"
  | "同花顺"
  | "皇家同花顺";

export interface HandLevel {
  chips: number;
  mult: number;
}

export const BASE_HANDS: Record<HandType, HandLevel> = {
  "高牌": { chips: 5, mult: 1 },
  "对子": { chips: 10, mult: 2 },
  "两对": { chips: 20, mult: 2 },
  "三条": { chips: 30, mult: 3 },
  "顺子": { chips: 30, mult: 4 },
  "同花": { chips: 35, mult: 4 },
  "葫芦": { chips: 40, mult: 4 },
  "四条": { chips: 60, mult: 7 },
  "同花顺": { chips: 100, mult: 8 },
  "皇家同花顺": { chips: 100, mult: 8 },
};

export interface JokerEffectContext {
  handType: HandType;
  scoringCards: PlayingCard[];
  currentChips: number;
  currentMult: number;
}

export interface JokerEffectResult {
  chips: number;
  mult: number;
  xMult: number;
}

export interface Joker {
  id: string;
  name: string;
  description: string;
  cost: number;
  rarity: "Common" | "Uncommon" | "Rare";
  effect: (context: JokerEffectContext) => JokerEffectResult;
}
