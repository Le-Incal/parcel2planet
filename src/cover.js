  /* ── The cover's field of points, after the book's own cover ── */
  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function paintCover(cv, w, h) {
    if (!cv || !cv.getContext || !w) { return; }
    var d = Math.min(window.devicePixelRatio || 1, 2);
    var W = cv.width = Math.round(w * d), H = cv.height = Math.round(h * d);
    var ctx = cv.getContext('2d'), rnd = mulberry(42), k = W / 1080, nodes = [], i, j;
    var bg = ctx.createRadialGradient(W * 0.7, H * 0.7, 0, W * 0.5, H * 0.5, W * 0.9);
    bg.addColorStop(0, '#0f0d0b'); bg.addColorStop(0.5, '#0a0908'); bg.addColorStop(1, '#060606');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    for (i = 0; i < 120; i++) {
      var c = rnd(), x, y;
      if (c < 0.35) { x = W * 0.55 + (rnd() - 0.3) * W * 0.45; y = H * 0.55 + (rnd() - 0.3) * H * 0.45; }
      else if (c < 0.6) { x = W * 0.2 + rnd() * W * 0.6; y = H * 0.3 + rnd() * H * 0.5; }
      else { x = rnd() * W * 0.8; y = rnd() * H * 0.7; }
      nodes.push({ x: x, y: y, s: (0.5 + rnd() * 2.5) * k, b: 0.08 + rnd() * 0.25, warm: rnd() > 0.6 });
    }
    var max = 180 * k;
    ctx.lineWidth = Math.max(0.5, 0.6 * k);
    for (i = 0; i < nodes.length; i++) {
      for (j = i + 1; j < nodes.length; j++) {
        var dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y, dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < max && rnd() < 0.3) {
          var a = (0.02 + (1 - dist / max) * 0.06) * 0.9;
          ctx.strokeStyle = (nodes[i].warm && nodes[j].warm) ? 'rgba(180,140,100,' + a + ')' : 'rgba(160,170,190,' + a + ')';
          ctx.beginPath(); ctx.moveTo(nodes[i].x, nodes[i].y); ctx.lineTo(nodes[j].x, nodes[j].y); ctx.stroke();
        }
      }
    }
    nodes.forEach(function (n) {
      ctx.fillStyle = n.warm ? 'rgba(220,180,130,' + n.b * 1.2 + ')' : 'rgba(180,190,210,' + n.b + ')';
      ctx.beginPath(); ctx.arc(n.x, n.y, n.s, 0, Math.PI * 2); ctx.fill();
    });
  }
  var shelfCover = document.querySelector('.cover-hold .cover');
  function paintShelf() {
    if (!shelfCover) { return; }
    var r = shelfCover.getBoundingClientRect();
    paintCover(shelfCover.querySelector('canvas'), r.width, r.height);
  }
  paintShelf();

