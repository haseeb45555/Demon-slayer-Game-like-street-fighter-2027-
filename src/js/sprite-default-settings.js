// v4.5: phones always use the 60 Hz profile — the mobile fight loop runs a fixed
// 60 Hz logic step (see animate() in game.js) whatever the screen refresh rate is,
// so 90/120 Hz phones no longer run the fight at the wrong speed.
const resolucao = IS_TOUCH_DEVICE ? '1280x720' : localStorage.getItem('resolucao')

const characterDefaultSettings = {
    tanjiro: {
        idle: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        idleInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        run: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        runInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jump: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jumpInverted: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attack: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attackInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        takeHit: {
            framesMax: 5,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        fall: {
            framesMax: 10,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dash: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dashInverted: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        }
    },

    zenitsu: {
        idle: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.45,
            offset: {
                y: -5
            }
        },
        idleInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.45,
            offset: {
                y: -5
            }
        },
        run: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 10: 10,
            scale: 1.35,
            offset: {
                y: -10
            }
        },
        runInverted: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 10: 10,
            scale: 1.35,
            offset: {
                y: -10
            }
        },
        jump: {
            framesMax: 2,
            framesHold: 10,
            scale: 1.45,
            offset: {
                y: 47
            }
        },
        jumpInverted: {
            framesMax: 2,
            framesHold: 10,
            scale: 1.45,
            offset: {
                y: 47
            }
        },
        attack: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 4: 7,
            scale: 1.45,
            offset: {
                y: -5
            }
        },
        attackInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 4: 7,
            scale: 1.45,
            offset: {
                y: -5
            }
        },
        takeHit: {
            framesMax: 5,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.45,
            offset: {
                y: -5
            }
        },
        fall: {
            framesMax: 10,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dash: {
            framesMax: 5,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dashInverted: {
            framesMax: 5,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        }
    }
,

    nezuko: {
        idle: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        idleInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        run: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        runInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jump: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jumpInverted: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attack: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attackInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        takeHit: {
            framesMax: 5,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        fall: {
            framesMax: 10,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dash: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dashInverted: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        }
    },

    inosuke: {
        idle: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        idleInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        run: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        runInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jump: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jumpInverted: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attack: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attackInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        takeHit: {
            framesMax: 5,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        fall: {
            framesMax: 10,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dash: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dashInverted: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        }
    },

    rengoku: {
        idle: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        idleInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        run: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        runInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jump: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jumpInverted: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attack: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attackInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        takeHit: {
            framesMax: 5,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        fall: {
            framesMax: 10,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dash: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dashInverted: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        }
    },

    tomioka: {
        idle: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        idleInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        run: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        runInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jump: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jumpInverted: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attack: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attackInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        takeHit: {
            framesMax: 5,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        fall: {
            framesMax: 10,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dash: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dashInverted: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        }
    },

    kanao: {
        idle: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        idleInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        run: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        runInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jump: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jumpInverted: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attack: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attackInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        takeHit: {
            framesMax: 5,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        fall: {
            framesMax: 10,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dash: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dashInverted: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        }
    },
    shinobu: {
        idle: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        idleInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 10: 20,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        run: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        runInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jump: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        jumpInverted: {
            framesMax: 2,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attack: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        attackInverted: {
            framesMax: 8,
            framesHold: resolucao==='1280x720'? 5: 7,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        takeHit: {
            framesMax: 5,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        fall: {
            framesMax: 10,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dash: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        },
        dashInverted: {
            framesMax: 4,
            framesHold: resolucao==='1280x720'? 5: 10,
            scale: 1.5,
            offset: {
                y: 0
            }
        }
    },
}


// ===== v4: dedicated move animations for EVERY fighter (heavy / special / ultimate / block / win) =====
// Sheets live next to the other sprites: <id>-heavy.png, <id>-heavy-inverted.png, ...
const TALL_EXTRA = 56
;(function addMoveSheets() {
    const fast = resolucao === '1280x720'
    const moves = {
        heavy:    { framesMax: 8, framesHold: fast ? 6 : 8 },
        special:  { framesMax: 8, framesHold: fast ? 5 : 7 },
        ultimate: { framesMax: 8, framesHold: fast ? 6 : 9 },
        block:    { framesMax: 4, framesHold: fast ? 8 : 10 },
        win:      { framesMax: 8, framesHold: fast ? 8 : 10 }
    }
    for (const id in characterDefaultSettings) {
        const base = characterDefaultSettings[id].idle
        for (const m in moves) {
            for (const inv of ['', 'Inverted']) {
                characterDefaultSettings[id][m + inv] = {
                    framesMax: moves[m].framesMax,
                    framesHold: moves[m].framesHold,
                    scale: base.scale,
                    // the effect sheets are 160px tall (56px of extra headroom for slash arcs,
                    // auras and shockwaves) — lift them so the fighter's feet stay on the ground
                    offset: { y: base.offset.y + TALL_EXTRA * base.scale }
                }
            }
        }
        // the 7 fighters whose normal attack sheet was rebuilt as a tall sheet
        if (id !== 'tanjiro' && id !== 'zenitsu') {
            for (const a of ['attack', 'attackInverted']) {
                characterDefaultSettings[id][a].offset = { y: base.offset.y + TALL_EXTRA * base.scale }
            }
        }
    }
})()
