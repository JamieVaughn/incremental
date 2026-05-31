import { type JSX } from 'solid-js'

interface CapitalBackdropProps {
  children: JSX.Element
}

const CapitalBackdrop = (props: CapitalBackdropProps) => {
  return (
    <main class="capital-world">
      <header class="title-banner inset-panel">
        <h1>👑 Kingdom of Emberfall</h1>
        <p>Lead your high-fantasy capital from humble keep to legendary empire.</p>
      </header>

      <section class="capital-scene">
        <div class="landscape-layer">
          <span class="landmark castle">🏰</span>
          <span class="landmark docks">⚓</span>
          <span class="landmark market">🏘️</span>
          <span class="landmark farms">🌾</span>
          <span class="landmark forge">🔥</span>
          <span class="landmark barracks">🛡️</span>
          <span class="landmark woods">🌲</span>
          <span class="landmark mountains">⛰️</span>
        </div>
        <div class="city-interface">{props.children}</div>
      </section>
    </main>
  )
}

export default CapitalBackdrop
