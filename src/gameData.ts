export type ResourceKey = 'gold' | 'food' | 'timber' | 'iron' | 'renown' | 'spoils'

export type UnitKey = 'soldier' | 'craftsman' | 'merchant'

export type ResourceLedger = Record<ResourceKey, number>

export interface UnitState {
  count: number
  level: number
  xp: number
  veterans: number
  legendaryNames: string[]
}

export type ArmyAndEconomy = Record<UnitKey, UnitState>

export type ResourceCost = Partial<Record<ResourceKey, number>>

export const RESOURCE_ORDER: ResourceKey[] = [
  'gold',
  'food',
  'timber',
  'iron',
  'renown',
  'spoils',
]

export const RESOURCE_META: Record<ResourceKey, { label: string; emoji: string }> = {
  gold: { label: 'Gold', emoji: '🪙' },
  food: { label: 'Food', emoji: '🌾' },
  timber: { label: 'Timber', emoji: '🪵' },
  iron: { label: 'Iron', emoji: '⛓️' },
  renown: { label: 'Renown', emoji: '🏆' },
  spoils: { label: 'Spoils', emoji: '🎒' },
}

export const UNIT_META: Record<UnitKey, { label: string; emoji: string; specialty: string }> = {
  soldier: { label: 'Soldier', emoji: '⚔️', specialty: 'Campaign power & conquest' },
  craftsman: { label: 'Craftsman', emoji: '🛠️', specialty: 'Food, timber, and iron output' },
  merchant: { label: 'Merchant', emoji: '🛒', specialty: 'Gold flow and diplomacy' },
}

export const LEGENDARY_NAMES: Record<UnitKey, string[]> = {
  soldier: [
    'Eric the Red',
    'Boudica of Stormfields',
    'Leonidas Ironwall',
    'Sigrid Bannerbane',
  ],
  craftsman: ['Daedalus Forgeborn', 'Mira Stonehand', 'Tomas Emberwright', 'Ishara Runecrafter'],
  merchant: ['Machiavelli', 'Ibrahim Silkroad', 'Aurelia Coinweaver', 'Cassian the Broker'],
}

export const VETERAN_BONUS_TEXT: Record<UnitKey, string> = {
  soldier: '+12% campaign rewards',
  craftsman: '+10% material production',
  merchant: '+10% trade revenue',
}

export const xpRequirement = (level: number) => 60 + level * 55

export const recruitCost = (unit: UnitKey, currentCount: number): ResourceCost => {
  switch (unit) {
    case 'soldier':
      return { gold: 34 + currentCount * 12, food: 16 + currentCount * 6 }
    case 'craftsman':
      return { gold: 30 + currentCount * 10, timber: 18 + currentCount * 8 }
    case 'merchant':
      return { gold: 44 + currentCount * 13, food: 10 + currentCount * 4 }
  }
}

export const trainingCost = (unit: UnitKey, currentLevel: number): ResourceCost => {
  const nextLevel = currentLevel + 1

  switch (unit) {
    case 'soldier':
      return { gold: nextLevel * 70, iron: nextLevel * 30, food: nextLevel * 22 }
    case 'craftsman':
      return { gold: nextLevel * 62, timber: nextLevel * 34, iron: nextLevel * 18 }
    case 'merchant':
      return {
        gold: nextLevel * 78,
        food: nextLevel * 18,
        renown: Math.max(0, nextLevel - 2) * 5,
      }
  }
}

export const veteranCost = (unit: UnitKey, veteranCount: number): ResourceCost => {
  const tier = veteranCount + 1
  const commonCost: ResourceCost = { gold: 180 * tier, renown: 16 * tier }

  switch (unit) {
    case 'soldier':
      return { ...commonCost, iron: 80 * tier, food: 40 * tier }
    case 'craftsman':
      return { ...commonCost, timber: 85 * tier, iron: 35 * tier }
    case 'merchant':
      return { ...commonCost, food: 60 * tier, spoils: 30 * tier }
  }
}

export const nextLegendaryName = (unit: UnitKey, veteranCount: number): string => {
  const names = LEGENDARY_NAMES[unit]
  return names[veteranCount % names.length]
}
