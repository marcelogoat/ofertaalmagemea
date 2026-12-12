/* Camada de interação do quiz (transições, feedback ao responder, análise animada).
   Só mexe no visual; o fluxo e as respostas continuam sendo do app. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. feedback ao escolher uma resposta ---------- */
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest && ev.target.closest('#root button');
    if (!btn) return;
    var list = btn.parentElement;
    if (!list || !list.classList.contains('flex-col') || list.children.length < 2) return;
    if (btn.hasAttribute('data-testid') && /continue|face-|cta|start|back/i.test(btn.getAttribute('data-testid'))) return;
    var multi = !!document.querySelector('[data-testid="button-quiz-continue"]');
    btn.classList.remove('fx-picked'); void btn.offsetWidth; btn.classList.add('fx-picked');
    if (multi) return; // múltipla escolha: só o brilho, sem apagar as outras
    Array.prototype.forEach.call(list.children, function (b) { if (b !== btn) b.classList.add('fx-dim'); });
  }, true);

  /* ---------- 2. transição entre perguntas ---------- */
  var lastSig = '';
  function stepEnter() {
    var title = document.querySelector('[data-testid="quiz-title"]');
    var sig = title ? title.textContent : '';
    if (!title || sig === lastSig) return;
    lastSig = sig;
    var box = title.parentElement; if (!box) return;
    // limpa marcas da pergunta anterior
    box.querySelectorAll('.fx-dim,.fx-picked').forEach(function (n) { n.classList.remove('fx-dim', 'fx-picked'); });
    if (reduce || !box.animate) return;
    box.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
    var opts = box.querySelectorAll('button');
    Array.prototype.forEach.call(opts, function (b, i) {
      b.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
        { duration: 340, delay: 90 + i * 55, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
  }

  /* ---------- 3. tela de análise (loader) ---------- */
  var STEPS = [
    'Reading everything you told me',
    'Tracing the shape of the face',
    'Noticing the small details',
    'Feeling what you described',
    'Drawing the first lines'
  ];
  function analysis() {
    var pctEl = document.querySelector('[data-testid="text-quiz-loader-pct"]');
    var panel = document.getElementById('fx-analysis');
    if (!pctEl) { if (panel) panel.remove(); return; }
    var bar = pctEl.parentElement, wrap = bar && bar.parentElement;
    if (!wrap) return;
    if (!panel) {
      if (!bar.querySelector('.fx-bar-shine')) { var sh = document.createElement('div'); sh.className = 'fx-bar-shine'; bar.appendChild(sh); }
      var orb = wrap.querySelector('svg, canvas, img'); if (orb && orb.parentElement) orb.parentElement.classList.add('fx-orb');
      panel = document.createElement('div'); panel.id = 'fx-analysis';
      var st = document.createElement('div'); st.className = 'fx-status'; panel.appendChild(st);
      STEPS.forEach(function (t) {
        var r = document.createElement('div'); r.className = 'fx-row';
        r.innerHTML = '<span class="fx-ico"></span><span class="fx-txt"></span>';
        r.lastChild.textContent = t; panel.appendChild(r);
      });
      wrap.appendChild(panel);
    }
    var pct = parseInt(pctEl.textContent, 10) || 0;
    var rows = panel.querySelectorAll('.fx-row');
    var cur = Math.min(STEPS.length - 1, Math.floor(pct / (100 / STEPS.length)));
    Array.prototype.forEach.call(rows, function (r, i) {
      var done = i < cur || pct >= 100, active = i === cur && pct < 100;
      r.classList.toggle('fx-done', done);
      r.classList.toggle('fx-active', active);
    });
    var status = panel.querySelector('.fx-status');
    var msg = 'Looking closely at your answers';
    if (status.getAttribute('data-k') !== msg) {
      status.setAttribute('data-k', msg); status.innerHTML = '<span></span>'; status.firstChild.textContent = msg;
    }
  }


  /* ---------- 4. tela "Preparando tudo" ---------- */
  var SAVE_MSGS = ['Saving everything you told me', 'Reading what your sign says', 'Fixing the face in my mind', 'Almost ready for you', 'All set'];
  var lastDone = -1;
  function saving() {
    var rowsEl = document.querySelector('[data-testid="quiz-saving-rows"]');
    var panel = document.getElementById('fx-save');
    if (!rowsEl) { if (panel) panel.remove(); lastDone = -1; return; }
    if (!panel) {
      panel = document.createElement('div'); panel.id = 'fx-save';
      panel.innerHTML = '<div class="fx-track"><div class="fx-fill"></div></div><div class="fx-msg"></div>';
      rowsEl.parentElement.insertBefore(panel, rowsEl);
      var img = rowsEl.parentElement.querySelector('img'); if (img) img.classList.add('fx-orb');
    }
    var rows = Array.prototype.slice.call(rowsEl.children);
    var done = rows.filter(function (r) { return r.style.opacity === '1'; }).length;
    var fill = panel.querySelector('.fx-fill');
    fill.style.width = Math.min(100, Math.max(6, (done + 0.55) / rows.length * 100)) + '%';
    if (done >= rows.length) fill.style.width = '100%';
    rows.forEach(function (r, i) { r.classList.toggle('fx-now', i === done); });
    if (done !== lastDone) {
      if (done > 0 && rows[done - 1]) { rows[done - 1].classList.remove('fx-just'); void rows[done - 1].offsetWidth; rows[done - 1].classList.add('fx-just'); }
      lastDone = done;
      var m = panel.querySelector('.fx-msg'); m.innerHTML = '<span></span>';
      m.firstChild.textContent = SAVE_MSGS[Math.min(done, SAVE_MSGS.length - 1)];
      if (done < rows.length) { var d = document.createElement('i'); d.className = 'fx-dots'; d.style.fontStyle = 'normal'; m.appendChild(d); }
    }
  }

  function tr(n) { if (window.__i18n && window.__i18n.refresh) window.__i18n.refresh(n); }
  var queued = false;
  function run() { queued = false; stepEnter(); analysis(); saving(); tr(document.getElementById('fx-save')); tr(document.getElementById('fx-analysis')); }
  function schedule() { if (!queued) { queued = true; Promise.resolve().then(run); } }
  function start() {
    var root = document.getElementById('root'); if (!root) return;
    new MutationObserver(schedule).observe(root, { childList: true, subtree: true, characterData: true });
    schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
