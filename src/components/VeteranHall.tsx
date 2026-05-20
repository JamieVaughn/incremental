import { For } from 'solid-js'
import { UNIT_META, type ArmyAndEconomy, type UnitKey } from '../gameData'

interface VeteranHallProps {
  units: ArmyAndEconomy
}

const orderedUnits: UnitKey[] = ['soldier', 'craftsman', 'merchant']

const VeteranHall = (props: VeteranHallProps) => {
  return (
    <section class="inset-panel veteran-hall">
      <h2>🏰 Hall of Distinguished Veterans</h2>
      <For each={orderedUnits}>
        {(unit) => (
          <article class="hall-column">
            <h3>
              {UNIT_META[unit].emoji} {UNIT_META[unit].label} Legends
            </h3>
            <ul>
              <For each={props.units[unit].legendaryNames}>
                {(name) => <li>⭐ {name}</li>}
              </For>
              <For each={Array.from({ length: Math.max(0, 3 - props.units[unit].legendaryNames.length) })}>
                {() => <li>… awaiting the next champion</li>}
              </For>
            </ul>
          </article>
        )}
      </For>
    </section>
  )
}

export default VeteranHall
