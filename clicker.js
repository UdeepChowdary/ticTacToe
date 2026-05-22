/**
 * ==========================================================================
 * COSMIC ARCADE HANGAR - Pulsar Reflex (Speed Clicker) Controller
 * ==========================================================================
 */

let clickerController = null;

document.addEventListener('DOMContentLoaded', () => {
    // Wait for shared database to initialize
    if (!cosmicDb) {
        console.warn("Cosmic Database not yet initialized. Retrying in 50ms...");
        setTimeout(initClickerGame, 50);
    } else {
        initClickerGame();
    }
});

function initClickerGame() {
    clickerController = new ClickerController();
}

class ClickerController {
    constructor() {
        // Game parameters and state
        this.clickerGameActive = false;
        this.clickerScore = 0;
        this.clickerCombo = 1;
        this.clickerTimeRemaining = 30.0;
        this.clickerActiveIndex = null;
        
        this.clickerTimerInterval = null;
        this.clickerDecayTimeout = null;

        // Cache high scores database reference
        this.scores = cosmicDb.scores;

        // DOM Elements
        this.gridElement = document.getElementById('clicker-grid');
        this.overlayElement = document.getElementById('clicker-overlay');
        this.scoreValElement = document.getElementById('clicker-score-val');
        this.comboValElement = document.getElementById('clicker-combo-val');
        this.timerValElement = document.getElementById('clicker-timer-val');
        this.progressBarElement = document.getElementById('clicker-time-progress');
        this.statusMessage = document.getElementById('clicker-status-message');
        this.indicator = document.querySelector('.clicker-status-light');
        
        this.startBtn = document.getElementById('btn-clicker-start');
        this.resetBtn = document.getElementById('btn-clicker-reset');
        this.playAgainBtn = document.getElementById('btn-play-again');
        this.modal = document.getElementById('overlay-screen');
        this.modalTitle = document.getElementById('modal-title');
        this.modalMessage = document.getElementById('modal-message');

        // Setup Event Listeners
        this.setupEventListeners();
        this.initPulsarReflex();
    }

    setupEventListeners() {
        // Overlay cockpit start button
        if (this.startBtn) {
            this.startBtn.addEventListener('click', () => {
                this.startPulsarReflexGame();
            });
        }

        // Toolbar Reset button
        if (this.resetBtn) {
            this.resetBtn.addEventListener('click', () => {
                this.initPulsarReflex();
                if (soundSynth) soundSynth.playReset();
            });
        }

        // Play again modal button
        if (this.playAgainBtn) {
            this.playAgainBtn.addEventListener('click', () => {
                this.modal.classList.remove('active');
                this.initPulsarReflex();
                if (soundSynth) soundSynth.playReset();
            });
        }
    }

    initPulsarReflex() {
        this.clickerGameActive = false;
        this.clickerScore = 0;
        this.clickerCombo = 1;
        this.clickerTimeRemaining = 30.0;
        this.clickerActiveIndex = null;
        
        if (this.clickerTimerInterval) {
            clearInterval(this.clickerTimerInterval);
            this.clickerTimerInterval = null;
        }
        if (this.clickerDecayTimeout) {
            clearTimeout(this.clickerDecayTimeout);
            this.clickerDecayTimeout = null;
        }

        // Show start overlay cockpit
        if (this.overlayElement) this.overlayElement.classList.remove('hidden');
        if (this.scoreValElement) this.scoreValElement.textContent = '000';
        if (this.comboValElement) this.comboValElement.textContent = 'x1';
        if (this.timerValElement) this.timerValElement.textContent = '30';
        if (this.progressBarElement) this.progressBarElement.style.width = '100%';
        if (this.statusMessage) {
            this.statusMessage.textContent = 'Warp Speed Reflex Arena ready. Click targets before decay collapse!';
        }
        
        if (this.indicator) {
            this.indicator.className = 'clicker-status-light status-light-indicator';
        }

        // Re-cache and bind active events to prevent duplicate click bubbles
        const cells = this.gridElement.querySelectorAll('.clicker-cell');
        cells.forEach((cell, idx) => {
            cell.innerHTML = '';
            cell.className = 'clicker-cell';
            
            // Clone cell to strip existing listeners
            const clonedCell = cell.cloneNode(true);
            cell.replaceWith(clonedCell);
        });

        const freshCells = this.gridElement.querySelectorAll('.clicker-cell');
        freshCells.forEach((cell, idx) => {
            cell.addEventListener('mousedown', () => this.handleClickerCellPress(idx));
        });
    }

    startPulsarReflexGame() {
        if (this.overlayElement) this.overlayElement.classList.add('hidden');
        this.clickerGameActive = true;
        this.clickerScore = 0;
        this.clickerCombo = 1;
        this.clickerTimeRemaining = 30.0;

        if (soundSynth) soundSynth.playChime(660, 0.2, 'square');
        this.spawnPulsarReflexTarget();

        // 100ms precise timer decay ticker
        this.clickerTimerInterval = setInterval(() => {
            if (!this.clickerGameActive) return;
            
            this.clickerTimeRemaining -= 0.1;
            if (this.timerValElement) {
                this.timerValElement.textContent = Math.ceil(this.clickerTimeRemaining);
            }
            
            const pct = (this.clickerTimeRemaining / 30.0) * 100;
            if (this.progressBarElement) {
                this.progressBarElement.style.width = Math.max(0, pct) + '%';
            }

            if (this.clickerTimeRemaining <= 0) {
                this.triggerPulsarReflexLoss();
            }
        }, 100);
    }

    spawnPulsarReflexTarget() {
        const cells = this.gridElement.querySelectorAll('.clicker-cell');
        cells.forEach(c => {
            c.classList.remove('active-target');
            c.innerHTML = '';
        });

        const rIdx = Math.floor(Math.random() * 9);
        const cell = cells[rIdx];
        this.clickerActiveIndex = rIdx;

        cell.classList.add('active-target');

        // Bubbly target rings
        const target = document.createElement('div');
        target.className = 'pulsar-target';
        target.textContent = '⚡';

        const ring = document.createElement('div');
        ring.className = 'pulsar-decay-ring';

        cell.appendChild(target);
        cell.appendChild(ring);

        if (this.clickerDecayTimeout) clearTimeout(this.clickerDecayTimeout);

        // Accelerated decays based on score
        const baseDecay = 1200;
        const minimumDecay = 450;
        const decayTime = Math.max(minimumDecay, baseDecay - this.clickerScore * 9);

        this.clickerDecayTimeout = setTimeout(() => {
            if (this.clickerGameActive && this.clickerActiveIndex === rIdx) {
                // target decay miss!
                this.clickerCombo = 1;
                if (this.comboValElement) this.comboValElement.textContent = 'x1';
                
                if (soundSynth) soundSynth.playChime(220, 0.1, 'triangle');
                this.spawnPulsarReflexTarget();
            }
        }, decayTime);
    }

    handleClickerCellPress(idx) {
        if (!this.clickerGameActive) return;

        const cells = this.gridElement.querySelectorAll('.clicker-cell');
        const clickedCell = cells[idx];

        if (idx === this.clickerActiveIndex) {
            // Hit!
            this.clickerScore += 10 * this.clickerCombo;
            this.clickerTimeRemaining = Math.min(30.0, this.clickerTimeRemaining + 0.8); // reward time

            if (soundSynth) soundSynth.playReflexCombo(this.clickerCombo);
            
            if (spaceParticles) {
                const rect = clickedCell.getBoundingClientRect();
                spaceParticles.spawnStarburst(rect.left + rect.width / 2, rect.top + rect.height / 2, 'hit');
            }

            this.clickerCombo++;
            
            // Check combo badge unlock
            if (this.clickerCombo >= 5) {
                cosmicDb.unlockBadge('speed-demon');
            }

            this.updateClickerHUD();
            this.spawnPulsarReflexTarget();
        } else {
            // Miss! Penalty
            this.clickerCombo = 1;
            this.clickerTimeRemaining = Math.max(0.0, this.clickerTimeRemaining - 1.6); // deduct time
            
            if (soundSynth) soundSynth.playChime(150, 0.15, 'sawtooth');

            if (spaceParticles) {
                const rect = clickedCell.getBoundingClientRect();
                spaceParticles.spawnStarburst(rect.left + rect.width / 2, rect.top + rect.height / 2, 'miss');
            }

            this.updateClickerHUD();
        }
    }

    updateClickerHUD() {
        if (this.scoreValElement) {
            this.scoreValElement.textContent = String(this.clickerScore).padStart(3, '0');
        }
        if (this.comboValElement) {
            this.comboValElement.textContent = 'x' + this.clickerCombo;
        }
    }

    triggerPulsarReflexLoss() {
        this.clickerGameActive = false;
        clearInterval(this.clickerTimerInterval);
        if (this.clickerDecayTimeout) clearTimeout(this.clickerDecayTimeout);

        if (this.indicator) {
            this.indicator.classList.add('game-over');
        }

        if (this.statusMessage) {
            this.statusMessage.textContent = `TIME ELAPSED! Final score: ${this.clickerScore} points.`;
        }

        // Update high scores
        if (this.clickerScore > this.scores.clicker.highScore) {
            this.scores.clicker.highScore = this.clickerScore;
            cosmicDb.saveDatabase();
        }

        if (soundSynth) soundSynth.playExplosion();

        // Reveal final modal cockpit
        setTimeout(() => {
            if (this.modalTitle) {
                this.modalTitle.textContent = 'WARP MATRIX EXPIRED';
                this.modalTitle.className = 'glow-p2-text';
            }
            if (this.modalMessage) {
                this.modalMessage.textContent = `Warp engine overload! You secured ${this.clickerScore} total pulsar coordinates. Combo peaked at ${this.clickerCombo}x.`;
            }
            if (this.modal) this.modal.classList.add('active');
        }, 1200);
    }
}
