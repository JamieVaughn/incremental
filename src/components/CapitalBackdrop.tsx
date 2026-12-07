import { type JSX } from 'solid-js'

interface CapitalBackdropProps {
  children: JSX.Element
}

const CapitalBackdrop = (props: CapitalBackdropProps) => {
  return (
    <main class="capital-world">
      <header class="title-banner inset-panel">
        <h1>StarCraft Deckbuilder: Local Prototype v1</h1>
        <p>Two-player pass-and-play deckbuilding with public boards and private hands.</p>
      </header>

      <section class="capital-scene">
        <div class="landscape-layer">
          <span class="landmark castle">T</span>
          <span class="landmark docks">Z</span>
          <span class="landmark market">P</span>
          <span class="landmark farms">◆</span>
          <span class="landmark forge">✦</span>
          <span class="landmark barracks">⚔</span>
          <span class="landmark woods">▣</span>
          <span class="landmark mountains">◈</span>
        </div>
        <div class="city-interface">{props.children}</div>
      </section>
    </main>
  )
}

export default CapitalBackdrop
