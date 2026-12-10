// Demon Slayer v3 — shared settings (localStorage 'ds-settings')

// v4.5: real touch phone/tablet detection (used by the fight screen to switch
// on the mobile render path: fixed 60 Hz logic step, scaled world, light FX).
// A desktop mouse/keyboard browser is never touch here, so PC stays 100% as before.
const IS_TOUCH_DEVICE = !!(window.matchMedia && (
    window.matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && !window.matchMedia('(hover: hover)').matches)))
const DS_SETTINGS_KEY = 'ds-settings'

const dsDefaultSettings = {
    musicVolume: 70,   // 0-100
    sfxVolume: 80,     // 0-100
    muted: false,
    effects: true,     // particles / screen shake / glows
    resolucao: '1920x1080'
}

function loadSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem(DS_SETTINGS_KEY) || '{}')
        return Object.assign({}, dsDefaultSettings, saved)
    } catch (e) {
        return Object.assign({}, dsDefaultSettings)
    }
}

function saveSettings(s) {
    localStorage.setItem(DS_SETTINGS_KEY, JSON.stringify(s))
    // keep the legacy resolution key in sync (game code reads it)
    if (s.resolucao) localStorage.setItem('resolucao', s.resolucao)
}

const dsSettings = loadSettings()
// keep legacy resolution key in sync on load
if (!localStorage.getItem('resolucao') && dsSettings.resolucao) {
    localStorage.setItem('resolucao', dsSettings.resolucao)
} else if (localStorage.getItem('resolucao')) {
    dsSettings.resolucao = localStorage.getItem('resolucao')
}

// v4.4: refresh-rate auto-detect.
// The fight is frame-locked: the "120 Hz" profile moves characters 6px per
// frame, which is HALF speed on a normal 60 Hz phone screen (the game felt
// slow / laggy on mobile unless the player knew to pick "60 Hz" in the
// menu). measureRefreshRate() times ~40 frames; the main menu uses it to
// pre-select the right profile — unless the player has chosen one by hand
// (flag 'resolucao-user', set when the select is changed).
function measureRefreshRate(done) {
    const samples = []
    let last = 0
    let n = 0
    function tick(t) {
        if (last) samples.push(t - last)
        last = t
        if (++n < 45) { requestAnimationFrame(tick); return }
        samples.sort((a, b) => a - b)
        const med = samples[Math.floor(samples.length / 2)] || 16.7
        done(Math.round(1000 / med))
    }
    requestAnimationFrame(tick)
}
function profileForHz(hz) { return hz && hz < 85 ? '1280x720' : '1920x1080' }
