  /* ── Key terms: one definition at a time ───────────────── */
  (function () {
    var triggers = all('.glossary dt button');
    triggers.forEach(function (b) {
      b.addEventListener('click', function () {
        triggers.forEach(function (o) {
          var on = o === b;
          o.setAttribute('aria-expanded', on ? 'true' : 'false');
          document.getElementById(o.getAttribute('aria-controls')).classList.toggle('is-on', on);
        });
      });
    });
  })();

