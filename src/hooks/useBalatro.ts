import { useState, useEffect, useCallback } from "react";
import { PlayingCard, HandType, BASE_HANDS } from "../game/types";
import { createDeck, evaluateHand } from "../game/logic";

export type GameState = "START" | "PLAYING" | "GAME_OVER" | "VICTORY" | "SHOP";

export function useBalatro() {
  const [gameState, setGameState] = useState<GameState>("START");
  const [deck, setDeck] = useState<PlayingCard[]>([]);
  const [hand, setHand] = useState<PlayingCard[]>([]);
  const [selectedCards, setSelectedCards] = useState<PlayingCard[]>([]);

  const [score, setScore] = useState(0);
  const [targetScore, setTargetScore] = useState(300);
  const [ante, setAnte] = useState(1);
  const [round, setRound] = useState(1);

  const [handsRemaining, setHandsRemaining] = useState(4);
  const [discardsRemaining, setDiscardsRemaining] = useState(3);
  const [money, setMoney] = useState(4);

  const [currentHandChips, setCurrentHandChips] = useState(0);
  const [currentHandMult, setCurrentHandMult] = useState(0);
  const [currentHandType, setCurrentHandType] = useState<HandType>("High Card");

  const MAX_HAND_SIZE = 8;

  const startGame = useCallback(() => {
    const newDeck = createDeck();
    setDeck(newDeck.slice(MAX_HAND_SIZE));
    setHand(newDeck.slice(0, MAX_HAND_SIZE));
    setSelectedCards([]);
    setScore(0);
    setTargetScore(300);
    setAnte(1);
    setRound(1);
    setHandsRemaining(4);
    setDiscardsRemaining(3);
    setMoney(4);
    setGameState("PLAYING");
  }, []);

  const drawCards = useCallback((count: number) => {
    setDeck((prevDeck) => {
      const drawn = prevDeck.slice(0, count);
      setHand((prevHand) => [...prevHand, ...drawn]);
      return prevDeck.slice(count);
    });
  }, []);

  const toggleCardSelection = useCallback((card: PlayingCard) => {
    setSelectedCards((prev) => {
      const isSelected = prev.some((c) => c.id === card.id);
      if (isSelected) {
        return prev.filter((c) => c.id !== card.id);
      } else {
        if (prev.length < 5) {
          return [...prev, card];
        }
        return prev;
      }
    });
  }, []);

  // Update current hand preview
  useEffect(() => {
    if (selectedCards.length > 0) {
      const { type, scoringCards } = evaluateHand(selectedCards);
      setCurrentHandType(type);

      const base = BASE_HANDS[type];
      let chips = base.chips;
      let mult = base.mult;

      scoringCards.forEach((card) => {
        chips += card.chips;
      });

      setCurrentHandChips(chips);
      setCurrentHandMult(mult);
    } else {
      setCurrentHandChips(0);
      setCurrentHandMult(0);
      setCurrentHandType("High Card");
    }
  }, [selectedCards]);

  const playHand = useCallback(() => {
    if (selectedCards.length === 0 || handsRemaining <= 0) return;

    const { type, scoringCards } = evaluateHand(selectedCards);

    // Calculate score
    const base = BASE_HANDS[type];
    let chips = base.chips;
    let mult = base.mult;

    scoringCards.forEach((card) => {
      chips += card.chips;
    });

    const handScore = chips * mult;
    const newScore = score + handScore;

    setScore(newScore);
    setHandsRemaining((prev) => prev - 1);

    // Remove played cards from hand
    setHand((prev) =>
      prev.filter((c) => !selectedCards.some((sc) => sc.id === c.id)),
    );
    setSelectedCards([]);

    // Check win/loss condition after a short delay for animation
    setTimeout(() => {
      if (newScore >= targetScore) {
        setGameState("SHOP");
        setMoney((prev) => prev + 3 + handsRemaining); // Base win + hands remaining
      } else if (handsRemaining - 1 <= 0) {
        setGameState("GAME_OVER");
      } else {
        // Draw back up to MAX_HAND_SIZE
        setDeck((prevDeck) => {
          const currentHandSize = hand.length - selectedCards.length;
          const cardsToDraw = Math.min(
            MAX_HAND_SIZE - currentHandSize,
            prevDeck.length,
          );
          const drawn = prevDeck.slice(0, cardsToDraw);
          setHand((prevHand) => {
            const remainingHand = prevHand.filter(
              (c) => !selectedCards.some((sc) => sc.id === c.id),
            );
            return [...remainingHand, ...drawn];
          });
          return prevDeck.slice(cardsToDraw);
        });
      }
    }, 1000);
  }, [selectedCards, handsRemaining, score, targetScore, hand.length]);

  const discard = useCallback(() => {
    if (selectedCards.length === 0 || discardsRemaining <= 0) return;

    setDiscardsRemaining((prev) => prev - 1);

    // Remove discarded cards
    setHand((prev) =>
      prev.filter((c) => !selectedCards.some((sc) => sc.id === c.id)),
    );
    setSelectedCards([]);

    // Draw replacements
    setDeck((prevDeck) => {
      const cardsToDraw = Math.min(selectedCards.length, prevDeck.length);
      const drawn = prevDeck.slice(0, cardsToDraw);
      setHand((prevHand) => {
        const remainingHand = prevHand.filter(
          (c) => !selectedCards.some((sc) => sc.id === c.id),
        );
        return [...remainingHand, ...drawn];
      });
      return prevDeck.slice(cardsToDraw);
    });
  }, [selectedCards, discardsRemaining]);

  const nextRound = useCallback(() => {
    const newDeck = createDeck();
    setDeck(newDeck.slice(MAX_HAND_SIZE));
    setHand(newDeck.slice(0, MAX_HAND_SIZE));
    setSelectedCards([]);
    setScore(0);

    // Increase difficulty
    const newRound = round + 1;
    setRound(newRound);
    if (newRound % 3 === 1) {
      setAnte((prev) => prev + 1);
    }

    // Simple scaling for target score
    setTargetScore(Math.floor(300 * Math.pow(1.5, newRound - 1)));

    setHandsRemaining(4);
    setDiscardsRemaining(3);
    setGameState("PLAYING");
  }, [round]);

  return {
    gameState,
    deck,
    hand,
    selectedCards,
    score,
    targetScore,
    ante,
    round,
    handsRemaining,
    discardsRemaining,
    money,
    currentHandChips,
    currentHandMult,
    currentHandType,
    startGame,
    toggleCardSelection,
    playHand,
    discard,
    nextRound,
  };
}
