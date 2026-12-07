import { For, Show, createMemo, createSignal } from 'solid-js'
import './App.css'
import CapitalBackdrop from './components/CapitalBackdrop'
import ChronicleLog from './components/ChronicleLog'
import ResourceBar from './components/ResourceBar'
import {
  CARDS,
  FACTION_META,
  addResources,
  canDeploy,
  canPay,
  card,
  combatDamage,
  createGame,
  drawCards,
  formatCost,
  hasKeyword,
  isCombatUnit,
  isSite,
  isWorker,
  makeInstance,
  pay,
  supplyCap,
  supplyUsed,
  type BoardCard,
  type CombatAssignment,
  type FactionKey,
  type GameState,
  type PlayerState,
} from './gameData'

const factions: FactionKey[] = ['terran', 'zerg', 'protoss']

function App() {
  const [firstFaction, setFirstFaction] = createSignal<FactionKey>('terran')
  const [secondFaction, setSecondFaction] = createSignal<FactionKey>('zerg')
  const [game, setGame] = createSignal<GameState>()
  const [privacyGate, setPrivacyGate] = createSignal(true)
  const [combatStep, setCombatStep] = createSignal(0)

  const activePlayer = createMemo(() => game()?.players[game()?.activePlayer ?? 0])
  const inactivePlayer = createMemo(() => game()?.players[game()?.activePlayer === 0 ? 1 : 0])

  const pushLog = (state: GameState, entry: string): GameState => ({
    ...state,
    log: [entry, ...state.log].slice(0, 16),
  })

  const updatePlayer = (state: GameState, playerId: 0 | 1, updater: (player: PlayerState) => PlayerState) => {
    const players = [...state.players] as [PlayerState, PlayerState]
    players[playerId] = updater(players[playerId])
    return { ...state, players }
  }

  const startGame = () => {
    setGame(createGame(firstFaction(), secondFaction()))
    setPrivacyGate(true)
    setCombatStep(0)
  }

  const withGame = (updater: (state: GameState) => GameState) => {
    setGame((current) => (current ? updater(current) : current))
  }

  const removeFromHand = (player: PlayerState, handIndex: number) => ({
    cardId: player.hand[handIndex],
    hand: player.hand.filter((_, index) => index !== handIndex),
  })

  const playFromHand = (handIndex: number) => {
    withGame((state) => {
      const playerId = state.activePlayer
      let next = updatePlayer(state, playerId, (player) => {
        const { cardId, hand } = removeFromHand(player, handIndex)
        const check = canDeploy(player, cardId)
        if (!check.ok) {
          return player
        }

        return {
          ...player,
          hand,
          resources: pay(player.resources, card(cardId).cost),
          board: [...player.board, makeInstance(cardId)],
        }
      })

      const playedCard = state.players[playerId].hand[handIndex]
      const check = canDeploy(state.players[playerId], playedCard)
      next = pushLog(
        next,
        check.ok
          ? `${state.players[playerId].label} deployed ${card(playedCard).name}.`
          : `${state.players[playerId].label} cannot deploy ${card(playedCard).name}: ${check.reason}.`,
      )
      return next
    })
  }

  const discardHandCard = (handIndex: number) => {
    withGame((state) => {
      const playerId = state.activePlayer
      const discarded = state.players[playerId].hand[handIndex]
      return pushLog(
        updatePlayer(state, playerId, (player) => {
          const { cardId, hand } = removeFromHand(player, handIndex)
          return { ...player, hand, discard: [...player.discard, cardId] }
        }),
        `${state.players[playerId].label} discarded ${card(discarded).name}.`,
      )
    })
  }

  const refillMarket = (marketRow: string[], marketDeck: string[]) => {
    const nextRow = [...marketRow]
    const nextDeck = [...marketDeck]

    while (nextRow.length < 6 && nextDeck.length > 0) {
      const nextCard = nextDeck.shift()
      if (nextCard) {
        nextRow.push(nextCard)
      }
    }

    return { nextRow, nextDeck }
  }

  const buyMarketCard = (slot: number, deployNow: boolean) => {
    withGame((state) => {
      const playerId = state.activePlayer
      const player = state.players[playerId]
      const cardId = player.marketRow[slot]
      const definition = card(cardId)

      if (!canPay(player.resources, definition.cost)) {
        return pushLog(state, `${player.label} cannot afford ${definition.name}.`)
      }

      const deployment = canDeploy(player, cardId)
      const shouldDeploy = deployNow && deployment.ok
      const marketRow = player.marketRow.filter((_, index) => index !== slot)
      const { nextRow, nextDeck } = refillMarket(marketRow, player.marketDeck)

      const next = updatePlayer(state, playerId, (current) => ({
        ...current,
        resources: pay(current.resources, definition.cost),
        marketRow: nextRow,
        marketDeck: nextDeck,
        board: shouldDeploy ? [...current.board, makeInstance(cardId)] : current.board,
        deck: shouldDeploy ? current.deck : [...current.deck, cardId],
      }))

      const destination = shouldDeploy ? 'deployed immediately' : 'acquired to the bottom of the deck'
      const reason = deployNow && !deployment.ok ? ` (${deployment.reason})` : ''
      return pushLog(next, `${player.label} bought ${definition.name}: ${destination}${reason}.`)
    })
  }

  const recycleMarketCard = (slot: number) => {
    withGame((state) => {
      const playerId = state.activePlayer
      const player = state.players[playerId]
      const recycled = player.marketRow[slot]
      const marketRow = player.marketRow.filter((_, index) => index !== slot)
      const { nextRow, nextDeck } = refillMarket(marketRow, player.marketDeck)

      return pushLog(
        updatePlayer(state, playerId, (current) => ({
          ...current,
          resources: addResources(current.resources, { minerals: 1 }),
          marketRow: nextRow,
          marketDeck: nextDeck,
          marketDiscard: [...current.marketDiscard, recycled],
        })),
        `${player.label} recycled ${card(recycled).name} from the market for 1 Mineral.`,
      )
    })
  }

  const commitWorker = (siteId: string) => {
    withGame((state) => {
      const playerId = state.activePlayer
      const player = state.players[playerId]
      const workersAtSite = player.board.filter((boardCard) => boardCard.committedToSiteId === siteId).length
      const readyWorker = player.board.find((boardCard) => isWorker(boardCard) && !boardCard.committedToSiteId)

      if (!readyWorker || workersAtSite >= 2) {
        return state
      }

      return pushLog(
        updatePlayer(state, playerId, (current) => ({
          ...current,
          board: current.board.map((boardCard) =>
            boardCard.instanceId === readyWorker.instanceId
              ? { ...boardCard, committedToSiteId: siteId }
              : boardCard,
          ),
        })),
        `${player.label} committed a worker to ${card(player.board.find((boardCard) => boardCard.instanceId === siteId)?.cardId ?? '').name}.`,
      )
    })
  }

  const repairCard = (instanceId: string) => {
    withGame((state) => {
      const playerId = state.activePlayer
      const player = state.players[playerId]
      const target = player.board.find((boardCard) => boardCard.instanceId === instanceId)

      if (!target || !canPay(player.resources, { minerals: 1 })) {
        return state
      }

      return pushLog(
        updatePlayer(state, playerId, (current) => ({
          ...current,
          resources: pay(current.resources, { minerals: 1 }),
          board: current.board.map((boardCard) =>
            boardCard.instanceId === instanceId
              ? { ...boardCard, wounds: Math.max(0, boardCard.wounds - 2), disabled: false }
              : boardCard,
          ),
        })),
        `${player.label} repaired ${card(target.cardId).name}.`,
      )
    })
  }

  const endProduction = () => {
    withGame((state) => {
      const playerId = state.activePlayer
      let next = updatePlayer(state, playerId, (player) => ({
        ...player,
        discard: [...player.discard, ...player.hand],
        hand: [],
      }))
      next = pushLog(next, `${state.players[playerId].label} confirms: hand discarded, resources banked, board public.`)

      if (playerId === 0) {
        setPrivacyGate(true)
        return { ...next, activePlayer: 1 }
      }

      setPrivacyGate(true)
      setCombatStep(0)
      return {
        ...next,
        phase: 'combat-setup',
        activePlayer: next.initiativePlayer,
        combat: [[], []],
      }
    })
  }

  const targetableEnemies = (attackerOwner: 0 | 1, attacker: BoardCard) => {
    const state = game()
    if (!state) {
      return []
    }

    const defender = state.players[attackerOwner === 0 ? 1 : 0]
    const enemyCombatUnits = defender.board.filter(isCombatUnit)
    const definition = card(attacker.cardId)
    const canBypass = hasKeyword(definition, 'Flying') || enemyCombatUnits.length === 0

    if (!canBypass) {
      return [{ label: 'Pressure blockers first', kind: 'life' as const }]
    }

    return [
      { label: 'Player life', kind: 'life' as const },
      ...defender.board
        .filter((boardCard) => isSite(boardCard) || card(boardCard.cardId).type === 'building' || isWorker(boardCard))
        .map((boardCard) => ({
          label: card(boardCard.cardId).name,
          kind: isSite(boardCard)
            ? ('site' as const)
            : isWorker(boardCard)
              ? ('worker' as const)
              : ('building' as const),
          id: boardCard.instanceId,
        })),
    ]
  }

  const declareAttack = (attackerId: string, target: { kind: CombatAssignment['targetKind']; id?: string }) => {
    withGame((state) => {
      const playerId = state.activePlayer
      const assignments = [...state.combat[playerId]]
      const attacker = state.players[playerId].board.find((boardCard) => boardCard.instanceId === attackerId)
      if (!attacker || assignments.some((assignment) => assignment.attackerId === attackerId)) {
        return state
      }

      const combat = [...state.combat] as [CombatAssignment[], CombatAssignment[]]
      combat[playerId] = [
        ...assignments,
        {
          attackerId,
          targetKind: target.kind,
          targetId: target.id,
        },
      ]

      return pushLog({ ...state, combat }, `${state.players[playerId].label} sends ${card(attacker.cardId).name} into combat.`)
    })
  }

  const assignBlocker = (attackerOwner: 0 | 1, attackerId: string, blockerId: string) => {
    withGame((state) => {
      const defenderId = attackerOwner === 0 ? 1 : 0
      if (state.activePlayer !== defenderId) {
        return state
      }

      const attacker = state.players[attackerOwner].board.find((boardCard) => boardCard.instanceId === attackerId)
      const blocker = state.players[defenderId].board.find((boardCard) => boardCard.instanceId === blockerId)
      const alreadyBlocks = state.combat[attackerOwner].some((assignment) => assignment.blockerId === blockerId)

      if (!attacker || !blocker || alreadyBlocks) {
        return state
      }

      const attackerCard = card(attacker.cardId)
      const blockerCard = card(blocker.cardId)
      if (hasKeyword(attackerCard, 'Flying') && !hasKeyword(blockerCard, 'Flying') && !hasKeyword(blockerCard, 'Anti-air')) {
        return pushLog(state, `${blockerCard.name} cannot block Flying ${attackerCard.name}.`)
      }

      const combat = [...state.combat] as [CombatAssignment[], CombatAssignment[]]
      combat[attackerOwner] = combat[attackerOwner].map((assignment) =>
        assignment.attackerId === attackerId ? { ...assignment, blockerId } : assignment,
      )
      return pushLog({ ...state, combat }, `${state.players[defenderId].label} blocks ${attackerCard.name} with ${blockerCard.name}.`)
    })
  }

  const finishCombatChoices = () => {
    const step = combatStep()
    const state = game()
    if (!state) {
      return
    }

    if (step === 0) {
      setCombatStep(1)
      setPrivacyGate(true)
      setGame({ ...state, activePlayer: state.initiativePlayer === 0 ? 1 : 0 })
      return
    }

    if (step === 1) {
      setCombatStep(2)
      setPrivacyGate(true)
      setGame({ ...state, activePlayer: state.initiativePlayer })
      return
    }

    resolveCombat()
  }

  const applyWound = (player: PlayerState, targetId: string, attack: number) => ({
    ...player,
    board: player.board.map((boardCard) => {
      if (boardCard.instanceId !== targetId) {
        return boardCard
      }

      const armor = card(boardCard.cardId).stats?.armor ?? 0
      return { ...boardCard, wounds: boardCard.wounds + combatDamage(attack, armor) }
    }),
  })

  const cleanupDestroyed = (state: GameState) => {
    const players = state.players.map((player) => ({
      ...player,
      board: player.board
        .map((boardCard) => {
          const definition = card(boardCard.cardId)
          const health = definition.stats?.health ?? 1
          const isStarterBuilding =
            definition.type === 'building' &&
            definition.tier === 'starter' &&
            definition.providesBuilding !== undefined

          if (boardCard.wounds < health) {
            return boardCard
          }

          if (isStarterBuilding) {
            return { ...boardCard, wounds: health, disabled: true }
          }

          return undefined
        })
        .filter((boardCard): boardCard is BoardCard => Boolean(boardCard)),
    })) as [PlayerState, PlayerState]

    return { ...state, players }
  }

  const resolveCombat = () => {
    withGame((state) => {
      let next: GameState = { ...state, phase: 'combat-results' }
      const players = [...next.players] as [PlayerState, PlayerState]
      const lifeDamage: [number, number] = [0, 0]
      const spillovers: { defenderId: 0 | 1; damage: number }[] = []
      const splashers: { ownerId: 0 | 1; attacker: BoardCard; count: number }[] = []

      ;([0, 1] as const).forEach((ownerId) => {
        const defenderId = ownerId === 0 ? 1 : 0
        next.combat[ownerId].forEach((assignment) => {
          const attacker = players[ownerId].board.find((boardCard) => boardCard.instanceId === assignment.attackerId)
          if (!attacker) {
            return
          }

          const attackerCard = card(attacker.cardId)
          const attack = attackerCard.stats?.attack ?? 0
          const splash = attackerCard.keywords?.find((keyword) => keyword.startsWith('Splash'))
          if (splash) {
            splashers.push({ ownerId, attacker, count: Number(splash.split(' ')[1]) })
          }

          if (assignment.blockerId) {
            const blocker = players[defenderId].board.find((boardCard) => boardCard.instanceId === assignment.blockerId)
            if (!blocker) {
              return
            }

            players[defenderId] = applyWound(players[defenderId], blocker.instanceId, attack)
            players[ownerId] = applyWound(players[ownerId], attacker.instanceId, card(blocker.cardId).stats?.attack ?? 0)

            const blockerHealth = card(blocker.cardId).stats?.health ?? 1
            const blockerArmor = card(blocker.cardId).stats?.armor ?? 0
            const remainingHealth = blockerHealth - blocker.wounds
            const finalDamage = combatDamage(attack, blockerArmor)
            if (hasKeyword(attackerCard, 'Massive') && finalDamage > remainingHealth) {
              spillovers.push({ defenderId, damage: finalDamage - remainingHealth })
            }
            return
          }

          if (assignment.targetKind === 'life') {
            lifeDamage[defenderId] += attack
          } else if (assignment.targetId) {
            players[defenderId] = applyWound(players[defenderId], assignment.targetId, attack)
          }
        })
      })

      spillovers.forEach(({ defenderId, damage }) => {
        const building = players[defenderId].board.find((boardCard) => card(boardCard.cardId).type === 'building')
        if (building && damage > 0) {
          players[defenderId] = applyWound(players[defenderId], building.instanceId, damage)
        }
      })

      splashers.forEach(({ ownerId, attacker, count }) => {
        const defenderId = ownerId === 0 ? 1 : 0
        const involvedIds = new Set([
          ...next.combat[defenderId].map((assignment) => assignment.attackerId),
          ...next.combat[ownerId].map((assignment) => assignment.blockerId).filter((id): id is string => Boolean(id)),
        ])
        const targets = players[defenderId].board
          .filter((boardCard) => involvedIds.has(boardCard.instanceId) && isCombatUnit(boardCard))
          .slice(0, count)
        targets.forEach((target) => {
          players[defenderId] = applyWound(players[defenderId], target.instanceId, 1)
        })
        if (targets.length > 0) {
          next = pushLog(next, `${card(attacker.cardId).name} splashes ${targets.length} secondary target(s).`)
        }
      })

      players[0] = { ...players[0], life: players[0].life - lifeDamage[0] }
      players[1] = { ...players[1], life: players[1].life - lifeDamage[1] }
      next = cleanupDestroyed({ ...next, players })
      next = pushLog(next, `Combat resolves: Player 1 takes ${lifeDamage[0]} life damage; Player 2 takes ${lifeDamage[1]}.`)
      setPrivacyGate(false)
      return next
    })
  }

  const resolveUpkeep = (state: GameState) => {
    let next = state
    ;([0, 1] as const).forEach((playerId) => {
      next = updatePlayer(next, playerId, (player) => {
        let resources = player.resources
        let board = [...player.board]

        board
          .filter(isSite)
          .forEach((site) => {
            const definition = card(site.cardId)
            const workers = board.filter((boardCard) => boardCard.committedToSiteId === site.instanceId)
            if (!definition.site || workers.length === 0) {
              return
            }

            resources = addResources(resources, {
              [definition.site.resource]: workers.length * definition.site.yield,
            })
            board = board.map((boardCard) =>
              boardCard.instanceId === site.instanceId
                ? { ...boardCard, harvestsRemaining: Math.max(0, (boardCard.harvestsRemaining ?? definition.site?.harvests ?? 1) - 1) }
                : boardCard.committedToSiteId === site.instanceId
                  ? { ...boardCard, committedToSiteId: undefined }
                  : boardCard,
            )
          })

        board = board.filter((boardCard) => !isSite(boardCard) || (boardCard.harvestsRemaining ?? 1) > 0)
        return { ...player, resources, board }
      })
    })

    return pushLog(next, `Round ${next.round} upkeep resolves worker harvests.`)
  }

  const cleanupAndAdvance = () => {
    withGame((state) => {
      const playerOneLost = state.players[0].life <= 0
      const playerTwoLost = state.players[1].life <= 0
      if (playerOneLost || playerTwoLost) {
        const winner = playerOneLost && playerTwoLost ? state.initiativePlayer : playerOneLost ? 1 : 0
        return pushLog({ ...state, phase: 'game-over', winner }, `${state.players[winner].label} wins the battle.`)
      }

      const nextRound = state.round + 1
      let next: GameState = {
        ...state,
        round: nextRound,
        phase: 'production',
        activePlayer: 0,
        initiativePlayer: state.initiativePlayer === 0 ? 1 : 0,
        combat: [[], []],
        players: [drawCards(state.players[0], 5), drawCards(state.players[1], 5)],
      }
      next = resolveUpkeep(next)
      next = pushLog(next, `Round ${nextRound} begins. Initiative passes to ${next.players[next.initiativePlayer].label}.`)
      setCombatStep(0)
      setPrivacyGate(true)
      return next
    })
  }

  const eligibleBlockers = (defender: PlayerState, attacker: BoardCard) =>
    defender.board.filter((boardCard) => {
      if (!isCombatUnit(boardCard)) {
        return false
      }
      const attackerCard = card(attacker.cardId)
      const blockerCard = card(boardCard.cardId)
      return !hasKeyword(attackerCard, 'Flying') || hasKeyword(blockerCard, 'Flying') || hasKeyword(blockerCard, 'Anti-air')
    })

  return (
    <CapitalBackdrop>
      <Show
        when={game()}
        fallback={
          <section class="inset-panel setup-panel">
            <h2>Local Pass-and-Play Setup</h2>
            <p>Choose factions, hand the device to Player 1, and begin the private prototype.</p>
            <div class="setup-grid">
              <FactionPicker label="Player 1" value={firstFaction()} onChange={setFirstFaction} />
              <FactionPicker label="Player 2" value={secondFaction()} onChange={setSecondFaction} />
            </div>
            <button type="button" onClick={startGame}>
              Start v1 Prototype
            </button>
          </section>
        }
      >
        {(currentGame) => (
          <div class="game-shell">
            <section class="status-grid">
              <For each={currentGame().players}>
                {(player) => (
                  <article class={`inset-panel commander ${currentGame().activePlayer === player.id ? 'active' : ''}`}>
                    <h2>
                      {FACTION_META[player.faction].emblem} {player.label}: {FACTION_META[player.faction].label}
                    </h2>
                    <ResourceBar resources={player.resources} />
                    <div class="commander-stats">
                      <span>Life {player.life}</span>
                      <span>
                        Supply {supplyUsed(player)} / {supplyCap(player)}
                      </span>
                      <span>Deck {player.deck.length}</span>
                      <span>Discard {player.discard.length}</span>
                    </div>
                  </article>
                )}
              </For>
              <article class="inset-panel phase-panel">
                <h2>Round {currentGame().round}</h2>
                <p>Phase: {currentGame().phase}</p>
                <p>Initiative: {currentGame().players[currentGame().initiativePlayer].label}</p>
              </article>
            </section>

            <Show when={currentGame().phase !== 'game-over' && privacyGate() && activePlayer()}>
              {(player) => (
                <section class="inset-panel privacy-panel">
                  <h2>Pass Device</h2>
                  <p>
                    Hand the device to {player().label}. Public boards and resources are visible; hidden hand choices
                    stay covered until they confirm.
                  </p>
                  <button type="button" onClick={() => setPrivacyGate(false)}>
                    I am {player().label} - reveal my decisions
                  </button>
                </section>
              )}
            </Show>

            <Show when={!privacyGate() && currentGame().phase === 'production' && activePlayer() && inactivePlayer()}>
              {(player) => (
                <section class="play-grid">
                  <ProductionPanel
                    player={player()}
                    onPlay={playFromHand}
                    onDiscard={discardHandCard}
                    onBuy={buyMarketCard}
                    onRecycle={recycleMarketCard}
                    onCommit={commitWorker}
                    onRepair={repairCard}
                    onEnd={endProduction}
                  />
                </section>
              )}
            </Show>

            <Show when={!privacyGate() && currentGame().phase === 'combat-setup' && activePlayer() && inactivePlayer()}>
              {(player) => (
                <section class="play-grid">
                  <CombatPanel
                    player={player()}
                    opponent={inactivePlayer() as PlayerState}
                    combat={currentGame().combat}
                    targetableEnemies={targetableEnemies}
                    onAttack={declareAttack}
                    onBlock={assignBlocker}
                    eligibleBlockers={eligibleBlockers}
                    onDone={finishCombatChoices}
                    step={combatStep()}
                  />
                </section>
              )}
            </Show>

            <Show when={currentGame().phase === 'combat-results'}>
              <section class="inset-panel results-panel">
                <h2>Combat Results</h2>
                <p>Wounds persist until repaired, healed, or the object leaves play.</p>
                <button type="button" onClick={cleanupAndAdvance}>
                  Cleanup and Start Next Round
                </button>
              </section>
            </Show>

            <Show when={currentGame().phase === 'game-over'}>
              <section class="inset-panel results-panel victory">
                <h2>{currentGame().players[currentGame().winner ?? 0].label} wins!</h2>
                <button type="button" onClick={() => setGame(undefined)}>
                  New game
                </button>
              </section>
            </Show>

            <section class="board-grid">
              <For each={currentGame().players}>
                {(player) => <BoardView player={player} />}
              </For>
            </section>

            <ChronicleLog entries={currentGame().log} />
          </div>
        )}
      </Show>
    </CapitalBackdrop>
  )
}

interface FactionPickerProps {
  label: string
  value: FactionKey
  onChange: (faction: FactionKey) => void
}

const FactionPicker = (props: FactionPickerProps) => (
  <div class="faction-picker">
    <h3>{props.label}</h3>
    <For each={factions}>
      {(faction) => (
        <button
          type="button"
          class={props.value === faction ? 'selected' : ''}
          onClick={() => props.onChange(faction)}
        >
          {FACTION_META[faction].emblem} {FACTION_META[faction].label}
          <small>{FACTION_META[faction].style}</small>
        </button>
      )}
    </For>
  </div>
)

interface ProductionPanelProps {
  player: PlayerState
  onPlay: (handIndex: number) => void
  onDiscard: (handIndex: number) => void
  onBuy: (slot: number, deployNow: boolean) => void
  onRecycle: (slot: number) => void
  onCommit: (siteId: string) => void
  onRepair: (instanceId: string) => void
  onEnd: () => void
}

const ProductionPanel = (props: ProductionPanelProps) => (
  <>
    <section class="inset-panel hand-panel">
      <h2>{props.player.label} Production</h2>
      <p>Play cards from hand, buy your faction market, commit workers, then confirm the pass.</p>
      <div class="card-grid">
        <For each={props.player.hand}>
          {(cardId, index) => {
            const deployment = canDeploy(props.player, cardId)
            return (
              <article class="mini-card private-card">
                <CardSummary cardId={cardId} />
                <button type="button" disabled={!deployment.ok} onClick={() => props.onPlay(index())}>
                  Deploy from hand
                </button>
                <Show when={!deployment.ok}>
                  <small>{deployment.reason}</small>
                </Show>
                <button type="button" onClick={() => props.onDiscard(index())}>
                  Discard
                </button>
              </article>
            )
          }}
        </For>
      </div>
      <button type="button" class="end-turn" onClick={props.onEnd}>
        End Production: discard hand and pass
      </button>
    </section>

    <section class="inset-panel market-panel">
      <h2>{FACTION_META[props.player.faction].label} Market</h2>
      <div class="card-grid">
        <For each={props.player.marketRow}>
          {(cardId, index) => {
            const affordable = canPay(props.player.resources, card(cardId).cost)
            const deployable = canDeploy(props.player, cardId)
            return (
              <article class="mini-card">
                <CardSummary cardId={cardId} />
                <button type="button" disabled={!affordable} onClick={() => props.onBuy(index(), false)}>
                  Acquire to deck bottom
                </button>
                <button type="button" disabled={!affordable || !deployable.ok} onClick={() => props.onBuy(index(), true)}>
                  Buy and deploy
                </button>
                <button type="button" onClick={() => props.onRecycle(index())}>
                  Recycle for 1 Mineral
                </button>
              </article>
            )
          }}
        </For>
      </div>
    </section>

    <section class="inset-panel worker-panel">
      <h2>Workers, Sites, Repairs</h2>
      <div class="worker-actions">
        <For each={props.player.board.filter(isSite)}>
          {(site) => {
            const committed = props.player.board.filter((boardCard) => boardCard.committedToSiteId === site.instanceId).length
            return (
              <button type="button" disabled={committed >= 2} onClick={() => props.onCommit(site.instanceId)}>
                Commit worker to {card(site.cardId).name} ({committed}/2, {site.harvestsRemaining} harvests)
              </button>
            )
          }}
        </For>
        <For each={props.player.board.filter((boardCard) => boardCard.wounds > 0 || boardCard.disabled)}>
          {(boardCard) => (
            <button type="button" disabled={!canPay(props.player.resources, { minerals: 1 })} onClick={() => props.onRepair(boardCard.instanceId)}>
              Repair {card(boardCard.cardId).name} for 1 Mineral
            </button>
          )}
        </For>
      </div>
    </section>
  </>
)

interface CombatPanelProps {
  player: PlayerState
  opponent: PlayerState
  combat: [CombatAssignment[], CombatAssignment[]]
  step: number
  targetableEnemies: (attackerOwner: 0 | 1, attacker: BoardCard) => { label: string; kind: CombatAssignment['targetKind']; id?: string }[]
  eligibleBlockers: (defender: PlayerState, attacker: BoardCard) => BoardCard[]
  onAttack: (attackerId: string, target: { kind: CombatAssignment['targetKind']; id?: string }) => void
  onBlock: (attackerOwner: 0 | 1, attackerId: string, blockerId: string) => void
  onDone: () => void
}

const CombatPanel = (props: CombatPanelProps) => {
  const opponentAttacks = () => props.combat[props.opponent.id]
  const ownAttacks = () => props.combat[props.player.id]

  return (
    <section class="inset-panel combat-panel">
      <h2>
        Combat choices: {props.player.label} (pass {props.step + 1}/3)
      </h2>
      <div class="combat-columns">
        <div>
          <h3>Declare attackers</h3>
          <For each={props.player.board.filter(isCombatUnit)}>
            {(unit) => (
              <article class="mini-card">
                <CardSummary cardId={unit.cardId} boardCard={unit} />
                <Show
                  when={!ownAttacks().some((assignment) => assignment.attackerId === unit.instanceId)}
                  fallback={<small>Already attacking.</small>}
                >
                  <For each={props.targetableEnemies(props.player.id, unit)}>
                    {(target) => (
                      <button type="button" onClick={() => props.onAttack(unit.instanceId, target)}>
                        Attack {target.label}
                      </button>
                    )}
                  </For>
                </Show>
              </article>
            )}
          </For>
        </div>
        <div>
          <h3>Assign blockers</h3>
          <For each={opponentAttacks()}>
            {(assignment) => {
              const attacker = props.opponent.board.find((boardCard) => boardCard.instanceId === assignment.attackerId)
              return (
                <Show when={attacker}>
                  {(attackingCard) => (
                    <article class="mini-card">
                      <CardSummary cardId={attackingCard().cardId} boardCard={attackingCard()} />
                      <Show when={!assignment.blockerId} fallback={<small>Blocked.</small>}>
                        <For each={props.eligibleBlockers(props.player, attackingCard())}>
                          {(blocker) => (
                            <button type="button" onClick={() => props.onBlock(props.opponent.id, attackingCard().instanceId, blocker.instanceId)}>
                              Block with {card(blocker.cardId).name}
                            </button>
                          )}
                        </For>
                      </Show>
                    </article>
                  )}
                </Show>
              )
            }}
          </For>
        </div>
      </div>
      <button type="button" class="end-turn" onClick={props.onDone}>
        {props.step < 2 ? 'Pass combat choices' : 'Resolve combat wave'}
      </button>
    </section>
  )
}

interface BoardViewProps {
  player: PlayerState
}

const BoardView = (props: BoardViewProps) => (
  <section class="inset-panel board-panel">
    <h2>{props.player.label} Public Board</h2>
    <div class="card-grid board-cards">
      <For each={props.player.board}>
        {(boardCard) => <CardSummary cardId={boardCard.cardId} boardCard={boardCard} />}
      </For>
    </div>
  </section>
)

interface CardSummaryProps {
  cardId: string
  boardCard?: BoardCard
}

const CardSummary = (props: CardSummaryProps) => {
  const definition = () => CARDS[props.cardId]
  const stats = () => definition().stats

  return (
    <div class={`card-summary ${definition().type}`}>
      <header>
        <strong>{definition().name}</strong>
        <span>{definition().type}</span>
      </header>
      <p class="cost">{formatCost(definition().cost)}</p>
      <Show when={stats()}>
        {(line) => (
          <p>
            ATK {line().attack} / ARM {line().armor} / HP {line().health} / SUP {line().supply}
          </p>
        )}
      </Show>
      <Show when={definition().keywords?.length}>
        <p>{definition().keywords?.join(', ')}</p>
      </Show>
      <p>{definition().text}</p>
      <Show when={props.boardCard}>
        {(boardCard) => (
          <p class="board-state">
            Wounds {boardCard().wounds}
            <Show when={boardCard().harvestsRemaining !== undefined}> | Harvests {boardCard().harvestsRemaining}</Show>
            <Show when={boardCard().committedToSiteId}> | Committed</Show>
            <Show when={boardCard().disabled}> | Disabled</Show>
          </p>
        )}
      </Show>
      <Show when={definition().requiresBuilding || definition().requiresResearch}>
        <p class="gate">
          Requires {[definition().requiresBuilding, definition().requiresResearch].filter(Boolean).join(' + ')}
        </p>
      </Show>
      <Show when={definition().providesBuilding || definition().providesResearch || definition().supplyCapBonus}>
        <p class="gate">
          Provides {[definition().providesBuilding, definition().providesResearch, definition().supplyCapBonus ? `+${definition().supplyCapBonus} supply` : undefined].filter(Boolean).join(' + ')}
        </p>
      </Show>
    </div>
  )
}

export default App
