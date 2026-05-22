/**
 * ==========================================================================
 * COSMIC ARCADE HANGAR - Hangar Lobby Controller
 * ==========================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
    // Wait for shared database to initialize
    if (!cosmicDb) {
        console.warn("Cosmic Database not yet initialized. Retrying in 50ms...");
        setTimeout(initHangar, 50);
    } else {
        initHangar();
    }
});

function initHangar() {
    // 1. Audit achievements UI badges
    auditAchievementsUI();

    // 2. Render mission history flight logs
    renderHistoryLedger();

    // 3. Refresh bento card stats counters
    refreshHangarCardStats();

    // 4. Bind database purging button
    const clearBtn = document.getElementById('btn-clear-history');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            if (confirm('Acknowledge purging all mission flight records and database stats?')) {
                // Clear scores
                cosmicDb.clearAllScores();
                // Clear history
                cosmicDb.missionHistory = [];
                cosmicDb.saveHistory();
                
                // Refresh UI components
                renderHistoryLedger();
                refreshHangarCardStats();
                auditAchievementsUI();
                
                if (soundSynth) soundSynth.playReset();
            }
        });
    }

    // 5. Bind Export Profile backup feature
    const exportBtn = document.getElementById('btn-export-profile');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            const profileData = {
                scores: cosmicDb.scores,
                achievements: cosmicDb.achievements,
                missionHistory: cosmicDb.missionHistory,
                activeTheme: cosmicDb.activeTheme
            };
            const blob = new Blob([JSON.stringify(profileData, null, 4)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'pilot_profile.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            if (soundSynth) soundSynth.playChime(600, 0.1, 'triangle');
        });
    }

    // 6. Bind Import Profile backup restore feature
    const importBtn = document.getElementById('btn-import-profile');
    const fileInput = document.getElementById('file-import-profile');
    if (importBtn && fileInput) {
        importBtn.addEventListener('click', () => {
            fileInput.click();
        });
        
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    const success = cosmicDb.importProfile(data);
                    if (success) {
                        // Refresh UI components
                        auditAchievementsUI();
                        renderHistoryLedger();
                        refreshHangarCardStats();
                        
                        // Sync Theme UI settings
                        const activeTheme = cosmicDb.getTheme();
                        document.body.className = `theme-${activeTheme}`;
                        
                        // Sync Active Bubble Theme buttons state
                        document.querySelectorAll('.theme-bubble-btn').forEach(btn => btn.classList.remove('active'));
                        const activeThemeBtn = document.getElementById(`theme-${activeTheme}-btn`);
                        if (activeThemeBtn) activeThemeBtn.classList.add('active');
                        
                        // Sync Starfield animation active colors
                        if (spaceParticles) {
                            spaceParticles.setTheme(activeTheme);
                        }
                        
                        alert("Pilot Profile successfully restored! Database systems calibrated.");
                        if (soundSynth) {
                            soundSynth.playUnlock();
                        }
                    }
                } catch (err) {
                    alert("Failed to import profile: " + err.message);
                } finally {
                    fileInput.value = '';
                }
            };
            reader.readAsText(file);
        });
    }
}

function auditAchievementsUI() {
    if (!cosmicDb) return;
    const unlocked = cosmicDb.achievements.unlockedBadges;
    const badges = [
        'singularity-survivor',
        'hyperspace-navigator',
        'system-overload',
        'galaxy-explorer',
        'asteroid-defuser',
        'speed-demon',
        'perfect-brain'
    ];

    badges.forEach(badgeId => {
        const el = document.getElementById(`badge-${badgeId}`);
        if (el) {
            if (unlocked.includes(badgeId)) {
                el.className = 'badge-item unlocked';
                const statusEl = el.querySelector('.badge-status');
                if (statusEl) statusEl.textContent = 'UNLOCKED';
            } else {
                el.className = 'badge-item locked';
                const statusEl = el.querySelector('.badge-status');
                if (statusEl) statusEl.textContent = 'LOCKED';
            }
        }
    });
}

function renderHistoryLedger() {
    const container = document.getElementById('ledger-list');
    if (!container) return;
    
    container.innerHTML = '';

    if (!cosmicDb || cosmicDb.missionHistory.length === 0) {
        container.innerHTML = '<div class="ledger-empty">No space mission logs recorded in database.</div>';
        return;
    }

    cosmicDb.missionHistory.forEach((mission, index) => {
        const row = document.createElement('div');
        row.className = 'ledger-row';

        const details = document.createElement('div');
        details.className = 'ledger-details';

        const modeLabel = document.createElement('span');
        modeLabel.className = 'ledger-mode';
        
        let gameTypeStr = mission.mode === 'pvp' ? 'Local' : (mission.mode === 'pve' ? 'Vs AI' : 'Simulation');
        let boardSizeStr = `${mission.size}x${mission.size}`;
        let diffStr = mission.mode === 'pve' ? ` (${getDifficultyString(mission.difficulty)})` : '';
        
        modeLabel.textContent = `🚀 Quantum TTT [${boardSizeStr}] ${gameTypeStr}${diffStr}`;

        const metaLabel = document.createElement('span');
        metaLabel.className = 'ledger-meta';
        metaLabel.textContent = `Logged: ${mission.time} | Steps: ${mission.moves.length}`;

        details.appendChild(modeLabel);
        details.appendChild(metaLabel);

        const resultLabel = document.createElement('span');
        
        if (mission.winner === 'draw') {
            resultLabel.className = 'ledger-result draw';
            resultLabel.textContent = 'STALEMATE';
        } else {
            resultLabel.className = `ledger-result ${mission.winner === 'X' ? 'win-p1' : 'win-p2'}`;
            let winnerName = 'P1';
            if (mission.winner === 'X') {
                winnerName = mission.mode === 'simulation' ? 'CYBER' : 'NOVA';
            } else {
                winnerName = mission.mode === 'pve' ? 'COSMIC AI' : 'VORTEX';
            }
            resultLabel.textContent = `${winnerName} WIN`;
        }

        const replayBtn = document.createElement('button');
        replayBtn.className = 'hud-btn replay-action-btn';
        replayBtn.textContent = '👁️ REPLAY';
        replayBtn.title = 'Replay coordinates telemetry';
        replayBtn.addEventListener('click', () => {
            // Redirect to tictactoe.html with replay index parameter
            window.location.href = `tictactoe.html?replay=${index}`;
        });

        row.appendChild(details);
        row.appendChild(resultLabel);
        row.appendChild(replayBtn);

        container.appendChild(row);
    });
}

function refreshHangarCardStats() {
    if (!cosmicDb) return;
    
    // TTT wins
    const tttWinsEl = document.getElementById('stat-ttt-wins');
    if (tttWinsEl) {
        tttWinsEl.textContent = (cosmicDb.scores.pvp.X || 0) + (cosmicDb.scores.pve.X || 0);
    }
    
    // Minesweeper best time
    const mineTimeEl = document.getElementById('stat-mine-time');
    if (mineTimeEl) {
        const bestMine = cosmicDb.scores.minesweeper.bestTime;
        mineTimeEl.textContent = bestMine !== null && bestMine !== undefined ? bestMine : '--';
    }

    // Speed clicker high score
    const clickerScoreEl = document.getElementById('stat-clicker-score');
    if (clickerScoreEl) {
        clickerScoreEl.textContent = cosmicDb.scores.clicker.highScore || 0;
    }

    // Memory best flips
    const memoryFlipsEl = document.getElementById('stat-memory-flips');
    if (memoryFlipsEl) {
        const bestMemory = cosmicDb.scores.memory.bestFlips;
        memoryFlipsEl.textContent = bestMemory !== null && bestMemory !== undefined ? bestMemory : '--';
    }
}

function getDifficultyString(diff) {
    if (diff === 'easy') return 'Nebula';
    if (diff === 'medium') return 'Supernova';
    return 'Singularity';
}
