export type ResourceKey = 'minerals' | 'vespene'
export type FactionKey = 'terran' | 'zerg' | 'protoss'
export type CardType = 'worker' | 'site' | 'unit' | 'building' | 'research'
export type Keyword = 'Flying' | 'Massive' | 'Splash 2' | 'Splash 3' | 'Anti-air'
export type ResourceLedger = Record<ResourceKey, number>
export type ResourceCost = Partial<Record<ResourceKey, number>>

export interface CombatStats {
  attack: number
  armor: number
  health: number
  supply: number
}

export interface SiteProfile {
  resource: ResourceKey
  yield: number
  harvests: number
  rare?: boolean
}

export interface CardDefinition {
  id: string
  name: string
  faction: FactionKey
  type: CardType
  tier: 'starter' | 'market'
  cost: ResourceCost
  text: string
  stats?: CombatStats
  site?: SiteProfile
  keywords?: Keyword[]
  providesBuilding?: string
  requiresBuilding?: string
  providesResearch?: string
  requiresResearch?: string
  supplyCapBonus?: number
  unique?: boolean
}

export interface BoardCard {
  instanceId: string
  cardId: string
  wounds: number
  harvestsRemaining?: number
  disabled?: boolean
  committedToSiteId?: string
}

export interface PlayerState {
  id: 0 | 1
  label: string
  faction: FactionKey
  life: number
  resources: ResourceLedger
  deck: string[]
  hand: string[]
  discard: string[]
  marketDeck: string[]
  marketRow: string[]
  marketDiscard: string[]
  board: BoardCard[]
}

export interface CombatAssignment {
  attackerId: string
  blockerId?: string
  targetKind?: 'life' | 'unit' | 'worker' | 'building' | 'site'
  targetId?: string
}

export type GamePhase =
  | 'setup'
  | 'production'
  | 'combat-setup'
  | 'combat-results'
  | 'cleanup'
  | 'game-over'

export interface GameState {
  phase: GamePhase
  round: number
  activePlayer: 0 | 1
  initiativePlayer: 0 | 1
  players: [PlayerState, PlayerState]
  combat: [CombatAssignment[], CombatAssignment[]]
  log: string[]
  winner?: 0 | 1
}

export const RESOURCE_ORDER: ResourceKey[] = ['minerals', 'vespene']

export const RESOURCE_META: Record<ResourceKey, { label: string; emoji: string }> = {
  minerals: { label: 'Minerals', emoji: '◆' },
  vespene: { label: 'Vespene', emoji: '✦' },
}

export const FACTION_META: Record<FactionKey, { label: string; emblem: string; style: string }> = {
  terran: { label: 'Terran', emblem: 'T', style: 'Flexible troops, repairable machines, strong air' },
  zerg: { label: 'Zerg', emblem: 'Z', style: 'Efficient bodies, regeneration, swarm pressure' },
  protoss: { label: 'Protoss', emblem: 'P', style: 'Costly elite units, armor, precise power' },
}

const mineralSite = (faction: FactionKey): CardDefinition => ({
  id: `${faction}-mineral-field`,
  name: 'Mineral Field',
  faction,
  type: 'site',
  tier: 'starter',
  cost: {},
  site: { resource: 'minerals', yield: 1, harvests: 4 },
  text: 'Commit up to 2 workers. Each committed worker gains 1 Mineral at upkeep.',
})

const geyser = (faction: FactionKey): CardDefinition => ({
  id: `${faction}-vespene-geyser`,
  name: 'Vespene Geyser',
  faction,
  type: 'site',
  tier: 'starter',
  cost: {},
  site: { resource: 'vespene', yield: 1, harvests: 4 },
  text: 'Commit up to 2 workers. Each committed worker gains 1 Vespene at upkeep.',
})

const CARD_LIST: CardDefinition[] = [
  mineralSite('terran'),
  geyser('terran'),
  mineralSite('zerg'),
  geyser('zerg'),
  mineralSite('protoss'),
  geyser('protoss'),
  {
    id: 'terran-scv',
    name: 'SCV',
    faction: 'terran',
    type: 'worker',
    tier: 'starter',
    cost: { minerals: 1 },
    stats: { attack: 1, armor: 0, health: 2, supply: 1 },
    text: 'Worker. Commit to sites for resources. Can absorb attacks after combat blockers resolve.',
  },
  {
    id: 'terran-marine',
    name: 'Marine',
    faction: 'terran',
    type: 'unit',
    tier: 'starter',
    cost: { minerals: 2 },
    stats: { attack: 3, armor: 0, health: 3, supply: 1 },
    text: 'Efficient ranged infantry.',
  },
  {
    id: 'terran-hellion',
    name: 'Hellion',
    faction: 'terran',
    type: 'unit',
    tier: 'starter',
    cost: { minerals: 2 },
    stats: { attack: 2, armor: 0, health: 4, supply: 2 },
    keywords: ['Splash 2'],
    text: 'Splash 2. Deals 1 splash wound to up to 2 enemy units in the wave.',
  },
  {
    id: 'terran-barracks',
    name: 'Barracks',
    faction: 'terran',
    type: 'building',
    tier: 'starter',
    cost: { minerals: 2 },
    stats: { attack: 0, armor: 1, health: 7, supply: 0 },
    providesBuilding: 'Barracks',
    text: 'Basic production building. Starter copies disable instead of being destroyed.',
  },
  {
    id: 'terran-stimpack',
    name: 'Stimpack Research',
    faction: 'terran',
    type: 'research',
    tier: 'starter',
    cost: { minerals: 1, vespene: 1 },
    providesResearch: 'Stimpack',
    text: 'Research gate for elite Terran infantry.',
  },
  {
    id: 'terran-supply-depot',
    name: 'Supply Depot',
    faction: 'terran',
    type: 'building',
    tier: 'market',
    cost: { minerals: 2 },
    stats: { attack: 0, armor: 1, health: 5, supply: 0 },
    supplyCapBonus: 4,
    text: '+4 supply cap.',
  },
  {
    id: 'terran-marauder',
    name: 'Marauder',
    faction: 'terran',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 3, vespene: 1 },
    stats: { attack: 4, armor: 1, health: 5, supply: 2 },
    requiresBuilding: 'Barracks',
    requiresResearch: 'Stimpack',
    text: 'Durable heavy infantry. Requires Barracks and Stimpack.',
  },
  {
    id: 'terran-siege-tank',
    name: 'Siege Tank',
    faction: 'terran',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 4, vespene: 2 },
    stats: { attack: 5, armor: 2, health: 7, supply: 3 },
    keywords: ['Splash 2'],
    requiresBuilding: 'Factory',
    text: 'Splash 2. Requires Factory.',
  },
  {
    id: 'terran-factory',
    name: 'Factory',
    faction: 'terran',
    type: 'building',
    tier: 'market',
    cost: { minerals: 3, vespene: 1 },
    stats: { attack: 0, armor: 1, health: 8, supply: 0 },
    providesBuilding: 'Factory',
    text: 'Unlocks Terran vehicles.',
  },
  {
    id: 'terran-starport',
    name: 'Starport',
    faction: 'terran',
    type: 'building',
    tier: 'market',
    cost: { minerals: 3, vespene: 2 },
    stats: { attack: 0, armor: 1, health: 8, supply: 0 },
    providesBuilding: 'Starport',
    text: 'Unlocks Terran air units.',
  },
  {
    id: 'terran-battlecruiser',
    name: 'Battlecruiser',
    faction: 'terran',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 6, vespene: 4 },
    stats: { attack: 7, armor: 2, health: 11, supply: 6 },
    keywords: ['Flying', 'Massive'],
    requiresBuilding: 'Starport',
    text: 'Flying, Massive capital finisher.',
  },
  {
    id: 'zerg-drone',
    name: 'Drone',
    faction: 'zerg',
    type: 'worker',
    tier: 'starter',
    cost: { minerals: 1 },
    stats: { attack: 1, armor: 0, health: 2, supply: 1 },
    text: 'Worker. Commit to sites for resources.',
  },
  {
    id: 'zerg-zergling',
    name: 'Zergling',
    faction: 'zerg',
    type: 'unit',
    tier: 'starter',
    cost: { minerals: 1 },
    stats: { attack: 2, armor: 0, health: 2, supply: 1 },
    text: 'Cheap swarm attacker.',
  },
  {
    id: 'zerg-roach',
    name: 'Roach',
    faction: 'zerg',
    type: 'unit',
    tier: 'starter',
    cost: { minerals: 2, vespene: 1 },
    stats: { attack: 3, armor: 1, health: 5, supply: 2 },
    text: 'Durable low-tech body.',
  },
  {
    id: 'zerg-hatchery',
    name: 'Hatchery',
    faction: 'zerg',
    type: 'building',
    tier: 'starter',
    cost: { minerals: 2 },
    stats: { attack: 0, armor: 1, health: 8, supply: 0 },
    providesBuilding: 'Hatchery',
    text: 'Basic production building. Starter copies disable instead of being destroyed.',
  },
  {
    id: 'zerg-metabolic-boost',
    name: 'Metabolic Boost',
    faction: 'zerg',
    type: 'research',
    tier: 'starter',
    cost: { minerals: 1, vespene: 1 },
    providesResearch: 'Metabolic Boost',
    text: 'Research gate for advanced swarm units.',
  },
  {
    id: 'zerg-rich-mineral',
    name: 'Rich Mineral Cluster',
    faction: 'zerg',
    type: 'site',
    tier: 'market',
    cost: { minerals: 1 },
    site: { resource: 'minerals', yield: 2, harvests: 3, rare: true },
    text: 'Rare site. Double Mineral yield, 3 harvests.',
  },
  {
    id: 'zerg-spawning-pool',
    name: 'Spawning Pool',
    faction: 'zerg',
    type: 'building',
    tier: 'market',
    cost: { minerals: 3 },
    stats: { attack: 0, armor: 1, health: 7, supply: 0 },
    providesBuilding: 'Spawning Pool',
    supplyCapBonus: 2,
    text: '+2 supply cap and unlocks Hydralisks.',
  },
  {
    id: 'zerg-hydralisk',
    name: 'Hydralisk',
    faction: 'zerg',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 3, vespene: 2 },
    stats: { attack: 4, armor: 0, health: 4, supply: 2 },
    keywords: ['Anti-air'],
    requiresBuilding: 'Spawning Pool',
    text: 'Anti-air skirmisher.',
  },
  {
    id: 'zerg-mutalisk',
    name: 'Mutalisk',
    faction: 'zerg',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 3, vespene: 2 },
    stats: { attack: 3, armor: 0, health: 5, supply: 2 },
    keywords: ['Flying', 'Splash 2'],
    requiresResearch: 'Metabolic Boost',
    text: 'Flying, Splash 2.',
  },
  {
    id: 'zerg-ultralisk',
    name: 'Ultralisk',
    faction: 'zerg',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 6, vespene: 3 },
    stats: { attack: 6, armor: 2, health: 11, supply: 5 },
    keywords: ['Massive'],
    requiresBuilding: 'Spawning Pool',
    text: 'Massive ground finisher.',
  },
  {
    id: 'zerg-brood-lord',
    name: 'Brood Lord',
    faction: 'zerg',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 6, vespene: 4 },
    stats: { attack: 6, armor: 1, health: 9, supply: 5 },
    keywords: ['Flying', 'Massive'],
    requiresBuilding: 'Spawning Pool',
    text: 'Flying, Massive siege finisher.',
  },
  {
    id: 'protoss-probe',
    name: 'Probe',
    faction: 'protoss',
    type: 'worker',
    tier: 'starter',
    cost: { minerals: 1 },
    stats: { attack: 1, armor: 0, health: 2, supply: 1 },
    text: 'Worker. Commit to sites for resources.',
  },
  {
    id: 'protoss-zealot',
    name: 'Zealot',
    faction: 'protoss',
    type: 'unit',
    tier: 'starter',
    cost: { minerals: 2 },
    stats: { attack: 3, armor: 1, health: 5, supply: 2 },
    text: 'Durable basic warrior.',
  },
  {
    id: 'protoss-stalker',
    name: 'Stalker',
    faction: 'protoss',
    type: 'unit',
    tier: 'starter',
    cost: { minerals: 2, vespene: 1 },
    stats: { attack: 3, armor: 1, health: 4, supply: 2 },
    keywords: ['Anti-air'],
    text: 'Flexible anti-air attacker.',
  },
  {
    id: 'protoss-gateway',
    name: 'Gateway',
    faction: 'protoss',
    type: 'building',
    tier: 'starter',
    cost: { minerals: 2 },
    stats: { attack: 0, armor: 1, health: 8, supply: 0 },
    providesBuilding: 'Gateway',
    text: 'Basic production building. Starter copies disable instead of being destroyed.',
  },
  {
    id: 'protoss-warp-tech',
    name: 'Warp Tech',
    faction: 'protoss',
    type: 'research',
    tier: 'starter',
    cost: { minerals: 1, vespene: 1 },
    providesResearch: 'Warp Tech',
    text: 'Research gate for elite Protoss units.',
  },
  {
    id: 'protoss-pylon',
    name: 'Pylon',
    faction: 'protoss',
    type: 'building',
    tier: 'market',
    cost: { minerals: 2 },
    stats: { attack: 0, armor: 1, health: 5, supply: 0 },
    supplyCapBonus: 4,
    text: '+4 supply cap.',
  },
  {
    id: 'protoss-robotics-facility',
    name: 'Robotics Facility',
    faction: 'protoss',
    type: 'building',
    tier: 'market',
    cost: { minerals: 3, vespene: 2 },
    stats: { attack: 0, armor: 1, health: 8, supply: 0 },
    providesBuilding: 'Robotics Facility',
    text: 'Unlocks Immortals.',
  },
  {
    id: 'protoss-immortal',
    name: 'Immortal',
    faction: 'protoss',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 4, vespene: 2 },
    stats: { attack: 5, armor: 2, health: 7, supply: 3 },
    requiresBuilding: 'Robotics Facility',
    text: 'Armored anti-heavy specialist.',
  },
  {
    id: 'protoss-high-templar',
    name: 'High Templar',
    faction: 'protoss',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 2, vespene: 3 },
    stats: { attack: 2, armor: 0, health: 4, supply: 2 },
    keywords: ['Splash 3'],
    requiresResearch: 'Warp Tech',
    text: 'Splash 3 spellcaster.',
  },
  {
    id: 'protoss-archon',
    name: 'Archon',
    faction: 'protoss',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 5, vespene: 3 },
    stats: { attack: 6, armor: 1, health: 9, supply: 4 },
    keywords: ['Splash 2'],
    requiresResearch: 'Warp Tech',
    text: 'High-damage splash bruiser.',
  },
  {
    id: 'protoss-carrier',
    name: 'Carrier',
    faction: 'protoss',
    type: 'unit',
    tier: 'market',
    cost: { minerals: 6, vespene: 4 },
    stats: { attack: 7, armor: 2, health: 11, supply: 6 },
    keywords: ['Flying', 'Massive'],
    requiresBuilding: 'Robotics Facility',
    text: 'Flying, Massive capital finisher.',
  },
]

export const CARDS: Record<string, CardDefinition> = CARD_LIST.reduce<Record<string, CardDefinition>>((cards, card) => {
  cards[card.id] = card
  return cards
}, {})

export const STARTER_DECKS: Record<FactionKey, string[]> = {
  terran: [
    'terran-scv',
    'terran-scv',
    'terran-mineral-field',
    'terran-mineral-field',
    'terran-mineral-field',
    'terran-vespene-geyser',
    'terran-marine',
    'terran-hellion',
    'terran-barracks',
    'terran-stimpack',
  ],
  zerg: [
    'zerg-drone',
    'zerg-drone',
    'zerg-mineral-field',
    'zerg-mineral-field',
    'zerg-mineral-field',
    'zerg-vespene-geyser',
    'zerg-zergling',
    'zerg-roach',
    'zerg-hatchery',
    'zerg-metabolic-boost',
  ],
  protoss: [
    'protoss-probe',
    'protoss-probe',
    'protoss-mineral-field',
    'protoss-mineral-field',
    'protoss-mineral-field',
    'protoss-vespene-geyser',
    'protoss-zealot',
    'protoss-stalker',
    'protoss-gateway',
    'protoss-warp-tech',
  ],
}

export const MARKET_DECKS: Record<FactionKey, string[]> = {
  terran: [
    'terran-supply-depot',
    'terran-factory',
    'terran-marauder',
    'terran-starport',
    'terran-siege-tank',
    'terran-battlecruiser',
    'terran-supply-depot',
    'terran-marauder',
    'terran-siege-tank',
    'terran-battlecruiser',
  ],
  zerg: [
    'zerg-rich-mineral',
    'zerg-spawning-pool',
    'zerg-hydralisk',
    'zerg-mutalisk',
    'zerg-ultralisk',
    'zerg-brood-lord',
    'zerg-rich-mineral',
    'zerg-hydralisk',
    'zerg-mutalisk',
    'zerg-ultralisk',
  ],
  protoss: [
    'protoss-pylon',
    'protoss-robotics-facility',
    'protoss-immortal',
    'protoss-high-templar',
    'protoss-archon',
    'protoss-carrier',
    'protoss-pylon',
    'protoss-immortal',
    'protoss-high-templar',
    'protoss-carrier',
  ],
}

export const card = (cardId: string) => CARDS[cardId]

export const hasKeyword = (definition: CardDefinition, keyword: Keyword) =>
  definition.keywords?.includes(keyword) ?? false

export const canPay = (resources: ResourceLedger, cost: ResourceCost) =>
  RESOURCE_ORDER.every((resource) => resources[resource] >= (cost[resource] ?? 0))

export const pay = (resources: ResourceLedger, cost: ResourceCost): ResourceLedger => ({
  minerals: resources.minerals - (cost.minerals ?? 0),
  vespene: resources.vespene - (cost.vespene ?? 0),
})

export const addResources = (resources: ResourceLedger, delta: ResourceCost): ResourceLedger => ({
  minerals: Math.max(0, resources.minerals + (delta.minerals ?? 0)),
  vespene: Math.max(0, resources.vespene + (delta.vespene ?? 0)),
})

export const shuffle = <T>(items: T[]) => {
  const shuffled = [...items]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const current = shuffled[index]
    shuffled[index] = shuffled[swapIndex]
    shuffled[swapIndex] = current
  }
  return shuffled
}

export const makeInstance = (cardId: string): BoardCard => ({
  instanceId: `${cardId}-${Math.random().toString(36).slice(2, 8)}`,
  cardId,
  wounds: 0,
  harvestsRemaining: card(cardId).site?.harvests,
})

export const createPlayer = (id: 0 | 1, faction: FactionKey): PlayerState => {
  const workerId = `${faction}-${faction === 'terran' ? 'scv' : faction === 'zerg' ? 'drone' : 'probe'}`
  const buildingId =
    faction === 'terran' ? 'terran-barracks' : faction === 'zerg' ? 'zerg-hatchery' : 'protoss-gateway'
  const marketDeck = shuffle(MARKET_DECKS[faction])

  return {
    id,
    label: `Player ${id + 1}`,
    faction,
    life: 30,
    resources: { minerals: 2, vespene: 0 },
    deck: shuffle(STARTER_DECKS[faction]),
    hand: [],
    discard: [],
    marketDeck: marketDeck.slice(6),
    marketRow: marketDeck.slice(0, 6),
    marketDiscard: [],
    board: [makeInstance(workerId), makeInstance(workerId), makeInstance(buildingId)],
  }
}

export const createGame = (firstFaction: FactionKey, secondFaction: FactionKey): GameState => ({
  phase: 'production',
  round: 1,
  activePlayer: 0,
  initiativePlayer: Math.random() > 0.5 ? 1 : 0,
  players: [drawCards(createPlayer(0, firstFaction), 5), drawCards(createPlayer(1, secondFaction), 5)],
  combat: [[], []],
  log: ['Round 1 begins. Each player drew 5 cards. Production starts with Player 1.'],
})

export const drawCards = (player: PlayerState, amount: number): PlayerState => {
  let deck = [...player.deck]
  let discard = [...player.discard]
  const hand = [...player.hand]

  for (let draw = 0; draw < amount; draw += 1) {
    if (deck.length === 0 && discard.length > 0) {
      deck = shuffle(discard)
      discard = []
    }

    const topCard = deck[0]
    if (!topCard) {
      break
    }

    hand.push(topCard)
    deck = deck.slice(1)
  }

  return { ...player, deck, discard, hand }
}

export const supplyUsed = (player: PlayerState) =>
  player.board.reduce((total, boardCard) => {
    const definition = card(boardCard.cardId)
    return total + (definition.stats?.supply ?? 0)
  }, 0)

export const supplyCap = (player: PlayerState) =>
  player.board.reduce((total, boardCard) => total + (card(boardCard.cardId).supplyCapBonus ?? 0), 10)

export const hasBuilding = (player: PlayerState, building: string) =>
  player.board.some((boardCard) => !boardCard.disabled && card(boardCard.cardId).providesBuilding === building)

export const hasResearch = (player: PlayerState, research: string) =>
  player.board.some((boardCard) => card(boardCard.cardId).providesResearch === research)

export const isCombatUnit = (boardCard: BoardCard) => card(boardCard.cardId).type === 'unit'
export const isWorker = (boardCard: BoardCard) => card(boardCard.cardId).type === 'worker'
export const isSite = (boardCard: BoardCard) => card(boardCard.cardId).type === 'site'

export const canDeploy = (player: PlayerState, cardId: string) => {
  const definition = card(cardId)
  const used = supplyUsed(player)
  const cap = supplyCap(player)
  const addsSupply = definition.type === 'unit' || definition.type === 'worker'

  if (!canPay(player.resources, definition.cost)) {
    return { ok: false, reason: 'insufficient resources' }
  }

  if (definition.requiresBuilding && !hasBuilding(player, definition.requiresBuilding)) {
    return { ok: false, reason: `requires ${definition.requiresBuilding}` }
  }

  if (definition.requiresResearch && !hasResearch(player, definition.requiresResearch)) {
    return { ok: false, reason: `requires ${definition.requiresResearch}` }
  }

  if (definition.unique && player.board.some((boardCard) => boardCard.cardId === definition.id)) {
    return { ok: false, reason: 'unique copy already deployed' }
  }

  if (addsSupply && used + (definition.stats?.supply ?? 0) > cap) {
    return { ok: false, reason: 'over supply cap' }
  }

  return { ok: true, reason: 'ready' }
}

export const combatDamage = (attack: number, armor: number) => {
  if (attack <= 0) {
    return 0
  }
  return Math.max(1, attack - armor)
}

export const formatCost = (cost: ResourceCost) =>
  RESOURCE_ORDER.filter((resource) => (cost[resource] ?? 0) > 0)
    .map((resource) => `${RESOURCE_META[resource].emoji} ${cost[resource]}`)
    .join(' / ') || 'Free'

// Compatibility exports for legacy components kept in the source tree.
export type UnitKey = 'soldier' | 'craftsman' | 'merchant'
export interface UnitState {
  count: number
  level: number
  xp: number
  veterans: number
  legendaryNames: string[]
}
export type ArmyAndEconomy = Record<UnitKey, UnitState>
export const UNIT_META: Record<UnitKey, { label: string; emoji: string; specialty: string }> = {
  soldier: { label: 'Soldier', emoji: '⚔', specialty: 'Campaign power' },
  craftsman: { label: 'Craftsman', emoji: '⚒', specialty: 'Production' },
  merchant: { label: 'Merchant', emoji: '$', specialty: 'Trade' },
}
export const VETERAN_BONUS_TEXT: Record<UnitKey, string> = {
  soldier: '+12% campaign rewards',
  craftsman: '+10% material production',
  merchant: '+10% trade revenue',
}
export const xpRequirement = (level: number) => 60 + level * 55
export const recruitCost = (_unit: UnitKey, currentCount: number): ResourceCost => ({ minerals: currentCount + 1 })
export const trainingCost = (_unit: UnitKey, currentLevel: number): ResourceCost => ({ vespene: currentLevel })
export const veteranCost = (_unit: UnitKey, veteranCount: number): ResourceCost => ({ minerals: 3 + veteranCount })
export const nextLegendaryName = (unit: UnitKey, veteranCount: number): string =>
  `${UNIT_META[unit].label} Veteran ${veteranCount + 1}`
