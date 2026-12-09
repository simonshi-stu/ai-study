// 刷题模式：先做题，提交后显示答案和解析；进度存在 localStorage
(function () {
  var D = window.QUIZ;
  var KEY = 'q1-quiz-v1';
  var root = document.body.dataset.root || './';
  var st;
  try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { st = {}; }
  st.ans = st.ans || {}; st.pos = st.pos || {}; st.order = st.order || {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  var byPaper = {}; D.papers.forEach(function (p) { byPaper[p.pid] = p; });
  var sel = document.getElementById('range');
  var shuf = document.getElementById('shuffle');
  var box = document.getElementById('quiz');

  function opt(v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; return o; }
  function group(label, items) {
    var g = document.createElement('optgroup'); g.label = label;
    items.forEach(function (i) { g.appendChild(opt(i[0], i[1])); }); sel.appendChild(g);
  }
  group('综合', [['all', '全部 ' + D.qs.length + ' 题'], ['todo', '还没做过的题'], ['wrong', '做错的题'], ['flag', '争议题与中等把握题']]);
  group('按场次', D.papers.map(function (p) { return ['paper:' + p.pid, p.name]; }));
  group('按分类', D.cats.map(function (c) { return ['cat:' + c, c]; }));

  var m = location.hash.match(/paper=(\w+)/);
  if (m && byPaper[m[1]]) st.range = 'paper:' + m[1];
  sel.value = st.range || 'all';
  if (!sel.value) sel.value = 'all';
  shuf.checked = !!st.shuffle;

  var list = [], pos = 0, picked = [];

  function filterList(r) {
    return D.qs.filter(function (q) {
      if (r === 'all') return true;
      if (r === 'todo') return !st.ans[q.k];
      if (r === 'wrong') return st.ans[q.k] && !st.ans[q.k].ok;
      if (r === 'flag') return q.d || q.md;
      if (r.indexOf('paper:') === 0) return q.p === r.slice(6);
      if (r.indexOf('cat:') === 0) return q.cat === r.slice(4);
      return true;
    });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function load(fresh) {
    var r = sel.value; st.range = r; st.shuffle = shuf.checked;
    var base = filterList(r);
    var okey = r + (shuf.checked ? '#s' : '');
    if (shuf.checked) {
      var keys = st.order[okey];
      var set = {}; base.forEach(function (q) { set[q.k] = q; });
      if (fresh || !keys || keys.length !== base.length || keys.some(function (k) { return !set[k]; })) {
        keys = shuffle(base).map(function (q) { return q.k; });
        st.order = {}; st.order[okey] = keys;
      }
      list = keys.map(function (k) { return set[k]; });
    } else list = base;
    pos = Math.min(st.pos[okey] || 0, Math.max(0, list.length - 1));
    save(); show();
  }
  function okey() { return st.range + (st.shuffle ? '#s' : ''); }

  function stat() {
    var done = 0, ok = 0;
    Object.keys(st.ans).forEach(function (k) { done++; if (st.ans[k].ok) ok++; });
    var inRange = list.filter(function (q) { return st.ans[q.k]; }).length;
    document.getElementById('stat').textContent = '本范围已做 ' + inRange + ' / ' + list.length
      + '　·　全部已做 ' + done + ' / ' + D.qs.length + (done ? '，正确率 ' + Math.round(ok * 100 / done) + '%' : '');
  }

  function show() {
    stat();
    if (!list.length) { box.className = 'quiz'; box.innerHTML = '<p class="muted">这个范围里没有题目。</p>'; return; }
    var q = list[pos];
    st.pos[okey()] = pos; save();
    var rec = st.ans[q.k];
    picked = rec ? rec.p.split('') : [];
    var p = byPaper[q.p];
    var flags = (q.d ? '<span class="flag flag-dispute">有争议</span>' : '') + (q.md ? '<span class="flag flag-medium">中等把握</span>' : '');
    var h = '<article class="q' + (q.d ? ' is-dispute' : '') + (q.md ? ' is-medium' : '') + '">'
      + '<header class="q-head"><span class="q-no">' + (pos + 1) + ' / ' + list.length + '</span><span>' + p.name + ' 第 ' + q.i + ' 题</span>'
      + '<span class="q-type">' + (q.m ? '多选' : '单选') + ' · ' + q.sc + ' 分</span>' + flags + '</header>'
      + '<div class="q-stem">' + q.st + '</div><ol class="opts">';
    q.op.forEach(function (o, i) {
      var L = String.fromCharCode(65 + i), v = q.v[i];
      h += '<li class="opt" data-l="' + L + '"><span class="opt-letter">' + L + '</span><div class="opt-body"><div class="opt-text">' + o + '</div>'
        + (v ? '<div class="verdict ' + (v[0] ? 'v-ok' : 'v-bad') + '"><b>' + (v[0] ? '正确' : '错误') + '</b>　' + v[1] + '</div>' : '') + '</div></li>';
    });
    h += '</ol><div id="after"></div><div class="quiz-actions">'
      + '<button type="button" class="btn-ghost" id="prev"' + (pos ? '' : ' disabled') + '>上一题</button>'
      + '<button type="button" class="btn" id="submit">提交</button>'
      + '<button type="button" class="btn-ghost" id="next"' + (pos < list.length - 1 ? '' : ' disabled') + '>下一题</button>'
      + '<span class="muted" id="hint">' + (q.m ? '多选题，选完点提交' : '选一个选项后点提交') + '</span></div></article>';
    if (list.length <= 80) {
      h += '<div class="dots">' + list.map(function (x, i) {
        var r = st.ans[x.k];
        return '<button type="button" data-i="' + i + '" class="' + (r ? (r.ok ? 'ok' : 'bad') : '') + (i === pos ? ' cur' : '') + '">' + (i + 1) + '</button>';
      }).join('') + '</div>';
    } else {
      h += '<div class="quiz-actions"><label>跳到第 <input type="number" id="jump" min="1" max="' + list.length + '" value="' + (pos + 1) + '" style="width:5em"> 题</label></div>';
    }
    box.innerHTML = h;
    box.className = 'quiz';
    box.querySelectorAll('.opt').forEach(function (li) {
      li.onclick = function () {
        if (box.classList.contains('done')) return;
        var L = li.dataset.l;
        if (q.m) { var i = picked.indexOf(L); if (i >= 0) picked.splice(i, 1); else picked.push(L); }
        else picked = [L];
        mark();
      };
    });
    document.getElementById('submit').onclick = function () {
      if (box.classList.contains('done')) { delete st.ans[q.k]; save(); show(); return; }
      if (!picked.length) { document.getElementById('hint').textContent = '先选一个选项'; return; }
      var p2 = picked.slice().sort().join('');
      st.ans[q.k] = { p: p2, ok: p2 === q.a ? 1 : 0 }; save(); reveal(); stat();
    };
    document.getElementById('prev').onclick = function () { if (pos > 0) { pos--; show(); scrollTop(); } };
    document.getElementById('next').onclick = function () { if (pos < list.length - 1) { pos++; show(); scrollTop(); } };
    box.querySelectorAll('.dots button').forEach(function (b) { b.onclick = function () { pos = +b.dataset.i; show(); }; });
    var j = document.getElementById('jump');
    if (j) j.onchange = function () { var n = Math.max(1, Math.min(list.length, +j.value || 1)); pos = n - 1; show(); };
    mark();
    if (rec) reveal();

    function mark() {
      box.querySelectorAll('.opt').forEach(function (li) { li.classList.toggle('picked', picked.indexOf(li.dataset.l) >= 0); });
    }
    function reveal() {
      var rec2 = st.ans[q.k];
      box.classList.add('done');
      box.querySelectorAll('.opt').forEach(function (li) {
        var L = li.dataset.l, right = q.a.indexOf(L) >= 0, mine = picked.indexOf(L) >= 0;
        li.classList.remove('picked');
        if (right) li.classList.add('res-ok');
        else if (mine) li.classList.add('res-bad');
      });
      var a = '<p class="result ' + (rec2.ok ? 'ok' : 'bad') + '">' + (rec2.ok ? '回答正确' : '回答错误') + '　你的答案 ' + rec2.p + '，参考答案 ' + q.a + '</p>'
        + (q.o ? '<p class="q-oneline">考点：' + q.o + '</p>' : '')
        + (q.d ? '<div class="dispute"><b>争议说明</b>' + q.d + '</div>' : '')
        + (q.md && !q.d ? '<div class="dispute"><b>中等把握</b>这道题的参考答案把握一般，请结合知识卡自行判断。</div>' : '')
        + '<p>知识卡：<a href="' + root + 'q1/cards/' + q.c + '.html">' + q.ct + '</a>　·　<a href="' + root + 'q1/papers/' + q.p + '.html#' + q.k + '">在场次中查看</a></p>';
      document.getElementById('after').innerHTML = a;
      document.getElementById('submit').textContent = '重做这题';
      document.getElementById('hint').textContent = '';
      box.querySelectorAll('.dots button')[pos] && (box.querySelectorAll('.dots button')[pos].className = (rec2.ok ? 'ok' : 'bad') + ' cur');
    }
  }
  function scrollTop() { var t = document.querySelector('.quiz-ctrl'); if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView(); }

  sel.onchange = function () { history.replaceState(null, '', location.pathname); load(true); };
  shuf.onchange = function () { load(true); };
  document.getElementById('reset').onclick = function () {
    if (!confirm('确定清空全部刷题记录？')) return;
    st = { ans: {}, pos: {}, order: {}, range: sel.value, shuffle: shuf.checked }; save(); load(true);
  };
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (e.key === 'ArrowRight') { var n = document.getElementById('next'); n && n.click(); }
    if (e.key === 'ArrowLeft') { var p = document.getElementById('prev'); p && p.click(); }
  });
  load(false);
})();
