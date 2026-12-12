/**
 * Interactive Hobby & Interest Cursor/Touch Spotlight Background
 * - Plain white background (#ffffff) by default with zero visible symbols.
 * - Larger, thicker, clearly legible hobby symbols (math, code, controller, car, telescope, mouse, phone).
 * - Smoothly fades in around the mouse cursor or touch point and fades out as it moves away.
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

  const CELL_SIZE = 86;         // Balanced repeating spacing
  const SPOTLIGHT_RADIUS = 195; // Generous reveal radius around cursor/touch
  const SYMBOL_SCALE = 1.25;    // Bigger, clearly visible scale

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
        const offsetX = (r % 2 === 1) ? CELL_SIZE * 0.5 : 0;
        const x = c * CELL_SIZE + offsetX + 28;
        const y = r * CELL_SIZE + 32;
        const typeIndex = (r * 3 + c) % SYMBOL_TYPES.length;
        const tilt = (((r + c) % 3) - 1) * 0.12;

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
    ctx.strokeStyle = '#1d4ed8';
    ctx.fillStyle = '#1e293b';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (node.type) {
      case 'pi':
        ctx.font = '800 21px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('π', 0, 0);
        break;

      case 'sqrt':
        ctx.font = '800 21px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('√', 0, 0);
        break;

      case 'sigma':
        ctx.font = '800 21px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Σ', 0, 0);
        break;

      case 'braces':
        ctx.font = '800 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('{ }', 0, 0);
        break;

      case 'code':
        ctx.font = '800 17px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1d4ed8';
        ctx.fillText('</>', 0, 0);
        break;

      case 'controller':
        ctx.beginPath();
        ctx.roundRect(-13, -7, 26, 14, 6);
        ctx.stroke();
        // Thick D-pad
        ctx.beginPath();
        ctx.moveTo(-7, -2.5);
        ctx.lineTo(-7, 2.5);
        ctx.moveTo(-9.5, 0);
        ctx.lineTo(-4.5, 0);
        ctx.stroke();
        // Action buttons
        ctx.beginPath();
        ctx.arc(5.5, -2, 1.5, 0, Math.PI * 2);
        ctx.arc(8.5, 2, 1.5, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'car':
        ctx.beginPath();
        ctx.moveTo(-14, 3.5);
        ctx.lineTo(-14, -1.5);
        ctx.lineTo(-8, -1.5);
        ctx.lineTo(-4.5, -7);
        ctx.lineTo(5.5, -7);
        ctx.lineTo(9, -1.5);
        ctx.lineTo(14, -1.5);
        ctx.lineTo(14, 3.5);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-7.5, 5.2, 2.8, 0, Math.PI * 2);
        ctx.arc(7.5, 5.2, 2.8, 0, Math.PI * 2);
        ctx.stroke();
        break;

      case 'telescope':
        ctx.beginPath();
        ctx.moveTo(-12, -4.5);
        ctx.lineTo(11, -10.5);
        ctx.lineTo(12, -5.5);
        ctx.lineTo(-11, 0.5);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -2.5);
        ctx.lineTo(-6, 11);
        ctx.moveTo(0, -2.5);
        ctx.lineTo(6, 11);
        ctx.stroke();
        break;

      case 'mouse':
        ctx.beginPath();
        ctx.roundRect(-8, -12, 16, 24, 8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -7.5);
        ctx.lineTo(0, -3);
        ctx.stroke();
        break;

      case 'phone':
        ctx.beginPath();
        ctx.roundRect(-8, -13, 16, 26, 3.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-2.5, -9.5);
        ctx.lineTo(2.5, -9.5);
        ctx.moveTo(-2, 9.5);
        ctx.lineTo(2, 9.5);
        ctx.stroke();
        break;
    }

    ctx.restore();
  }

  function animate(now) {
    ctx.clearRect(0, 0, width, height);

    const isRecentlyActive = pointer.active && (now - pointer.lastMoveTime < 1500);

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      let targetAlpha = 0;

      if (isRecentlyActive) {
        const dx = node.x - pointer.x;
        const dy = node.y - pointer.y;
        const dist = Math.hypot(dx, dy);

        if (dist < SPOTLIGHT_RADIUS) {
          const falloff = 1 - dist / SPOTLIGHT_RADIUS;
          targetAlpha = Math.pow(falloff, 1.35) * 0.48;
        }
      }

      const easeSpeed = targetAlpha > node.alpha ? 0.18 : 0.065;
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
    pointer.lastMoveTime = performance.now() - 1000;
  }, { passive: true });

  window.addEventListener('resize', resize);

  resize();
  requestAnimationFrame(animate);
})();
