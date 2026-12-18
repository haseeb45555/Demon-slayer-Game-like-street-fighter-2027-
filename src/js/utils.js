function rectangularCollision ({rectangle1, rectangle2}) {
    return (
        rectangle1.attackBox.position.x + rectangle1.attackBox.width >= rectangle2.position.x && 
        rectangle1.attackBox.position.x <= rectangle2.position.x + rectangle2.width && 
        rectangle1.attackBox.position.y + rectangle1.attackBox.height >= rectangle2.position.y && 
        rectangle1.attackBox.position.y <= rectangle2.position.y + rectangle2.height
    )
}

// v3.1: the round timer is driven by the animation loop in game.js (dt
// accumulation), so it can only tick while frames are actually rendering.
// The old setTimeout timer ran on wall-clock time: in a background tab or at
// low fps it ticked down while the fighters barely moved (timer 97 while the
// fighters were still falling to the floor). start/stop keep their old names
// so game.js call sites are unchanged; tickTimer is gone.
let timer = 60
let timerRunning = false
function updateTimerDisplay() {
    const el = document.getElementById('timer')
    if (el) el.innerHTML = timer
}

function startRoundTimer() {
    timer = 60
    timerRunning = true
    updateTimerDisplay()
}

function stopRoundTimer() {
    timerRunning = false
}

function rematch(){
    location.reload()
}

function changeCharacter(){
    window.location.href = "character-select.html"
}

function quitToMenu(){
    window.location.href = "../index.html"
}
