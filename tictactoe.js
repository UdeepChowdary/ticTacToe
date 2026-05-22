/**
 * ==========================================================================
 * COSMIC ARCADE HANGAR - Quantum Tic-Tac-Toe Game Controller
 * ==========================================================================
 */

let tictactoeController = null;

document.addEventListener('DOMContentLoaded', () => {
    // Wait for shared database to initialize
    if (!cosmicDb) {
        console.warn("Cosmic Database not yet initialized. Retrying in 50ms...");
        setTimeout(initTicTacToe, 50);
    } else {
        initTicTacToe();
    }
});

function initTicTacToe() {
    tictactoeController = new TicTacToeController();
}

class TicTacToeController {
    constructor() {
        // Game parameters & state
        this.gameMode = 'pvp'; // pvp, pve, simulation
        this.difficulty = 'easy'; // easy, medium, hard
        this.simDelay = 800;
        this.gridSize = 3;
        
        this.board = Array(9).fill(null);
        this.currentPlayer = 'X';
        this.gameActive = true;
        this.activeWinner = null;
        this.statusState = 'ready';
        this.activeSimTimer = null;
        this.matchStartTime = null;
        
        this.isReplaying = false;
        this.replayTimer = null;
        this.replayMoves = [];
        this.replayIndex = 0;
        this.activeMovesRecorded = [];

        // DOM elements
        this.boardElement = document.getElementById('game-board');
        this.statusMessage = document.getElementById('status-message');
        this.indicator = document.querySelector('.status-light-indicator');
        
        this.scoreP1 = document.getElementById('score-p1');
        this.scoreP2 = document.getElementById('score-p2');
        this.scoreDraw = document.getElementById('score-draw');
        this.cardP1 = document.getElementById('hud-player-x');
        this.cardP2 = document.getElementById('hud-player-o');
        this.labelP1 = document.getElementById('p1-label');
        this.labelP2 = document.getElementById('p2-label');
        
        this.aiSettings = document.getElementById('ai-settings');
        this.simSettings = document.getElementById('sim-settings');
        this.replayBanner = document.getElementById('replay-banner');
        
        this.modal = document.getElementById('overlay-screen');
        this.modalTitle = document.getElementById('modal-title');
        this.modalMessage = document.getElementById('modal-message');
        this.modalStreak = document.getElementById('modal-streak-container');
        this.modalStreakText = document.getElementById('modal-streak-text');
        
        this.winningSvg = document.getElementById('winning-svg');
        this.winningLine = document.getElementById('winning-line');

        this.winCombos = this.generateWinningCombinations(3);
        this.cells = [];

        // Bind all event listeners & setup
        this.setupEventListeners();
        this.generateBoardUI();
        this.updateHUD();
        this.updateBoardPreviews();
        
        this.matchStartTime = Date.now();

        // 5. Parse holographic replay query parameters
        const urlParams = new URLSearchParams(window.location.search);
        const replayIdx = urlParams.get('replay');
        if (replayIdx !== null && replayIdx !== undefined) {
            setTimeout(() => {
                this.initiateHologramReplay(parseInt(replayIdx, 10));
            }, 600);
        } else {
            this.updateStatusMessage(`Sector ready. Flight Mode: ${this.getModeString()}. Player: ${this.getPlayerLabel('X')}`);
        }
    }

    setupEventListeners() {
        // Grid size switchers
        const size3btn = document.getElementById('size-3x3');
        const size4btn = document.getElementById('size-4x4');

        if (size3btn) {
            size3btn.addEventListener('click', () => {
                if (this.isReplaying || this.gridSize === 3) return;
                this.gridSize = 3;
                size3btn.classList.add('active');
                if (size4btn) size4btn.classList.remove('active');
                
                if (soundSynth) soundSynth.playChime(800, 0.1, 'square');
                this.winCombos = this.generateWinningCombinations(3);
                this.resetBoardState();
            });
        }

        if (size4btn) {
            size4btn.addEventListener('click', () => {
                if (this.isReplaying || this.gridSize === 4) return;
                this.gridSize = 4;
                size4btn.classList.add('active');
                if (size3btn) size3btn.classList.remove('active');
                
                if (soundSynth) soundSynth.playChime(1000, 0.1, 'square');
                this.winCombos = this.generateWinningCombinations(4);
                this.resetBoardState();
            });
        }

        // Mode switchers
        document.querySelectorAll('#tictactoe-view .hud-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                if (this.isReplaying) return;
                const mode = e.currentTarget.dataset.mode;
                this.setGameMode(mode);
                
                document.querySelectorAll('#tictactoe-view .hud-tab').forEach(btn => btn.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });

        // Difficulty selector buttons
        document.querySelectorAll('.diff-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (this.isReplaying) return;
                this.difficulty = e.currentTarget.dataset.diff;
                document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                
                if (soundSynth) soundSynth.playChime(650, 0.08, 'triangle');
                this.resetBoardState();
            });
        });

        // Simulation delay speed selector buttons
        document.querySelectorAll('.speed-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.simDelay = parseInt(e.currentTarget.dataset.delay, 10);
                document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                
                if (soundSynth) soundSynth.playChime(500, 0.08, 'triangle');
                
                if (this.gameMode === 'simulation' && this.gameActive && !this.isReplaying) {
                    this.clearSimTimer();
                    this.triggerSimulationTurn();
                }
            });
        });

        // Grid Reset Button
        const resetBtn = document.getElementById('btn-ttt-reset');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                if (this.isReplaying) return;
                this.resetBoardState();
                if (soundSynth) soundSynth.playReset();
            });
        }

        // Play Again Button (modal overlay popup)
        const playAgainBtn = document.getElementById('btn-play-again');
        if (playAgainBtn) {
            playAgainBtn.addEventListener('click', () => {
                this.modal.classList.remove('active');
                this.resetBoardState();
                if (soundSynth) soundSynth.playReset();
            });
        }

        // Stop Holographic Replay Playback
        const stopReplayBtn = document.getElementById('btn-stop-replay');
        if (stopReplayBtn) {
            stopReplayBtn.addEventListener('click', () => {
                this.terminateHologramReplay();
            });
        }
    }

    setGameMode(mode) {
        if (this.gameMode === mode) return;
        
        this.gameMode = mode;
        this.clearSimTimer();
        
        if (mode === 'pve') {
            this.aiSettings.classList.remove('hidden');
            this.simSettings.classList.add('hidden');
        } else if (mode === 'simulation') {
            this.aiSettings.classList.add('hidden');
            this.simSettings.classList.remove('hidden');
        } else {
            this.aiSettings.classList.add('hidden');
            this.simSettings.classList.add('hidden');
        }

        if (soundSynth) soundSynth.playChime(800, 0.1, 'triangle');
        this.resetBoardState();
    }

    generateWinningCombinations(size) {
        const combos = [];
        
        // Horizontal rows
        for (let r = 0; r < size; r++) {
            const row = [];
            for (let c = 0; c < size; c++) {
                row.push(r * size + c);
            }
            combos.push(row);
        }

        // Vertical columns
        for (let c = 0; c < size; c++) {
            const col = [];
            for (let r = 0; r < size; r++) {
                col.push(r * size + c);
            }
            combos.push(col);
        }

        // Diagonal left-to-right
        const diagLR = [];
        for (let i = 0; i < size; i++) {
            diagLR.push(i * size + i);
        }
        combos.push(diagLR);

        // Diagonal right-to-left
        const diagRL = [];
        for (let i = 0; i < size; i++) {
            diagRL.push(i * size + (size - 1 - i));
        }
        combos.push(diagRL);

        return combos;
    }

    generateBoardUI() {
        this.boardElement.innerHTML = '';
        
        if (this.gridSize === 4) {
            this.boardElement.className = 'cosmic-grid grid-4x4';
        } else {
            this.boardElement.className = 'cosmic-grid grid-3x3';
        }

        const count = this.gridSize * this.gridSize;
        const fragment = document.createDocumentFragment();

        for (let i = 0; i < count; i++) {
            const btn = document.createElement('button');
            btn.className = 'grid-cell';
            btn.dataset.index = i;
            btn.setAttribute('aria-label', `Cell ${i + 1}, Empty`);
            btn.addEventListener('click', (e) => this.handleCellClick(e));
            fragment.appendChild(btn);
        }

        this.boardElement.appendChild(fragment);
        this.cells = this.boardElement.querySelectorAll('.grid-cell');
    }

    resetBoardState() {
        this.clearSimTimer();
        this.generateBoardUI();
        
        this.board = Array(this.gridSize * this.gridSize).fill(null);
        this.currentPlayer = 'X';
        this.gameActive = true;
        this.activeWinner = null;
        this.statusState = 'playing';
        this.activeMovesRecorded = [];
        this.matchStartTime = Date.now();

        // Resets SVG lines
        this.winningLine.classList.remove('line-draw-active');
        this.winningLine.setAttribute('x1', '0');
        this.winningLine.setAttribute('y1', '0');
        this.winningLine.setAttribute('x2', '0');
        this.winningLine.setAttribute('y2', '0');

        if (this.indicator) {
            this.indicator.className = 'status-light-indicator';
        }

        this.updateHUD();
        this.updateBoardPreviews();
        
        if (this.isReplaying) {
            this.updateStatusMessage('🔴 HOLOGRAPHIC REPLAY: Loading quantum coordinates...');
        } else {
            this.updateStatusMessage(`Sector ready. Flight Mode: ${this.getModeString()}. Player: ${this.getPlayerLabel('X')}`);
            
            if (this.gameMode === 'simulation') {
                this.triggerSimulationTurn();
            }
        }
    }

    handleCellClick(e) {
        if (this.isReplaying) return;
        
        const index = parseInt(e.currentTarget.dataset.index, 10);
        
        if (this.board[index] !== null || !this.gameActive) return;
        if (this.gameMode === 'pve' && this.currentPlayer === 'O') return;
        if (this.gameMode === 'simulation') return;

        this.makeMove(index);
    }

    makeMove(index) {
        if (this.board[index] !== null || !this.gameActive) return;

        const player = this.currentPlayer;
        this.board[index] = player;
        this.activeMovesRecorded.push(index);
        
        // UI cell mark rendering
        const cell = this.cells[index];
        cell.disabled = true;
        cell.setAttribute('aria-label', `Cell ${index + 1}: occupied by ${player}`);
        
        const mark = document.createElement('span');
        mark.className = `cell-mark ${player === 'X' ? 'x-mark' : 'o-mark'}`;
        mark.textContent = player === 'X' ? '✕' : '◯';
        cell.appendChild(mark);
        
        // Spawns chiptune clicks & neobrutalist dynamic smoke puffs
        if (spaceParticles) {
            const rect = cell.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            spaceParticles.spawnStarburst(centerX, centerY, player);
        }

        if (soundSynth) soundSynth.playMove(player);

        // Win validations
        const winningCombo = this.checkWin(this.board, player);
        if (winningCombo) {
            this.handleGameWin(player, winningCombo);
            return;
        }

        // Stalemate draw validations
        if (this.checkDraw(this.board)) {
            this.handleGameDraw();
            return;
        }

        // Swapping active pilot
        this.currentPlayer = player === 'X' ? 'O' : 'X';
        this.updateHUD();
        this.updateBoardPreviews();
        
        const currentLabel = this.getPlayerLabel(this.currentPlayer);
        
        if (this.isReplaying) {
            this.updateStatusMessage(`🔴 HOLOGRAPHIC REPLAY: Injected ${player} node at grid index ${index}.`);
        } else {
            this.updateStatusMessage(`Vector coordinates logged. Next turn: ${currentLabel}.`);
            
            if (this.gameMode === 'pve' && this.currentPlayer === 'O') {
                this.triggerAITurn();
            } else if (this.gameMode === 'simulation') {
                this.triggerSimulationTurn();
            }
        }
    }

    triggerAITurn() {
        if (this.indicator) this.indicator.classList.add('thinking');
        this.updateStatusMessage('Cosmic AI is calculating grid trajectory sweeps...');

        setTimeout(() => {
            if (!this.gameActive || this.currentPlayer !== 'O' || this.isReplaying) return;
            
            const bestMove = this.getAIDecision(this.board, 'O', this.difficulty);
            if (this.indicator) this.indicator.classList.remove('thinking');
            this.makeMove(bestMove);
        }, 700);
    }

    triggerSimulationTurn() {
        if (!this.gameActive || this.isReplaying) return;
        
        if (this.indicator) this.indicator.classList.add('thinking');
        const activeAI = this.currentPlayer;
        
        this.updateStatusMessage(`Sim Duel: Cyber ${activeAI} scanning grid nodes...`);

        this.clearSimTimer();
        this.activeSimTimer = setTimeout(() => {
            if (!this.gameActive || this.isReplaying) return;
            
            const bestMove = this.getAIDecision(this.board, activeAI, 'hard');
            if (this.indicator) this.indicator.classList.remove('thinking');
            this.makeMove(bestMove);
        }, this.simDelay);
    }

    clearSimTimer() {
        if (this.activeSimTimer) {
            clearTimeout(this.activeSimTimer);
            this.activeSimTimer = null;
        }
    }

    getAIDecision(board, aiSymbol, difficulty) {
        const opponentSymbol = aiSymbol === 'X' ? 'O' : 'X';
        
        if (difficulty === 'easy') {
            return this.getRandomMove(board);
        }
        
        if (difficulty === 'medium') {
            if (Math.random() > 0.6) {
                return this.getRandomMove(board);
            }
        }

        // Check if there is an immediate winning node for AI
        for (let i = 0; i < board.length; i++) {
            if (board[i] === null) {
                board[i] = aiSymbol;
                const isWin = this.checkWin(board, aiSymbol);
                board[i] = null;
                if (isWin) return i;
            }
        }

        // Check if there is an immediate blocking node for AI
        for (let i = 0; i < board.length; i++) {
            if (board[i] === null) {
                board[i] = opponentSymbol;
                const isBlock = this.checkWin(board, opponentSymbol);
                board[i] = null;
                if (isBlock) return i;
            }
        }

        if (this.gridSize === 4) {
            return this.getAlphaBetaMove(board, aiSymbol, 4);
        } else {
            return this.getMinimaxMove(board, aiSymbol);
        }
    }

    getRandomMove(board) {
        const empties = [];
        for (let i = 0; i < board.length; i++) {
            if (board[i] === null) empties.push(i);
        }
        return empties[Math.floor(Math.random() * empties.length)];
    }

    getMinimaxMove(board, aiSymbol) {
        let bestScore = -Infinity;
        let move = -1;

        for (let i = 0; i < 9; i++) {
            if (board[i] === null) {
                board[i] = aiSymbol;
                const score = this.minimax(board, 0, false, aiSymbol);
                board[i] = null;
                
                if (score > bestScore) {
                    bestScore = score;
                    move = i;
                }
            }
        }
        return move !== -1 ? move : this.getRandomMove(board);
    }

    minimax(board, depth, isMaximizing, aiSymbol) {
        const opponent = aiSymbol === 'X' ? 'O' : 'X';
        
        if (this.checkWin(board, aiSymbol)) return 10 - depth;
        if (this.checkWin(board, opponent)) return depth - 10;
        if (this.checkDraw(board)) return 0;

        if (isMaximizing) {
            let bestScore = -Infinity;
            for (let i = 0; i < 9; i++) {
                if (board[i] === null) {
                    board[i] = aiSymbol;
                    const score = this.minimax(board, depth + 1, false, aiSymbol);
                    board[i] = null;
                    bestScore = Math.max(score, bestScore);
                }
            }
            return bestScore;
        } else {
            let bestScore = Infinity;
            for (let i = 0; i < 9; i++) {
                if (board[i] === null) {
                    board[i] = opponent;
                    const score = this.minimax(board, depth + 1, true, aiSymbol);
                    board[i] = null;
                    bestScore = Math.min(score, bestScore);
                }
            }
            return bestScore;
        }
    }

    getAlphaBetaMove(board, aiSymbol, maxDepth) {
        let bestScore = -Infinity;
        let move = -1;
        
        for (let i = 0; i < 16; i++) {
            if (board[i] === null) {
                board[i] = aiSymbol;
                const score = this.alphaBeta(board, 0, -Infinity, Infinity, false, aiSymbol, maxDepth);
                board[i] = null;
                
                if (score > bestScore) {
                    bestScore = score;
                    move = i;
                }
            }
        }
        
        return move !== -1 ? move : this.getRandomMove(board);
    }

    alphaBeta(board, depth, alpha, beta, isMaximizing, aiSymbol, maxDepth) {
        const opponent = aiSymbol === 'X' ? 'O' : 'X';
        
        if (this.checkWin(board, aiSymbol)) return 1000 - depth;
        if (this.checkWin(board, opponent)) return depth - 1000;
        if (this.checkDraw(board)) return 0;
        
        if (depth >= maxDepth) {
            return this.evaluate4x4Board(board, aiSymbol);
        }

        if (isMaximizing) {
            let bestScore = -Infinity;
            for (let i = 0; i < 16; i++) {
                if (board[i] === null) {
                    board[i] = aiSymbol;
                    const score = this.alphaBeta(board, depth + 1, alpha, beta, false, aiSymbol, maxDepth);
                    board[i] = null;
                    bestScore = Math.max(score, bestScore);
                    alpha = Math.max(alpha, bestScore);
                    if (beta <= alpha) break; 
                }
            }
            return bestScore;
        } else {
            let bestScore = Infinity;
            for (let i = 0; i < 16; i++) {
                if (board[i] === null) {
                    board[i] = opponent;
                    const score = this.alphaBeta(board, depth + 1, alpha, beta, true, aiSymbol, maxDepth);
                    board[i] = null;
                    bestScore = Math.min(score, bestScore);
                    beta = Math.min(beta, bestScore);
                    if (beta <= alpha) break; 
                }
            }
            return bestScore;
        }
    }

    evaluate4x4Board(board, aiSymbol) {
        const opponent = aiSymbol === 'X' ? 'O' : 'X';
        let score = 0;

        const cellWeights = [
            2, 1, 1, 2,
            1, 3, 3, 1,
            1, 3, 3, 1,
            2, 1, 1, 2
        ];

        this.winCombos.forEach(combo => {
            let aiCount = 0;
            let oppCount = 0;
            
            combo.forEach(idx => {
                if (board[idx] === aiSymbol) aiCount++;
                else if (board[idx] === opponent) oppCount++;
            });

            if (aiCount > 0 && oppCount === 0) {
                if (aiCount === 3) score += 150;
                else if (aiCount === 2) score += 15;
                else score += 1;
            } else if (oppCount > 0 && aiCount === 0) {
                if (oppCount === 3) score -= 300; 
                else if (oppCount === 2) score -= 25;
                else score -= 2;
            }
        });

        for (let i = 0; i < 16; i++) {
            if (board[i] === aiSymbol) score += cellWeights[i];
            else if (board[i] === opponent) score -= cellWeights[i];
        }

        return score;
    }

    checkWin(board, player) {
        const combos = this.winCombos;
        for (let i = 0; i < combos.length; i++) {
            const combo = combos[i];
            const isMatch = combo.every(idx => board[idx] === player);
            if (isMatch) return combo;
        }
        return null;
    }

    checkDraw(board) {
        return board.every(cell => cell !== null);
    }

    handleGameWin(winner, combo) {
        this.gameActive = false;
        this.activeWinner = winner;
        this.statusState = 'ended';
        if (this.indicator) {
            this.indicator.className = 'status-light-indicator game-over';
        }

        combo.forEach(idx => {
            this.cells[idx].classList.add('winner-cell');
        });

        this.drawWinningLine(combo);

        // Update database scores
        if (cosmicDb) {
            const activeScores = cosmicDb.scores[this.gameMode];
            if (winner === 'X') {
                activeScores.X += 1;
                activeScores.streakX += 1;
                activeScores.streakO = 0;
                
                if (this.gameMode === 'pve') {
                    cosmicDb.achievements.consecutiveWins += 1;
                }
            } else {
                activeScores.O += 1;
                activeScores.streakO += 1;
                activeScores.streakX = 0;
                
                if (this.gameMode === 'pve') {
                    cosmicDb.achievements.consecutiveWins = 0;
                }
            }

            if (this.gameMode === 'pve' && this.difficulty === 'hard') {
                cosmicDb.achievements.streakAgainstHardAI = 0; 
            }
            
            cosmicDb.recordMissionLedger(winner, this.gameMode, this.difficulty, this.gridSize, this.activeMovesRecorded);
            cosmicDb.saveDatabase();
        }

        this.updateHUD();

        if (soundSynth) soundSynth.playVictory();

        if (spaceParticles) {
            combo.forEach(idx => {
                const rect = this.cells[idx].getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                spaceParticles.spawnStarburst(centerX, centerY, 'win');
            });
            spaceParticles.triggerVictoryFireworks();
        }

        const matchDuration = Date.now() - this.matchStartTime;
        this.auditLockerAchievements(winner, matchDuration);

        if (this.isReplaying) {
            this.updateStatusMessage(`🔴 REPLAY PLAYBACK: Match Win secured by ${this.getPlayerLabel(winner)}.`);
            setTimeout(() => {
                this.terminateHologramReplay();
            }, 3000);
        } else {
            setTimeout(() => {
                const label = this.getPlayerLabel(winner);
                this.modalTitle.textContent = 'SECTOR CONQUERED';
                this.modalTitle.className = winner === 'X' ? 'glow-p1-text' : 'glow-p2-text';
                this.modalMessage.textContent = `${label} successfully secured all spatial coordinates!`;
                
                if (cosmicDb) {
                    const activeScores = cosmicDb.scores[this.gameMode];
                    const activeStreak = winner === 'X' ? activeScores.streakX : activeScores.streakO;
                    if (activeStreak >= 2) {
                        this.modalStreakText.textContent = `Active Streak: ${activeStreak} Sectors Defended`;
                        this.modalStreak.classList.remove('hidden');
                    } else {
                        this.modalStreak.classList.add('hidden');
                    }
                }

                this.modal.classList.add('active');
                this.updateStatusMessage(`Match Over: ${label} Secured Sector Victory.`);
            }, 1200);
        }
    }

    handleGameDraw() {
        this.gameActive = false;
        this.statusState = 'ended';
        if (this.indicator) {
            this.indicator.className = 'status-light-indicator game-over';
        }

        if (cosmicDb) {
            const activeScores = cosmicDb.scores[this.gameMode];
            activeScores.draws += 1;
            activeScores.streakX = 0;
            activeScores.streakO = 0;
            cosmicDb.achievements.consecutiveWins = 0;

            if (this.gameMode === 'pve' && this.difficulty === 'hard') {
                cosmicDb.achievements.streakAgainstHardAI += 1;
            } else {
                cosmicDb.achievements.streakAgainstHardAI = 0;
            }
            
            cosmicDb.recordMissionLedger('draw', this.gameMode, this.difficulty, this.gridSize, this.activeMovesRecorded);
            cosmicDb.saveDatabase();
        }

        this.updateHUD();

        if (soundSynth) soundSynth.playDraw();

        if (spaceParticles) {
            const boardRect = this.boardElement.getBoundingClientRect();
            const boardX = boardRect.left + boardRect.width / 2;
            const boardY = boardRect.top + boardRect.height / 2;
            spaceParticles.spawnStarburst(boardX, boardY, 'win');
        }

        this.auditLockerAchievements('draw');

        if (this.isReplaying) {
            this.updateStatusMessage('🔴 REPLAY PLAYBACK: Match ended in Stalemate.');
            setTimeout(() => {
                this.terminateHologramReplay();
            }, 3000);
        } else {
            setTimeout(() => {
                this.modalTitle.textContent = 'SECTOR STALEMATE';
                this.modalTitle.className = 'glow-p1-text';
                this.modalMessage.textContent = 'Perfect cosmic balance. Space coordinates returned a perfect stalemate.';
                this.modalStreak.classList.add('hidden');
                this.modal.classList.add('active');
                
                this.updateStatusMessage('Match Over: Perfect stalemated coordinates.');
            }, 1200);
        }
    }

    drawWinningLine(combo) {
        if (!this.winningLine) return;
        
        const cellA = combo[0];
        const cellC = combo[combo.length - 1];
        const size = this.gridSize;

        const spacing = 300 / size;
        const halfSpacing = spacing / 2;

        const mapX = (idx) => (idx % size) * spacing + halfSpacing;
        const mapY = (idx) => Math.floor(idx / size) * spacing + halfSpacing;

        const x1 = mapX(cellA);
        const y1 = mapY(cellA);
        const x2 = mapX(cellC);
        const y2 = mapY(cellC);

        this.winningLine.setAttribute('x1', x1.toString());
        this.winningLine.setAttribute('y1', y1.toString());
        this.winningLine.setAttribute('x2', x2.toString());
        this.winningLine.setAttribute('y2', y2.toString());
        
        this.winningLine.getBoundingClientRect();
        this.winningLine.classList.add('line-draw-active');
    }

    initiateHologramReplay(historyIndex) {
        if (!cosmicDb || historyIndex < 0 || historyIndex >= cosmicDb.missionHistory.length) return;
        const mission = cosmicDb.missionHistory[historyIndex];
        if (!mission || mission.moves.length === 0) return;

        this.isReplaying = true;
        this.clearSimTimer();
        this.modal.classList.remove('active');
        
        this.gridSize = mission.size;
        this.winCombos = this.generateWinningCombinations(mission.size);
        
        const s3btn = document.getElementById('size-3x3');
        const s4btn = document.getElementById('size-4x4');
        if (mission.size === 4) {
            if (s4btn) s4btn.classList.add('active');
            if (s3btn) s3btn.classList.remove('active');
        } else {
            if (s3btn) s3btn.classList.add('active');
            if (s4btn) s4btn.classList.remove('active');
        }

        this.resetBoardState();
        if (this.replayBanner) this.replayBanner.classList.remove('hidden');

        this.replayMoves = [...mission.moves];
        this.replayIndex = 0;

        this.triggerReplayStep();
    }

    triggerReplayStep() {
        if (!this.isReplaying) return;

        if (this.replayIndex >= this.replayMoves.length) {
            this.updateStatusMessage('🔴 REPLAY PLAYBACK COMPLETE: Coordinates stabilized.');
            setTimeout(() => {
                this.terminateHologramReplay();
            }, 2500);
            return;
        }

        const moveCell = this.replayMoves[this.replayIndex];
        
        this.replayTimer = setTimeout(() => {
            if (!this.isReplaying) return;
            this.makeMove(moveCell);
            this.replayIndex++;
            this.triggerReplayStep();
        }, 900);
    }

    terminateHologramReplay() {
        if (!this.isReplaying) return;
        
        this.isReplaying = false;
        if (this.replayTimer) {
            clearTimeout(this.replayTimer);
            this.replayTimer = null;
        }

        if (this.replayBanner) this.replayBanner.classList.add('hidden');
        if (soundSynth) soundSynth.playReset();
        this.resetBoardState();
        this.updateStatusMessage('Holographic playback terminated.');
        
        // Remove query parameters from URL
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    updateHUD() {
        if (!cosmicDb) return;
        const activeScores = cosmicDb.scores[this.gameMode];
        
        if (this.scoreP1) this.scoreP1.textContent = activeScores.X;
        if (this.scoreP2) this.scoreP2.textContent = activeScores.O;
        if (this.scoreDraw) this.scoreDraw.textContent = activeScores.draws;

        if (this.gameMode === 'pve') {
            if (this.labelP1) this.labelP1.textContent = 'NOVA (P1)';
            if (this.labelP2) this.labelP2.textContent = `AI (${this.getDifficultyString()})`;
        } else if (this.gameMode === 'simulation') {
            if (this.labelP1) this.labelP1.textContent = 'CYBER (X)';
            if (this.labelP2) this.labelP2.textContent = 'VORTEX (O)';
        } else {
            if (this.labelP1) this.labelP1.textContent = 'NOVA (P1)';
            if (this.labelP2) this.labelP2.textContent = 'VORTEX (P2)';
        }

        if (this.gameActive) {
            if (this.currentPlayer === 'X') {
                if (this.cardP1) this.cardP1.classList.add('active');
                if (this.cardP2) this.cardP2.classList.remove('active');
            } else {
                if (this.cardP1) this.cardP1.classList.remove('active');
                if (this.cardP2) this.cardP2.classList.add('active');
            }
        } else {
            if (this.cardP1) this.cardP1.classList.remove('active');
            if (this.cardP2) this.cardP2.classList.remove('active');
        }
    }

    updateBoardPreviews() {
        if (!this.gameActive || this.isReplaying) {
            this.cells.forEach(cell => {
                cell.classList.remove('preview-x', 'preview-o');
            });
            return;
        }

        const activePlayer = this.currentPlayer;
        const isAISlot = this.gameMode === 'pve' && activePlayer === 'O';
        const isSim = this.gameMode === 'simulation';
        
        this.cells.forEach((cell, idx) => {
            cell.classList.remove('preview-x', 'preview-o');
            
            if (this.board[idx] === null && !isAISlot && !isSim) {
                if (activePlayer === 'X') {
                    cell.classList.add('preview-x');
                } else {
                    cell.classList.add('preview-o');
                }
            }
        });
    }

    auditLockerAchievements(winner, matchDuration) {
        if (!cosmicDb || this.isReplaying) return;

        // 1. Singularity Survivor: stalemate Hard AI 3 consecutive matches
        if (cosmicDb.achievements.streakAgainstHardAI >= 3) {
            if (cosmicDb.unlockBadge('singularity-survivor')) {
                this.updateStatusMessage(`🎖️ LOCKER SECURED: SINGULARITY SURVIVOR unlocked!`);
            }
        }

        // 2. Hyperspace Navigator: Win match under 5s
        if (winner !== null && winner !== 'draw' && matchDuration < 5000) {
            if (this.gameMode !== 'simulation') {
                if (cosmicDb.unlockBadge('hyperspace-navigator')) {
                    this.updateStatusMessage(`🎖️ LOCKER SECURED: HYPERSPACE NAVIGATOR unlocked!`);
                }
            }
        }

        // 3. System Overload: 5 consecutive PVE/PVP wins
        if (cosmicDb.achievements.consecutiveWins >= 5) {
            if (cosmicDb.unlockBadge('system-overload')) {
                this.updateStatusMessage(`🎖️ LOCKER SECURED: SYSTEM OVERLOAD unlocked!`);
            }
        }

        // 4. Galaxy Explorer: 3 active themes played
        if (cosmicDb.achievements.themesPlayed.length >= 3) {
            if (cosmicDb.unlockBadge('galaxy-explorer')) {
                this.updateStatusMessage(`🎖️ LOCKER SECURED: GALAXY EXPLORER unlocked!`);
            }
        }
    }

    getDifficultyString() {
        if (this.difficulty === 'easy') return 'Nebula';
        if (this.difficulty === 'medium') return 'Supernova';
        return 'Singularity';
    }

    getModeString() {
        if (this.gameMode === 'pvp') return 'Pass & Play';
        if (this.gameMode === 'pve') return 'Vs Cosmic AI';
        return 'Simulation Duel';
    }

    getPlayerLabel(symbol) {
        if (symbol === 'X') {
            return this.gameMode === 'simulation' ? 'CYBER' : 'NOVA';
        } else {
            return this.gameMode === 'pve' ? 'COSMIC AI' : 'VORTEX';
        }
    }

    updateStatusMessage(msg) {
        if (this.statusMessage) this.statusMessage.textContent = msg;
    }
}
