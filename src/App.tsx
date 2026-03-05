import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card } from './components/Card';
import { PlayingCard, HandType, Rank, Suit } from './game/types';
import { createDeck, evaluateHand } from './game/logic';
import { JOKERS, PLANETS, PLANET_UPGRADES, BOOSTERS, VOUCHERS, ShopItem, JokerData, PlanetData, BoosterData, VoucherData } from './game/items';
import { motion, AnimatePresence } from 'motion/react';
import { Flame, RefreshCw, Play, ShoppingCart, ArrowRight, PackageOpen, Info, X, ChevronLeft, ChevronRight, DollarSign, Skull, Trophy } from 'lucide-react';

const HAND_SIZE = 8;
const MAX_JOKERS = 5;

interface BossBlind {
  name: string;
  description: string;
  type: 'suit_debuff' | 'face_debuff' | 'extra_score' | 'single_hand' | 'card_cost';
  targetSuit?: Suit;
}

const BOSS_BLINDS: BossBlind[] = [
  { name: '梅花', description: '所有梅花牌被削弱', type: 'suit_debuff', targetSuit: 'Clubs' },
  { name: '巨头', description: '所有黑桃牌被削弱', type: 'suit_debuff', targetSuit: 'Spades' },
  { name: '窗户', description: '所有方块牌被削弱', type: 'suit_debuff', targetSuit: 'Diamonds' },
  { name: '头部', description: '所有红桃牌被削弱', type: 'suit_debuff', targetSuit: 'Hearts' },
  { name: '植物', description: '所有人头牌被削弱', type: 'face_debuff' },
  { name: '墙壁', description: '极大的盲注 (目标分数倍增)', type: 'extra_score' },
  { name: '针', description: '只能出 1 次牌', type: 'single_hand' },
  { name: '牙齿', description: '每打出一张牌失去 $1', type: 'card_cost' },
];

const RANK_VALUES: Record<Rank, number> = {
  'A': 14, 'K': 13, 'Q': 12, 'J': 11, '10': 10, '9': 9, '8': 8, '7': 7, '6': 6, '5': 5, '4': 4, '3': 3, '2': 2
};

const INITIAL_HAND_LEVELS: Record<HandType, { level: number, chips: number, mult: number }> = {
  '高牌': { level: 1, chips: 5, mult: 1 },
  '对子': { level: 1, chips: 10, mult: 2 },
  '两对': { level: 1, chips: 20, mult: 2 },
  '三条': { level: 1, chips: 30, mult: 3 },
  '顺子': { level: 1, chips: 30, mult: 4 },
  '同花': { level: 1, chips: 35, mult: 4 },
  '葫芦': { level: 1, chips: 40, mult: 4 },
  '四条': { level: 1, chips: 60, mult: 7 },
  '同花顺': { level: 1, chips: 100, mult: 8 },
  '皇家同花顺': { level: 1, chips: 100, mult: 8 },
};

const ANTE_BASE_SCORES = [0, 300, 800, 2000, 5000, 11000, 20000, 35000, 50000];
const BLIND_NAMES = ['小盲注', '大盲注', 'BOSS盲注'];
const BLIND_MULTIPLIERS = [1, 1.5, 2];
const BLIND_REWARDS = [3, 4, 5];

export default function App() {
  const [deck, setDeck] = useState<PlayingCard[]>([]);
  const [hand, setHand] = useState<PlayingCard[]>([]);
  const [discardPile, setDiscardPile] = useState<PlayingCard[]>([]);
  const [fullDeck, setFullDeck] = useState<PlayingCard[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  const [score, setScore] = useState(0);
  const [targetScore, setTargetScore] = useState(300);
  const [handsRemaining, setHandsRemaining] = useState(4);
  const [discardsRemaining, setDiscardsRemaining] = useState(3);
  const [ante, setAnte] = useState(1);
  const [blindIndex, setBlindIndex] = useState(0); // 0: Small, 1: Big, 2: Boss
  
  const [money, setMoney] = useState(4);
  const [jokers, setJokers] = useState<JokerData[]>([]);
  const [vouchers, setVouchers] = useState<VoucherData[]>([]);
  const [shopVoucher, setShopVoucher] = useState<VoucherData | null>(null);
  const [currentBoss, setCurrentBoss] = useState<BossBlind>(BOSS_BLINDS[0]);
  const [handLevels, setHandLevels] = useState(INITIAL_HAND_LEVELS);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [openedPack, setOpenedPack] = useState<{ type: 'Joker' | 'Planet', items: ShopItem[] } | null>(null);
  const [rerollCount, setRerollCount] = useState(0);
  const [showHandInfo, setShowHandInfo] = useState(false);
  const [roundEarnings, setRoundEarnings] = useState<{base: number, hands: number, interest: number, total: number} | null>(null);
  const [scoringAnimation, setScoringAnimation] = useState<{
    chips: number;
    mult: number;
    activeJokerIndex: number | null;
  } | null>(null);
  const [showTutorial, setShowTutorial] = useState(true);
  const [tutorialStep, setTutorialStep] = useState(0);
  
  const [gameState, setGameState] = useState<'playing' | 'won' | 'lost' | 'scoring' | 'shop' | 'blind_select' | 'game_won'>('blind_select');
  const [lastPlayedHand, setLastPlayedHand] = useState<{
    name: string;
    chips: number;
    mult: number;
    score: number;
  } | null>(null);

  // Initialize game
  useEffect(() => {
    startNewGame();
  }, []);

  const calculateTargetScore = (a: number, b: number, boss: BossBlind) => {
    const base = ANTE_BASE_SCORES[a] || 100000;
    let target = Math.floor(base * BLIND_MULTIPLIERS[b]);
    if (b === 2 && boss.type === 'extra_score') target *= 2;
    return target;
  };

  const startNewGame = () => {
    setScore(0);
    setMoney(4);
    setJokers([]);
    setVouchers([]);
    setHandLevels(INITIAL_HAND_LEVELS);
    setAnte(1);
    setBlindIndex(0);
    setGameState('blind_select');
    setFullDeck(createDeck());
    setDiscardPile([]);
    setCurrentBoss(BOSS_BLINDS[Math.floor(Math.random() * BOSS_BLINDS.length)]);
  };

  const startBlind = () => {
    setTargetScore(calculateTargetScore(ante, blindIndex, currentBoss));
    
    const extraHands = vouchers.some(v => v.name === '抓取器') ? 1 : 0;
    const extraDiscards = vouchers.some(v => v.name === '浪费') ? 1 : 0;
    
    setHandsRemaining(blindIndex === 2 && currentBoss.type === 'single_hand' ? 1 : 4 + extraHands);
    setDiscardsRemaining(3 + extraDiscards);
    
    const handSize = HAND_SIZE + (vouchers.some(v => v.name === '画笔') ? 1 : 0);
    
    // Combine all cards to form the current deck, then shuffle
    const currentDeck = fullDeck.length > 0 ? [...fullDeck] : createDeck();
    if (fullDeck.length === 0) setFullDeck(currentDeck);
    
    const shuffledDeck = [...currentDeck].sort(() => Math.random() - 0.5);
    
    setDeck(shuffledDeck.slice(handSize));
    setHand(shuffledDeck.slice(0, handSize).sort((a, b) => RANK_VALUES[b.rank] - RANK_VALUES[a.rank]));
    setDiscardPile([]);
    setSelectedIds(new Set());
    setGameState('playing');
    setRoundEarnings(null);
    setScore(0);
    setLastPlayedHand(null);
  };

  const leaveShop = () => {
    if (blindIndex === 2) {
      if (ante >= 8) {
        setGameState('game_won');
        return;
      }
      setAnte(prev => prev + 1);
      setBlindIndex(0);
      setCurrentBoss(BOSS_BLINDS[Math.floor(Math.random() * BOSS_BLINDS.length)]);
    } else {
      setBlindIndex(prev => prev + 1);
    }
    setGameState('blind_select');
  };

  const drawCards = (currentHand: PlayingCard[], currentDeck: PlayingCard[], count: number) => {
    const toDraw = Math.min(count, currentDeck.length);
    const drawn = currentDeck.slice(0, toDraw);
    const newDeck = currentDeck.slice(toDraw);
    const newHand = [...currentHand, ...drawn].sort((a, b) => RANK_VALUES[b.rank] - RANK_VALUES[a.rank]);
    return { newHand, newDeck };
  };

  const toggleCardSelection = (id: string) => {
    if (gameState !== 'playing') return;
    
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      if (newSelected.size < 5) {
        newSelected.add(id);
      }
    }
    setSelectedIds(newSelected);
  };

  const selectedCards = useMemo(() => {
    return hand.filter(c => selectedIds.has(c.id));
  }, [hand, selectedIds]);

  const isDebuffed = useCallback((card: PlayingCard) => {
    if (blindIndex !== 2) return false;
    if (currentBoss.type === 'suit_debuff' && card.suit === currentBoss.targetSuit) return true;
    if (currentBoss.type === 'face_debuff' && ['J', 'Q', 'K'].includes(card.rank)) return true;
    return false;
  }, [blindIndex, currentBoss]);

  const currentEvaluation = useMemo(() => {
    if (selectedCards.length === 0) return null;
    const evalResult = evaluateHand(selectedCards);
    const baseStats = handLevels[evalResult.type];
    
    let totalChips = baseStats.chips;
    let totalMult = baseStats.mult;
    let totalMoney = 0;

    const activeScoringCards = evalResult.scoringCards.filter(c => !isDebuffed(c));

    activeScoringCards.forEach(card => {
      totalChips += card.chips + (card.bonusChips || 0);
      totalMult += (card.bonusMult || 0);
    });

    jokers.forEach(joker => {
      const effect = joker.effect({
        handType: evalResult.type,
        scoringCards: activeScoringCards,
        playedCards: selectedCards,
        jokers: jokers,
        hand: hand.filter(c => !selectedIds.has(c.id)),
        fullDeck: fullDeck,
        money: money,
        discardsRemaining: discardsRemaining,
        handsRemaining: handsRemaining
      });
      
      if (effect.chips) totalChips += effect.chips;
      if (effect.mult) totalMult += effect.mult;
      if (effect.xMult) totalMult *= effect.xMult;
      if (effect.money) totalMoney += effect.money;
    });

    return {
      ...evalResult,
      chips: totalChips,
      mult: Math.floor(totalMult),
      xMult: 1, // We don't need to track xMult separately anymore since it's applied sequentially
      money: totalMoney,
      totalScore: totalChips * Math.floor(totalMult)
    };
  }, [selectedCards, handLevels, jokers, hand, fullDeck, money, discardsRemaining, handsRemaining, isDebuffed]);

  const playHand = async () => {
    if (selectedCards.length === 0 || gameState !== 'playing' || !currentEvaluation) return;

    if (blindIndex === 2 && currentBoss.type === 'card_cost') {
      setMoney(prev => Math.max(0, prev - selectedCards.length));
    }

    setGameState('scoring');
    
    // Calculate base chips and mult (before jokers)
    const evalResult = evaluateHand(selectedCards);
    const baseStats = handLevels[evalResult.type];
    
    let currentChips = baseStats.chips;
    let currentMult = baseStats.mult;
    let totalMoney = 0;

    const activeScoringCards = evalResult.scoringCards.filter(c => !isDebuffed(c));

    activeScoringCards.forEach(card => {
      currentChips += card.chips + (card.bonusChips || 0);
      currentMult += (card.bonusMult || 0);
    });

    setScoringAnimation({
      chips: currentChips,
      mult: currentMult,
      activeJokerIndex: null
    });

    await new Promise(resolve => setTimeout(resolve, 800));

    for (let i = 0; i < jokers.length; i++) {
      const joker = jokers[i];
      const effect = joker.effect({
        handType: evalResult.type,
        scoringCards: activeScoringCards,
        playedCards: selectedCards,
        jokers: jokers,
        hand: hand.filter(c => !selectedIds.has(c.id)),
        fullDeck: fullDeck,
        money: money,
        discardsRemaining: discardsRemaining,
        handsRemaining: handsRemaining
      });

      if (effect.chips || effect.mult || effect.xMult) {
        setScoringAnimation(prev => ({ ...prev!, activeJokerIndex: i }));
        await new Promise(resolve => setTimeout(resolve, 400));
        
        if (effect.chips) currentChips += effect.chips;
        if (effect.mult) currentMult += effect.mult;
        if (effect.xMult) currentMult *= effect.xMult;
        if (effect.money) totalMoney += effect.money;

        setScoringAnimation({
          chips: currentChips,
          mult: Math.floor(currentMult),
          activeJokerIndex: i
        });
        
        await new Promise(resolve => setTimeout(resolve, 600));
      } else if (effect.money) {
        totalMoney += effect.money;
      }
    }

    setScoringAnimation(prev => ({ ...prev!, activeJokerIndex: null }));
    await new Promise(resolve => setTimeout(resolve, 500));

    const finalScore = currentChips * Math.floor(currentMult);
    
    setLastPlayedHand({
      name: evalResult.type,
      chips: currentChips,
      mult: Math.floor(currentMult),
      score: finalScore
    });

    setScoringAnimation(null);

    const newScore = score + finalScore;
    setScore(newScore);
    
    if (totalMoney > 0) {
      setMoney(prev => prev + totalMoney);
    }
    
    setDiscardPile(prev => [...prev, ...selectedCards]);
    
    const remainingHand = hand.filter(c => !selectedIds.has(c.id));
    const handSize = HAND_SIZE + (vouchers.some(v => v.name === '画笔') ? 1 : 0);
    const cardsNeeded = handSize - remainingHand.length;
    
    const { newHand, newDeck } = drawCards(remainingHand, deck, cardsNeeded);
    
    setHand(newHand);
    setDeck(newDeck);
    setSelectedIds(new Set());
    
    if (newScore >= targetScore) {
      const remaining = handsRemaining - 1;
      const base = BLIND_REWARDS[blindIndex];
      const interestCap = vouchers.some(v => v.name === '种子资金') ? 10 : 5;
      const interest = Math.min(interestCap, Math.floor(money / 5));
      const total = base + remaining + interest;
      setRoundEarnings({ base, hands: remaining, interest, total });
      setMoney(prev => prev + total);
      setGameState('won');
    } else if (handsRemaining - 1 <= 0) {
      setGameState('lost');
    } else {
      setHandsRemaining(prev => prev - 1);
      setGameState('playing');
    }
  };

  const discardCards = () => {
    if (selectedCards.length === 0 || discardsRemaining <= 0 || gameState !== 'playing') return;

    setDiscardPile(prev => [...prev, ...selectedCards]);

    const remainingHand = hand.filter(c => !selectedIds.has(c.id));
    const handSize = HAND_SIZE + (vouchers.some(v => v.name === '画笔') ? 1 : 0);
    const cardsNeeded = handSize - remainingHand.length;
    
    const { newHand, newDeck } = drawCards(remainingHand, deck, cardsNeeded);
    
    setHand(newHand);
    setDeck(newDeck);
    setSelectedIds(new Set());
    setDiscardsRemaining(prev => prev - 1);
  };

  const getCost = useCallback((baseCost: number) => {
    return Math.max(1, Math.floor(baseCost * (vouchers.some(v => v.name === '清仓大甩卖') ? 0.75 : 1)));
  }, [vouchers]);

  const getRerollCost = (count: number) => {
    const costs = [1, 2, 4, 6, 8, 12];
    const baseCost = count >= costs.length ? 12 : costs[count];
    return getCost(baseCost);
  };

  const getAvailableJokers = (currentJokers: JokerData[]) => {
    const ownedNames = new Set(currentJokers.map(j => j.name));
    return JOKERS.filter(j => !ownedNames.has(j.name));
  };

  const enterShop = () => {
    setRerollCount(0);
    
    const availableJokers = getAvailableJokers(jokers).sort(() => Math.random() - 0.5);
    const shuffledPlanets = [...PLANETS].sort(() => Math.random() - 0.5);
    const shuffledBoosters = [...BOOSTERS].sort(() => Math.random() - 0.5);
    
    const newShopItems: ShopItem[] = [];
    if (availableJokers[0]) newShopItems.push({ ...availableJokers[0], id: Math.random().toString() });
    if (availableJokers[1]) newShopItems.push({ ...availableJokers[1], id: Math.random().toString() });
    newShopItems.push({ ...shuffledPlanets[0], id: Math.random().toString() });
    newShopItems.push({ ...shuffledBoosters[0], id: Math.random().toString() });
    newShopItems.push({ ...shuffledBoosters[1], id: Math.random().toString() });
    
    setShopItems(newShopItems);
    setGameState('shop');
  };

  const rerollShop = () => {
    const cost = getRerollCost(rerollCount);
    if (money < cost) return;
    setMoney(prev => prev - cost);
    setRerollCount(prev => prev + 1);
    
    const availableJokers = getAvailableJokers(jokers).sort(() => Math.random() - 0.5);
    const shuffledPlanets = [...PLANETS].sort(() => Math.random() - 0.5);
    
    setShopItems(prev => {
      const existingBoosters = prev.filter(i => i.type === 'Booster');
      const newItems: ShopItem[] = [];
      if (availableJokers[0]) newItems.push({ ...availableJokers[0], id: Math.random().toString() });
      if (availableJokers[1]) newItems.push({ ...availableJokers[1], id: Math.random().toString() });
      newItems.push({ ...shuffledPlanets[0], id: Math.random().toString() });
      return [...newItems, ...existingBoosters];
    });
  };

  const buyItem = (item: ShopItem) => {
    if (money < item.cost) return;
    
    if (item.type === 'Joker') {
      if (jokers.length >= MAX_JOKERS) return;
      setMoney(prev => prev - item.cost);
      setJokers(prev => [...prev, item as JokerData]);
      setShopItems(prev => prev.filter(i => i.id !== item.id));
    } else if (item.type === 'Planet') {
      setMoney(prev => prev - item.cost);
      const planet = item as PlanetData;
      const upgrade = PLANET_UPGRADES[planet.handType];
      setHandLevels(prev => ({
        ...prev,
        [planet.handType]: {
          level: prev[planet.handType].level + 1,
          chips: prev[planet.handType].chips + upgrade.chips,
          mult: prev[planet.handType].mult + upgrade.mult
        }
      }));
      setShopItems(prev => prev.filter(i => i.id !== item.id));
    } else if (item.type === 'Booster') {
      setMoney(prev => prev - item.cost);
      const booster = item as BoosterData;
      
      let choices: ShopItem[] = [];
      if (booster.packType === 'Joker') {
        const availableJokers = getAvailableJokers(jokers).sort(() => Math.random() - 0.5);
        choices = availableJokers.slice(0, 3).map(j => ({ ...j, id: Math.random().toString() }));
      } else if (booster.packType === 'Planet') {
        const shuffled = [...PLANETS].sort(() => Math.random() - 0.5);
        choices = shuffled.slice(0, 3).map(p => ({ ...p, id: Math.random().toString() }));
      }
      
      setOpenedPack({ type: booster.packType, items: choices });
      setShopItems(prev => prev.filter(i => i.id !== item.id));
    }
  };

  const choosePackItem = (item: ShopItem) => {
    if (item.type === 'Joker') {
      if (jokers.length >= MAX_JOKERS) return;
      setJokers(prev => [...prev, item as JokerData]);
    } else if (item.type === 'Planet') {
      const planet = item as PlanetData;
      const upgrade = PLANET_UPGRADES[planet.handType];
      setHandLevels(prev => ({
        ...prev,
        [planet.handType]: {
          level: prev[planet.handType].level + 1,
          chips: prev[planet.handType].chips + upgrade.chips,
          mult: prev[planet.handType].mult + upgrade.mult
        }
      }));
    }
    setOpenedPack(null);
  };

  const sellJoker = (index: number) => {
    if (gameState !== 'shop') return;
    const joker = jokers[index];
    setMoney(prev => prev + Math.max(1, Math.floor(joker.cost / 2)));
    setJokers(prev => prev.filter((_, i) => i !== index));
  };

  const moveJoker = (index: number, direction: 'left' | 'right') => {
    if (gameState !== 'shop') return;
    if (direction === 'left' && index > 0) {
      setJokers(prev => {
        const newJokers = [...prev];
        [newJokers[index - 1], newJokers[index]] = [newJokers[index], newJokers[index - 1]];
        return newJokers;
      });
    } else if (direction === 'right' && index < jokers.length - 1) {
      setJokers(prev => {
        const newJokers = [...prev];
        [newJokers[index], newJokers[index + 1]] = [newJokers[index + 1], newJokers[index]];
        return newJokers;
      });
    }
  };

  return (
    <div className="min-h-screen bg-emerald-900 text-white font-sans overflow-hidden flex flex-col">
      {/* Header / Stats */}
      <header className="p-4 flex justify-between items-center bg-black/30 backdrop-blur-sm border-b border-white/10 z-10">
        <div className="flex gap-8 items-center">
          <div className="text-2xl font-black tracking-wider text-amber-400 drop-shadow-md">
            WEB BALATRO
          </div>
          <div className="flex gap-4 text-sm font-medium">
            <div className="bg-black/40 px-3 py-1.5 rounded-lg border border-white/5">
              底注 <span className="text-amber-400">{ante}/8</span>
            </div>
            <div className="bg-black/40 px-3 py-1.5 rounded-lg border border-white/5">
              盲注 <span className="text-amber-400">{BLIND_NAMES[blindIndex]}</span>
            </div>
            <div className="bg-black/40 px-3 py-1.5 rounded-lg border border-white/5">
              出牌 <span className="text-blue-400">{handsRemaining}</span>
            </div>
            <div className="bg-black/40 px-3 py-1.5 rounded-lg border border-white/5">
              弃牌 <span className="text-red-400">{discardsRemaining}</span>
            </div>
            <div className="bg-black/40 px-3 py-1.5 rounded-lg border border-amber-500/30 text-amber-400 font-bold">
              ${money}
            </div>
          </div>
        </div>
        
        <div className="flex flex-col items-end">
          <div className="text-sm text-slate-300 uppercase tracking-widest">分数</div>
          <div className="text-3xl font-mono font-bold">
            {score.toLocaleString()} <span className="text-slate-400 text-xl">/ {targetScore.toLocaleString()}</span>
          </div>
          <div className="w-64 h-2 bg-black/50 rounded-full mt-2 overflow-hidden">
            <motion.div 
              className="h-full bg-blue-500"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (score / targetScore) * 100)}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      </header>

      {/* Shared Joker Area */}
      <div className="w-full flex justify-center pt-8 pb-4 bg-black/20 border-b border-white/5 z-0">
        <div className="flex gap-8">
          {/* Jokers */}
          <div className="flex gap-4">
            {Array.from({ length: MAX_JOKERS }).map((_, i) => {
              const isActive = scoringAnimation?.activeJokerIndex === i;
              return (
                <motion.div 
                  key={i}
                  animate={isActive ? {
                    scale: [1, 1.2, 1],
                    y: [0, -20, 0],
                    rotate: [0, -5, 5, 0]
                  } : {}}
                  transition={{ duration: 0.5 }}
                  className={`w-24 h-36 rounded-xl border-2 border-dashed ${isActive ? 'border-amber-400 bg-amber-900/40 shadow-[0_0_20px_rgba(251,191,36,0.5)]' : 'border-white/20 bg-black/40'} flex flex-col items-center justify-center relative group transition-colors`}
                >
                  {jokers[i] ? (
                    <>
                      <div className="text-center p-2">
                        <div className={`font-bold text-sm leading-tight mb-1 ${isActive ? 'text-white' : 'text-amber-400'}`}>{jokers[i].name}</div>
                        <div className="text-[10px] text-slate-300 leading-tight">{jokers[i].description}</div>
                      </div>
                      {gameState === 'shop' && (
                        <>
                          <button 
                            onClick={() => sellJoker(i)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10 shadow-lg"
                            title={`出售 $${Math.max(1, Math.floor(jokers[i].cost / 2))}`}
                          >
                            <DollarSign size={14} />
                          </button>
                          <div className="absolute -bottom-3 left-0 right-0 flex justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                            {i > 0 && (
                              <button 
                                onClick={() => moveJoker(i, 'left')}
                                className="bg-slate-700 hover:bg-slate-600 text-white rounded-full w-6 h-6 flex items-center justify-center border border-white/20 shadow-lg"
                                title="向左移动"
                              >
                                <ChevronLeft size={14} />
                              </button>
                            )}
                            {i < jokers.length - 1 && jokers[i + 1] && (
                              <button 
                                onClick={() => moveJoker(i, 'right')}
                                className="bg-slate-700 hover:bg-slate-600 text-white rounded-full w-6 h-6 flex items-center justify-center border border-white/20 shadow-lg"
                                title="向右移动"
                              >
                                <ChevronRight size={14} />
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <div className="text-white/20 font-bold text-xs uppercase tracking-widest">空位</div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Blind Select Area */}
      {gameState === 'blind_select' && (
        <main className="flex-grow flex flex-col items-center justify-center p-8 relative">
          <h2 className="text-5xl font-black text-white mb-12 drop-shadow-lg">底注 {ante}</h2>
          <div className="flex gap-8">
            {[0, 1, 2].map((bIndex) => {
              const isActive = bIndex === blindIndex;
              const isPast = bIndex < blindIndex;
              const target = calculateTargetScore(ante, bIndex, currentBoss);
              const reward = BLIND_REWARDS[bIndex];
              
              return (
                <div key={bIndex} className={`w-64 rounded-2xl p-6 flex flex-col items-center text-center border-2 transition-all ${isActive ? 'bg-slate-800 border-amber-500 scale-110 shadow-[0_0_30px_rgba(245,158,11,0.3)] z-10' : isPast ? 'bg-slate-900/50 border-white/10 opacity-50' : 'bg-slate-900 border-white/10'}`}>
                  <div className={`text-2xl font-black mb-2 ${bIndex === 2 ? 'text-red-500' : isActive ? 'text-amber-400' : 'text-slate-400'}`}>
                    {BLIND_NAMES[bIndex]}
                  </div>
                  {bIndex === 2 && (
                    <div className="text-sm text-red-400 font-bold mb-2">
                      {currentBoss.name}: {currentBoss.description}
                    </div>
                  )}
                  <div className="text-slate-300 mb-6">
                    目标: <span className="font-mono font-bold text-white">{target.toLocaleString()}</span>
                  </div>
                  <div className="text-amber-400 font-bold mb-6">
                    奖励: ${reward} + 剩余出牌
                  </div>
                  {isActive && (
                    <button onClick={startBlind} className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-black font-black rounded-xl transition-colors">
                      选择
                    </button>
                  )}
                  {isPast && (
                    <div className="text-emerald-400 font-bold py-3">已击败</div>
                  )}
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* Main Play Area */}
      {gameState !== 'shop' && gameState !== 'blind_select' && gameState !== 'game_won' && (
        <main className="flex-grow flex flex-col items-center justify-center p-8 relative">
          
          {/* Current Evaluation Display */}
          {blindIndex === 2 && (
            <div className="absolute top-4 right-4 bg-red-900/80 border border-red-500/50 text-red-100 px-4 py-2 rounded-xl shadow-lg z-20">
              <div className="font-bold text-sm">{currentBoss.name}</div>
              <div className="text-xs">{currentBoss.description}</div>
            </div>
          )}
          
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
            <AnimatePresence mode="wait">
              {currentEvaluation && gameState === 'playing' && (
                <motion.div
                  key="eval"
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="flex flex-col items-center"
                >
                  <div className="text-2xl font-bold text-amber-300 mb-2 uppercase tracking-widest flex items-center gap-2">
                    {currentEvaluation.type}
                    <span className="text-sm bg-black/50 px-2 py-1 rounded-lg text-slate-300">等级 {handLevels[currentEvaluation.type].level}</span>
                  </div>
                  <div className="flex items-center gap-4 bg-black/40 px-6 py-3 rounded-2xl border border-white/10">
                    <div className="flex items-center gap-2 text-blue-400 font-mono text-2xl">
                      <span className="text-sm text-slate-400">筹码</span>
                      {currentEvaluation.chips}
                    </div>
                    <div className="text-slate-500 font-bold">X</div>
                    <div className="flex items-center gap-2 text-red-400 font-mono text-2xl">
                      <span className="text-sm text-slate-400">倍率</span>
                      {currentEvaluation.mult}
                    </div>
                  </div>
                </motion.div>
              )}
              
              {gameState === 'scoring' && scoringAnimation && (
                <motion.div
                  key="scoring-anim"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1.1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex flex-col items-center relative"
                >
                  {/* Flames */}
                  {(() => {
                    const currentScore = scoringAnimation.chips * scoringAnimation.mult;
                    const ratio = currentScore / targetScore;
                    if (ratio < 0.1) return null;
                    const flameCount = Math.min(20, Math.floor(ratio * 15));
                    return (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none -z-10">
                        {Array.from({ length: flameCount }).map((_, i) => (
                          <motion.div
                            key={i}
                            initial={{ y: 0, opacity: 0, scale: 0.5 }}
                            animate={{ 
                              y: [-20, -100 - Math.random() * 50], 
                              opacity: [0, 0.8, 0],
                              scale: [0.5, 1.5 + Math.random(), 0.5],
                              x: [(Math.random() - 0.5) * 150, (Math.random() - 0.5) * 150]
                            }}
                            transition={{ 
                              duration: 0.5 + Math.random() * 0.5, 
                              repeat: Infinity,
                              delay: Math.random() * 0.5
                            }}
                            className={`absolute ${['text-red-500', 'text-orange-500', 'text-amber-500', 'text-yellow-400'][Math.floor(Math.random() * 4)]}`}
                          >
                            <Flame size={32 + Math.random() * 32} fill="currentColor" />
                          </motion.div>
                        ))}
                      </div>
                    );
                  })()}

                  <div className="text-3xl font-black text-amber-400 mb-4 uppercase tracking-widest drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]">
                    {currentEvaluation?.type || lastPlayedHand?.name}
                  </div>
                  <div className="flex items-center gap-6 bg-black/60 px-8 py-4 rounded-3xl border border-amber-500/30 shadow-[0_0_30px_rgba(0,0,0,0.5)]">
                    <motion.div 
                      key={scoringAnimation.chips}
                      initial={{ scale: 1.5, color: '#60a5fa' }}
                      animate={{ scale: 1, color: '#60a5fa' }}
                      className="text-blue-400 font-mono text-4xl font-bold"
                    >
                      {scoringAnimation.chips}
                    </motion.div>
                    <div className="text-white font-black text-2xl">X</div>
                    <motion.div 
                      key={scoringAnimation.mult}
                      initial={{ scale: 1.5, color: '#f87171' }}
                      animate={{ scale: 1, color: '#f87171' }}
                      className="text-red-400 font-mono text-4xl font-bold"
                    >
                      {scoringAnimation.mult}
                    </motion.div>
                    <div className="text-white font-black text-2xl">=</div>
                    <div className="text-amber-400 font-mono text-5xl font-black">
                      {(scoringAnimation.chips * scoringAnimation.mult).toLocaleString()}
                    </div>
                  </div>
                </motion.div>
              )}
              
              {gameState === 'scoring' && lastPlayedHand && !scoringAnimation && (
                <motion.div
                  key="score"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1.2, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex flex-col items-center relative"
                >
                  {/* Flames */}
                  {(() => {
                    const ratio = lastPlayedHand.score / targetScore;
                    if (ratio < 0.1) return null;
                    const flameCount = Math.min(30, Math.floor(ratio * 20));
                    return (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none -z-10">
                        {Array.from({ length: flameCount }).map((_, i) => (
                          <motion.div
                            key={i}
                            initial={{ y: 0, opacity: 0, scale: 0.5 }}
                            animate={{ 
                              y: [-20, -120 - Math.random() * 60], 
                              opacity: [0, 1, 0],
                              scale: [0.5, 2 + Math.random(), 0.5],
                              x: [(Math.random() - 0.5) * 200, (Math.random() - 0.5) * 200]
                            }}
                            transition={{ 
                              duration: 0.4 + Math.random() * 0.4, 
                              repeat: Infinity,
                              delay: Math.random() * 0.4
                            }}
                            className={`absolute ${['text-red-500', 'text-orange-500', 'text-amber-500', 'text-yellow-400'][Math.floor(Math.random() * 4)]}`}
                          >
                            <Flame size={40 + Math.random() * 40} fill="currentColor" />
                          </motion.div>
                        ))}
                      </div>
                    );
                  })()}

                  <div className="text-3xl font-black text-amber-400 mb-4 uppercase tracking-widest drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]">
                    {lastPlayedHand.name}
                  </div>
                  <div className="flex items-center gap-6 bg-black/60 px-8 py-4 rounded-3xl border border-amber-500/30 shadow-[0_0_30px_rgba(0,0,0,0.5)]">
                    <div className="text-blue-400 font-mono text-4xl font-bold">{lastPlayedHand.chips}</div>
                    <div className="text-white font-black text-2xl">X</div>
                    <div className="text-red-400 font-mono text-4xl font-bold">{lastPlayedHand.mult}</div>
                    <div className="text-white font-black text-2xl">=</div>
                    <div className="text-amber-400 font-mono text-5xl font-black">{lastPlayedHand.score.toLocaleString()}</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Hand */}
          <div className="mt-auto mb-12 w-full max-w-5xl">
            <div className="flex justify-center gap-2 mb-8 h-48 items-end">
              <AnimatePresence>
                {hand.map((card, index) => {
                  const debuffed = isDebuffed(card);
                  return (
                    <motion.div
                      key={card.id}
                      layout
                      initial={{ opacity: 0, y: 50 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.5 }}
                      transition={{ delay: index * 0.05 }}
                      className={`relative ${debuffed ? 'grayscale opacity-50' : ''}`}
                    >
                      <Card 
                        card={card} 
                        selected={selectedIds.has(card.id)}
                        onClick={() => toggleCardSelection(card.id)}
                        disabled={gameState !== 'playing'}
                      />
                      {debuffed && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="bg-black/80 text-red-500 text-xs font-bold px-2 py-1 rounded rotate-[-15deg] border border-red-500/50">
                            已削弱
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Controls */}
            <div className="flex justify-center gap-6">
              <button
                onClick={playHand}
                disabled={selectedIds.size === 0 || gameState !== 'playing'}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white px-8 py-4 rounded-xl font-bold text-xl transition-colors shadow-lg disabled:shadow-none"
              >
                <Play size={24} />
                出牌
              </button>
              <button
                onClick={discardCards}
                disabled={selectedIds.size === 0 || discardsRemaining <= 0 || gameState !== 'playing'}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-500 text-white px-8 py-4 rounded-xl font-bold text-xl transition-colors shadow-lg disabled:shadow-none"
              >
                <RefreshCw size={24} />
                弃牌
              </button>
            </div>
          </div>

          {/* Hand Info Button */}
          <button
            onClick={() => setShowHandInfo(true)}
            className="absolute bottom-8 left-8 flex items-center gap-2 bg-black/40 hover:bg-black/60 text-white px-4 py-2 rounded-xl border border-white/10 transition-colors"
          >
            <Info size={20} />
            牌型信息
          </button>
        </main>
      )}

      {/* Shop Area */}
      {gameState === 'shop' && (
        <main className="flex-grow flex flex-col items-center justify-center p-8 relative bg-black/40">
          <div className="text-4xl font-black text-amber-400 mb-8 flex items-center gap-4">
            <ShoppingCart size={40} />
            商店
          </div>
          
          <div className="flex flex-wrap justify-center gap-6 mb-12 max-w-5xl">
            {shopItems.map((item) => (
              <div key={item.id} className="w-48 bg-slate-800 rounded-2xl p-4 border border-white/10 flex flex-col items-center text-center shadow-xl">
                <div className="h-32 w-full bg-slate-900 rounded-xl mb-4 flex items-center justify-center border border-white/5">
                  <span className="text-4xl">
                    {item.type === 'Joker' ? '🤡' : item.type === 'Planet' ? '🪐' : '📦'}
                  </span>
                </div>
                <h3 className="font-bold text-lg text-white mb-2">{item.name}</h3>
                <p className="text-xs text-slate-400 mb-4 flex-grow">{item.description}</p>
                <button
                  onClick={() => buyItem(item)}
                  disabled={money < getCost(item.cost) || (item.type === 'Joker' && jokers.length >= MAX_JOKERS)}
                  className="w-full py-2 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 disabled:text-slate-500 text-black font-bold rounded-lg transition-colors flex justify-center items-center gap-2"
                >
                  购买 ${getCost(item.cost)}
                </button>
              </div>
            ))}
            {shopVoucher && (
              <div className="w-48 bg-slate-800 rounded-2xl p-4 border border-amber-500/50 flex flex-col items-center text-center shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                <div className="h-32 w-full bg-slate-900 rounded-xl mb-4 flex items-center justify-center border border-white/5">
                  <span className="text-4xl">🎟️</span>
                </div>
                <h3 className="font-bold text-lg text-amber-400 mb-2">{shopVoucher.name}</h3>
                <p className="text-xs text-slate-400 mb-4 flex-grow">{shopVoucher.description}</p>
                <button
                  onClick={() => buyItem(shopVoucher)}
                  disabled={money < getCost(shopVoucher.cost)}
                  className="w-full py-2 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 disabled:text-slate-500 text-black font-bold rounded-lg transition-colors flex justify-center items-center gap-2"
                >
                  购买 ${getCost(shopVoucher.cost)}
                </button>
              </div>
            )}
            {shopItems.length === 0 && !shopVoucher && (
              <div className="text-slate-500 italic flex items-center justify-center h-64 w-full">
                已售罄！
              </div>
            )}
          </div>

          <div className="flex gap-4">
            <button
              onClick={rerollShop}
              disabled={money < getRerollCost(rerollCount)}
              className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500 text-white px-8 py-4 rounded-xl font-bold text-xl transition-colors shadow-lg"
            >
              <RefreshCw size={24} />
              刷新 ${getRerollCost(rerollCount)}
            </button>
            <button
              onClick={leaveShop}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-xl font-bold text-xl transition-colors shadow-lg"
            >
              下一关
              <ArrowRight size={24} />
            </button>
          </div>
        </main>
      )}

      {/* Overlays */}
      <AnimatePresence>
        {showHandInfo && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-8"
            onClick={() => setShowHandInfo(false)}
          >
            <div 
              className="bg-slate-900 p-8 rounded-3xl border border-white/10 flex flex-col max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-black text-white flex items-center gap-3">
                  <Info className="text-blue-400" size={32} />
                  牌型计分表
                </h2>
                <button onClick={() => setShowHandInfo(false)} className="text-slate-400 hover:text-white transition-colors">
                  <X size={32} />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {(Object.entries(handLevels) as [string, { level: number, chips: number, mult: number }][]).sort(([,a], [,b]) => (b.chips * b.mult) - (a.chips * a.mult)).map(([handName, stats]) => (
                  <div key={handName} className="flex justify-between items-center bg-black/40 p-4 rounded-xl border border-white/5">
                    <div className="flex items-center gap-4">
                      <div className="text-lg font-bold text-amber-300 w-32 text-left">{handName}</div>
                      <div className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300">等级 {stats.level}</div>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xl">
                      <span className="text-blue-400">{stats.chips}</span>
                      <span className="text-slate-500 text-sm">X</span>
                      <span className="text-red-400">{stats.mult}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {openedPack && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center z-50 p-8"
          >
            {openedPack.type === 'Joker' && (
              <div className="mb-12 flex flex-col items-center">
                <div className="text-xl font-bold text-slate-300 mb-4">你当前的小丑牌</div>
                <div className="flex gap-4">
                  {jokers.map((joker, i) => (
                    <div key={i} className="w-24 h-36 rounded-xl border-2 border-amber-500/50 bg-slate-800 flex flex-col items-center justify-center relative group">
                      <div className="text-center p-2">
                        <div className="font-bold text-sm text-amber-400 leading-tight mb-1">{joker.name}</div>
                        <div className="text-[10px] text-slate-300 leading-tight">{joker.description}</div>
                      </div>
                      <button 
                        onClick={() => sellJoker(i)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10 shadow-lg"
                        title={`出售 $${Math.max(1, Math.floor(joker.cost / 2))}`}
                      >
                        <DollarSign size={14} />
                      </button>
                    </div>
                  ))}
                  {Array.from({ length: MAX_JOKERS - jokers.length }).map((_, i) => (
                    <div key={`empty-${i}`} className="w-24 h-36 rounded-xl border-2 border-dashed border-white/20 bg-black/40 flex items-center justify-center">
                      <div className="text-white/20 font-bold text-xs uppercase tracking-widest">空位</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-3xl font-black text-white mb-8 flex items-center gap-4">
              <PackageOpen size={32} />
              选择一张卡牌
            </div>
            <div className="flex gap-8 mb-12">
              {openedPack.items.map((item) => (
                <div key={item.id} className="w-56 bg-slate-800 rounded-2xl p-6 border border-white/10 flex flex-col items-center text-center shadow-2xl hover:scale-105 transition-transform">
                  <div className="h-40 w-full bg-slate-900 rounded-xl mb-6 flex items-center justify-center border border-white/5">
                    <span className="text-6xl">{item.type === 'Joker' ? '🤡' : '🪐'}</span>
                  </div>
                  <h3 className="font-bold text-xl text-white mb-3">{item.name}</h3>
                  <p className="text-sm text-slate-400 mb-6 flex-grow">{item.description}</p>
                  <button
                    onClick={() => choosePackItem(item)}
                    disabled={item.type === 'Joker' && jokers.length >= MAX_JOKERS}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold rounded-xl transition-colors"
                  >
                    {item.type === 'Joker' && jokers.length >= MAX_JOKERS ? '槽位已满' : '选择'}
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() => setOpenedPack(null)}
              className="text-slate-400 hover:text-white font-bold underline"
            >
              跳过
            </button>
          </motion.div>
        )}

        {gameState === 'won' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }} 
            animate={{ opacity: 1, scale: 1 }} 
            exit={{ opacity: 0, scale: 1.2 }}
            transition={{ type: 'spring', damping: 15 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-8"
          >
            <div className={`p-12 rounded-3xl border flex flex-col items-center text-center max-w-md w-full shadow-2xl relative overflow-hidden ${blindIndex === 2 ? 'bg-red-900/90 border-red-500 shadow-[0_0_100px_rgba(239,68,68,0.5)]' : 'bg-slate-900 border-white/10'}`}>
              
              {/* Background effect for boss defeat */}
              {blindIndex === 2 && (
                <motion.div 
                  animate={{ rotate: 360 }} 
                  transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                  className="absolute -inset-[100%] bg-[conic-gradient(from_0deg,transparent_0_340deg,rgba(239,68,68,0.3)_360deg)] pointer-events-none"
                />
              )}

              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.5, 1] }}
                transition={{ duration: 0.5, times: [0, 0.6, 1] }}
              >
                {blindIndex === 2 ? (
                  <Skull size={80} className="text-red-400 mb-6 drop-shadow-[0_0_20px_rgba(239,68,68,0.8)]" />
                ) : (
                  <Trophy size={80} className="text-amber-500 mb-6 drop-shadow-[0_0_20px_rgba(245,158,11,0.8)]" />
                )}
              </motion.div>
              
              <motion.h2 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className={`text-5xl font-black mb-2 relative z-10 ${blindIndex === 2 ? 'text-red-400' : 'text-white'}`}
              >
                {blindIndex === 2 ? '击败 BOSS！' : '击败盲注'}
              </motion.h2>
              <motion.p 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-slate-400 mb-6 relative z-10"
              >
                你获得了 {score.toLocaleString()} 筹码！
              </motion.p>
              
              {roundEarnings && (
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="bg-black/40 rounded-xl p-6 mb-8 w-full border border-white/10 relative z-10"
                >
                  <h3 className="text-xl font-bold text-amber-400 mb-4 border-b border-white/10 pb-2">盲注收益</h3>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-slate-300">击败盲注基础奖励</span>
                    <span className="text-amber-400 font-mono font-bold">${roundEarnings.base}</span>
                  </div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-slate-300">剩余出牌次数 ({roundEarnings.hands})</span>
                    <span className="text-amber-400 font-mono font-bold">${roundEarnings.hands}</span>
                  </div>
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-slate-300">利息 (每持有$5获得$1，最高$5)</span>
                    <span className="text-amber-400 font-mono font-bold">${roundEarnings.interest}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-white/10">
                    <span className="text-white font-bold">总计获得</span>
                    <span className="text-amber-400 font-mono font-black text-xl">+${roundEarnings.total}</span>
                  </div>
                </motion.div>
              )}
              
              <motion.button 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                onClick={enterShop}
                className={`px-8 py-4 rounded-xl font-bold text-xl transition-colors w-full relative z-10 ${blindIndex === 2 ? 'bg-red-500 hover:bg-red-400 text-white' : 'bg-amber-500 hover:bg-amber-400 text-black'}`}
              >
                进入商店
              </motion.button>
            </div>
          </motion.div>
        )}

        {gameState === 'lost' && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-50"
          >
            <div className="bg-slate-900 p-12 rounded-3xl border border-red-500/30 flex flex-col items-center text-center max-w-md">
              <h2 className="text-4xl font-black text-red-500 mb-2">游戏结束</h2>
              <p className="text-slate-400 mb-8">你到达了底注 {ante}，获得了 {score.toLocaleString()} 筹码。</p>
              <button 
                onClick={startNewGame}
                className="bg-white hover:bg-slate-200 text-black px-8 py-4 rounded-xl font-bold text-xl transition-colors w-full"
              >
                再试一次
              </button>
            </div>
          </motion.div>
        )}

        {gameState === 'game_won' && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-50 p-8"
          >
            <div className="bg-slate-900 p-12 rounded-3xl border border-amber-500/50 flex flex-col items-center text-center max-w-md w-full shadow-[0_0_50px_rgba(245,158,11,0.2)]">
              <h2 className="text-5xl font-black text-amber-400 mb-6">游戏胜利！</h2>
              <p className="text-slate-300 mb-8">你成功击败了所有 8 轮底注！</p>
              <button onClick={startNewGame} className="bg-amber-500 hover:bg-amber-400 text-black px-8 py-4 rounded-xl font-bold text-xl transition-colors w-full">
                再玩一局
              </button>
            </div>
          </motion.div>
        )}

        {/* Tutorial Overlay */}
        {showTutorial && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-8"
          >
            <div className="bg-slate-800 p-8 rounded-3xl border border-amber-500/50 flex flex-col items-center text-center max-w-lg w-full shadow-[0_0_50px_rgba(245,158,11,0.2)] relative">
              <button 
                onClick={() => setShowTutorial(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
              >
                <X size={24} />
              </button>
              
              <h2 className="text-3xl font-black text-amber-400 mb-6">欢迎来到 Balatro</h2>
              
              <div className="min-h-[120px] flex items-center justify-center mb-8 text-slate-200 text-lg">
                {tutorialStep === 0 && <p>这是一款以扑克为灵感的肉鸽卡牌游戏。<br/>你需要通过打出扑克牌型来获得分数。</p>}
                {tutorialStep === 1 && <p>每轮游戏称为一个"底注"。<br/>你需要达到目标分数才能过关。</p>}
                {tutorialStep === 2 && <p>你可以购买"小丑牌"来增强你的得分能力。<br/>它们会提供额外的筹码和倍率。</p>}
                {tutorialStep === 3 && <p>合理搭配小丑牌，打出高分牌型，<br/>击败最终的盲注吧！</p>}
              </div>
              
              <div className="flex gap-4 w-full">
                <button 
                  onClick={() => setShowTutorial(false)}
                  className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-xl transition-colors"
                >
                  跳过指引
                </button>
                <button 
                  onClick={() => {
                    if (tutorialStep < 3) {
                      setTutorialStep(prev => prev + 1);
                    } else {
                      setShowTutorial(false);
                    }
                  }}
                  className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl transition-colors"
                >
                  {tutorialStep < 3 ? '下一步' : '开始游戏'}
                </button>
              </div>
              
              <div className="flex gap-2 mt-6">
                {[0, 1, 2, 3].map(step => (
                  <div 
                    key={step} 
                    className={`w-2 h-2 rounded-full ${step === tutorialStep ? 'bg-amber-400' : 'bg-slate-600'}`}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
