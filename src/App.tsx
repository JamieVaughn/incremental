import { For, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import './App.css'
import ActionPanel from './components/ActionPanel'
import CapitalBackdrop from './components/CapitalBackdrop'
import ChronicleLog from './components/ChronicleLog'
import ResourceBar from './components/ResourceBar'
import UnitCard from './components/UnitCard'
import VeteranHall from './components/VeteranHall'
import {
  nextLegendaryName,
  recruitCost,
  trainingCost,
  veteranCost,
  xpRequirement,
  type ArmyAndEconomy,
  type ResourceCost,
  type ResourceKey,
  type ResourceLedger,
  type UnitKey,
} from './gameData'

const unitOrder: UnitKey[] = ['soldier', 'craftsman', 'merchant']

const initialResources: ResourceLedger = {
  gold: 140,
  food: 90,
  timber: 70,
  iron: 45,
  renown: 6,
  spoils: 25,
}

const initialUnits: ArmyAndEconomy = {
  soldier: { count: 5, level: 1, xp: 0, veterans: 0, legendaryNames: [] },
  craftsman: { count: 4, level: 1, xp: 0, veterans: 0, legendaryNames: [] },
  merchant: { count: 3, level: 1, xp: 0, veterans: 0, legendaryNames: [] },
}

const round = (amount: number) => Number(amount.toFixed(2))

function App() {
  const [resources, setResources] = createSignal<ResourceLedger>(initialResources)
  const [units, setUnits] = createSignal<ArmyAndEconomy>(initialUnits)
  const [chronicle, setChronicle] = createSignal<string[]>([
    '📯 A new era begins: the Council appoints you as leader and general.',
  ])

  const logEvent = (entry: string) => {
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    setChronicle((prev) => [`${stamp} — ${entry}`, ...prev].slice(0, 8))
  }

  const updateResources = (delta: Partial<Record<ResourceKey, number>>) => {
    setResources((current) => {
      const next = { ...current }

      for (const [resourceKey, change] of Object.entries(delta) as [ResourceKey, number][]) {
        next[resourceKey] = Math.max(0, round(next[resourceKey] + change))
      }

      return next
    })
  }

  const updateUnit = (unit: UnitKey, updater: (state: ArmyAndEconomy[UnitKey]) => ArmyAndEconomy[UnitKey]) => {
    setUnits((current) => ({ ...current, [unit]: updater(current[unit]) }))
  }

  const canAfford = (cost: ResourceCost) =>
    (Object.entries(cost) as [ResourceKey, number][])
      .filter(([, amount]) => amount > 0)
      .every(([resource, amount]) => resources()[resource] >= amount)

  const payCost = (cost: ResourceCost) => {
    const expenses: Partial<Record<ResourceKey, number>> = {}

    for (const [resource, amount] of Object.entries(cost) as [ResourceKey, number][]) {
      expenses[resource] = -amount
    }

    updateResources(expenses)
  }

  const passiveIncome = createMemo(() => {
    const unitState = units()
    const resourceState = resources()
    const craftBonus = 1 + unitState.craftsman.level * 0.18 + unitState.craftsman.veterans * 0.1
    const tradeBonus = 1 + unitState.merchant.level * 0.2 + unitState.merchant.veterans * 0.1
    const armyBonus = 1 + unitState.soldier.level * 0.12 + unitState.soldier.veterans * 0.12
    const faminePenalty = resourceState.food < 10 ? 0.74 : 1

    const foodUpkeep = unitState.soldier.count * 0.32

    return {
      gold: (4 + unitState.merchant.count * 1.08 * tradeBonus + unitState.craftsman.count * 0.18) * faminePenalty,
      food: 3 + unitState.craftsman.count * 0.95 * craftBonus - foodUpkeep,
      timber: 1 + unitState.craftsman.count * 0.62 * craftBonus,
      iron: 0.6 + unitState.craftsman.count * 0.32 * craftBonus,
      renown:
        unitState.soldier.count * 0.04 * armyBonus +
        unitState.merchant.veterans * 0.03 +
        unitState.soldier.veterans * 0.04,
      spoils: unitState.soldier.count * 0.05 * armyBonus,
    }
  })

  const passiveSummary = createMemo(() => {
    const income = passiveIncome()
    return [
      `🪙 +${income.gold.toFixed(2)} Gold`,
      `🌾 ${income.food >= 0 ? '+' : ''}${income.food.toFixed(2)} Food`,
      `🪵 +${income.timber.toFixed(2)} Timber`,
      `⛓️ +${income.iron.toFixed(2)} Iron`,
      `🏆 +${income.renown.toFixed(2)} Renown`,
      `🎒 +${income.spoils.toFixed(2)} Spoils`,
    ]
  })

  const campaignCost = createMemo<ResourceCost>(() => ({
    food: 22 + units().soldier.count * 2,
    iron: 10 + units().soldier.level * 4,
  }))

  const applyPassiveTick = () => {
    const income = passiveIncome()
    updateResources(income)

    setUnits((current) => ({
      soldier: {
        ...current.soldier,
        xp: current.soldier.xp + current.soldier.count * (0.9 + current.soldier.veterans * 0.14),
      },
      craftsman: {
        ...current.craftsman,
        xp: current.craftsman.xp + current.craftsman.count * (0.85 + current.craftsman.veterans * 0.12),
      },
      merchant: {
        ...current.merchant,
        xp: current.merchant.xp + current.merchant.count * (0.8 + current.merchant.veterans * 0.1),
      },
    }))
  }

  const collectTaxes = () => {
    const unitState = units()
    const bonusGold =
      18 +
      unitState.merchant.count * (5 + unitState.merchant.level) +
      unitState.craftsman.count * 2 +
      unitState.merchant.veterans * 9

    updateResources({
      gold: bonusGold,
      renown: 1 + unitState.merchant.veterans * 0.5,
    })

    updateUnit('merchant', (state) => ({ ...state, xp: state.xp + 24 }))
    logEvent(`💰 Tribute caravans arrive: +${Math.floor(bonusGold)} gold to the treasury.`)
  }

  const launchCampaign = () => {
    const cost = campaignCost()
    if (!canAfford(cost)) {
      return
    }

    payCost(cost)

    const soldierState = units().soldier
    const campaignPower =
      soldierState.count * (1 + soldierState.level * 0.24 + soldierState.veterans * 0.22)
    const goldGain = Math.round(campaignPower * 8 + Math.random() * 28)
    const spoilsGain = Math.round(campaignPower * 4 + Math.random() * 12)
    const renownGain = round(campaignPower * 0.34 + soldierState.veterans * 0.6)

    updateResources({ gold: goldGain, spoils: spoilsGain, renown: renownGain })
    updateUnit('soldier', (state) => ({ ...state, xp: state.xp + 35 + state.level * 3 }))

    logEvent(`🐉 Frontier victory! +${goldGain} gold, +${spoilsGain} spoils, +${renownGain} renown.`)
  }

  const recruit = (unit: UnitKey) => {
    const cost = recruitCost(unit, units()[unit].count)
    if (!canAfford(cost)) {
      return
    }

    payCost(cost)
    updateUnit(unit, (state) => ({ ...state, count: state.count + 1 }))
    logEvent(`🪖 A new ${unit} swears loyalty in Emberfall.`)
  }

  const train = (unit: UnitKey) => {
    const state = units()[unit]
    const cost = trainingCost(unit, state.level)
    const neededXp = xpRequirement(state.level)

    if (!canAfford(cost) || state.xp < neededXp) {
      return
    }

    payCost(cost)
    updateUnit(unit, (current) => ({
      ...current,
      level: current.level + 1,
      xp: current.xp - neededXp,
    }))

    logEvent(`📘 ${unit.charAt(0).toUpperCase() + unit.slice(1)} corps advances to level ${state.level + 1}.`)
  }

  const promoteVeteran = (unit: UnitKey) => {
    const state = units()[unit]
    if (state.level < 8 || state.count <= state.veterans) {
      return
    }

    const cost = veteranCost(unit, state.veterans)
    if (!canAfford(cost)) {
      return
    }

    const legend = nextLegendaryName(unit, state.veterans)
    payCost(cost)

    updateUnit(unit, (current) => ({
      ...current,
      veterans: current.veterans + 1,
      legendaryNames: [...current.legendaryNames, legend],
    }))

    logEvent(`⭐ ${legend} rises as a distinguished veteran of the ${unit} order.`)
  }

  onMount(() => {
    const timer = setInterval(applyPassiveTick, 1000)
    onCleanup(() => clearInterval(timer))
  })

  return (
    <CapitalBackdrop>
      <ResourceBar resources={resources()} />

      <div class="city-grid">
        <ActionPanel
          onCollectTaxes={collectTaxes}
          onLaunchCampaign={launchCampaign}
          canLaunchCampaign={canAfford(campaignCost())}
          campaignCost={campaignCost()}
          passiveSummary={passiveSummary()}
        />

        <For each={unitOrder}>
          {(unit) => {
            const state = units()[unit]
            const recruitPrice = recruitCost(unit, state.count)
            const trainPrice = trainingCost(unit, state.level)
            const veteranPrice = veteranCost(unit, state.veterans)
            const xpNeeded = xpRequirement(state.level)

            return (
              <UnitCard
                unit={unit}
                state={state}
                xpNeeded={xpNeeded}
                recruitCost={recruitPrice}
                trainingCost={trainPrice}
                veteranCost={veteranPrice}
                nextLegendaryName={nextLegendaryName(unit, state.veterans)}
                canRecruit={canAfford(recruitPrice)}
                canTrain={canAfford(trainPrice) && state.xp >= xpNeeded}
                canPromoteVeteran={
                  state.level >= 8 && state.count > state.veterans && canAfford(veteranPrice)
                }
                onRecruit={() => recruit(unit)}
                onTrain={() => train(unit)}
                onPromoteVeteran={() => promoteVeteran(unit)}
              />
            )
          }}
        </For>

        <VeteranHall units={units()} />
        <ChronicleLog entries={chronicle()} />
      </div>
    </CapitalBackdrop>
  )
}

export default App
