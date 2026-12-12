/* Tradução localizada do site (quiz + oferta).
 * - Descobre o idioma: ?lang=xx > escolha do visitante > país pelo IP > idioma do navegador.
 * - Troca os textos ingleses por textos escritos à mão (i18n/<idioma>.js), nunca tradução automática.
 * - Não mexe na lógica do site: só no texto exibido (valores de formulário continuam em inglês).
 */
(function () {
  'use strict';
  var SUP = ['en', 'pt', 'es', 'fr', 'de', 'it'];
  var NAMES = { en: 'English', pt: 'Português', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano' };
  var K_USER = 'tinaLangUser', K_GEO = 'tinaGeo';
  var GEO_URL = 'https://api.country.is/';
  var GEO_TTL = 7 * 864e5;

  var COUNTRY = {};
  function put(lang, list) { list.split(' ').forEach(function (c) { COUNTRY[c] = lang; }); }
  put('pt', 'BR PT AO MZ CV GW ST TL');
  put('es', 'ES MX AR CO CL PE VE EC GT CU BO DO HN PY SV NI CR PA UY PR GQ');
  put('fr', 'FR MC SN CI ML BF NE TG BJ CG CD GA DJ MG HT LU');
  put('de', 'DE AT LI');
  put('it', 'IT SM VA');
  var AMBIGUOUS = { CH: 'de', BE: 'fr', CA: 'en' }; // decide pelo navegador, com padrão

  var cur = 'en';
  var st = document.createElement('style');
  st.textContent = 'html.i18n-wait #root{visibility:hidden}';
  (document.head || document.documentElement).appendChild(st);
  function wait(on) { document.documentElement.classList[on ? 'add' : 'remove']('i18n-wait'); }
  var data = {};      // lang -> compiled dictionary
  var loading = {};
  var origText = new WeakMap(); // text node -> {en, set}
  var origAttr = new WeakMap(); // element -> {attr: {en,set}}

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function fromBrowser() {
    var list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']);
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i]).toLowerCase().slice(0, 2);
      if (SUP.indexOf(l) >= 0) return l;
    }
    return 'en';
  }
  function fromCountry(c) {
    if (!c) return null;
    c = c.toUpperCase();
    if (COUNTRY[c]) return COUNTRY[c];
    if (AMBIGUOUS[c]) { var b = fromBrowser(); return b !== 'en' ? b : AMBIGUOUS[c]; }
    return 'en';
  }

  /* ---------- dicionário ---------- */
  var GENDER_TOK = ['he', 'him', 'his', 'He', 'His', 'man', 'men'];
  var FEMALE = { she: 1, her: 1, She: 1, Her: 1, woman: 1, women: 1 };
  var TOKEN_RE = /\{(he|him|his|He|His|man|men|Name|name|Sign|\*)\}/g;
  var SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  var GROUP = {
    he: '(he|she)', him: '(him|her)', his: '(his|her)', He: '(He|She)', His: '(His|Her)',
    man: '(man|woman)', men: '(men|women)', Name: '(.+?)', name: '(.+?)', Sign: '(' + SIGNS.join('|') + ')', '*': '(.+?)'
  };
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }
  function norm(s) { return s.replace(/[\u2019\u2018]/g, "'").replace(/\s+/g, ' ').trim(); }

  function compile(lang, D) {
    var c = { D: D, exact: {}, pats: [], lower: {} };
    var S = D.s || {};
    Object.keys(S).forEach(function (k) {
      var key = norm(k);
      if (!/\{(he|him|his|He|His|man|men|Name|name|Sign|\*)\}/.test(key)) {
        c.exact[key] = S[k];
        return;
      }
      var toks = [], re = '', last = 0, m;
      TOKEN_RE.lastIndex = 0;
      while ((m = TOKEN_RE.exec(key))) {
        re += esc(key.slice(last, m.index)) + GROUP[m[1]];
        toks.push(m[1]);
        last = m.index + m[0].length;
      }
      re += esc(key.slice(last));
      c.pats.push({ re: new RegExp('^' + re + '$'), toks: toks, v: S[k], len: key.length });
    });
    Object.keys(D.signs || {}).forEach(function (k) { if (!c.exact.hasOwnProperty(k)) c.exact[k] = D.signs[k]; });
    c.pats.sort(function (a, b) { return b.len - a.len; });
    Object.keys(c.exact).forEach(function (k) { c.lower[k.toLowerCase()] = c.exact[k]; });
    return c;
  }

  function cap1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function render(v, toks, caps, c) {
    var g = 'm', i, name = null, wild = [];
    for (i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (GENDER_TOK.indexOf(t) >= 0 && g === 'm' && FEMALE[caps[i]]) g = 'f';
      if ((t === 'Name' || t === 'name') && name === null) name = caps[i];
      if (t === '*') wild.push(caps[i]);
    }
    var out = typeof v === 'function' ? v(g, caps, name) : (v && typeof v === 'object' ? v[g] : v);
    var wi = 0;
    out = out.replace(/\{(he|him|his|He|His|man|men|Name|name|Sign|\*\d?)\}/g, function (all, tk) {
      if (GENDER_TOK.indexOf(tk) >= 0) { var row = c.D.G && c.D.G[tk]; return row ? row[g === 'f' ? 1 : 0] : all; }
      if (tk === 'Name' || tk === 'name') return name === null ? '' : name;
      if (tk === 'Sign') { var sg = caps[toks.indexOf('Sign')]; return (c.D.signs && c.D.signs[sg]) || sg; }
      var idx = tk.length > 1 ? parseInt(tk.charAt(1), 10) - 1 : wi++;
      var w = wild[idx] || '';
      var tw = translate(w, true);
      return tw === null ? w : tw;
    });
    out = out.replace(/‹([^|›]*)\|([^›]*)›/g, function (a, m, f) { return g === 'f' ? f : m; });
    return out;
  }

  /* divide listas "a, b and c" respeitando parênteses */
  function splitDepth0(s, sep) {
    var parts = [], depth = 0, buf = '', i;
    for (i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (depth === 0 && s.substr(i, sep.length) === sep) { parts.push(buf); buf = ''; i += sep.length - 1; continue; }
      buf += ch;
    }
    parts.push(buf);
    return parts;
  }
  function splitList(s) {
    var parts = splitDepth0(s, ', ');
    var last = splitDepth0(parts[parts.length - 1], ' and ');
    parts.pop();
    if (last.length > 1) { // junta tudo depois do primeiro " and " para o caso de itens com "and" interno
      parts.push(last[0]); parts.push(last.slice(1).join(' and '));
    } else parts.push(last[0]);
    return parts;
  }

  function lookup(c, text) {
    if (c.exact.hasOwnProperty(text)) return c.exact[text];
    for (var i = 0; i < c.pats.length; i++) {
      var p = c.pats[i], m = p.re.exec(text);
      if (m) return render(p.v, p.toks, m.slice(1), c);
    }
    return null;
  }

  var FACE_RE = /^(A woman|A man)( under 30|, 60 or older| at the age your birth date points to| in (?:his|her) (\d0s))?, with (the features that come through to me|(.+) features)\.$/;
  var LIST_KEYS = [
    [/^(.+) in (?:his|her) eyes$/, 'eyes'],
    [/^My reading draws on what you told me, such as (.+)\.$/, 'reading']
  ];

  function translateCore(text, inner) {
    var c = data[cur];
    if (!c) return null;
    var r = lookup(c, text);
    if (r !== null) return r;
    var fn = c.D.fn || {};
    var m;
    if (fn.face && (m = FACE_RE.exec(text))) {
      var look = null, custom = false;
      if (m[5]) { look = lookup(c, m[5] + ' features'); if (look === null) { look = m[5]; custom = true; } }
      var kind = m[2] ? (m[3] ? 'decade' : (/under/.test(m[2]) ? 'under30' : (/60/.test(m[2]) ? '60plus' : 'birth'))) : 'none';
      return fn.face(m[1] === 'A woman' ? 'f' : 'm', kind, m[3], look, custom);
    }
    if (fn.list) {
      for (var i = 0; i < LIST_KEYS.length; i++) {
        if ((m = LIST_KEYS[i][0].exec(text))) {
          var items = splitList(m[1]).map(function (it) {
            var t = translateCore(it, true);
            if (t === null && it.charAt(0) === it.charAt(0).toUpperCase()) {
              var lo = lookup(c, it.charAt(0).toLowerCase() + it.slice(1));
              if (lo !== null) t = lo;
            }
            return t === null ? it : t;
          });
          var joined = fn.list(items);
          if (LIST_KEYS[i][1] === 'eyes') return fn.eyes(joined, FEMALE[/in (his|her) eyes/.exec(text)[1]] ? 'f' : 'm');
          return fn.reading(joined);
        }
      }
    }
    // mesma frase com a primeira letra em caixa diferente
    if (text && c.lower[text.toLowerCase()] !== undefined) {
      var lv = c.lower[text.toLowerCase()];
      if (typeof lv === 'string') {
        var up = text.charAt(0) !== text.charAt(0).toLowerCase();
        return up ? cap1(lv) : lv.charAt(0).toLowerCase() + lv.slice(1);
      }
    }
    // frase composta: "a woman, under 30, ..." ou "A woman · under 30 · ..."
    if (/ · |, /.test(text)) {
      var bits = text.split(/( · |, )/), any = false;
      var outb = bits.map(function (b, ix) {
        if (ix % 2) return b;
        var t = translateCore(b, true);
        if (t === null) return b;
        any = true; return t;
      });
      if (any) return outb.join('');
    }
    return null;
  }

  function translate(raw, inner) {
    if (!raw) return null;
    var lead = /^\s*/.exec(raw)[0], trail = /\s*$/.exec(raw)[0];
    var text = norm(raw);
    if (!text || !/[A-Za-z]/.test(text)) return null;
    var res = translateCore(text, inner);
    if (res === null) {
      // ignora símbolos/emoji no começo e no fim (✦ ✕ ✓ 🤍 …)
      var m = /^([^A-Za-z0-9{"'“‘(]*)(.*?)([^A-Za-z0-9.!?…)"'”’]*)$/.exec(text);
      if (m && m[2] && (m[1] || m[3])) {
        var r2 = translateCore(m[2], inner);
        if (r2 !== null) res = m[1] + r2 + m[3];
      }
    }
    if (res === null) return null;
    return lead + res + trail;
  }

  /* ---------- aplicação no DOM ---------- */
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1 };
  var ATTRS = ['placeholder', 'alt', 'title', 'aria-label'];

  function doText(node) {
    var p = node.parentNode;
    if (!p || SKIP[p.nodeName] || (p.closest && p.closest('#tina-lang-switch'))) return;
    var rec = origText.get(node), val = node.nodeValue;
    if (!rec || val !== rec.set) rec = { en: val, set: val }; // texto novo (React atualizou)
    var out = cur === 'en' ? null : translate(rec.en);
    var next = out === null ? rec.en : out;
    rec.set = next;
    origText.set(node, rec);
    if (node.nodeValue !== next) node.nodeValue = next;
  }
  function doAttrs(el) {
    if (!el.getAttribute || (el.closest && el.closest('#tina-lang-switch'))) return;
    var map = origAttr.get(el) || {};
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var val = el.getAttribute(a), rec = map[a];
      if (!rec || val !== rec.set) rec = { en: val, set: val };
      var out = cur === 'en' ? null : translate(rec.en);
      var next = out === null ? rec.en : out;
      rec.set = next; map[a] = rec;
      if (val !== next) el.setAttribute(a, next);
    });
    origAttr.set(el, map);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    if (SKIP[root.nodeName]) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    var n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else if (!SKIP[n.nodeName]) doAttrs(n);
    }
  }

  var pending = null;
  function schedule(nodes) {
    if (!pending) {
      pending = [];
      // microtarefa: roda antes da próxima pintura, então não aparece inglês piscando
      Promise.resolve().then(function () {
        var list = pending; pending = null;
        obs && obs.disconnect();
        list.forEach(function (n) { walk(n); });
        document.title = titleFor();
        start();
        wait(false);
      });
    }
    nodes.forEach(function (n) { pending.push(n); });
  }
  var obs = null, titleEn = null;
  function titleFor() {
    if (titleEn === null || document.title !== titleEn.set) titleEn = { en: document.title, set: document.title };
    var out = cur === 'en' ? null : translate(titleEn.en);
    titleEn.set = out === null ? titleEn.en : out;
    return titleEn.set;
  }
  function start() {
    if (!obs) {
      obs = new MutationObserver(function (muts) {
        var nodes = [];
        muts.forEach(function (m) {
          if (m.type === 'childList') m.addedNodes.forEach(function (n) { nodes.push(n); });
          else if (m.type === 'characterData') nodes.push(m.target);
          else if (m.type === 'attributes') nodes.push(m.target);
        });
        if (nodes.length) schedule(nodes);
      });
    }
    obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  function apply() {
    document.documentElement.lang = cur === 'en' ? 'en' : cur;
    schedule([document.documentElement]);
  }

  /* ---------- carregar idioma ---------- */
  window.__i18nRegister = function (lang, D) {
    data[lang] = compile(lang, D);
    if (lang === cur) apply();
  };
  function ensure(lang, cb) {
    if (lang === 'en' || data[lang]) { cb && cb(); return; }
    if (loading[lang]) return;
    loading[lang] = true;
    var s = document.createElement('script');
    s.src = '/i18n/' + lang + '.js';
    s.onload = function () { cb && cb(); };
    s.onerror = function () { loading[lang] = false; wait(false); };
    document.head.appendChild(s);
  }
  function setLang(lang, userChoice) {
    if (SUP.indexOf(lang) < 0) lang = 'en';
    if (userChoice) store(K_USER, lang);
    cur = lang;
    updateSwitch();
    if (lang === 'en') { apply(); return; }
    if (!data[lang]) { wait(true); setTimeout(function () { wait(false); }, 2500); }
    ensure(lang, apply);
  }

  function updateSwitch() {}

  /* ---------- decisão do idioma ---------- */
  function init() {
    var q = /[?&]lang=([a-z]{2})/i.exec(location.search);
    if (q && SUP.indexOf(q[1].toLowerCase()) >= 0) { setLang(q[1].toLowerCase(), true); return; }
    var chosen = load(K_USER);
    if (chosen && SUP.indexOf(chosen) >= 0) { setLang(chosen, false); return; }

    var geo = null;
    try { geo = JSON.parse(load(K_GEO) || 'null'); } catch (e) {}
    if (geo && geo.c && Date.now() - geo.t < GEO_TTL) { setLang(fromCountry(geo.c), false); return; }

    setLang(fromBrowser(), false); // imediato; o IP pode corrigir em seguida
    try {
      var ctl = window.AbortController ? new AbortController() : null;
      var to = setTimeout(function () { ctl && ctl.abort(); }, 3000);
      fetch(GEO_URL, ctl ? { signal: ctl.signal, cache: 'no-store' } : { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          clearTimeout(to);
          if (!j || !j.country) return;
          store(K_GEO, JSON.stringify({ c: j.country, t: Date.now() }));
          if (!load(K_USER)) setLang(fromCountry(j.country), false);
        })
        .catch(function () {});
    } catch (e) {}
  }

  init();
  function missing() {
    var out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      var p = n.parentNode;
      if (!p || SKIP[p.nodeName] || p.closest('#tina-lang-switch')) continue;
      var rec = origText.get(n), en = rec ? rec.en : n.nodeValue;
      if (!/[A-Za-z]{3,}/.test(en)) continue;
      if (cur !== 'en' && translate(en) === null && out.indexOf(norm(en)) < 0) out.push(norm(en));
    }
    return out;
  }
  window.__i18n = { set: function (l) { setLang(l, true); }, get: function () { return cur; }, missing: missing, refresh: function (n) { if (cur !== "en") walk(n || document.getElementById("root")); } };
})();
