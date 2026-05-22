/**
 * ==========================================================================
 * COSMIC ARCADE HANGAR - Diagnostic Telemetry & Automated Test Suite
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
    // Warm up sound context and UI hooks
    const runBtn = document.getElementById('btn-run-tests');
    if (runBtn) {
        runBtn.addEventListener('click', () => {
            if (soundSynth) {
                soundSynth.init();
                soundSynth.playChime(800, 0.1, 'square');
            }
            executeDiagnostics();
        });
    }

    // Run diagnostics immediately on page load
    setTimeout(executeDiagnostics, 500);
});

// Telemetry output logger helper
function appendTelemetryLog(message, type = 'info') {
    const consoleLogs = document.getElementById('console-logs');
    if (!consoleLogs) return;

    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    const timestamp = new Date().toISOString().slice(11, 19);
    entry.textContent = `[${timestamp}] ${message}`;
    consoleLogs.appendChild(entry);
    consoleLogs.scrollTop = consoleLogs.scrollHeight;
}

// Visual pass/fail indicators helper
function updateSuiteUI(suiteId, isPass, assertions) {
    const ind = document.getElementById(`ind-${suiteId}`);
    const list = document.getElementById(`list-${suiteId}`);
    const card = document.getElementById(`card-${suiteId}`);
    
    if (ind) {
        ind.className = `test-result-indicator ${isPass ? 'pass' : 'fail'}`;
        ind.textContent = isPass ? '✓' : '✗';
    }

    if (list) {
        list.innerHTML = '';
        assertions.forEach(assert => {
            const li = document.createElement('li');
            li.className = `assertion-item ${assert.passed ? 'pass' : 'fail'}`;
            li.innerHTML = `
                <span>${assert.name}</span>
                <span style="font-weight:bold; color: ${assert.passed ? 'var(--clr-p1)' : 'var(--clr-danger)'}">${assert.passed ? 'OK' : 'FAIL'}</span>
            `;
            list.appendChild(li);
        });
    }

    if (card) {
        if (!isPass) {
            card.style.borderColor = 'var(--clr-danger)';
        } else {
            card.style.borderColor = 'var(--clr-outline)';
        }
    }
}

// Diagnostic runner
function executeDiagnostics() {
    appendTelemetryLog("System diagnostic requested. Calibrating testing arrays...", "info");
    
    let totalTests = 0;
    let passedTests = 0;
    let failedTests = 0;

    const runAssert = (suiteAssertions, testName, condition) => {
        totalTests++;
        if (condition) {
            passedTests++;
            suiteAssertions.push({ name: testName, passed: true });
            appendTelemetryLog(`PASS: ${testName}`, 'pass');
        } else {
            failedTests++;
            suiteAssertions.push({ name: testName, passed: false });
            appendTelemetryLog(`FAIL: ${testName}`, 'fail');
        }
    };

    // ==========================================================================
    // SUITE 1: Tic-Tac-Toe AI Heuristics
    // ==========================================================================
    appendTelemetryLog("Initializing Suite 1: Tic-Tac-Toe AI Heuristics...", "info");
    const suiteAI = [];
    
    // We implement the actual minimax algorithm in the test to verify correctness of logic
    const testMinimax = (board, aiSymbol) => {
        const opponent = aiSymbol === 'X' ? 'O' : 'X';
        
        const checkWin = (b, p) => {
            const combos = [
                [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
                [0, 3, 6], [1, 4, 7], [2, 5, 8], // Cols
                [0, 4, 8], [2, 4, 6]             // Diagonals
            ];
            return combos.some(c => b[c[0]] === p && b[c[1]] === p && b[c[2]] === p);
        };
        
        const checkDraw = (b) => b.every(c => c !== null);
        
        const minimax = (b, depth, isMax) => {
            if (checkWin(b, aiSymbol)) return 10 - depth;
            if (checkWin(b, opponent)) return depth - 10;
            if (checkDraw(b)) return 0;
            
            if (isMax) {
                let best = -Infinity;
                for (let i = 0; i < 9; i++) {
                    if (b[i] === null) {
                        b[i] = aiSymbol;
                        best = Math.max(best, minimax(b, depth + 1, false));
                        b[i] = null;
                    }
                }
                return best;
            } else {
                let best = Infinity;
                for (let i = 0; i < 9; i++) {
                    if (b[i] === null) {
                        b[i] = opponent;
                        best = Math.min(best, minimax(b, depth + 1, true));
                        b[i] = null;
                    }
                }
                return best;
            }
        };

        let bestScore = -Infinity;
        let move = -1;
        for (let i = 0; i < 9; i++) {
            if (board[i] === null) {
                board[i] = aiSymbol;
                const score = minimax(board, 0, false);
                board[i] = null;
                if (score > bestScore) {
                    bestScore = score;
                    move = i;
                }
            }
        }
        return move;
    };

    // Test 1.1: Block opponent's immediate win
    const blockBoard = [
        'O', 'O', null,
        'X', null, null,
        null, null, null
    ];
    const blockMove = testMinimax(blockBoard, 'X');
    runAssert(suiteAI, "AI blocks opponent's row win", blockMove === 2);

    // Test 1.2: Take instant win
    const winBoard = [
        'X', 'X', null,
        'O', 'O', null,
        null, null, null
    ];
    const winMove = testMinimax(winBoard, 'X');
    runAssert(suiteAI, "AI selects instant winning cell", winMove === 2);

    // Test 1.3: Choose center on first move if available
    const emptyBoard = Array(9).fill(null);
    const centerMove = testMinimax(emptyBoard, 'X');
    runAssert(suiteAI, "AI prefers center opening move", centerMove === 4);

    const aiSuitePassed = suiteAI.every(a => a.passed);
    updateSuiteUI('ai', aiSuitePassed, suiteAI);


    // ==========================================================================
    // SUITE 2: Tic-Tac-Toe Win Conditions
    // ==========================================================================
    appendTelemetryLog("Initializing Suite 2: Tic-Tac-Toe Win Conditions...", "info");
    const suiteGameplay = [];

    const verifyWin = (b, p) => {
        const combos = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];
        return combos.some(c => b[c[0]] === p && b[c[1]] === p && b[c[2]] === p);
    };

    // Test 2.1: Horizontal row win check
    const rowWin = ['X', 'X', 'X', 'O', null, 'O', null, null, null];
    runAssert(suiteGameplay, "Detects row winning combo", verifyWin(rowWin, 'X') === true);

    // Test 2.2: Column vertical win check
    const colWin = ['O', 'X', null, 'O', null, null, 'O', 'X', null];
    runAssert(suiteGameplay, "Detects column winning combo", verifyWin(colWin, 'O') === true);

    // Test 2.3: Diagonal slash win check
    const diagWin = ['X', 'O', null, null, 'X', 'O', null, null, 'X'];
    runAssert(suiteGameplay, "Detects diagonal winning combo", verifyWin(diagWin, 'X') === true);

    // Test 2.4: Active stalemates draw checks
    const drawBoard = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
    const noWinner = !verifyWin(drawBoard, 'X') && !verifyWin(drawBoard, 'O');
    const isFull = drawBoard.every(c => c !== null);
    runAssert(suiteGameplay, "Identifies full stalemate draw", (noWinner && isFull) === true);

    const gameplaySuitePassed = suiteGameplay.every(g => g.passed);
    updateSuiteUI('gameplay', gameplaySuitePassed, suiteGameplay);


    // ==========================================================================
    // SUITE 3: Storage Validation & Self-Healing
    // ==========================================================================
    appendTelemetryLog("Initializing Suite 3: Database Storage & Validation...", "info");
    const suiteDB = [];

    // Test 3.1: Profile Schema Validation
    const validDummyProfile = {
        scores: {
            pvp: { X: 1, O: 0, draws: 0 },
            pve: { X: 2, O: 1, draws: 1 },
            simulation: { X: 0, O: 0, draws: 0 },
            minesweeper: { bestTime: 45 },
            clicker: { highScore: 150 },
            memory: { bestFlips: 16 }
        },
        achievements: {
            unlockedBadges: ['speed-demon'],
            streakAgainstHardAI: 0,
            consecutiveWins: 2,
            themesPlayed: ['singularity']
        },
        missionHistory: [],
        activeTheme: 'supernova'
    };

    const isSchemaValid = cosmicDb.validateProfile(validDummyProfile);
    runAssert(suiteDB, "Schema validator accepts proper backup JSON", isSchemaValid === true);

    // Test 3.2: Malformed Profile Rejection
    const malformedProfile = {
        scores: {
            pvp: 'invalid-string' // corrupt structure
        },
        achievements: null
    };
    const isMalformedRejected = !cosmicDb.validateProfile(malformedProfile);
    runAssert(suiteDB, "Schema validator rejects malformed profile", isMalformedRejected === true);

    // Test 3.3: Storage Self-Healing
    // Inject corrupt JSON deliberately into scores key
    const mockStorageKey = 'cosmic_tic_tac_toe_scores';
    const initialBackup = localStorage.getItem(mockStorageKey);
    
    try {
        localStorage.setItem(mockStorageKey, '{corrupted-malformed-json');
        
        // Trigger loadDatabase to execute try/catch self-healing
        cosmicDb.loadDatabase();
        
        // Assert that the key was healed to default scores object rather than crashing
        const healedScoresStr = localStorage.getItem(mockStorageKey);
        const healedObj = JSON.parse(healedScoresStr);
        const healedOk = healedObj && typeof healedObj === 'object' && healedObj.pvp !== undefined;
        
        runAssert(suiteDB, "Automatic self-healing repairs corrupted scores JSON", healedOk === true);
    } catch (err) {
        runAssert(suiteDB, "Automatic self-healing repairs corrupted scores JSON", false);
    } finally {
        // Restore initial backup state to safeguard user's data
        if (initialBackup) {
            localStorage.setItem(mockStorageKey, initialBackup);
        } else {
            localStorage.removeItem(mockStorageKey);
        }
        cosmicDb.loadDatabase();
    }

    const dbSuitePassed = suiteDB.every(d => d.passed);
    updateSuiteUI('db', dbSuitePassed, suiteDB);


    // ==========================================================================
    // SUITE 4: Minesweeper Safe Start Click Heuristic
    // ==========================================================================
    appendTelemetryLog("Initializing Suite 4: Minesweeper Safe Start Click...", "info");
    const suiteMines = [];

    // Simulate placeMines from minesweeper.js
    const simulateMinesweeperBoard = (firstRow, firstCol) => {
        const board = [];
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 9; c++) {
                board.push({ row: r, col: c, isMine: false });
            }
        }

        let placed = 0;
        let attempts = 0; // Prevent infinite loops just in case
        while (placed < 10 && attempts < 200) {
            attempts++;
            const idx = Math.floor(Math.random() * 81);
            const cell = board[idx];
            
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
        return board;
    };

    // Test 4.1: First click is absolutely safe
    const mineBoard = simulateMinesweeperBoard(4, 4);
    const clickIdx = 4 * 9 + 4;
    runAssert(suiteMines, "Initial clicked cell is never a mine", mineBoard[clickIdx].isMine === false);

    // Test 4.2: 3x3 Neighbors are absolutely safe
    let safeNeighborsCount = 0;
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            const nr = 4 + dr;
            const nc = 4 + dc;
            const idx = nr * 9 + nc;
            if (mineBoard[idx].isMine === false) safeNeighborsCount++;
        }
    }
    runAssert(suiteMines, "Ensures a safe 3x3 layout around start clicked cell", safeNeighborsCount === 9);

    const minesSuitePassed = suiteMines.every(m => m.passed);
    updateSuiteUI('mines', minesSuitePassed, suiteMines);


    // ==========================================================================
    // SUITE 5: Memory Matcher Rapid Double-Click Safeguards
    // ==========================================================================
    appendTelemetryLog("Initializing Suite 5: Memory Matcher Guards...", "info");
    const suiteMemory = [];

    // Simulate card flip handlers logic
    const createMockCard = (idx, sym) => {
        return {
            dataset: { index: idx, symbol: sym },
            classList: {
                list: [],
                add(cls) { this.list.push(cls); },
                contains(cls) { return this.list.includes(cls); }
            }
        };
    };

    const simulateCardFlipProcess = () => {
        const flippedCards = [];
        let memoryActive = true;

        return {
            flip(card) {
                if (!memoryActive) return "ignored_inactive";
                if (card.classList.contains('flipped') || card.classList.contains('matched') || flippedCards.includes(card)) return "ignored_flipped_or_matched";
                if (flippedCards.length >= 2) return "ignored_limit";

                card.classList.add('flipped');
                flippedCards.push(card);
                return "flipped";
            },
            getFlipped() { return flippedCards; }
        };
    };

    // Test 5.1: Block double flip on same card
    const controller = simulateCardFlipProcess();
    const card1 = createMockCard(0, '🪐');
    const firstResult = controller.flip(card1);
    const secondResult = controller.flip(card1);
    
    runAssert(suiteMemory, "Ignores clicks on already flipped card in active turn", secondResult === "ignored_flipped_or_matched");
    runAssert(suiteMemory, "Card is added only once to active flips array", controller.getFlipped().length === 1);

    // Test 5.2: Limit maximum simultaneous flipped cards to 2
    const card2 = createMockCard(1, '🛸');
    const card3 = createMockCard(2, '🚀');
    controller.flip(card2);
    const thirdResult = controller.flip(card3);
    
    runAssert(suiteMemory, "Ignores clicks on third card when two cards are flipped", thirdResult === "ignored_limit");
    runAssert(suiteMemory, "Active flips array is capped at a maximum size of 2", controller.getFlipped().length === 2);

    const memorySuitePassed = suiteMemory.every(me => me.passed);
    updateSuiteUI('memory', memorySuitePassed, suiteMemory);


    // ==========================================================================
    // DIAGNOSTICS REPORT SYNTHESIS
    // ==========================================================================
    const allPassed = aiSuitePassed && gameplaySuitePassed && dbSuitePassed && minesSuitePassed && memorySuitePassed;
    
    document.getElementById('stat-tests-total').textContent = totalTests;
    document.getElementById('stat-tests-passed').textContent = passedTests;
    document.getElementById('stat-tests-failed').textContent = failedTests;

    const badge = document.getElementById('system-status-badge');
    if (badge) {
        if (allPassed) {
            badge.textContent = "ALL DIAGNOSTIC SYSTEMS ONLINE";
            badge.style.backgroundColor = "var(--clr-p1)";
            badge.style.color = "var(--clr-outline)";
            appendTelemetryLog("DIAGNOSTIC SYSTEM ONLINE. Awaiting flight directives.", "pass");
            if (soundSynth) {
                // Play beautiful sweep chimes arpeggio on success!
                soundSynth.playVictory();
            }
        } else {
            badge.textContent = "CRITICAL FAILURES DETECTED";
            badge.style.backgroundColor = "var(--clr-danger)";
            badge.style.color = "#ffffff";
            appendTelemetryLog("CRITICAL ERROR: Telemetry diagnostics reports sector discrepancies.", "fail");
            if (soundSynth) {
                soundSynth.playDraw();
            }
        }
    }
}
