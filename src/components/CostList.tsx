import { For } from 'solid-js'
import { RESOURCE_META, type ResourceCost, type ResourceKey } from '../gameData'

interface CostListProps {
  cost: ResourceCost
}

const CostList = (props: CostListProps) => {
  const entries = () =>
    (Object.entries(props.cost) as [ResourceKey, number][])
      .filter(([, amount]) => amount > 0)
      .map(([resource, amount]) => `${RESOURCE_META[resource].emoji} ${Math.ceil(amount).toLocaleString()}`)

  return (
    <div class="cost-list">
      <span>Cost:</span>
      <For each={entries()}>{(entry) => <small>{entry}</small>}</For>
    </div>
  )
}

export default CostList
