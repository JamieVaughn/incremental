import { For } from 'solid-js'

interface ChronicleLogProps {
  entries: string[]
}

const ChronicleLog = (props: ChronicleLogProps) => {
  return (
    <section class="inset-panel chronicle">
      <h2>📜 Royal Chronicle</h2>
      <ul>
        <For each={props.entries}>{(entry) => <li>{entry}</li>}</For>
      </ul>
    </section>
  )
}

export default ChronicleLog
