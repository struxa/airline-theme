(function () {
  'use strict';

  document.querySelectorAll('.btn, .link, .feature-cta').forEach(function (el) {
    el.addEventListener('click', function () {
      if (typeof el.animate !== 'function') return;
      el.animate(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(-2px)' },
          { transform: 'translateY(0)' },
        ],
        { duration: 180 }
      );
    });
  });

  // --- Hero split-flap reveal ------------------------------------------------
  // Solari/airport-board style reveal. Each `.hero-flap` cell:
  //   1. Does a short random scramble (the "kicking off" feel).
  //   2. Then advances alphabetically toward its target glyph — this is the
  //      satisfying "honing in" motion every real flap board has, where you
  //      see the letters click forward into place.
  // Each individual flap is animated via the Web Animations API: rotateX 0→90°
  // (edge-on, invisible) → 0°, with the text swap happening at the apex so the
  // character literally "flips over" rather than just being replaced.
  //
  // The HTML already contains the final letters, so search engines and no-JS /
  // reduced-motion users get the same content — the scramble is presentation
  // polish only.
  (function runFlap() {
    var cells = document.querySelectorAll('.hero-flap');
    if (!cells.length) return;

    var reduceMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    // Single-flap duration. ~130ms gives a clearly audible "click-click-click"
    // feel rather than a blur. Each cell ticks at this same interval, so flips
    // and text swaps stay aligned.
    var FLAP_MS = 130;
    // Stagger between consecutive cells starting their scramble. 28ms per cell
    // gives a quick left-to-right cascade without a long lead-in.
    var START_STAGGER_MS = 28;
    // Cells don't kick off until the page has had a beat to settle. Keeps the
    // very first frame readable.
    var INITIAL_DELAY_MS = 140;

    // Full alphabetic pools — used for the alphabetical "approach" phase so any
    // target letter is reachable (including 'm', 'w', etc.).
    function fullPoolFor(c) {
      if (/[a-z]/.test(c)) return 'abcdefghijklmnopqrstuvwxyz';
      if (/[A-Z]/.test(c)) return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if (/[0-9]/.test(c)) return '0123456789';
      return null;
    }

    // Narrower pool for the random-scramble phase. We deliberately omit the
    // very widest letters (m, w / M, W) — the hero title is rendered in the
    // brand typography (proportional, not monospace), and each cell's width
    // is pinned to its target letter's width below; cycling an 'M' through a
    // cell sized for 'i' would clip awkwardly. Trimming the widest glyphs
    // keeps the scramble visually contained within each pinned cell.
    function scramblePoolFor(c) {
      if (/[a-z]/.test(c)) return 'abcdefghijklnopqrstuvxyz';
      if (/[A-Z]/.test(c)) return 'ABCDEFGHIJKLNOPQRSTUVXYZ';
      if (/[0-9]/.test(c)) return '0123456789';
      return null;
    }

    // Freeze each cell's box to its settled-letter width. The HTML renders the
    // final glyph from the first frame, so `getBoundingClientRect()` here gives
    // us exactly the width the cell will have after the scramble completes.
    // Pinning it via inline style means scramble glyphs of slightly different
    // widths can't reflow the title — the cell stays at its final size and
    // narrower glyphs centre inside it (paired with `text-align: center` in
    // the flap CSS). The scramble pool deliberately excludes the very widest
    // letters (m, w) so wide glyphs don't visibly overflow into neighbours.
    cells.forEach(function (cell) {
      var rect = cell.getBoundingClientRect();
      if (rect.width > 0) {
        cell.style.width = rect.width + 'px';
        cell.style.textAlign = 'center';
      }
    });

    function flipTo(cell, text) {
      // Web Animations API where available: a single rotateX swing per flap so
      // each text change is a discrete, visible flip rather than a continuous
      // infinite spin. Text swaps at the half-way point where the flap is
      // edge-on (rotateX -90°) so the new glyph appears as the flap rotates
      // back into view.
      if (typeof cell.animate === 'function') {
        cell.animate(
          [
            { transform: 'rotateX(0deg)' },
            { transform: 'rotateX(-90deg)', offset: 0.5 },
            { transform: 'rotateX(0deg)' },
          ],
          { duration: FLAP_MS, easing: 'ease-in-out' }
        );
      }
      window.setTimeout(function () {
        cell.textContent = text;
      }, FLAP_MS * 0.5);
    }

    cells.forEach(function (cell, i) {
      var target = cell.getAttribute('data-flap-target');
      if (target === null) target = cell.textContent;

      // Spaces and punctuation skip the scramble so word shapes stay legible
      // throughout the reveal — and so each flapping cell is doing something
      // visually equivalent (advancing through the same kind of pool).
      var fullPool = fullPoolFor(target);
      var scramblePool = scramblePoolFor(target);
      if (!fullPool || !scramblePool) return;

      var targetIdx = fullPool.indexOf(target);

      // Build the per-cell sequence:
      //   • 3–5 random scramble flips (the "engine starting" feel) — uses the
      //     narrow pool so wide glyphs don't overflow the pinned cell width.
      //   • 5–7 alphabetical-approach flips ending on the target letter —
      //     uses the full pool so the approach naturally reaches the target.
      // Both ranges are randomised per cell so the wave lands organically
      // rather than every cell taking exactly the same number of flips.
      var seq = [];
      var scrambleSteps = 3 + Math.floor(Math.random() * 3);
      var approachSteps = 5 + Math.floor(Math.random() * 3);

      for (var s = 0; s < scrambleSteps; s++) {
        seq.push(scramblePool.charAt(Math.floor(Math.random() * scramblePool.length)));
      }
      // Wrap around the pool so e.g. target 'a' approaches via t, u, v, …, a.
      var startIdx = (targetIdx - approachSteps + fullPool.length) % fullPool.length;
      for (var a = 1; a <= approachSteps; a++) {
        seq.push(fullPool.charAt((startIdx + a) % fullPool.length));
      }

      var startDelay = INITIAL_DELAY_MS + i * START_STAGGER_MS;
      var step = 0;

      window.setTimeout(function start() {
        cell.classList.add('is-flapping');

        (function tick() {
          if (step >= seq.length) {
            // Final commit: drop the flap visual so the cell returns to the
            // brand typography (and the second-line accent regains its blue).
            cell.classList.remove('is-flapping');
            cell.textContent = target;
            return;
          }
          flipTo(cell, seq[step]);
          step += 1;
          window.setTimeout(tick, FLAP_MS);
        })();
      }, startDelay);
    });
  })();

  // --- Top-bar user menu (dropdown) -----------------------------------------
  // Tiny accessible menu pattern: click the trigger to toggle, click outside
  // or press Escape to close. Anchored under `.top-user[data-user-menu]`
  // because we want this to be a no-op when the user is logged out (and the
  // element doesn't exist).
  (function runUserMenu() {
    var root = document.querySelector('[data-user-menu]');
    if (!root) return;
    var trigger = root.querySelector('.top-user-trigger');
    if (!trigger) return;

    function setOpen(open) {
      root.setAttribute('data-open', open ? 'true' : 'false');
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    setOpen(false);

    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      var isOpen = root.getAttribute('data-open') === 'true';
      setOpen(!isOpen);
    });

    document.addEventListener('click', function (e) {
      if (!root.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
  })();
})();
