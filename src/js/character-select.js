const characters = [{
    name: 'Kamado Tanjiro',
    id: 'tanjiro'
},
{
    name: 'Agatsuma Zenitsu',
    id: 'zenitsu',
},
{
    name: 'Hashibira Inosuke',
    id: 'inosuke'
},
{
    name: 'Kamado Nezuko',
    id: 'nezuko'
},
{
    name: 'Giyu Tomioka',
    id: 'tomioka'
},
{
    name: 'Kocho Shinobu',
    id: 'shinobu'
},
{
    name: 'Tsuyuri Kanao',
    id: 'kanao'
},
{
    name: 'Kyojuro Rengoku',
    id: 'rengoku'
}]

window.onload = function(){
    changePage('fastin')
    initSetupPickers()
    startSelectVideo()
}

// v4.1: the user's own video as the select-screen background — start it when
// the select screen opens, stop it the moment we leave (START BATTLE or the
// back arrow), so it never keeps playing over the fight.
function selectBgVideo() { return document.getElementById('select-bg-video') }
function startSelectVideo() {
    const v = selectBgVideo()
    if (v) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(function () {}) }
}
function stopSelectVideo() {
    const v = selectBgVideo()
    if (v) v.pause()
}
window.addEventListener('pagehide', stopSelectVideo)

document.addEventListener('pointerdown', function once(){
    AudioEngine.unlock()
    AudioEngine.startMenuMusic()
    document.removeEventListener('pointerdown', once)
})

// v4.2: 8 fighters now
const playableIds = ['tanjiro', 'zenitsu', 'nezuko', 'inosuke', 'rengoku', 'tomioka', 'shinobu', 'kanao']

const fighterInfo = {
    tanjiro: { style: 'WATER BREATHING', tags: 'WATER BREATHING \u2022 BALANCED \u2022 SWORD' },
    zenitsu: { style: 'THUNDER BREATHING', tags: 'THUNDER BREATHING \u2022 SPEED \u2022 LIGHTNING' },
    nezuko: { style: 'BLOOD DEMON ART', tags: 'DEMON \u2022 BLOOD DEMON ART \u2022 NIMBLE \u2022 SPEED' },
    inosuke: { style: 'BEAST BREATHING', tags: 'BEAST BREATH \u2022 WILD \u2022 AGGRESSIVE' },
    tomioka: { style: 'WATER BREATHING', tags: 'WATER HASHIRA \u2022 CALM \u2022 SWORD' },
    shinobu: { style: 'INSECT BREATHING', tags: 'INSECT HASHIRA \u2022 POISON \u2022 SPEED' },
    kanao: { style: 'FLOWER BREATHING', tags: 'FLOWER BREATHING \u2022 SPEED \u2022 PRECISION' },
    rengoku: { style: 'FLAME BREATHING', tags: 'FLAME HASHIRA \u2022 FIRE \u2022 POWER' }
}

// v3: mode (VS CPU default) + stage picker
let selectedMode = localStorage.getItem('game-mode') || 'cpu'
let selectedStage = localStorage.getItem('stage') || 'forest'
let selectedLevel = localStorage.getItem('cpu-level') || 'normal'

// v4.4: CPU level (easy / normal / hard) — only relevant in VS CPU
function refreshLevelVisibility() {
    const g = document.getElementById('level-group')
    if (g) g.style.display = selectedMode === 'cpu' ? '' : 'none'
}
function initSetupPickers() {
    document.querySelectorAll('.level-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.level === selectedLevel)
        btn.addEventListener('click', () => {
            selectedLevel = btn.dataset.level
            localStorage.setItem('cpu-level', selectedLevel)
            document.querySelectorAll('.level-btn').forEach(b => b.classList.toggle('selected', b === btn))
            AudioEngine.unlock()
            AudioEngine.click()
        })
    })
    refreshLevelVisibility()
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.mode === selectedMode)
        btn.addEventListener('click', () => {
            selectedMode = btn.dataset.mode
            localStorage.setItem('game-mode', selectedMode)
            refreshLevelVisibility()
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('selected', b === btn))
            AudioEngine.unlock()
            AudioEngine.click()
        })
    })
    document.querySelectorAll('.stage-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.dataset.stage === selectedStage)
        btn.addEventListener('click', () => {
            selectedStage = btn.dataset.stage
            localStorage.setItem('stage', selectedStage)
            document.querySelectorAll('.stage-btn').forEach(b => b.classList.toggle('selected', b === btn))
            AudioEngine.unlock()
            AudioEngine.click()
        })
    })
}

// Updates the fighter info card + the top HUD bar (portrait + name) for one side
function updateFighterInfo(side, id, name) {
    const info = fighterInfo[id] || { style: 'DEMON SLAYER', tags: 'DEMON SLAYER' }
    const infoEl = document.getElementById(`fighter-info-${side}`)
    if (infoEl) {
        infoEl.querySelector('.fighter-style').textContent = info.style
        infoEl.querySelector('.fighter-tags').textContent = info.tags
    }
    const hudName = document.getElementById(`select-name-${side}`)
    if (hudName) hudName.textContent = name.toUpperCase()
    const portrait = document.getElementById(`select-portrait-${side}`)
    if (portrait) portrait.src = `../src/imagens/${id}-icon.jpg?v=4.4`
}

characters.forEach( character =>{
    const characterLists = document.querySelectorAll('.character-list')
    characterLists.forEach( characterList => {
        const li = document.createElement('li')
        li.className = `character`
        li.id = character.id
        li.setAttribute('data-name', character.name)
    
        const icon = document.createElement('img')
        icon.src = `../src/imagens/${character.id}-icon.jpg?v=4.4`
        icon.alt = `${character.name} Character`
    
        characterList.appendChild(li)
        li.appendChild(icon)
    })
})



const charactersPlayer1 = document.querySelectorAll('.player-1 .character')
const charactersPlayer2 = document.querySelectorAll('.player-2 .character')
charactersPlayer1[0].classList.add('player-1-selected')
charactersPlayer2[0].classList.add('player-2-selected')
updateFighterInfo(1, 'tanjiro', 'Kamado Tanjiro')
updateFighterInfo(2, 'tanjiro', 'Kamado Tanjiro')

charactersPlayer1.forEach((character) => {
    character.addEventListener('click', () => {
        AudioEngine.unlock()
        AudioEngine.click()
        const characterSelected = document.querySelector('.player-1-selected')
        characterSelected.classList.remove('player-1-selected')
        character.classList.add('player-1-selected')
        
        const idSelected = character.attributes.id.value

        const imagePlayer1 = document.getElementById('character-player-1')
        imagePlayer1.src = `../src/imagens/${idSelected}.png?v=4.4`
        imagePlayer1.className = ''

        const player1Name = document.getElementById('character-name-1')
        const selectedName = character.getAttribute('data-name')

         player1Name.innerHTML = selectedName;
         updateFighterInfo(1, idSelected, selectedName)
    })
})

charactersPlayer2.forEach((character) => {
    character.addEventListener('click', () => {
        AudioEngine.unlock()
        AudioEngine.click()
        const characterSelected = document.querySelector('.player-2-selected')
        characterSelected.classList.remove('player-2-selected')
        character.classList.add('player-2-selected')

        const idSelected = character.attributes.id.value

        const imagePlayer2 = document.getElementById('character-player-2')
        imagePlayer2.src = `../src/imagens/${idSelected}.png?v=4.4`
        imagePlayer2.className = ''

        const player2Name = document.getElementById('character-name-2')
        const selectedName = character.getAttribute('data-name')

         player2Name.innerHTML = selectedName;
         updateFighterInfo(2, idSelected, selectedName)
    })
})

const startButton = document.getElementById('start-button')
startButton.addEventListener('click',()=>{
    const characterSelectedP1 = document.querySelector('.player-1-selected')
    const characterSelectedP2 = document.querySelector('.player-2-selected')
    const characterNameP1 = document.getElementById('character-name-1')
    const characterNameP2 = document.getElementById('character-name-2')


    localStorage.setItem('character-P1', characterSelectedP1.attributes.id.value)
    localStorage.setItem('character-P2', characterSelectedP2.attributes.id.value)
    // v4.1: textContent, not innerText — identical here (the name elements hold
    // plain text only), but innerText is layout-dependent and returns undefined
    // in headless/jsdom environments; textContent always works.
    localStorage.setItem('name-P1', characterNameP1.textContent)
    localStorage.setItem('name-P2', characterNameP2.textContent)
    localStorage.setItem('game-mode', selectedMode)
    localStorage.setItem('stage', selectedStage)

    AudioEngine.unlock()
    AudioEngine.click()
    stopSelectVideo()
    changePage('out')
    setTimeout(()=>{
        window.location.href = "../html/game.html"
    }, 900)
})

const backButton = document.getElementById("back-button")
backButton.addEventListener('click', ()=>{
    stopSelectVideo()
    changePage('fastout')
    setTimeout(()=>{
        window.location.href = "../index.html"
    }, 1000)
})

// Do not wait for window load: a slow background video can delay it and
// leave the black loading overlay blocking character select. Run the
// original load handler on DOMContentLoaded instead, with a hard timeout
// fallback that hides the overlay and makes it click-through.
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
