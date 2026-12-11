/* ============================================================
   Muhammad Fazle Rabby — portfolio interactions
   Vanilla JS. No dependencies.
   ============================================================ */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var canHover = window.matchMedia('(hover: hover)').matches;

  /* ---------------------------------------------------------
     Toast
     --------------------------------------------------------- */
  var toastEl = $('#toast');
  var toastTimer = 0;

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2600);
  }

  /* ---------------------------------------------------------
     Theme
     --------------------------------------------------------- */
  var themeToggle = $('#theme-toggle');
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function syncTheme() {
    var isLight = root.getAttribute('data-theme') === 'light';
    if (themeToggle) {
      themeToggle.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
    }
    if (themeMeta) themeMeta.setAttribute('content', isLight ? '#f3f1e8' : '#07080a');
    window.dispatchEvent(new Event('themechange'));
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('fazle-theme', next); } catch (e) {}
      syncTheme();
      toast(next === 'light' ? 'Paper mode on' : 'Night mode on');
    });
  }
  syncTheme();

  /* ---------------------------------------------------------
     Footer year + Dhaka clock
     --------------------------------------------------------- */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var clockEl = $('#clock');
  if (clockEl) {
    var clockFormat = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    var tickClock = function () {
      clockEl.textContent = clockFormat.format(new Date());
    };
    tickClock();
    window.setInterval(tickClock, 1000);
  }

  /* ---------------------------------------------------------
     Nav: blur state, scroll progress, section spy
     --------------------------------------------------------- */
  var nav = $('#site-nav');
  var progress = $('#progress');
  var navLinks = $$('.nav-links a');
  var sectionIds = ['work', 'experience', 'stack', 'about', 'play', 'contact'];
  var sections = sectionIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var scrollQueued = false;

  function updateScrollUI() {
    scrollQueued = false;
    var y = window.scrollY || window.pageYOffset || 0;

    if (nav) nav.classList.toggle('scrolled', y > 10);

    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    }

    var marker = window.innerHeight * 0.35;
    var active = '';
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= marker) active = section.id;
    });
    if (window.innerHeight + y >= document.documentElement.scrollHeight - 4) active = 'contact';

    navLinks.forEach(function (link) {
      var on = link.getAttribute('href') === '#' + active;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function queueScrollUpdate() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateScrollUI);
  }

  window.addEventListener('scroll', queueScrollUpdate, { passive: true });
  window.addEventListener('resize', queueScrollUpdate);
  updateScrollUI();

  /* ---------------------------------------------------------
     Mobile menu
     --------------------------------------------------------- */
  var menuBtn = $('#menu-btn');
  var mobileMenu = $('#mobile-menu');

  function setMenu(open) {
    if (!menuBtn || !mobileMenu) return;
    menuBtn.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.classList.toggle('open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
  }

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', function () {
      setMenu(!mobileMenu.classList.contains('open'));
    });
    $$('a', mobileMenu).forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && mobileMenu.classList.contains('open')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    var desktopQuery = window.matchMedia('(min-width: 981px)');
    if (desktopQuery.addEventListener) {
      desktopQuery.addEventListener('change', function (event) {
        if (event.matches) setMenu(false);
      });
    }
  }

  /* ---------------------------------------------------------
     Scroll reveals
     --------------------------------------------------------- */
  var revealEls = $$('[data-reveal]');

  $$('.work-grid, .timeline, .edu-grid, .stack-grid').forEach(function (group) {
    $$(':scope > [data-reveal]', group).forEach(function (el, index) {
      if (index > 0) el.style.setProperty('--reveal-delay', (index * 0.07).toFixed(2) + 's');
    });
  });

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------------------------------------------------------
     Terminal: typed JSON extraction
     --------------------------------------------------------- */
  var terminalBody = $('#terminal-body');

  var TERMINAL_LINES = [
    [{ t: '$ ', c: 't-dim' }, { t: 'fazle extract ./cv --format json', c: '' }],
    [{ t: '✓ ', c: 't-acc' }, { t: 'source parsed      ', c: 't-ok' }, { t: 'fazle-rabby.cv', c: 't-dim' }],
    [{ t: '✓ ', c: 't-acc' }, { t: 'fields located      ', c: 't-ok' }, { t: '7 / 7', c: 't-dim' }],
    [{ t: '✓ ', c: 't-acc' }, { t: 'confidence          ', c: 't-ok' }, { t: 'high', c: 't-acc' }],
    [],
    [{ t: '{', c: 't-dim' }],
    [{ t: '  "name"', c: 't-key' }, { t: ': ', c: 't-dim' }, { t: '"Muhammad Fazle Rabby"', c: 't-str' }, { t: ',', c: 't-dim' }],
    [{ t: '  "role"', c: 't-key' }, { t: ': ', c: 't-dim' }, { t: '"Full-Stack PHP / Laravel Developer"', c: 't-str' }, { t: ',', c: 't-dim' }],
    [{ t: '  "base"', c: 't-key' }, { t: ': ', c: 't-dim' }, { t: '"Dhaka, Bangladesh"', c: 't-str' }, { t: ',', c: 't-dim' }],
    [{ t: '  "focus"', c: 't-key' }, { t: ': ', c: 't-dim' }, { t: '["document AI", "banking systems"]', c: 't-str' }, { t: ',', c: 't-dim' }],
    [{ t: '  "batch_rank"', c: 't-key' }, { t: ': ', c: 't-dim' }, { t: '1', c: 't-num' }, { t: ',', c: 't-dim' }],
    [{ t: '  "experience"', c: 't-key' }, { t: ': ', c: 't-dim' }, { t: '"1.5+ years"', c: 't-str' }, { t: ',', c: 't-dim' }],
    [{ t: '  "status"', c: 't-key' }, { t: ': ', c: 't-dim' }, { t: '"verified"', c: 't-str' }],
    [{ t: '}', c: 't-dim' }]
  ];

  function wait(ms) {
    return new Promise(function (resolve) { window.setTimeout(resolve, ms); });
  }

  function makeRow(line) {
    var row = document.createElement('div');
    row.className = 't-line' + (line.length ? '' : ' t-empty');
    line.forEach(function (segment) {
      var span = document.createElement('span');
      if (segment.c) span.className = segment.c;
      span.textContent = segment.t;
      row.appendChild(span);
    });
    return row;
  }

  function renderTerminalInstant() {
    if (!terminalBody) return;
    var fragment = document.createDocumentFragment();
    TERMINAL_LINES.forEach(function (line) { fragment.appendChild(makeRow(line)); });
    terminalBody.textContent = '';
    terminalBody.appendChild(fragment);
  }

  async function typeTerminal() {
    if (!terminalBody) return;
    terminalBody.setAttribute('aria-label', 'Profile extracted as JSON');
    terminalBody.textContent = '';

    var caret = document.createElement('span');
    caret.className = 't-caret';
    caret.setAttribute('aria-hidden', 'true');

    for (var i = 0; i < TERMINAL_LINES.length; i++) {
      var line = TERMINAL_LINES[i];
      var row = document.createElement('div');
      row.className = 't-line' + (line.length ? '' : ' t-empty');

      caret.remove();
      row.appendChild(caret);
      terminalBody.appendChild(row);

      if (!line.length) {
        await wait(150);
        continue;
      }

      for (var s = 0; s < line.length; s++) {
        var segment = line[s];
        var span = document.createElement('span');
        if (segment.c) span.className = segment.c;
        row.insertBefore(span, caret);

        for (var c = 0; c < segment.t.length; c++) {
          span.textContent += segment.t.charAt(c);
          await wait(6);
        }
      }
      await wait(60);
    }

    await wait(1600);
    caret.remove();
  }

  if (terminalBody) {
    var terminalStarted = false;
    var startTerminal = function () {
      if (terminalStarted) return;
      terminalStarted = true;
      if (reduceMotion) {
        renderTerminalInstant();
        return;
      }
      window.setTimeout(typeTerminal, 450);
    };

    if (reduceMotion) {
      renderTerminalInstant();
    } else if ('IntersectionObserver' in window) {
      var terminalObserver = new IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting; })) {
          terminalObserver.disconnect();
          startTerminal();
        }
      }, { threshold: 0.25 });
      terminalObserver.observe(terminalBody);
    } else {
      startTerminal();
    }
  }

  /* ---------------------------------------------------------
     Metric count-up
     --------------------------------------------------------- */
  var counters = $$('[data-count]');

  function formatCount(value, el) {
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var pad = parseInt(el.getAttribute('data-pad') || '0', 10);
    var out = value.toFixed(decimals);
    if (pad > 0) out = String(Math.round(value)).padStart(pad, '0');
    return out;
  }

  function animateCount(el) {
    var target = parseFloat(el.getAttribute('data-count') || '0');
    var duration = 1500;
    var start = 0;

    function frame(now) {
      if (!start) start = now;
      var t = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatCount(target * eased, el);
      if (t < 1) window.requestAnimationFrame(frame);
      else el.textContent = formatCount(target, el);
    }
    window.requestAnimationFrame(frame);
  }

  counters.forEach(function (el) {
    el.textContent = formatCount(parseFloat(el.getAttribute('data-count') || '0'), el);
  });

  var metrics = $('.metrics');
  if (metrics && counters.length && !reduceMotion && 'IntersectionObserver' in window) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        counters.forEach(function (el) { el.textContent = '0'; animateCount(el); });
        countObserver.disconnect();
      });
    }, { threshold: 0.4 });
    countObserver.observe(metrics);
  }

  /* ---------------------------------------------------------
     Tilt + pointer glow
     --------------------------------------------------------- */
  if (finePointer && !reduceMotion) {
    $$('[data-tilt]').forEach(function (card) {
      card.addEventListener('pointermove', function (event) {
        var rect = card.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width;
        var py = (event.clientY - rect.top) / rect.height;

        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');

        if (!canHover) return;
        var rotateX = (0.5 - py) * 3;
        var rotateY = (px - 0.5) * 3.4;
        card.style.transform = 'perspective(1000px) rotateX(' + rotateX.toFixed(2) + 'deg) rotateY(' + rotateY.toFixed(2) + 'deg)';
      });

      card.addEventListener('pointerleave', function () {
        card.style.transform = '';
        card.style.removeProperty('--mx');
        card.style.removeProperty('--my');
      });
    });
  }

  /* ---------------------------------------------------------
     Magnetic buttons
     --------------------------------------------------------- */
  if (finePointer && !reduceMotion) {
    $$('[data-magnet]').forEach(function (el) {
      el.addEventListener('pointermove', function (event) {
        var rect = el.getBoundingClientRect();
        var x = (event.clientX - (rect.left + rect.width / 2)) * 0.16;
        var y = (event.clientY - (rect.top + rect.height / 2)) * 0.24;
        el.style.transform = 'translate(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
      });
    });
  }

  /* ---------------------------------------------------------
     Custom cursor
     --------------------------------------------------------- */
  if (finePointer && !reduceMotion) {
    var cursorRing = $('#cursor');
    var cursorDot = $('#cursor-dot');
    if (cursorRing && cursorDot) {
      root.classList.add('has-cursor');
      var mouseX = window.innerWidth / 2;
      var mouseY = window.innerHeight / 2;
      var ringX = mouseX;
      var ringY = mouseY;

      var moveDot = function (x, y) {
        cursorDot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
      };

      window.addEventListener('pointermove', function (event) {
        mouseX = event.clientX;
        mouseY = event.clientY;
        moveDot(mouseX, mouseY);
      }, { passive: true });

      document.addEventListener('pointerover', function (event) {
        if (event.target.closest('a, button, [data-tilt], input, textarea, select, summary')) {
          cursorRing.classList.add('is-hover');
        }
      });
      document.addEventListener('pointerout', function (event) {
        if (event.target.closest('a, button, [data-tilt], input, textarea, select, summary')) {
          cursorRing.classList.remove('is-hover');
        }
      });
      document.addEventListener('pointerdown', function () { cursorRing.classList.add('is-down'); });
      document.addEventListener('pointerup', function () { cursorRing.classList.remove('is-down'); });

      moveDot(mouseX, mouseY);

      var cursorLoop = function () {
        ringX += (mouseX - ringX) * 0.16;
        ringY += (mouseY - ringY) * 0.16;
        cursorRing.style.transform = 'translate3d(' + ringX.toFixed(1) + 'px,' + ringY.toFixed(1) + 'px,0) translate(-50%,-50%)';
        window.requestAnimationFrame(cursorLoop);
      };
      cursorLoop();
    }
  }

  /* ---------------------------------------------------------
     Copy to clipboard
     --------------------------------------------------------- */
  function copyText(text) {
    var copied = false;

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () {
        toast('Copied — ' + text);
      }).catch(function () {
        legacyCopy(text);
      });
      return;
    }
    legacyCopy(text);

    function legacyCopy(value) {
      try {
        var area = document.createElement('textarea');
        area.value = value;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '-1000px';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        copied = document.execCommand('copy');
        area.remove();
      } catch (error) {
        copied = false;
      }
      toast(copied ? 'Copied — ' + value : 'Email: ' + value);
    }
  }

  $$('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      copyText(button.getAttribute('data-copy'));
    });
  });

  /* ---------------------------------------------------------
     Scan mode — annotation layer easter egg
     --------------------------------------------------------- */
  var scanToggle = $('#scan-toggle');
  var scanLayer = $('#scan-layer');
  var scanCount = $('#scan-count');

  if (scanToggle && scanLayer) {
    var scanOn = false;
    var scanBoxes = [];
    var scanFrame = 0;
    var lastScanUpdate = 0;

    var scoreFor = function (label) {
      var hash = 2166136261;
      for (var i = 0; i < label.length; i++) {
        hash ^= label.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      var score = 0.94 + ((hash >>> 0) % 60) / 1000;
      return score.toFixed(3);
    };

    var updateScan = function () {
      var viewportHeight = window.innerHeight;
      scanBoxes.forEach(function (item) {
        var rect = item.el.getBoundingClientRect();
        var visible = rect.width > 2 && rect.height > 2 && rect.bottom > 2 && rect.top < viewportHeight - 2;

        if (!visible) {
          item.box.style.display = 'none';
          return;
        }

        var top = Math.max(rect.top, 0);
        var height = Math.min(rect.bottom, viewportHeight) - top;

        item.box.style.display = 'block';
        item.box.style.transform = 'translate3d(' + Math.round(rect.left) + 'px,' + Math.round(top) + 'px,0)';
        item.box.style.width = Math.round(rect.width) + 'px';
        item.box.style.height = Math.round(height) + 'px';
        item.box.classList.toggle('label-inside', rect.top < 26);
      });
    };

    var scanLoop = function (now) {
      scanFrame = window.requestAnimationFrame(scanLoop);
      if (now - lastScanUpdate < 42) return;
      lastScanUpdate = now;
      updateScan();
    };

    var buildScan = function () {
      scanLayer.textContent = '';
      scanBoxes = [];

      var sweep = document.createElement('div');
      sweep.className = 'scan-sweep';
      scanLayer.appendChild(sweep);

      $$('[data-scan]').forEach(function (el) {
        var label = el.getAttribute('data-scan');
        if (!label) return;

        var box = document.createElement('div');
        box.className = 'scan-box';

        var tag = document.createElement('span');
        tag.className = 'scan-label';
        tag.textContent = label + '  ·  ' + scoreFor(label);

        box.appendChild(tag);
        scanLayer.appendChild(box);
        scanBoxes.push({ el: el, box: box });
      });

      if (scanCount) scanCount.textContent = String(scanBoxes.length).padStart(2, '0');
      updateScan();
      scanFrame = window.requestAnimationFrame(scanLoop);
    };

    var setScan = function (on) {
      scanOn = on;
      scanToggle.setAttribute('aria-pressed', String(on));
      document.body.classList.toggle('scan-on', on);

      if (on) {
        buildScan();
        toast('Detection layer on — ' + scanBoxes.length + ' regions annotated');
      } else {
        if (scanFrame) window.cancelAnimationFrame(scanFrame);
        scanFrame = 0;
        scanLayer.textContent = '';
        scanBoxes = [];
        if (scanCount) scanCount.textContent = '00';
        toast('Detection layer off — clean view');
      }
    };

    scanToggle.addEventListener('click', function () { setScan(!scanOn); });
  }

  /* ---------------------------------------------------------
     Flow field canvas
     --------------------------------------------------------- */
  var canvas = $('#field');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var width = 0;
    var height = 0;
    var dpr = 1;
    var particles = [];
    var palette = [];
    var fieldFrame = 0;
    var fieldRunning = true;
    var pointer = { x: -9999, y: -9999 };

    var readPalette = function () {
      var styles = window.getComputedStyle(root);
      palette = [
        styles.getPropertyValue('--field-a').trim(),
        styles.getPropertyValue('--field-b').trim(),
        styles.getPropertyValue('--field-c').trim()
      ].filter(Boolean);
      if (!palette.length) palette = ['rgba(205,255,79,0.5)'];
    };

    var particleCount = function () {
      return Math.max(90, Math.min(920, Math.round((width * height) / 2600)));
    };

    function Particle() {
      this.reset();
    }

    Particle.prototype.reset = function () {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.px = this.x;
      this.py = this.y;
      this.speed = 0.35 + Math.random() * 0.85;
      this.life = 70 + Math.random() * 190;
      this.color = palette[Math.floor(Math.random() * palette.length)];
    };

    Particle.prototype.step = function (time) {
      var angle =
        (Math.sin(this.x * 0.0016 + time * 0.00022) +
          Math.cos(this.y * 0.0021 - time * 0.00017)) * Math.PI;

      var vx = Math.cos(angle) * this.speed;
      var vy = Math.sin(angle) * this.speed;

      var dx = this.x - pointer.x;
      var dy = this.y - pointer.y;
      var dist2 = dx * dx + dy * dy;
      if (dist2 < 24000 && dist2 > 1) {
        var dist = Math.sqrt(dist2);
        var force = (1 - dist / 155) * 2.4;
        if (force > 0) {
          vx += (dx / dist) * force;
          vy += (dy / dist) * force;
        }
      }

      this.px = this.x;
      this.py = this.y;
      this.x += vx;
      this.y += vy;
      this.life -= 1;

      if (
        this.life <= 0 ||
        this.x < -30 || this.x > width + 30 ||
        this.y < -30 || this.y > height + 30
      ) {
        this.reset();
      }
    };

    var sizeField = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 1.8);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      readPalette();

      particles = [];
      var total = particleCount();
      for (var i = 0; i < total; i++) particles.push(new Particle());

      ctx.clearRect(0, 0, width, height);
      if (reduceMotion) drawStaticField();
    };

    var drawStaticField = function () {
      ctx.lineWidth = 0.65;
      for (var i = 0; i < Math.min(500, particles.length); i++) {
        var p = particles[i];
        var angle = Math.sin(p.x * 0.002 + p.y * 0.0027) * Math.PI;
        var length = 10 + (i % 7) * 3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + Math.cos(angle) * length, p.y + Math.sin(angle) * length);
        ctx.strokeStyle = p.color;
        ctx.stroke();
      }
    };

    var fieldLoop = function (time) {
      if (!fieldRunning) return;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.075)';
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 0.65;

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.step(time);
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = p.color;
        ctx.stroke();
      }

      fieldFrame = window.requestAnimationFrame(fieldLoop);
    };

    window.addEventListener('pointermove', function (event) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }, { passive: true });

    window.addEventListener('pointerleave', function () {
      pointer.x = -9999;
      pointer.y = -9999;
    });

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(sizeField, 160);
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        fieldRunning = false;
        if (fieldFrame) window.cancelAnimationFrame(fieldFrame);
      } else if (!reduceMotion) {
        fieldRunning = true;
        fieldFrame = window.requestAnimationFrame(fieldLoop);
      }
    });

    window.addEventListener('themechange', function () {
      readPalette();
      particles.forEach(function (p) {
        p.color = palette[Math.floor(Math.random() * palette.length)];
      });
      if (reduceMotion) {
        ctx.clearRect(0, 0, width, height);
        drawStaticField();
      }
    });

    sizeField();
    if (!reduceMotion) fieldFrame = window.requestAnimationFrame(fieldLoop);
  }
})();
