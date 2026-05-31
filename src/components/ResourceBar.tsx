import { For } from 'solid-js'
import { RESOURCE_META, RESOURCE_ORDER, type ResourceLedger } from '../gameData'

interface ResourceBarProps {
  resources: ResourceLedger
}

const ResourceBar = (props: ResourceBarProps) => {
  return (
    <section class="inset-panel resource-bar">
      <h2>👑 Imperial Treasury</h2>
      <div class="resource-grid">
        <For each={RESOURCE_ORDER}>
          {(resourceKey) => (
            <div class="resource-pill">
              <span>{RESOURCE_META[resourceKey].emoji}</span>
              <div>
                <p>{RESOURCE_META[resourceKey].label}</p>
                <strong>{Math.floor(props.resources[resourceKey]).toLocaleString()}</strong>
              </div>
            </div>
          )}
        </For>
      </div>
    </section>
  )
}

export default ResourceBar
