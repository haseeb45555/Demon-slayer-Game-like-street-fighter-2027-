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




// v4.6: the big fighter art is a 0.3-1.5 MB PNG. A browser keeps showing the OLD picture
// until the new one has fully downloaded, so on a phone / slow connection the name and
// icon changed but the model looked "stuck". Now: (1) every fighter PNG is preloaded in the
// background as soon as the page opens, (2) the old model is dimmed while the new one loads,
// (3) the new model is swapped in the moment it is ready (and only if it is still the
// one you picked, so fast clicking can never show the wrong fighter).
const modelCache = {}
function modelUrl(id) { return `../src/imagens/${id}.png?v=4.4` }
function preloadModel(id) {
    if (modelCache[id]) return modelCache[id]
    const im = new Image()
    im.decoding = 'async'
    im.src = modelUrl(id)
    modelCache[id] = im
    return im
}
function showLargeModel(img, id) {
    img.className = ''
    img.dataset.want = id
    const pre = preloadModel(id)
    const apply = () => {
        if (img.dataset.want !== id) return
        img.src = modelUrl(id)
        img.style.opacity = ''
        img.style.transition = ''
    }
    if (pre.complete && pre.naturalWidth > 0) { apply(); return }
    img.style.transition = 'opacity 0.15s'
    img.style.opacity = '0.35'
    pre.addEventListener('load', apply, { once: true })
    pre.addEventListener('error', () => {
        // retry once with a cache-busting url, then give up gracefully
        if (img.dataset.want !== id) return
        img.src = modelUrl(id) + '&r=' + Date.now()
        img.style.opacity = ''
    }, { once: true })
}
window.addEventListener('load', () => {
    document.querySelectorAll('.player-1 .character').forEach((c) => {
        const id = c.attributes.id && c.attributes.id.value
        if (id) setTimeout(() => preloadModel(id), 300)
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
        showLargeModel(imagePlayer1, idSelected)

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
        showLargeModel(imagePlayer2, idSelected)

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
