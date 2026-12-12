/**
 * Play My CV — 2048 Drop Interactive Game
 * Features:
 * - Smooth vertical falling animation along the selected lane
 * - Smooth merge pop/scale animation & chain-reaction cascades
 * - Desktop (keyboard + mouse) and Mobile (touch/tap + on-screen buttons)
 * - Automotive gear combo telemetry & CV milestone unlocks
 */
(function () {
  const ROWS = 6;
  const COLS = 5;
  const SPAWN_VALUES = [2, 4, 8, 16, 32];
  const MILESTONES = [500, 1000, 1500, 2000, 3000];

  // Board state: grid[row][col] = null | { id, value }
  let grid = [];
  let nextTileId = 1;
  let activeCol = 2;
  let currentVal = 2;
  let nextVal = 4;
  let score = 0;
  let bestScore = parseInt(localStorage.getItem('yusif_cv_drop_best') || '0', 10);
  let isAnimating = false;
  let isGameOver = false;
  let previewAllUnlocked = false;

  // DOM References
  const launcherEl = document.getElementById('drop-launcher');
  const launcherLanes = document.querySelectorAll('.launcher-lane');
  const previewTileEl = document.getElementById('preview-tile');
  const nextTileChipEl = document.getElementById('next-tile-chip');
  const boardShellEl = document.getElementById('board-shell');
  const gridCells = document.querySelectorAll('.grid-cell');
  const tileLayerEl = document.getElementById('tile-layer');
  const scoreEl = document.getElementById('hud-score');
  const bestEl = document.getElementById('hud-best');
  const gearEl = document.getElementById('hud-gear');
  const gameOverOverlay = document.getElementById('game-over-overlay');
  const finalScoreText = document.getElementById('final-score-text');

  if (!boardShellEl || !tileLayerEl) return;

  function randomSpawnValue() {
    const weights = [0.42, 0.28, 0.16, 0.09, 0.05];
    const r = Math.random();
    let acc = 0;
    for (let i = 0; i < SPAWN_VALUES.length; i++) {
      acc += weights[i];
      if (r <= acc) return SPAWN_VALUES[i];
    }
    return 2;
  }

  function tileClassForValue(val) {
    if (val <= 2048) return `tile-val-${val}`;
    return 'tile-val-high';
  }

  function cellTransform(row, col) {
    // Each cell is 20% wide and 16.6667% tall inside tileLayerEl (with 6px gap)
    const xPct = col * 102.2;
    const yPct = row * 102.6;
    return `translate(${xPct}%, ${yPct}%)`;
  }

  function createEmptyGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  function updateLaneHighlight() {
    launcherLanes.forEach((lane, idx) => {
      lane.classList.toggle('active-lane', idx === activeCol);
    });
    gridCells.forEach((cell) => {
      const col = parseInt(cell.dataset.col, 10);
      cell.classList.toggle('lane-highlight', col === activeCol);
    });
    if (previewTileEl) {
      previewTileEl.style.left = `${activeCol * 20}%`;
      previewTileEl.textContent = currentVal;
      previewTileEl.className = `preview-tile ${tileClassForValue(currentVal)}${isAnimating ? ' hidden-during-drop' : ''}`;
    }
    if (nextTileChipEl) {
      nextTileChipEl.textContent = nextVal;
      nextTileChipEl.className = `next-tile-chip ${tileClassForValue(nextVal)}`;
    }
  }

  function updateHud(combo = 1) {
    scoreEl.textContent = score;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('yusif_cv_drop_best', String(bestScore));
    }
    bestEl.textContent = bestScore;

    const gearNames = ['1st Gear', '2nd Gear', '3rd Gear', '4th Gear', '5th Gear'];
    const gearIdx = Math.min(combo - 1, gearNames.length - 1);
    gearEl.textContent = gearNames[gearIdx];
    gearEl.classList.toggle('gear-active', combo > 1);

    updateMilestones();
  }

  function updateMilestones() {
    MILESTONES.forEach((threshold) => {
      const card = document.getElementById(`milestone-${threshold}`);
      if (!card) return;
      const unlocked = previewAllUnlocked || score >= threshold;
      const pct = Math.min(100, Math.round((score / threshold) * 100));

      card.classList.toggle('unlocked', unlocked);
      const badge = card.querySelector('.milestone-badge');
      const fill = card.querySelector('.milestone-progress-fill');
      const lockedMsg = card.querySelector('.milestone-locked-msg');
      const content = card.querySelector('.milestone-content');

      if (badge) {
        badge.textContent = unlocked ? 'UNLOCKED ✓' : `${score} / ${threshold} pts`;
      }
      if (fill) {
        fill.style.width = `${unlocked ? 100 : pct}%`;
      }
      if (lockedMsg) {
        lockedMsg.style.display = unlocked ? 'none' : 'block';
      }
      if (content) {
        content.classList.toggle('hidden', !unlocked);
      }
    });
  }

  function spawnFloatingScore(row, col, points) {
    const toast = document.createElement('div');
    toast.className = 'score-float';
    toast.textContent = `+${points}`;
    toast.style.left = `${(col + 0.5) * 20}%`;
    toast.style.top = `${(row + 0.35) * 16.6667}%`;
    tileLayerEl.appendChild(toast);
    setTimeout(() => toast.remove(), 680);
  }

  function renderBoard(mergedIds = new Set(), moveDurations = new Map()) {
    const activeIds = new Set();

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tile = grid[r][c];
        if (!tile) continue;
        activeIds.add(String(tile.id));

        let el = tileLayerEl.querySelector(`[data-tile-id="${tile.id}"]`);
        const targetPos = cellTransform(r, c);

        if (!el) {
          el = document.createElement('div');
          el.dataset.tileId = String(tile.id);
          el.className = `game-tile ${tileClassForValue(tile.value)}`;
          el.textContent = tile.value;
          el.style.setProperty('--tile-pos', targetPos);
          el.style.transform = targetPos;
          tileLayerEl.appendChild(el);
        } else {
          el.className = `game-tile ${tileClassForValue(tile.value)}`;
          el.textContent = tile.value;
          el.style.setProperty('--tile-pos', targetPos);

          const duration = moveDurations.get(tile.id) || 140;
          el.style.transition = `transform ${duration}ms cubic-bezier(0.25, 0.9, 0.35, 1)`;
          el.style.transform = targetPos;

          if (mergedIds.has(tile.id)) {
            el.classList.remove('tile-merging');
            void el.offsetWidth; // restart pop animation cleanly
            el.classList.add('tile-merging');
          }
        }
      }
    }

    // Remove tiles that were merged away
    tileLayerEl.querySelectorAll('.game-tile').forEach((node) => {
      if (!activeIds.has(node.dataset.tileId)) {
        node.remove();
      }
    });
  }

  function findLandingRow(col) {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r][col] === null) return r;
    }
    return -1;
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Apply gravity to any floating tiles after a merge and return movement durations
  function applyGravity() {
    let moved = false;
    const moveDurations = new Map();

    for (let c = 0; c < COLS; c++) {
      let writeRow = ROWS - 1;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (grid[r][c] !== null) {
          const tile = grid[r][c];
          if (r !== writeRow) {
            const dist = writeRow - r;
            grid[writeRow][c] = tile;
            grid[r][c] = null;
            moveDurations.set(tile.id, 70 + dist * 40);
            moved = true;
          }
          writeRow--;
        }
      }
    }
    return { moved, moveDurations };
  }

  // Resolve merges starting from focus coordinates, then any subsequent chain merges
  async function resolveMerges(focusRow, focusCol) {
    let combo = 1;
    let keepChecking = true;

    while (keepChecking) {
      keepChecking = false;
      const mergedIds = new Set();

      // Build check order prioritizing the recently dropped/merged tile
      const coords = [];
      if (focusRow !== null && focusCol !== null && grid[focusRow][focusCol]) {
        coords.push([focusRow, focusCol]);
      }
      for (let r = ROWS - 1; r >= 0; r--) {
        for (let c = 0; c < COLS; c++) {
          if (r === focusRow && c === focusCol) continue;
          if (grid[r][c]) coords.push([r, c]);
        }
      }

      for (const [r, c] of coords) {
        const center = grid[r][c];
        if (!center) continue;

        const neighbors = [];
        // Check left, right, and below
        if (c > 0 && grid[r][c - 1] && grid[r][c - 1].value === center.value) {
          neighbors.push([r, c - 1]);
        }
        if (c < COLS - 1 && grid[r][c + 1] && grid[r][c + 1].value === center.value) {
          neighbors.push([r, c + 1]);
        }
        if (r < ROWS - 1 && grid[r + 1][c] && grid[r + 1][c].value === center.value) {
          neighbors.push([r + 1, c]);
        }

        if (neighbors.length > 0) {
          // If merging only with tile directly below, merge into the lower cell
          let targetR = r;
          let targetC = c;
          if (neighbors.length === 1 && neighbors[0][0] === r + 1) {
            targetR = r + 1;
            targetC = c;
            const survivor = grid[targetR][targetC];
            survivor.value = center.value * 2;
            grid[r][c] = null;
            mergedIds.add(survivor.id);
            const gained = Math.round(survivor.value * (1 + (combo - 1) * 0.5));
            score += gained;
            spawnFloatingScore(targetR, targetC, gained);
          } else {
            // Merge horizontal (and optional below) neighbors into center tile
            let multiplier = 1;
            for (const [nr, nc] of neighbors) {
              grid[nr][nc] = null;
              multiplier *= 2;
            }
            center.value = center.value * multiplier;
            mergedIds.add(center.id);
            const gained = Math.round(center.value * (1 + (combo - 1) * 0.5));
            score += gained;
            spawnFloatingScore(targetR, targetC, gained);
          }

          focusRow = targetR;
          focusCol = targetC;
          keepChecking = true;
          updateHud(combo);
          renderBoard(mergedIds);
          await sleep(230);

          // Drop any tiles suspended above empty gaps
          const grav = applyGravity();
          if (grav.moved) {
            renderBoard(new Set(), grav.moveDurations);
            await sleep(175);
          }

          combo++;
          break; // Restart scan from updated board state
        }
      }
    }
  }

  async function dropTile() {
    if (isAnimating || isGameOver) return;

    const targetRow = findLandingRow(activeCol);
    if (targetRow === -1) {
      // Column full — check if any other column has space
      const anyOpen = Array.from({ length: COLS }, (_, c) => findLandingRow(c) !== -1).some(Boolean);
      if (!anyOpen) {
        triggerGameOver();
      }
      return;
    }

    isAnimating = true;
    updateLaneHighlight();

    // Create tile at top entry (-0.95 row) and smoothly slide down to targetRow
    const newTile = { id: nextTileId++, value: currentVal };
    const startPos = cellTransform(-0.95, activeCol);
    const endPos = cellTransform(targetRow, activeCol);
    const dropDuration = 95 + targetRow * 42; // Proportional gravity fall speed

    const el = document.createElement('div');
    el.dataset.tileId = String(newTile.id);
    el.className = `game-tile ${tileClassForValue(newTile.value)}`;
    el.textContent = newTile.value;
    el.style.setProperty('--tile-pos', endPos);
    el.style.transform = startPos;
    tileLayerEl.appendChild(el);

    // Force layout frame before starting slide transition
    el.getBoundingClientRect();
    el.style.transition = `transform ${dropDuration}ms cubic-bezier(0.32, 0.72, 0.35, 1)`;
    el.style.transform = endPos;

    grid[targetRow][activeCol] = newTile;

    await sleep(dropDuration + 20);

    // Advance queue
    currentVal = nextVal;
    nextVal = randomSpawnValue();

    // Resolve merges and cascading falls
    await resolveMerges(targetRow, activeCol);

    // Check if board is completely full
    const hasMoves = Array.from({ length: COLS }, (_, c) => findLandingRow(c) !== -1).some(Boolean);
    if (!hasMoves) {
      triggerGameOver();
    }

    isAnimating = false;
    updateLaneHighlight();
  }

  function triggerGameOver() {
    isGameOver = true;
    if (finalScoreText) {
      finalScoreText.textContent = `Final Score: ${score} pts — Ready for another run?`;
    }
    if (gameOverOverlay) {
      gameOverOverlay.classList.remove('hidden');
    }
  }

  function resetGame() {
    grid = createEmptyGrid();
    tileLayerEl.innerHTML = '';
    score = 0;
    activeCol = 2;
    currentVal = 2;
    nextVal = 4;
    isAnimating = false;
    isGameOver = false;
    if (gameOverOverlay) {
      gameOverOverlay.classList.add('hidden');
    }
    updateHud(1);
    updateLaneHighlight();
  }

  function selectColumnFromClientX(clientX) {
    const rect = boardShellEl.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width - 1, clientX - rect.left));
    const col = Math.floor((relX / rect.width) * COLS);
    if (col >= 0 && col < COLS) {
      activeCol = col;
      updateLaneHighlight();
    }
  }

  // Pointer & Touch aiming + dropping on Board and Launcher
  [boardShellEl, launcherEl].forEach((surface) => {
    if (!surface) return;

    surface.addEventListener('mousemove', (e) => {
      if (isAnimating || isGameOver) return;
      selectColumnFromClientX(e.clientX);
    });

    surface.addEventListener('click', (e) => {
      if (isAnimating || isGameOver) return;
      selectColumnFromClientX(e.clientX);
      dropTile();
    });

    surface.addEventListener('touchstart', (e) => {
      if (isAnimating || isGameOver) return;
      if (e.touches && e.touches.length > 0) {
        selectColumnFromClientX(e.touches[0].clientX);
      }
    }, { passive: true });

    surface.addEventListener('touchmove', (e) => {
      if (isAnimating || isGameOver) return;
      if (e.touches && e.touches.length > 0) {
        selectColumnFromClientX(e.touches[0].clientX);
      }
    }, { passive: true });
  });

  // On-screen button controls
  const btnLeft = document.getElementById('ctrl-left');
  const btnRight = document.getElementById('ctrl-right');
  const btnDrop = document.getElementById('ctrl-drop');
  const btnRestart = document.getElementById('btn-restart');
  const btnOverlayRestart = document.getElementById('btn-overlay-restart');
  const btnPreviewUnlock = document.getElementById('btn-preview-unlock');

  if (btnLeft) {
    btnLeft.addEventListener('click', () => {
      if (isAnimating || isGameOver) return;
      activeCol = (activeCol + COLS - 1) % COLS;
      updateLaneHighlight();
    });
  }

  if (btnRight) {
    btnRight.addEventListener('click', () => {
      if (isAnimating || isGameOver) return;
      activeCol = (activeCol + 1) % COLS;
      updateLaneHighlight();
    });
  }

  if (btnDrop) {
    btnDrop.addEventListener('click', () => dropTile());
  }

  if (btnRestart) {
    btnRestart.addEventListener('click', () => resetGame());
  }

  if (btnOverlayRestart) {
    btnOverlayRestart.addEventListener('click', () => resetGame());
  }

  if (btnPreviewUnlock) {
    btnPreviewUnlock.addEventListener('click', () => {
      previewAllUnlocked = !previewAllUnlocked;
      btnPreviewUnlock.textContent = previewAllUnlocked ? 'Lock Milestones' : 'Preview All CV';
      updateMilestones();
    });
  }

  // Keyboard controls (Arrows, WASD, Space/Enter, 1-5)
  window.addEventListener('keydown', (e) => {
    if (isGameOver) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      activeCol = (activeCol + COLS - 1) % COLS;
      updateLaneHighlight();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      activeCol = (activeCol + 1) % COLS;
      updateLaneHighlight();
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === ' ' || e.key === 'Enter') {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      e.preventDefault();
      dropTile();
    } else if (['1', '2', '3', '4', '5'].includes(e.key)) {
      e.preventDefault();
      activeCol = parseInt(e.key, 10) - 1;
      updateLaneHighlight();
      dropTile();
    }
  });

  // Initialize
  resetGame();
})();
