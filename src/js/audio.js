// Demon Slayer v3 — procedural WebAudio: menu BGM loop + SFX, plus file
// audio for the announcer clips, Gurenge (menu/pause) and the fight BGM.
// v4.2: the fight music is the user's Yoriichi vs Upper Moons trailer track
// (assets/audio/fight-bgm.mp3, looped) — the old procedural 'fight' theme
// is gone entirely. Audio starts only after a user gesture (browser
// autoplay rule) — call AudioEngine.unlock() from a click/key.
const AudioEngine = (function () {
    let ctx = null
    let masterGain = null
    let musicGain = null
    let sfxGain = null
    let musicTimer = null
    let currentTheme = null
    let nextNoteTime = 0
    let step = 0

    const NOTE = {
        A2: 110.00, B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61,
        G3: 196.00, A3: 220.00, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63,
        F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88, C5: 523.25, D5: 587.33,
        E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00
    }

    // 16-step patterns (0 = rest). Menu: slow, moody A-minor arpeggio.
    // v4.2: the 'fight' theme was removed — fights play the user's
    // Yoriichi vs Upper Moons track (fight-bgm.mp3) instead. The menu theme
    // stays as the fallback while Gurenge is still loading.
    const THEMES = {
        menu: {
            bpm: 96,
            bass: ['A2', 0, 0, 'A2', 0, 0, 'F3', 0, 0, 'E3', 0, 0, 'G3', 0, 0, 0],
            lead: ['A3', 0, 'C4', 0, 'E4', 0, 'A4', 0, 'E4', 0, 'C4', 0, 'D4', 0, 'E4', 0],
            pad: 'A2'
        }
    }

    function ensure() {
        if (ctx) return true
        try {
            const AC = window.AudioContext || window.webkitAudioContext
            ctx = new AC()
            masterGain = ctx.createGain()
            masterGain.connect(ctx.destination)
            musicGain = ctx.createGain()
            musicGain.connect(masterGain)
            sfxGain = ctx.createGain()
            sfxGain.connect(masterGain)
            applyVolumes()
            return true
        } catch (e) {
            return false
        }
    }

    function applyVolumes() {
        syncFileVolumes()
        if (!ctx) return
        const m = dsSettings.muted ? 0 : dsSettings.musicVolume / 100
        const s = dsSettings.muted ? 0 : dsSettings.sfxVolume / 100
        masterGain.gain.value = 0.9
        musicGain.gain.value = m * 0.5
        sfxGain.gain.value = s
    }

    // ---- v3.4: file audio — SF6 announcer clips + Gurenge menu BGM ----
    // HTMLAudioElements (not WebAudio decode) so the clips work over file://
    // too, where fetch() is blocked. Volume/mute stay in sync with
    // dsSettings via syncFileVolumes() (called from applyVolumes + on play).
    const AUDIO_BASE = (function () {
        try {
            const p = (window.location && window.location.pathname) || '';
            return p.indexOf('/html/') !== -1 ? '../' : '';
        } catch (e) { return ''; }
    })();
    const ANNOUNCER_URLS = {
        'round1': 'assets/audio/announcer/round1.mp3',
        'round2': 'assets/audio/announcer/round2.mp3',
        'round3': 'assets/audio/announcer/round3.mp3',
        'final-round': 'assets/audio/announcer/final-round.mp3',
        'fight': 'assets/audio/announcer/fight.mp3',
        'ko': 'assets/audio/announcer/ko.mp3',
        'perfect-ko': 'assets/audio/announcer/perfect-ko.mp3'
    };
    const GURENGE_URL = 'assets/audio/gurenge.mp3';
    const GURENGE_LEVEL = 0.45; // modest under the UI
    // v4.2: fight BGM — the user's Yoriichi vs Upper Moons trailer track,
    // peak-normalized to -3.5 dB (same as the announcer clips) and played at
    // 0.40, so it sits well under the announcer (sfx 0.80) and under Gurenge.
    const FIGHT_BGM_URL = 'assets/audio/fight-bgm.mp3';
    const FIGHT_BGM_LEVEL = 0.40;
    let announcerEls = null;
    let gurengeEl = null;
    let fightBgmEl = null;
    let menuMusicWanted = false;
    let fightMusicWanted = false;

    function audioUrl(rel) { return AUDIO_BASE + rel; }

    function ensureAudioElements() {
        if (typeof Audio === 'undefined') return false;
        if (announcerEls) return true;
        announcerEls = {};
        for (const name in ANNOUNCER_URLS) {
            const el = new Audio(audioUrl(ANNOUNCER_URLS[name]));
            el.preload = 'auto';
            announcerEls[name] = el;
        }
        gurengeEl = new Audio(audioUrl(GURENGE_URL));
        gurengeEl.preload = 'auto';
        gurengeEl.loop = true;
        fightBgmEl = new Audio(audioUrl(FIGHT_BGM_URL));
        fightBgmEl.preload = 'auto';
        fightBgmEl.loop = true;
        syncFileVolumes();
        return true;
    }

    function syncFileVolumes() {
        if (typeof dsSettings === 'undefined') return;
        const m = dsSettings.muted ? 0 : dsSettings.musicVolume / 100;
        const s = dsSettings.muted ? 0 : dsSettings.sfxVolume / 100;
        if (gurengeEl) { gurengeEl.volume = m * GURENGE_LEVEL; gurengeEl.muted = !!dsSettings.muted; }
        if (fightBgmEl) { fightBgmEl.volume = m * FIGHT_BGM_LEVEL; fightBgmEl.muted = !!dsSettings.muted; }
        if (announcerEls) for (const k in announcerEls) { announcerEls[k].volume = s; announcerEls[k].muted = !!dsSettings.muted; }
    }

    function playClipEl(el) {
        if (!el || el.readyState < 2) return false;
        try {
            el.currentTime = 0;
            const p = el.play();
            if (p && p.catch) p.catch(function () {});
            return true;
        } catch (e) { return false; }
    }

    // Play an announcer clip. Returns true if the clip played, false if it
    // was not loaded yet (caller falls back to the synth bell/ko).
    function announcer(name) {
        ensureAudioElements();
        syncFileVolumes();
        if (!announcerEls || !announcerEls[name]) return false;
        return playClipEl(announcerEls[name]);
    }

    function announcerClipForRound(n) {
        if (n === 3) return 'final-round'; // best-of-3: round 3 IS the final
        if (n === 2) return 'round2';
        return 'round1';
    }

    function koClipFor(winnerHealth) {
        return winnerHealth >= 100 ? 'perfect-ko' : 'ko';
    }

    function startGurenge() {
        ensureAudioElements();
        syncFileVolumes();
        if (!gurengeEl) return false;
        if (!gurengeEl.paused) return true;
        if (gurengeEl.readyState < 2) return false;
        try {
            const p = gurengeEl.play();
            if (p && p.catch) p.catch(function () {});
            return true;
        } catch (e) { return false; }
    }

    function stopGurenge() {
        if (gurengeEl && !gurengeEl.paused) {
            try { gurengeEl.pause(); } catch (e) {}
            gurengeEl.currentTime = 0;
        }
    }

    // v4.2: fight BGM — same pattern as Gurenge (looped file track).
    function startFightBgm() {
        ensureAudioElements();
        syncFileVolumes();
        if (!fightBgmEl) return false;
        if (!fightBgmEl.paused) return true;
        if (fightBgmEl.readyState < 2) return false;
        try {
            const p = fightBgmEl.play();
            if (p && p.catch) p.catch(function () {});
            return true;
        } catch (e) { return false; }
    }

    function stopFightBgm() {
        if (fightBgmEl && !fightBgmEl.paused) {
            try { fightBgmEl.pause(); } catch (e) {}
            fightBgmEl.currentTime = 0;
        }
    }

    function tone(freq, t, dur, type, vol, dest) {
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = type || 'sine'
        o.frequency.value = freq
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(vol, t + 0.01)
        g.gain.exponentialRampToValueAtTime(0.001, t + dur)
        o.connect(g)
        g.connect(dest || sfxGain)
        o.start(t)
        o.stop(t + dur + 0.05)
    }

    function noiseBurst(t, dur, vol, filterFreq, type) {
        const len = Math.floor(ctx.sampleRate * dur)
        const buf = ctx.createBuffer(1, len, ctx.sampleRate)
        const data = buf.getChannelData(0)
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
        const src = ctx.createBufferSource()
        src.buffer = buf
        const f = ctx.createBiquadFilter()
        f.type = type || 'lowpass'
        f.frequency.value = filterFreq || 800
        const g = ctx.createGain()
        g.gain.value = vol
        src.connect(f)
        f.connect(g)
        g.connect(sfxGain)
        src.start(t)
    }

    function scheduleStep(theme, s, t, stepDur) {
        const bass = theme.bass[s]
        const lead = theme.lead[s]
        if (bass) tone(NOTE[bass], t, stepDur * 1.8, 'triangle', 0.5, musicGain)
        if (lead) tone(NOTE[lead], t, stepDur * 0.9, 'sine', 0.28, musicGain)
        if (s === 0) tone(NOTE[theme.pad], t, stepDur * 16, 'sine', 0.10, musicGain)
    }

    function scheduler() {
        if (!ctx || !currentTheme) return
        const theme = THEMES[currentTheme]
        const stepDur = 60 / theme.bpm / 4
        while (nextNoteTime < ctx.currentTime + 0.18) {
            scheduleStep(theme, step, nextNoteTime, stepDur)
            nextNoteTime += stepDur
            step = (step + 1) % 16
        }
    }

    function startMusic(theme) {
        if (!ensure()) return
        if (ctx.state === 'suspended') ctx.resume()
        if (currentTheme === theme && musicTimer) return
        stopMusic()
        currentTheme = theme
        step = 0
        nextNoteTime = ctx.currentTime + 0.06
        musicTimer = setInterval(scheduler, 40)
    }

    function stopMusic() {
        if (musicTimer) clearInterval(musicTimer)
        musicTimer = null
        currentTheme = null
        stopGurenge()
        stopFightBgm()
    }

    function now() {
        return ctx ? ctx.currentTime : 0
    }

    // ---- SFX (all guarded: no-op until unlocked) ----
    function sfx(fn) {
        return function () {
            if (!ensure()) return
            if (ctx.state === 'suspended') ctx.resume()
            fn(now())
        }
    }

    return {
        unlock: function () {
            if (ensure() && ctx.state === 'suspended') ctx.resume()
            applyVolumes()
            ensureAudioElements()
        },
        applyVolumes: applyVolumes,
        isMenuMusicPlaying: function () { return !!(gurengeEl && !gurengeEl.paused && !gurengeEl.ended) },
        startMenuMusic: function () {
            menuMusicWanted = true
            fightMusicWanted = false
            stopFightBgm() // menu music wins: never overlap the fight track
            ensureAudioElements()
            if (gurengeEl && !gurengeEl.paused) return // Gurenge already playing
            if (startGurenge()) return
            if (gurengeEl) {
                // Gurenge still loading: play it when ready, stop the
                // placeholder theme then. If the file 404s, canplay never
                // fires and the placeholder keeps playing.
                gurengeEl.addEventListener('canplay', function onReady() {
                    if (!menuMusicWanted) return
                    stopMusic()
                    startGurenge()
                }, { once: true })
                // v4.6: NO placeholder synth tune while Gurenge loads (it was the wrong
                // song people heard on the menu). The synth only plays if the file
                // really fails to load.
                gurengeEl.addEventListener('error', function () {
                    if (menuMusicWanted) startMusic('menu')
                }, { once: true })
                return
            }
            startMusic('menu')
        },
        // v4.2: fights play the user's Yoriichi vs Upper Moons track
        // (fight-bgm.mp3, looped, 0.40) — the old procedural fight theme
        // is gone. If the file is still loading, start it when ready.
        startFightMusic: function () {
            menuMusicWanted = false
            fightMusicWanted = true
            stopMusic()
            if (startFightBgm()) return
            if (fightBgmEl) {
                // Fight BGM still loading: play it when ready. If the file
                // 404s, canplay never fires and fights stay silent.
                fightBgmEl.addEventListener('canplay', function onReady() {
                    if (!fightMusicWanted) return
                    startFightBgm()
                }, { once: true })
            }
        },
        stopMusic: stopMusic,
        announcer: announcer,
        announcerClipForRound: announcerClipForRound,
        koClipFor: koClipFor,
        startGurenge: startGurenge,
        stopGurenge: stopGurenge,
        startFightBgm: startFightBgm,
        stopFightBgm: stopFightBgm,
        announcerUrl: function (name) { return audioUrl(ANNOUNCER_URLS[name] || ''); },
        gurengeUrl: function () { return audioUrl(GURENGE_URL); },
        fightBgmUrl: function () { return audioUrl(FIGHT_BGM_URL); },

        click: sfx(function (t) { tone(660, t, 0.08, 'square', 0.12) }),
        hit: sfx(function (t) {
            noiseBurst(t, 0.12, 0.5, 500)
            tone(150, t, 0.12, 'sine', 0.6)
            tone(90, t, 0.16, 'sine', 0.5)
        }),
        heavyHit: sfx(function (t) {
            noiseBurst(t, 0.2, 0.7, 350)
            tone(110, t, 0.22, 'sine', 0.8)
            tone(65, t, 0.28, 'sine', 0.6)
        }),
        block: sfx(function (t) {
            tone(220, t, 0.08, 'square', 0.18)
            noiseBurst(t, 0.06, 0.2, 2500, 'highpass')
        }),
        dash: sfx(function (t) { noiseBurst(t, 0.18, 0.3, 1200, 'bandpass') }),
        jump: sfx(function (t) {
            const o = ctx.createOscillator()
            const g = ctx.createGain()
            o.type = 'sine'
            o.frequency.setValueAtTime(300, t)
            o.frequency.exponentialRampToValueAtTime(620, t + 0.14)
            g.gain.setValueAtTime(0.18, t)
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.16)
            o.connect(g); g.connect(sfxGain)
            o.start(t); o.stop(t + 0.2)
        }),
        bell: sfx(function (t) {
            tone(880, t, 0.7, 'sine', 0.35)
            tone(1318, t, 0.5, 'sine', 0.2)
        }),
        ko: sfx(function (t) {
            tone(70, t, 0.7, 'sine', 0.9)
            tone(45, t, 0.9, 'sine', 0.7)
            noiseBurst(t, 0.5, 0.6, 300)
        }),
        special: sfx(function (t) {
            const o = ctx.createOscillator()
            const g = ctx.createGain()
            o.type = 'sawtooth'
            o.frequency.setValueAtTime(220, t)
            o.frequency.exponentialRampToValueAtTime(990, t + 0.3)
            g.gain.setValueAtTime(0.22, t)
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.35)
            o.connect(g); g.connect(sfxGain)
            o.start(t); o.stop(t + 0.4)
            noiseBurst(t + 0.05, 0.25, 0.35, 3000, 'highpass')
        }),
        ultimate: sfx(function (t) {
            tone(55, t, 1.0, 'sine', 1.0)
            tone(440, t, 0.4, 'sawtooth', 0.25)
            noiseBurst(t, 0.8, 0.7, 250)
            tone(880, t + 0.4, 0.5, 'sine', 0.3)
        }),
        win: sfx(function (t) {
            [523, 659, 784, 1046].forEach(function (f, i) {
                tone(f, t + i * 0.12, 0.35, 'triangle', 0.25)
            })
        })
    }
})()

// v4.6: menu music starts BY ITSELF on every menu page (no click needed).
// 1) it tries immediately and again at DOMContentLoaded / load / +0.6s / +1.8s — this works
//    whenever the browser allows autoplay (e.g. after you came from a click on the previous page);
// 2) browsers (Chrome/Safari/Firefox) hard-block sound until the person touches the page once,
//    so if it is blocked it starts on the VERY FIRST touch / tap / key / scroll / mouse press
//    anywhere on the page — not only on a button — and then stops listening.
// The fight page (game.html) starts its own fight music, so it is skipped here.
;(function () {
    if (/game\.html/.test(window.location.pathname)) return
    var EV = ['pointerdown', 'pointerup', 'mousedown', 'touchstart', 'touchend', 'click', 'keydown', 'wheel']
    function playing() { return AudioEngine.isMenuMusicPlaying() }
    function kick() {
        if (playing()) return
        try { AudioEngine.unlock(); AudioEngine.startMenuMusic() } catch (e) {}
    }
    function onGesture() {
        kick()
        setTimeout(function () {
            if (!playing()) return
            EV.forEach(function (n) { document.removeEventListener(n, onGesture, true) })
        }, 400)
    }
    EV.forEach(function (n) { document.addEventListener(n, onGesture, { capture: true, passive: true }) })
    kick()
    document.addEventListener('DOMContentLoaded', kick)
    window.addEventListener('load', kick)
    setTimeout(kick, 600)
    setTimeout(kick, 1800)
})()
