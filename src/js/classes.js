// v4.5: on phones the fight logic runs in fixed 60 Hz steps and only the LAST
// step of each screen frame is actually drawn (game.js animate()). When a slow
// phone has to catch up, the extra steps skip all drawing. Desktop: always true.
let drawEnabled = true

class SpriteScenery {
    constructor({position , imageSrc}, width, height){
        this.position = position
        this.height = height
        this.width = width
        this.image = new Image()
        this.image.src = imageSrc
    }

    draw() {
        if (!drawEnabled) return
        context.drawImage(this.image, this.position.x, this.position.y, this.width, this.height)
    }

    update() {
        this.draw()
    }
}


class Sprite {
    constructor({ position, imageSrc, scale = 1, framesMax = 1, offset = { x:0, y:0} }){
        this.position = position
        this.width = 50
        this.height = 150
        this.image = new Image()
        this.image.src = imageSrc
        this.scale = scale
        this.framesMax = framesMax
        this.framesCurrent = 0
        this.framesElapsed = 0
        this.framesHold = 1
        this.offset = offset
    }

    draw() {
        if (!drawEnabled) return
        const cx = this.position.x + 40
        const cy = this.position.y + 75
        // v3: dash afterimages (ghost trail)
        if (this.trail && this.trail.length > 1) {
            context.save()
            context.globalAlpha = 0.16
            for (const t of this.trail) {
                context.drawImage(
                    this.image,
                    this.framesCurrent * (this.image.width / this.framesMax),
                    0,
                    this.image.width / this.framesMax,
                    this.image.height,
                    t.x - this.offset.x,
                    t.y - this.offset.y,
                    (this.image.width / this.framesMax) * this.scale,
                    this.image.height * this.scale
                )
            }
            context.restore()
        }

        // attack glow (Blood Demon Art / Beast Breathing tint) behind the fighter
        if (this.isAttacking && this.attackGlow) {
            const R = this.attackType === 'ultimate' ? 220 : this.attackType === 'special' ? 170 : 120
            context.save()
            context.globalCompositeOperation = 'lighter'
            context.globalAlpha = this.attackType === 'normal' ? 0.45 : 0.7
            const glow = context.createRadialGradient(cx, cy, 10, cx, cy, R)
            glow.addColorStop(0, this.attackGlow)
            glow.addColorStop(1, 'rgba(0,0,0,0)')
            context.fillStyle = glow
            context.beginPath()
            context.ellipse(cx, cy, R, R * 0.6, 0, 0, Math.PI * 2)
            context.fill()
            context.restore()
        }

        // v3: block guard shimmer
        if (this.blocking) {
            context.save()
            context.globalCompositeOperation = 'lighter'
            context.globalAlpha = 0.25
            const g2 = context.createRadialGradient(cx, cy, 5, cx, cy, 90)
            g2.addColorStop(0, '#9fd8ff')
            g2.addColorStop(1, 'rgba(0,0,0,0)')
            context.fillStyle = g2
            context.beginPath()
            context.ellipse(cx, cy, 90, 70, 0, 0, Math.PI * 2)
            context.fill()
            context.restore()
        }

        // v3: fx transforms — tilt / crouch / bounce around the feet centre
        const bounceY = this.fxBounce > 0 ? -Math.abs(Math.sin(performance.now() / 140)) * 14 * this.fxBounce : 0
        context.save()
        const feetX = this.position.x + 40
        const feetY = this.position.y + 150
        context.translate(feetX, feetY)
        context.rotate(this.fxTilt || 0)
        context.scale(1, this.fxScaleY || 1)
        context.translate(-feetX, -feetY + bounceY)
        // v4.5: ctx.filter is software-rendered on most phones (big lag spike on
        // every hit). On touch devices the hit flash is a cheap additive pass instead.
        if (this.fxFlash > 0 && !IS_TOUCH_DEVICE) {
            try { context.filter = `brightness(${1 + this.fxFlash * 2})` } catch (e) {}
        }
        context.drawImage(
            this.image,
            this.framesCurrent * (this.image.width / this.framesMax),
            0,
            this.image.width / this.framesMax,
            this.image.height,
            this.position.x - this.offset.x,
            this.position.y - this.offset.y,
            (this.image.width / this.framesMax) * this.scale,
            this.image.height * this.scale
        )
        if (this.fxFlash > 0 && IS_TOUCH_DEVICE) {
            context.globalCompositeOperation = 'lighter'
            context.globalAlpha = Math.min(0.55, this.fxFlash * 0.55)
            context.drawImage(
                this.image,
                this.framesCurrent * (this.image.width / this.framesMax),
                0,
                this.image.width / this.framesMax,
                this.image.height,
                this.position.x - this.offset.x,
                this.position.y - this.offset.y,
                (this.image.width / this.framesMax) * this.scale,
                this.image.height * this.scale
            )
        }
        context.restore()

        if(keys.Control.pressed){
            if(controlSwitch === 1){
                context.fillStyle = this.color
                context.fillRect(this.position.x, this.position.y, this.width, this.height)
                // // Attack box
                // // if(this.isAttacking){
                    context.fillStyle = 'green'
                    context.fillRect(this.attackBox.position.x, this.attackBox.position.y, this.attackBox.width, this.attackBox.height)
                // // }
            } else {
                controlSwitch = 0
            }
        }

    }

    animateFrames(){

        if (this.image === this.sprites.fall.image) {
            if (this.framesCurrent >= this.sprites.fall.framesMax - 1) {
                // Aqui, ao atingir o último quadro, você pode interromper a animação.
                return;

            }
        }
        this.framesElapsed++

        if(this.framesElapsed % this.framesHold === 0) {
            if (this.framesCurrent < this.framesMax - 1) {
                this.framesCurrent++
            } else {
                this.framesCurrent = 0
            }
        }
    }

    update() {
        this.draw()
        this.animateFrames()
    }
}

class Character extends Sprite {
    constructor({
        position,
        velocity,
        color = 'red',
        imageSrc, 
        scale = 1, 
        framesMax = 1,
        offset = { x:0, y:0 },
        sprites,
        attackBox = { offset: {x:0, y:0}, width: undefined, height: undefined},
        direction,
        canAttack = true,
        canMove = true,
        gotHit = false,
        leftClickCount = 0,
        rightClickCount = 0,
        damage = 4,
        attackCooldown = 700,
        attackGlow = null,
        speedMul = 1
        
    }){
        super({
            position,
            imageSrc,
            scale,
            framesMax,
            offset
        })
        this.velocity = velocity
        this.width = 80
        this.height = 150
        this.lastKey
        this.movSpeed = speed * speedMul
        this.damage = damage
        this.attackCooldown = attackCooldown
        this.attackGlow = attackGlow
        this.attackStartedAt = 0
        this.jumps = 2
        this.attackBox = {
            position: {
                x: this.position.x,
                y: this.position.y
            },
            offset: attackBox.offset,
            width: attackBox.width,
            height: attackBox.height
        }
        this.color = color
        this.isAttacking
        this.attackType = 'normal'
        this.blocking = false
        this.fxTilt = 0
        this.fxScaleY = 1
        this.fxFlash = 0
        this.fxBounce = 0
        this.winPose = false
        this.trail = []
        this.health = 100
        this.framesCurrent = 0
        this.framesElapsed = 0
        this.framesHold = 10
        this.sprites = sprites
        this.direction = direction
        this.canAttack = canAttack
        this.canMove = canMove
        this.gotHit = gotHit
        this.leftClickCount = leftClickCount
        this.rightClickCount = rightClickCount
        
        


        for (const sprite in this.sprites){
            sprites[sprite].image = new Image()
            sprites[sprite].image.src = sprites[sprite].imageSrc
        }
    }


    update() {
        this.draw()
        this.animateFrames()
        this.attackBox.position.x = this.position.x + this.attackBox.offset.x
        this.attackBox.position.y = this.position.y + this.attackBox.offset.y

        this.position.x += this.velocity.x
        this.position.y += this.velocity.y

        //Collision with ground
        if (isOnGround(this)) {
            this.velocity.y = 0
            this.jumps = 2
        } else {
            this.velocity.y += gravity
        }

        //Collision with walls
        if(this.position.x <= 0) {
            this.position.x = 0
        } else if (this.position.x + this.width >= worldW){
            this.position.x = worldW - this.width
        }

        // Defeat checker
        if(this.health === 0){
            this.switchSprite('fall')
            this.canMove = false
        }

        // v3: hit-stun recovery — after the stun window, the fighter can move/attack again
        if (this.gotHit && performance.now() > this.hitStunUntil) {
            this.gotHit = false
            this.canMove = true
            this.canAttack = true
        }



        
        
        // v3: fx decay + dash trail
        this.fxFlash = Math.max(0, this.fxFlash - 0.06)
        this.fxBounce = Math.max(0, this.fxBounce - 0.02)
        if (this.leftClickCount === 2 || this.rightClickCount === 2) {
            this.trail.push({ x: this.position.x, y: this.position.y })
            if (this.trail.length > 5) this.trail.shift()
        } else if (this.trail.length > 0) {
            this.trail.shift()
        }

        // Dash 
        if(this.leftClickCount === 2 || this.rightClickCount === 2){
            if(this.direction > 0){
                this.position.x += resolucao==='1280x720'? 20: 15
                this.switchSprite('dash')
            } else {
                this.position.x -= resolucao==='1280x720'? 20: 15
                this.switchSprite('dash-inverted')
            }
            // setTimeout(() => {
            //     this.leftClickCount = 0
            //     this.rightClickCount = 0
            // }, 300);
        }
        
        
    }
    

    // v3: attack types — normal / heavy / special / ultimate
    attack(type = 'normal') {
        this.isAttacking = true
        this.attackType = type
        this.canAttack = false
        this.attackStartedAt = performance.now()
        const cd = type === 'ultimate' ? 1400
            : type === 'special' ? 1000
            : type === 'heavy' ? Math.round(this.attackCooldown * 1.5)
            : this.attackCooldown
        setTimeout(()=>{
            this.canAttack = true
        }, cd)
    }

    // v3: blocking cuts damage to a quarter and prevents hit-stun.
    // Returns the actual damage dealt.
    takeHit(damage, opts = {}){
        if(this.health > 0){
            let dmg = damage !== undefined ? damage : 4
            if (this.blocking && !opts.unblockable) {
                dmg = Math.max(1, Math.round(dmg * 0.25))
                this.health -= dmg
                this.fxFlash = 0.5
                return dmg
            }
            this.gotHit = true
            this.isAttacking = false
            this.hitStunUntil = performance.now() + 300
            this.switchSprite('take-hit')
            this.canMove = false
            this.health -= dmg
            this.fxFlash = 0.8
            return dmg
        }
        return 0
    }

    // v3.2: hard reset of ALL sprite/animation state for a new round. The old
    // code relied on switchSprite('run') alone, but the fall guard could
    // refuse it and leave the KO'd fighter frozen on the 'fall' sprite
    // forever (round-2 revive bug). Called from startRound() BEFORE the
    // walk-in 'run' switch, so both fighters always start round 2 standing.
    resetForRound() {
        this.framesCurrent = 0
        this.framesElapsed = 0
        this.image = this.sprites.idle.image
        this.framesMax = this.sprites.idle.framesMax
        this.framesHold = this.sprites.idle.framesHold
        this.scale = this.sprites.idle.scale
        this.offset.y = this.sprites.idle.offset.y
        this.fxTilt = 0
        this.fxScaleY = 1
        this.fxFlash = 0
        this.fxBounce = 0
        this.winPose = false
        this.isAttacking = false
        this.attackType = 'normal'
        this.gotHit = false
        this.canMove = false
        this.canAttack = true
        this.blocking = false
        this.trail = []
    }
    
    // v4: pick the dedicated (direction-aware) sheet for a move, if it exists
    pickSheet(name) {
        const d = this.direction === -1 ? this.sprites[name + 'Inverted'] : this.sprites[name]
        return d && d.image ? d : null
    }

    applySheet(def) {
        this.image = def.image
        this.framesMax = def.framesMax
        this.framesCurrent = 0
        this.framesElapsed = 0
        this.framesHold = def.framesHold
        this.scale = def.scale
        this.offset.y = def.offset.y
    }

    switchSprite(sprite) {
        // v3: hold the attack pose until the attack finishes (hit lands or whiffs).
        // takeHit() clears isAttacking first, so a hit can still interrupt an attack.
        // v4: every attack animation (normal/heavy/special/ultimate) now plays through to its
        // follow-through frames instead of being cut off at the hit frame.
        const sp = this.sprites
        const atkImgs = [sp.attack, sp.attackInverted, sp.heavy, sp.heavyInverted, sp.special, sp.specialInverted, sp.ultimate, sp.ultimateInverted]
        const inAttackAnim = atkImgs.some(a => a && a.image === this.image)
        if (inAttackAnim && !this.gotHit && sprite !== 'fall' && sprite !== 'take-hit' &&
            (this.isAttacking || this.framesCurrent < 6)) {
            return
        }

        //overriding all other animations with the defeat animation
        // v3.2 FIX (round-2 revive bug): animateFrames() FREEZES the fall
        // animation on its last frame (framesCurrent = framesMax - 1), so the
        // old "< framesMax" guard stayed true FOREVER — no sprite could ever
        // replace the fall pose and the KO'd fighter lay on the floor for the
        // whole next round. Only block while the fall is actually still playing.
        if(this.image === this.sprites.fall.image && this.framesCurrent < this.sprites.fall.framesMax - 1){
            return
        }
        // v3: hold the take-hit pose for the whole hit-stun window (gotHit clears in update())
        if(this.image === this.sprites.takeHit.image && this.gotHit){
            return
        }
        
        //overriding all other animations with the dash animation
        if(this.image === this.sprites.dash.image && this.framesCurrent < this.sprites.dash.framesMax - 1 && !this.isAttacking || this.image === this.sprites.dashInverted.image && this.framesCurrent < this.sprites.dashInverted.framesMax - 1 && !this.isAttacking){
            return
        }


        switch(sprite) {
            case 'idle':
                if(this.image !== this.sprites.idle.image){
                    this.canMove = true
                    this.gotHit = false
                    this.image = this.sprites.idle.image
                    this.framesMax = this.sprites.idle.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.idle.framesHold
                    this.scale = this.sprites.idle.scale
                    this.offset.y = this.sprites.idle.offset.y
                    this.fxTilt = 0
                    this.fxScaleY = 1
                }
                break
            case 'idle-inverted':
                if(this.image !== this.sprites.idleInverted.image){
                    this.canMove = true
                    this.gotHit = false
                    this.image = this.sprites.idleInverted.image
                    this.framesMax = this.sprites.idleInverted.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.idleInverted.framesHold
                    this.scale = this.sprites.idleInverted.scale
                    this.offset.y = this.sprites.idleInverted.offset.y
                }
                break
            case 'run':
                if(this.image !== this.sprites.run.image){
                    this.canMove = true
                    this.image = this.sprites.run.image
                    this.framesMax = this.sprites.run.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.run.framesHold
                    this.scale = this.sprites.run.scale
                    this.offset.y = this.sprites.run.offset.y
                }
                break
            case 'run-inverted':
                if(this.image !== this.sprites.runInverted.image){
                    this.canMove = true
                    this.image = this.sprites.runInverted.image
                    this.framesMax = this.sprites.runInverted.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.runInverted.framesHold
                    this.scale = this.sprites.runInverted.scale
                    this.offset.y = this.sprites.runInverted.offset.y
                }
                break
            case 'jump':
                if(this.image !== this.sprites.jump.image){
                    this.image = this.sprites.jump.image
                    this.framesMax = this.sprites.jump.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.jump.framesHold
                    this.scale = this.sprites.jump.scale
                    this.offset.y = this.sprites.jump.offset.y
                }
                break
            case 'jump-inverted':
                if(this.image !== this.sprites.jumpInverted.image){
                    this.image = this.sprites.jumpInverted.image
                    this.framesMax = this.sprites.jumpInverted.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.jumpInverted.framesHold
                    this.scale = this.sprites.jumpInverted.scale
                    this.offset.y = this.sprites.jumpInverted.offset.y
                }
                break
            case 'attack':
                if(this.image !== this.sprites.attack.image){
                    this.image = this.sprites.attack.image
                    this.framesMax = this.sprites.attack.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.attack.framesHold
                    this.scale = this.sprites.attack.scale
                    this.offset.y = this.sprites.attack.offset.y
                }
                break
            case 'attack-inverted':
                if(this.image !== this.sprites.attackInverted.image){
                    this.image = this.sprites.attackInverted.image
                    this.framesMax = this.sprites.attackInverted.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.attackInverted.framesHold
                    this.scale = this.sprites.attackInverted.scale
                    this.offset.y = this.sprites.attackInverted.offset.y
                }
                break
            case 'take-hit':
                if(this.image !== this.sprites.takeHit.image){
                    this.canAttack = false
                    this.image = this.sprites.takeHit.image
                    this.framesMax = this.sprites.takeHit.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.takeHit.framesHold
                    this.scale = this.sprites.takeHit.scale
                    this.offset.y = this.sprites.takeHit.offset.y
                    this.fxTilt = this.direction === 1 ? -0.12 : 0.12
                }
                break
            case 'fall':
                if(this.image !== this.sprites.fall.image){
                    this.canAttack = false
                    this.image = this.sprites.fall.image
                    this.framesMax = this.sprites.fall.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.fall.framesHold
                    this.scale = this.sprites.fall.scale
                    this.offset.y = this.sprites.fall.offset.y
                    this.fxTilt = 0
                    this.fxScaleY = 1
                }
                break
            // ---- v3: effect-driven states (no new sprite art needed) ----
            case 'block': {
                // v4: dedicated guard animation
                const bs = this.pickSheet('block')
                if (bs) {
                    if (this.image !== bs.image) this.applySheet(bs)
                    this.fxTilt = 0
                    this.fxScaleY = 1
                    break
                }
                // fallback: crouched guard: idle pose, leaned back + squashed
                if(this.image !== this.sprites.idle.image){
                    this.image = this.sprites.idle.image
                    this.framesMax = this.sprites.idle.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.idle.framesHold
                    this.scale = this.sprites.idle.scale
                    this.offset.y = this.sprites.idle.offset.y
                }
                this.fxTilt = this.direction === 1 ? -0.10 : 0.10
                this.fxScaleY = 0.88
                break
            }
            case 'taunt':
            case 'win': {
                if (sprite === 'win') this.winPose = true
                const ws = this.pickSheet('win')
                if (ws) {
                    if (this.image !== ws.image) this.applySheet(ws)
                    this.fxTilt = 0
                    this.fxScaleY = 1
                    this.fxBounce = 0
                    if (sprite === 'win') this.fxFlash = Math.max(this.fxFlash, 0.3)
                    break
                }
                // fallback (v3 behaviour): idle pose + bounce
                this.fxBounce = 1
                if (sprite === 'win') this.fxFlash = 0.6
                if(this.image !== this.sprites.idle.image){
                    this.image = this.sprites.idle.image
                    this.framesMax = this.sprites.idle.framesMax
                    this.framesCurrent = 0
                    this.framesHold = this.sprites.idle.framesHold
                    this.scale = this.sprites.idle.scale
                    this.offset.y = this.sprites.idle.offset.y
                    this.fxTilt = 0
                    this.fxScaleY = 1
                }
                break
            }
            case 'attack2': {
                // heavy attack: dedicated animation (falls back to slowed attack pose)
                const hs = this.pickSheet('heavy')
                if (hs) {
                    if (this.image !== hs.image) this.applySheet(hs)
                    this.fxTilt = 0
                    break
                }
                const atk2 = this.direction === -1 ? this.sprites.attackInverted : this.sprites.attack
                if (this.image !== atk2.image) {
                    this.image = atk2.image
                    this.framesMax = atk2.framesMax
                    this.framesCurrent = 0
                    this.framesHold = atk2.framesHold * 2
                    this.scale = atk2.scale
                    this.offset.y = atk2.offset.y
                }
                this.fxTilt = this.direction === 1 ? 0.14 : -0.14
                break
            }
            case 'special':
            case 'ultimate': {
                const ss = this.pickSheet(sprite)
                if (ss) {
                    if (this.image !== ss.image) this.applySheet(ss)
                    this.fxTilt = 0
                    this.fxFlash = sprite === 'ultimate' ? 0.5 : 0.3
                    break
                }
                const atkS = this.direction === -1 ? this.sprites.attackInverted : this.sprites.attack
                if (this.image !== atkS.image) {
                    this.image = atkS.image
                    this.framesMax = atkS.framesMax
                    this.framesCurrent = 0
                    this.framesHold = atkS.framesHold
                    this.scale = atkS.scale
                    this.offset.y = atkS.offset.y
                }
                this.fxFlash = 0.9
                break
            }
            case 'dash':
                this.image = this.sprites.dash.image
                this.framesMax = this.sprites.dash.framesMax
                this.framesCurrent = 0
                this.framesHold = this.sprites.dash.framesHold
                this.scale = this.sprites.dash.scale
                this.offset.y = this.sprites.dash.offset.y
                break
            case 'dash-inverted':
                this.image = this.sprites.dashInverted.image
                this.framesMax = this.sprites.dashInverted.framesMax
                this.framesCurrent = 0
                this.framesHold = this.sprites.dashInverted.framesHold
                this.scale = this.sprites.dashInverted.scale
                this.offset.y = this.sprites.dashInverted.offset.y
                break
        }
    }
}

