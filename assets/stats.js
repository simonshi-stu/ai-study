// 学习面板：根据作答记录统计进度、各分类掌握情况、薄弱知识卡
(function () {
  var D = window.QUIZ, St = window.Study;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ORDER = ['mastered', 'review', 'lucky', 'wrong', 'skip', 'todo'];

  function render() {
    var S = St.load();
    var total = D.qs.length, cnt = { todo: 0, wrong: 0, lucky: 0, skip: 0, review: 0, mastered: 0 };
    var cats = {}, cards = {};
    D.cats.forEach(function (c) { cats[c] = { n: 0, done: 0, m: 0, rev: 0 }; });
    D.qs.forEach(function (q) {
      var st = St.status(S, q.k);
      cnt[st]++;
      var c = cats[q.cat] || (cats[q.cat] = { n: 0, done: 0, m: 0, rev: 0 });
      c.n++; if (st !== 'todo') c.done++; if (st === 'mastered') c.m++; if (St.needsReview(st)) c.rev++;
      var cd = cards[q.c] || (cards[q.c] = { id: q.c, t: q.ct, n: 0, bad: 0, rev: 0, done: 0 });
      cd.n++; if (st !== 'todo') cd.done++;
      if (St.needsReview(st)) cd.rev++;
      var rec = S.q[q.k];
      if (rec) rec.h.forEach(function (e) { if (e.r !== 'ok') cd.bad += e.r === 'wrong' ? 2 : 1; });
    });
    var done = total - cnt.todo, rev = cnt.wrong + cnt.lucky + cnt.skip + cnt.review;
    var pct = function (a, b) { return b ? Math.round(a * 1000 / b) / 10 : 0; };

    $('kpi').innerHTML =
      tile('总进度', done + '<small> / ' + total + '</small>', pct(done, total) + '% 的题做过', '') +
      tile('真正掌握', cnt.mastered + '<small> 题</small>', '占全部 ' + pct(cnt.mastered, total) + '%（只算确定且答对）', 'k-ok') +
      tile('待复习', rev + '<small> 题</small>', rev ? '<a href="quiz.html#status=review">现在去刷 →</a>' : '队列是空的', 'k-warn') +
      tile('今日', St.today(S) + '<small> / ' + (S.goal || 20) + '</small>', '🔥 连续 ' + St.streak(S) + ' 天', 'k-sun');

    $('dist').innerHTML = '<div class="stack">' + ORDER.map(function (k) {
      return cnt[k] ? '<i class="st-' + k + '" style="flex:' + cnt[k] + '" title="' + St.LABEL[k] + ' ' + cnt[k] + '"></i>' : '';
    }).join('') + '</div><ul class="legend">' + ORDER.map(function (k) {
      return '<li><i class="st-' + k + '"></i>' + St.LABEL[k] + ' <b>' + cnt[k] + '</b></li>';
    }).join('') + '</ul>';

    $('cats').innerHTML = D.cats.map(function (name) {
      var c = cats[name];
      return '<tr><td><a href="quiz.html#cat=' + encodeURIComponent(name) + '">' + esc(name) + '</a></td>'
        + '<td class="bar-cell"><div class="mbar"><i class="m" style="width:' + pct(c.m, c.n) + '%"></i><i class="d" style="width:' + pct(c.done - c.m, c.n) + '%"></i></div></td>'
        + '<td class="num">' + c.m + ' / ' + c.n + '</td><td class="num">' + c.done + '</td><td class="num">' + (c.rev ? '<a href="quiz.html#cat=' + encodeURIComponent(name) + '&status=review">' + c.rev + '</a>' : '0') + '</td></tr>';
    }).join('');

    var weak = Object.keys(cards).map(function (k) { return cards[k]; })
      .filter(function (c) { return c.rev > 0 || c.bad > 0; })
      .sort(function (a, b) { return b.rev - a.rev || b.bad - a.bad; }).slice(0, 15);
    $('weak').innerHTML = weak.length ? weak.map(function (c) {
      return '<li><a href="cards/' + c.id + '.html">' + esc(c.t) + '</a><span class="muted">待复习 ' + c.rev + ' / ' + c.n + ' 题</span>'
        + '<a class="btn-mini" href="quiz.html#card=' + c.id + '">练这张卡</a></li>';
    }).join('') : '<li class="muted">还没有薄弱的知识卡。答错、不会或侥幸答对的题会让对应知识卡出现在这里。</li>';

    // 最近 14 天
    var days = [], max = 1;
    for (var i = 13; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); var k = St.day(d); var v = S.days[k] || 0; max = Math.max(max, v); days.push([k, v]); }
    $('days').innerHTML = days.map(function (x) {
      return '<div class="day" title="' + x[0] + '：' + x[1] + ' 题"><i style="height:' + Math.max(x[1] ? 6 : 2, Math.round(x[1] * 100 / max)) + '%"></i><span>' + x[0].slice(8) + '</span></div>';
    }).join('');

    $('goal').value = S.goal || 20;
  }
  function tile(label, big, sub, cls) { return '<div class="kpi ' + cls + '"><span class="lbl">' + label + '</span><b>' + big + '</b><span class="sub">' + sub + '</span></div>'; }

  $('goal').onchange = function () { var S = St.load(); S.goal = Math.max(1, Math.min(500, +this.value || 20)); St.save(S); render(); };
  St.mountDataPanel($('data-panel'), render);
  render();
})();
