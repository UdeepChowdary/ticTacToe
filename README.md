# 🌌 Cosmic Arcade Hangar — Multi-Page 2D Cartoon Neobrutalist Suite

Welcome to the **Cosmic Arcade Hangar** developer onboarding manual and architectural guide. This suite represents a decoupling of a monolithic browser arcade into a premium, responsive, zero-dependency, multi-page 2D cartoon neobrutalist gaming environment. 

This repository contains completely self-contained games sharing persistent global themes, volume controls, scoreboard metrics, achievement statuses, and flight log databases using client-side Web Audio synthesis, 2D Canvas parallax mechanics, and persistent `localStorage` database operations.

---

## 🚀 Architecture & Decoupled Page Flow

The project is structured entirely offline. It does not use Node.js, Webpack, Vite, React, Tailwind, or any external CDNs. All pages can be booted instantly by double-clicking them in any modern browser on any OS.

```mermaid
graph TD
    subgraph Core Assets
        shared_js[shared.js]
        styles_css[styles.css]
        canvas_bg[Parallax Starfield Canvas]
        cosmic_synth[Web Audio Synthesizer]
        cosmic_db[Cosmic Database localStorage]
    end

    subgraph Hub Portal
        index_html[index.html]
        hangar_js[hangar.js]
    end

    subgraph Standalone Games
        tictactoe[tictactoe.html / tictactoe.js]
        minesweeper[minesweeper.html / minesweeper.js]
        clicker[clicker.html / clicker.js]
        memory[memory.html / memory.js]
    end

    subgraph Quality Assurance
        tests[tests.html / tests.js]
    end

    index_html -->|Loads| shared_js
    index_html -->|Loads| hangar_js
    
    tictactoe -->|Loads| shared_js
    minesweeper -->|Loads| shared_js
    clicker -->|Loads| shared_js
    memory -->|Loads| shared_js
    tests -->|Loads| shared_js

    shared_js -->|Injects| canvas_bg
    shared_js -->|Initializes| cosmic_synth
    shared_js -->|Bootstraps| cosmic_db
```

### Core Architecture Components

1. **`shared.js` (The Global Heart)**:
   - **`SpaceBackground`**: Parallax 2D canvas stars, sparkles, craters, drift rings, click smoke puffs, and hyperdrive acceleration. Automatically resizing and throttled using `requestAnimationFrame` and browser visibility APIs.
   - **`CosmicSynth`**: Standalone chiptunes synthesizer powered exclusively by the Web Audio API (`AudioContext`). Spawns triangle, square, and sawtooth oscillators, envelope gain nodes, and lowpass filter sweeps for clicks, sweeps, combo shifts, game resets, achievements, victories, and losses.
   - **`CosmicDatabase`**: Client-side storage manager with robust parsing `try/catch` safeguards, profile schemas, self-healing fallbacks, achievements badges locker unlocks, and mission logging.

2. **`styles.css` (Neobrutalist Theme Matrix)**:
   - Sets the global styling variables, thick comic board outlines, flat hard drop-shadow offsets, bouncy click translations, and coordinates the three design matrices.

3. **`hangar.js` (Lobby Orchestration)**:
   - Queries the active `CosmicDatabase` to audit achievement locker locks, draws interactive list rows inside the flight log Mission Ledger, and repaints scoreboard metrics. Handles db wipes and profile export/import actions.

---

## 🎨 Cartoon Neobrutalist Design Tokens

All styles leverage heavy outlines (`#0c082b`) and hard flat shadows to achieve a bouncy, cartoon 2D comic effect.

### Theme Matrices

The design system maps three cohesive aesthetic HSL palettes:

| Design Token | `theme-singularity` (Cyber Pink) | `theme-supernova` (Solar Orange) | `theme-andromeda` (Slime Purple) |
| :--- | :--- | :--- | :--- |
| **`--bg-dark`** | `#190933` (Deep Violet) | `#2d0b0b` (Dark Wine) | `#051d24` (Deep Sea Charcoal) |
| **`--clr-p1`** (Primary) | `#00f2ff` (Cyber Cyan) | `#ffa200` (Solar Gold) | `#00ffaa` (Slime Teal) |
| **`--clr-p2`** (Secondary)| `#ff007f` (Hot Pink) | `#ff3c00` (Fire Red) | `#a74eff` (Cosmic Purple) |
| **`--ui-panel-bg`** | `#3c1e70` (Bright Violet) | `#702020` (Bright Wine) | `#14505c` (Bright Teal-Grey) |
| **`--clr-bubble`** | `#e2c4ff` (Orchid Purple) | `#ffebc4` (Warm Peach) | `#c4fff2` (Soft Mint) |

### Outlines & Flat Shadow Mechanics

```css
:root {
    --clr-outline: #0c082b;
    --border-thick: 4px solid var(--clr-outline);
    --border-thin: 2px solid var(--clr-outline);
    
    --shadow-flat: 6px 6px 0px var(--clr-outline);
    --shadow-flat-hover: 8px 8px 0px var(--clr-outline);
    --shadow-flat-active: 2px 2px 0px var(--clr-outline);
    --shadow-flat-card: 10px 10px 0px var(--clr-outline);
    
    --t-bounce: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
```

#### The Bouncy Bumping Effect
To make elements feel responsive and alive, interactive controls displace their shadows on hover and compress down into the board on active clicks:

```css
.hud-btn:hover {
    transform: translate(-2px, -2px);
    box-shadow: var(--shadow-flat-hover);
}
.hud-btn:active {
    transform: translate(4px, 4px);
    box-shadow: var(--shadow-flat-active);
}
```

---

## 🛠️ Onboarding Guide: Adding a New Game

Follow these exact steps to add a new game (e.g., **Cosmic Invaders**) to the arcade hangar:

### Step 1: Add a Grid Card to the Hangar (`index.html`)
Open `index.html`, locate the bento grid container, and append a beautiful card linking to your new page:
```html
<a href="invaders.html" class="bento-card bento-wide" title="Blast incoming cyber alien grids">
    <div class="card-glow-overlay"></div>
    <div class="card-header-row">
        <span class="card-category">ACTION GRID</span>
        <span class="card-status active">STABLE COUPLING</span>
    </div>
    <h2 class="card-title">👾 Cosmic Invaders</h2>
    <p class="card-desc">Navigate your ship through asteroid showers and defend the hanger against cyber invaders.</p>
    <div class="card-stat-footer">
        <span>BEST SCORE</span>
        <strong id="stat-invaders-score">0</strong>
    </div>
</a>
```

### Step 2: Initialize Stats in the Core Schema (`shared.js`)
Navigate to `shared.js`, and add your game score schema inside the `CosmicDatabase` constructor:
```javascript
this.scores = {
    // ...existing game scores
    invaders: { highScore: 0 }
};
```

### Step 3: Scaffold the New UI & Controller
Create `invaders.html` and `invaders.js`. Be sure to load `shared.js` and structure the navigation back to the lobby:
```html
<!-- invaders.html -->
<!DOCTYPE html>
<html lang="en">
<head>
    <link rel="stylesheet" href="styles.css">
</head>
<body class="theme-singularity">
    <canvas id="space-canvas"></canvas>
    
    <header class="game-hud-bar">
        <a href="index.html" class="hud-btn text-btn">◀ RETURN TO HANGAR</a>
        <!-- Game HUD stats -->
    </header>
    
    <script src="shared.js"></script>
    <script src="invaders.js"></script>
</body>
</html>
```

In `invaders.js`, save new scores or unlock badges by calling:
```javascript
// Saving invaders score
if (currentScore > cosmicDb.scores.invaders.highScore) {
    cosmicDb.scores.invaders.highScore = currentScore;
    cosmicDb.saveDatabase();
}

// Unlock an achievement badge
cosmicDb.unlockBadge('galaxy-explorer');
```

---

## 🛡️ Telemetry & System Diagnostics

For complete quality assurance, the project features a fully standalone **Diagnostic Telemetry Portal** (`tests.html`). 

### Running System Diagnostics
1. Double-click `tests.html` in your web browser.
2. Click **`⚡ Run Diagnostics`** to execute offline unit assertions for:
   - **Tic-Tac-Toe AI calculations**: Confirms minimax choice nodes block wins and capture wins.
   - **Win combination evaluations**: Tests row, column, diagonal win conditions, and draws.
   - **Storage JSON validation**: Tests backup profile schema validation and malformed imports rejections.
   - **Storage database self-healing**: Verifies that malformed string parses trigger clean default heals instead of crashing.
   - **Minesweeper safe-sectors first-click logic**: Asserts clicked cells and their 3x3 surrounding zones contain zero active anomalies.
   - **Memory Matcher click limits**: Verifies double-click prevention and caps simultaneous active flips at 2.

*All system diagnostics operate in under 10ms client-side, providing a green dashboard without external test library constraints.*

---

## 💾 Profile Backup, Restore & Self-Healing

The **Mission Ledger** header contains core backup facilities:
- **`💾 Export Profile`**: Constructs a localized data-URI JSON blob containing all active high scores, badges, theme details, and flight logs, saving it locally as `pilot_profile.json`.
- **`📂 Import Profile`**: Validates structural schema integrity, populates state layers, repaints game grids and navbar theme status, and triggers a chime sequence.
- **Resilient Self-Healing**: Storage parses are wrapped with `try/catch` traps. In the event of data corruption inside `localStorage` values, database managers automatically repair the corrupted segments back to clean defaults, logging warning entries to the console without interrupting user sessions.
