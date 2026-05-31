import CostList from './CostList'
import { type ResourceCost } from '../gameData'

interface ActionPanelProps {
  onCollectTaxes: () => void
  onLaunchCampaign: () => void
  canLaunchCampaign: boolean
  campaignCost: ResourceCost
  passiveSummary: string[]
}

const ActionPanel = (props: ActionPanelProps) => {
  return (
    <section class="inset-panel action-panel">
      <h2>🗺️ Royal Command</h2>
      <div class="action-buttons">
        <button type="button" onClick={props.onCollectTaxes}>
          🏛️ Collect Taxes
        </button>
        <button type="button" onClick={props.onLaunchCampaign} disabled={!props.canLaunchCampaign}>
          🐉 Launch Frontier Campaign
        </button>
      </div>
      <CostList cost={props.campaignCost} />

      <div class="passive-block">
        <h3>⏳ Per-Second Income</h3>
        <ul>
          {props.passiveSummary.map((line) => (
            <li>{line}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default ActionPanel
