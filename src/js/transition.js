// Demon Slayer v3 — fast loading screen (replaces the old black "Now Loading"
// screen + external tenor GIFs). Logo + gold progress bar + %, ~0.9s max.
const loadingScreen = document.getElementById("loading-screen")
const loadBarFill = document.getElementById("load-bar-fill")
const loadPct = document.getElementById("load-pct")
let loadTimer = null

function runLoadBar(durationMs, done) {
    if (!loadingScreen) { if (done) done(); return }
    clearInterval(loadTimer)
    loadingScreen.classList.remove('hidden')
    loadingScreen.classList.add('visible')
    const start = performance.now()
    loadTimer = setInterval(() => {
        const p = Math.min(100, Math.round((performance.now() - start) / durationMs * 100))
        if (loadBarFill) loadBarFill.style.width = p + '%'
        if (loadPct) loadPct.textContent = p
        if (p >= 100) {
            clearInterval(loadTimer)
            if (done) done()
        }
    }, 30)
}

function hideLoading() {
    if (!loadingScreen) return
    loadingScreen.classList.add('hidden')
    loadingScreen.classList.remove('visible')
}

function changePage(choice) {
    if (choice == 'in') {
        // entering a page: quick branded load, then reveal
        runLoadBar(900, () => setTimeout(hideLoading, 150))
    } else if (choice == 'fastin') {
        runLoadBar(450, () => setTimeout(hideLoading, 100))
    } else if (choice == 'fastout') {
        // leaving a page, fast wipe
        runLoadBar(350, () => {})
    } else {
        // leaving a page, normal wipe
        runLoadBar(800, () => {})
    }
}
