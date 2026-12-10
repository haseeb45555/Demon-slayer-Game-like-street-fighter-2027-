const canvas = document.querySelector(`canvas`)
const context = canvas.getContext(`2d`)
context.imageSmoothingEnabled = true
context.imageSmoothingQuality = 'high'

// ================================ v4.5: world size ===================================
// All game logic (floor line, spawn points, walls, AI) works in WORLD pixels
// (worldW x worldH), never in raw canvas pixels.
//  * PC / mouse+keyboard: world = the window, 1:1 with the canvas — exactly as before.
//  * Phones (touch): a short landscape screen (~390px tall) used to be the whole world,
//    so the fighters (fixed ~150px tall) were HUGE and the stage floor sat under the
//    thumbs. Now the world is a fixed 720px tall (like a small desktop window) and is
//    drawn into a small internal canvas (<= 540px tall) that CSS stretches over the
//    screen — correct fighter size AND far fewer pixels to paint (= smooth on phones).
let worldW = window.innerWidth
let worldH = window.innerHeight
let renderScale = 1
const MOBILE_WORLD_H = 720
const MOBILE_MAX_INTERNAL_H = 540
function sizeWorld() {
    const vw = Math.max(1, window.innerWidth)
    const vh = Math.max(1, window.innerHeight)
    if (!IS_TOUCH_DEVICE) {
        worldW = vw
        worldH = vh
        renderScale = 1
        canvas.width = vw
        canvas.height = vh
    } else {
        worldH = MOBILE_WORLD_H
        worldW = Math.round(worldH * vw / vh)
        const dpr = window.devicePixelRatio || 1
        const internalH = Math.min(Math.round(vh * Math.min(dpr, 1.5)), MOBILE_MAX_INTERNAL_H)
        renderScale = internalH / worldH
        canvas.width = Math.round(worldW * renderScale)
        canvas.height = internalH
        canvas.style.width = vw + 'px'
        canvas.style.height = vh + 'px'
    }
    // (resizing a canvas resets its context state)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = IS_TOUCH_DEVICE ? 'low' : 'high'
}
sizeWorld()

context.fillRect(0,0,canvas.width,canvas.height)

const gravity = resolucao==='1280x720'? 0.6: 0.35
const jumpHeight = resolucao==='1280x720'? -14: -12
const speed = resolucao==='1280x720'? 10: 6

// ================================ v3: stages ========================================
// v3.1: each stage has a floor fraction — the line in the artwork where the
// fighters' feet rest. The old fixed "canvas.height - 200" only matched the
// art at ~780px-tall windows; at 1080p the fighters sank ~75px under the floor.
const STAGES = {
    forest: { img: 'scenery1.jpg', name: 'FOREST CLEARING', floor: 0.75 },
    snow: { img: 'stage-snow.jpg', name: 'SNOWY MOUNTAIN', floor: 0.745 },
    district: { img: 'stage-district.jpg', name: 'ENTERTAINMENT DISTRICT', floor: 0.72 }
}
function groundY() { return Math.round(worldH * STAGES[stageId].floor) }
const stageId = STAGES[localStorage.getItem('stage')] ? localStorage.getItem('stage') : 'forest'
const gameMode = localStorage.getItem('game-mode') || 'cpu'   // 'cpu' (default) or 'p2'
CPUAI.enabled = gameMode === 'cpu'

const background = new SpriteScenery({
    position: {
        x: 0,
        y: 0
    },
    imageSrc: `../src/imagens/game-assets/${STAGES[stageId].img}`
}, worldW, worldH)

// v3.1: pre-render the stage to an offscreen canvas once — drawing the cached
// bitmap each frame is far cheaper than re-scaling the JPEG every frame, which
// is a big part of why the game crawled on weak machines.
const bgCache = document.createElement('canvas')
bgCache.width = canvas.width
bgCache.height = canvas.height
let bgCacheReady = false
function renderBgCache() {
    bgCache.width = canvas.width
    bgCache.height = canvas.height
    const bctx = bgCache.getContext('2d')
    if (bctx) bctx.drawImage(background.image, 0, 0, bgCache.width, bgCache.height)
    bgCacheReady = true
}
background.image.onload = renderBgCache
if (background.image.complete && background.image.naturalWidth) renderBgCache()

const characterP1 = localStorage.getItem(`character-P1`)
const characterP2 = localStorage.getItem(`character-P2`)
const nameP1 = localStorage.getItem(`name-P1`)
const nameP2 = localStorage.getItem(`name-P2`)

document.querySelector('.character1-icon').src = `../src/imagens/${characterP1}-icon.jpg?v=4.4`
document.querySelector('.character1-name').innerHTML = nameP1
document.querySelector('.character2-icon').src = `../src/imagens/${characterP2}-icon.jpg?v=4.4`
document.querySelector('.character2-name').innerHTML = nameP2
document.getElementById('player2-tag').textContent = gameMode === 'cpu' ? 'CPU' : 'P2'

// v3: build the 12-sprite set for any fighter id (same paths as v2)
function buildSprites(id) {
    const s = characterDefaultSettings[id]
    // v3.1 FIX: sprite files on disk are hyphenated (idle-inverted.png) but the
    // old code interpolated the camelCase sprite name straight into the file
    // name (idleInverted.png) — HTTP 404 for EVERY inverted sprite. A fighter
    // facing left (Player 2 always spawns facing left) drew NOTHING, which is
    // why the opponent was invisible in the user's screenshots. drawImage of a
    // broken image is a silent no-op, so nothing ever errored.
    const toFile = (name) => name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
    const spr = (name, file) => ({
        imageSrc: `../src/imagens/game-assets/${id}/${id}-${file || toFile(name)}.png`,
        framesMax: s[name].framesMax,
        framesHold: s[name].framesHold,
        scale: s[name].scale,
        offset: s[name].offset
    })
    return {
        idle: spr('idle'),
        idleInverted: spr('idleInverted'),
        run: spr('run'),
        runInverted: spr('runInverted'),
        jump: spr('jump'),
        jumpInverted: spr('jumpInverted'),
        attack: spr('attack'),
        attackInverted: spr('attackInverted'),
        takeHit: spr('takeHit', 'hurt'),
        fall: spr('fall'),
        dash: spr('dash'),
        dashInverted: spr('dashInverted'),
        // v4: dedicated animated sheets for every move
        heavy: spr('heavy'),
        heavyInverted: spr('heavyInverted'),
        special: spr('special'),
        specialInverted: spr('specialInverted'),
        ultimate: spr('ultimate'),
        ultimateInverted: spr('ultimateInverted'),
        block: spr('block'),
        blockInverted: spr('blockInverted'),
        win: spr('win'),
        winInverted: spr('winInverted')
    }
}

const player1 = new Character({
    position: {
        // v3.1: spawn ON the ground, clearly on screen (was x=0, y=0 — the fighter
        // had to fall ~700px to the floor, so at low fps it floated for seconds)
        x: Math.round(worldW * 0.15),
        y: groundY() - 150
    },
    velocity: {
        x: 0,
        y: 0
    },
    offset: {
        x: 300,
        y: 0
    },
    sprites: buildSprites(characterP1),
    attackBox: {
        offset: {
            x: 0,
            y: 50
        },
        width: 180,
        height: 50
    }
})


const player2 = new Character({
    position:{
        // v3.1: spawn ON the ground, right side, fully visible (was x=W-80, y=0)
        x: Math.round(worldW * 0.85) - 80,
        y: groundY() - 150
    },
    velocity: {
        x: 0,
        y: 0
    },
    offset: {
        x: 300,
        y: 0
    },
    sprites: buildSprites(characterP2),
    attackBox: {
        offset: {
            x: 0,
            y: 50
        },
        width: 180,
        height: 50
    }
})

// ================================ v3: per-fighter stats ===================================
// Nezuko: fast and nimble, lighter hits. Inosuke: slower, much heavier hits.
// Rengoku: heavy flame power. Giyu: calm, balanced water swordsman.
// v3.3: Kanao — fast flower precision. Shinobu — fastest, lightest hits,
// poison butterfly glow. (v4.2: roster is 8 fighters now.)
const fighterStats = {
    tanjiro: { damage: 4, speedMul: 1, attackCooldown: 700, attackGlow: '#4db2ff' },
    zenitsu: { damage: 4, speedMul: 1.1, attackCooldown: 600, attackGlow: '#ffe14d' },
    nezuko: { damage: 3, speedMul: 1.25, attackCooldown: 500, attackGlow: '#ff5fa2' },
    inosuke: { damage: 6, speedMul: 0.9, attackCooldown: 850, attackGlow: '#ff9a3d' },
    rengoku: { damage: 5, speedMul: 1.0, attackCooldown: 750, attackGlow: '#ff4d1c' },
    tomioka: { damage: 5, speedMul: 1.05, attackCooldown: 700, attackGlow: '#2f7bff' },
    kanao: { damage: 4, speedMul: 1.2, attackCooldown: 550, attackGlow: '#ff9ecf' },
    shinobu: { damage: 3, speedMul: 1.3, attackCooldown: 500, attackGlow: '#b46bff' }
}

function applyFighterStats(player, id) {
    const s = fighterStats[id] || fighterStats.tanjiro
    player.damage = s.damage
    player.attackCooldown = s.attackCooldown
    player.attackGlow = s.attackGlow
    player.movSpeed = speed * s.speedMul
}
applyFighterStats(player1, characterP1)
applyFighterStats(player2, characterP2)

// ================================ v3: match state =====================================
// intro -> fighting -> roundEnd -> (next round | matchEnd)
let matchState = 'intro'
let paused = false
let round = 1
let roundWins = { p1: 0, p2: 0 }
let roundResults = []
let shakeMag = 0
let hitStopUntil = 0
// v3.1: frame-driven intro + timer (see animate()). The old setTimeout intro
// and setTimeout timer ran on wall-clock time while the animation runs on
// frames — in a background tab or at low fps the timer ticked down while the
// fighters barely moved. Now both advance only when frames actually render.
let introFrame = 0
let timerAccum = 0
let lastFrameTime = 0

// v3.1: move x toward target by a fixed step — guaranteed to arrive, unlike the
// old asymptotic easing that made the walk-in look like running in place.
function approach(x, target, step) {
    if (x < target) return Math.min(target, x + step)
    if (x > target) return Math.max(target, x - step)
    return x
}

// ================================ HUD meters (Drive / SUPER / combo) ==================
const hudMeters = {
    p1: { drive: 0, super: 0, combo: 0, comboTimer: null },
    p2: { drive: 0, super: 0, combo: 0, comboTimer: null }
}

function renderHudMeters(side) {
    const m = hudMeters[side]
    document.querySelectorAll(`#drive-${side} .drive-seg`).forEach((seg, i) => {
        seg.classList.toggle('lit', i < m.drive)
    })
    const fill = document.querySelector(`#super-fill-${side}`)
    if (fill) fill.style.width = m.super + '%'
    const lvl = document.querySelector(`#super-level-${side}`)
    if (lvl) lvl.textContent = m.super === 0 ? 0 : 1 + Math.floor(m.super / 34)
    const meter = document.querySelector(`.super-${side}`)
    if (meter) meter.classList.toggle('ult-ready', m.super >= 100)
    const comboEl = document.querySelector(`#combo-${side}`)
    if (comboEl) {
        comboEl.textContent = m.combo > 1 ? m.combo + ' HITS' : ''
        comboEl.classList.toggle('show', m.combo > 1)
        if (m.combo > 1) {
            comboEl.classList.remove('pop')
            void comboEl.offsetWidth
            comboEl.classList.add('pop')
        }
    }
}

// v3: combo window 1.5s; getting hit resets YOUR combo; blocked hits build no combo
function registerHit(attackerSide, defenderSide, blocked) {
    const a = hudMeters[attackerSide]
    const d = hudMeters[defenderSide]
    if (blocked) {
        a.drive = Math.min(6, a.drive + 1)
        a.combo = 0
        renderHudMeters(attackerSide)
        renderHudMeters(defenderSide)
        return
    }
    a.drive = Math.min(6, a.drive + 1)
    a.super = Math.min(100, a.super + 12)
    d.super = Math.min(100, d.super + 6)
    a.combo++
    d.combo = 0
    clearTimeout(d.comboTimer)
    clearTimeout(a.comboTimer)
    a.comboTimer = setTimeout(() => {
        a.combo = 0
        renderHudMeters(attackerSide)
    }, 1500)
    renderHudMeters(attackerSide)
    renderHudMeters(defenderSide)
}

function renderPips() {
    document.querySelectorAll('#pips-p1 .pip').forEach((pip, i) => {
        pip.classList.toggle('won', i < roundWins.p1)
    })
    document.querySelectorAll('#pips-p2 .pip').forEach((pip, i) => {
        pip.classList.toggle('won', i < roundWins.p2)
    })
}

function updateRoundLabel() {
    const label = document.querySelector('.round-label')
    if (label) label.textContent = round === 3 ? 'FINAL ROUND' : 'ROUND ' + round
}

// ================================ v3: banners / shake / flash =========================
let bannerTimer = null
function showBanner(text, sub, ms) {
    const b = document.getElementById('round-banner')
    if (!b) return
    b.querySelector('.banner-text').textContent = text
    b.querySelector('.banner-sub').textContent = sub || ''
    b.classList.remove('show')
    void b.offsetWidth
    b.classList.add('show')
    clearTimeout(bannerTimer)
    if (ms) bannerTimer = setTimeout(hideBanner, ms)
}
function hideBanner() {
    const b = document.getElementById('round-banner')
    if (b) b.classList.remove('show')
}
function shake(mag) {
    if (dsSettings.effects) shakeMag = Math.max(shakeMag, mag)
}

// ================================ v3: rounds ==========================================
function startRound(n) {
    round = n
    matchState = 'intro'
    stopRoundTimer()
    // v3.6: a new round means the match-end screen is done — hide both
    // end photos (and the overlay) so no stale photo can ever leak into
    // the next round. In real play rematch() reloads the page, but this
    // keeps the state clean if startRound is ever reached another way.
    const loseArt0 = document.getElementById('match-lose-art')
    if (loseArt0) loseArt0.classList.remove('show')
    const winArt0 = document.getElementById('match-win-art')
    if (winArt0) winArt0.classList.remove('show')
    // v4.1 (restored from v3.7): also reset the YOU LOSE / YOU WIN fallback
    // texts (shown when the photo failed to load) and restore the photos.
    const loseFb0 = document.getElementById('match-lose-fallback')
    if (loseFb0) loseFb0.classList.remove('show')
    const winFb0 = document.getElementById('match-win-fallback')
    if (winFb0) winFb0.classList.remove('show')
    const loseImg0 = document.getElementById('match-lose-img')
    if (loseImg0) loseImg0.style.display = ''
    const winImg0 = document.getElementById('match-win-img')
    if (winImg0) winImg0.style.display = ''
    document.getElementById('match-end').classList.remove('show')
    for (const p of [player1, player2]) {
        p.health = 100
        p.velocity.x = 0
        p.velocity.y = 0
        p.canMove = false
        p.canAttack = true
        p.isAttacking = false
        p.blocking = false
        p.gotHit = false
        p.jumps = 2
        p.attackBox.width = 180
        p.fxTilt = 0
        p.fxScaleY = 1
        p.fxFlash = 0
        p.fxBounce = 0
        p.winPose = false
        // v3.2: force-reset the sprite state (frames, image, fx) BEFORE the
        // walk-in switch — otherwise a KO'd fighter frozen on the 'fall'
        // sprite never revives in the next round (round-2 bug).
        p.resetForRound()
    }
    // v3.1: spawn ON the ground, clearly on screen (15% / 85% of the width).
    // The old spawn (x=0 / x=W-80, y=0) put both fighters at the very top of
    // the screen, half behind the HUD, with ~700px to fall before they stood
    // on the floor — at low fps that looked like floating for seconds.
    player1.position.x = Math.round(worldW * 0.15)
    player1.position.y = groundY() - 150
    player2.position.x = Math.round(worldW * 0.85) - 80
    player2.position.y = groundY() - 150
    player1.direction = 1
    player2.direction = -1
    player1.switchSprite('run')
    player2.switchSprite('run-inverted')
    document.querySelector('.health-quantity-P1').style.width = '100%'
    document.querySelector('.health-quantity-P2').style.width = '100%'
    document.querySelector('.lose-health-P1').style.width = '100%'
    document.querySelector('.lose-health-P2').style.width = '100%'
    hudMeters.p1.combo = 0
    hudMeters.p2.combo = 0
    renderHudMeters('p1')
    renderHudMeters('p2')
    renderPips()
    updateRoundLabel()
    aiReset()
    const label = round === 3 ? 'FINAL ROUND' : 'ROUND ' + round
    // v3.1: the intro now advances by FRAMES inside animate() (walk-in, FIGHT
    // banner, control unlock). No more setTimeout chain — the old one fired on
    // wall-clock time even when no frames were rendering.
    introFrame = 0
    timerAccum = 0
    timer = 60
    timerRunning = false
    updateTimerDisplay()
    showBanner(label, STAGES[stageId].name, 0)
    // v3.4: SF6 announcer calls the round (bell fallback if the clip is
    // not loaded yet). Round 3 is the final round (best-of-3).
    if (!AudioEngine.announcer(AudioEngine.announcerClipForRound(round))) AudioEngine.bell()
}

function endRound(winnerSide, reason) {
    if (matchState !== 'fighting') return
    matchState = 'roundEnd'
    stopRoundTimer()
    const winner = winnerSide === 'p1' ? player1 : player2
    const loser = winnerSide === 'p1' ? player2 : player1
    roundWins[winnerSide]++
    roundResults.push({
        round: round,
        winner: winnerSide === 'p1' ? nameP1 : nameP2,
        reason: reason
    })
    renderPips()
    loser.switchSprite('fall')
    loser.canMove = false
    winner.canMove = false
    winner.switchSprite('win')
    CPUAI.moveDir = 0
    if (reason === 'ko') {
        showBanner('K.O.', '', 1500)
        // v3.4: "K.O." — "Perfect K.O." when the winner never took a hit
        if (!AudioEngine.announcer(AudioEngine.koClipFor(winner.health))) AudioEngine.ko()
        shake(14)
    } else {
        showBanner('TIME UP', '', 1500)
        AudioEngine.bell()
    }
    setTimeout(() => {
        if (matchState !== 'roundEnd') return
        hideBanner()
        if (roundWins.p1 === 2 || roundWins.p2 === 2) {
            endMatch(roundWins.p1 === 2 ? 'p1' : 'p2')
        } else {
            startRound(round + 1)
        }
    }, 2100)
}

// v4.1: image-failure fallbacks — if the end photo cannot be loaded (bad
// extraction, stale cache, missing file), the end screen must never be a
// blank gap: hide the broken image and show a big YOU LOSE / YOU WIN text
// in the same spot instead. Called from the img onerror handlers in
// game.html; the photo containers are hidden by default, so the fallback
// only ever becomes visible together with the photo (see endMatch).
// (Restored from v3.7 — the user's v4 was built on v3.6, which had none.)
function loseImgFallback() {
    const img = document.getElementById('match-lose-img')
    if (img) img.style.display = 'none'
    const fb = document.getElementById('match-lose-fallback')
    if (fb) fb.classList.add('show')
}
function winImgFallback() {
    const img = document.getElementById('match-win-img')
    if (img) img.style.display = 'none'
    const fb = document.getElementById('match-win-fallback')
    if (fb) fb.classList.add('show')
}

function endMatch(winnerSide) {
    matchState = 'matchEnd'
    stopRoundTimer()
    const winnerId = winnerSide === 'p1' ? characterP1 : characterP2
    const winnerName = winnerSide === 'p1' ? nameP1 : nameP2
    document.getElementById('match-winner-art').src = `../src/imagens/${winnerId}.png?v=4.4`
    document.getElementById('match-winner-name').textContent = winnerName.toUpperCase()
    document.getElementById('match-rounds').innerHTML = roundResults.map(r =>
        `<div class="match-round-row"><span>ROUND ${r.round}</span><span>${r.winner.toUpperCase()}</span><span>${r.reason === 'ko' ? 'K.O.' : r.winner === 'DRAW' ? 'DRAW' : 'TIME'}</span></div>`
    ).join('')
    // v3.5: LOSE screen — the user's own photo, shown ONLY when P1 loses
    // the whole match (VS CPU or VS P2). endMatch only runs once the match
    // is decided (2 round wins), so a single lost round never shows it.
    // On a loss the winner art steps aside so the photo is the focus; the
    // winner name, round list and buttons stay visible and working.
    const p1Lost = winnerSide !== 'p1'
    const loseArt = document.getElementById('match-lose-art')
    if (loseArt) loseArt.classList.toggle('show', p1Lost)
    const winnerArt = document.getElementById('match-winner-art-wrap')
    if (winnerArt) winnerArt.classList.toggle('hidden', p1Lost)
    // v3.6: WIN screen — the user's own photo, shown ONLY when P1 wins
    // the whole match (VS CPU or VS P2). Mirror of the v3.5 lose screen:
    // endMatch only runs once the match is decided (2 round wins), so a
    // single won round never shows it. Unlike a loss, the winner portrait
    // stays visible below the photo (v3.5 K6), so the win screen is the
    // photo on top, then the winner art, name, rounds and buttons.
    const p1Won = winnerSide === 'p1'
    const winArt = document.getElementById('match-win-art')
    if (winArt) winArt.classList.toggle('show', p1Won)
    document.getElementById('match-end').classList.add('show')
    const winner = winnerSide === 'p1' ? player1 : player2
    winner.switchSprite('win')
    AudioEngine.win()
}

// called by the timer in utils.js when it hits 0
function onTimeUp() {
    if (matchState !== 'fighting') return
    if (player1.health > player2.health) endRound('p1', 'time')
    else if (player2.health > player1.health) endRound('p2', 'time')
    else {
        // draw round: replay it, no pip awarded
        roundResults.push({ round: round, winner: 'DRAW', reason: 'time' })
        matchState = 'roundEnd'
        stopRoundTimer()
        showBanner('DRAW', '', 1300)
        AudioEngine.bell()
        setTimeout(() => {
            if (matchState !== 'roundEnd') return
            hideBanner()
            startRound(round)
        }, 1500)
    }
}

// ================================ v3: pause ===========================================
// v4.2: pause-menu tutorial overlay — the full controls list. Opens above
// the pause menu; the game stays paused while it is open. Esc/P while it is
// open just closes it (the match stays paused behind it).
function pauseTutorialOpen() {
    const t = document.getElementById('pause-tutorial')
    return !!(t && t.classList.contains('show'))
}
function openPauseTutorial() {
    const t = document.getElementById('pause-tutorial')
    if (t) t.classList.add('show')
    AudioEngine.click()
}
function closePauseTutorial() {
    const t = document.getElementById('pause-tutorial')
    if (t) t.classList.remove('show')
    AudioEngine.click()
}
function togglePause() {
    // v4.2: Esc/P with the tutorial open only closes the tutorial — the
    // game stays paused (the pause menu is still behind it).
    if (paused && pauseTutorialOpen()) {
        closePauseTutorial()
        return
    }
    if (matchState !== 'fighting' && !paused) return
    paused = !paused
    const menu = document.getElementById('pause-menu')
    if (paused) {
        for (const k in keys) keys[k].pressed = false
        player1.blocking = false
        player2.blocking = false
        CPUAI.moveDir = 0
        // v4.4: drop any held touch inputs so nothing stays "stuck" after resume
        if (typeof releaseStick === 'function') releaseStick()
        if (typeof atkHeld !== 'undefined') atkHeld = false
        document.getElementById('pause-stats').innerHTML =
            `<div>${nameP1} vs ${nameP2}</div>` +
            `<div>ROUND ${round} &bull; WINS ${roundWins.p1} - ${roundWins.p2}</div>` +
            `<div>TIME ${timer}s &bull; STAGE ${STAGES[stageId].name}</div>` +
            `<div>MODE ${gameMode === 'cpu' ? 'VS CPU (' + CPUAI.level.toUpperCase() + ')' : 'VS PLAYER 2'}</div>`
        menu.classList.add('show')
        // v3.4: pause menu plays Gurenge (falls back to the menu theme)
        AudioEngine.stopMusic()
        if (!AudioEngine.startGurenge()) AudioEngine.startMenuMusic()
        AudioEngine.click()
    } else {
        // v4.2: resuming always closes the tutorial overlay too
        const tut = document.getElementById('pause-tutorial')
        if (tut) tut.classList.remove('show')
        menu.classList.remove('show')
        // v3.4: resume — Gurenge off, fight music back on
        AudioEngine.stopGurenge()
        AudioEngine.startFightMusic()
        AudioEngine.click()
    }
}

// ================================ v3: specials & ultimates ============================
function trySpecial(player, side) {
    if (!player.canAttack || !player.canMove) return false
    if (hudMeters[side].super < 34) return false
    const foe = side === 'p1' ? player2 : player1
    player.direction = foe.position.x >= player.position.x ? 1 : -1
    hudMeters[side].super -= 34
    renderHudMeters(side)
    player.attackBox.width = 260
    player.attack('special')
    player.switchSprite('special')
    AudioEngine.special()
    shake(6)
    return true
}

function tryUltimate(player, side) {
    if (!player.canAttack || !player.canMove) return false
    if (hudMeters[side].super < 100) return false
    const foe = side === 'p1' ? player2 : player1
    player.direction = foe.position.x >= player.position.x ? 1 : -1
    hudMeters[side].super = 0
    renderHudMeters(side)
    player.attackBox.width = 320
    player.attack('ultimate')
    player.switchSprite('ultimate')
    const flash = document.getElementById('ult-flash')
    flash.style.background = `radial-gradient(circle, ${player.attackGlow}66, transparent 70%)`
    flash.classList.remove('flash')
    void flash.offsetWidth
    flash.classList.add('flash')
    // cinematic freeze: neither fighter can move for a beat
    player1.canMove = false
    player2.canMove = false
    setTimeout(() => {
        if (matchState === 'fighting') {
            player1.canMove = true
            player2.canMove = true
        }
    }, 500)
    AudioEngine.ultimate()
    shake(16)
    return true
}

// ================================ v3: hit resolution ==================================
function applyHit(attacker, defender, aSide, dSide, attackType) {
    const mult = attackType === 'ultimate' ? 6
        : attackType === 'special' ? 3
        : attackType === 'heavy' ? 1.6 : 1
    const bonus = Math.floor(hudMeters[aSide].combo / 3)
    const dmg = Math.round(attacker.damage * mult) + bonus
    const wasBlocking = defender.blocking && attackType !== 'ultimate'
    const actual = defender.takeHit(dmg, { unblockable: attackType === 'ultimate' })
    registerHit(aSide, dSide, wasBlocking)
    const fillSel = dSide === 'p1' ? '.health-quantity-P1' : '.health-quantity-P2'
    const ghostSel = dSide === 'p1' ? '.lose-health-P1' : '.lose-health-P2'
    document.querySelector(fillSel).style.width = Math.max(0, defender.health) + '%'
    setTimeout(() => {
        document.querySelector(ghostSel).style.width = Math.max(0, defender.health) + '%'
    }, 1000)
    const bar = document.querySelector(dSide === 'p1' ? '.player1-info' : '.player2-info')
    bar.classList.add('tremer')
    setTimeout(() => bar.classList.remove('tremer'), 500)
    if (wasBlocking) {
        AudioEngine.block()
    } else if (attackType === 'heavy') {
        AudioEngine.heavyHit()
        shake(7)
        hitStopUntil = performance.now() + 80
    } else if (attackType === 'special') {
        shake(10)
        hitStopUntil = performance.now() + 90
    } else if (attackType === 'ultimate') {
        shake(16)
        hitStopUntil = performance.now() + 120
    } else {
        AudioEngine.hit()
        hitStopUntil = performance.now() + 45
    }
    attacker.isAttacking = false
    if (defender.health <= 0) {
        defender.health = 0
        document.querySelector(fillSel).style.width = '0%'
        endRound(aSide, 'ko')
    }
}

const keys = {
    a: {
        pressed: false
    },
    d: {
        pressed: false,
    },
    space: {
        pressed: false
    },
    ArrowLeft: {
        pressed: false
    },
    ArrowRight: {
        pressed: false
    },
    three: {
        pressed: false
    },
    Control: {
        pressed: false
    }
}

function isOnGround(player){
    // v3.1: the floor is the stage art's floor line (a fraction of the height),
    // not a fixed 200px from the bottom — that only matched ~780px windows.
    return player.position.y + player.height + player.velocity.y >= groundY()
}


player1.direction = 1
player2.direction = -1


// v4.5: ONE game tick. Desktop calls it once per screen frame with the real frame
// time (exactly the old behaviour). Phones call it at a fixed 60 Hz (see animate()),
// so the fight runs at the right speed on 60 / 90 / 120 Hz screens and a slow phone
// catches up instead of playing in slow motion.
function gameStep(dt) {
    const now = performance.now()
    const frozen = now < hitStopUntil
    // world-space drawing: on phones renderScale shrinks the world into the small
    // internal canvas; on PC it is 1 (identity)
    context.setTransform(renderScale, 0, 0, renderScale, 0, 0)
    context.fillStyle = `black`
    context.fillRect(0,0,worldW,worldH)
    context.save()
    if (shakeMag > 0.3 && dsSettings.effects) {
        context.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag)
        shakeMag *= 0.88
    } else {
        shakeMag = 0
    }
    // v3.1: draw the pre-rendered stage (see renderBgCache) instead of
    // re-scaling the JPEG every frame.
    if (drawEnabled && bgCacheReady) context.drawImage(bgCache, 0, 0, worldW, worldH)
    else background.update()
    if (frozen || paused) {
        // frozen frame (hit-stop or pause menu open)
        player1.draw()
        player2.draw()
        context.restore()
        return
    }
    player1.update()
    player2.update()

    // ---- v3.1 intro: frame-driven walk-in at constant speed (guaranteed to
    // arrive — the old asymptotic easing never quite reached its target, so the
    // fighters looked like they were running in place). FIGHT appears on frame
    // 55, controls unlock on frame 75. No setTimeouts: the intro can no longer
    // run ahead of (or behind) the rendered frames.
    if (matchState === 'intro') {
        introFrame++
        const p1Target = Math.round(worldW * 0.24)
        const p2Target = Math.round(worldW * 0.76) - 80
        const step = Math.max(4, worldW * 0.006)
        player1.position.x = approach(player1.position.x, p1Target, step)
        player2.position.x = approach(player2.position.x, p2Target, step)
        if (player1.position.x === p1Target) player1.switchSprite('idle')
        if (player2.position.x === p2Target) player2.switchSprite('idle-inverted')
        if (introFrame === 55) {
            showBanner('FIGHT!', '', 0)
            // v3.4: SF6 "Fight!" announcer (bell fallback if clip not loaded)
            if (!AudioEngine.announcer('fight')) AudioEngine.bell()
        }
        if (introFrame >= 75) {
            matchState = 'fighting'
            player1.canMove = true
            player2.canMove = true
            hideBanner()
            startRoundTimer()
            timerAccum = 0
        }
        context.restore()
        return
    }

    if (matchState !== 'fighting') {
        // roundEnd / matchEnd: poses play out, no input
        context.restore()
        return
    }

    // v3.1: frame-driven round timer — ticks in real time (dt) but ONLY while
    // frames render, so it can never run ahead of the animation the way the
    // old setTimeout timer did (timer 97 while the fighters were still falling).
    if (timerRunning) {
        timerAccum += dt
        if (timerAccum >= 1000) {
            timerAccum -= 1000
            if (timer > 0) {
                timer--
                updateTimerDisplay()
                if (timer <= 0) {
                    timerRunning = false
                    onTimeUp()
                }
            }
        }
    }

    player1.velocity.x = 0
    player2.velocity.x = 0
    
    //Player 1 movement
    if (player1.blocking && isOnGround(player1)) {
        player1.velocity.x = 0
        player1.switchSprite('block')
    } else if(keys.a.pressed && player1.lastKey === `a` && player1.canMove){
        player1.velocity.x = -player1.movSpeed
        player1.direction = -1
        if(isOnGround(player1)){ player1.switchSprite(`run-inverted`) }

    } else if (keys.d.pressed && player1.lastKey === `d` && player1.canMove){
        player1.velocity.x = player1.movSpeed
        player1.direction = 1
        if(isOnGround(player1)){ player1.switchSprite(`run`) }
    } else if (isOnGround(player1)){
        if(player1.direction === -1){
            player1.switchSprite(`idle-inverted`)
        } else {
            player1.switchSprite(`idle`)
        }
    }

    //Player 1 jump
    if(!player1.blocking && (player1.velocity.y < 0 || player1.velocity.y > 0 && player1.canMove)) {
        if(player1.direction === -1){
            player1.switchSprite(`jump-inverted`)
        } else {
            player1.switchSprite(`jump`)
        }
    }

    
    //Player 2 movement
    if (player2.blocking && isOnGround(player2)) {
        player2.velocity.x = 0
        player2.switchSprite('block')
    } else if(keys.ArrowLeft.pressed && player2.lastKey === `ArrowLeft` && player2.canMove){
        player2.velocity.x = -player2.movSpeed
        player2.direction = -1
        if(isOnGround(player2)){ player2.switchSprite(`run-inverted`) }
    } else if (keys.ArrowRight.pressed && player2.lastKey === `ArrowRight` && player2.canMove){
        player2.velocity.x = player2.movSpeed
        player2.direction = 1
        if(isOnGround(player2)){ player2.switchSprite(`run`) }
    } else if (isOnGround(player2)){

        if(player2.direction === -1){
            player2.switchSprite(`idle-inverted`)
        } else {
            player2.switchSprite(`idle`)
        }
    }
    //Player 2 jump
    if(!player2.blocking && (player2.velocity.y < 0 || player2.velocity.y > 0)) {
        if(player2.direction === -1){
            player2.switchSprite(`jump-inverted`)
        } else {
            player2.switchSprite(`jump`)
        }
    }

    // v3: CPU AI drives Player 2 in VS CPU mode
    if (gameMode === 'cpu') aiUpdate(performance.now())

    // ================================   Detect for collision     ===================================

    //PLAYER 1 COLLISION
    if (
        rectangularCollision({
            rectangle1: player1,
            rectangle2: player2
        }) && 
        player1.isAttacking && (player1.framesCurrent === 4 || player1.sprites.attack.framesMax === 1) && player2.health > 0
        ) {
            applyHit(player1, player2, 'p1', 'p2', player1.attackType || 'normal')
    }

    if(player1.isAttacking && (player1.framesCurrent === 4 || (player1.sprites.attack.framesMax === 1 && performance.now() - player1.attackStartedAt > 400))){
        player1.isAttacking = false
    }

    //PLAYER 2 COLLISION
    if (
        rectangularCollision({
            rectangle1: player2,
            rectangle2: player1
        }) && 
        player2.isAttacking && (player2.framesCurrent === 4 || player2.sprites.attack.framesMax === 1) && player1.health > 0
        ) {
            applyHit(player2, player1, 'p2', 'p1', player2.attackType || 'normal')
    }

    if(player2.isAttacking && (player2.framesCurrent === 4 || (player2.sprites.attack.framesMax === 1 && performance.now() - player2.attackStartedAt > 400))){
        player2.isAttacking = false
    }

    // v4.4: attack-box orientation, applied immediately.
    // Old code did this with two setTimeout()s EVERY frame (~240 timers a
    // second — a real drag on phones) and used a fixed -180 offset when
    // facing left, so a left-facing Special/Ultimate (wider box) reached
    // no further than a normal hit. The CPU usually stands on the right and
    // attacks left, so its Special/Ultimate were much shorter than yours.
    // Facing right the box starts 80px in front; facing left it is the exact
    // mirror (offset = -width), so both directions have the same reach.
    {
        const p1FacesRight = player1.position.x <= player2.position.x
        const p2FacesRight = player1.position.x >= player2.position.x
        player1.attackBox.offset.x = p1FacesRight ? 80 : -player1.attackBox.width
        player2.attackBox.offset.x = p2FacesRight ? 80 : -player2.attackBox.width
    }

    context.restore()
}

function animate() {
    window.requestAnimationFrame(animate)
    const now = performance.now()
    // v3.1: frame time (capped at 100ms) — drives the round timer, so the timer
    // can only tick while frames are actually rendering.
    const frameDt = lastFrameTime ? Math.min(now - lastFrameTime, 100) : 16.7
    lastFrameTime = now
    if (!IS_TOUCH_DEVICE) {
        gameStep(frameDt)
        return
    }
    // ---- v4.5 phone loop: fixed 60 Hz logic, draw only the newest step ----
    // +2.5ms tolerance so a 60 Hz screen's tiny timing jitter never skips a step.
    stepAcc += frameDt
    let steps = Math.floor((stepAcc + 2.5) / STEP_MS)
    if (steps <= 0) return                       // 90/120 Hz screens: in-between frames do nothing
    if (steps > 3) { steps = 3; stepAcc = 0 }    // very slow phone: don't spiral, just catch up 3 ticks
    else stepAcc = Math.max(-3, stepAcc - steps * STEP_MS)
    for (let i = 0; i < steps; i++) {
        drawEnabled = (i === steps - 1)
        gameStep(STEP_MS)
    }
    drawEnabled = true
}
const STEP_MS = 1000 / 60
let stepAcc = 0

animate()
startRound(1)



let controlSwitch = 0

function p1NormalAttack() {
    player1.attackBox.width = 180
    player1.attack('normal')
    if(player1.position.x + player1.width <= player2.position.x + player2.width) {
        player1.switchSprite(`attack`)
    } else {
        player1.switchSprite(`attack-inverted`)
    }
}

function p1HeavyAttack() {
    player1.attackBox.width = 180
    player1.attack('heavy')
    player1.direction = player1.position.x + player1.width <= player2.position.x + player2.width ? 1 : -1
    player1.switchSprite(`attack2`)
}

// v4.2: P1 jump / block as named actions — the keyboard handler AND the
// mobile touch buttons call these, so touch and keyboard behave identically.
function p1Jump() {
    if (player1.jumps > 0 && player1.canMove) {
        player1.velocity.y = jumpHeight
        player1.jumps--
        AudioEngine.jump()
    }
}
function p1BlockStart() {
    if (!player1.isAttacking) {
        player1.blocking = true
        player1.switchSprite('block')
    }
}
function p1BlockEnd() {
    player1.blocking = false
}

function p2NormalAttack() {
    player2.attackBox.width = 180
    player2.attack('normal')
    if(player1.position.x + player1.width >= player2.position.x + player2.width) {
        player2.switchSprite(`attack`)
    } else {
        player2.switchSprite(`attack-inverted`)
    }
}

function p2HeavyAttack() {
    player2.attackBox.width = 180
    player2.attack('heavy')
    player2.direction = player1.position.x + player1.width >= player2.position.x + player2.width ? -1 : 1
    player2.switchSprite(`attack2`)
}

window.addEventListener('keydown', (event) =>{
    if (event.key === 'Escape' || event.key === 'p' || event.key === 'P') {
        togglePause()
        return
    }
    if (event.repeat) return
    AudioEngine.unlock()
    // v3.1: MOVEMENT keys are recorded ALWAYS — even during the intro, the
    // pause menu, or between rounds. This is the "controls not working" fix:
    // the old handler returned early unless a round was fighting, so a key
    // pressed (or already held) during the intro was swallowed and holding it
    // fired no new keydown after FIGHT appeared. Attacks, jumps, blocks and
    // specials are still gated on a live round (the `fighting` flag below).
    const fighting = !paused && matchState === 'fighting'
    //Player 1 keys
    switch (event.key) {
        case `Control`:
            keys.Control.pressed = true
            controlSwitch++
            break

        case `d`:
            if(keys.d.pressed === false) {
                player1.rightClickCount++
                setTimeout(() => {
                    player1.rightClickCount = 0
                }, 300);
            }
            keys.d.pressed = true
            player1.lastKey = `d`
            break

        case `D`:
            if(keys.d.pressed === false) {
                player1.rightClickCount++
                setTimeout(() => {
                    player1.rightClickCount = 0
                }, 300);
            }
            keys.d.pressed = true
            player1.lastKey = `d`
            break

        case `a`:
            if(keys.a.pressed === false) {
                player1.leftClickCount++
                setTimeout(() => {
                    player1.leftClickCount = 0
                }, 300);
            }
            keys.a.pressed = true
            player1.lastKey = `a`
            break

        case `A`:
            if(keys.a.pressed === false) {
                player1.leftClickCount++
                setTimeout(() => {
                    player1.leftClickCount = 0
                }, 300);
            }
            keys.a.pressed = true
            player1.lastKey = `a`
            break

        case `w`:
            if(fighting) p1Jump()
            break

        case `W`:
            if(fighting) p1Jump()
            break

        case `s`:
        case `S`:
            if (fighting) p1BlockStart()
            break

        case ` `:
            if(fighting && player1.canAttack && player1.canMove && keys.space.pressed === false){
                p1NormalAttack()
            }
            keys.space.pressed = true
        break

        // v3.1: alternate attack keys for P1 (same moves as Space / F / E)
        case `j`:
        case `J`:
            if(fighting && player1.canAttack && player1.canMove){
                p1NormalAttack()
            }
            break

        case `f`:
        case `F`:
            if(fighting && player1.canAttack && player1.canMove){
                p1HeavyAttack()
            }
            break

        case `k`:
        case `K`:
            if(fighting && player1.canAttack && player1.canMove){
                p1HeavyAttack()
            }
            break

        // v4.4: Special Attack is SHIFT only now (E and L removed — the
        // user asked for one key only). Still needs 1 SUPER level.
        case `Shift`:
            if (fighting) trySpecial(player1, 'p1')
            break

        case `q`:
        case `Q`:
            if (fighting) tryUltimate(player1, 'p1')
            break

        case `t`:
        case `T`:
            if (fighting) player1.switchSprite('taunt')
            break

    //Player 2 keys (ignored in VS CPU mode — the AI drives P2)
        case `ArrowRight`:
            if (gameMode === 'cpu') break
            if(keys.ArrowRight.pressed === false) {
                player2.rightClickCount++
                setTimeout(() => {
                    player2.rightClickCount = 0
                }, 300);
            }
            keys.ArrowRight.pressed = true
            player2.lastKey = `ArrowRight`
            break

        case `ArrowLeft`:
            if (gameMode === 'cpu') break
            if(keys.ArrowLeft.pressed === false) {
                player2.leftClickCount++
                setTimeout(() => {
                    player2.leftClickCount = 0
                }, 300);
            }
            keys.ArrowLeft.pressed = true
            player2.lastKey = `ArrowLeft`
            break

        case `ArrowUp`:
            if (gameMode === 'cpu') break
            if(fighting && player2.jumps>0 && player2.canMove){
                player2.velocity.y = jumpHeight
                player2.jumps--
                AudioEngine.jump()
            }
            break

        case `ArrowDown`:
            if (gameMode === 'cpu') break
            if (fighting && !player2.isAttacking) {
                player2.blocking = true
                player2.switchSprite('block')
            }
            break

        case `3`:
            if (gameMode === 'cpu') break
            if(fighting && player2.canAttack && player2.canMove && keys.three.pressed === false){
                p2NormalAttack()
            }
            keys.three.pressed = true
            break

        case `0`:
            if (gameMode === 'cpu') break
            if(fighting && player2.canAttack && player2.canMove){
                p2HeavyAttack()
            }
            break

        case `1`:
            if (gameMode === 'cpu') break
            if (fighting) trySpecial(player2, 'p2')
            break

        case `2`:
            if (gameMode === 'cpu') break
            if (fighting) tryUltimate(player2, 'p2')
            break

        case `9`:
            if (gameMode === 'cpu') break
            if (fighting) player2.switchSprite('taunt')
            break
    }
})

window.addEventListener(`keyup`, (event) =>{
    switch (event.key) {
        //Player 1 keys
        case `d`:
            keys.d.pressed = false
            break
        case `D`:
            keys.d.pressed = false
            break
        case `a`:
            keys.a.pressed = false
            break
        case `A`:
            keys.a.pressed = false
            break
        case ' ':
            keys.space.pressed = false
            break
        case 's':
        case 'S':
            p1BlockEnd()
            break

        //Player 2 keys
        case `ArrowRight`:
            keys.ArrowRight.pressed = false
            break
        case `ArrowLeft`:
            keys.ArrowLeft.pressed = false
            break
        case '3':
            keys.three.pressed = false
            break
        case 'ArrowDown':
            player2.blocking = false
            break
    }

})

// clear stuck keys if the window loses focus (e.g. Alt-Tab mid-fight)
window.addEventListener('blur', () => {
    for (const k in keys) keys[k].pressed = false
    player1.blocking = false
    player2.blocking = false
})

// v3.1: keep the fight on screen when the window is resized — re-render the
// stage cache, clamp the fighters inside the canvas, and re-ground anyone
// standing on the floor (the old code never handled resize at all).
window.addEventListener('resize', () => {
    sizeWorld()
    renderBgCache()
    for (const p of [player1, player2]) {
        p.position.x = Math.max(0, Math.min(worldW - p.width, p.position.x))
        if (isOnGround(p)) p.position.y = groundY() - p.height
    }
})

// fight music starts on load (page opens after a click) + on first gesture
AudioEngine.unlock()
AudioEngine.startFightMusic()
document.addEventListener('pointerdown', function once(){
    AudioEngine.unlock()
    AudioEngine.startFightMusic()
    document.removeEventListener('pointerdown', once)
})
document.addEventListener('keydown', function onceKey(){
    AudioEngine.unlock()
    AudioEngine.startFightMusic()
    document.removeEventListener('keydown', onceKey)
})

// ================================ v4.4: left-click attack =====================
// P1's normal attack also works with a left mouse click on the fight area
// (same move as SPACE/J — the keyboard keeps working too). The listener is
// on the canvas itself, so clicks on UI (pause button, menu buttons, end
// screen buttons, HUD) never reach it — every layer above the canvas has
// pointer-events:none except real buttons — and the fightingNow() guard
// keeps clicks out during the intro, round end, match end and pause.
canvas.addEventListener('pointerdown', (event) => {
    // v4.4: real mouse only — on a phone a tap on the arena used to fire a
    // synthesized mousedown and trigger a stray attack.
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    if (!fightingNow()) return
    if (player1.canAttack && player1.canMove) p1NormalAttack()
})

// ================================ v4.4: mobile touch controls =================
// Rebuilt for v4.4. Same idea (a stick on the left, buttons on the right,
// everything wired to the SAME functions as the keyboard) but:
//   * FLOATING STICK  — touch anywhere on the left side and the stick
//     appears under your thumb. Left/right = move, push UP = jump,
//     push DOWN = block, flick the same direction twice = dash.
//   * DASH button     — mobile could not dash at all before.
//   * Buttons no longer drop when your thumb slides a little (pointer
//     capture instead of pointerleave) — this was the "block keeps letting
//     go" problem.
//   * INPUT BUFFER    — a tap during attack recovery is remembered for
//     0.28s and fires the moment you can act, so presses are not eaten.
//   * HOLD ATK        — hold the big ATK button to keep attacking.
//   * Auto-pause when the app is backgrounded or the phone is in portrait;
//     "rotate your phone" hint; optional fullscreen from the pause menu.
//   * Touch UI shows for real touch screens only (a mouse on a touch laptop
//     keeps the clean desktop screen).
let touchMode = false
function enableTouchMode() {
    if (touchMode) return
    touchMode = true
    document.body.classList.add('touch')
    layoutStick()
}
const looksTouch = !!(window.matchMedia && (
    window.matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && !window.matchMedia('(hover: hover)').matches)))
window.addEventListener('touchstart', enableTouchMode, { passive: true, once: true })
function fightingNow() { return !paused && matchState === 'fighting' }
function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms) } catch (_) {} }

// ---- extra P1 actions (same rules as the keyboard, shared with touch) ----
let p1LastDashAt = 0
function p1Dash(dir) {
    const now = performance.now()
    if (!player1.canMove || player1.isAttacking || now - p1LastDashAt < 700) return false
    p1LastDashAt = now
    const d = dir || (player1.position.x <= player2.position.x ? 1 : -1)
    player1.direction = d
    if (d === 1) {
        player1.rightClickCount = 2
        setTimeout(() => { player1.rightClickCount = 0 }, 260)
    } else {
        player1.leftClickCount = 2
        setTimeout(() => { player1.leftClickCount = 0 }, 260)
    }
    AudioEngine.dash()
    return true
}

// ---- input buffer + hold-to-attack, pumped once per frame ----
let touchBuffered = null
let atkHeld = false
function canActNow() { return player1.canAttack && player1.canMove && !player1.gotHit }
function bufferedAct(fn) {
    if (!fightingNow()) return
    if (canActNow()) { touchBuffered = null; fn() }
    else touchBuffered = { fn: fn, until: performance.now() + 280 }
}
;(function touchPump() {
    window.requestAnimationFrame(touchPump)
    if (!fightingNow()) { touchBuffered = null; return }
    if (touchBuffered) {
        if (performance.now() > touchBuffered.until) touchBuffered = null
        else if (canActNow()) { const f = touchBuffered.fn; touchBuffered = null; f() }
    }
    if (atkHeld && !touchBuffered && canActNow()) p1NormalAttack()
})()

// ---- floating virtual stick ----
const stickZone = document.getElementById('touch-stick-zone')
const stickBase = document.getElementById('touch-stick-base')
const stickKnob = document.getElementById('touch-stick-knob')
const STICK_R = 52          // knob travel (px)
const STICK_DEAD = 15       // dead zone before a direction registers
let stickPointer = null
let stickJumped = false
let stickBlocking = false
let btnBlocking = false
let stickDirNow = 0

function layoutStick() {
    // park the stick at its resting place (bottom-left) when nobody holds it
    if (!stickZone || !stickBase || stickPointer !== null) return
    const r = stickZone.getBoundingClientRect()
    placeStick(Math.min(96, r.width * 0.4), r.height - 96, false)
}
function placeStick(x, y, floating) {
    stickBase.style.left = x + 'px'
    stickBase.style.top = y + 'px'
    stickBase.classList.toggle('floating', !!floating)
}
function applyStick(dx, dy) {
    // horizontal: hysteresis so a thumb jitter around the dead zone cannot
    // create accidental dashes (a dash = two quick fresh presses)
    const wasL = keys.a.pressed, wasR = keys.d.pressed
    const left = dx < -(wasL ? STICK_DEAD * 0.5 : STICK_DEAD)
    const right = dx > (wasR ? STICK_DEAD * 0.5 : STICK_DEAD)
    if (left && !wasL) {
        player1.leftClickCount++
        setTimeout(() => { player1.leftClickCount = 0 }, 300)
    }
    if (right && !wasR) {
        player1.rightClickCount++
        setTimeout(() => { player1.rightClickCount = 0 }, 300)
    }
    keys.a.pressed = left
    keys.d.pressed = right
    if (left) player1.lastKey = 'a'
    if (right) player1.lastKey = 'd'
    stickDirNow = left ? -1 : right ? 1 : 0
    // push up = jump (once per push)
    if (dy < -34 && !stickJumped) {
        stickJumped = true
        if (fightingNow()) p1Jump()
    } else if (dy > -STICK_DEAD) {
        stickJumped = false
    }
    // push down = block (hold)
    const wantBlock = dy > (stickBlocking ? 24 : 36)
    if (wantBlock && !stickBlocking) {
        stickBlocking = true
        if (fightingNow()) p1BlockStart()
    } else if (!wantBlock && stickBlocking) {
        stickBlocking = false
        if (!btnBlocking) p1BlockEnd()
    }
    // draw the knob (clamped to the stick radius)
    const len = Math.hypot(dx, dy) || 1
    const cl = Math.min(len, STICK_R)
    stickKnob.style.transform = 'translate(' + (dx / len * cl) + 'px, ' + (dy / len * cl) + 'px)'
}
function releaseStick() {
    stickPointer = null
    stickJumped = false
    stickDirNow = 0
    keys.a.pressed = false
    keys.d.pressed = false
    if (stickBlocking) {
        stickBlocking = false
        if (!btnBlocking) p1BlockEnd()
    }
    stickKnob.style.transform = 'translate(0px, 0px)'
    layoutStick()
}
;(function initStick() {
    if (!stickZone || !stickBase || !stickKnob) return
    let cx = 0, cy = 0     // stick centre (client px)
    stickZone.addEventListener('pointerdown', (e) => {
        if (stickPointer !== null) return
        e.preventDefault()
        stickPointer = e.pointerId
        try { stickZone.setPointerCapture(e.pointerId) } catch (_) {}
        const r = stickZone.getBoundingClientRect()
        // the stick appears where the thumb lands (kept inside the zone)
        const m = 62
        cx = Math.max(r.left + m, Math.min(r.right - m, e.clientX))
        cy = Math.max(r.top + m, Math.min(r.bottom - m, e.clientY))
        placeStick(cx - r.left, cy - r.top, true)
        applyStick(e.clientX - cx, e.clientY - cy)
    })
    stickZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== stickPointer) return
        e.preventDefault()
        let dx = e.clientX - cx, dy = e.clientY - cy
        // drag the centre along if the thumb runs far past the rim, so a
        // long slide never needs a re-grip
        const len = Math.hypot(dx, dy)
        const FOLLOW = STICK_R * 1.6
        if (len > FOLLOW) {
            const k = (len - FOLLOW) / len
            cx += dx * k
            cy += dy * k
            const r = stickZone.getBoundingClientRect()
            placeStick(cx - r.left, cy - r.top, true)
            dx = e.clientX - cx
            dy = e.clientY - cy
        }
        applyStick(dx, dy)
    })
    const end = (e) => { if (e.pointerId === stickPointer) releaseStick() }
    stickZone.addEventListener('pointerup', end)
    stickZone.addEventListener('pointercancel', end)
    stickZone.addEventListener('lostpointercapture', end)
    stickZone.addEventListener('contextmenu', (e) => e.preventDefault())
})()

// ---- action buttons ----
;(function initTouchButtons() {
    function bind(id, down, up) {
        const el = document.getElementById(id)
        if (!el) return
        let pid = null
        el.addEventListener('pointerdown', (e) => {
            if (pid !== null) return
            e.preventDefault()
            pid = e.pointerId
            try { el.setPointerCapture(e.pointerId) } catch (_) {}   // thumb can slide without dropping the button
            el.classList.add('active')
            vibrate(8)
            AudioEngine.unlock()
            down()
        })
        const release = (e) => {
            if (e && e.pointerId !== pid) return
            if (pid === null) return
            pid = null
            el.classList.remove('active')
            if (up) up()
        }
        el.addEventListener('pointerup', release)
        el.addEventListener('pointercancel', release)
        el.addEventListener('lostpointercapture', release)
        el.addEventListener('contextmenu', (e) => e.preventDefault())
    }
    bind('touch-btn-attack',
        () => { atkHeld = true; bufferedAct(p1NormalAttack) },
        () => { atkHeld = false })
    bind('touch-btn-heavy', () => bufferedAct(p1HeavyAttack))
    bind('touch-btn-special', () => bufferedAct(() => trySpecial(player1, 'p1')))
    bind('touch-btn-ultimate', () => bufferedAct(() => tryUltimate(player1, 'p1')))
    bind('touch-btn-jump', () => { if (fightingNow()) p1Jump() })
    bind('touch-btn-dash', () => { if (fightingNow()) p1Dash(stickDirNow) })
    bind('touch-btn-block',
        () => { btnBlocking = true; if (fightingNow()) p1BlockStart() },
        () => { btnBlocking = false; if (!stickBlocking) p1BlockEnd() })
    const fullBtn = document.getElementById('touch-btn-full')
    if (fullBtn) {
        fullBtn.addEventListener('click', (e) => { e.preventDefault(); toggleFullscreen() })
        fullBtn.addEventListener('contextmenu', (e) => e.preventDefault())
    }
    const pauseBtn = document.getElementById('touch-btn-pause')
    if (pauseBtn) {
        pauseBtn.addEventListener('click', (e) => { e.preventDefault(); togglePause() })
        pauseBtn.addEventListener('contextmenu', (e) => e.preventDefault())
    }
})()

// ---- never lose a fight to a phone call / app switch / wrong orientation ----
function isPortraitTouch() { return document.body.classList.contains('touch') && window.innerHeight > window.innerWidth }
document.addEventListener('visibilitychange', () => {
    if (document.hidden && fightingNow()) togglePause()
})
function autoPauseIfPortrait() {
    if (isPortraitTouch() && fightingNow()) togglePause()
}
window.addEventListener('resize', autoPauseIfPortrait)
window.addEventListener('orientationchange', () => setTimeout(autoPauseIfPortrait, 200))
window.addEventListener('resize', layoutStick)
// stop long-press menus / text selection / pinch on the fight screen
document.addEventListener('contextmenu', (e) => e.preventDefault())
document.addEventListener('gesturestart', (e) => e.preventDefault())

// fullscreen (pause menu button, touch devices) — also asks for landscape
function toggleFullscreen() {
    const d = document
    const el = d.documentElement
    const full = d.fullscreenElement || d.webkitFullscreenElement
    try {
        if (!full) {
            const req = el.requestFullscreen || el.webkitRequestFullscreen
            if (req) {
                const pr = req.call(el)
                if (pr && pr.then) pr.then(() => {
                    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {})
                }).catch(() => {})
            }
        } else {
            const ex = d.exitFullscreen || d.webkitExitFullscreen
            if (ex) ex.call(d)
        }
    } catch (_) {}
    AudioEngine.click()
}

// v4.5: the first finger lift on the fight screen asks the browser for FULLSCREEN
// (+ landscape lock where the browser allows it), so the address bar / system bars
// stop eating the screen. Needs a real user gesture, which is why it waits for the
// first touch. iPhone Safari has no element fullscreen — there, "Add to Home Screen"
// (manifest.webmanifest + apple meta tags) gives the same full-screen look.
document.addEventListener('pointerup', function autoFullscreen(e) {
    if (e.pointerType !== 'touch') return
    document.removeEventListener('pointerup', autoFullscreen, true)
    const d = document
    if (d.fullscreenElement || d.webkitFullscreenElement) return
    const el = d.documentElement
    const req = el.requestFullscreen || el.webkitRequestFullscreen
    if (!req) return
    try {
        const pr = req.call(el)
        if (pr && pr.then) pr.then(() => {
            if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {})
        }).catch(() => {})
    } catch (_) {}
}, true)

if (looksTouch) enableTouchMode()
