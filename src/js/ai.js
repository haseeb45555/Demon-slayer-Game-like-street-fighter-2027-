// Demon Slayer v4.4 — CPU AI for Player 2 (VS CPU mode).
//
// Rewritten for v4.4. The old AI rolled dice every ~200ms; this one actually
// "plays" the match:
//   * SPACING   — it knows the real reach of every move and fights at the edge
//                 of its own range, instead of standing still or hugging you.
//   * REACTIONS — it sees your attack start and blocks it after a human-like
//                 reaction delay (shorter on HARD, longer on EASY). It can no
//                 longer block while attacking (old bug: it stayed "blocking"
//                 through its own swings).
//   * PUNISH    — if you whiff / are in attack recovery / are stunned, it
//                 runs in and hits you.
//   * BAIT      — it steps just outside your reach so your attack whiffs.
//   * METER     — Ultimate as a finisher or vs a turtle (unblockable),
//                 Special as a punish. Never wasted at long range.
//   * STYLES    — each round it picks RUSHDOWN / BALANCED / ZONER, so rounds
//                 don't feel identical. Late in a round it plays the clock
//                 (turtles when ahead, goes all-in when behind).
//   * ADAPTS    — it reads how much you attack / turtle and adjusts, and
//                 gets a little sharper the more rounds you win.
// Levels (stored by character-select as localStorage 'cpu-level'):
// easy / normal (default) / hard. Uses only the fighter's existing stats —
// no per-fighter hardcoding.

const CPU_LEVELS = {
    //          reaction ms    block  mistake  decision ms   aggro  punish meter  bait  dash
    easy:   { react: [260, 380], block: 0.30, mistake: 0.22, decide: [260, 420], aggro: 0.45, punish: 0.45, meter: 0.35, bait: 0.00, dash: 0.10 },
    normal: { react: [150, 230], block: 0.62, mistake: 0.09, decide: [120, 210], aggro: 0.62, punish: 0.78, meter: 0.65, bait: 0.50, dash: 0.30 },
    hard:   { react: [ 85, 145], block: 0.82, mistake: 0.03, decide: [ 70, 140], aggro: 0.72, punish: 0.94, meter: 0.88, bait: 0.80, dash: 0.50 }
}

// Real hit reach (left edge to left edge), from the attack-box maths in
// game.js (box = 80px in front + width). A small safety margin is removed.
const AI_REACH = { normal: 245, heavy: 245, special: 325, ultimate: 385 }

const CPUAI = {
    enabled: false,
    level: 'normal',
    P: CPU_LEVELS.normal,
    style: 'balanced',          // rushdown | balanced | zoner
    nextDecision: 0,
    moveDir: 0,                 // -1 left, 0 none, 1 right (kept for game.js)
    blockUntil: 0,
    intent: 'hold',             // hold | approach | retreat | toward
    desired: 240,               // spacing target for approach / retreat
    intentUntil: 0,
    foePrevAtk: false,
    foeAtk: null,               // the foe attack currently being read
    lastActionAt: 0,            // last time anyone attacked (impatience timer)
    lastDashAt: 0,
    aggro: 0.5,                 // how often the player attacks (0..1, moving average)
    turtle: 0.0                 // how often the player blocks (0..1)
}

function aiLoadLevel() {
    let lv = 'normal'
    try { lv = localStorage.getItem('cpu-level') || 'normal' } catch (_) {}
    if (!CPU_LEVELS[lv]) lv = 'normal'
    CPUAI.level = lv
    CPUAI.P = CPU_LEVELS[lv]
}

function aiRand(range) { return range[0] + Math.random() * (range[1] - range[0]) }

function aiReset() {
    aiLoadLevel()
    CPUAI.nextDecision = 0
    CPUAI.moveDir = 0
    CPUAI.blockUntil = 0
    CPUAI.intent = 'hold'
    CPUAI.intentUntil = 0
    CPUAI.foePrevAtk = false
    CPUAI.foeAtk = null
    CPUAI.lastActionAt = performance.now()
    CPUAI.lastDashAt = 0
    // new round, new plan (EASY stays simple: no zoning)
    const r = Math.random()
    if (CPUAI.level === 'easy') CPUAI.style = r < 0.5 ? 'balanced' : 'rushdown'
    else CPUAI.style = r < 0.34 ? 'rushdown' : r < 0.72 ? 'balanced' : 'zoner'
    if (typeof keys !== 'undefined') {
        keys.ArrowLeft.pressed = false
        keys.ArrowRight.pressed = false
    }
    if (typeof player2 !== 'undefined') player2.blocking = false
}

// ---------------------------------------------------------------- helpers
function aiSituation() {
    const me = player2
    const foe = player1
    const dx = foe.position.x - me.position.x
    return {
        me, foe, dx,
        dist: Math.abs(dx),
        toward: dx < 0 ? -1 : 1,
        aligned: Math.abs(foe.position.y - me.position.y) <= 85,   // vertical hit overlap
        meSuper: hudMeters.p2.super,
        foeSuper: hudMeters.p1.super
    }
}

function aiIsDashing(p) { return p.leftClickCount === 2 || p.rightClickCount === 2 }

// +/- skill from the match situation: sharper when the player is winning
function aiAdapt() {
    return Math.max(-0.08, Math.min(0.10, roundWins.p1 * 0.06 - roundWins.p2 * 0.05))
}

function aiSetIntent(intent, desired, ms) {
    CPUAI.intent = intent
    CPUAI.desired = desired
    CPUAI.intentUntil = performance.now() + ms
}

function aiBlockNow(minMs) {
    const me = player2
    if (me.isAttacking || me.gotHit || !me.canMove) return false
    me.blocking = true
    CPUAI.blockUntil = performance.now() + minMs
    return true
}

function aiDash(sign) {
    const me = player2
    const now = performance.now()
    if (now - CPUAI.lastDashAt < 900 || !me.canMove || me.isAttacking) return false
    CPUAI.lastDashAt = now
    me.blocking = false
    me.direction = sign
    if (sign === 1) {
        me.rightClickCount = 2
        setTimeout(() => { me.rightClickCount = 0 }, 260)
    } else {
        me.leftClickCount = 2
        setTimeout(() => { me.leftClickCount = 0 }, 260)
    }
    AudioEngine.dash()
    return true
}

function aiJump(sign) {
    const me = player2
    if (me.jumps > 0 && me.canMove && !me.isAttacking) {
        me.blocking = false
        me.velocity.y = jumpHeight
        me.jumps--
        AudioEngine.jump()
        if (sign) aiSetIntent('toward', 0, 380)
        return true
    }
    return false
}

// One entry point for every attack — uses the same functions as the keyboard.
function aiStrike(type) {
    const me = player2
    if (!me.canAttack || !me.canMove || me.gotHit) return false
    me.blocking = false
    CPUAI.blockUntil = 0
    CPUAI.lastActionAt = performance.now()
    let ok = true
    if (type === 'ultimate') ok = tryUltimate(me, 'p2')
    else if (type === 'special') ok = trySpecial(me, 'p2')
    else if (type === 'heavy') p2HeavyAttack()
    else p2NormalAttack()
    return ok
}

// ---------------------------------------------------------------- per-frame layers
// Steering: re-evaluated EVERY frame from live positions, so the CPU stops
// exactly at its spacing target instead of overshooting.
function aiSteer(now, s) {
    const me = s.me
    let dir = 0
    if (now < CPUAI.intentUntil) {
        if (CPUAI.intent === 'approach') dir = s.dist > CPUAI.desired ? s.toward : 0
        else if (CPUAI.intent === 'retreat') dir = s.dist < CPUAI.desired ? -s.toward : 0
        else if (CPUAI.intent === 'toward') dir = s.dist > 70 ? s.toward : 0   // jump-in: don't run through the foe
    }
    // never walk into a wall
    if (dir === -1 && me.position.x < 30) dir = 0
    if (dir === 1 && me.position.x + me.width > canvas.width - 30) dir = 0
    CPUAI.moveDir = dir
    keys.ArrowLeft.pressed = dir === -1
    keys.ArrowRight.pressed = dir === 1
    if (dir === -1) me.lastKey = 'ArrowLeft'
    if (dir === 1) me.lastKey = 'ArrowRight'
    // standing still: always face the player (old AI kept staring at the wall
    // after backing off). Never touch the facing mid-dash — dash direction
    // is read from it.
    if (dir === 0 && !me.isAttacking && !aiIsDashing(me)) me.direction = s.toward
}

// Reaction layer: read the foe's attack and block it after a reaction delay.
function aiReact(now, s) {
    const me = s.me
    const foe = s.foe
    const P = CPUAI.P

    // learn the player's habits
    if (foe.isAttacking && !CPUAI.foePrevAtk) {
        CPUAI.foeAtk = {
            t: foe.attackStartedAt || now,
            type: foe.attackType || 'normal',
            react: aiRand(P.react),
            roll: Math.random(),
            handled: false
        }
        CPUAI.aggro = CPUAI.aggro * 0.85 + 0.15
        CPUAI.lastActionAt = now
    }
    CPUAI.foePrevAtk = foe.isAttacking
    CPUAI.turtle = CPUAI.turtle * 0.995 + (foe.blocking ? 0.005 : 0)
    CPUAI.aggro = Math.max(0, CPUAI.aggro - 0.0004)

    const a = CPUAI.foeAtk
    if (a && !a.handled && foe.isAttacking && now - a.t >= a.react) {
        a.handled = true
        const reach = (AI_REACH[a.type] || AI_REACH.normal) + 30
        const threat = s.dist <= reach && Math.abs(foe.position.y - me.position.y) <= 100
        // Ultimates are unblockable — blocking one is pointless
        if (threat && a.type !== 'ultimate') {
            const desperate = me.health < 30 ? 0.12 : 0
            if (a.roll < P.block + desperate + aiAdapt()) {
                if (aiBlockNow(260)) CPUAI.intent = 'hold'
            } else if (P.dash > 0.3 && a.roll > 0.93 && s.dist > 140) {
                aiDash(-s.toward)               // rare clean evade
            }
        }
    }

    // release the guard once the attack is over (and a minimum hold passed)
    if (me.blocking && now > CPUAI.blockUntil && !foe.isAttacking) me.blocking = false
}

// ---------------------------------------------------------------- decisions
function aiMistake(s) {
    const m = Math.random()
    if (m < 0.4) aiStrike('normal')                    // whiffed poke at thin air
    else if (m < 0.7) aiJump(s.toward)                 // pointless jump
    else aiSetIntent('hold', s.dist, 350)              // hesitation
}

function aiDecide(now, s) {
    const me = s.me
    const foe = s.foe
    const P = CPUAI.P
    const style = CPUAI.style
    if (!me.canMove || me.gotHit) return

    const canAct = me.canAttack
    const reachN = AI_REACH.normal
    const adapt = aiAdapt()
    const punishP = Math.min(1, P.punish + adapt)

    // --- situational flags
    const foeStunned = foe.gotHit
    // recovering = in attack cooldown but NOT mid-swing and NOT guarding
    const foeRecovering = !foe.canAttack && !foe.isAttacking && !foe.blocking
    const foeAir = !isOnGround(foe)
    const foeBlocking = foe.blocking
    const idleFor = now - CPUAI.lastActionAt
    const impatient = idleFor > 2200                    // nobody attacked for a while
    const endgame = timer <= 12
    const ahead = me.health > foe.health
    const stallMode = endgame && ahead                   // protect the lead
    const allIn = endgame && !ahead                      // need damage NOW
    let aggro = P.aggro + (style === 'rushdown' ? 0.15 : style === 'zoner' ? -0.15 : 0)
        + (impatient ? 0.25 : 0) + (allIn ? 0.25 : 0) - (stallMode ? 0.4 : 0) - CPUAI.aggro * 0.1
    aggro = Math.max(0.05, Math.min(0.95, aggro))
    const baitP = stallMode ? 0.9 : P.bait + (style === 'zoner' ? 0.2 : style === 'rushdown' ? -0.3 : 0) + CPUAI.aggro * 0.25

    // --- 0. mistakes (fewer on hard)
    if (Math.random() < P.mistake) { aiMistake(s); return }

    // --- 1. finisher / meter
    if (canAct && s.aligned) {
        const lowFoe = foe.health <= 38
        if (s.meSuper >= 100 && s.dist <= AI_REACH.ultimate &&
            (lowFoe || foeBlocking || foeStunned || foeRecovering || allIn) && Math.random() < P.meter) {
            if (aiStrike('ultimate')) return
        }
    }

    // --- 2. PUNISH: foe is stunned or in attack recovery
    if ((foeStunned || foeRecovering) && !stallMode) {
        if (canAct && s.aligned && s.dist <= reachN && Math.random() < punishP) {
            if (s.meSuper >= 34 && s.dist <= AI_REACH.special && Math.random() < P.meter * 0.7 && aiStrike('special')) return
            aiStrike(Math.random() < 0.3 ? 'heavy' : 'normal')
            return
        }
        if (s.dist > reachN - 40 && s.dist < 560 && Math.random() < punishP) {
            // run in to punish; dash-in when far
            aiSetIntent('approach', reachN - 60, 420)
            if (s.dist > 340 && Math.random() < P.dash + 0.3) aiDash(s.toward)
            return
        }
    }

    // --- 3. foe is turtling behind a guard
    if (foeBlocking && !foeStunned) {
        const r = Math.random()
        if (s.meSuper >= 100 && s.dist <= AI_REACH.ultimate && canAct && Math.random() < P.meter) { aiStrike('ultimate'); return }
        if (r < 0.40) { aiSetIntent('retreat', reachN + 90, 450); return }          // let them come to us
        if (r < 0.62 && canAct && s.dist <= reachN) { aiStrike('normal'); return }  // chip / build drive
        if (r < 0.80 && s.dist <= 340) { aiJump(s.toward); return }                 // jump-in mixup
        aiSetIntent('hold', s.dist, 300)
        return
    }

    // --- 4. foe in the air: anti-air poke if it's coming down on us
    if (foeAir && s.aligned && s.dist <= reachN && canAct && Math.random() < punishP * 0.8) {
        aiStrike('normal')
        return
    }

    // --- 5. foe can attack and is close: the neutral "mind game"
    if (!foeRecovering && s.dist <= reachN + 70) {
        const r = Math.random()
        // BAIT: step just out of reach so their swing whiffs, then punish
        if (r < baitP * 0.55) {
            aiSetIntent('retreat', reachN + 85, 380)
            if (P.dash > 0.25 && s.dist < 150 && Math.random() < 0.35) aiDash(-s.toward)
            return
        }
        // strike first
        if (canAct && s.aligned && s.dist <= reachN && r < baitP * 0.55 + aggro * 0.7) {
            aiStrike(Math.random() < 0.28 ? 'heavy' : 'normal')
            return
        }
        // pre-emptive guard
        if (r < 0.88) { aiBlockNow(240 + Math.random() * 160); return }
        // cross-up / escape the pressure
        if (Math.random() < 0.5) { aiJump(s.toward); return }
        aiSetIntent('retreat', reachN + 120, 300)
        return
    }

    // --- 6. neutral: manage spacing
    if (s.dist > reachN + 70) {
        const hunt = Math.random() < aggro + 0.15
        if (hunt) {
            // approach to just inside poke range (rushdown closes faster)
            const want = style === 'zoner' ? reachN + 40 : reachN - 30
            aiSetIntent('approach', want, 500 + Math.random() * 300)
            const farDash = s.dist > 420
            if (farDash && Math.random() < P.dash + (style === 'rushdown' ? 0.25 : 0)) aiDash(s.toward)
            else if (s.dist > 300 && Math.random() < 0.08) aiJump(s.toward)
        } else {
            // hold bait distance, small footsie steps
            aiSetIntent(Math.random() < 0.5 ? 'approach' : 'retreat', reachN + 110, 260)
        }
        // long-range special poke when we have meter and the foe walks into it
        if (canAct && s.aligned && s.meSuper >= 34 && s.dist <= AI_REACH.special && Math.random() < P.meter * 0.25) {
            aiStrike('special')
        }
        return
    }

    // --- 7. foe is recovering but out of our normal reach -> just walk in
    aiSetIntent('approach', reachN - 60, 300)
}

function aiUpdate(now) {
    if (!CPUAI.enabled) return
    if (matchState !== 'fighting' || paused) {
        CPUAI.moveDir = 0
        keys.ArrowLeft.pressed = false
        keys.ArrowRight.pressed = false
        return
    }
    const s = aiSituation()
    aiReact(now, s)
    aiSteer(now, s)
    if (now < CPUAI.nextDecision) return
    CPUAI.nextDecision = now + aiRand(CPUAI.P.decide)
    aiDecide(now, s)
}
