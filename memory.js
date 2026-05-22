/**
 * ==========================================================================
 * COSMIC ARCADE HANGAR - Quantum Matcher (Memory Pairs) Controller
 * ==========================================================================
 */

let memoryController = null;

document.addEventListener('DOMContentLoaded', () => {
    // Wait for shared database to initialize
    if (!cosmicDb) {
        console.warn("Cosmic Database not yet initialized. Retrying in 50ms...");
        setTimeout(initMemoryGame, 50);
    } else {
        initMemoryGame();
    }
});

function initMemoryGame() {
    memoryController = new MemoryController();
}

class MemoryController {
    constructor() {
        // Game parameters and state
        this.memoryActive = false;
        this.memoryMovesCount = 0;
        this.memoryMatchesCount = 0;
        this.memoryFlippedCards = [];

        // Cache high scores database reference
        this.scores = cosmicDb.scores;

        // DOM Elements
        this.gridElement = document.getElementById('memory-grid');
        this.flipsValElement = document.getElementById('memory-flips-val');
        this.matchesValElement = document.getElementById('memory-matches-val');
        this.statusMessage = document.getElementById('memory-status-message');
        this.indicator = document.querySelector('.memory-status-light');
        
        this.resetBtn = document.getElementById('btn-memory-reset');
        this.playAgainBtn = document.getElementById('btn-play-again');
        this.modal = document.getElementById('overlay-screen');
        this.modalTitle = document.getElementById('modal-title');
        this.modalMessage = document.getElementById('modal-message');

        // Setup Event Listeners and Initialize Card Matrix
        this.setupEventListeners();
        this.initMemoryPairs();
    }

    setupEventListeners() {
        // Toolbar Reset button
        if (this.resetBtn) {
            this.resetBtn.addEventListener('click', () => {
                this.initMemoryPairs();
                if (soundSynth) soundSynth.playReset();
            });
        }

        // Play again modal button
        if (this.playAgainBtn) {
            this.playAgainBtn.addEventListener('click', () => {
                this.modal.classList.remove('active');
                this.initMemoryPairs();
                if (soundSynth) soundSynth.playReset();
            });
        }
    }

    initMemoryPairs() {
        this.memoryActive = true;
        this.memoryMovesCount = 0;
        this.memoryMatchesCount = 0;
        this.memoryFlippedCards = [];

        if (this.flipsValElement) this.flipsValElement.textContent = '0';
        if (this.matchesValElement) this.matchesValElement.textContent = '0/8';
        if (this.statusMessage) {
            this.statusMessage.textContent = 'Tap blank quantum cards to match celestial icons. Flip minimal moves!';
        }

        if (this.indicator) {
            this.indicator.className = 'memory-status-light status-light-indicator';
        }

        if (this.gridElement) this.gridElement.innerHTML = '';

        const celestialIcons = ['🪐', '🛸', '🚀', '🛰️', '☄️', '👾', '⭐', '🌙'];
        const cardDeck = [...celestialIcons, ...celestialIcons];

        // Fisher-Yates card shuffle
        for (let i = cardDeck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [cardDeck[i], cardDeck[j]] = [cardDeck[j], cardDeck[i]];
        }

        // Generate dynamic cel-shaded cards
        cardDeck.forEach((sym, idx) => {
            const card = document.createElement('div');
            card.className = 'memory-card';
            card.dataset.index = idx;
            card.dataset.symbol = sym;
            card.setAttribute('tabindex', '0');
            card.setAttribute('role', 'button');
            card.setAttribute('aria-label', `Card ${idx + 1}: hidden`);

            const inner = document.createElement('div');
            inner.className = 'memory-card-inner';

            const front = document.createElement('div');
            front.className = 'memory-card-face memory-card-front';

            const back = document.createElement('div');
            back.className = 'memory-card-face memory-card-back';
            back.textContent = sym;

            inner.appendChild(front);
            inner.appendChild(back);
            card.appendChild(inner);

            // Click interaction
            card.addEventListener('click', () => this.handleMemoryCardFlip(card));

            // Keyboard interaction
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.handleMemoryCardFlip(card);
                }
            });

            if (this.gridElement) this.gridElement.appendChild(card);
        });
    }

    handleMemoryCardFlip(card) {
        if (!this.memoryActive) return;
        if (card.classList.contains('flipped') || card.classList.contains('matched') || this.memoryFlippedCards.includes(card)) return;
        if (this.memoryFlippedCards.length >= 2) return;

        if (soundSynth) soundSynth.playMemoryTick();

        // Flip animation trigger
        card.classList.add('flipped');
        card.setAttribute('aria-label', `Card ${parseInt(card.dataset.index) + 1}: ${card.dataset.symbol} (flipped)`);
        this.memoryFlippedCards.push(card);

        if (this.memoryFlippedCards.length === 2) {
            this.memoryMovesCount++;
            if (this.flipsValElement) {
                this.flipsValElement.textContent = this.memoryMovesCount;
            }

            const card1 = this.memoryFlippedCards[0];
            const card2 = this.memoryFlippedCards[1];

            if (card1.dataset.symbol === card2.dataset.symbol) {
                // Match secured!
                card1.classList.add('matched');
                card2.classList.add('matched');
                card1.setAttribute('aria-label', `Card ${parseInt(card1.dataset.index) + 1}: ${card1.dataset.symbol} (matched)`);
                card2.setAttribute('aria-label', `Card ${parseInt(card2.dataset.index) + 1}: ${card2.dataset.symbol} (matched)`);
                this.memoryMatchesCount++;

                if (this.matchesValElement) {
                    this.matchesValElement.textContent = `${this.memoryMatchesCount}/8`;
                }

                if (soundSynth) soundSynth.playMemoryMatch();

                if (spaceParticles) {
                    const r1 = card1.getBoundingClientRect();
                    const r2 = card2.getBoundingClientRect();
                    spaceParticles.spawnStarburst(r1.left + r1.width / 2, r1.top + r1.height / 2, 'win');
                    spaceParticles.spawnStarburst(r2.left + r2.width / 2, r2.top + r2.height / 2, 'win');
                }

                this.memoryFlippedCards = [];

                if (this.memoryMatchesCount === 8) {
                    this.triggerMemoryPairsWin();
                }
            } else {
                // Misalign! Flip back
                setTimeout(() => {
                    card1.classList.remove('flipped');
                    card2.classList.remove('flipped');
                    card1.setAttribute('aria-label', `Card ${parseInt(card1.dataset.index) + 1}: hidden`);
                    card2.setAttribute('aria-label', `Card ${parseInt(card2.dataset.index) + 1}: hidden`);
                    this.memoryFlippedCards = [];
                }, 900);
            }
        }
    }

    triggerMemoryPairsWin() {
        this.memoryActive = false;

        if (this.indicator) {
            this.indicator.classList.add('game-over');
        }

        if (this.statusMessage) {
            this.statusMessage.textContent = `CEL-SHADING COMPLETE! Cleared in ${this.memoryMovesCount} flips.`;
        }

        // Save best flips counts
        const best = this.scores.memory.bestFlips;
        if (best === null || this.memoryMovesCount < best) {
            this.scores.memory.bestFlips = this.memoryMovesCount;
            cosmicDb.saveDatabase();
        }

        // Check perfect flips achievement badge (12 moves or fewer)
        if (this.memoryMovesCount <= 12) {
            cosmicDb.unlockBadge('perfect-brain');
        }

        if (soundSynth) soundSynth.playVictory();

        if (spaceParticles) {
            spaceParticles.triggerVictoryFireworks();
        }

        setTimeout(() => {
            if (this.modalTitle) {
                this.modalTitle.textContent = 'MATCHER RESOLVED';
                this.modalTitle.className = 'glow-p1-text';
            }
            if (this.modalMessage) {
                this.modalMessage.textContent = `Double stars aligned! You completed the card grid in ${this.memoryMovesCount} total card flips.`;
            }
            if (this.modal) this.modal.classList.add('active');
        }, 1200);
    }
}
