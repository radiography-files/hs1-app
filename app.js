/* ===== Radiography — offline study app ===== */
(function () {
  var D = window.DATA || { courses: [], banks: [] };
  var views = document.getElementById('views');
  var LS = (function () { try { var k = '__ls_t'; window.localStorage.setItem(k, '1'); window.localStorage.removeItem(k); return window.localStorage; } catch (e) { var m = {}; return { getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } }; } })();
  var stack = [], lang = LS.getItem('lang') || 'ar';
  var $ = function (s) { return document.querySelector(s); };

  /* ===== sound: tones made in code, no audio files ===== */
  var AUD = (function () {
    var ctx = null, unlocked = false, dead = false;
    var log = { count: 0, tap: 0, focus: 0, brk: 0, last: '', lastAt: 0, state: 'none' };
    function make() {
      if (dead) return null;
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { dead = true; return null; }
        try { ctx = new AC(); } catch (e) { dead = true; return null; }
      }
      return ctx;
    }
    function unlock() {
      var c = make(); if (!c) return;
      if (c.state === 'suspended' && c.resume) { try { c.resume(); } catch (e) { } }
      if (!unlocked && c.state === 'running') {
        try {
          var o = c.createOscillator(), g = c.createGain();
          g.gain.value = 0.0001; o.connect(g); g.connect(c.destination);
          o.start(); o.stop(c.currentTime + 0.02);
        } catch (e) { }
        unlocked = true;
      }
      log.state = c.state;
    }
    function tone(freq, at, dur, peak, type) {
      var c = make(); if (!c) return;
      try {
        var o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(freq, at);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(peak, at + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g); g.connect(c.destination);
        o.start(at); o.stop(at + dur + 0.03);
      } catch (e) { }
    }
    function tap() {
      var c = make(); if (!c) return;
      if (c.state === 'suspended' && c.resume) { try { c.resume(); } catch (e) { } }
      tone(1568, c.currentTime, 0.05, 0.05, 'sine');
      tone(2093, c.currentTime + 0.012, 0.04, 0.02, 'sine');
      log.count++; log.tap++; log.last = 'tap'; log.lastAt = Date.now(); log.state = c.state;
    }
    function alarm(kind) {
      var c = make(); if (!c) return;
      if (c.state === 'suspended' && c.resume) { try { c.resume(); } catch (e) { } }
      var t0 = c.currentTime + 0.03;
      var notes = kind === 'brk' ? [1319, 1047, 784] : [784, 988, 1319];
      var peak = kind === 'brk' ? 0.2 : 0.24;
      for (var rep = 0; rep < 2; rep++) {
        for (var i = 0; i < notes.length; i++) {
          var at = t0 + rep * 0.9 + i * 0.17;
          tone(notes[i], at, 0.28, peak, 'sine');
          tone(notes[i] * 2, at, 0.18, peak * 0.2, 'sine');
        }
      }
      log.count++; if (kind === 'brk') log.brk++; else log.focus++;
      log.last = kind; log.lastAt = Date.now(); log.state = c.state;
    }
    function vib() { try { if (navigator.vibrate) navigator.vibrate([150, 80, 150]); } catch (e) { } }
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) {
      try { document.addEventListener(ev, unlock, { capture: true, passive: true }); }
      catch (e) { document.addEventListener(ev, unlock, true); }
    });
    return { tap: tap, alarm: alarm, unlock: unlock, vib: vib, log: log, state: function () { return ctx ? ctx.state : 'none'; } };
  })();
  window.__AUD = AUD;

  var EVENTS = [
    { en: 'Radiographic Pathology — written exam', ar: 'الباثولوجي الإشعاعي — تحريري', d: '2026-12-11T17:00:00' },
    { en: 'Basic Radiation Technique — practical', ar: 'التكنيك الإشعاعي — عملي', d: '2026-12-12T09:00:00' },
    { en: 'Radiographic Pathology — practical', ar: 'الباثولوجي — عملي', d: '2026-12-19T09:00:00' },
    { en: 'Dark Room — practical', ar: 'الدارك روم — عملي', d: '2026-12-20T09:00:00' },
    { en: 'Applied Anatomy — practical', ar: 'التشريح التطبيقي — عملي', d: '2026-12-21T09:00:00' }
  ];

  var TIPS = {
    ar: [
      'ذاكر 25 دقيقة وراحة 5، أحسن من 3 ساعات متقطعين.',
      'اقرا المحاضرة قبل ما تذاكرها، هتفهم أسرع بكتير.',
      'حل بنك أسئلة بعد كل محاضرة، مش قبل الامتحان بيوم.',
      'لخّص كل محاضرة في صفحة واحدة بكلامك أنت.',
      'المراجعة على 3 أيام أقوى من مراجعة ليلة الامتحان.',
      'قوم امشي 5 دقايق كل ساعة، دماغك هتصحصح.',
      'اسأل نفسك: لو الشرح ده سؤال، هيبقى إجابته إيه؟',
      'اللي مش فاهمه اكتبه في ورقة واسأل عليه بكرة.',
      'نام 7 ساعات، المخ بيحفظ وهو نايم فعلاً.',
      'ابدأ بأصعب مادة وأنت لسه فايق.',
      'الموبايل بعيد عنك وأنت بتذاكر، ده نص المذاكرة.',
      'حل امتحانات سنين فاتت، هي نفس طريقة التفكير.',
      'اشرب مية، الجفاف بيقلل التركيز من غير ما تحس.',
      'راجع اللي ذاكرته امبارح قبل ما تبدأ الجديد.',
      'قسم المنهج على أيام، وماتسيبش حاجة للآخر.',
      'اشرح المحاضرة بصوت عالي كأنك بتشرح لحد، هتكتشف اللي مش فاهمه.',
      'اكتب أسئلة من المحاضرة واختبر نفسك بعد يومين.',
      'ذاكر في نفس المكان ونفس الوقت، دماغك هتستجيب أسرع.',
      'الرسم والتخطيط للأنسجة والأعضاء بيثبت المعلومة أكتر من القراءة.',
      'راجع الأخطاء في الكويزات القديمة، هي أهم من الجديد.',
      'خد ٥ دقايق تكتب فيها اللي فهمته من غير ما تبص للملف.',
      'صوّر سبورة المحاضرة وذاكرها في نفس اليوم.',
      'قسّم المادة الكبيرة لأجزاء صغيرة وعلّم على اللي خلصته.',
      'نام بدري قبل الامتحان، السهر بيضيع اللي ذاكرته.',
      'ابدأ باللي بتحبه عشان تدخل في المود، وبعدين الصعب.',
      'خلي معاك ورقة وقلم وأنت بتذاكر، الكتابة بتثبت.',
      'المراجعة السريعة قبل النوم بتفرق كتير.',
      'اسأل الدكتور في اللي مش فاهمه، مش عيب.',
      'ذاكر مع زميل واشرحوله، الشرح أقوى مراجعة.',
      'بعد كل ساعة بص من الشباك دقيقة، عينك ودماغك هيرتاحوا.'
    ],
    en: [
      'Study 25 minutes, rest 5. Better than three broken hours.',
      'Skim the lecture before you study it, it lands faster.',
      'Do a question bank after each lecture, not the night before.',
      'Summarise every lecture on one page in your own words.',
      'Reviewing over three days beats one long night.',
      'Stand up and walk five minutes every hour.',
      'Ask yourself: if this became an exam question, what would it be?',
      'Write down what you did not understand and ask about it tomorrow.',
      'Sleep seven hours. Your brain files it while you sleep.',
      'Start with the hardest subject while you are fresh.',
      'Keep the phone in another room. That is half the studying.',
      'Do past papers. They repeat the same way of thinking.',
      'Drink water. Dehydration quietly kills focus.',
      'Review yesterday before you start today.',
      'Split the syllabus across days, do not leave it for the end.',
      'Explain the lecture out loud to nobody. You find the gaps fast.',
      'Write your own questions from the lecture and test yourself two days later.',
      'Study in the same place at the same time. Your brain settles faster.',
      'Draw the anatomy. Diagrams stick better than reading.',
      'Review the mistakes in old quizzes. They beat new material.',
      'Take five minutes to write what you remember with the file closed.',
      'Photograph the board and revise it the same day.',
      'Cut a big subject into small parts and tick them off.',
      'Sleep early before an exam. All-nighters erase what you learned.',
      'Start with the subject you like to get moving, then the hard one.',
      'Keep paper and a pen while you study. Writing fixes it.',
      'A fast review before bed is worth a lot.',
      'Ask the doctor what you did not understand. That is not a weakness.',
      'Study with a classmate and explain it to them. Teaching is the best review.',
      'Every hour, look out of the window for a minute. Eyes and brain reset.'
    ]
  };
  var DHIKR = {
    ar: ['صلي على النبي ﷺ', 'سبحان الله وبحمده', 'لا إله إلا الله', 'أستغفر الله', 'اذكر ربنا', 'الحمد لله', 'لا حول ولا قوة إلا بالله'],
    en: ['Send blessings on the Prophet ﷺ', 'Glory be to Allah', 'There is no god but Allah', 'Seek Allah\u2019s forgiveness', 'Remember Allah', 'Praise be to Allah']
  };
  var S = {
    ar: {
      home: 'الرئيسية', platform: 'المنصة', mine: 'ملفاتي', study: 'مذاكرة', chat: 'شات',
      prev: 'السابق', next: 'التالي', subjects: 'المواد', myBanks: 'ملفاتي وبنوك الأسئلة',
      files: 'الملفات', notes: 'إعلانات', quizzes: 'كويزات', course: 'مادة', file: 'ملف', bank: 'بنك', qbank: 'بنك',
      empty: 'مفيش حاجة هنا لسه.', searchPh: 'دوّر على ملف أو بنك...', searchHint: 'اكتب حرفين على الأقل.',
      noRes: 'مفيش نتايج لـ', hero: 'كل موادك في مكان واحد', platformSub: 'محتوى المنصة ومحاضرات الدكاترة',
      mineSub: 'البنوك والملخصات', pomo: 'بومودورو', focus: 'تركيز', brk: 'راحة',
      start: 'ابدأ', pause: 'وقف', reset: 'تصفير',
      focusDone: 'خلص التركيز — خد راحتك', brkDone: 'خلصت الراحة — ابدأ من جديد', upcoming: 'الجاي', days: 'يوم', today: 'النهارده',
      myFilesNote: 'بنوك الأسئلة والملخصات كلها هنا ومتاحة للكل.',
      chatSub: 'مساعد ذكي للأسئلة السريعة', chatEmpty: 'اسأل أي حاجة في المنهج وهيجاوبك.',
      chatPh: 'اكتب سؤالك...', send: 'إرسال', chatFail: 'مش قادر أوصل دلوقتي، جرّب تاني.',
      openExternal: 'دوّر على جوجل', search: 'بحث', tipLabel: 'نصيحة', another: 'نصيحة تانية', openCourse: 'افتح المادة', nextUp: 'الجاي',
      pickFile: 'اختار ملف تذاكره', pickSub: 'اختار بنك أو محاضرة وأنا أسألك فيها', studying: 'بتذاكر', removeFile: 'شيل', loadingFile: 'بقرا الملف...', askAboutFile: 'اسأل في الملف ده...', page: 'صفحة', noText: 'مش قادر أقرا الملف ده', contact: 'للتواصل', followMe: 'تابعني', openLms: 'افتح المنصة', noFiles: 'ملفات المادة لسه مش موجودة', dlTitle: 'ملفات المادة', dlSub: 'نزّلها مرة واحدة وتفضل على الموبايل وتفتح من غير نت', dlGo: 'تنزيل الملفات', dlWait: 'بنزّل...', dlFail: 'النزول وقف، جرّب تاني', dlAll: 'نزّل كل الملفات', saved: 'محفوظ', lects: 'المحاضرات', images: 'صور العملي', imgOpen: 'افتح الصور', imgCount: 'صورة', imgQ: 'سؤال MCQ على كل صورة', imgNA: 'مش متاح دلوقتي', retry: 'جرّب تاني', loadingN: 'بنزّل {i} من {n}', annCount: 'إعلان', annImage: 'الإعلان صورة على المنصة', allAnn: 'كل الإعلانات', latestAnn: 'آخر الإعلانات', noAnn: 'مفيش إعلانات', duaA: 'لو التطبيق ده فادك، ادعيلي بالتوفيق في دراستي، وادعي لأمي بالشفاء العاجل', duaB: 'دعوة صغيرة مني', attT: 'إرفاق حاجة للشات', attFiles: 'بنوك الأسئلة والملخصات', attPlat: 'محاضرات المنصة', attCam: 'صوّر دلوقتي', attGal: 'من صور التليفون', lpickT: 'محاضرات المنصة', lpickS: 'اختار محاضرة وأنا أسألك في أي حاجة فيها', lsearch: 'دوّر على محاضرة...', dlCourse: 'بنزّل ملفات المادة الأول...', dlOne: 'بنزّل المحاضرة...'
    },
    en: {
      home: 'Home', platform: 'Platform', mine: 'My Files', study: 'Study', chat: 'Chat',
      prev: 'Prev', next: 'Next', subjects: 'Courses', myBanks: 'Files & question banks',
      files: 'Files', notes: 'Announcements', quizzes: 'Quizzes', course: 'courses', file: 'files', bank: 'banks', qbank: 'Bank',
      empty: 'Nothing here yet.', searchPh: 'Search files or banks...', searchHint: 'Type at least two letters.',
      noRes: 'No results for', hero: 'Everything in one place', platformSub: 'Course material from the platform',
      mineSub: 'Banks and summaries', pomo: 'Pomodoro', focus: 'Focus', brk: 'Break',
      start: 'Start', pause: 'Pause', reset: 'Reset',
      focusDone: 'Focus done — take your break', brkDone: 'Break over — start again', upcoming: 'Coming up', days: 'days', today: 'Today',
      myFilesNote: 'Question banks and summaries, all in one place.',
      chatSub: 'A quick study assistant', chatEmpty: 'Ask anything about your material.',
      chatPh: 'Type your question...', send: 'Send', chatFail: 'Could not reach the assistant. Try again.',
      openExternal: 'Search the web', search: 'Search', tipLabel: 'Tip', another: 'Another tip', openCourse: 'Open course', nextUp: 'Next up',
      pickFile: 'Pick a file to study', pickSub: 'Choose a bank or a lecture and ask about it', studying: 'Studying', removeFile: 'Remove', loadingFile: 'Reading the file...', askAboutFile: 'Ask about this file...', page: 'pages', noText: 'Could not read this file', contact: 'Contact', followMe: 'Follow', openLms: 'Open the platform', noFiles: 'Course files are not available yet', dlTitle: 'Course files', dlSub: 'Download once, then it stays on the phone and opens offline', dlGo: 'Download files', dlWait: 'Downloading...', dlFail: 'Download failed, try again', dlAll: 'Download all files', saved: 'Saved', lects: 'Lectures', images: 'Practical images', imgOpen: 'Open images', imgCount: 'images', imgQ: 'an MCQ under every image', imgNA: 'Not available yet', retry: 'Try again', loadingN: 'Downloading {i} of {n}', annCount: 'announcements', annImage: 'Posted as an image on the platform', allAnn: 'All announcements', latestAnn: 'Latest announcements', noAnn: 'No announcements', duaA: 'If this app helps you, pray I do well in my studies, and pray for my mother\'s quick recovery', duaB: 'A small request', attT: 'Attach to the chat', attFiles: 'Question banks and summaries', attPlat: 'Platform lectures', attCam: 'Take a photo', attGal: 'From your gallery', lpickT: 'Platform lectures', lpickS: 'Pick a lecture and ask about anything in it', lsearch: 'Search a lecture...', dlCourse: 'Downloading the course files first...', dlOne: 'Downloading the lecture...'
    }
  };
  function t(k) { return (S[lang] && S[lang][k]) || k; }
  function nm(o) { return lang === 'ar' ? (o.nameAr || o.name) : (o.name || o.nameAr); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function bytes(n) {
    if (!n) return '';
    var u = ['B', 'KB', 'MB', 'GB'], i = 0;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return (n < 10 && i > 0 ? n.toFixed(1) : Math.round(n)) + ' ' + u[i];
  }
  function setBack() {
    try { if (window.AndroidBridge) window.AndroidBridge.setCanGoBack(stack.length > 0 || !$('#viewer').classList.contains('hidden')); } catch (e) {}
  }
  function push(fn) { stack.push(fn); setBack(); }
  window.appBack = function () {
    if (!$('#viewer').classList.contains('hidden')) { closeViewer(); return; }
    if (stack.length) { var f = stack.pop(); f(); setBack(); }
  };

  function greet() {
    var h = new Date().getHours();
    if (lang === 'ar') {
      if (h < 5) return 'لسه صاحي؟';
      if (h < 12) return 'صباح الخير';
      if (h < 17) return 'نهارك سعيد';
      if (h < 22) return 'مساء الخير';
      return 'سهران ليه؟';
    }
    if (h < 5) return 'Still up?';
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    if (h < 22) return 'Good evening';
    return 'Late night';
  }
  function today() {
    try { return new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); }
    catch (e) { return ''; }
  }

  /* ---------- views ---------- */
  function paint(html) { views.innerHTML = html; views.scrollTop = 0; }

  function renderHome() {
    var cs = D.courses || [], bs = D.banks || [], files = 0;
    cs.forEach(function (c) { files += (c.files || []).length; });
    var h = '<div class="view">';
    h += '<header class="hero" style="padding-bottom:10px"><p class="hello">' + esc(greet()) + '</p>';
    h += '<h1 class="h1">' + esc(t('hero')) + '</h1></header>';
    h += '<div class="duahero"><div class="dhico"><svg width="22" height="20" viewBox="0 0 24 22" fill="none" aria-hidden="true"><path d="M12 20.2C12 20.2 2.2 14.1 2.2 7.7A5.1 5.1 0 0 1 12 5.3a5.1 5.1 0 0 1 9.8 2.4c0 6.4-9.8 12.5-9.8 12.5Z" stroke="#FBBF24" stroke-width="1.7" stroke-linejoin="round"/></svg></div><div class="dhlabel">' + esc(t('duaB')) + '</div>' +
      '<div class="dhtext">' + esc(t('duaA')) + '</div></div>';
    h += '<div class="tipcard" id="tipCard">' +
      '<div class="dhikr" id="dhikr">' + esc(pick(DHIKR[lang] || DHIKR.ar, 'dhikr')) + '</div>' +
      '<div class="tiptext" id="tipText">' + esc(pick(TIPS[lang] || TIPS.ar, 'tip')) + '</div>' +
      '<div class="tiprow"><span>' + t('tipLabel') + '</span><button id="tipNext" class="tnext">' + t('another') + '</button></div></div>';
    h += '<div class="section-title"><h2>' + t('subjects') + '</h2><small>' + cs.length + '</small></div>';
    h += '<div class="courses stagger">';
    cs.forEach(function (c, i) {
      h += '<div class="course" data-course="' + i + '" style="--c1:' + (c.color1 || '#1E3A8A') + ';--c2:' + (c.color2 || '#0E7490') + ';animation-delay:' + (i * 45) + 'ms">' +
        '<div class="code">' + esc(c.code) + '</div><div class="name">' + esc(c.name || nm(c)) + '</div>' +
        ((c.files || []).length ? '<div class="meta">' + c.files.length + ' ' + t('file') + '</div>' : '<div class="meta open">' + t('openCourse') + '</div>') + '</div>';
    });
    h += '</div>';
    if (bs.length) {
      h += '<div class="section-title"><h2>' + t('myBanks') + '</h2></div>';
      bs.slice(0, 3).forEach(function (b, i) {
        h += '<div class="bank" data-bank="' + i + '" style="animation-delay:' + (i * 60) + 'ms">' +
          '<div class="bico"></div><div><div class="bt">' + esc(b.t) + '</div><div class="bd">' + esc(b.d) + '</div></div></div>';
      });
    }
    h += contactFooter();
    h += '</div>';
    paint(h);
    var ol = document.getElementById('openLms');
    if (ol) ol.onclick = function () {
      var u = 'https://lms.nv.edu.eg';
      try { if (window.AndroidBridge && window.AndroidBridge.openUrl) { window.AndroidBridge.openUrl(u); return; } } catch (e) {}
      window.open(u, '_blank');
    };
    bindCourses(); bindBanks();
    bindTips();
    bindContact();
    setBack();
  }

  var lastPick = {};
  function pick(arr, key) {
    if (!arr || !arr.length) return '';
    if (arr.length === 1) return arr[0];
    var i = Math.floor(Math.random() * arr.length);
    if (i === lastPick[key]) i = (i + 1) % arr.length;
    lastPick[key] = i;
    return arr[i];
  }
  function bindTips() {
    var b = document.getElementById('tipNext');
    if (!b) return;
    b.onclick = function () {
      var tEl = document.getElementById('tipText'), dEl = document.getElementById('dhikr');
      if (tEl) { tEl.style.opacity = 0; }
      setTimeout(function () {
        if (tEl) { tEl.textContent = pick(TIPS[lang] || TIPS.ar, 'tip'); tEl.style.opacity = 1; }
        if (dEl) { dEl.textContent = pick(DHIKR[lang] || DHIKR.ar, 'dhikr'); }
      }, 180);
    };
  }
  function renderPlatform() {
    var h = '<div class="view"><header class="hero"><h1 class="h1">' + t('platform') + '</h1>' +
      '<button id="openLms" class="lmsbtn">' + t('openLms') + '</button>' +
      '<div class="date">' + t('platformSub') + '</div></header><div class="rows stagger">';
    (D.courses || []).forEach(function (c, i) {
      h += '<div class="row" data-course="' + i + '" style="animation-delay:' + (i * 40) + 'ms">' +
        '<div class="ico" style="background:' + (c.color2 || '#1E3A8A') + '33;color:' + (c.color1 || '#8FB6FF') + '">' + esc(c.code.slice(0, 3)) + '</div>' +
        '<div class="txt"><div class="t">' + esc(c.name || nm(c)) + '</div>' +
        '<div class="s">' + esc(c.code) + ' · ' + (c.lect || []).length + ' ' + t('file') + '</div></div>' +
        '<div class="chev">‹</div></div>';
    });
    h += '</div></div>';
    paint(h); bindCourses(); setBack();
  }

  function mineCourses() { return (D.mine || []); }
  function renderMine() {
    var cs = mineCourses();
    var h = '<div class="view"><header class="hero"><h1 class="h1">' + t('mine') + '</h1>' +
      '<div class="date">' + t('mineSub') + '</div></header>';
    if (!cs.length) {
      (D.banks || []).forEach(function (b, i) {
        h += '<div class="bank" data-bank="' + i + '" style="animation-delay:' + (i * 55) + 'ms">' +
          '<div class="bico"></div><div><div class="bt">' + esc(b.t) + '</div><div class="bd">' + esc(b.d) + '</div></div></div>';
      });
      h += '<div class="empty" style="padding-top:26px">' + t('myFilesNote') + '</div></div>';
      paint(h); bindBanks(); setBack(); return;
    }
    h += '<div class="courses stagger">';
    cs.forEach(function (c, i) {
      var a = (D.courses || []).filter(function (x) { return x.code === c.code; })[0] || {};
      var g = 'linear-gradient(140deg,' + (a.color1 || '#1E3A8A') + ',' + (a.color2 || '#0E7490') + ')';
      h += '<div class="course" data-mine="' + i + '" style="background:' + g + ';animation-delay:' + (i * 45) + 'ms">' +
        '<div class="code">' + esc(c.code) + '</div>' +
        '<div class="name">' + esc(c.name) + '</div>' +
        '<div class="meta">' + qzNum(c.items.length) + ' ' + (lang === 'ar' ? 'ملف' : 'files') + '</div>' +
        '</div>';
    });
    h += '</div></div>';
    paint(h);
    views.querySelectorAll('[data-mine]').forEach(function (el) {
      el.onclick = function () { push(renderMine); openMine(+el.dataset.mine); };
    });
    setBack();
  }
  function openMine(i) {
    var c = mineCourses()[i]; if (!c) { renderMine(); return; }
    var a = (D.courses || []).filter(function (x) { return x.code === c.code; })[0] || {};
    var h = '<div class="view"><header class="detail-head" style="--c1:' + (a.color1 || '#1E3A8A') + ';--c2:' + (a.color2 || '#0E7490') + '">' +
      '<div class="back" id="mbk">\u203a</div><h1>' + esc(c.name) + '</h1>' +
      '<p>' + esc(c.code) + ' \u00b7 ' + qzNum(c.items.length) + ' ' + (lang === 'ar' ? 'ملف' : 'files') + '</p></header>';
    h += '<div class="qlist">';
    c.items.forEach(function (it, k) {
      var isPack = it.kind === 'pack';
      h += '<div class="row" data-mi="' + k + '">' +
        '<div class="ico">PDF</div>' +
        '<div class="txt"><div class="t" dir="auto">' + esc(it.t) + '</div>' +
        '<div class="s">' + (isPack ? (lang === 'ar' ? 'حزمة عملي' : 'Practical pack') + ' \u00b7 ' : '') +
        '<span dir="ltr">' + bytes(it.s) + '</span></div></div>' +
        '<div class="chev">\u2039</div></div>';
    });
    h += '</div></div>';
    paint(h);
    var bk = document.getElementById('mbk');
    if (bk) bk.onclick = function () { appBack(); };
    views.querySelectorAll('[data-mi]').forEach(function (el) {
      el.onclick = function () { openEntry(c.items[+el.dataset.mi]); };
    });
    setBack();
  }

  var POMO_F = Math.max(5, Math.min(90, Math.round(+(LS.getItem('pomoF') || 25)) || 25));
  var POMO_B = Math.max(1, Math.min(30, Math.round(+(LS.getItem('pomoB') || 5)) || 5));
  var pomo = {
    left: POMO_F * 60, total: POMO_F * 60,
    run: false, brk: false, timer: null, endAt: 0, wakeLock: null, msg: '',
    fmin: POMO_F, bmin: POMO_B
  };
  window.__pomo = pomo;
  function fmtClock(s) { s = Math.max(0, Math.floor(s)); var m = Math.floor(s / 60), x = s % 60; return (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x; }
  function pomoDraw() {
    var C = 2 * Math.PI * 84;
    var ring = document.getElementById('ring');
    if (ring) ring.setAttribute('stroke-dashoffset', String(C * (1 - (pomo.total ? pomo.left / pomo.total : 0))));
    var l = document.getElementById('pomoLbl'), s = document.getElementById('pomoSub'), b = document.getElementById('pomoGo');
    if (l) l.textContent = fmtClock(pomo.left);
    if (s) s.textContent = pomo.brk ? t('brk') : t('focus');
    if (b) b.textContent = pomo.run ? t('pause') : t('start');
    var m = document.getElementById('pomoMsg');
    if (m) { m.textContent = pomo.msg ? t(pomo.msg) : ''; m.className = 'pomo-msg' + (pomo.msg ? ' on' : ''); }
  }
  function pomoStopTick() { if (pomo.timer) { clearInterval(pomo.timer); pomo.timer = null; } }
  function pomoReleaseWake() { try { if (pomo.wakeLock && pomo.wakeLock.release) pomo.wakeLock.release(); } catch (e) { } pomo.wakeLock = null; }
  function pomoKeepAwake() {
    try {
      if (!navigator.wakeLock || pomo.wakeLock) return;
      navigator.wakeLock.request('screen').then(function (l) {
        pomo.wakeLock = l;
        try { l.addEventListener('release', function () { pomo.wakeLock = null; }); } catch (e) { }
      })['catch'](function () { });
    } catch (e) { }
  }
  function pomoRunTick() {
    pomoStopTick();
    pomo.timer = setInterval(pomoTick, 250);
    pomoKeepAwake();
    pomoDraw();
  }
  function pomoResume() {
    if (pomo.left <= 0) pomo.left = pomo.total;
    pomo.endAt = Date.now() + pomo.left * 1000;
    pomo.run = true; pomo.msg = '';
    pomoRunTick();
  }
  function pomoStart(isBreak) {
    pomo.brk = !!isBreak;
    pomo.total = (pomo.brk ? pomo.bmin : pomo.fmin) * 60;
    pomo.left = pomo.total;
    pomo.endAt = Date.now() + pomo.total * 1000;
    pomo.run = true; pomo.msg = '';
    pomoRunTick();
  }
  function pomoPause() { pomoStopTick(); pomo.run = false; pomoReleaseWake(); pomoDraw(); }
  function pomoReset() {
    pomoStopTick(); pomo.run = false; pomo.brk = false; pomo.endAt = 0; pomo.msg = '';
    pomo.total = pomo.fmin * 60; pomo.left = pomo.total;
    pomoReleaseWake(); pomoDraw();
  }
  function pomoTick() {
    if (!pomo.run) return;
    var left = Math.max(0, Math.ceil((pomo.endAt - Date.now()) / 1000));
    if (left <= 0) { pomoEndPhase(); return; }
    if (left !== pomo.left) { pomo.left = left; pomoDraw(); }
  }
  function pomoEndPhase() {
    pomoStopTick();
    if (!pomo.brk) {
      AUD.alarm('focus'); AUD.vib();
      pomo.msg = 'focusDone';
      pomoStart(true);
      pomo.msg = 'focusDone';
      pomoDraw();
    } else {
      AUD.alarm('brk'); AUD.vib();
      pomo.run = false; pomo.brk = false; pomo.endAt = 0;
      pomo.total = pomo.fmin * 60; pomo.left = pomo.total;
      pomo.msg = 'brkDone';
      pomoReleaseWake(); pomoDraw();
    }
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && pomo.run) pomoTick(); });
  function renderStudy() {
    var C = 2 * Math.PI * 84;
    var h = '<div class="view"><header class="hero"><h1 class="h1">' + t('study') + '</h1></header>';
    h += '<div class="study-card"><div class="pomo">';
    h += '<div class="pomo-ring"><svg width="190" height="190"><circle cx="95" cy="95" r="84" stroke="#22304C" stroke-width="10" fill="none"/>' +
      '<circle id="ring" cx="95" cy="95" r="84" stroke="#38D6C4" stroke-width="10" fill="none" stroke-linecap="round" ' +
      'stroke-dasharray="' + C + '" stroke-dashoffset="0"/></svg>' +
      '<div class="lbl" id="pomoLbl">' + fmtClock(pomo.left) + '</div>' +
      '<div class="sub" id="pomoSub">' + (pomo.brk ? t('brk') : t('focus')) + '</div></div>';
    h += '<div class="pomo-btns"><button id="pomoGo">' + (pomo.run ? t('pause') : t('start')) + '</button>' +
      '<button class="ghost" id="pomoRst">' + t('reset') + '</button></div>';
    h += '<div class="pomo-msg" id="pomoMsg"></div>';
    h += '<div class="pomo-set">' +
      '<div class="pstep"><span>' + t('focus') + '</span><button data-f="-1">−</button><b id="pF">' + pomo.fmin + '</b><button data-f="1">+</button></div>' +
      '<div class="pstep"><span>' + t('brk') + '</span><button data-b="-1">−</button><b id="pB">' + pomo.bmin + '</b><button data-b="1">+</button></div>' +
      '</div></div></div>';
    h += '<div class="section-title"><h2>' + t('upcoming') + '</h2></div><div class="study-card" style="padding:6px 16px">';
    var now = Date.now();
    EVENTS.forEach(function (e) {
      var d = new Date(e.d), diff = d - now, past = diff < 0;
      var days = Math.ceil(diff / 86400000);
      var rel = past ? '—' : (days <= 0 ? t('today') : days + ' ' + t('days'));
      var day = d.getDate(), mon = d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { month: 'short' });
      h += '<div class="ev' + (past ? ' past' : '') + '"><div class="d"><b>' + day + '</b><span>' + esc(mon) + '</span></div>' +
        '<div class="t">' + esc(lang === 'ar' ? e.ar : e.en) + '</div><div class="r">' + rel + '</div></div>';
    });
    h += '</div></div>';
    paint(h);
    setBack();
    pomoDraw();
    $('#pomoGo').onclick = function () {
      AUD.unlock();
      if (pomo.run) { pomoPause(); return; }
      pomoResume();
    };
    $('#pomoRst').onclick = function () { pomoReset(); };
    document.querySelectorAll('.pstep button').forEach(function (b) {
      b.onclick = function () {
        var d = parseInt(b.dataset.f || b.dataset.b, 10);
        if (b.dataset.f) { pomo.fmin = Math.max(5, Math.min(90, pomo.fmin + d)); LS.setItem('pomoF', pomo.fmin); }
        else { pomo.bmin = Math.max(1, Math.min(30, pomo.bmin + d)); LS.setItem('pomoB', pomo.bmin); }
        if (!pomo.run) { pomo.brk = false; pomo.total = pomo.fmin * 60; pomo.left = pomo.total; pomo.msg = ''; }
        var f = document.getElementById('pF'), e = document.getElementById('pB');
        if (f) f.textContent = pomo.fmin;
        if (e) e.textContent = pomo.bmin;
        pomoDraw();
      };
    });
  }

  var chatMsgs = [];
  var chatCtx = null;

  function renderPagesToImages(doc, n) {
    var out = [], p = 1;
    return new Promise(function (res) {
      (function next() {
        if (p > Math.min(n, doc.numPages)) { res(out); return; }
        doc.getPage(p).then(function (page) {
          var vp = page.getViewport({ scale: 1 });
          var sc = Math.min(2, 1400 / Math.max(vp.width, vp.height));
          var v = page.getViewport({ scale: sc });
          var c = document.createElement('canvas');
          c.width = Math.round(v.width); c.height = Math.round(v.height);
          page.render({ canvasContext: c.getContext('2d'), viewport: v }).promise.then(function () {
            try { out.push(c.toDataURL('image/jpeg', 0.72)); } catch (e) { }
            p++; next();
          }).catch(function () { p++; next(); });
        }).catch(function () { p++; next(); });
      })();
    });
  }

  function loadDocText(path) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      function done(v) { if (!settled) { settled = true; resolve(v); } }
      function bad(e) { if (!settled) { settled = true; reject(e || new Error('read')); } }
      function ok(doc) {
        var maxPages = Math.min(doc.numPages, 40), out = [], p = 1, total = 0;
        (function next() {
          if (p > maxPages || total > 90000) {
            var text = out.join('\n');
            var meta = { text: text, pages: Math.min(p - 1, doc.numPages), total: doc.numPages };
            if (text.replace(/\s/g, '').length < 120) {
              renderPagesToImages(doc, 3).then(function (imgs) {
                meta.images = imgs; done(meta);
              }, function () { done(meta); });
            } else { done(meta); }
            return;
          }
          doc.getPage(p).then(function (page) {
            return page.getTextContent().then(function (tc) {
              var line = tc.items.map(function (it) { return it.str; }).join(' ');
              total += line.length; out.push(line); p++; next();
            });
          }).catch(function () { p++; next(); });
        })();
      }
      function fromUrl(u) {
        pdfjsLib.getDocument({ url: u, disableFontFace: true, useSystemFonts: false }).promise.then(ok).catch(function (e) { bad(e); });
      }
      function fromB64(b64) {
        try {
          pdfjsLib.getDocument({ data: b64ToBytes(b64), disableFontFace: true, useSystemFonts: false }).promise.then(ok).catch(bad);
        } catch (e) { bad(e); }
      }
      function enc(pth) { return pth.split('/').map(function (x) { return encodeURIComponent(x); }).join('/'); }

      if (path.indexOf('local:') === 0) {
        var pr = path.split(':'), lc = pr[1], lr = pr.slice(2).join(':');
        var lu = '';
        try { lu = (window.AndroidBridge && window.AndroidBridge.localUrl) ? (window.AndroidBridge.localUrl(lc, lr) || '') : ''; } catch (e) { lu = ''; }
        function viaRel() {
          var rel = '__local/' + lc + '/' + enc(lr);
          pdfjsLib.getDocument({ url: rel, disableFontFace: true, useSystemFonts: false }).promise.then(ok).catch(function () {
            try {
              var lb = window.AndroidBridge && window.AndroidBridge.readLocalBase64 ? window.AndroidBridge.readLocalBase64(lc, lr) : '';
              if (lb && lb.length > 100) { fromB64(lb); return; }
            } catch (e) { }
            bad();
          });
        }
        if (lu) {
          pdfjsLib.getDocument({ url: lu, disableFontFace: true, useSystemFonts: false }).promise.then(ok).catch(viaRel);
        } else { viaRel(); }
        return;
      }
      if (path.indexOf('file://') === 0) { fromUrl(path); return; }
      var u = enc(path);
      pdfjsLib.getDocument({ url: u, disableFontFace: true, useSystemFonts: false }).promise.then(ok).catch(function () {
        try {
          var ab = window.AndroidBridge && window.AndroidBridge.readAssetBase64 ? window.AndroidBridge.readAssetBase64(decodeURI(path)) : '';
          if (ab && ab.length > 100) { fromB64(ab); return; }
        } catch (e) { }
        bad();
      });
    });
  }

  if (location.search.indexOf('dbg=1') > -1) { window.__dbg = { load: loadDocText, file: chooseChatFile, send: sendChat, msgs: function () { return chatMsgs; }, ctx: function () { return chatCtx; }, cfg: function () { return aiCfg(); }, free: function (q, c) { return askFree(q, c, [], 0, function () { }, function () { }); } }; }
  function chooseChatFile(path, title) {
    chatCtx = { path: path, title: title, text: '', loading: true };
    switchTab('chat');
    loadDocText(path).then(function (r) {
      if (!chatCtx || chatCtx.path !== path) return;
      chatCtx.text = r.text; chatCtx.loading = false; chatCtx.pages = r.pages; chatCtx.total = r.total;
      chatCtx.images = r.images || null;
      updateChip();
    }).catch(function () {
      if (!chatCtx || chatCtx.path !== path) return;
      chatCtx.loading = false; chatCtx.text = ''; updateChip();
    });
  }

  function updateChip() {
    var el = document.getElementById('chatChip');
    if (!el) return;
    el.innerHTML = chipHtml();
    var x = document.getElementById('chipX');
    if (x) x.onclick = function () { chatCtx = null; updateChip(); };
    var inp = document.getElementById('chatQ');
    if (inp) inp.placeholder = chatCtx ? t('askAboutFile') : t('chatPh');
  }

  function chipHtml() {
    if (!chatCtx) return '';
    var sub = chatCtx.loading ? t('loadingFile')
      : (chatCtx.text ? (chatCtx.pages || 0) + '/' + (chatCtx.total || 0) + ' ' + t('page')
        : (chatCtx.images && chatCtx.images.length ? t('scanFile') : t('noText')));
    return '<div class="chip"><span class="cico"></span><div class="ctx"><b>' + esc(chatCtx.title) + '</b><em>' + esc(sub) + '</em></div>' +
      '<button id="chipX" class="cx">' + t('removeFile') + '</button></div>';
  }

  function pickChunks(text, q, n, size) {
    size = size || 1200;
    var chunks = [], i;
    for (i = 0; i < text.length; i += size) chunks.push(text.slice(i, i + size));
    var words = (q || '').toLowerCase().match(/[\u0600-\u06FFa-z0-9]{4,}/g) || [];
    if (!words.length) return chunks.slice(0, n).join('\n\n');
    var scored = chunks.map(function (c, idx) {
      var lc = c.toLowerCase(), sc = 0;
      words.forEach(function (w) { if (lc.indexOf(w) >= 0) sc++; });
      return { i: idx, s: sc, c: c };
    }).sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    return scored.slice(0, n).map(function (x) { return x.c; }).join('\n\n');
  }
  /* ================= AI chat (v4) ================= */
  var A = {
    ar: {
      sub: 'مساعد ذكي يقرا ملفاتك ويجاوب منها',
      empty: 'اسأل أي حاجة في المنهج، أو صوّر صفحة من الكشكول واسألني فيها.',
      ph: 'اكتب سؤالك...', send: 'إرسال',
      setup: 'شغّل الذكاء الاصطناعي', setupSub: 'محتاج مفتاح مجاني من جوجل، تدخله مرة واحدة بس.',
      keyPh: 'الصق المفتاح هنا', save: 'حفظ', getKey: 'هات مفتاح مجاني',
      img: 'صورة', cam: 'صوّر دلوقتي', gal: 'من صور التليفون',
      attT: 'إرفاق حاجة للشات', attFiles: 'بنوك الأسئلة والملخصات', attPlat: 'محاضرات المنصة', attCam: 'صوّر دلوقتي', attGal: 'من صور التليفون', lpickT: 'محاضرات المنصة', lpickS: 'اختار محاضرة وأنا أسألك في أي حاجة فيها', lsearch: 'دوّر على محاضرة...', dlCourse: 'بنزّل ملفات المادة الأول...', dlOne: 'بنزّل المحاضرة...',
      think: 'بفكر...', errKey: 'الخدمة الذكية مش متاحة دلوقتي، جرّب تاني بعد شوية', errQuota: 'الخدمة مزحومة دلوقتي، جرّب تاني بعد دقيقة',
      errNet: 'مش قادر أوصل، اتأكد من النت', errGen: 'حصلت مشكلة، جرّب تاني', errDay: 'وصلت لحد أسئلة النهاردة، بكرة نكمل. تقدر تقرا المحاضرات عادي.', errOld: 'الشات الجديد محتاج تثبّت النسخة الأخيرة من التطبيق مرة واحدة من نفس اللينك، وبعدها مش هتحتاج تنزّل حاجة تاني.',
      allFiles: 'كل ملفات المادة', reading: 'بقرا الملفات...', scanFile: 'الملف ده صور، هقراه بالعين',
      settings: 'الإعدادات', model: 'الموديل', noKey: 'من غير مفتاح', ok: 'بمفتاح', close: 'قفل',
      imgNeedKey: '',
      ocrRead: 'بقرا الصورة...', ocrNone: 'مقدرتش أقرا كلام واضح في الصورة. جرّب صورة أوضح أو أقرب.',
      waitSec: 'استنى شوية بين كل سؤال، الشات المجاني بيسمح بسؤال كل 45 ثانية. جرب بعد', waiting: 'الشات المجاني بيسمح بسؤال كل ٤٥ ثانية، هستنى',
      keyHint: ''
    },
    en: {
      sub: 'An assistant that reads your files and answers from them',
      empty: 'Ask anything from the material, or photograph a notebook page.',
      ph: 'Type your question...', send: 'Send',
      setup: 'Turn on the assistant', setupSub: 'You need a free Google key. Paste it once.',
      keyPh: 'Paste the key here', save: 'Save', getKey: 'Get a free key',
      img: 'Photo', cam: 'Take a photo', gal: 'From your gallery',
      attT: 'Attach to the chat', attFiles: 'Question banks and summaries', attPlat: 'Platform lectures', attCam: 'Take a photo', attGal: 'From your gallery', lpickT: 'Platform lectures', lpickS: 'Pick a lecture and ask about anything in it', lsearch: 'Search a lecture...', dlCourse: 'Downloading the course files first...', dlOne: 'Downloading the lecture...',
      think: 'Thinking...', errKey: 'The AI service is unavailable right now, try again shortly', errQuota: 'The AI service is busy right now, try again in a minute',
      errNet: 'No connection, check your network', errGen: 'Something went wrong, try again', errDay: 'You have used today\'s questions. Reading and downloads still work.', errOld: 'The new chat needs the latest app build installed once from the same link.',
      allFiles: 'All course files', reading: 'Reading the files...', scanFile: 'Scanned file, reading it as images',
      settings: 'Settings', model: 'Model', noKey: 'no key', ok: 'keyed', close: 'Close',
      imgNeedKey: '',
      ocrRead: 'Reading the photo...', ocrNone: 'I could not read clear text in that photo. Try a sharper, closer shot.',
      waitSec: 'The free chat allows one question every 45 seconds. Try again in',
      keyHint: ''
    }
  };
  function L(k) { var d = A[lang] || A.ar; return d[k] || A.ar[k] || k; }
  var AI = { key: LS.getItem('aiKey') || (window.DATA && window.DATA.aiKey) || '', model: LS.getItem('aiModel') || (window.DATA && window.DATA.aiModel) || 'gemini-2.5-flash' };
  var chatImgs = [];
  var aiSeq = 0, aiPending = {};
  var fileTextCache = {};
  var courseIdx = { code: null, text: '', state: 'idle' };

  var leasePending = {};
  window.onAIResult = function (id, code, body) {
    if (id && id.indexOf('ls') === 0) {
      var q = leasePending[id];
      if (!q) return;
      delete leasePending[id];
      if (code >= 200 && code < 300) {
        try {
          var o = JSON.parse(body);
          var L = (o.data || {}).hostedFileContentLease || null;
          if (L && L.token && L.runtimeUrl) q.res(L); else q.rej('noLease');
        } catch (e) { q.rej('badJson'); }
      } else { q.rej('http' + code); }
      return;
    }
    var p = aiPending[id];
    if (!p) return;
    delete aiPending[id];
    if (code >= 200 && code < 300) {
      try {
        var o = JSON.parse(body);
        var txt = '';
        if (o && o.choices && o.choices.length) {
          txt = String((((o.choices || [])[0] || {}).message || {}).content || '');
        } else {
          var parts = (((o.candidates || [])[0] || {}).content || {}).parts || [];
          txt = parts.map(function (x) { return x.text || ''; }).join('');
        }
        txt = txt.replace(/\*\*/g, '').replace(/^#+\s*/gm, '').trim();
        if (!txt) { p.rej({ kind: 'gen' }); return; }
        p.res(txt.slice(0, 2500));
      } catch (e) { p.rej({ kind: 'gen' }); }
    } else if (code === 400 || code === 401 || code === 403) { p.rej({ kind: 'key' }); }
    else if (code === 429) { p.rej({ kind: 'quota' }); }
    else if (code === 0) { p.rej({ kind: 'net' }); }
    else { p.rej({ kind: 'gen' }); }
  };

  window.onImagePicked = function (dataUrl) {
    if (!dataUrl) return;
    chatImgs.push(dataUrl);
    paintAttach();
  };

  function gemini(contents, sys) {
    return new Promise(function (res, rej) {
      var id = 'ai' + (++aiSeq);
      aiPending[id] = { res: res, rej: rej };
      var body = {
        system_instruction: { parts: [{ text: sys }] },
        contents: contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 2048 }
      };
      var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(AI.model) + ':generateContent';
      try {
        if (window.AndroidBridge && window.AndroidBridge.aiHttp) {
          window.AndroidBridge.aiHttp(id, url, JSON.stringify(body), AI.key);
        } else {
          fetch(url + '?key=' + encodeURIComponent(AI.key), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
            .then(function (r) { return r.text().then(function (tx) { window.onAIResult(id, r.status, tx); }); })
            .catch(function () { window.onAIResult(id, 0, ''); });
        }
      } catch (e) { window.onAIResult(id, 0, ''); }
      setTimeout(function () { if (aiPending[id]) { delete aiPending[id]; rej({ kind: 'net' }); } }, 190000);
    });
  }

  function courseOfCtx() {
    if (!chatCtx || !chatCtx.path) return null;
    var p = chatCtx.path;
    if (p.indexOf('local:') === 0) return p.split(':')[1];
    return null;
  }

  function indexCourse(code, q) {
    return new Promise(function (resolve) {
      if (courseIdx.code === code && courseIdx.state === 'ready') return resolve(courseIdx.text);
      var files = localFiles(code).filter(function (f) { return /\.pdf$/i.test(f.n); });
      if (!files.length) return resolve('');
      var words = (q || '').toLowerCase().match(/[\u0600-\u06FFa-z0-9]{3,}/g) || [];
      files.sort(function (a, b) {
        var sa = 0, sb = 0, la = a.n.toLowerCase(), lb = b.n.toLowerCase();
        words.forEach(function (w) { if (la.indexOf(w) >= 0) sa++; if (lb.indexOf(w) >= 0) sb++; });
        return sb - sa;
      });
      files = files.slice(0, 22);
      var out = [], i = 0;
      function step() {
        if (i >= files.length) {
          courseIdx = { code: code, text: out.join('\n\n'), state: 'ready' };
          return resolve(courseIdx.text);
        }
        var f = files[i++];
        var key = code + ':' + f.p;
        if (fileTextCache[key] != null) { out.push('### ' + f.n + '\n' + fileTextCache[key]); return step(); }
        loadDocText('local:' + code + ':' + f.p).then(function (r) {
          var tx = (r.text || '').slice(0, 20000);
          fileTextCache[key] = tx;
          out.push('### ' + f.n + '\n' + tx);
          step();
        }).catch(function () { step(); });
      }
      step();
    });
  }

  function sysPrompt() {
    return 'You are the study assistant inside "Radiography", an offline study app used by a first-year Radiography student at Nile Valley University, Faculty of Science (Egypt). ' +
      'Answer in the language the student writes in (Egyptian colloquial Arabic or English), matching their tone, and keep it clear and short unless they ask for detail. ' +
      'Use plain text: short paragraphs and simple "-" bullets, no markdown headings, no asterisks. ' +
      'When CONTEXT from their course files is provided, build the answer on it and name the file it came from. ' +
      'If the context does not contain the answer, say so plainly and then answer from general radiography knowledge, marked as not from their files. ' +
      'If they send a photo of a notebook or a slide, read the Arabic/English text in it and work from that. ' +
      'Never invent page numbers, doctor names or exam dates. ' +
      'Be accurate above all: if you are not sure, say what you are unsure about instead of guessing. ' +
      'Answer like a sharp teaching assistant: get to the point in the first line, then the detail. ' +
      'For radiology and anatomy terms give the English term in brackets next to the Arabic one. ' +
      'Use short sentences. No filler, no repeating the question, no long introductions.';
  }

  function renderChat() {
    var h = '<div class="view chatview"><header class="hero" style="padding-bottom:8px">' +
      '<div class="chathead"><h1 class="h1">' + t('chat') + '</h1>' +
      '</div>' +
      '<div class="date">' + esc(L('sub')) + '</div></header>';
    h += '<div id="chatWrap"><div id="chatList" class="chat-list"></div></div>';
    h += '<div id="chatChip">' + chipHtml() + '</div>';
    h += '<div id="chatAttach" class="attach"></div>';
    h += '<div class="chat-input"><button id="chatPick" class="cpick" aria-label="attach">＋</button>' +
      '<input id="chatQ" placeholder="' + esc(L('ph')) + '" autocomplete="off">' +
      '<button id="chatSend">' + esc(L('send')) + '</button></div></div>';
    paint(h);
    setBack();
    drawChat();
    paintAttach();
    $('#chatSend').onclick = sendChat;
    $('#chatQ').onkeydown = function (e) { if (e.key === 'Enter') sendChat(); };
    $('#chatPick').onclick = attachSheet;
    updateChip();
  }

  function attachSheet() {
    var old = document.getElementById('attSheet');
    if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'attSheet';
    d.className = 'sheet';
    d.innerHTML = '<div class="sheetin">' +
      '<h3>' + esc(L('attT')) + '</h3>' +
      '<div class="srow" style="flex-direction:column;align-items:stretch;gap:10px">' +
      '<button id="attFiles">' + esc(L('attFiles')) + '</button>' +
      '<button id="attPlat" class="ghost">' + esc(L('attPlat')) + '</button>' +
      '<button id="attGal" class="ghost">' + esc(L('attGal')) + '</button>' +
      '<button id="attCam" class="ghost">' + esc(L('attCam')) + '</button>' +
      '<button id="attClose" class="ghost">' + esc(L('close')) + '</button>' +
      '</div></div>';
    document.body.appendChild(d);
    document.getElementById('attFiles').onclick = function () { d.remove(); renderPicker(); };
    document.getElementById('attPlat').onclick = function () { d.remove(); renderLecturePicker(); };
    document.getElementById('attGal').onclick = function () { d.remove(); pickPhoto('gallery'); };
    document.getElementById('attCam').onclick = function () { d.remove(); pickPhoto('camera'); };
    document.getElementById('attClose').onclick = function () { d.remove(); };
    d.onclick = function (e) { if (e.target === d) d.remove(); };
  }

  function dlOverlay(msg) {
    var old = document.getElementById('dlOv');
    if (old) old.remove();
    var d = document.createElement('div');
    d.id = 'dlOv'; d.className = 'dlov';
    d.innerHTML = '<div class="dlovin"><div id="dlOvT">' + esc(msg || L('dlCourse')) + '</div>' +
      '<div class="dlbar"><i id="dlFill"></i></div>' +
      '<button id="dlGo" class="dlbtn" style="display:none"></button></div>';
    document.body.appendChild(d);
  }
  function dlOverlayClose() {
    var d = document.getElementById('dlOv');
    if (d) d.remove();
  }

  function renderLecturePicker() {
    var all = [];
    (D.courses || []).forEach(function (c) {
      var code = (c.code || '').toUpperCase();
      var loc = localFiles(code), have = {};
      loc.forEach(function (f) { have[f.p] = 1; });
      var list = loc.length ? loc.map(function (f) { return { n: f.n, z: f.p, s: f.s }; })
        : (c.lect || []).map(function (l) { return { n: l.n, z: l.z, s: l.s, f: l.f, a: l.a }; });
      list.forEach(function (l) { all.push({ code: code, c: c, n: l.n, z: l.z, s: l.s, f: l.f, a: l.a, got: !!have[l.z] }); });
    });
    var h = '<div class="view"><header class="hero"><h1 class="h1">' + L('lpickT') + '</h1>' +
      '<div class="date">' + esc(L('lpickS')) + '</div></header>' +
      '<div class="lpick"><input id="lq" class="lsearch" placeholder="' + esc(L('lsearch')) + '" autocomplete="off">' +
      '<div id="lrows"></div></div></div>';
    markTab('chat');
    paint(h);
    setBack();
    function draw() {
      var q = (document.getElementById('lq').value || '').trim().toLowerCase();
      var out = '', last = '';
      all.forEach(function (it, i) {
        if (q && it.n.toLowerCase().indexOf(q) < 0) return;
        if (!q && it.code !== last) { out += '<div class="lgroup">' + esc(it.code) + '</div>'; last = it.code; }
        out += '<div class="row" data-lp="' + i + '"><div class="ico">PDF</div>' +
          '<div class="txt"><div class="t" dir="auto">' + esc(it.n) + '</div>' +
          '<div class="s">' + (it.got ? t('saved') + ' · ' : '') + '<span dir="ltr">' + bytes(it.s) + '</span>' + '</div></div>' +
          '<div class="chev">' + (it.got ? '\u2039' : '\u2913') + '</div></div>';
      });
      var box = document.getElementById('lrows');
      box.innerHTML = out || '<div class="empty">' + t('empty') + '</div>';
      box.querySelectorAll('[data-lp]').forEach(function (el) {
        el.onclick = function () {
          var it = all[+el.dataset.lp];
          if (!it) return;
          if (it.got) { chooseChatFile('local:' + it.code + ':' + it.z, it.n); return; }
          dlOverlay(t('dlOne'));
          fetchLecture(it.c, it, function () {
            dlOverlayClose();
            chooseChatFile('local:' + it.code + ':' + it.z, it.n);
          }, function () { dlOverlayClose(); });
        };
      });
    }
    document.getElementById('lq').oninput = draw;
    draw();
  }

  function pickPhoto(mode) {
    try { if (window.AndroidBridge && window.AndroidBridge.pickImage) window.AndroidBridge.pickImage(mode); } catch (e) { }
  }

  function paintAttach() {
    var el = document.getElementById('chatAttach');
    if (!el) return;
    if (!chatImgs.length) { el.innerHTML = ''; el.style.display = 'none'; return; }
    el.style.display = 'flex';
    el.innerHTML = chatImgs.map(function (u, i) {
      return '<div class="thumb"><img src="' + u + '"><button data-x="' + i + '">×</button></div>';
    }).join('');
    el.querySelectorAll('[data-x]').forEach(function (b) {
      b.onclick = function () { chatImgs.splice(+b.dataset.x, 1); paintAttach(); };
    });
  }

  function drawChat() {
    var list = document.getElementById('chatList');
    if (!list) return;
    var h = '';
    if (!chatMsgs.length) h = '<div class="hint" style="padding:26px 24px">' + esc(L('empty')) + '</div>';
    chatMsgs.forEach(function (m) {
      h += '<div class="bubble ' + m.role + '">';
      if (m.imgs && m.imgs.length) {
        h += m.imgs.map(function (u) { return '<img class="bimg" src="' + u + '">'; }).join('');
      }
      h += fmt(m.text) + '</div>';
    });
    list.innerHTML = h;
    var w = document.getElementById('chatWrap');
    if (w) w.scrollTop = w.scrollHeight;
  }

  function fmt(s) {
    var out = esc(s || '');
    out = out.replace(/\*\*(.+?)\*\*/g, '$1');
    out = out.replace(/^\s*#{1,6}\s*(.+)$/gm, '$1');
    out = out.replace(/^\s*[-*•]\s+/gm, '• ');
    out = out.replace(/\n{3,}/g, '\n\n');
    return out.replace(/\n/g, '<br>');
  }

  function showSetupCard() { }
  function openAISettings() { }

  function sendChat() {
    var inp = document.getElementById('chatQ');
    var q = (inp.value || '').trim();
    if (!q && !chatImgs.length) return;
    inp.value = '';
    var imgs = chatImgs.slice();
    chatImgs = [];
    paintAttach();
    chatMsgs.push({ role: 'me', text: q, imgs: imgs });
    chatMsgs.push({ role: 'ai', text: L('think') });
    drawChat();
    var idx = chatMsgs.length - 1;
    var code = courseOfCtx();

    var ctxP;
    if (chatCtx && chatCtx.text) ctxP = Promise.resolve(chatCtx.text);
    else if (chatCtx && code) { chatMsgs[idx].text = L('reading'); drawChat(); ctxP = indexCourse(code, q); }
    else ctxP = Promise.resolve('');

    ctxP.then(function (full) {
      var cap = 3400;
      var ctx = '';
      if (full) ctx = '\n\nCONTEXT FROM THE STUDENT\'S FILES:\n' + pickChunks(full, q, 4, 1400).slice(0, cap);
      var hist = [];
      chatMsgs.slice(0, idx - 1).slice(-8).forEach(function (m) {
        if (!m.text || m.text === L('think') || m.text === L('reading')) return;
        hist.push({ role: m.role === 'me' ? 'user' : 'assistant', content: m.text });
      });

      if (true) {
        if (!imgs.length && chatCtx && chatCtx.images && chatCtx.images.length && !ctx) {
          return askVision(idx, q, '', hist, chatCtx.images);
        }
        if (!imgs.length) return askLive(idx, q, ctx, hist);
        chatMsgs[idx].text = L('ocrRead'); drawChat();
        return askVision(idx, q, ctx, hist, imgs);
      }

      var contents = hist.map(function (m) { return { role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }; });
      var parts = [];
      if (ctx) parts.push({ text: ctx });
      parts.push({ text: (q || 'اشرح لي الصورة دي') });
      imgs.forEach(function (u) { parts.push({ inline_data: { mime_type: 'image/jpeg', data: u.split(',')[1] || '' } }); });
      contents.push({ role: 'user', parts: parts });
      return gemini(contents, sysPrompt()).then(function (ans) { chatMsgs[idx].text = ans; drawChat(); });
    }).catch(function (e) {
      var k = (e && e.kind) || 'gen';
      chatMsgs[idx].text = L(k === 'old' ? 'errOld' : k === 'day' ? 'errDay' : k === 'key' || k === 'auth' ? 'errKey' : k === 'quota' ? 'errQuota' : k === 'net' ? 'errNet' : 'errGen');
      drawChat();
    });
  }

  var ocrWorker = null;
  function ocrOne(dataUrl) {
    return new Promise(function (res) {
      function run() {
        ocrWorker.recognize(dataUrl).then(function (r) { res((r && r.data && r.data.text) || ''); })
          .catch(function () { res(''); });
      }
      if (ocrWorker) return run();
      if (!window.Tesseract) return res('');
      window.Tesseract.createWorker('ara+eng', 1, {
        workerPath: 'ocr/worker.min.js',
        corePath: 'ocr',
        langPath: 'ocr',
        gzip: false
      }).then(function (w) { ocrWorker = w; run(); }).catch(function () { res(''); });
    });
  }
  function ocrAll(imgs) {
    var out = '';
    return imgs.reduce(function (p, u) {
      return p.then(function () { return ocrOne(u).then(function (t) { if (t) out += t + '\n'; }); });
    }, Promise.resolve()).then(function () { return out; });
  }

  var AIQ = { chain: Promise.resolve(), busy: 0 };
  function aiCfg() {
    var d = (window.DATA && window.DATA.ai) || null;
    if (d && d.base && d.model) return d;
    return { base: 'https://text.pollinations.ai', model: 'openai-fast', key: '', path: '/openai', body: 'poll' };
  }
  function aiCacheGet(k) {
    try {
      var m = JSON.parse(LS.getItem('aiCache') || '{}');
      var e = m[k];
      if (e && (Date.now() - e.t) < 7 * 864e5) return e.a;
    } catch (err) { }
    return null;
  }
  function aiCacheSet(k, a) {
    try {
      var m = JSON.parse(LS.getItem('aiCache') || '{}');
      m[k] = { a: a, t: Date.now() };
      var ks = Object.keys(m);
      if (ks.length > 80) { ks.sort(function (x, y) { return m[x].t - m[y].t; }); for (var i = 0; i < ks.length - 80; i++) delete m[ks[i]]; }
      LS.setItem('aiCache', JSON.stringify(m));
    } catch (err) { }
  }
  function aiQuotaKey() { try { return 'aiq_' + new Date().toISOString().slice(0, 10); } catch (e) { return 'aiq'; } }
  function aiQuotaLeft() {
    try { var v = parseInt(LS.getItem(aiQuotaKey()) || '0', 10); return 60 - (isNaN(v) ? 0 : v); } catch (e) { return 60; }
  }
  function aiQuotaUse() {
    try { var v = parseInt(LS.getItem(aiQuotaKey()) || '0', 10); LS.setItem(aiQuotaKey(), String((isNaN(v) ? 0 : v) + 1)); } catch (e) { }
  }
  function aiHash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + '_' + str.length;
  }

  function aiPost(cfg, msgs, opts) {
    opts = opts || {};
    var url = cfg.base.replace(/\/$/, '') + (cfg.path || '/chat/completions');
    var payload = { model: opts.model || cfg.model, messages: msgs, temperature: 0.3 };
    if (cfg.body !== 'poll') payload.max_tokens = opts.maxTokens || 900;
    if (opts.extra) { for (var k in opts.extra) payload[k] = opts.extra[k]; }
    var body = JSON.stringify(payload);
    var headers = { 'Content-Type': 'application/json' };
    if (cfg.key) headers['Authorization'] = 'Bearer ' + cfg.key;

    function shape(o) {
      var t = (((o.choices || [])[0] || {}).message || {}).content || '';
      t = String(t).replace(/\*\*/g, '').replace(/^#+\s*/gm, '').trim();
      if (!t) throw { kind: 'gen', status: 0 };
      return t.slice(0, 2500);
    }

    function viaFetch() {
      var ctl = null, tid = null;
      try { ctl = new AbortController(); } catch (e) { }
      var fo = { method: 'POST', headers: headers, body: body };
      if (ctl) fo.signal = ctl.signal;
      tid = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) { } }, 75000);
      return fetch(url, fo).then(function (r) {
        if (tid) clearTimeout(tid);
        if (r.status === 401 || r.status === 403) throw { kind: 'auth', status: r.status };
        if (r.status === 402 || r.status === 429 || r.status === 503) {
          return r.text().then(function (t) {
            var m = /retry[- ]?after["\s:]*(\d+)/i.exec(t || '');
            throw { kind: 'quota', wait: m ? parseInt(m[1], 10) : 45 };
          });
        }
        if (!r.ok) throw { kind: 'gen', status: r.status };
        return r.json();
      }).catch(function (e) {
        if (e && e.kind) throw e;
        if (cfg.key && cfg.body !== 'poll') throw { kind: 'old' };
        throw { kind: 'net' };
      }).then(shape);
    }

    function viaBridge() {
      return new Promise(function (res, rej) {
        var id = 'ai' + (++aiSeq);
        var done = false;
        aiPending[id] = { res: function (v) { done = true; res(v); }, rej: function (e) { done = true; rej(e); } };
        try { window.AndroidBridge.aiHttp(id, url, body, cfg.key || ''); }
        catch (e) { delete aiPending[id]; rej({ kind: 'net' }); return; }
        setTimeout(function () {
          if (!done && aiPending[id]) { delete aiPending[id]; rej({ kind: 'slow' }); }
        }, 22000);
        setTimeout(function () {
          if (!done && aiPending[id]) { delete aiPending[id]; rej({ kind: 'net' }); }
        }, 95000);
      });
    }

    var bridgeOk = false;
    try { bridgeOk = !!(window.AndroidBridge && window.AndroidBridge.aiHttp && window.AndroidBridge.authStyle && window.AndroidBridge.authStyle() >= 2); } catch (e) { }
    if (bridgeOk) {
      return viaBridge().catch(function (e) {
        if (e && (e.kind === 'slow' || e.kind === 'net')) return viaFetch();
        throw e;
      });
    }
    return viaFetch();
  }

  function askFree(q, ctx, hist, depth, onDelta, onWait, opts) {
    depth = depth || 0;
    var cfg = aiCfg();
    var msgs = [{ role: 'system', content: sysPrompt() }];
    (hist || []).slice(-6).forEach(function (m) { msgs.push(m); });
    msgs.push({ role: 'user', content: (ctx ? ctx + '\n\n' : '') + (q || '') });
    var ck = aiHash(cfg.model + '|' + (ctx ? ctx.length : 0) + '|' + (q || ''));
    var hit = aiCacheGet(ck);
    if (hit && depth === 0) { if (onDelta) onDelta(hit); return Promise.resolve(hit); }
    if (aiQuotaLeft() <= 0) { throw { kind: 'day' }; }

    var run = function () { return aiPost(cfg, msgs, { model: opts && opts.model, extra: opts && opts.extra }); };
    var p = AIQ.chain.then(run, run);
    AIQ.chain = p.then(function () { }, function () { });

    return p.then(function (t) {
      aiQuotaUse();
      aiCacheSet(ck, t);
      if (onDelta) onDelta(t);
      return t;
    }, function (e) {
      var k = (e && e.kind) || 'gen';
      if ((k === 'quota' || k === 'gen') && depth < 2) {
        var w = (e && e.wait) || (k === 'quota' ? 45 : 3);
        if (onWait) onWait(w);
        return new Promise(function (res) { setTimeout(res, Math.min(w + 2, 70) * 1000); })
          .then(function () { return askFree(q, ctx, hist, depth + 1, onDelta, onWait, opts); });
      }
      throw e;
    });
  }

  function shrinkImg(u, cb) {
    var fired = false;
    function once(v) { if (!fired) { fired = true; cb(v); } }
    setTimeout(function () { once(u); }, 12000);
    try {
      var im = new Image();
      im.onload = function () {
        try {
          var w = im.width, h = im.height, mx = 1000;
          if (w > mx || h > mx) { var sc = Math.min(mx / w, mx / h); w = Math.round(w * sc); h = Math.round(h * sc); }
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(im, 0, 0, w, h);
          once(c.toDataURL('image/jpeg', 0.72));
        } catch (e) { once(u); }
      };
      im.onerror = function () { once(u); };
      im.src = u;
    } catch (e) { once(u); }
  }

  function askVision(idx, q, ctx, hist, imgs) {
    var cfg = aiCfg();
    var vmodel = (window.DATA && window.DATA.ai && window.DATA.ai.vision) || 'nvidia/nemotron-3.5-super-vl-120b-a12b';
    var done = 0, parts = [];
    var last = 0;
    function delta(txt) { var n = Date.now(); chatMsgs[idx].text = txt; if (n - last > 120) { last = n; drawChat(); } }
    function wait(sec) {
      var left = sec;
      (function tick() { chatMsgs[idx].text = L('waiting') + ' ' + left + 'ث'; drawChat(); if (left-- > 0) setTimeout(tick, 1000); })();
    }
    return new Promise(function (res) {
      imgs.slice(0, 3).forEach(function (u, i) {
        shrinkImg(u, function (small) {
          parts.push({ type: 'image_url', image_url: { url: small } });
          if (++done === Math.min(imgs.length, 3)) res(parts);
        });
      });
    }).then(function (imgsParts) {
      var msgs = [{ role: 'system', content: sysPrompt() }];
      (hist || []).slice(-4).forEach(function (m) { msgs.push(m); });
      var content = [{ type: 'text', text: (ctx ? ctx + '\n\n' : '') + (q || 'اقرا الصورة دي وحل السؤال اللي فيها، واشرح الإجابة.') }];
      imgsParts.forEach(function (p) { content.push(p); });
      msgs.push({ role: 'user', content: content });
      return aiPost(cfg, msgs, { model: vmodel, extra: { chat_template_kwargs: { enable_thinking: false } }, maxTokens: 1200 });
    }).then(function (t) {
      chatMsgs[idx].text = t; drawChat(); return t;
    }).catch(function (e) {
      var k = (e && e.kind) || 'gen';
      chatMsgs[idx].text = L(k === 'old' ? 'errOld' : k === 'day' ? 'errDay' : k === 'key' || k === 'auth' ? 'errKey' : k === 'quota' ? 'errQuota' : k === 'net' ? 'errNet' : 'errGen');
      drawChat();
    });
  }

  function askLive(idx, q, ctx, hist) {
    var last = 0;
    function delta(txt) {
      var now = Date.now();
      chatMsgs[idx].text = txt;
      if (now - last > 120) { last = now; drawChat(); }
    }
    function wait(sec) {
      var left = sec;
      function tick() {
        chatMsgs[idx].text = L('waiting') + ' ' + left + 'ث';
        drawChat();
        if (left-- > 0) setTimeout(tick, 1000);
      }
      tick();
    }
    return askFree(q, ctx, hist, 0, delta, wait).then(function (a) {
      chatMsgs[idx].text = a; drawChat(); return a;
    });
  }

  function openUrl(u) {
    try { if (window.AndroidBridge && window.AndroidBridge.openUrl) { window.AndroidBridge.openUrl(u); return; } } catch (e) {}
    location.href = u;
  }

  function renderSearch() {
    var h = '<div class="view"><div class="searchbox"><input id="q" placeholder="' + esc(t('searchPh')) + '" autocomplete="off"></div>' +
      '<div id="results"><div class="hint">' + t('searchHint') + '</div></div></div>';
    paint(h); setBack();
    var q = $('#q');
    q.oninput = function () { doSearch(q.value.trim()); };
    setTimeout(function () { try { q.focus(); } catch (e) {} }, 250);
  }

  function doSearch(term) {
    var out = document.getElementById('results');
    if (!term || term.length < 2) { out.innerHTML = '<div class="hint">' + t('searchHint') + '</div>'; return; }
    var q = term.toLowerCase(), hits = [];
    (D.courses || []).forEach(function (c, ci) {
      (c.files || []).forEach(function (f, fi) {
        if ((f.t || '').toLowerCase().indexOf(q) > -1) hits.push({ t: f.t, s: (c.name || nm(c)) + ' · ' + '<span dir="ltr">' + bytes(f.s) + '</span>', c: ci, f: fi });
      });
    });
    (D.banks || []).forEach(function (b, bi) {
      if ((b.t || '').toLowerCase().indexOf(q) > -1) hits.push({ t: b.t, s: b.d || '', bank: bi });
    });
    if (!hits.length) { out.innerHTML = '<div class="hint">' + t('noRes') + ' «' + esc(term) + '».</div>'; return; }
    var h = '<div class="rows stagger">';
    hits.slice(0, 60).forEach(function (x, i) {
      h += '<div class="row" data-c="' + (x.c == null ? '' : x.c) + '" data-f="' + (x.f == null ? '' : x.f) + '" data-b="' + (x.bank == null ? '' : x.bank) + '" style="animation-delay:' + (i * 25) + 'ms">' +
        '<div class="ico">' + (x.bank != null ? '✦' : 'PDF') + '</div>' +
        '<div class="txt"><div class="t">' + esc(x.t) + '</div><div class="s">' + esc(x.s) + '</div></div><div class="chev">‹</div></div>';
    });
    out.innerHTML = h + '</div>';
    out.querySelectorAll('[data-b]').forEach(function (el) {
      el.onclick = function () {
        if (el.dataset.b !== '') return openBank(+el.dataset.b);
        var c = D.courses[+el.dataset.c], f = c.files[+el.dataset.f];
        openPdf(f.p, f.t);
      };
    });
  }

  function drawImgsTab(body, c) {
    var list = c.imgs || [], h = '<div class="imgs">';
    list.forEach(function (m, k) {
      h += '<div class="imgc" data-img="' + k + '">' +
        '<div class="ic1">PDF</div>' +
        '<div class="itx"><div class="it">' + esc(m.t || '') + '</div>' +
        '<div class="is">' + (m.n ? esc(String(m.n)) + ' ' + t('imgCount') : '') + (m.n ? ' · ' + t('imgQ') : '') + (m.sz ? ' · <span dir="ltr">' + esc(m.sz) + '</span>' : '') + '</div></div>' +
        '<button class="igo">' + ((m.cs && m.cs.length) || m.u ? t('imgOpen') : t('imgNA')) + '</button></div>';
    });
    body.innerHTML = h + '</div>';
    body.querySelectorAll('[data-img]').forEach(function (el) {
      el.onclick = function () { var m = list[+el.dataset.img]; if (!m) return; if (m.cs && m.cs.length) openChunked(m); else if (m.u) openPdf(m.u, m.t, null, m.z); };
    });
  }
  function openCourse(i) {
    var c = D.courses[i], cur = 'files';
    function draw() {
      var h = '<div class="view"><header class="detail-head" style="--c1:' + (c.color1 || '#1E3A8A') + ';--c2:' + (c.color2 || '#0E7490') + '">' +
        '<div class="back" id="bk">›</div><h1>' + esc(c.name || nm(c)) + '</h1><p>' + esc(c.code) + ' · ' + (((c.lect && c.lect.length) || (c.files || []).length)) + ' ' + t('file') + '</p></header>' +
        '<div class="tabs"><button data-t="files" class="' + (cur === 'files' ? 'on' : '') + '">' + t('files') + '</button>' +
        '<button data-t="notes" class="' + (cur === 'notes' ? 'on' : '') + '">' + t('notes') + '</button>' +
        '<button data-t="quiz" class="' + (cur === 'quiz' ? 'on' : '') + '">' + t('quizzes') + '</button>' +
        (((c.imgs || []).length) ? '<button data-t="imgs" class="' + (cur === 'imgs' ? 'on' : '') + '">' + t('images') + '</button>' : '') +
        '</div><div id="tabbody"></div></div>';
      paint(h);
      $('#bk').onclick = function () { switchTab('platform'); };
      views.querySelectorAll('.tabs button').forEach(function (b) {
        b.onclick = function () { cur = b.dataset.t; draw(); };
      });
      var body = document.getElementById('tabbody');
      if (cur === 'files') { drawFilesTab(body, c); return; }
      if (cur === 'imgs') { drawImgsTab(body, c); return; }
      var list = cur === 'notes' ? (c.notes || []) : (c.quizzes || []);
      if (!list.length) { body.innerHTML = '<div class="empty">' + t('empty') + '</div>'; return; }
      if (cur === 'files') {
        var h2 = '<div class="rows stagger">';
        list.forEach(function (f, k) {
          h2 += '<div class="row" data-k="' + k + '" style="animation-delay:' + (k * 30) + 'ms">' +
            '<div class="ico">PDF</div><div class="txt"><div class="t">' + esc(f.t) + '</div><div class="s">' + '<span dir="ltr">' + bytes(f.s) + '</span>' + '</div></div><div class="chev">‹</div></div>';
        });
        body.innerHTML = h2 + '</div>';
        body.querySelectorAll('[data-k]').forEach(function (el) {
          el.onclick = function () { var f = list[+el.dataset.k]; openPdf(f.p, f.t); };
        });
      } else {
        var h3 = '';
        list.forEach(function (n) { h3 += '<div class="note"><div class="nt">' + esc(n.t) + '</div><div class="nd">' + esc(n.d || '') + '</div></div>'; });
        body.innerHTML = h3;
      }
    }
    push(renderPlatform); draw();
  }
  function localFiles(code) {
    try {
      if (!window.AndroidBridge || !window.AndroidBridge.listCourseFiles) return [];
      return JSON.parse(window.AndroidBridge.listCourseFiles(code)) || [];
    } catch (e) { return []; }
  }
  function openLocal(code, z, name) {
    var u = '';
    try { if (window.AndroidBridge && window.AndroidBridge.localUrl) u = window.AndroidBridge.localUrl(code, z) || ''; } catch (e) { }
    openPdf(u || ('local:' + code + ':' + z), name, 'local:' + code + ':' + z);
  }

  var PACKS = {
    EFR01: [{ f: 'file-01M94HAFD5SGFND6GRT9A9BJMH', a: 'efr01-public-administration.zip' }],
    OFRSR002: [{ f: 'file-01M94HAFD5SGFND6GRT9A9BJMH', a: 'ofrsr002-basics-of-scientific-research.zip' }],
    RIRP202: [{ f: 'file-01M94HAFD5SGFND6GRT9A9BJMH', a: 'rirp202-radiation-physics-instrumentation.zip' }],
    RIBR201: [{ f: 'file-01M94HAFD5SGFND6GRT9A9BJMH', a: 'ribr201-basic-radiation-technique.zip' }],
    OFRME200: [{ f: 'file-01M94HBC6NZEA7WKSWDKNFM005', a: 'ofrme200-mechatronics-engineering.zip' }],
    RIDR203: [{ f: 'file-01M94HBCE4J8CX5ZXFJDC1NY9K', a: 'ridr203-dark-room-techniques.zip' }],
    RIAA204: [
      { f: 'file-01M94HBCP835K9ERGN9D8W6TR2', a: 'riaa204-part-1.zip' },
      { f: 'file-01M94HBEH275TPBC4ZZQ6PQCA4', a: 'riaa204-part-2.zip' }
    ],
    RIRP205: [
      { f: 'file-01M94HBD6G1KYZS2T1GDMM6P8Z', a: 'rirp205-part-1.zip' },
      { f: 'file-01M94HBERP0M0EHKC14RRHN9YP', a: 'rirp205-part-2.zip' }
    ]
  };
  var LEASE_URL = 'https://api.instinct.com/-/api/graphql';
  var LEASE_Q = 'mutation PackLease($id: ID!) { hostedFileContentLease(id: $id, live: true) { token runtimeUrl expiresAt } }';
  var leaseSeq = 0;

  function mintLease(fileId) {
    return new Promise(function (res, rej) {
      if (!window.AndroidBridge || !window.AndroidBridge.aiHttp) { rej('noBridge'); return; }
      var id = 'ls' + (++leaseSeq);
      leasePending[id] = { res: res, rej: rej };
      try {
        window.AndroidBridge.aiHttp(id, LEASE_URL, JSON.stringify({ query: LEASE_Q, variables: { id: fileId } }), '');
      } catch (e) { delete leasePending[id]; rej('bridge'); return; }
      setTimeout(function () { if (leasePending[id]) { delete leasePending[id]; rej('timeout'); } }, 25000);
    });
  }

  function packOf(code) { return PACKS[(code || '').toUpperCase()] || null; }

  function fetchLecture(c, l, done, onFail) {
    if (!window.AndroidBridge || !window.AndroidBridge.startDownload) { if (onFail) onFail(); return; }
    if (l && l.u) { downloadDirect(c.code, l.u, done, onFail); return; }
    if (l && l.f && l.a) { downloadAsset(c.code, l.f, l.a, done, onFail); return; }
    if (packOf(c.code) || c.pack) { ensurePack(c, null, done); return; }
    if (onFail) onFail();
  }

  function downloadDirect(key, url, done, onFail) {
    window.AndroidBridge.startDownload(key, url);
    var iv = setInterval(function () {
      var st = { state: 'idle', pct: 0 };
      try { st = JSON.parse(window.AndroidBridge.downloadStatus(key)); } catch (e) { }
      var fill = document.getElementById('dlFill');
      if (fill) fill.style.width = (st.pct || 0) + '%';
      if (st.state === 'done') { clearInterval(iv); if (done) done(); }
      else if (st.state && st.state.indexOf('error') === 0) { clearInterval(iv); if (onFail) onFail(); }
    }, 400);
  }

  function downloadAsset(key, fileId, asset, done, onFail) {
    mintLease(fileId).then(function (L) {
      var base = L.runtimeUrl.replace(/\/[^\/]*$/, '');
      var url = base + '/' + asset + '?lease=' + encodeURIComponent(L.token);
      window.AndroidBridge.startDownload(key, url);
      var iv = setInterval(function () {
        var st = { state: 'idle', pct: 0 };
        try { st = JSON.parse(window.AndroidBridge.downloadStatus(key)); } catch (e) { }
        var fill = document.getElementById('dlFill');
        if (fill) fill.style.width = (st.pct || 0) + '%';
        if (st.state === 'done') { clearInterval(iv); if (done) done(); }
        else if (st.state && st.state.indexOf('error') === 0) { clearInterval(iv); if (onFail) onFail(); }
      }, 400);
    }).catch(function () { if (onFail) onFail(); });
  }

  function ensurePack(c, body, done) {
    var parts = packOf(c.code);
    var go = document.getElementById('dlGo');
    var fill = document.getElementById('dlFill');
    function fail() {
      var g = document.getElementById('dlGo');
      if (g) { g.disabled = false; g.textContent = t('dlAll'); }
      var s2 = document.querySelector('.dls'); if (s2) s2.textContent = t('dlFail');
      if (fill) fill.style.width = '0%';
    }
    if (!parts) { fail(); return; }
    if (!window.AndroidBridge || !window.AndroidBridge.startDownload) { fail(); return; }
    var i = 0, total = parts.length;
    function step() {
      if (i >= total) { if (fill) fill.style.width = '100%'; if (done) done(); return; }
      var p = parts[i];
      var basePct = Math.round(i * 100 / total);
      mintLease(p.f).then(function (L) {
        var base = L.runtimeUrl.replace(/\/[^\/]*$/, '');
        var url = base + '/' + p.a + '?lease=' + encodeURIComponent(L.token);
        window.AndroidBridge.startDownload(c.code, url);
        var iv = setInterval(function () {
          var st = { state: 'idle', pct: 0 };
          try { st = JSON.parse(window.AndroidBridge.downloadStatus(c.code)); } catch (e) { }
          if (fill) fill.style.width = (basePct + (st.pct || 0) / total) + '%';
          if (st.state === 'done') { clearInterval(iv); i++; step(); }
          else if (st.state && st.state.indexOf('error') === 0) { clearInterval(iv); fail(); }
        }, 500);
      }).catch(function () { fail(); });
    }
    if (go) { go.disabled = true; go.textContent = t('dlWait'); }
    step();
  }

  function wkCur(c) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var d = c.wkd || {}, best = null, bestT = -1;
    Object.keys(d).forEach(function (k) {
      var dt = new Date(d[k] + 'T00:00:00');
      if (!isNaN(dt.getTime()) && dt <= today && dt.getTime() > bestT) { bestT = dt.getTime(); best = k; }
    });
    return best;
  }
  function drawFilesTab(body, c) {
    var have = {};
    localFiles(c.code).forEach(function (f) { have[f.p] = f; });
    var lect = (c.lect || []).slice();
    if (!lect.length) { body.innerHTML = '<div class="empty">' + t('noFiles') + '</div>'; return; }
    var cw = wkCur(c);
    var byW = {};
    lect.forEach(function (l) { var w = String(l.wk || '0'); (byW[w] = byW[w] || []).push(l); });
    var keys = Object.keys(c.wkd || {});
    if (!keys.length) keys = Object.keys(byW);
    keys.sort(function (a, b) { return (+a) - (+b); });
    var flat = [], h = '';
    keys.forEach(function (w) {
      var fs = byW[w] || [];
      var isCur = (String(w) === String(cw));
      var date = (c.wkd || {})[w] || '';
      h += '<div class="wk' + (isCur ? ' cur' : '') + '">' +
        '<div class="wkh" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '"><div class="wkn">' + qzNum(('0' + w).slice(-2)) + '</div>' +
        '<div class="wkt"><b>' + (lang === 'ar' ? 'الأسبوع ' : 'Week ') + qzNum(w) + '</b>' +
        '<em>' + esc(fmtDay(date)) + '</em></div>' +
        (isCur ? '<span class="wkc">' + (lang === 'ar' ? 'الأسبوع الحالي' : 'Current week') + '</span>' : '') +
        '</div>';
      if (!fs.length) {
        h += '<div class="wke">' + (lang === 'ar' ? 'مفيش ملفات الأسبوع ده' : 'No files this week') + '</div></div>';
        return;
      }
      ['lecture', 'practical'].forEach(function (g) {
        var sub = fs.filter(function (l) { return g === 'lecture' ? (l.grp || 'lecture') === 'lecture' : (l.grp || 'lecture') !== 'lecture'; });
        if (!sub.length) return;
        var gl = g === 'lecture' ? (lang === 'ar' ? 'محاضرات' : 'Lectures') : (lang === 'ar' ? 'سكاشن' : 'Practical');
        h += '<div class="wkg ' + g + '"><i></i>' + gl + '</div>';
        sub.forEach(function (l) {
          var k = flat.length; flat.push(l);
          var got = !!have[l.z];
          var ext = (String(l.n).split('.').pop() || '').toUpperCase();
          h += '<div class="row" data-lf="' + k + '">' +
            '<div class="ico">' + esc(ext) + '</div>' +
            '<div class="txt"><div class="t" dir="auto">' + esc(l.n) + '</div>' +
            '<div class="s" id="lsub' + k + '">' + (got ? t('saved') + ' · ' : '') + '<span dir="ltr">' + bytes(l.s) + '</span></div></div>' +
            '<div class="chev">' + (got ? '\u2039' : '\u2913') + '</div></div>';
        });
      });
      h += '</div>';
    });
    if (packOf(c.code) || c.pack) {
      h += '<div class="dlcard"><button id="dlGo" class="dlbtn">' + t('dlAll') + '</button>' +
        '<div class="dlbar"><i id="dlFill"></i></div></div>';
    }
    body.innerHTML = h;
    body.querySelectorAll('[data-lf]').forEach(function (el) {
      el.onclick = function () {
        var k = +el.dataset.lf, f = flat[k];
        if (!f) return;
        if (f.u) { openEntry(f); return; }
        if (have[f.z]) { openLocal(c.code, f.z, f.n); return; }
        var sub = document.getElementById('lsub' + k);
        if (sub) sub.textContent = t('dlWait');
        var go = document.getElementById('dlGo');
        if (go) { go.disabled = true; go.textContent = t('dlWait'); }
        fetchLecture(c, f, function () { drawFilesTab(body, c); openLocal(c.code, f.z, f.n); }, function () {
          if (sub) sub.textContent = t('dlFail');
          if (go) { go.disabled = false; go.textContent = t('dlAll'); }
        });
      };
    });
    var go = document.getElementById('dlGo');
    if (go) go.onclick = function () {
      var urls = lect.filter(function (l) { return l.u; });
      if (urls.length) {
        go.disabled = true; go.textContent = t('dlWait');
        var i = 0;
        (function step() {
          if (i >= urls.length) { go.disabled = false; go.textContent = t('dlAll'); return; }
          var l = urls[i++]; var sub = null;
          cachePdf(l.u);
          setTimeout(step, 250);
        })();
        return;
      }
      if (!window.AndroidBridge || !window.AndroidBridge.startDownload) { body.innerHTML = '<div class="empty">' + t('noFiles') + '</div>'; return; }
      go.disabled = true; go.textContent = t('dlWait');
      ensurePack(c, body, function () { drawFilesTab(body, c); });
    };
  }

  function cachePdf(u) {
    try {
      idbGet('u:' + u).then(function (b) {
        if (b) return;
        fetch(u, { mode: 'cors' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
          .then(function (buf) { idbPut('u:' + u, buf); })['catch'](function () { });
      });
    } catch (e) { }
  }
  function openEntry(f) {
    if (!f || !f.u) return false;
    var k = 'u:' + f.u;
    idbGet(k).then(function (buf) {
      openPdf(f.u, f.n || f.t, k, 0, buf || null);
      if (!buf) cachePdf(f.u);
    })['catch'](function () { openPdf(f.u, f.n || f.t, k, 0, null); cachePdf(f.u); });
    return true;
  }

  function openBank(i) { var b = D.banks[i]; if (b && b.p) openPdf(b.p, b.t); }
  function bindCourses() {
    views.querySelectorAll('[data-course]').forEach(function (el) { el.onclick = function () { openCourse(+el.dataset.course); }; });
  }
  function bindBanks() {
    views.querySelectorAll('[data-bank]').forEach(function (el) { el.onclick = function () { openBank(+el.dataset.bank); }; });
  }

  /* ---------- pdf ---------- */
  var pdf = null, pageNo = 1, zoom = 1, rendering = false;
  function b64ToBytes(b64) { var bin = atob(b64), n = bin.length, a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = bin.charCodeAt(i); return a; }
  function setupWorker() {
    if (!window.pdfjsLib || window.__workerReady) return;
    try {
      if (window.AndroidBridge && window.AndroidBridge.readAssetBase64) {
        var b64 = window.AndroidBridge.readAssetBase64('pdf.worker.min.js');
        if (b64 && b64.length > 1000) {
          var blob = new Blob([b64ToBytes(b64)], { type: 'application/javascript' });
          pdfjsLib.GlobalWorkerOptions.workerPort = new Worker(URL.createObjectURL(blob));
          window.__workerReady = true; return;
        }
      }
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.js', location.href).href;
    } catch (e) { try { pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js'; } catch (x) {} }
  }
  setupWorker();

  function openPdf(path, title, lkey, z0, data) {
    $('#vTitle').textContent = title || '';
    $('#viewer').classList.remove('hidden');
    $('#vLoading').classList.remove('hidden');
    var fb = $('#vFull');
    if (fb) fb.onclick = function () {
      $('#viewer').classList.toggle('fs');
      setTimeout(function () { renderPage(); }, 80);
    };
    setBack();
    function ok(doc) { pdf = doc; pageNo = 1; zoom = (+z0 > 0 ? +z0 : 1); $('#vPages').textContent = doc.numPages; renderPage(); }
    function fail(e) {
      if (window.AndroidBridge) {
        try {
          var b64 = '';
          if (lkey && lkey.indexOf('local:') === 0) {
            var rest = lkey.slice(6), i = rest.indexOf(':');
            b64 = window.AndroidBridge.readLocalBase64(rest.slice(0, i), rest.slice(i + 1)) || '';
          } else if (window.AndroidBridge.readAssetBase64) {
            b64 = window.AndroidBridge.readAssetBase64(decodeURI(path)) || '';
          }
          if (b64 && b64.length > 100) {
            pdfjsLib.getDocument({ data: b64ToBytes(b64), disableFontFace: true, useSystemFonts: false }).promise.then(ok).catch(showErr);
            return;
          }
        } catch (x) {}
      }
      showErr(e);
    }
    function showErr() {
      $('#vLoading').classList.add('hidden');
      $('#vBody').innerHTML = '<div class="empty"><button id="extOpen" style="padding:13px 22px;border-radius:14px;background:#38D6C4;color:#062018;font-weight:700">Open</button></div>';
      var b = document.getElementById('extOpen');
      if (b) b.onclick = function () {
        try {
          if (lkey && lkey.indexOf('local:') === 0 && path.indexOf('file://') === 0) window.AndroidBridge.openExternal(path);
          else if (lkey && lkey.indexOf('local:') === 0) {
            var r2 = lkey.slice(6), j2 = r2.indexOf(':');
            var u2 = window.AndroidBridge.localUrl(r2.slice(0, j2), r2.slice(j2 + 1));
            window.AndroidBridge.openExternal(u2 || '');
          } else window.AndroidBridge.openExternal(decodeURI(path));
        } catch (x) {}
      };
    }
    var src = data ? { data: new Uint8Array(data), disableFontFace: true, useSystemFonts: false }
      : { url: path.indexOf('file://') === 0 ? path : encodeURI(path) };
    pdfjsLib.getDocument(src).promise.then(ok).catch(fail);
  }
  function renderPage() {
    if (!pdf || rendering) return;
    rendering = true;
    $('#vLoading').classList.remove('hidden');
    pdf.getPage(pageNo).then(function (page) {
      var base = page.getViewport({ scale: 1 });
      var maxW = $('#vBody').clientWidth;
      var scale = (maxW / base.width) * zoom;
      var v = page.getViewport({ scale: scale });
      var dpr = Math.min(window.devicePixelRatio || 1, 3);
      var vh = page.getViewport({ scale: scale * dpr });
      var canvas = $('#vCanvas'), ctx = canvas.getContext('2d');
      canvas.width = vh.width; canvas.height = vh.height;
      canvas.style.width = v.width + 'px'; canvas.style.height = v.height + 'px';
      page.render({ canvasContext: ctx, viewport: vh }).promise.then(function () {
        rendering = false;
        $('#vLoading').classList.add('hidden');
        $('#vPage').textContent = pageNo;
        $('#vPrev').disabled = pageNo <= 1;
        $('#vNext').disabled = pageNo >= pdf.numPages;
      });
    });
  }
  /* ---------- chunked PDF loader: files hosted as rentry pastes, no account ---------- */
  function idbOpen() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('rgpdf', 1);
      r.onupgradeneeded = function () { try { r.result.createObjectStore('f'); } catch (e) { } };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbGet(k) {
    return idbOpen().then(function (db) {
      return new Promise(function (res) {
        try {
          var q = db.transaction('f', 'readonly').objectStore('f').get(k);
          q.onsuccess = function () { res(q.result || null); };
          q.onerror = function () { res(null); };
        } catch (e) { res(null); }
      });
    }).catch(function () { return null; });
  }
  function idbPut(k, v) {
    return idbOpen().then(function (db) {
      return new Promise(function (res) {
        try {
          var q = db.transaction('f', 'readwrite').objectStore('f').put(v, k);
          q.onsuccess = function () { res(true); };
          q.onerror = function () { res(false); };
        } catch (e) { res(false); }
      });
    }).catch(function () { return false; });
  }
  function hexOf(buf) {
    var b = new Uint8Array(buf), out = '';
    for (var i = 0; i < b.length; i++) out += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    return out;
  }
  function sha256Hex(str) {
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error('no crypto'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(hexOf);
  }
  function chunkOnce(slug) {
    return fetch('https://rentry.co/' + slug, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) { var e = new Error('chunk ' + slug + ' HTTP ' + r.status); e.status = r.status; throw e; }
      return r.text();
    }).then(function (page) {
      var i = page.lastIndexOf('ZZSTART'), j = page.lastIndexOf('ZZEND');
      if (i < 0 || j <= i) throw new Error('chunk ' + slug + ' empty');
      var t2 = page.slice(i + 7, j).replace(/<[^>]*>/g, '');
      t2 = t2.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      t2 = t2.replace(/\s+/g, '');
      if (!t2) throw new Error('chunk ' + slug + ' empty');
      return t2;
    });
  }
  function chunkText(slug, tries) {
    var n = tries || 5;
    function attempt(k) {
      return chunkOnce(slug).catch(function (e) {
        if (k >= n) throw e;
        var wait = (e && e.status === 429) ? 4000 * k : 1200 * k;
        return new Promise(function (res) { setTimeout(res, wait); }).then(function () { return attempt(k + 1); });
      });
    }
    return attempt(1);
  }
  function b64Bytes(str) {
    var bin = atob(str), n = bin.length, a = new Uint8Array(n);
    for (var i = 0; i < n; i++) a[i] = bin.charCodeAt(i);
    return a;
  }
  function loadChunked(entry, onProgress) {
    var key = 'pdf:' + entry.h;
    return idbGet(key).then(function (cached) {
      if (cached && cached.byteLength > 1000) return cached;
      var parts = [], i = 0;
      function step() {
        if (i >= entry.cs.length) return Promise.resolve();
        var idx = i++;
        onProgress(idx, entry.cs.length);
        return chunkText(entry.cs[idx]).then(function (txt) {
          return sha256Hex(txt).then(function (h) {
            if (h !== entry.ch[idx]) throw new Error('chunk ' + (idx + 1) + ' failed its check');
            parts.push(txt);
            return new Promise(function (res) { setTimeout(res, 250); }).then(step);
          });
        });
      }
      return step().then(function () {
        var bytes = b64Bytes(parts.join(''));
        return crypto.subtle.digest('SHA-256', bytes).then(function (d) {
          if (hexOf(d) !== entry.h) throw new Error('the file failed its check');
          return idbPut(key, bytes.buffer).then(function () { return bytes.buffer; });
        });
      });
    });
  }
  function openChunked(entry) {
    $('#vTitle').textContent = entry.t || '';
    $('#viewer').classList.remove('hidden');
    $('#vLoading').classList.add('hidden');
    var body = $('#vBody');
    function spin(txt) {
      body.innerHTML = '<div class="empty"><div class="spinner"></div><div id="vProg" style="margin-top:12px;font-size:13px;opacity:.8"></div></div>';
      var el = document.getElementById('vProg'); if (el) el.textContent = txt || '';
    }
    function fail(detail) {
      try { console.warn('chunked pdf failed:', detail); } catch (e) { }
      body.innerHTML = '<div class="empty"><div style="margin-bottom:6px;font-size:15px;line-height:1.7">' + esc(t('dlFail')) + '</div>' +
        '<div style="margin-bottom:16px;font-size:11px;opacity:.45;direction:ltr">' + esc(String(detail || '')) + '</div>' +
        '<button id="vRetry" style="padding:13px 22px;border-radius:14px;background:#38D6C4;color:#062018;font-weight:700">' + t('retry') + '</button></div>';
      var b = document.getElementById('vRetry');
      if (b) b.onclick = function () { openChunked(entry); };
    }
    setBack();
    spin(t('loadingN').replace('{i}', 1).replace('{n}', entry.cs.length));
    loadChunked(entry, function (i, n) {
      var el = document.getElementById('vProg');
      if (el) el.textContent = t('loadingN').replace('{i}', i + 1).replace('{n}', n);
    }).then(function (buf) {
      body.innerHTML = '<canvas id="vCanvas"></canvas>';
      return pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    }).then(function (doc) {
      pdf = doc; pageNo = 1; zoom = 1;
      $('#vPages').textContent = doc.numPages;
      renderPage();
    }).catch(function (e) {
      fail((e && e.message) || 'unknown');
    });
  }
  function closeViewer() { $('#viewer').classList.remove('fs'); $('#viewer').classList.add('hidden'); $('#vBody').innerHTML = '<canvas id="vCanvas"></canvas>'; pdf = null; setBack(); }

  /* ---------- shell ---------- */
  function fmtDay(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso + 'T00:00:00');
      return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long' });
    } catch (e) { return iso; }
  }
  var SOCIAL = [
    { k: 'wa', url: 'https://wa.me/201157057427' },
    { k: 'ig', url: 'https://instagram.com/aimo011' },
    { k: 'fb', url: 'https://facebook.com/aimo011' },
    { k: 'tt', url: 'https://tiktok.com/@aimo011' }
  ];
  function contactFooter() {
    var ico = {
      wa: '<svg viewBox="0 0 24 24" width="23" height="23" fill="#fff"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>',
      ig: '<svg viewBox="0 0 24 24" width="23" height="23" fill="#fff"><path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg>',
      fb: '<svg viewBox="0 0 24 24" width="23" height="23" fill="#fff"><path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg>',
      tt: '<svg viewBox="0 0 24 24" width="23" height="23" fill="#fff"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>'
    };
    var h = '<div class="contact"><div class="cicons">';
    SOCIAL.forEach(function (s) {
      h += '<button class="ci ' + s.k + '" data-url="' + s.url + '" aria-label="' + s.k + '">' + ico[s.k] + '</button>';
    });
    h += '</div><div class="chandle">@aimo011</div><div class="cname" dir="ltr">Omar Khaled</div><div class="clab2">' + t('contact') + '</div>' + '<div class="clab2" style="opacity:.45;font-size:10px;margin-top:6px" dir="ltr">v' + ((window.DATA && window.DATA.v) || '?') + '</div></div>';
    return h;
  }
  function bindContact() {
    views.querySelectorAll('.ci[data-url]').forEach(function (b) {
      b.onclick = function () {
        var u = b.dataset.url;
        try { if (window.AndroidBridge && window.AndroidBridge.openUrl) { window.AndroidBridge.openUrl(u); return; } } catch (e) {}
        window.open(u, '_blank');
      };
    });
  }

  function renderPicker() {
    var h = '<div class="view"><header class="hero"><h1 class="h1">' + t('pickFile') + '</h1><div class="date">' + t('pickSub') + '</div></header>';
    var items = [];
    (D.banks || []).forEach(function (b) { if (b && b.p) items.push({ p: b.p, t: b.t, d: b.d || '' }); });
    (D.courses || []).forEach(function (c) {
      (c.files || []).forEach(function (f) { items.push({ p: f.p, t: (f.t || f.n || ''), d: c.name || nm(c) }); });
    });
    if (!items.length) h += '<div class="hint">' + t('empty') + '</div>';
    items.forEach(function (it, i) {
      h += '<div class="bank" data-pick="' + i + '" style="animation-delay:' + (i * 30) + 'ms">' +
        '<div class="bico"></div><div><div class="bt">' + esc(it.t) + '</div><div class="bd">' + esc(it.d) + '</div></div></div>';
    });
    h += '</div>';
    markTab('chat');
    paint(h);
    views.querySelectorAll('[data-pick]').forEach(function (el) {
      el.onclick = function () { var it = items[+el.dataset.pick]; if (it) chooseChatFile(it.p, it.t); };
    });
    setBack();
  }

  /* ================= Quizzes ================= */
  var QZD = (window.QZ || {});
  var QZS = null;
  function qzA(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function qzNum(n) { return lang === 'ar' ? qzA(n) : String(n); }
  function qzBest(c, i) { try { return parseInt(LS.getItem('qzb_' + c + '_' + i) || '0', 10) || 0; } catch (e) { return 0; } }
  function qzSaveBest(c, i, s) { try { if (s > qzBest(c, i)) LS.setItem('qzb_' + c + '_' + i, String(s)); } catch (e) { } }
  function qzOf(c, i) { var o = QZD[c.code] || {}; var e = o[String(i)]; return (e && e.q && e.q.length) ? e.q : null; }
  function qzTitle(c, i) { var l = (c.lect || [])[i] || {}; return String(l.n || '').replace(/\.pdf$/i, ''); }

  var QZL = ['أ','ب','ج','د','ه','و'];
  var QBL = ['A','B','C','D','E','F'];
  var qzDocs = {};
  function qzPageImage(code, zpath, page) {
    return new Promise(function (res) {
      var key = code + '|' + zpath;
      function draw(doc) {
        var p = Math.max(1, Math.min(doc.numPages, page || 1));
        doc.getPage(p).then(function (pg) {
          var vp = pg.getViewport({ scale: 1 });
          var sc = Math.min(2, 1200 / Math.max(vp.width, vp.height));
          var v = pg.getViewport({ scale: sc });
          var c = document.createElement('canvas');
          c.width = Math.round(v.width); c.height = Math.round(v.height);
          pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise.then(function () {
            try { res(c.toDataURL('image/jpeg', 0.84)); } catch (e) { res(''); }
          }).catch(function () { res(''); });
        }).catch(function () { res(''); });
      }
      if (qzDocs[key]) { draw(qzDocs[key]); return; }
      var u = '';
      try { u = (window.AndroidBridge && window.AndroidBridge.localUrl) ? (window.AndroidBridge.localUrl(code, zpath) || '') : ''; } catch (e) { u = ''; }
      var rel = '__local/' + code + '/' + String(zpath).split('/').map(encodeURIComponent).join('/');
      pdfjsLib.getDocument({ url: u || rel, disableFontFace: true, useSystemFonts: false }).promise.then(function (doc) {
        qzDocs[key] = doc; draw(doc);
      }).catch(function () { res(''); });
    });
  }

  function renderQz() {
    var h = '<div class="view"><header class="hero"><h1 class="h1">' + (lang === 'ar' ? 'كويزات' : 'Quizzes') + '</h1>' +
      '<p class="hero-sub">' + (lang === 'ar' ? 'كل محاضرة ليها كويز، وكل إجابة بتفسيرها' : 'A quiz on every lecture, with an explanation for every answer') + '</p></header><div class="grid">';
    (D.courses || []).forEach(function (c, ci) {
      var tot = (c.lect || []).length, n = 0, k;
      for (k = 0; k < tot; k++) { if (qzOf(c, k)) n++; }
      h += '<div class="course qzc" data-ci="' + ci + '" style="background:linear-gradient(140deg,' + c.color1 + ',' + c.color2 + ')">' +
        '<div class="code">' + esc(c.code) + '</div><div class="name">' + esc(lang === 'ar' ? (c.nameAr || c.name) : c.name) + '</div>' +
        '<div class="meta">' + (n ? (lang === 'ar' ? qzNum(n) + ' كويز جاهز من ' + qzNum(tot) : n + ' of ' + tot + ' ready') : (lang === 'ar' ? qzNum(tot) + ' محاضرة' : tot + ' lectures')) + '</div></div>';
    });
    h += '</div></div>';
    paint(h); setBack();
    views.querySelectorAll('.qzc').forEach(function (el) { el.onclick = function () { qzCourse(+el.dataset.ci); }; });
  }

  function qzCourse(ci) {
    var c = D.courses[ci], lects = c.lect || [];
    var h = '<div class="view"><header class="detail-head" style="--c1:' + (c.color1 || '#1E3A8A') + ';--c2:' + (c.color2 || '#0E7490') + '">' +
      '<div class="back" id="bk">›</div><h1>' + esc(lang === 'ar' ? (c.nameAr || c.name) : c.name) + '</h1>' +
      '<p>' + esc(c.code) + ' · ' + qzNum(lects.length) + ' ' + (lang === 'ar' ? 'محاضرة' : 'lectures') + '</p></header><div class="qlist">';
    lects.forEach(function (l, i) {
      var bank = qzOf(c, i), nb = bank ? bank.length : 0, has = nb > 0, b = qzBest(c.code, i);
      h += '<div class="qrow' + (has ? '' : ' off') + '" data-i="' + i + '"><div class="qn">' + qzNum(i + 1) + '</div>' +
        '<div class="qt">' + esc(qzTitle(c, i)) + '<em>' + (has ? qzNum(nb) + (lang === 'ar' ? ' سؤال' : ' questions') : (lang === 'ar' ? 'قيد الإنشاء' : 'coming soon')) + '</em></div>' +
        (b ? '<div class="qb">' + qzNum(b) + '/' + qzNum(nb) + '</div>' : '<div class="qb go">›</div>') + '</div>';
    });
    h += '<div class="qzpad"></div></div></div>';
    paint(h);
    $('#bk').onclick = function () { renderQz(); };
    views.querySelectorAll('.qrow').forEach(function (el) {
      el.onclick = function () { var i = +el.dataset.i; if (qzOf(c, i)) qzStart(ci, i); };
    });
  }

  function qzStart(ci, li) {
    var c = D.courses[ci], qs = (qzOf(c, li) || []).slice(0, 20);
    QZS = { ci: ci, li: li, i: 0, score: 0, qs: qs, answered: false, picked: -1 };
    qzDraw();
  }

  function qzDraw() {
    var s = QZS, c = D.courses[s.ci], q = s.qs[s.i], n = s.qs.length;
    if (!q) { qzEnd(); return; }
    var h = '<div class="view"><header class="detail-head qz-head" style="--c1:' + (c.color1 || '#1E3A8A') + ';--c2:' + (c.color2 || '#0E7490') + '">' +
      '<div class="back" id="bk">›</div><h1>' + esc(qzTitle(c, s.li)) + '</h1>' +
      '<p>' + (lang === 'ar' ? 'سؤال ' : 'Question ') + qzNum(s.i + 1) + ' ' + (lang === 'ar' ? 'من' : 'of') + ' ' + qzNum(n) + ' · ' + qzNum(s.score) + '/' + qzNum(n) + '</p></header>';
    h += '<div class="qbar"><div class="qfill" style="width:' + Math.round((s.i / n) * 100) + '%"></div></div>';
    h += '<div class="qcard"><p class="qq">' + esc(q.s) + '</p>';
    if (q.p) h += '<div class="qfig" id="qfig"><div class="qfigload">' + (lang === 'ar' ? 'بجهز الصورة...' : 'Loading figure...') + '</div></div>';
    q.o.forEach(function (o, k) {
      var cls = 'qopt';
      if (s.answered) { if (k === q.a) cls += ' ok'; else if (k === s.picked) cls += ' no'; }
      h += '<button class="' + cls + '" data-k="' + k + '"><span class="qk">' + QZL[k] + '</span><span class="qo">' + esc(o) + '</span></button>';
    });
    h += '</div>';
    if (s.answered) {
      var right = s.picked === q.a;
      h += '<div class="qfb ' + (right ? 'good' : 'bad') + '"><b>' + (right ? (lang === 'ar' ? 'صح ✓' : 'Correct ✓') : (lang === 'ar' ? 'غلط ✗' : 'Wrong ✗')) + '</b>' +
        '<p>' + esc(q.e[s.picked]) + '</p>';
      if (!right) h += '<p class="qc"><span>' + (lang === 'ar' ? 'الصح: ' : 'Correct: ') + '</span><b>' + esc(q.o[q.a]) + '</b><br>' + esc(q.e[q.a]) + '</p>';
      h += '</div>';
      h += '<button class="qnext" id="qnext">' + (s.i + 1 < n ? (lang === 'ar' ? 'السؤال اللي بعده' : 'Next question') : (lang === 'ar' ? 'شوف النتيجة' : 'See result')) + '</button>';
    }
    h += '<div class="qzpad"></div></div>';
    paint(h);
    if (q.p) {
      var lf = (c.lect || [])[s.li] || {};
      var box = $('#qfig');
      qzPageImage(c.code, lf.z || lf.n, q.p).then(function (url) {
        if (!box || !box.parentNode) return;
        if (!url) { box.innerHTML = '<div class="qfigload">' + (lang === 'ar' ? 'نزّل المحاضرة من المنصة عشان تشوف الصورة' : 'Download the lecture to see the figure') + '</div>'; return; }
        box.innerHTML = '<img src="' + url + '" alt=""><em>' + (lang === 'ar' ? 'صفحة ' : 'page ') + qzNum(q.p) + '</em>';
      });
    }
    $('#bk').onclick = function () { qzCourse(s.ci); };
    views.querySelectorAll('.qopt').forEach(function (b) {
      b.onclick = function () {
        if (QZS.answered) return;
        QZS.picked = +b.dataset.k; QZS.answered = true;
        if (QZS.picked === QZS.qs[QZS.i].a) QZS.score++;
        qzDraw();
      };
    });
    var nx = $('#qnext');
    if (nx) nx.onclick = function () {
      if (QZS.i + 1 < QZS.qs.length) { QZS.i++; QZS.answered = false; QZS.picked = -1; qzDraw(); }
      else { qzEnd(); }
    };
  }

  function qzEnd() {
    var s = QZS, c = D.courses[s.ci], n = s.qs.length;
    qzSaveBest(c.code, s.li, s.score);
    var pct = n ? Math.round(s.score / n * 100) : 0;
    var msg = pct >= 90 ? (lang === 'ar' ? 'ممتاز!' : 'Excellent!') : pct >= 70 ? (lang === 'ar' ? 'كويس جدًا' : 'Great') :
      pct >= 50 ? (lang === 'ar' ? 'محتاج مراجعة' : 'Needs review') : (lang === 'ar' ? 'راجع المحاضرة تاني' : 'Review it again');
    var h = '<div class="view"><div class="qend"><div class="qring"><b>' + qzNum(s.score) + '</b><span>/' + qzNum(n) + '</span></div>' +
      '<h2>' + esc(msg) + '</h2><p>' + esc(qzTitle(c, s.li)) + '</p>' +
      '<button class="qnext" id="qagain">' + (lang === 'ar' ? 'أعد الكويز' : 'Try again') + '</button>' +
      '<button class="qghost" id="qback">' + (lang === 'ar' ? 'رجوع للمحاضرات' : 'Back to lectures') + '</button></div></div>';
    paint(h);
    $('#qagain').onclick = function () { qzStart(s.ci, s.li); };
    $('#qback').onclick = function () { qzCourse(s.ci); };
  }


  var QB = (window.QBK || {});
  var BKS = null;
  var BANKPACK = {};

  function qbList(code) { return QB[code] || []; }
  function qbName(ch) { return (!ch || ch === 'Default') ? (lang === 'ar' ? 'أسئلة عامة' : 'General') : ch; }
  function qbChapters(code) {
    var out = [], seen = {}, qs = qbList(code), i;
    for (i = 0; i < qs.length; i++) { var c = qs[i].ch || '—'; if (!seen[c]) { seen[c] = 1; out.push({ ch: c, n: 0 }); } }
    for (i = 0; i < qs.length; i++) { var c2 = qs[i].ch || '—'; for (var k = 0; k < out.length; k++) if (out[k].ch === c2) out[k].n++; }
    return out;
  }

  function renderBank() {
    var h = '<div class="view"><header class="hero"><h1 class="h1">' + (lang === 'ar' ? 'بنك أسئلة المنصة' : 'Platform question bank') + '</h1>' +
      '<p class="hero-sub">' + (lang === 'ar' ? 'أسئلة المنصة كلها جوه التطبيق: حلها تفاعلي، أو اقراها PDF' : 'The whole platform bank, interactive or as a PDF') + '</p></header><div class="grid">';
    (D.courses || []).forEach(function (c) {
      var qs = qbList(c.code); if (!qs.length) return;
      h += '<div class="course qzc" data-code="' + esc(c.code) + '" style="background:linear-gradient(140deg,' + c.color1 + ',' + c.color2 + ')">' +
        '<div class="code">' + esc(c.code) + '</div><div class="name">' + esc(lang === 'ar' ? (c.nameAr || c.name) : c.name) + '</div>' +
        '<div class="meta">' + qzNum(qs.length) + (lang === 'ar' ? ' سؤال' : ' questions') + '</div></div>';
    });
    h += '</div></div>';
    paint(h); setBack();
    views.querySelectorAll('.qzc').forEach(function (el) { el.onclick = function () { bankCourse(el.dataset.code); }; });
  }

  function bankCourse(code) {
    var ci = -1; (D.courses || []).forEach(function (c, i) { if (c.code === code) ci = i; });
    var c = D.courses[ci] || { code: code, name: code };
    var qs = qbList(code), chs = qbChapters(code);
    var h = '<div class="view"><header class="detail-head" style="--c1:' + (c.color1 || '#1E3A8A') + ';--c2:' + (c.color2 || '#0E7490') + '">' +
      '<div class="back" id="bk">›</div><h1>' + esc(lang === 'ar' ? (c.nameAr || c.name) : c.name) + '</h1>' +
      '<p>' + esc(code) + ' · ' + qzNum(qs.length) + (lang === 'ar' ? ' سؤال' : ' questions') + '</p></header>';
    h += '<div class="qbrow"><button class="qnext" id="qbGo">' + (lang === 'ar' ? 'حل تفاعلي' : 'Practise') + '</button>' +
         '<button class="qghost" id="qbPdf">' + (lang === 'ar' ? 'نسخة PDF' : 'PDF copy') + '</button></div>';
    h += '<div class="qlist">';
    chs.forEach(function (x, i) {
      h += '<div class="qrow" data-ch="' + esc(x.ch) + '"><div class="qn">' + qzNum(i + 1) + '</div>' +
        '<div class="qt">' + esc(qbName(x.ch)) + '<em>' + qzNum(x.n) + (lang === 'ar' ? ' سؤال' : ' questions') + '</em></div><div class="qb go">›</div></div>';
    });
    h += '<div class="qzpad"></div></div></div>';
    paint(h);
    $('#bk').onclick = function () { renderBank(); };
    $('#qbGo').onclick = function () { bankStart(code, null); };
    $('#qbPdf').onclick = function () { bankPdf(code, c); };
    views.querySelectorAll('.qrow').forEach(function (el) { el.onclick = function () { bankStart(code, el.dataset.ch); }; });
  }

  function bankStart(code, ch) {
    var qs = qbList(code).filter(function (q) { return !ch || (q.ch || '—') === ch; });
    BKS = { code: code, ch: ch, i: 0, score: 0, qs: qs, answered: false, picked: -1 };
    bankDraw();
  }

  function bankDraw() {
    var s = BKS, q = s.qs[s.i], n = s.qs.length;
    if (!q) { bankEnd(); return; }
    var c = null; (D.courses || []).forEach(function (x) { if (x.code === s.code) c = x; });
    c = c || {};
    var h = '<div class="view"><header class="detail-head qz-head" style="--c1:' + (c.color1 || '#1E3A8A') + ';--c2:' + (c.color2 || '#0E7490') + '">' +
      '<div class="back" id="bk">›</div><h1>' + esc(qbName(s.ch) || (lang === 'ar' ? (c.nameAr || c.name) : c.name)) + '</h1>' +
      '<p>' + (lang === 'ar' ? 'سؤال ' : 'Question ') + qzNum(s.i + 1) + ' ' + (lang === 'ar' ? 'من' : 'of') + ' ' + qzNum(n) + ' · ' + qzNum(s.score) + '/' + qzNum(n) + '</p></header>';
    h += '<div class="qbar"><div class="qfill" style="width:' + Math.round((s.i / n) * 100) + '%"></div></div>';
    h += '<div class="qcard"><p class="qq" dir="auto">' + esc(q.s) + '</p>';
    if (q.img) h += '<div class="qfig"><div class="qfigload">' + (lang === 'ar' ? 'السؤال ده فيه صورة، شوفها في نسخة الـPDF' : 'This question has a figure; see the PDF copy') + '</div></div>';
    if (q.o && q.o.length) {
      q.o.forEach(function (o, k) {
        var cls = 'qopt';
        if (s.answered) { if (k === q.a) cls += ' ok'; else if (k === s.picked) cls += ' no'; }
        h += '<button class="' + cls + '" data-k="' + k + '"><span class="qk">' + QBL[k] + '</span><span class="qo" dir="auto">' + esc(o) + '</span></button>';
      });
    } else {
      h += '<div class="qshort">' + (lang === 'ar' ? 'سؤال إجابة قصيرة' : 'Short answer') + '</div>';
      if (s.answered) h += '<div class="qfb good"><b>' + (lang === 'ar' ? 'الإجابة النموذجية' : 'Model answer') + '</b><p dir="auto">' + esc(q.ans || '—') + '</p></div>';
      else h += '<button class="qnext" id="qbRev">' + (lang === 'ar' ? 'شوف الإجابة' : 'Show answer') + '</button>';
    }
    h += '</div>';
    if (s.answered && q.o && q.o.length) {
      var right = s.picked === q.a;
      h += '<div class="qfb ' + (right ? 'good' : 'bad') + '"><b>' + (right ? (lang === 'ar' ? 'صح ✓' : 'Correct ✓') : (lang === 'ar' ? 'غلط ✗' : 'Wrong ✗')) + '</b>';
      if (!right) h += '<p class="qc"><span class="qlbl">' + (lang === 'ar' ? 'الصح:' : 'Correct:') + '</span><b dir="auto">' + esc(q.o[q.a]) + '</b></p>';
      h += '</div>';
    }
    if (s.answered) {
      h += '<button class="qnext" id="qnext">' + (s.i + 1 < n ? (lang === 'ar' ? 'السؤال اللي بعده' : 'Next question') : (lang === 'ar' ? 'شوف النتيجة' : 'See result')) + '</button>';
    }
    h += '<div class="qzpad"></div></div>';
    paint(h);
    $('#bk').onclick = function () { bankCourse(s.code); };
    views.querySelectorAll('.qopt').forEach(function (b) {
      b.onclick = function () {
        if (BKS.answered) return;
        BKS.picked = +b.dataset.k; BKS.answered = true;
        if (BKS.picked === BKS.qs[BKS.i].a) BKS.score++;
        bankDraw();
      };
    });
    var rev = $('#qbRev');
    if (rev) rev.onclick = function () { BKS.answered = true; bankDraw(); };
    var nx = $('#qnext');
    if (nx) nx.onclick = function () {
      if (BKS.i + 1 < BKS.qs.length) { BKS.i++; BKS.answered = false; BKS.picked = -1; bankDraw(); }
      else { bankEnd(); }
    };
  }

  function bankEnd() {
    var s = BKS, n = s.qs.length;
    var pct = n ? Math.round(s.score / n * 100) : 0;
    var msg = pct >= 90 ? 'ممتاز!' : pct >= 70 ? 'كويس جدًا' : pct >= 50 ? 'محتاج مراجعة' : 'راجع تاني';
    var h = '<div class="view"><div class="qend"><div class="qring"><b>' + qzNum(s.score) + '</b><span>/' + qzNum(n) + '</span></div>' +
      '<h2>' + esc(lang === 'ar' ? msg : 'Done') + '</h2>' +
      '<button class="qnext" id="qagain">' + (lang === 'ar' ? 'أعد تاني' : 'Again') + '</button>' +
      '<button class="qghost" id="qback">' + (lang === 'ar' ? 'رجوع' : 'Back') + '</button></div></div>';
    paint(h);
    $('#qagain').onclick = function () { bankStart(s.code, s.ch); };
    $('#qback').onclick = function () { bankCourse(s.code); };
  }

  function bankPdf(code, c) {
    var qs = qbList(code), chs = qbChapters(code), num = 0, i, k;
    var h = '<div class="view"><header class="detail-head" style="--c1:' + (c.color1 || '#1E3A8A') + ';--c2:' + (c.color2 || '#0E7490') + '">' +
      '<div class="back" id="bk">›</div><h1>' + esc(lang === 'ar' ? (c.nameAr || c.name) : c.name) + '</h1>' +
      '<p>' + (lang === 'ar' ? 'نسخة الأسئلة — ' : 'Question sheet — ') + qzNum(qs.length) + (lang === 'ar' ? ' سؤال' : ' questions') + '</p></header><div class="doc">';
    chs.forEach(function (x) {
      h += '<h3 dir="auto">' + esc(qbName(x.ch)) + '</h3>';
      for (i = 0; i < qs.length; i++) {
        var q = qs[i];
        if ((q.ch || '—') !== x.ch) continue;
        num++;
        h += '<div class="dq"><b>' + num + '.</b> ' + esc(q.s);
        if (q.o && q.o.length) {
          for (k = 0; k < q.o.length; k++) h += '<span class="o">' + QBL[k] + ') ' + esc(q.o[k]) + '</span>';
        } else {
          h += '<span class="o" style="opacity:.6">_____________</span>';
        }
        h += '</div>';
      }
    });
    h += '<h3>' + (lang === 'ar' ? 'نموذج الإجابة' : 'Answer key') + '</h3><div class="key">';
    num = 0;
    chs.forEach(function (x) {
      for (i = 0; i < qs.length; i++) {
        var q2 = qs[i];
        if ((q2.ch || '—') !== x.ch) continue;
        num++;
        var ansTxt = (q2.o && q2.o.length && typeof q2.a === 'number') ? (QBL[q2.a] + ') ' + q2.o[q2.a]) : (q2.ans || '—');
        h += '<p><b>' + num + ')</b> ' + esc(ansTxt) + '</p>';
      }
    });
    h += '</div><div class="qzpad"></div></div></div>';
    paint(h);
    $('#bk').onclick = function () { bankCourse(code); };
  }

  /* ---- question-bank tab: bridge for qbank.js (data + screens live there) ---- */
  window.QBANK_BRIDGE = {
    paint: paint, setBack: setBack, push: push, esc: esc, t: t, num: qzNum, bytes: bytes,
    data: D, dl: downloadAsset, $: $, QBL: QBL, openUrl: openUrl,
    leaseUrl: function (fileId, asset) {
      return mintLease(fileId).then(function (L) {
        var base = L.runtimeUrl.replace(/\/[^\/]*$/, '');
        return base + '/' + asset + '?lease=' + encodeURIComponent(L.token);
      });
    },
    lang: function () { return lang; },
    addStrings: function (ar, en) {
      Object.keys(ar || {}).forEach(function (k) { S.ar[k] = ar[k]; });
      Object.keys(en || {}).forEach(function (k) { S.en[k] = en[k]; });
    }
  };

  var R = { home: renderHome, picker: renderPicker, platform: renderPlatform, mine: renderMine, qz: renderQz, bank: renderBankTab, quizzes: renderQuizTab, chat: renderChat, search: renderSearch };
  function renderBankTab() {
    if (window.QBANKView && window.QBANK && (window.QBANK.courses || []).length) { window.QBANKView.home(); return; }
    renderBank();
  }
  function renderQuizTab() {
    if (window.QZVIEW) { window.QZVIEW.home(); return; }
    paint('<div class="view"><div class="empty">' + t('empty') + '</div></div>');
    setBack();
  }
  var current = 'home';
  function markTab(name) {
    var tabs = document.querySelectorAll('#tabbar .tab'), idx = 0;
    tabs.forEach(function (x, i) { var on = x.dataset.view === name; x.classList.toggle('active', on); if (on) idx = i; });
    var pill = document.getElementById('pill');
    var bar = document.getElementById('tabbar').getBoundingClientRect();
    var r = tabs[idx].getBoundingClientRect();
    pill.style.width = (r.width * 0.72) + 'px';
    pill.style.transform = 'translateX(' + (r.left - bar.left + r.width * 0.14) + 'px)';
  }
  function switchTab(name) {
    current = name; stack = [];
    markTab(name);
    R[name]();
  }
  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    LS.setItem('lang', lang);
    document.getElementById('btnLang').textContent = lang === 'ar' ? 'EN' : 'ع';
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
  }
  document.querySelectorAll('#tabbar .tab').forEach(function (x) { x.onclick = function () { AUD.tap(); switchTab(x.dataset.view); }; });
  document.getElementById('btnLang').onclick = function () { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(); switchTab(current); };
  document.getElementById('btnSearch').onclick = function () { stack = []; renderSearch(); };

  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest ? e.target.closest('.row,.course,.bank,.tab,.viewer-nav button,.pomo-btns button') : null;
    if (!el) return;
    var r = el.getBoundingClientRect(), d = Math.max(r.width, r.height);
    var sp = document.createElement('span');
    sp.className = 'ripple';
    sp.style.width = sp.style.height = d + 'px';
    sp.style.left = (e.clientX - r.left - d / 2) + 'px';
    sp.style.top = (e.clientY - r.top - d / 2) + 'px';
    el.appendChild(sp);
    setTimeout(function () { sp.remove(); }, 620);
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    $('#vBack').onclick = closeViewer;
    $('#vPrev').onclick = function () { if (pageNo > 1) { pageNo--; renderPage(); } };
    $('#vNext').onclick = function () { if (pdf && pageNo < pdf.numPages) { pageNo++; renderPage(); } };
    $('#vZoomIn').onclick = function () { zoom = Math.min(3, zoom + 0.25); renderPage(); };
    $('#vZoomOut').onclick = function () { zoom = Math.max(0.6, zoom - 0.25); renderPage(); };
  });

  window.addEventListener('load', function () {
    applyLang();
    setTimeout(function () { var s = document.getElementById('splash'); if (s) s.classList.add('gone'); }, 700);
    setTimeout(function () { var s = document.getElementById('splash'); if (s) s.remove(); }, 1400);
    switchTab('home');
    var h = (location.hash || '').replace('#', '');
    if (R[h]) switchTab(h);
    else if (/^c\d+$/.test(h)) openCourse(+h.slice(1));
    else if (/^b\d+$/.test(h)) openBank(+h.slice(1));
  });
})();
