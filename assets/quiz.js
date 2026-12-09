// 刷题模式：一次一题；可标把握度或点「不会」；记录与复习队列见 study.js
(function () {
  var D = window.QUIZ, St = window.Study;
  var root = document.body.dataset.root || './';
  var S = St.load();
  var byPaper = {}; D.papers.forEach(function (p) { byPaper[p.pid] = p; });
  var cardTitle = {}; D.qs.forEach(function (q) { cardTitle[q.c] = q.ct; });
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var $ = function (id) { return document.getElementById(id); };
  var scopeSel = $('scope'), statusSel = $('status'), shuf = $('shuffle'), box = $('quiz');

  // ---------- 范围与状态筛选 ----------
  function opt(parent, v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; parent.appendChild(o); return o; }
  function group(label, items) { var g = document.createElement('optgroup'); g.label = label; items.forEach(function (i) { opt(g, i[0], i[1]); }); scopeSel.appendChild(g); }
  opt(scopeSel, 'all', '全部 ' + D.qs.length + ' 题');
  group('按场次', D.papers.map(function (p) { return ['paper:' + p.pid, p.name]; }));
  group('按分类', D.cats.map(function (c) { return ['cat:' + c, c]; }));
  [['any', '全部状态'], ['todo', '没做过'], ['review', '待复习（错 / 侥幸 / 不会）'], ['wrong', '答错'], ['lucky', '侥幸对'], ['skip', '不会'], ['mastered', '已掌握']]
    .forEach(function (x) { opt(statusSel, x[0], x[1]); });

  function applyHash() {
    // 支持 #paper=P52、#cat=概率统计、#card=roc-auc、#status=review，可用 & 组合
    var h = decodeURIComponent(location.hash.slice(1));
    if (!h) return;
    var P = {};
    h.split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) P[kv.slice(0, i)] = kv.slice(i + 1); });
    var scope = null;
    if (P.paper && byPaper[P.paper]) scope = 'paper:' + P.paper;
    else if (P.cat && D.cats.indexOf(P.cat) >= 0) scope = 'cat:' + P.cat;
    else if (P.card && cardTitle[P.card]) scope = 'card:' + P.card;
    if (scope || P.status) { S.scope = scope || 'all'; S.status = P.status || 'any'; }
  }
  function syncSelects() {
    if (S.scope.indexOf('card:') === 0 && !scopeSel.querySelector('option[value="' + S.scope + '"]')) {
      var c = S.scope.slice(5);
      opt(scopeSel, S.scope, '知识卡：' + (cardTitle[c] || c));
    }
    scopeSel.value = S.scope; if (scopeSel.value !== S.scope) { S.scope = 'all'; scopeSel.value = 'all'; }
    statusSel.value = S.status; if (statusSel.value !== S.status) { S.status = 'any'; statusSel.value = 'any'; }
  }
  applyHash();
  syncSelects();
  shuf.checked = !!S.shuffle;

  var list = [], pos = 0;
  var session = {}; // 本次打开页面后作答过的题：key -> {pick, conf, r}
  var picked = [], conf = 'sure';

  function inScope(q, sc) {
    if (sc === 'all') return true;
    if (sc.indexOf('paper:') === 0) return q.p === sc.slice(6);
    if (sc.indexOf('cat:') === 0) return q.cat === sc.slice(4);
    if (sc.indexOf('card:') === 0) return q.c === sc.slice(5);
    return true;
  }
  function inStatus(q, f) {
    if (f === 'any') return true;
    var st = St.status(S, q.k);
    if (f === 'review') return St.needsReview(st);
    return st === f;
  }
  function rangeKey() { return S.scope + '|' + S.status + (S.shuffle ? '|s' : ''); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function load(reorder) {
    S.scope = scopeSel.value; S.status = statusSel.value; S.shuffle = shuf.checked;
    var base = D.qs.filter(function (q) { return inScope(q, S.scope) && inStatus(q, S.status); });
    var rk = rangeKey();
    if (S.shuffle) {
      var set = {}; base.forEach(function (q) { set[q.k] = q; });
      var keys = S.order[rk];
      if (reorder || !keys || keys.length !== base.length || keys.some(function (k) { return !set[k]; })) {
        keys = shuffle(base).map(function (q) { return q.k; });
        S.order = {}; S.order[rk] = keys;
      }
      list = keys.map(function (k) { return set[k]; });
    } else list = base;
    // 按状态筛选时列表会随作答变化，从头开始；否则接着上次位置
    pos = S.status === 'any' ? Math.min(S.pos[rk] || 0, Math.max(0, list.length - 1)) : 0;
    St.save(S);
    show();
  }

  // ---------- 顶部：今日与连续天数 ----------
  function header() {
    var t = St.today(S), g = S.goal || 20, sk = St.streak(S);
    var pct = Math.min(100, Math.round(t * 100 / g));
    $('daily').innerHTML = '<span class="ring" style="--p:' + pct + '"><b>' + t + '</b></span><span>今日 ' + t + ' / ' + g + ' 题'
      + (t >= g ? ' · 目标达成' : '') + '</span><span class="streak" title="连续学习天数">🔥 连续 ' + sk + ' 天</span>';
    var done = list.filter(function (q) { return St.status(S, q.k) !== 'todo'; }).length;
    $('range-info').textContent = '这组 ' + list.length + ' 题，做过 ' + done + ' 题';
  }

  // ---------- 一道题 ----------
  function show() {
    header();
    if (!list.length) {
      box.innerHTML = '<div class="qz-empty"><p class="big">这个范围里没有题。</p><p class="muted">'
        + (S.status === 'review' ? '待复习队列是空的，可以去做新题。' : '换个范围或状态试试。') + '</p></div>';
      return;
    }
    var q = list[pos];
    S.pos[rangeKey()] = pos; St.save(S);
    var p = byPaper[q.p], done = session[q.k], l = St.last(S, q.k), st = St.status(S, q.k);
    picked = done ? done.pick.split('') : [];
    conf = 'sure';
    var flags = (q.d ? '<span class="flag flag-dispute">有争议</span>' : '') + (q.md ? '<span class="flag flag-medium">中等把握</span>' : '');
    var lastChip = !done && l ? '<span class="my-status st-' + st + '">上次 ' + St.ago(l.t) + '：' + (l.p || '没选') + ' · ' + St.LABEL[st] + '</span>' : '';
    var pct = Math.round((pos + 1) * 100 / list.length);
    var h = '<div class="qz-progress"><div class="bar"><i style="width:' + pct + '%"></i></div><span>' + (pos + 1) + ' / ' + list.length + '</span></div>'
      + '<article class="qz-card' + (q.d ? ' is-dispute' : '') + '">'
      + '<div class="qz-meta"><span>' + p.name + ' · 第 ' + q.i + ' 题</span><span class="q-type">' + (q.m ? '多选' : '单选') + ' · ' + q.sc + ' 分</span>' + flags + lastChip + '</div>'
      + '<div class="qz-stem">' + q.st + '</div>'
      + (q.m ? '<p class="qz-tip">多选题：选出所有正确项</p>' : '')
      + '<div class="qz-opts">';
    q.op.forEach(function (o, i) {
      var L = String.fromCharCode(65 + i), v = q.v[i];
      h += '<button type="button" class="qz-opt" data-l="' + L + '"><kbd>' + L + '</kbd><span class="qz-opt-body"><span class="opt-text">' + o + '</span>'
        + (v ? '<span class="verdict ' + (v[0] ? 'v-ok' : 'v-bad') + '"><b>' + (v[0] ? '正确' : '错误') + '</b>　' + v[1] + '</span>' : '') + '</span></button>';
    });
    h += '</div>'
      + '<div class="qz-ask"><div class="qz-conf" role="radiogroup" aria-label="把握度"><span class="lbl">把握</span>'
      + [['sure', '确定', '1'], ['unsure', '不太确定', '2'], ['guess', '蒙的', '3']].map(function (c) {
        return '<button type="button" role="radio" data-c="' + c[0] + '" aria-checked="' + (c[0] === 'sure') + '"><kbd>' + c[2] + '</kbd>' + c[1] + '</button>';
      }).join('') + '</div>'
      + '<div class="qz-actions"><button type="button" class="btn-ghost" id="skip"><kbd>0</kbd>不会，直接看解析</button>'
      + '<button type="button" class="btn" id="submit">提交 <kbd>Enter</kbd></button></div></div>'
      + '<div id="after"></div>'
      + '<div class="qz-nav"><button type="button" class="btn-text" id="prev"' + (pos ? '' : ' disabled') + '>← 上一题</button>'
      + '<span class="muted keys">键盘：字母选项 · 1/2/3 把握 · 0 不会 · Enter 提交 · ←→ 翻题</span>'
      + '<button type="button" class="btn-text" id="next"' + (pos < list.length - 1 ? '' : ' disabled') + '>下一题 →</button></div>'
      + '</article>';
    if (list.length <= 80) {
      h += '<div class="dots" aria-label="题目导航">' + list.map(function (x, i) {
        return '<button type="button" data-i="' + i + '" class="st-' + St.status(S, x.k) + (i === pos ? ' cur' : '') + '" title="' + St.LABEL[St.status(S, x.k)] + '">' + (i + 1) + '</button>';
      }).join('') + '</div>';
    } else {
      h += '<div class="qz-jump"><label>跳到第 <input type="number" id="jump" min="1" max="' + list.length + '" value="' + (pos + 1) + '"> 题</label></div>';
    }
    box.innerHTML = h;
    box.className = 'quiz' + (done ? ' done' : '');

    box.querySelectorAll('.qz-opt').forEach(function (b) { b.onclick = function () { pick(b.dataset.l); }; });
    box.querySelectorAll('.qz-conf button').forEach(function (b) { b.onclick = function () { setConf(b.dataset.c); }; });
    $('submit').onclick = function () { if (box.classList.contains('done')) next(); else submit(false); };
    $('skip').onclick = function () { if (!box.classList.contains('done')) submit(true); };
    $('prev').onclick = prev; $('next').onclick = next;
    box.querySelectorAll('.dots button').forEach(function (b) { b.onclick = function () { pos = +b.dataset.i; show(); }; });
    var j = $('jump'); if (j) j.onchange = function () { pos = Math.max(1, Math.min(list.length, +j.value || 1)) - 1; show(); };
    mark();
    if (done) reveal(q, done.r, false);
  }

  function pick(L) {
    if (box.classList.contains('done')) return;
    var q = list[pos];
    if (q.m) { var i = picked.indexOf(L); if (i >= 0) picked.splice(i, 1); else picked.push(L); } else picked = [L];
    mark();
  }
  function setConf(c) {
    if (box.classList.contains('done')) return;
    conf = c;
    box.querySelectorAll('.qz-conf button').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.c === c); });
  }
  function mark() { box.querySelectorAll('.qz-opt').forEach(function (b) { b.classList.toggle('picked', picked.indexOf(b.dataset.l) >= 0); b.setAttribute('aria-pressed', picked.indexOf(b.dataset.l) >= 0); }); }

  function submit(skip) {
    var q = list[pos];
    if (!skip && !picked.length) { toast('先选一个选项，或者点「不会」'); return; }
    var before = St.status(S, q.k);
    var p2 = skip ? '' : picked.slice().sort().join('');
    var todayBefore = St.today(S);
    var r = St.record(S, q.k, p2, skip ? 'none' : conf, q.a);
    session[q.k] = { pick: p2, r: r };
    picked = skip ? [] : picked;
    box.classList.add('done');
    reveal(q, r, true, before);
    header();
    var dot = box.querySelector('.dots button.cur'); if (dot) dot.className = 'st-' + St.status(S, q.k) + ' cur';
    var g = S.goal || 20;
    if (todayBefore < g && St.today(S) >= g) celebrate('今日目标 ' + g + ' 题达成！');
    if (pos === list.length - 1) finishGroup();
  }

  var MSG = {
    ok: ['答对了，而且很确定', 'res-ok'],
    lucky: ['答对了，不过这题算侥幸，建议看一遍解析', 'res-lucky'],
    wrong: ['答错了', 'res-wrong'],
    skip: ['没关系，先把解析看懂，下次再来', 'res-skip'],
  };
  function reveal(q, r, fresh, before) {
    var mine = session[q.k].pick;
    box.querySelectorAll('.qz-opt').forEach(function (b) {
      var L = b.dataset.l, right = q.a.indexOf(L) >= 0, sel = mine.indexOf(L) >= 0;
      b.classList.remove('picked');
      b.classList.toggle('res-right', right);
      b.classList.toggle('res-miss', sel && !right);
      b.classList.toggle('res-mine', sel);
      b.disabled = true;
    });
    var st = St.status(S, q.k);
    var m = MSG[r];
    var extra = r === 'wrong' ? '。你选 ' + mine + '，参考答案 ' + q.a : r === 'skip' ? '。参考答案 ' + q.a : '';
    var mastered = fresh && st === 'mastered' && before && before !== 'mastered' && before !== 'todo' ? '<span class="badge-mastered">这题已掌握</span>' : '';
    var expand = r !== 'ok';
    var h = '<div class="qz-result ' + m[1] + (fresh && !reduceMotion ? ' pop' : '') + '"><b>' + m[0] + extra + '</b>' + mastered + '</div>'
      + (q.o ? '<p class="qz-point"><span class="lbl">考点</span>' + q.o + '</p>' : '')
      + (q.d ? '<div class="dispute"><b>争议说明</b>' + q.d + '</div>' : '')
      + (q.md && !q.d ? '<div class="dispute dispute-medium"><b>中等把握</b>这道题的参考答案把握一般，请结合知识卡自己判断。</div>' : '')
      + '<div class="qz-more"><button type="button" class="btn-text" id="toggle-v">' + (expand ? '收起逐选项解析' : '展开逐选项解析') + '</button>'
      + '<a href="' + root + 'q1/cards/' + q.c + '.html">知识卡：' + q.ct + '</a>'
      + '<a href="' + root + 'q1/papers/' + q.p + '.html#' + q.k + '">在场次中查看</a></div>';
    $('after').innerHTML = h;
    box.classList.toggle('show-v', expand);
    $('toggle-v').onclick = function () {
      var on = !box.classList.contains('show-v');
      box.classList.toggle('show-v', on);
      this.textContent = on ? '收起逐选项解析' : '展开逐选项解析';
    };
    $('submit').innerHTML = pos < list.length - 1 ? '下一题 <kbd>Enter</kbd>' : '这组做完了';
    $('skip').disabled = true;
    box.querySelectorAll('.qz-conf button').forEach(function (b) {
      b.disabled = true;
      b.setAttribute('aria-checked', r !== 'skip' && fresh ? b.dataset.c === conf : false);
    });
    if (fresh && r === 'ok' && !reduceMotion) sparkle($('after').querySelector('.qz-result'));
  }

  function finishGroup() {
    var c = { ok: 0, lucky: 0, wrong: 0, skip: 0 }, n = 0;
    list.forEach(function (q) { var l = St.last(S, q.k); if (l) { c[l.r]++; n++; } });
    var el = document.createElement('div');
    el.className = 'qz-finish' + (reduceMotion ? '' : ' pop');
    var rev = list.filter(function (q) { return St.needsReview(St.status(S, q.k)); }).length;
    el.innerHTML = '<b>这一组做到底了</b><p>已作答 ' + n + ' / ' + list.length + ' 题：确定答对 ' + c.ok + '，侥幸对 ' + c.lucky + '，答错 ' + c.wrong + '，不会 ' + c.skip + '。</p>'
      + (rev ? '<button type="button" class="btn" id="go-review">只刷这组里待复习的 ' + rev + ' 题</button>' : '<p>这组没有待复习的题，漂亮。</p>');
    $('after').appendChild(el);
    var b = $('go-review');
    if (b) b.onclick = function () { statusSel.value = 'review'; shuf.checked = false; history.replaceState(null, '', location.pathname); load(true); window.scrollTo(0, 0); };
    if (!rev) celebrate('一组全部拿下');
  }

  function prev() { if (pos > 0) { pos--; show(); top(); } }
  function next() { if (pos < list.length - 1) { pos++; show(); top(); } }
  function top() { var t = document.querySelector('.qz-bar'); if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); }

  // ---------- 反馈 ----------
  var toastTimer;
  function toast(text) {
    var t = $('toast');
    t.textContent = text; t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  function celebrate(text) {
    toast('🎉 ' + text);
    if (reduceMotion) return;
    var c = document.createElement('div'); c.className = 'confetti';
    var colors = ['#14b8a6', '#f59e0b', '#8b5cf6', '#f43f5e', '#3b82f6'];
    for (var i = 0; i < 24; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 100) + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 0.3) + 's';
      s.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
      c.appendChild(s);
    }
    document.body.appendChild(c);
    setTimeout(function () { c.remove(); }, 1800);
  }
  function sparkle(el) { if (el) { el.classList.add('sparkle'); } }

  // ---------- 事件 ----------
  scopeSel.onchange = statusSel.onchange = function () { history.replaceState(null, '', location.pathname); load(true); };
  shuf.onchange = function () { load(true); };
  $('goal').value = S.goal || 20;
  $('goal').onchange = function () { S.goal = Math.max(1, Math.min(500, +this.value || 20)); this.value = S.goal; St.save(S); header(); };
  St.mountDataPanel($('data-panel'), function () { S = St.load(); session = {}; load(true); });

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (!list.length) return;
    var q = list[pos], k = e.key;
    if (/^[a-hA-H]$/.test(k)) { var L = k.toUpperCase(); if (L.charCodeAt(0) - 65 < q.op.length) { pick(L); e.preventDefault(); } }
    else if (k === '1') setConf('sure');
    else if (k === '2') setConf('unsure');
    else if (k === '3') setConf('guess');
    else if (k === '0' || k === '?') { if (!box.classList.contains('done')) submit(true); }
    else if (k === 'Enter') { if (tag === 'BUTTON' && e.target.id !== 'submit') return; e.preventDefault(); $('submit').click(); }
    else if (k === 'ArrowRight') next();
    else if (k === 'ArrowLeft') prev();
  });
  window.addEventListener('hashchange', function () { applyHash(); syncSelects(); load(true); });

  load(false);
})();
