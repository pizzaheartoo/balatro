import { PlayingCard, HandType, Rank, Suit } from "./types";

const RANK_VALUES: Record<Rank, number> = {
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  "8": 8,
  "9": 9,
  "10": 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};

export function evaluateHand(cards: PlayingCard[]): {
  type: HandType;
  scoringCards: PlayingCard[];
} {
  if (cards.length === 0) return { type: "高牌", scoringCards: [] };

  const sorted = [...cards].sort(
    (a, b) => RANK_VALUES[b.rank] - RANK_VALUES[a.rank],
  );

  const isFlush =
    cards.length === 5 && cards.every((c) => c.suit === cards[0].suit);

  let isStraight = false;
  let straightCards: PlayingCard[] = [];

  if (cards.length === 5) {
    const ranks = sorted.map((c) => RANK_VALUES[c.rank]);
    isStraight = true;
    for (let i = 0; i < 4; i++) {
      if (ranks[i] - 1 !== ranks[i + 1]) {
        isStraight = false;
        break;
      }
    }
    if (isStraight) {
      straightCards = sorted;
    } else if (
      ranks[0] === 14 &&
      ranks[1] === 5 &&
      ranks[2] === 4 &&
      ranks[3] === 3 &&
      ranks[4] === 2
    ) {
      isStraight = true;
      straightCards = [sorted[1], sorted[2], sorted[3], sorted[4], sorted[0]]; // 5 4 3 2 A
    }
  }

  const counts: Record<string, PlayingCard[]> = {};
  sorted.forEach((c) => {
    if (!counts[c.rank]) counts[c.rank] = [];
    counts[c.rank].push(c);
  });

  const groups = Object.values(counts).sort(
    (a, b) =>
      b.length - a.length || RANK_VALUES[b[0].rank] - RANK_VALUES[a[0].rank],
  );

  if (isFlush && isStraight) {
    if (straightCards[0].rank === "A" && straightCards[1].rank === "K")
      return { type: "皇家同花顺", scoringCards: straightCards };
    return { type: "同花顺", scoringCards: straightCards };
  }
  if (groups[0].length === 4)
    return { type: "四条", scoringCards: groups[0] };
  if (groups[0].length === 3 && groups[1]?.length >= 2)
    return {
      type: "葫芦",
      scoringCards: [...groups[0], ...groups[1].slice(0, 2)],
    };
  if (isFlush) return { type: "同花", scoringCards: sorted };
  if (isStraight) return { type: "顺子", scoringCards: straightCards };
  if (groups[0].length === 3)
    return { type: "三条", scoringCards: groups[0] };
  if (groups[0].length === 2 && groups[1]?.length === 2)
    return { type: "两对", scoringCards: [...groups[0], ...groups[1]] };
  if (groups[0].length === 2) return { type: "对子", scoringCards: groups[0] };

  return { type: "高牌", scoringCards: [sorted[0]] };
}

export function createDeck(): PlayingCard[] {
  const suits: Suit[] = ["Hearts", "Diamonds", "Clubs", "Spades"];
  const ranks: Rank[] = [
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
    "J",
    "Q",
    "K",
    "A",
  ];
  const deck: PlayingCard[] = [];

  for (const suit of suits) {
    for (const rank of ranks) {
      let chips = parseInt(rank);
      if (["J", "Q", "K"].includes(rank)) chips = 10;
      if (rank === "A") chips = 11;

      deck.push({
        id: `${suit}-${rank}-${Math.random().toString(36).substr(2, 9)}`,
        suit,
        rank,
        chips,
      });
    }
  }
  return shuffle(deck);
}

export function shuffle<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}
