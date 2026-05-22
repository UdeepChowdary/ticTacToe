/**
 * ==========================================================================
 * COSMIC ARCADE HANGAR - Core Shared Engine (Canvas, Synth & Database)
 * ==========================================================================
 */

// Global System Handlers
let spaceParticles = null;
let soundSynth = null;
let cosmicDb = null;

// Wait for DOM to load to initialize core systems
document.addEventListener('DOMContentLoaded', () => {
    // Initialize shared database
    cosmicDb = new CosmicDatabase();
    cosmicDb.loadDatabase();

    // Initialize Space Particle Canvas
    const canvasEl = document.getElementById('space-canvas');
    if (canvasEl) {
        spaceParticles = new SpaceBackground('space-canvas');
        // Apply saved theme to starfield background
        const savedTheme = cosmicDb.getTheme();
        spaceParticles.setTheme(savedTheme);
        document.body.className = `theme-${savedTheme}`;
    }

    // Initialize Sound Synthesizer
    soundSynth = new CosmicSynth();

    // Bind shared UI utility event listeners (Theme pickers, sound toggles, hyperdrive)
    setupSharedEventListeners();
    
    // Global listener to boot AudioContext & spaceship hum on first click
    document.body.addEventListener('click', () => {
        if (soundSynth) {
            soundSynth.init();
            soundSynth.startDrone();
        }
    }, { once: true });
});

/* ==========================================================================
   CLASS: CARTOON SMOKE PUFF EXPLOSION
   ========================================================================== */
class SmokePuff {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.radius = Math.random() * 8 + 4;
        this.vx = (Math.random() - 0.5) * 6;
        this.vy = (Math.random() - 0.5) * 6;
        this.alpha = 1;
        this.decay = Math.random() * 0.04 + 0.02;
        this.color = color;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.96;
        this.vy *= 0.96;
        this.radius += 0.4;
        this.alpha -= this.decay;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#0c082b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
}

/* ==========================================================================
   CLASS: SPACE BACKGROUND & 2D CARTOON PLANETARY SYSTEM
   ========================================================================== */
class SpaceBackground {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.stars = [];
        this.bursts = [];
        this.planets = [];
        this.shootingStars = [];
        this.hyperdrive = false; 
        this.particleLimit = 60;
        this.animationId = null;
        this.activeTheme = 'singularity';

        // Space Palette Color Maps per Theme (Comic Neobrutalist Styles)
        this.themePalettes = {
            singularity: {
                p1: '#00f2ff', // Cyber Cyan
                p2: '#ff007f', // Candy Magenta
                starGlows: ['#00f2ff', '#ff007f', '#ffffff', '#a29bfe'],
                bgClear: '#190933'
            },
            supernova: {
                p1: '#ffa200', // Gold/Orange
                p2: '#ff3c00', // Crimson Fire
                starGlows: ['#ffa200', '#ff3c00', '#ffffff', '#ffeaa7'],
                bgClear: '#2d0b0b'
            },
            andromeda: {
                p1: '#00ffcc', // Mint/Teal
                p2: '#bd5eff', // Cosmic Orchid Purple
                starGlows: ['#00ffcc', '#bd5eff', '#ffffff', '#e8c4ff'],
                bgClear: '#051d24'
            }
        };

        this.colors = this.themePalettes.singularity;

        this.resize();
        this.initStars();
        this.initPlanets();
        this.start();

        // Handle window resizing dynamically to safeguard star and planet positions
        window.addEventListener('resize', () => {
            this.resize();
        });

        // Handle page visibility changes to pause loops and save energy/CPU
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.stop();
            } else {
                this.start();
            }
        });
    }

    resize() {
        const oldW = this.canvas.width;
        const oldH = this.canvas.height;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;

        // Proportional coordinates adjustment to keep star/planet coordinates scaled
        if (this.stars && this.stars.length > 0 && oldW && oldH) {
            const scaleX = this.canvas.width / oldW;
            const scaleY = this.canvas.height / oldH;
            this.stars.forEach(star => {
                star.x *= scaleX;
                star.y *= scaleY;
            });
            this.planets.forEach(planet => {
                planet.x *= scaleX;
                planet.y *= scaleY;
            });
        }
    }

    setTheme(themeName) {
        if (this.themePalettes[themeName]) {
            this.activeTheme = themeName;
            this.colors = this.themePalettes[themeName];
            this.initStars(); // Re-seed star colors
            this.initPlanets(); // Re-seed planet colors
        }
    }

    initStars() {
        this.stars = [];
        const count = Math.min(this.particleLimit, Math.floor((this.canvas.width * this.canvas.height) / 18000));
        
        for (let i = 0; i < count; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2.5 + 1.2,
                speed: Math.random() * 0.3 + 0.1,
                opacity: Math.random() * 0.8 + 0.2,
                isSparkle: Math.random() < 0.35,
                glowColor: this.colors.starGlows[Math.floor(Math.random() * this.colors.starGlows.length)]
            });
        }
    }

    initPlanets() {
        // Seed 3 drifting cartoon planets
        const palettes = {
            singularity: [
                { color: '#852b2b', crater: '#4a1515' },
                { color: '#bd5eff', crater: '#742ab8' },
                { color: '#00f2ff', crater: '#00a8b3' }
            ],
            supernova: [
                { color: '#ffa200', crater: '#b37100' },
                { color: '#ff3c00', crater: '#b32a00' },
                { color: '#852b2b', crater: '#4a1515' }
            ],
            andromeda: [
                { color: '#00ffcc', crater: '#00b377' },
                { color: '#14505c', crater: '#031014' },
                { color: '#bd5eff', crater: '#742ab8' }
            ]
        };

        const currentThemeColors = palettes[this.activeTheme] || palettes.singularity;

        this.planets = [
            {
                x: this.canvas.width * 0.15,
                y: this.canvas.height * 0.25,
                radius: 45,
                color: currentThemeColors[0].color,
                craterColor: currentThemeColors[0].crater,
                hasRing: true,
                ringAngle: 0.25,
                speed: 0.04,
                craters: [
                    { ox: -14, oy: -12, r: 8 },
                    { ox: 16, oy: 14, r: 10 }
                ]
            },
            {
                x: this.canvas.width * 0.8,
                y: this.canvas.height * 0.6,
                radius: 60,
                color: currentThemeColors[1].color,
                craterColor: currentThemeColors[1].crater,
                hasRing: false,
                speed: 0.02,
                craters: [
                    { ox: -20, oy: 10, r: 12 },
                    { ox: 15, oy: -18, r: 9 },
                    { ox: 0, oy: 22, r: 6 }
                ]
            },
            {
                x: this.canvas.width * 0.5,
                y: this.canvas.height * 0.85,
                radius: 30,
                color: currentThemeColors[2].color,
                craterColor: currentThemeColors[2].crater,
                hasRing: false,
                speed: 0.06,
                craters: [
                    { ox: -6, oy: -6, r: 5 },
                    { ox: 8, oy: 8, r: 4 }
                ]
            }
        ];
    }

    start() {
        if (this.animationId) return;
        
        const loop = () => {
            this.update();
            this.draw();
            this.animationId = requestAnimationFrame(loop);
        };
        
        this.animationId = requestAnimationFrame(loop);
    }

    stop() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    update() {
        // Star drifts
        this.stars.forEach(star => {
            if (this.hyperdrive) {
                star.y += star.speed * 18; 
            } else {
                star.y += star.speed;
            }
            
            // Sparkle animations
            if (star.isSparkle && Math.random() < 0.02) {
                star.opacity = Math.random() * 0.8 + 0.2;
            }
            
            // Loop star around canvas boundaries
            if (star.y > this.canvas.height) {
                star.y = -10;
                star.x = Math.random() * this.canvas.width;
            }
        });

        // Planets slow orbital drift
        this.planets.forEach(planet => {
            planet.x -= planet.speed;
            if (planet.x < -planet.radius * 2) {
                planet.x = this.canvas.width + planet.radius * 2;
                planet.y = Math.random() * this.canvas.height * 0.8 + this.canvas.height * 0.1;
            }
        });

        // Shooting stars random triggers
        if (Math.random() < 0.004 && this.shootingStars.length < 2 && !this.hyperdrive) {
            this.shootingStars.push({
                x: Math.random() * this.canvas.width * 0.6,
                y: 0,
                length: Math.random() * 80 + 50,
                vx: Math.random() * 4 + 4,
                vy: Math.random() * 3 + 3,
                life: 1.0,
                decay: Math.random() * 0.02 + 0.015,
                color: Math.random() < 0.5 ? this.colors.p1 : this.colors.p2
            });
        }

        this.shootingStars.forEach((s, idx) => {
            s.x += s.vx;
            s.y += s.vy;
            s.life -= s.decay;
            if (s.life <= 0) {
                this.shootingStars.splice(idx, 1);
            }
        });

        // Update active click burst smoke particles
        this.bursts.forEach((puff, idx) => {
            puff.update();
            if (puff.alpha <= 0) {
                this.bursts.splice(idx, 1);
            }
        });
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 1. Draw Drift Stars
        this.stars.forEach(star => {
            this.ctx.save();
            this.ctx.fillStyle = star.glowColor;
            this.ctx.globalAlpha = star.opacity;

            if (star.isSparkle && !this.hyperdrive) {
                // Cross Sparkle Vector drawing style
                this.ctx.beginPath();
                this.ctx.moveTo(star.x, star.y - star.size * 2);
                this.ctx.lineTo(star.x + star.size * 0.5, star.y - star.size * 0.5);
                this.ctx.lineTo(star.x + star.size * 2, star.y);
                this.ctx.lineTo(star.x + star.size * 0.5, star.y + star.size * 0.5);
                this.ctx.lineTo(star.x, star.y + star.size * 2);
                this.ctx.lineTo(star.x - star.size * 0.5, star.y + star.size * 0.5);
                this.ctx.lineTo(star.x - star.size * 2, star.y);
                this.ctx.lineTo(star.x - star.size * 0.5, star.y - star.size * 0.5);
                this.ctx.closePath();
                this.ctx.fill();
            } else if (this.hyperdrive) {
                // Glow tail hyperdrive streak paths
                this.ctx.strokeStyle = star.glowColor;
                this.ctx.lineWidth = star.size * 0.8;
                this.ctx.beginPath();
                this.ctx.moveTo(star.x, star.y);
                this.ctx.lineTo(star.x, star.y - star.size * 12);
                this.ctx.stroke();
            } else {
                // Standard bubbly circle stars
                this.ctx.beginPath();
                this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                this.ctx.fill();
            }
            this.ctx.restore();
        });

        // 2. Draw 2D Cartoon Planets
        this.planets.forEach(planet => {
            this.ctx.save();
            
            // Planet Ring (Draw back portion of the ring first)
            if (planet.hasRing) {
                this.ctx.strokeStyle = '#0c082b';
                this.ctx.lineWidth = 14;
                this.ctx.save();
                this.ctx.translate(planet.x, planet.y);
                this.ctx.rotate(planet.ringAngle);
                this.ctx.scale(2.2, 0.45);
                this.ctx.beginPath();
                this.ctx.arc(0, 0, planet.radius, Math.PI, 0); // draw back ring half arc
                this.ctx.stroke();
                
                // Ring Fill (Back portion)
                this.ctx.strokeStyle = this.colors.p2;
                this.ctx.lineWidth = 8;
                this.ctx.stroke();
                this.ctx.restore();
            }

            // Planet Body Outline
            this.ctx.fillStyle = planet.color;
            this.ctx.strokeStyle = '#0c082b';
            this.ctx.lineWidth = 5;
            this.ctx.beginPath();
            this.ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();

            // Planet Craters (bubbly circular crater overlays)
            this.ctx.fillStyle = planet.craterColor;
            this.ctx.lineWidth = 3;
            planet.craters.forEach(c => {
                this.ctx.beginPath();
                this.ctx.arc(planet.x + c.ox, planet.y + c.oy, c.r, 0, Math.PI * 2);
                this.ctx.fill();
                this.ctx.stroke();
            });

            // Planet Ring (Draw front portion of the ring on top of planet body)
            if (planet.hasRing) {
                this.ctx.strokeStyle = '#0c082b';
                this.ctx.lineWidth = 14;
                this.ctx.save();
                this.ctx.translate(planet.x, planet.y);
                this.ctx.rotate(planet.ringAngle);
                this.ctx.scale(2.2, 0.45);
                this.ctx.beginPath();
                this.ctx.arc(0, 0, planet.radius, 0, Math.PI); // front ring half arc
                this.ctx.stroke();
                
                this.ctx.strokeStyle = this.colors.p2;
                this.ctx.lineWidth = 8;
                this.ctx.stroke();
                this.ctx.restore();
            }

            this.ctx.restore();
        });

        // 3. Draw Shooting Star streaks
        this.shootingStars.forEach(s => {
            this.ctx.save();
            this.ctx.strokeStyle = s.color;
            this.ctx.globalAlpha = s.life;
            this.ctx.lineWidth = 4;
            this.ctx.beginPath();
            this.ctx.moveTo(s.x, s.y);
            this.ctx.lineTo(s.x - s.vx * 3, s.y - s.vy * 3);
            this.ctx.stroke();
            this.ctx.restore();
        });

        // 4. Draw click explosive bubble smoke puffs
        this.bursts.forEach(puff => {
            puff.draw(this.ctx);
        });
    }

    spawnStarburst(x, y, type = 'X') {
        const count = 12;
        let palette = [this.colors.p1, '#ffffff'];
        if (type === 'O') palette = [this.colors.p2, '#ffffff'];
        else if (type === 'win') palette = ['#ffbd00', '#ffffff', '#ffebc4'];

        for (let i = 0; i < count; i++) {
            const color = palette[Math.floor(Math.random() * palette.length)];
            this.bursts.push(new SmokePuff(x, y, color));
        }
    }

    triggerVictoryFireworks() {
        let launchCount = 0;
        const fire = () => {
            if (launchCount > 5) return;
            const rx = Math.random() * this.canvas.width * 0.8 + this.canvas.width * 0.1;
            const ry = Math.random() * this.canvas.height * 0.6 + this.canvas.height * 0.2;
            const type = Math.random() < 0.5 ? 'X' : 'O';
            
            this.spawnStarburst(rx, ry, 'win');
            if (soundSynth) soundSynth.playChime(600 + Math.random() * 400, 0.18, 'square');
            
            launchCount++;
            setTimeout(fire, 200 + Math.random() * 250);
        };
        fire();
    }
}

/* ==========================================================================
   CLASS: RETRO CHIPTUNE AUDIO SYNTHESIZER
   ========================================================================== */
class CosmicSynth {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.droneOsc1 = null;
        this.droneOsc2 = null;
        this.droneGain = null;
        this.droneFilter = null;
        this.droneActive = false;
        
        const savedMute = localStorage.getItem('cosmic_tic_tac_toe_muted');
        if (savedMute !== null) {
            this.muted = savedMute === 'true';
        }
    }

    init() {
        if (this.ctx) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.error('AudioContext is not supported.', e);
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        localStorage.setItem('cosmic_tic_tac_toe_muted', this.muted);
        
        if (this.muted) {
            this.fadeDroneOut();
        } else {
            this.fadeDroneIn();
        }
        return this.muted;
    }

    startDrone() {
        if (this.muted || !this.ctx || this.droneActive) return;
        
        try {
            this.ctx.resume();
            const now = this.ctx.currentTime;
            
            this.droneGain = this.ctx.createGain();
            this.droneGain.gain.setValueAtTime(0.001, now);
            
            this.droneFilter = this.ctx.createBiquadFilter();
            this.droneFilter.type = 'lowpass';
            this.droneFilter.frequency.setValueAtTime(80, now); 
            
            this.droneOsc1 = this.ctx.createOscillator();
            this.droneOsc1.type = 'triangle';
            this.droneOsc1.frequency.setValueAtTime(65, now); 
            
            this.droneOsc2 = this.ctx.createOscillator();
            this.droneOsc2.type = 'triangle';
            this.droneOsc2.frequency.setValueAtTime(66.5, now); 
            
            this.droneOsc1.connect(this.droneFilter);
            this.droneOsc2.connect(this.droneFilter);
            this.droneFilter.connect(this.droneGain);
            this.droneGain.connect(this.ctx.destination);
            
            this.droneOsc1.start();
            this.droneOsc2.start();
            this.droneActive = true;
            
            this.droneGain.gain.linearRampToValueAtTime(0.05, now + 1.5);
        } catch (e) {
            console.error('Drone failed.', e);
        }
    }

    fadeDroneOut() {
        if (!this.ctx || !this.droneGain || !this.droneActive) return;
        const now = this.ctx.currentTime;
        this.droneGain.gain.cancelScheduledValues(now);
        this.droneGain.gain.setValueAtTime(this.droneGain.gain.value, now);
        this.droneGain.gain.linearRampToValueAtTime(0.0001, now + 0.6);
        
        setTimeout(() => {
            if (this.muted && this.droneActive) {
                this.stopDrone();
            }
        }, 700);
    }

    fadeDroneIn() {
        if (this.muted || !this.ctx) return;
        if (!this.droneActive) {
            this.startDrone();
        } else {
            const now = this.ctx.currentTime;
            this.droneGain.gain.cancelScheduledValues(now);
            this.droneGain.gain.setValueAtTime(this.droneGain.gain.value, now);
            this.droneGain.gain.linearRampToValueAtTime(0.05, now + 1.0);
        }
    }

    stopDrone() {
        if (this.droneOsc1) {
            try { this.droneOsc1.stop(); } catch(e) {}
            this.droneOsc1.disconnect();
            this.droneOsc1 = null;
        }
        if (this.droneOsc2) {
            try { this.droneOsc2.stop(); } catch(e) {}
            this.droneOsc2.disconnect();
            this.droneOsc2 = null;
        }
        if (this.droneGain) {
            this.droneGain.disconnect();
            this.droneGain = null;
        }
        if (this.droneFilter) {
            this.droneFilter.disconnect();
            this.droneFilter = null;
        }
        this.droneActive = false;
    }

    playChime(frequency, duration = 0.15, type = 'triangle') {
        if (this.muted || !this.ctx) return;
        
        this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
        
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playMove(player) {
        if (this.muted || !this.ctx) return;
        this.ctx.resume();
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        const now = this.ctx.currentTime;
        
        if (player === 'X') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(500, now);
            osc.frequency.exponentialRampToValueAtTime(1000, now + 0.12);
            
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            
            osc.start();
            osc.stop(now + 0.12);
        } else {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(450, now);
            osc.frequency.exponentialRampToValueAtTime(150, now + 0.15);
            
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            
            osc.start();
            osc.stop(now + 0.15);
        }
    }

    playVictory() {
        if (this.muted || !this.ctx) return;
        this.ctx.resume();
        
        const now = this.ctx.currentTime;
        const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
        
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + idx * 0.08);
            
            gain.gain.setValueAtTime(0.0, now + idx * 0.08);
            gain.gain.linearRampToValueAtTime(0.05, now + idx * 0.08 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.35);
            
            osc.start(now + idx * 0.08);
            osc.stop(now + idx * 0.08 + 0.35);
        });
    }

    playDraw() {
        if (this.muted || !this.ctx) return;
        this.ctx.resume();
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        const now = this.ctx.currentTime;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.linearRampToValueAtTime(60, now + 0.45);
        
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
        
        osc.start();
        osc.stop(now + 0.45);
    }

    playReset() {
        this.playChime(587.33, 0.1, 'triangle');
        setTimeout(() => this.playChime(880.00, 0.12, 'square'), 70);
    }

    playUnlock() {
        this.playChime(659.25, 0.1, 'square');
        setTimeout(() => this.playChime(987.77, 0.15, 'square'), 80);
    }

    playAchievement() {
        if (this.muted || !this.ctx) return;
        this.ctx.resume();
        
        const now = this.ctx.currentTime;
        const melody = [523.25, 659.25, 783.99, 1046.50, 1318.51];
        
        melody.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + idx * 0.05);
            
            gain.gain.setValueAtTime(0.0, now + idx * 0.05);
            gain.gain.linearRampToValueAtTime(0.06, now + idx * 0.05 + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.25);
            
            osc.start(now + idx * 0.05);
            osc.stop(now + idx * 0.05 + 0.25);
        });
    }

    playSonarPop(adjacent) {
        const pitch = 250 + adjacent * 80;
        this.playChime(pitch, 0.08, 'triangle');
    }

    playFlagToggle() {
        this.playChime(150, 0.04, 'triangle');
    }

    playExplosion() {
        if (this.muted || !this.ctx) return;
        this.ctx.resume();
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(30, this.ctx.currentTime + 0.7);
        
        gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.7);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.7);
    }

    playMemoryTick() {
        this.playChime(800, 0.03, 'triangle');
    }

    playMemoryMatch() {
        this.playChime(587.33, 0.08, 'square');
        setTimeout(() => this.playChime(783.99, 0.12, 'square'), 50);
    }

    playReflexCombo(combo) {
        if (this.muted || !this.ctx) return;
        this.ctx.resume();
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.type = 'square';
        const pitch = 350 * Math.pow(1.15, combo);
        osc.frequency.setValueAtTime(pitch, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(pitch * 1.3, this.ctx.currentTime + 0.06);
        
        gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.07);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.07);
    }
}

/* ==========================================================================
   CLASS: PERSISTENT LOCALSTORAGE DATABASE
   ========================================================================== */
class CosmicDatabase {
    constructor() {
        this.scores = {
            pvp: { X: 0, O: 0, draws: 0, streakX: 0, streakO: 0 },
            pve: { X: 0, O: 0, draws: 0, streakX: 0, streakO: 0 },
            simulation: { X: 0, O: 0, draws: 0, streakX: 0, streakO: 0 },
            minesweeper: { bestTime: null },
            clicker: { highScore: 0 },
            memory: { bestFlips: null }
        };

        this.achievements = {
            unlockedBadges: [],
            streakAgainstHardAI: 0,
            consecutiveWins: 0,
            themesPlayed: []
        };
        
        this.missionHistory = [];
        this.activeTheme = 'singularity';
    }

    loadDatabase() {
        const savedScores = localStorage.getItem('cosmic_tic_tac_toe_scores');
        if (savedScores) {
            try { 
                const loaded = JSON.parse(savedScores);
                this.scores = { ...this.scores, ...loaded };
            } catch (e) {
                console.warn("Storage warning: corrupted scores data, healing database defaults.", e);
                this.scores = {
                    pvp: { X: 0, O: 0, draws: 0, streakX: 0, streakO: 0 },
                    pve: { X: 0, O: 0, draws: 0, streakX: 0, streakO: 0 },
                    simulation: { X: 0, O: 0, draws: 0, streakX: 0, streakO: 0 },
                    minesweeper: { bestTime: null },
                    clicker: { highScore: 0 },
                    memory: { bestFlips: null }
                };
                localStorage.setItem('cosmic_tic_tac_toe_scores', JSON.stringify(this.scores));
            }
        }
        
        const savedBadges = localStorage.getItem('cosmic_tic_tac_toe_achievements');
        if (savedBadges) {
            try { 
                const loaded = JSON.parse(savedBadges);
                this.achievements = { ...this.achievements, ...loaded };
            } catch (e) {
                console.warn("Storage warning: corrupted achievements data, healing database defaults.", e);
                this.achievements = {
                    unlockedBadges: [],
                    streakAgainstHardAI: 0,
                    consecutiveWins: 0,
                    themesPlayed: []
                };
                localStorage.setItem('cosmic_tic_tac_toe_achievements', JSON.stringify(this.achievements));
            }
        }

        const savedHistory = localStorage.getItem('cosmic_tic_tac_toe_history');
        if (savedHistory) {
            try { 
                this.missionHistory = JSON.parse(savedHistory); 
            } catch (e) {
                console.warn("Storage warning: corrupted mission history, healing database defaults.", e);
                this.missionHistory = [];
                localStorage.setItem('cosmic_tic_tac_toe_history', JSON.stringify(this.missionHistory));
            }
        }

        const savedTheme = localStorage.getItem('cosmic_arcade_active_theme');
        if (savedTheme) {
            this.activeTheme = savedTheme;
        } else {
            this.activeTheme = 'singularity';
        }
    }

    saveDatabase() {
        localStorage.setItem('cosmic_tic_tac_toe_scores', JSON.stringify(this.scores));
        localStorage.setItem('cosmic_tic_tac_toe_achievements', JSON.stringify(this.achievements));
    }

    saveHistory() {
        localStorage.setItem('cosmic_tic_tac_toe_history', JSON.stringify(this.missionHistory));
    }

    saveTheme(themeName) {
        this.activeTheme = themeName;
        localStorage.setItem('cosmic_arcade_active_theme', themeName);
        
        if (!this.achievements.themesPlayed.includes(themeName)) {
            this.achievements.themesPlayed.push(themeName);
            this.saveDatabase();
        }
    }

    getTheme() {
        return this.activeTheme;
    }

    clearAllScores() {
        this.scores = {
            pvp: { X: 0, O: 0, draws: 0, streakX: 0, streakO: 0 },
            pve: { X: 0, O: 0, draws: 0, streakX: 0, streakO: 0 },
            simulation: { X: 0, O: 0, draws: 0, streakX: 0, streakO: 0 },
            minesweeper: { bestTime: null },
            clicker: { highScore: 0 },
            memory: { bestFlips: null }
        };
        this.achievements.consecutiveWins = 0;
        this.achievements.streakAgainstHardAI = 0;
        
        this.saveDatabase();
    }

    recordMissionLedger(winner, mode, difficulty, size, movesRecorded) {
        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const record = {
            mode: mode,
            difficulty: difficulty,
            size: size,
            winner: winner,
            moves: movesRecorded,
            time: timestamp
        };

        this.missionHistory.unshift(record);
        if (this.missionHistory.length > 15) {
            this.missionHistory.pop();
        }

        this.saveHistory();
    }

    unlockBadge(badgeId) {
        if (this.achievements.unlockedBadges.includes(badgeId)) return false;
        
        this.achievements.unlockedBadges.push(badgeId);
        this.saveDatabase();
        
        if (soundSynth) soundSynth.playAchievement();
        if (spaceParticles) {
            spaceParticles.spawnStarburst(window.innerWidth / 2, window.innerHeight / 2, 'win');
        }
        return true;
    }

    validateProfile(data) {
        if (!data || typeof data !== 'object') return false;
        
        // Check scores
        if (!data.scores || typeof data.scores !== 'object') return false;
        const requiredScores = ['pvp', 'pve', 'simulation', 'minesweeper', 'clicker', 'memory'];
        for (const key of requiredScores) {
            if (!data.scores[key] || typeof data.scores[key] !== 'object') return false;
        }
        
        // Check achievements
        if (!data.achievements || typeof data.achievements !== 'object') return false;
        if (!Array.isArray(data.achievements.unlockedBadges)) return false;
        if (typeof data.achievements.streakAgainstHardAI !== 'number') return false;
        if (typeof data.achievements.consecutiveWins !== 'number') return false;
        if (!Array.isArray(data.achievements.themesPlayed)) return false;
        
        // Check mission history
        if (!Array.isArray(data.missionHistory)) return false;
        
        // Check activeTheme
        if (data.activeTheme && typeof data.activeTheme !== 'string') return false;
        
        return true;
    }

    importProfile(data) {
        if (!this.validateProfile(data)) {
            throw new Error("Invalid profile structure detected.");
        }
        
        this.scores = data.scores;
        this.achievements = data.achievements;
        this.missionHistory = data.missionHistory;
        if (data.activeTheme) {
            this.activeTheme = data.activeTheme;
            localStorage.setItem('cosmic_arcade_active_theme', this.activeTheme);
        }
        
        this.saveDatabase();
        this.saveHistory();
        return true;
    }
}

/* ==========================================================================
   GLOBAL UTILITIES: THEME & AUDIO BAR BOOTSTRAPPER
   ========================================================================== */
function setupSharedEventListeners() {
    // 1. Theme picker selectors buttons
    const singBtn = document.getElementById('theme-singularity-btn');
    const superBtn = document.getElementById('theme-supernova-btn');
    const andrBtn = document.getElementById('theme-andromeda-btn');

    const updateThemeActiveButtons = (themeName) => {
        document.querySelectorAll('.theme-bubble-btn').forEach(btn => btn.classList.remove('active'));
        const activeBtn = document.getElementById(`theme-${themeName}-btn`);
        if (activeBtn) activeBtn.classList.add('active');
    };

    const applyTheme = (themeName) => {
        if (cosmicDb) cosmicDb.saveTheme(themeName);
        document.body.className = `theme-${themeName}`;
        updateThemeActiveButtons(themeName);
        
        if (spaceParticles) {
            spaceParticles.setTheme(themeName);
        }

        if (soundSynth) {
            const pitches = { singularity: 880, supernova: 659.25, andromeda: 587.33 };
            soundSynth.playChime(pitches[themeName], 0.2, 'square');
        }

        // Trigger updates if we are in game specific contexts that need repaint
        if (window.onThemeChanged) {
            window.onThemeChanged(themeName);
        }
    };

    if (singBtn) singBtn.addEventListener('click', () => applyTheme('singularity'));
    if (superBtn) superBtn.addEventListener('click', () => applyTheme('supernova'));
    if (andrBtn) andrBtn.addEventListener('click', () => applyTheme('andromeda'));

    // Apply active theme indicators
    if (cosmicDb) {
        updateThemeActiveButtons(cosmicDb.getTheme());
    }

    // 2. Sound Switch Toggle Mute
    const audioBtn = document.getElementById('btn-audio-toggle');
    const audioIcon = document.getElementById('audio-icon');

    if (audioBtn) {
        // Sync mute classes on load
        if (soundSynth && soundSynth.muted) {
            audioBtn.classList.remove('active');
            if (audioIcon) audioIcon.textContent = '🔇';
        }

        audioBtn.addEventListener('click', () => {
            if (!soundSynth) return;
            const isMuted = soundSynth.toggleMute();
            
            if (isMuted) {
                audioBtn.classList.remove('active');
                if (audioIcon) audioIcon.textContent = '🔇';
            } else {
                audioBtn.classList.add('active');
                if (audioIcon) audioIcon.textContent = '🔊';
                soundSynth.playChime(800, 0.1, 'square');
            }
        });
    }

    // 3. Particle Starfield Toggles
    const starBtn = document.getElementById('btn-particle-toggle');
    const starIcon = document.getElementById('particle-icon');

    if (starBtn) {
        starBtn.addEventListener('click', () => {
            if (!spaceParticles) return;
            spaceParticles.hyperdrive = !spaceParticles.hyperdrive;
            
            if (spaceParticles.hyperdrive) {
                starBtn.classList.add('active');
                if (starIcon) starIcon.textContent = '⭐';
                if (soundSynth) soundSynth.playChime(950, 0.12, 'square');
            } else {
                starBtn.classList.remove('active');
                if (starIcon) starIcon.textContent = '✨';
                if (soundSynth) soundSynth.playChime(400, 0.12, 'triangle');
            }
        });
    }
}
