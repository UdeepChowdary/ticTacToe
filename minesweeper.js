/**
 * ==========================================================================
 * COSMIC ARCADE HANGAR - Asteroid Defusal (Space Minesweeper) Controller
 * ==========================================================================
 */

let minesweeperController = null;

document.addEventListener('DOMContentLoaded', () => {
    // Wait for shared database to initialize
    if (!cosmicDb) {
        console.warn("Cosmic Database not yet initialized. Retrying in 50ms...");
        setTimeout(initMinesweeperGame, 50);
    } else {
        initMinesweeperGame();
    }
});

function initMinesweeperGame() {
    minesweeperController = new MinesweeperController();
}

class MinesweeperController {
    constructor() {
        // Game parameters and state
        this.msActive = false;
        this.msFirstClick = true;
        this.msTimerValue = 0;
        this.msTimerInterval = null;
        this.msBoard = [];
        
        // Cache high scores database reference
        this.scores = cosmicDb.scores;

        // DOM Elements
        this.gridElement = document.getElementById('minesweeper-grid');
        this.flagCountElement = document.getElementById('ms-flag-count');
        this.timerElement = document.getElementById('ms-timer');
        this.faceBtn = document.getElementById('ms-face-btn');
        this.statusMessage = document.getElementById('ms-status-message');
        this.indicator = document.querySelector('.ms-status-light');
        
        this.resetBtn = document.getElementById('btn-ms-reset');
        this.playAgainBtn = document.getElementById('btn-play-again');
        this.modal = document.getElementById('overlay-screen');
        this.modalTitle = document.getElementById('modal-title');
        this.modalMessage = document.getElementById('modal-message');

        // Setup Event Listeners and Initialize Grid
        this.setupEventListeners();
        this.initMinesweeper();
    }

    setupEventListeners() {
        // Face button reset
        if (this.faceBtn) {
            this.faceBtn.addEventListener('click', () => {
                this.initMinesweeper();
                if (soundSynth) soundSynth.playReset();
            });
        }

        // Toolbar Reset button
        if (this.resetBtn) {
            this.resetBtn.addEventListener('click', () => {
                this.initMinesweeper();
                if (soundSynth) soundSynth.playReset();
            });
        }

        // Play again modal button
        if (this.playAgainBtn) {
            this.playAgainBtn.addEventListener('click', () => {
                this.modal.classList.remove('active');
                this.initMinesweeper();
                if (soundSynth) soundSynth.playReset();
            });
        }
    }

    initMinesweeper() {
        this.msActive = true;
        this.msFirstClick = true;
        this.msTimerValue = 0;
        
        if (this.faceBtn) this.faceBtn.textContent = '😊';
        if (this.flagCountElement) this.flagCountElement.textContent = '10';
        if (this.timerElement) this.timerElement.textContent = '000';
        if (this.statusMessage) {
            this.statusMessage.textContent = 'Left-click (tap) to scan grid sectors. Right-click (or hold) to flag high-energy hazards.';
        }

        if (this.indicator) {
            this.indicator.className = 'ms-status-light status-light-indicator';
        }

        if (this.msTimerInterval) {
            clearInterval(this.msTimerInterval);
            this.msTimerInterval = null;
        }

        this.msBoard = [];
        if (this.gridElement) this.gridElement.innerHTML = '';

        // Generate 9x9 empty grid sectors
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                const cellObj = {
                    row: r,
                    col: c,
                    isMine: false,
                    revealed: false,
                    flagged: false,
                    neighborMines: 0
                };
                this.msBoard.push(cellObj);

                const cellEl = document.createElement('div');
                cellEl.className = 'ms-cell';
                cellEl.dataset.row = r;
                cellEl.dataset.col = c;
                cellEl.setAttribute('tabindex', '0');
                cellEl.setAttribute('role', 'gridcell');
                cellEl.setAttribute('aria-label', `Sector at row ${r + 1}, column ${c + 1}: unrevealed`);

                // Bind clicks
                cellEl.addEventListener('click', () => this.handleCellClick(r, c));
                cellEl.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    this.handleCellRightClick(r, c);
                });

                // Keyboard support: Enter/Space to scan, F to flag
                cellEl.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        this.handleCellClick(r, c);
                    } else if (e.key === 'f' || e.key === 'F') {
                        e.preventDefault();
                        this.handleCellRightClick(r, c);
                    }
                });

                // Mobile Touch-Hold flag support
                let touchTimeout = null;
                cellEl.addEventListener('touchstart', (e) => {
                    if (!this.msActive) return;
                    touchTimeout = setTimeout(() => {
                        this.handleCellRightClick(r, c);
                        touchTimeout = null;
                    }, 400);
                }, { passive: true });
                
                cellEl.addEventListener('touchend', () => {
                    if (touchTimeout) {
                        clearTimeout(touchTimeout);
                        touchTimeout = null;
                    }
                }, { passive: true });

                if (this.gridElement) this.gridElement.appendChild(cellEl);
            }
        }
    }

    placeMines(firstRow, firstCol) {
        let placed = 0;
        
        while (placed < 10) {
            const idx = Math.floor(Math.random() * 81);
            const cell = this.msBoard[idx];
            
            // Check if mine already exists or is near first click coordinates
            if (cell.isMine) continue;
            
            const rDiff = Math.abs(cell.row - firstRow);
            const cDiff = Math.abs(cell.col - firstCol);
            
            if (rDiff <= 1 && cDiff <= 1) {
                // Ensure a safe 3x3 layout around start click
                continue;
            }

            cell.isMine = true;
            placed++;
        }

        // Calculate surrounding hazard numbers
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                const cell = this.msBoard[r * 9 + c];
                if (cell.isMine) continue;

                let count = 0;
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        const nr = r + dr;
                        const nc = c + dc;
                        if (nr >= 0 && nr < 9 && nc >= 0 && nc < 9) {
                            if (this.msBoard[nr * 9 + nc].isMine) count++;
                        }
                    }
                }
                cell.neighborMines = count;
            }
        }
    }

    handleCellClick(r, c) {
        if (!this.msActive) return;

        const idx = r * 9 + c;
        const cell = this.msBoard[idx];
        if (cell.revealed || cell.flagged) return;

        if (this.msFirstClick) {
            this.msFirstClick = false;
            this.placeMines(r, c);

            // Trigger scanner clock
            this.msTimerInterval = setInterval(() => {
                this.msTimerValue = Math.min(999, this.msTimerValue + 1);
                if (this.timerElement) {
                    this.timerElement.textContent = String(this.msTimerValue).padStart(3, '0');
                }
            }, 1000);
        }

        this.revealCell(r, c);
    }

    handleCellRightClick(r, c) {
        if (!this.msActive) return;

        const idx = r * 9 + c;
        const cell = this.msBoard[idx];
        const cellEl = this.gridElement.children[idx];

        if (cell.revealed) return;

        cell.flagged = !cell.flagged;
        if (cell.flagged) {
            cellEl.classList.add('flagged');
            cellEl.textContent = '🛰️'; // flag hazard scanner
            cellEl.setAttribute('aria-label', `Sector at row ${r + 1}, column ${c + 1}: flagged hazard`);
        } else {
            cellEl.classList.remove('flagged');
            cellEl.textContent = '';
            cellEl.setAttribute('aria-label', `Sector at row ${r + 1}, column ${c + 1}: unrevealed`);
        }

        // Refresh dynamic counter
        const flaggedCount = this.msBoard.filter(c => c.flagged).length;
        const remaining = Math.max(0, 10 - flaggedCount);
        if (this.flagCountElement) {
            this.flagCountElement.textContent = remaining;
        }

        if (soundSynth) soundSynth.playFlagToggle();
    }

    revealCell(r, c) {
        const idx = r * 9 + c;
        const cell = this.msBoard[idx];
        const cellEl = this.gridElement.children[idx];

        if (cell.revealed || cell.flagged) return;

        cell.revealed = true;
        cellEl.classList.add('revealed');

        if (cell.isMine) {
            cellEl.setAttribute('aria-label', `Sector at row ${r + 1}, column ${c + 1}: hazard triggered`);
            this.triggerLoss(idx);
            return;
        }

        if (soundSynth) soundSynth.playSonarPop(cell.neighborMines);

        if (cell.neighborMines > 0) {
            cellEl.textContent = cell.neighborMines;
            cellEl.classList.add(`num-${cell.neighborMines}`);
            cellEl.setAttribute('aria-label', `Sector at row ${r + 1}, column ${c + 1}: revealed, ${cell.neighborMines} neighboring hazards`);
        } else {
            cellEl.textContent = '';
            cellEl.setAttribute('aria-label', `Sector at row ${r + 1}, column ${c + 1}: revealed, safe`);
            // Recurse empty sectors flood fill
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = r + dr;
                    const nc = c + dc;
                    if (nr >= 0 && nr < 9 && nc >= 0 && nc < 9) {
                        this.revealCell(nr, nc);
                    }
                }
            }
        }

        this.checkWin();
    }

    triggerLoss(hitIdx) {
        this.msActive = false;
        clearInterval(this.msTimerInterval);
        if (this.faceBtn) this.faceBtn.textContent = '😵';

        if (this.indicator) {
            this.indicator.classList.add('game-over');
        }

        if (this.statusMessage) {
            this.statusMessage.textContent = 'ENERGY DETONATION OVERLOAD! Unstable anomaly triggered.';
        }

        // Reveal all high-energy asteroids
        this.msBoard.forEach((c, idx) => {
            const cellEl = this.gridElement.children[idx];
            if (c.isMine) {
                cellEl.classList.add('mined');
                cellEl.textContent = '☄️';
                cellEl.setAttribute('aria-label', `Sector at row ${c.row + 1}, column ${c.col + 1}: hazard asteroid`);
                if (idx === hitIdx) {
                    cellEl.textContent = '💥';
                    cellEl.setAttribute('aria-label', `Sector at row ${c.row + 1}, column ${c.col + 1}: hazard triggered explosion`);
                }
            }
        });

        if (soundSynth) soundSynth.playExplosion();

        if (spaceParticles) {
            const rect = this.gridElement.children[hitIdx].getBoundingClientRect();
            spaceParticles.spawnStarburst(rect.left + rect.width / 2, rect.top + rect.height / 2, 'mine');
            
            // Random auxiliary particles
            for(let i = 0; i < 3; i++) {
                setTimeout(() => {
                    const randX = Math.random() * window.innerWidth;
                    const randY = Math.random() * window.innerHeight;
                    spaceParticles.spawnStarburst(randX, randY, 'mine');
                }, 200 + i * 150);
            }
        }

        setTimeout(() => {
            if (this.modalTitle) {
                this.modalTitle.textContent = 'MISSION FAILED';
                this.modalTitle.className = 'glow-p2-text';
            }
            if (this.modalMessage) {
                this.modalMessage.textContent = 'Collision detected! Asteroid anomaly grid triggered full system meltdown.';
            }
            if (this.modal) this.modal.classList.add('active');
        }, 1200);
    }

    checkWin() {
        const won = this.msBoard.every(cell => cell.isMine || cell.revealed);
        if (won) {
            this.msActive = false;
            clearInterval(this.msTimerInterval);
            if (this.faceBtn) this.faceBtn.textContent = '😎';
            if (this.statusMessage) {
                this.statusMessage.textContent = 'MISSION SECURED! Sector scanned safely.';
            }

            // Save best sweep times
            const best = this.scores.minesweeper.bestTime;
            if (best === null || this.msTimerValue < best) {
                this.scores.minesweeper.bestTime = this.msTimerValue;
                cosmicDb.saveDatabase();
            }

            // Sync with Pilot Locker
            cosmicDb.unlockBadge('asteroid-defuser');
            
            if (soundSynth) soundSynth.playVictory();

            if (spaceParticles) {
                spaceParticles.triggerVictoryFireworks();
            }

            setTimeout(() => {
                if (this.modalTitle) {
                    this.modalTitle.textContent = 'ASTEROIDS SECURED';
                    this.modalTitle.className = 'glow-p1-text';
                }
                if (this.modalMessage) {
                    this.modalMessage.textContent = `Excellent work, Pilot! Sector scanned cleanly in ${this.msTimerValue} seconds without triggering alerts.`;
                }
                if (this.modal) this.modal.classList.add('active');
            }, 1200);
        }
    }
}
