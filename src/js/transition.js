const loadingScreen = document.getElementById('loading-screen') || document.querySelector('.loading-screen')
const loadBarFill = document.getElementById('load-bar-fill')
const loadPct = document.getElementById('load-pct')
let loadTimer = null

function runLoadBar(durationMs, done) {
    if (!loadingScreen) { if (done) done(); return }
    clearInterval(loadTimer)
    loadingScreen.classList.remove('hidden')
    loadingScreen.classList.add('visible')
    loadingScreen.style.pointerEvents = ''
    loadingScreen.style.visibility = ''
    loadingScreen.style.opacity = ''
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
    loadingScreen.style.pointerEvents = 'none'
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

// Hard fallback: never let the loading overlay block the page (e.g. a slow
// background video delaying window load). Hide it after DOMContentLoaded
// and again after a hard timeout, and make it click-through once hidden.
function forceHideLoading() {
    const el = document.getElementById('loading-screen') || document.querySelector('.loading-screen')
    if (!el) return
    el.classList.add('hidden')
    el.classList.remove('visible')
    el.style.pointerEvents = 'none'
    el.style.visibility = 'hidden'
    el.style.opacity = '0'
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(forceHideLoading, 1200))
} else {
    setTimeout(forceHideLoading, 1200)
}
setTimeout(forceHideLoading, 2500)
