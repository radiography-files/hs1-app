/* ===== كويزات المحاضرات — the quizzes tab =====
   Screens only. The questions live in the qz1..qzN data parts, which push
   lecture objects into window.QZDATA. Shape of one lecture:
     { code, idx, name, questions: [ { q, options: ["A","B","C","D"],
                                       a: <index>, ex: [one per option],
                                       img: "<data URI>" | null } ] }
   idx is the lecture's 0-based position in the app's own lecture list.
*/
(function () {
  var B = window.QBANK_BRIDGE;
  var D = [], WK = {};
  (window.QZDATA || []).forEach(function (p) {
    if (Object.prototype.toString.call(p) === '[object Array]') { D = D.concat(p); return; }
    if (!p) return;
    if (p.lectures) D = D.concat(p.lectures);
    if (p.weeks) Object.keys(p.weeks).forEach(function (code) { WK[code] = p.weeks[code] || {}; });
  });
  var $ = B.$, esc = B.esc, num = B.num;

  B.addStrings({
    qzTitle: 'كويزات المحاضرات',
    qzSub: 'اختار المادة، بعدين المحاضرة، وحل كويزها',
    qzLect: 'محاضرة', qzLects: 'محاضرات',
    qzQ: 'سؤال', qzQs: 'أسئلة',
    qzBest: 'أحسن نتيجة',
    qzNewBest: 'دي أحسن نتيجة ليك في المحاضرة دي',
    qzCorrect: 'الصح:',
    qzFinish: 'شوف النتيجة',
    qzAgain: 'أعد الكويز',
    qzBackL: 'رجوع للمحاضرات',
    qzEmpty: 'مفيش كويزات هنا لسه',
    qzYourScore: 'نتيجتك',
    qzOf: 'من',
    qzWeek: 'الأسبوع',
    qzCurWeek: 'الأسبوع الحالي',
    qzNoWeek: 'مفيش محاضرات الأسبوع ده'
  }, {
    qzTitle: 'Lecture quizzes',
    qzSub: 'Pick a course, then a lecture, and take its quiz',
    qzLect: 'lecture', qzLects: 'lectures',
    qzQ: 'question', qzQs: 'questions',
    qzBest: 'Best',
    qzNewBest: 'Your best score in this lecture so far',
    qzCorrect: 'Correct:',
    qzFinish: 'See result',
    qzAgain: 'Try again',
    qzBackL: 'Back to lectures',
    qzEmpty: 'No quizzes here yet',
    qzYourScore: 'Your score',
    qzOf: 'of',
    qzWeek: 'Week',
    qzCurWeek: 'Current week',
    qzNoWeek: 'No lectures this week'
  });

  var t = B.t;
  function ar() { return B.lang() === 'ar'; }
  /* direction follows the text itself: English stems and options lay out LTR,
     Arabic ones (EFR01, and every explanation) lay out RTL */
  function dirOf(s) { return /[\u0600-\u06FF]/.test(String(s || '')) ? 'rtl' : 'ltr'; }
  function wn(n, one, many) { return n === 1 ? t(one) : t(many); }

  /* ---------- data helpers ---------- */
  var BY = null, ORDER = null;
  function index() {
    if (BY) return BY;
    BY = {}; ORDER = [];
    D.forEach(function (l) {
      if (!BY[l.code]) { BY[l.code] = { code: l.code, lectures: [] }; ORDER.push(l.code); }
      BY[l.code].lectures.push(l);
    });
    ORDER.forEach(function (k) { BY[k].lectures.sort(function (a, b) { return a.idx - b.idx; }); });
    return BY;
  }
  function appCourse(code) {
    var out = null;
    ((B.data && B.data.courses) || []).forEach(function (c) { if (c.code === code) out = c; });
    return out || {};
  }
  /* Course names stay English in this tab, in both languages. */
  function nameOf(code) { var a = appCourse(code); return a.name || code; }
  function qCount(c) {
    var n = 0;
    (c.lectures || []).forEach(function (l) { n += (l.questions || []).length; });
    return n;
  }
  function weeksOf(code) {
    var w = WK[code];
    if (w && Object.keys(w).length) return w;
    var a = appCourse(code);
    return (a && a.wkd) || {};
  }
  function fmtDay(iso) {
    if (!iso) return '';
    try { return new Date(iso + 'T00:00:00').toLocaleDateString(ar() ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long' }); }
    catch (e) { return iso; }
  }
  function curWeek(wkMap) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var best = null, bestT = -1;
    Object.keys(wkMap || {}).forEach(function (k) {
      var dt = new Date(wkMap[k] + 'T00:00:00');
      if (!isNaN(dt.getTime()) && dt <= today && dt.getTime() > bestT) { bestT = dt.getTime(); best = k; }
    });
    return best;
  }
  function lectOf(code, li) {
    var c = index()[code], out = null;
    if (c) c.lectures.forEach(function (l) { if (l.idx === li) out = l; });
    return out;
  }

  /* ---------- best score, per lecture ---------- */
  function bkey(code, li) { return 'qzl_best_' + code + '_' + li; }
  function bestOf(code, li) {
    try { var v = parseInt(localStorage.getItem(bkey(code, li)) || '', 10); return isNaN(v) ? -1 : v; } catch (e) { return -1; }
  }
  function saveBest(code, li, n) {
    try { if (n > bestOf(code, li)) localStorage.setItem(bkey(code, li), String(n)); } catch (e) { }
  }

  /* ---------- course list ---------- */
  function home() {
    var idx = index(), h;
    h = '<div class="view"><header class="hero"><h1 class="h1">' + esc(t('qzTitle')) + '</h1>' +
      '<p class="hero-sub">' + esc(t('qzSub')) + '</p></header>';
    if (!ORDER.length) {
      h += '<div class="empty">' + esc(t('qzEmpty')) + '</div></div>';
      B.paint(h); B.setBack(); return;
    }
    h += '<div class="courses stagger">';
    ORDER.forEach(function (code, i) {
      var c = idx[code], a = appCourse(code), n = qCount(c), nl = c.lectures.length;
      var g = 'linear-gradient(140deg,' + (a.color1 || '#1E3A8A') + ',' + (a.color2 || '#0E7490') + ')';
      h += '<div class="course qzc" data-code="' + esc(code) + '" style="background:' + g + ';animation-delay:' + (i * 45) + 'ms">' +
        '<div class="code">' + esc(code) + '</div>' +
        '<div class="name">' + esc(nameOf(code)) + '</div>' +
        '<div class="meta">' + num(nl) + ' ' + esc(wn(nl, 'qzLect', 'qzLects')) + ' · ' + num(n) + ' ' + esc(wn(n, 'qzQ', 'qzQs')) + '</div>' +
        '</div>';
    });
    h += '</div><div class="qzpad"></div></div>';
    B.paint(h); B.setBack();
    document.querySelectorAll('.qzc').forEach(function (el) {
      el.onclick = function () {
        var code = el.dataset.code;
        B.push(function () { home(); });
        course(code);
      };
    });
  }

  /* ---------- lecture list ---------- */
  function course(code) {
    var idx = index(), c = idx[code];
    if (!c) { home(); return; }
    var a = appCourse(code), n = qCount(c), nl = c.lectures.length;
    var h = '<div class="view"><header class="detail-head" style="--c1:' + (a.color1 || '#1E3A8A') + ';--c2:' + (a.color2 || '#0E7490') + '">' +
      '<div class="back" id="bk">›</div><h1>' + esc(nameOf(code)) + '</h1>' +
      '<p>' + esc(code) + ' · ' + num(nl) + ' ' + esc(wn(nl, 'qzLect', 'qzLects')) + ' · ' + num(n) + ' ' + esc(wn(n, 'qzQ', 'qzQs')) + '</p></header>';
    function row(l) {
      var m = (l.questions || []).length, b = bestOf(code, l.idx);
      return '<div class="qrow" dir="auto" data-i="' + l.idx + '"><div class="qn">' + num(l.idx + 1) + '</div>' +
        '<div class="qt">' + esc(l.name || '') + '<em>' + num(m) + ' ' + esc(wn(m, 'qzQ', 'qzQs')) + '</em></div>' +
        (b >= 0 ? '<div class="qb"><span dir="ltr">' + num(b) + '/' + num(m) + '</span></div>' : '<div class="qb go">›</div>') + '</div>';
    }
    var grouped = false;
    c.lectures.forEach(function (l) { if (l.wk !== null && l.wk !== undefined && l.wk !== '') grouped = true; });
    h += '<div class="qlist qzlects">';
    if (!grouped) {
      c.lectures.forEach(function (l) { h += row(l); });
    } else {
      var wkMap = weeksOf(code), byW = {}, keys = [];
      c.lectures.forEach(function (l) {
        var w = String(l.wk);
        if (!byW[w]) { byW[w] = []; keys.push(w); }
        byW[w].push(l);
      });
      keys.sort(function (a, b) { return (+a || 0) - (+b || 0); });
      var cur = curWeek(wkMap);
      keys.forEach(function (w) {
        var list = byW[w] || [];
        h += '<div class="wk"><div class="wkh"><div class="wkn">' + num(('0' + w).slice(-2)) + '</div>' +
          '<div class="wkt"><b>' + esc(t('qzWeek')) + ' ' + num(w) + '</b>' +
          (wkMap[w] ? '<em>' + esc(fmtDay(wkMap[w])) + '</em>' : '') + '</div>' +
          (String(cur) === String(w) ? '<span class="wkc">' + esc(t('qzCurWeek')) + '</span>' : '') + '</div>';
        if (!list.length) h += '<div class="wke">' + esc(t('qzNoWeek')) + '</div>';
        list.forEach(function (l) { h += row(l); });
        h += '</div>';
      });
    }
    h += '<div class="qzpad"></div></div></div>';
    B.paint(h);
    $('#bk').onclick = function () { window.appBack(); };
    document.querySelectorAll('.qrow').forEach(function (el) {
      el.onclick = function () {
        var li = +el.dataset.i;
        B.push(function () { course(code); });
        quiz(code, li);
      };
    });
  }

  /* ---------- one question at a time ---------- */
  var S = null;
  function quiz(code, li) {
    var l = lectOf(code, li);
    if (!l || !(l.questions || []).length) { course(code); return; }
    S = { code: code, li: li, i: 0, qs: l.questions.slice(0, 20), st: [] };
    drawQuiz();
  }

  function rightCount() {
    var n = 0;
    S.st.forEach(function (x) { if (x && x.ok) n++; });
    return n;
  }

  function drawQuiz() {
    var l = lectOf(S.code, S.li), q = S.qs[S.i], n = S.qs.length, s = S.st[S.i] || null;
    var a = appCourse(S.code), right = rightCount();
    var sub = ar()
      ? 'سؤال ' + num(S.i + 1) + ' ' + t('qzOf') + ' ' + num(n) + ' · صح ' + num(right)
      : 'Question ' + num(S.i + 1) + ' ' + t('qzOf') + ' ' + num(n) + ' · ' + num(right) + ' right';
    var h = '<div class="view"><header class="detail-head qz-head" style="--c1:' + (a.color1 || '#1E3A8A') + ';--c2:' + (a.color2 || '#0E7490') + '">' +
      '<div class="back" id="bk">›</div><h1 dir="auto">' + esc((l && l.name) || '') + '</h1><p>' + esc(sub) + '</p></header>';
    h += '<div class="qbar"><div class="qfill" style="width:' + Math.round((S.i / n) * 100) + '%"></div></div>';
    h += '<div class="qcard">';
    if (q.img) h += '<div class="qfig"><img src="' + q.img + '" alt=""></div>';
    h += '<p class="qq" dir="' + dirOf(q.q) + '">' + esc(q.q) + '</p>';
    (q.options || []).forEach(function (o, k) {
      var cls = 'qopt';
      if (s) { if (k === q.a) cls += ' ok'; else if (k === s.k) cls += ' no'; }
      h += '<button class="' + cls + '" dir="' + dirOf(o) + '" data-k="' + k + '"><span class="qk">' + B.QBL[k] + '</span><span class="qo">' + esc(o) + '</span></button>';
    });
    h += '</div>';

    if (s) {
      var ok = s.k === q.a;
      h += '<div class="qfb ' + (ok ? 'good' : 'bad') + '"><b>' +
        (ok ? (ar() ? 'صح ✓' : 'Correct ✓') : (ar() ? 'غلط ✗' : 'Wrong ✗')) + '</b>' +
        '<p dir="' + dirOf((q.ex && q.ex[s.k]) || '') + '">' + esc((q.ex && q.ex[s.k]) || '') + '</p>';
      if (!ok) h += '<p class="qc" dir="' + dirOf((q.ex && q.ex[q.a]) || '') + '"><span class="qlbl">' + esc(t('qzCorrect')) + '</span><b>' + esc((q.options || [])[q.a] || '') + '</b><br>' + esc((q.ex && q.ex[q.a]) || '') + '</p>';
      h += '</div>';
    }

    h += '<div class="qbnav">' +
      '<button class="qghost" id="qPrev"' + (S.i === 0 ? ' disabled' : '') + '>' + esc(t('prev')) + '</button>' +
      '<button class="qnext" id="qNext">' + (S.i + 1 < n ? esc(t('next')) : esc(t('qzFinish'))) + '</button>' +
      '</div><div class="qzpad"></div></div>';
    B.paint(h);

    $('#bk').onclick = function () { window.appBack(); };
    document.querySelectorAll('.qopt').forEach(function (b) {
      b.onclick = function () {
        if (S.st[S.i]) return;
        var k = +b.dataset.k;
        S.st[S.i] = { k: k, ok: k === S.qs[S.i].a };
        drawQuiz();
      };
    });
    if (s) { try { var fb = document.querySelector('.qfb'); if (fb && fb.scrollIntoView) fb.scrollIntoView({ block: 'center' }); } catch (e) { } }
    $('#qPrev').onclick = function () { if (S.i > 0) { S.i--; drawQuiz(); } };
    $('#qNext').onclick = function () {
      if (S.i + 1 < S.qs.length) { S.i++; drawQuiz(); }
      else endQuiz();
    };
  }

  function endQuiz() {
    var l = lectOf(S.code, S.li), n = S.qs.length, right = rightCount();
    var prev = bestOf(S.code, S.li);
    saveBest(S.code, S.li, right);
    var pct = n ? Math.round(right / n * 100) : 0;
    var msg = pct >= 90 ? (ar() ? 'ممتاز!' : 'Excellent!') : pct >= 70 ? (ar() ? 'كويس جدًا' : 'Great') :
      pct >= 50 ? (ar() ? 'محتاج مراجعة' : 'Needs review') : (ar() ? 'راجع المحاضرة تاني' : 'Review it again');
    var best = Math.max(right, prev);
    var h = '<div class="view"><div class="qend"><div class="qring"><b>' + num(right) + '</b><span>/' + num(n) + '</span></div>' +
      '<h2>' + esc(msg) + '</h2><p dir="auto">' + esc((l && l.name) || '') + '</p>' +
      '<p class="qbbest">' + esc(t('qzBest')) + ': <b><span dir="ltr">' + num(best) + '/' + num(n) + '</span></b>' +
      (right > prev && prev >= 0 ? '<br><span style="opacity:.75">' + esc(t('qzNewBest')) + '</span>' : '') + '</p>' +
      '<button class="qnext" id="qagain">' + esc(t('qzAgain')) + '</button>' +
      '<button class="qghost" id="qback">' + esc(t('qzBackL')) + '</button></div></div>';
    B.paint(h);
    $('#qagain').onclick = function () { quiz(S.code, S.li); };
    $('#qback').onclick = function () { window.appBack(); };
  }

  window.QZVIEW = { home: home, course: course, quiz: quiz };
})();
