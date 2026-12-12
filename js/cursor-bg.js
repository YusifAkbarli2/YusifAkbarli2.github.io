/**
 * Interactive Hobby & Interest Cursor/Touch Spotlight Background
 * - Plain white background (#ffffff) by default with zero visible symbols.
 * - Evenly spaced repeating pattern of hobby icons/symbols behind page content.
 * - Symbols smoothly fade in around the mouse cursor or touch point and fade out when moving away.
 */
(function () {
  const canvas = document.getElementById('cursor-hobby-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const SYMBOL_TYPES = [
    'pi',
    'sqrt',
    'sigma',
    'braces',
    'code',
    'controller',
    'car',
    'telescope',
    'mouse',
    'phone'
  ];

  const CELL_SIZE = 74;       // Even repeating grid spacing
  const SPOTLIGHT_RADIUS = 165; // Radius around cursor/touch where symbols reveal
  const SYMBOL_SCALE = 0.85;  // Slightly smaller, subtle technical scale

  let width = 0;
  let height = 0;
  let dpr = 1;
  let nodes = [];

  const pointer = {
    x: -9999,
    y: -9999,
    active: false,
    lastMoveTime: 0
  };

  function buildGrid() {
    nodes = [];
    const cols = Math.ceil(width / CELL_SIZE) + 1;
    const rows = Math.ceil(height / CELL_SIZE) + 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Stagger odd rows for a clean, balanced repeating pattern
        const offsetX = (r % 2 === 1) ? CELL_SIZE * 0.5 : 0;
        const x = c * CELL_SIZE + offsetX + 24;
        const y = r * CELL_SIZE + 28;
        const typeIndex = (r * 3 + c) % SYMBOL_TYPES.length;
        const tilt = (((r + c) % 3) - 1) * 0.14;

        nodes.push({
          x,
          y,
          type: SYMBOL_TYPES[typeIndex],
          tilt,
          alpha: 0
        });
      }
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildGrid();
  }

  function drawSymbol(node) {
    if (node.alpha <= 0.005) return;

    ctx.save();
    ctx.translate(node.x, node.y);
    ctx.rotate(node.tilt);
    ctx.scale(SYMBOL_SCALE, SYMBOL_SCALE);

    ctx.globalAlpha = node.alpha;
    ctx.strokeStyle = '#2563eb';
    ctx.fillStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (node.type) {
      case 'pi':
        ctx.font = '600 17px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('π', 0, 0);
        break;

      case 'sqrt':
        ctx.font = '600 17px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('√', 0, 0);
        break;

      case 'sigma':
        ctx.font = '600 17px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Σ', 0, 0);
        break;

      case 'braces':
        ctx.font = '600 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('{ }', 0, 0);
        break;

      case 'code':
        ctx.font = '600 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#2563eb';
        ctx.fillText('</>', 0, 0);
        break;

      case 'controller':
        // Compact game controller outline
        ctx.beginPath();
        ctx.roundRect(-11, -6, 22, 12, 5);
        ctx.stroke();
        // D-pad
        ctx.beginPath();
        ctx.moveTo(-6, -2);
        ctx.lineTo(-6, 2);
        ctx.moveTo(-8, 0);
        ctx.lineTo(-4, 0);
        ctx.stroke();
        // Action buttons
        ctx.beginPath();
        ctx.arc(5, -1.5, 1.1, 0, Math.PI * 2);
        ctx.arc(7.5, 1.5, 1.1, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'car':
        // Sleek sports/sedan silhouette
        ctx.beginPath();
        ctx.moveTo(-12, 3);
        ctx.lineTo(-12, -1);
        ctx.lineTo(-7, -1);
        ctx.lineTo(-4, -6);
        ctx.lineTo(5, -6);
        ctx.lineTo(8, -1);
        ctx.lineTo(12, -1);
        ctx.lineTo(12, 3);
        ctx.closePath();
        ctx.stroke();
        // Wheels
        ctx.beginPath();
        ctx.arc(-6.5, 4.5, 2.3, 0, Math.PI * 2);
        ctx.arc(6.5, 4.5, 2.3, 0, Math.PI * 2);
        ctx.stroke();
        break;

      case 'telescope':
        // Optical tube + tripod
        ctx.beginPath();
        ctx.moveTo(-10, -4);
        ctx.lineTo(9, -9);
        ctx.lineTo(10, -5);
        ctx.lineTo(-9, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(-5, 9);
        ctx.moveTo(0, -2);
        ctx.lineTo(5, 9);
        ctx.stroke();
        break;

      case 'mouse':
        // Computer mouse outline
        ctx.beginPath();
        ctx.roundRect(-6.5, -10, 13, 20, 6.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -6.5);
        ctx.lineTo(0, -2.5);
        ctx.stroke();
        break;

      case 'phone':
        // Touchscreen smartphone outline
        ctx.beginPath();
        ctx.roundRect(-6.5, -11, 13, 22, 2.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-2, -8);
        ctx.lineTo(2, -8);
        ctx.moveTo(-1.5, 8);
        ctx.lineTo(1.5, 8);
        ctx.stroke();
        break;
    }

    ctx.restore();
  }

  function animate(now) {
    ctx.clearRect(0, 0, width, height);

    // Fade out cleanly after pointer stops moving or leaves
    const isRecentlyActive = pointer.active && (now - pointer.lastMoveTime < 1400);

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      let targetAlpha = 0;

      if (isRecentlyActive) {
        const dx = node.x - pointer.x;
        const dy = node.y - pointer.y;
        const dist = Math.hypot(dx, dy);

        if (dist < SPOTLIGHT_RADIUS) {
          const falloff = 1 - dist / SPOTLIGHT_RADIUS;
          targetAlpha = Math.pow(falloff, 1.5) * 0.34;
        }
      }

      // Smooth fade in and fade out
      const easeSpeed = targetAlpha > node.alpha ? 0.16 : 0.065;
      node.alpha += (targetAlpha - node.alpha) * easeSpeed;

      drawSymbol(node);
    }

    requestAnimationFrame(animate);
  }

  function updatePointer(clientX, clientY) {
    pointer.x = clientX;
    pointer.y = clientY;
    pointer.active = true;
    pointer.lastMoveTime = performance.now();
  }

  window.addEventListener('mousemove', (e) => {
    updatePointer(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    pointer.active = false;
  });

  window.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length > 0) {
      updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 0) {
      updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener('touchend', () => {
    pointer.lastMoveTime = performance.now() - 950;
  }, { passive: true });

  window.addEventListener('resize', resize);

  resize();
  requestAnimationFrame(animate);
})();
