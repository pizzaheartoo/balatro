import { HandType, PlayingCard, Suit, Rank } from './types';

export type ItemType = 'Joker' | 'Planet' | 'Booster' | 'Voucher';

export interface ShopItem {
  id: string;
  type: ItemType;
  name: string;
  description: string;
  cost: number;
}

export interface JokerData extends ShopItem {
  type: 'Joker';
  rarity: 'Common' | 'Uncommon' | 'Rare';
  effect: (context: {
    handType: HandType;
    scoringCards: PlayingCard[];
    playedCards: PlayingCard[];
    jokers: JokerData[];
    hand: PlayingCard[];
    fullDeck: PlayingCard[];
    money: number;
    discardsRemaining: number;
    handsRemaining: number;
  }) => { chips?: number; mult?: number; xMult?: number; money?: number };
}

export interface PlanetData extends ShopItem {
  type: 'Planet';
  handType: HandType;
}

export interface BoosterData extends ShopItem {
  type: 'Booster';
  packType: 'Joker' | 'Planet';
}

export interface VoucherData extends ShopItem {
  type: 'Voucher';
}

export const VOUCHERS: Omit<VoucherData, 'id'>[] = [
  { type: 'Voucher', name: '抓取器', description: '每回合永久增加 1 次出牌次数', cost: 10 },
  { type: 'Voucher', name: '浪费', description: '每回合永久增加 1 次弃牌次数', cost: 10 },
  { type: 'Voucher', name: '种子资金', description: '每回合利息上限提高至 $10', cost: 10 },
  { type: 'Voucher', name: '画笔', description: '手牌上限 +1', cost: 10 },
  { type: 'Voucher', name: '清仓大甩卖', description: '商店所有物品打 75 折', cost: 10 },
  { type: 'Voucher', name: '空白', description: '毫无作用？', cost: 10 },
];

export const BOOSTERS: Omit<BoosterData, 'id'>[] = [
  { type: 'Booster', name: '小丑包', description: '开启后从 3 张小丑牌中选择 1 张', cost: 4, packType: 'Joker' },
  { type: 'Booster', name: '星球包', description: '开启后从 3 张星球牌中选择 1 张', cost: 4, packType: 'Planet' },
];

export const JOKERS: Omit<JokerData, 'id'>[] = [
  { type: 'Joker', name: '小丑', description: '+4 倍率', cost: 2, rarity: 'Common', effect: () => ({ mult: 4 }) },
  { type: 'Joker', name: '贪婪小丑', description: '打出的每张方块提供 +3 倍率', cost: 5, rarity: 'Common', effect: ({ scoringCards }) => ({ mult: 3 * scoringCards.filter(c => c.suit === 'Diamonds').length }) },
  { type: 'Joker', name: '色欲小丑', description: '打出的每张红桃提供 +3 倍率', cost: 5, rarity: 'Common', effect: ({ scoringCards }) => ({ mult: 3 * scoringCards.filter(c => c.suit === 'Hearts').length }) },
  { type: 'Joker', name: '愤怒小丑', description: '打出的每张黑桃提供 +3 倍率', cost: 5, rarity: 'Common', effect: ({ scoringCards }) => ({ mult: 3 * scoringCards.filter(c => c.suit === 'Spades').length }) },
  { type: 'Joker', name: '暴食小丑', description: '打出的每张梅花提供 +3 倍率', cost: 5, rarity: 'Common', effect: ({ scoringCards }) => ({ mult: 3 * scoringCards.filter(c => c.suit === 'Clubs').length }) },
  { type: 'Joker', name: '半张小丑', description: '如果打出的牌不超过 3 张，提供 +20 倍率', cost: 5, rarity: 'Common', effect: ({ playedCards }) => playedCards.length <= 3 ? { mult: 20 } : {} },
  { type: 'Joker', name: '模具小丑', description: '每个空余的小丑槽位提供 X1 倍率', cost: 8, rarity: 'Uncommon', effect: ({ jokers }) => ({ xMult: Math.pow(1, 5 - jokers.length) }) }, // Note: x1 is useless, but following prompt
  { type: 'Joker', name: '奸诈小丑', description: '如果打出的牌型包含对子，提供 +50 筹码', cost: 3, rarity: 'Common', effect: ({ handType }) => ['对子', '两对', '葫芦', '四条'].includes(handType) ? { chips: 50 } : {} },
  { type: 'Joker', name: '狡猾小丑', description: '如果打出的牌型包含三条，提供 +100 筹码', cost: 4, rarity: 'Common', effect: ({ handType }) => ['三条', '葫芦', '四条'].includes(handType) ? { chips: 100 } : {} },
  { type: 'Joker', name: '阴险小丑', description: '如果打出的牌型包含顺子，提供 +80 筹码', cost: 4, rarity: 'Common', effect: ({ handType }) => ['顺子', '同花顺', '皇家同花顺'].includes(handType) ? { chips: 80 } : {} },
  { type: 'Joker', name: '精明小丑', description: '如果打出的牌型包含同花，提供 +80 筹码', cost: 4, rarity: 'Common', effect: ({ handType }) => ['同花', '同花顺', '皇家同花顺'].includes(handType) ? { chips: 80 } : {} },
  { type: 'Joker', name: '聪敏小丑', description: '如果打出的牌型包含两对，提供 +80 筹码', cost: 4, rarity: 'Common', effect: ({ handType }) => ['两对', '葫芦', '四条'].includes(handType) ? { chips: 80 } : {} },
  { type: 'Joker', name: '古怪小丑', description: '如果打出的牌型包含三条，提供 +12 倍率', cost: 4, rarity: 'Common', effect: ({ handType }) => ['三条', '葫芦', '四条'].includes(handType) ? { mult: 12 } : {} },
  { type: 'Joker', name: '狂野小丑', description: '如果打出的牌型包含顺子，提供 +12 倍率', cost: 4, rarity: 'Common', effect: ({ handType }) => ['顺子', '同花顺', '皇家同花顺'].includes(handType) ? { mult: 12 } : {} },
  { type: 'Joker', name: '开心小丑', description: '如果打出的牌型包含对子，提供 +8 倍率', cost: 3, rarity: 'Common', effect: ({ handType }) => ['对子', '两对', '葫芦', '四条'].includes(handType) ? { mult: 8 } : {} },
  { type: 'Joker', name: '疯狂小丑', description: '如果打出的牌型包含两对，提供 +10 倍率', cost: 5, rarity: 'Common', effect: ({ handType }) => ['两对', '葫芦', '四条'].includes(handType) ? { mult: 10 } : {} },
  { type: 'Joker', name: '滑稽小丑', description: '如果打出的牌型包含同花，提供 +10 倍率', cost: 4, rarity: 'Common', effect: ({ handType }) => ['同花', '同花顺', '皇家同花顺'].includes(handType) ? { mult: 10 } : {} },
  { type: 'Joker', name: '旗帜', description: '每有 1 次剩余的弃牌次数，获得 +30 筹码', cost: 5, rarity: 'Common', effect: ({ discardsRemaining }) => ({ chips: 30 * discardsRemaining }) },
  { type: 'Joker', name: '抽象小丑', description: '每有 1 张小丑，获得 +3 倍率', cost: 4, rarity: 'Common', effect: ({ jokers }) => ({ mult: 3 * jokers.length }) },
  { type: 'Joker', name: '奇数托德', description: '打出的奇数牌(A,9,7,5,3)提供 +31 筹码', cost: 4, rarity: 'Common', effect: ({ scoringCards }) => ({ chips: 31 * scoringCards.filter(c => ['A', '9', '7', '5', '3'].includes(c.rank)).length }) },
  { type: 'Joker', name: '名片', description: '打出的人头牌在计分时有 1/2 概率给予 $2', cost: 4, rarity: 'Common', effect: ({ scoringCards }) => {
    let money = 0;
    scoringCards.filter(c => ['K', 'Q', 'J'].includes(c.rank)).forEach(() => { if (Math.random() < 0.5) money += 2; });
    return { money };
  }},
  { type: 'Joker', name: '照片', description: '打出的第 1 张人头牌在计分时给予 ×2 倍率', cost: 5, rarity: 'Common', effect: ({ scoringCards }) => {
    const firstFace = scoringCards.find(c => ['K', 'Q', 'J'].includes(c.rank));
    return firstFace ? { xMult: 2 } : {};
  }},
  { type: 'Joker', name: '私人车位', description: '留在手牌中的每 1 张人头牌有 1/2 的概率获得 $1', cost: 6, rarity: 'Uncommon', effect: ({ hand }) => {
    let money = 0;
    hand.filter(c => ['K', 'Q', 'J'].includes(c.rank)).forEach(() => { if (Math.random() < 0.5) money += 1; });
    return { money };
  }},
  { type: 'Joker', name: '微笑表情', description: '打出的人头牌在计分时给予 +5 倍率', cost: 4, rarity: 'Common', effect: ({ scoringCards }) => ({ mult: 5 * scoringCards.filter(c => ['K', 'Q', 'J'].includes(c.rank)).length }) },
  { type: 'Joker', name: '侠盗', description: '将当前拥有的其他小丑的总售价增加至这个小丑的倍率', cost: 4, rarity: 'Common', effect: ({ jokers }) => {
    const totalCost = jokers.reduce((sum, j) => sum + j.cost, 0);
    return { mult: totalCost };
  }},
  { type: 'Joker', name: '射月', description: '留在手牌中的每 1 张 Q 提供 +13 倍率', cost: 5, rarity: 'Common', effect: ({ hand }) => ({ mult: 13 * hand.filter(c => c.rank === 'Q').length }) },
  { type: 'Joker', name: '神秘之峰', description: '剩余弃牌次数为 0 时给予 +15 倍率', cost: 5, rarity: 'Common', effect: ({ discardsRemaining }) => discardsRemaining === 0 ? { mult: 15 } : {} },
  { type: 'Joker', name: '印错小丑', description: '随机给予 +0~23 倍率', cost: 4, rarity: 'Common', effect: () => ({ mult: Math.floor(Math.random() * 24) }) },
  { type: 'Joker', name: '致胜之拳', description: '增加手牌中点数最小的牌的点数 2 倍的倍率', cost: 5, rarity: 'Common', effect: ({ hand }) => {
    if (hand.length === 0) return {};
    const ranks = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
    const minRank = hand.reduce((min, c) => ranks.indexOf(c.rank) < ranks.indexOf(min.rank) ? c : min, hand[0]);
    const val = ['J','Q','K'].includes(minRank.rank) ? 10 : minRank.rank === 'A' ? 11 : parseInt(minRank.rank);
    return { mult: val * 2 };
  }},
  { type: 'Joker', name: '恐怖面孔', description: '打出的人头牌在计分时给予 +30 筹码', cost: 4, rarity: 'Common', effect: ({ scoringCards }) => ({ chips: 30 * scoringCards.filter(c => ['K', 'Q', 'J'].includes(c.rank)).length }) },
  { type: 'Joker', name: '偶数史蒂文', description: '打出的偶数牌(10,8,6,4,2)提供 +4 倍率', cost: 4, rarity: 'Common', effect: ({ scoringCards }) => ({ mult: 4 * scoringCards.filter(c => ['10', '8', '6', '4', '2'].includes(c.rank)).length }) },
  { type: 'Joker', name: '学者', description: '打出的 A 在计分时给予 +4 倍率与 +20 筹码', cost: 4, rarity: 'Common', effect: ({ scoringCards }) => {
    const aces = scoringCards.filter(c => c.rank === 'A').length;
    return { mult: 4 * aces, chips: 20 * aces };
  }},
  { type: 'Joker', name: '蓝色小丑', description: '当前牌组每有 1 张牌，获得 +2 筹码', cost: 5, rarity: 'Common', effect: ({ fullDeck }) => ({ chips: 2 * fullDeck.length }) },
  { type: 'Joker', name: '对讲机', description: '打出的 10 和 4 在计分时给予 +10 筹码与 +4 倍率', cost: 4, rarity: 'Common', effect: ({ scoringCards }) => {
    const count = scoringCards.filter(c => ['10', '4'].includes(c.rank)).length;
    return { chips: 10 * count, mult: 4 * count };
  }},
  { type: 'Joker', name: '斐波那契', description: '打出的 A、2、3、5、8 在计分时给予 +8 倍率', cost: 8, rarity: 'Uncommon', effect: ({ scoringCards }) => ({ mult: 8 * scoringCards.filter(c => ['A', '2', '3', '5', '8'].includes(c.rank)).length }) },
  { type: 'Joker', name: '侵蚀', description: '当前的完整牌组数量每比初始(52)少 1 张，获得 +4 倍率', cost: 6, rarity: 'Uncommon', effect: ({ fullDeck }) => ({ mult: Math.max(0, 52 - fullDeck.length) * 4 }) },
  { type: 'Joker', name: '斗牛', description: '每持有 $1 这个小丑就获得 +2 筹码', cost: 5, rarity: 'Uncommon', effect: ({ money }) => ({ chips: money * 2 }) },
  { type: 'Joker', name: '血石', description: '打出的红桃花色牌在计分时有 1/2 的概率给予 ×1.5 倍率', cost: 7, rarity: 'Uncommon', effect: ({ scoringCards }) => {
    let xMult = 1;
    scoringCards.filter(c => c.suit === 'Hearts').forEach(() => { if (Math.random() < 0.5) xMult *= 1.5; });
    return { xMult };
  }},
  { type: 'Joker', name: '缟玛瑙', description: '打出的黑桃花色牌在计分时给予 +7 倍率', cost: 7, rarity: 'Uncommon', effect: ({ scoringCards }) => ({ mult: 7 * scoringCards.filter(c => c.suit === 'Spades').length }) },
  { type: 'Joker', name: '提靴带', description: '每持有 $5 这个小丑就获得 +2 倍率', cost: 5, rarity: 'Uncommon', effect: ({ money }) => ({ mult: Math.floor(money / 5) * 2 }) },
  { type: 'Joker', name: '黑板', description: '如果留在手牌中的牌花色都是红桃或方片，则给予 ×3 倍率', cost: 6, rarity: 'Uncommon', effect: ({ hand }) => {
    if (hand.length > 0 && hand.every(c => ['Hearts', 'Diamonds'].includes(c.suit))) return { xMult: 3 };
    return {};
  }},
  { type: 'Joker', name: '杂技演员', description: '每回合的最后 1 次出牌，给予 ×3 倍率', cost: 6, rarity: 'Uncommon', effect: ({ handsRemaining }) => handsRemaining === 1 ? { xMult: 3 } : {} },
  { type: 'Joker', name: '璞玉', description: '打出的梅花花色牌在计分时获得 $1', cost: 7, rarity: 'Uncommon', effect: ({ scoringCards }) => ({ money: scoringCards.filter(c => c.suit === 'Clubs').length }) },
  { type: 'Joker', name: '箭头', description: '打出的方片花色牌在计分时给予 +50 筹码', cost: 7, rarity: 'Uncommon', effect: ({ scoringCards }) => ({ chips: 50 * scoringCards.filter(c => c.suit === 'Diamonds').length }) },
  { type: 'Joker', name: '花盆', description: '如果打出的牌型中包含红桃、方片、黑桃、梅花各 1 张，给予 ×3 倍率', cost: 6, rarity: 'Uncommon', effect: ({ playedCards }) => {
    const suits = new Set(playedCards.map(c => c.suit));
    return suits.size === 4 ? { xMult: 3 } : {};
  }},
  { type: 'Joker', name: '重影', description: '如果打出的牌中包含 1 张计分的红桃和 1 张计分的其他花色，给予 ×2 倍率', cost: 6, rarity: 'Uncommon', effect: ({ scoringCards }) => {
    const hasHeart = scoringCards.some(c => c.suit === 'Hearts');
    const hasOther = scoringCards.some(c => c.suit !== 'Hearts');
    return hasHeart && hasOther ? { xMult: 2 } : {};
  }},
  { type: 'Joker', name: '二重奏', description: '如果打出的牌包含对子，给予 ×2 倍率', cost: 8, rarity: 'Rare', effect: ({ handType }) => ['对子', '两对', '葫芦', '四条'].includes(handType) ? { xMult: 2 } : {} },
  { type: 'Joker', name: '三重奏', description: '如果打出的牌包含三条，给予 ×3 倍率', cost: 8, rarity: 'Rare', effect: ({ handType }) => ['三条', '葫芦', '四条'].includes(handType) ? { xMult: 3 } : {} },
  { type: 'Joker', name: '一家人', description: '如果打出的牌包含四条，给予 ×4 倍率', cost: 8, rarity: 'Rare', effect: ({ handType }) => ['四条'].includes(handType) ? { xMult: 4 } : {} },
  { type: 'Joker', name: '秩序', description: '如果打出的牌包含顺子，给予 ×3 倍率', cost: 8, rarity: 'Rare', effect: ({ handType }) => ['顺子', '同花顺', '皇家同花顺'].includes(handType) ? { xMult: 3 } : {} },
  { type: 'Joker', name: '部落', description: '如果打出的牌包含同花，给予 ×2 倍率', cost: 8, rarity: 'Rare', effect: ({ handType }) => ['同花', '同花顺', '皇家同花顺'].includes(handType) ? { xMult: 2 } : {} },
  { type: 'Joker', name: '棒球卡', description: '每张罕见小丑会给予 ×1.5 倍率', cost: 8, rarity: 'Rare', effect: ({ jokers }) => {
    const uncommonCount = jokers.filter(j => j.rarity === 'Uncommon').length;
    return uncommonCount > 0 ? { xMult: Math.pow(1.5, uncommonCount) } : {};
  }},
  { type: 'Joker', name: '特里布莱', description: '打出的 K 和 Q 在计分时给予 ×2 倍率', cost: 20, rarity: 'Rare', effect: ({ scoringCards }) => {
    const kqCount = scoringCards.filter(c => ['K', 'Q'].includes(c.rank)).length;
    return kqCount > 0 ? { xMult: Math.pow(2, kqCount) } : {};
  }},
];

export const PLANETS: Omit<PlanetData, 'id'>[] = [
  { type: 'Planet', name: '冥王星', description: '升级 高牌 (+10 筹码, +1 倍率)', handType: '高牌', cost: 3 },
  { type: 'Planet', name: '水星', description: '升级 对子 (+15 筹码, +1 倍率)', handType: '对子', cost: 3 },
  { type: 'Planet', name: '天王星', description: '升级 两对 (+20 筹码, +1 倍率)', handType: '两对', cost: 3 },
  { type: 'Planet', name: '金星', description: '升级 三条 (+20 筹码, +2 倍率)', handType: '三条', cost: 3 },
  { type: 'Planet', name: '土星', description: '升级 顺子 (+30 筹码, +2 倍率)', handType: '顺子', cost: 3 },
  { type: 'Planet', name: '木星', description: '升级 同花 (+15 筹码, +2 倍率)', handType: '同花', cost: 3 },
  { type: 'Planet', name: '地球', description: '升级 葫芦 (+25 筹码, +2 倍率)', handType: '葫芦', cost: 3 },
  { type: 'Planet', name: '火星', description: '升级 四条 (+30 筹码, +3 倍率)', handType: '四条', cost: 3 },
  { type: 'Planet', name: '海王星', description: '升级 同花顺 (+40 筹码, +4 倍率)', handType: '同花顺', cost: 3 },
];

export const PLANET_UPGRADES: Record<HandType, { chips: number, mult: number }> = {
  '高牌': { chips: 10, mult: 1 },
  '对子': { chips: 15, mult: 1 },
  '两对': { chips: 20, mult: 1 },
  '三条': { chips: 20, mult: 2 },
  '顺子': { chips: 30, mult: 2 },
  '同花': { chips: 15, mult: 2 },
  '葫芦': { chips: 25, mult: 2 },
  '四条': { chips: 30, mult: 3 },
  '同花顺': { chips: 40, mult: 4 },
  '皇家同花顺': { chips: 40, mult: 4 },
};
