/* ============================================================
   the.auditor — a 40-second anomaly-hunting drill
   ============================================================ */
(function () {
  'use strict';

  var root = document.getElementById('auditor');
  if (!root) return;

  var els = {
    score: document.getElementById('auditor-score'),
    combo: document.getElementById('auditor-combo'),
    best: document.getElementById('auditor-best'),
    time: document.getElementById('auditor-time'),
    bar: document.getElementById('auditor-bar'),
    kind: document.getElementById('auditor-kind'),
    rule: document.getElementById('auditor-rule'),
    rows: document.getElementById('auditor-rows'),
    doc: document.getElementById('auditor-doc'),
    status: document.getElementById('auditor-status'),
    delta: document.getElementById('auditor-delta'),
    round: document.getElementById('auditor-round'),
    overlay: document.getElementById('auditor-overlay'),
    eyebrow: document.getElementById('auditor-eyebrow'),
    title: document.getElementById('auditor-title'),
    copy: document.getElementById('auditor-copy'),
    rules: document.getElementById('auditor-rules'),
    results: document.getElementById('auditor-results'),
    finalScore: document.getElementById('auditor-final'),
    caught: document.getElementById('auditor-caught'),
    finalBest: document.getElementById('auditor-final-best'),
    startBtn: document.getElementById('auditor-start'),
    startLabel: document.getElementById('auditor-start-label')
  };

  var TOTAL = 40;
  var BONUS = 1.5;
  var PENALTY = 5;
  var MAX_COMBO = 5;
  var BEST_KEY = 'fazle-auditor-best';

  var state = 'idle'; // idle | run | over
  var score = 0;
  var combo = 1;
  var best = readBest();
  var rounds = 0;
  var caught = 0;
  var attempts = 0;
  var timeLeft = TOTAL;
  var round = null;
  var locked = true;
  var paused = false;
  var lastKind = '';
  var rafId = 0;
  var lastTs = 0;
  var nextId = 0;
  var inView = false;

  var VALID_EMAILS = [
    'fazle.rabby@gmail.com',
    'mf.rabby@outlook.com',
    'dev.fazle@yahoo.com',
    'fazle@devfazle.dev',
    'fazle.rabby@proton.me'
  ];
  var INVALID_EMAILS = [
    'fazle.rabby.gmail.com',
    'fazle@@gmail.com',
    'devfazle@gmail',
    'fazle rabby@gmail.com',
    '@gmail.com'
  ];
  var INVALID_DATES = [
    '2023-02-29',
    '1998-04-31',
    '2001-13-06',
    '1994-00-12',
    '2004-11-31'
  ];
  var INVALID_PHONES = [
    '+880 1521 33O864',
    '+880 1521 33086A',
    '++880 1521 330864',
    '+880 15O1 330864'
  ];

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function pad(value, length) {
    var text = String(value);
    while (text.length < length) text = '0' + text;
    return text;
  }

  function money(value) {
    return value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function readBest() {
    try {
      var stored = parseInt(localStorage.getItem(BEST_KEY), 10);
      return isFinite(stored) && stored > 0 ? stored : 0;
    } catch (error) {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      localStorage.setItem(BEST_KEY, String(value));
    } catch (error) {}
  }

  /* ---------- round generators ---------- */

  function makeInvoice() {
    var subtotal = randInt(12, 88) * 100;
    var vat = subtotal / 20;
    var total = subtotal + vat;
    var labels = ['Subtotal', 'VAT · 5%', 'Total due'];
    var values = [subtotal, vat, total];
    var bad = randInt(0, 2);
    var delta = pick([10, 20, 30, 40, 50, 60, 75, 90, 120]);
    if (Math.random() < 0.5) delta = -delta;

    var actual = values[bad];
    var altered = actual + delta;
    if (altered < 0) altered = actual + Math.abs(delta);
    values[bad] = altered;

    return {
      kind: 'LEDGER · BDT',
      rule: 'CHECK: SUBTOTAL + VAT = TOTAL',
      rows: labels.map(function (label, index) {
        return { label: label, value: money(values[index]) };
      }),
      bad: bad,
      good: 'Correct. ' + labels[bad] + ' should be ' + money(actual) + '.',
      miss: 'Missed. ' + labels[bad] + ' is off by ' +
        money(Math.abs(altered - actual)) + ' — it should be ' + money(actual) + '.'
    };
  }

  function validDate() {
    return randInt(1988, 2003) + '-' +
      pad(randInt(1, 12), 2) + '-' +
      pad(randInt(1, 28), 2);
  }

  function validPhone() {
    var digits = '1' + pick(['3', '4', '5', '6', '7', '8', '9']) +
      pad(randInt(0, 99999999), 8);
    return '+880 ' + digits.slice(0, 4) + ' ' + digits.slice(4);
  }

  function makeKyc() {
    var rows = [
      { label: 'Date of birth', value: validDate() },
      { label: 'Email address', value: pick(VALID_EMAILS) },
      { label: 'Phone number', value: validPhone() }
    ];
    var bad = randInt(0, 2);
    var detail;

    if (bad === 0) {
      rows[0].value = pick(INVALID_DATES);
      detail = 'That date does not exist.';
    } else if (bad === 1) {
      rows[1].value = pick(INVALID_EMAILS);
      detail = 'That email address is malformed.';
    } else {
      rows[2].value = pick(INVALID_PHONES);
      detail = 'That phone number is malformed.';
    }

    return {
      kind: 'KYC · FORMAT',
      rule: 'CHECK: DATE · EMAIL · PHONE',
      rows: rows,
      bad: bad,
      good: 'Correct. ' + detail,
      miss: 'Missed. ' + detail
    };
  }

  function makeRound() {
    var kind = Math.random() < 0.5 ? 'invoice' : 'kyc';
    if (kind === lastKind) kind = kind === 'invoice' ? 'kyc' : 'invoice';
    lastKind = kind;
    return kind === 'invoice' ? makeInvoice() : makeKyc();
  }

  /* ---------- rendering ---------- */

  function renderRows(interactive) {
    els.rows.innerHTML = '';
    round.rows.forEach(function (row, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'auditor-row';
      button.disabled = !interactive;

      var num = document.createElement('span');
      num.className = 'auditor-row-num';
      num.textContent = String(index + 1);

      var label = document.createElement('span');
      label.className = 'auditor-row-label';
      label.textContent = row.label;

      var value = document.createElement('span');
      value.className = 'auditor-row-value';
      value.textContent = row.value;

      var mark = document.createElement('span');
      mark.className = 'auditor-row-state';
      mark.setAttribute('aria-hidden', 'true');

      button.appendChild(num);
      button.appendChild(label);
      button.appendChild(value);
      button.appendChild(mark);
      button.addEventListener('click', function () {
        choose(index);
      });
      els.rows.appendChild(button);
    });
  }

  function updateScore() {
    els.score.textContent = pad(score, 4);
  }

  function updateCombo() {
    els.combo.textContent = '×' + combo;
  }

  function updateBest() {
    els.best.textContent = pad(best, 4);
  }

  function updateTime() {
    var clamped = Math.max(0, Math.min(TOTAL, timeLeft));
    els.time.textContent = clamped.toFixed(1);
    els.bar.style.width = (clamped / TOTAL) * 100 + '%';
    root.classList.toggle('is-low', state === 'run' && clamped <= 10);
  }

  function bump(element) {
    element.classList.remove('is-bump');
    void element.offsetWidth;
    element.classList.add('is-bump');
  }

  function showDelta(text, bad) {
    els.delta.textContent = text;
    els.delta.classList.toggle('is-bad', !!bad);
    els.delta.classList.remove('show');
    void els.delta.offsetWidth;
    els.delta.classList.add('show');
  }

  function nextRound() {
    if (state !== 'run') return;
    locked = false;
    rounds += 1;
    round = makeRound();

    els.kind.textContent = round.kind;
    els.rule.textContent = round.rule;
    els.round.textContent = 'Round ' + pad(rounds, 2);
    els.doc.classList.remove('is-shake');
    root.classList.remove('is-resolved');
    els.status.classList.remove('is-good', 'is-bad');
    els.status.textContent = paused
      ? 'Paused — scroll back into the card to keep auditing.'
      : 'Which field breaks the rule?';
    els.delta.classList.remove('show', 'is-bad');
    renderRows(true);

    var active = document.activeElement;
    if (!active || active === document.body || root.contains(active)) {
      try {
        els.rows.focus({ preventScroll: true });
      } catch (error) {}
    }
  }

  /* ---------- timer ---------- */

  function loop(timestamp) {
    if (state !== 'run') return;
    if (!lastTs) lastTs = timestamp;
    var delta = Math.min((timestamp - lastTs) / 1000, 0.25);
    lastTs = timestamp;

    if (!paused && !locked) {
      timeLeft = Math.max(0, timeLeft - delta);
      updateTime();
      if (timeLeft <= 0) {
        end();
        return;
      }
    }

    rafId = requestAnimationFrame(loop);
  }

  function setPaused(next) {
    if (paused === next) return;
    paused = next;
    root.classList.toggle('is-paused', paused);
    if (state === 'run' && !locked) {
      els.status.textContent = paused
        ? 'Paused — scroll back into the card to keep auditing.'
        : 'Which field breaks the rule?';
      els.status.classList.remove('is-good', 'is-bad');
    }
  }

  function refreshPause() {
    setPaused(state === 'run' && (!inView || document.hidden));
  }

  /* ---------- game flow ---------- */

  function choose(index) {
    if (state !== 'run' || locked) return;
    locked = true;
    attempts += 1;
    root.classList.add('is-resolved');

    var rowEls = els.rows.querySelectorAll('.auditor-row');
    rowEls.forEach(function (element) {
      element.disabled = true;
    });

    var correct = index === round.bad;

    if (correct) {
      caught += 1;
      var points = 100 * combo;
      score += points;
      timeLeft = Math.min(TOTAL, timeLeft + BONUS);

      rowEls[index].classList.add('is-correct');
      els.status.textContent = round.good;
      els.status.classList.add('is-good');
      showDelta('+' + points, false);

      updateScore();
      bump(els.score);
      combo = Math.min(combo + 1, MAX_COMBO);
      updateCombo();
      bump(els.combo);
      updateTime();

      nextId = window.setTimeout(nextRound, 700);
    } else {
      combo = 1;
      updateCombo();
      timeLeft = Math.max(0, timeLeft - PENALTY);

      rowEls[index].classList.add('is-wrong');
      rowEls[round.bad].classList.add('is-truth');
      els.doc.classList.add('is-shake');
      els.status.textContent = round.miss;
      els.status.classList.add('is-bad');
      showDelta('−' + PENALTY + 's', true);
      updateTime();

      if (timeLeft <= 0) {
        nextId = window.setTimeout(end, 1000);
      } else {
        nextId = window.setTimeout(nextRound, 1200);
      }
    }
  }

  function start() {
    state = 'run';
    score = 0;
    combo = 1;
    rounds = 0;
    caught = 0;
    attempts = 0;
    timeLeft = TOTAL;
    locked = true;
    paused = false;
    lastTs = 0;

    if (nextId) {
      window.clearTimeout(nextId);
      nextId = 0;
    }

    updateScore();
    updateCombo();
    updateTime();
    root.classList.add('is-running');
    root.classList.remove('is-low', 'is-paused', 'is-resolved');

    els.overlay.hidden = true;
    els.doc.hidden = false;
    els.doc.inert = false;
    els.doc.classList.remove('is-shake');
    els.delta.classList.remove('show', 'is-bad');

    nextRound();
    refreshPause();

    if (!rafId) rafId = requestAnimationFrame(loop);

    try {
      els.rows.focus({ preventScroll: true });
    } catch (error) {}
  }

  function end() {
    if (state !== 'run') return;
    state = 'over';
    locked = true;
    paused = false;

    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (nextId) {
      window.clearTimeout(nextId);
      nextId = 0;
    }

    combo = 1;
    timeLeft = 0;
    updateTime();
    updateScore();
    updateCombo();

    var record = score > best;
    if (record) {
      best = score;
      saveBest(best);
    }
    updateBest();

    els.eyebrow.textContent = 'Audit complete';
    els.title.textContent = record && score > 0 ? 'New best record.' : "Time's up.";
    if (caught === 0) {
      els.copy.textContent = attempts > 0
        ? 'Not one anomaly caught. The paperwork won this round.'
        : 'The clock beat you before the first anomaly. Try again.';
    } else if (caught === attempts) {
      els.copy.textContent = 'Flawless audit — all ' + attempts + ' anomalies caught.';
    } else {
      els.copy.textContent = 'You caught ' + caught + ' of ' + attempts + ' anomalies. The paperwork survives — barely.';
    }
    els.rules.hidden = true;
    els.results.hidden = false;
    els.finalScore.textContent = pad(score, 4);
    els.caught.textContent = caught + ' / ' + attempts;
    els.finalBest.textContent = pad(best, 4);
    els.startLabel.textContent = 'Run it again';
    els.overlay.hidden = false;
    els.doc.hidden = true;
    els.doc.inert = true;
    root.classList.remove('is-running', 'is-low', 'is-paused', 'is-resolved');

    window.requestAnimationFrame(function () {
      try {
        els.startBtn.focus({ preventScroll: true });
        els.startBtn.scrollIntoView({ block: 'nearest' });
      } catch (error) {}
    });
  }

  function showIntro() {
    state = 'idle';
    locked = true;
    timeLeft = TOTAL;
    round = makeInvoice();

    els.kind.textContent = round.kind;
    els.rule.textContent = round.rule;
    els.round.textContent = 'Round 00';
    els.status.textContent = 'Press start to begin the audit.';
    els.status.classList.remove('is-good', 'is-bad');
    els.delta.classList.remove('show', 'is-bad');
    renderRows(false);

    els.eyebrow.textContent = 'Audit drill · 01';
    els.title.textContent = 'The auditor.';
    els.copy.textContent = 'Three fields. One has been tampered with. Read the check rule, then click the value that breaks it.';
    els.rules.hidden = false;
    els.results.hidden = true;
    els.startLabel.textContent = 'Start audit';
    els.overlay.hidden = false;
    els.doc.hidden = true;
    els.doc.inert = true;

    updateBest();
    updateTime();
  }

  /* ---------- wiring ---------- */

  els.startBtn.addEventListener('click', start);

  document.addEventListener('keydown', function (event) {
    if (state !== 'run' || locked || paused) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key < '1' || event.key > '3') return;
    var index = Number(event.key) - 1;
    if (!round || index >= round.rows.length) return;
    event.preventDefault();
    choose(index);
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      refreshPause();
    }, { threshold: 0.2 }).observe(root);
  } else {
    inView = true;
  }

  document.addEventListener('visibilitychange', refreshPause);

  showIntro();
})();
