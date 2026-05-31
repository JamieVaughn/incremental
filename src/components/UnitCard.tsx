import { Show } from 'solid-js'
import CostList from './CostList'
import {
  UNIT_META,
  VETERAN_BONUS_TEXT,
  type ResourceCost,
  type UnitKey,
  type UnitState,
} from '../gameData'

interface UnitCardProps {
  unit: UnitKey
  state: UnitState
  xpNeeded: number
  recruitCost: ResourceCost
  trainingCost: ResourceCost
  veteranCost: ResourceCost
  nextLegendaryName: string
  canRecruit: boolean
  canTrain: boolean
  canPromoteVeteran: boolean
  onRecruit: () => void
  onTrain: () => void
  onPromoteVeteran: () => void
}

const UnitCard = (props: UnitCardProps) => {
  const metadata = UNIT_META[props.unit]
  const veteranReady = () => props.state.level >= 8

  return (
    <article class="inset-panel unit-card">
      <header>
        <h3>
          {metadata.emoji} {metadata.label}s
        </h3>
        <p>{metadata.specialty}</p>
      </header>

      <div class="unit-stats">
        <p>
          Rank: <strong>{props.state.count.toLocaleString()}</strong>
        </p>
        <p>
          Level: <strong>{props.state.level}</strong>
        </p>
        <p>
          Veteran Legends: <strong>{props.state.veterans}</strong>
        </p>
        <p>
          XP: <strong>{Math.floor(props.state.xp).toLocaleString()}</strong> /{' '}
          {props.xpNeeded.toLocaleString()}
        </p>
      </div>

      <div class="card-actions">
        <button type="button" onClick={props.onRecruit} disabled={!props.canRecruit}>
          ➕ Recruit {metadata.label}
        </button>
        <CostList cost={props.recruitCost} />

        <button type="button" onClick={props.onTrain} disabled={!props.canTrain}>
          📘 Train to Level {props.state.level + 1}
        </button>
        <CostList cost={props.trainingCost} />

        <button type="button" onClick={props.onPromoteVeteran} disabled={!props.canPromoteVeteran}>
          🌟 Knight {props.nextLegendaryName}
        </button>
        <CostList cost={props.veteranCost} />
        <small class="bonus-note">{VETERAN_BONUS_TEXT[props.unit]}</small>
        <Show when={!veteranReady()}>
          <small>Reach level 8 before legends can rise.</small>
        </Show>
      </div>
    </article>
  )
}

export default UnitCard
