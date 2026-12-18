window.onload = function(){
    changePage('in')
    const sel = document.getElementById("resolucao")
    if (sel) {
        sel.value = dsSettings.resolucao || '1920x1080'
        // a manual choice is remembered and never overridden
        sel.addEventListener('change', () => localStorage.setItem('resolucao-user', '1'))
        // v4.4: otherwise pick the profile that matches this screen's real refresh rate
        if (localStorage.getItem('resolucao-user') !== '1') {
            measureRefreshRate((hz) => {
                if (localStorage.getItem('resolucao-user') === '1') return
                const prof = profileForHz(hz)
                sel.value = prof
                dsSettings.resolucao = prof
                saveSettings(dsSettings)
            })
        }
    }
    startMenuVideo()
    startMenuFx()
}

function goTo(page){ try {
    AudioEngine.unlock()
    AudioEngine.click()
    changePage('out') } catch (e) { /* audio/transition must never block navigation */ }
    setTimeout(() => {
        window.location.href = page
    }, 900)
}

function startGame(){
    const select = document.getElementById("resolucao")
    if (select) {
        dsSettings.resolucao = select.options[select.selectedIndex].value
        saveSettings(dsSettings)
        localStorage.setItem('resolucao', dsSettings.resolucao)
    }
    goTo("html/character-select.html")
}

function openOptions(){
    goTo("html/options.html")
}

function openTutorial(){
    goTo("html/tutorial.html")
}

function openCredits(){
    goTo("html/credits.html")
}

// ---- v3.3: main-menu video background (user's Tanjiro vs Rui clip) ----
// The video only appears once it can actually play (body.video-on) — until
// then the menu keeps its v3.2 look (gradient + art + petals/embers). If the
// video errors or autoplay stays blocked, the class is never added and the
// fallback menu shows. Autoplay is retried on the first gesture.
function startMenuVideo(){
    const video = document.getElementById('menu-bg-video')
    if (!video) return
    const showVideo = () => { document.body.classList.add('video-on') }
    const hideVideo = () => { document.body.classList.remove('video-on') }
    video.addEventListener('canplay', showVideo)
    video.addEventListener('playing', showVideo)
    video.addEventListener('error', hideVideo)
    if (video.readyState >= 3) showVideo()
    const tryPlayVideo = () => { const pr = video.play(); if (pr && pr.catch) pr.catch(() => {}) }
    tryPlayVideo()
    document.addEventListener('pointerdown', tryPlayVideo)
    document.addEventListener('keydown', tryPlayVideo)
}

// ---- animated menu background: floating cherry petals + embers (video fallback)
function startMenuFx(){
    const canvas = document.getElementById('menu-fx')
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    function resize(){
        canvas.width = window.innerWidth
        canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)
    const parts = []
    for (let i = 0; i < 42; i++) {
        const petal = Math.random() < 0.6
        parts.push({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            r: petal ? 4 + Math.random() * 6 : 1.5 + Math.random() * 2.5,
            vy: petal ? 0.35 + Math.random() * 0.7 : 0.15 + Math.random() * 0.4,
            vx: (Math.random() - 0.5) * 0.5,
            sway: Math.random() * Math.PI * 2,
            swaySpeed: 0.008 + Math.random() * 0.015,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.02,
            color: petal ? 'rgba(255, 150, 180, 0.75)' : 'rgba(255, 190, 80, 0.9)',
            petal: petal
        })
    }
    function tick(){
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        for (const p of parts) {
            p.sway += p.swaySpeed
            p.x += p.vx + Math.sin(p.sway) * 0.4
            p.y += p.vy
            p.rot += p.rotSpeed
            if (p.y > canvas.height + 12) {
                p.y = -12
                p.x = Math.random() * canvas.width
            }
            if (p.x < -12) p.x = canvas.width + 12
            if (p.x > canvas.width + 12) p.x = -12
            ctx.save()
            ctx.translate(p.x, p.y)
            ctx.rotate(p.rot)
            ctx.fillStyle = p.color
            if (p.petal) {
                ctx.beginPath()
                ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2)
                ctx.fill()
            } else {
                ctx.beginPath()
                ctx.arc(0, 0, p.r, 0, Math.PI * 2)
                ctx.fill()
            }
            ctx.restore()
        }
        requestAnimationFrame(tick)
    }
    tick()
}

// start menu music on first interaction (autoplay rule)
document.addEventListener('pointerdown', function once(){
    AudioEngine.unlock()
    AudioEngine.startMenuMusic()
    document.removeEventListener('pointerdown', once)
})
document.addEventListener('keydown', function onceKey(){
    AudioEngine.unlock()
    AudioEngine.startMenuMusic()
    document.removeEventListener('keydown', onceKey)
})

// Do not wait for window load: a slow background video can delay it and
// leave the black loading overlay blocking the menu. Run the original
// load handler on DOMContentLoaded instead, with a hard timeout fallback
// that hides the overlay and makes it click-through.
;(function () {
    const originalOnload = window.onload
    window.onload = null
    let started = false
    function start() {
        if (started) return
        started = true
        if (typeof originalOnload === 'function') originalOnload()
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start)
    } else {
        start()
    }
    setTimeout(() => {
        start()
        const el = document.getElementById('loading-screen') || document.querySelector('.loading-screen')
        if (el) {
            el.classList.add('hidden')
            el.classList.remove('visible')
            el.style.pointerEvents = 'none'
            el.style.visibility = 'hidden'
            el.style.opacity = '0'
        }
    }, 2500)
})()
