/* BahçeBot arayüzü: ekranlar, bahçe tahtası, hareketli engeller, komut listesi, sonuçlar. */
(function () {
  'use strict';

  var Engine = window.BahceBotEngine;
  var LEVELS = window.BahceBotLevels;
  var Sound = window.BahceBotSound;
  var STORAGE_KEY = 'bahcebot.v2';
  var STUDENT_PREFIX = 'bahcebot.student.';
  var MAX_REPEAT = 10;
  var MIN_REPEAT = 2;

  // ---------- Simgeler ve çizimler ----------

  var ICON_PATHS = {
    forward: 'M12 3l7.5 7.5h-4.75V21h-5.5V10.5H4.5z',
    left: 'M9.5 4L3 9.75l6.5 5.75v-3.5H14a3.5 3.5 0 013.5 3.5V21H21v-5.5A7 7 0 0014 8.5H9.5z',
    right: 'M14.5 4L21 9.75l-6.5 5.75v-3.5H10a3.5 3.5 0 00-3.5 3.5V21H3v-5.5A7 7 0 0110 8.5h4.5z',
    wait: 'M12 2a10 10 0 100 20 10 10 0 000-20zm1 5v5.4l3.6 2.1-1 1.7L11 13.5V7h2z',
    repeat: 'M17 2l4 4-4 4V7.5H7.5A2.5 2.5 0 005 10v1.5H2.5V10a5 5 0 015-5H17zM7 22l-4-4 4-4v2.5h9.5A2.5 2.5 0 0019 14v-1.5h2.5V14a5 5 0 01-5 5H7z',
    play: 'M7 4.5v15l12.5-7.5z',
    pause: 'M6 4.5h4.5v15H6zm7.5 0H18v15h-4.5z',
    step: 'M5 4.5v15l10-7.5zM16.5 4.5H20v15h-3.5z',
    trash: 'M9 3h6l1 2h4v2.5H4V5h4zM6 9h12l-1 12H7z',
    clear: 'M12 4a8 8 0 105.66 13.66l-1.77-1.77A5.5 5.5 0 1117.5 12H15l3.75 4L22.5 12H20a8 8 0 00-8-8z',
    hint: 'M12 2a7 7 0 00-4 12.75V18h8v-3.25A7 7 0 0012 2zM9 20h6v2H9z',
    back: 'M14.5 4L6.5 12l8 8 1.8-1.8L10.1 12l6.2-6.2z',
    soundOn: 'M4 9h4l5-4.5v15L8 15H4zM16 8.5a5 5 0 010 7l-1.4-1.4a3 3 0 000-4.2zM18.4 6a8.5 8.5 0 010 12L17 16.6a6.5 6.5 0 000-9.2z',
    soundOff: 'M4 9h4l5-4.5v15L8 15H4zM16.3 9.3l1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4-2.1 2.1 2.1 2.1-1.4 1.4-2.1-2.1-2.1 2.1-1.4-1.4 2.1-2.1z',
    slow: 'M12 6a7 7 0 00-7 7v1H3v2h18v-2h-2v-1a7 7 0 00-7-7zm-4 7a4 4 0 018 0z',
    fast: 'M3 5.5v13l8.5-6.5zm9.5 0v13L21 12z',
    lock: 'M7 10V7.5a5 5 0 0110 0V10h1.5v11h-13V10zm2.5 0h5V7.5a2.5 2.5 0 00-5 0z',
    check: 'M9.5 16.2L5.3 12l-1.8 1.8 6 6 11-11-1.8-1.8z',
    tap: 'M9 2.5a2 2 0 012 2V11l5.6 1.1a2.5 2.5 0 012 2.9L17.8 21H8.6L4.4 15.3l1.6-1.5L7 14.6V4.5a2 2 0 012-2z',
    grid: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
    close: 'M6.4 4.6L12 10.2l5.6-5.6 1.8 1.8-5.6 5.6 5.6 5.6-1.8 1.8-5.6-5.6-5.6 5.6-1.8-1.8 5.6-5.6-5.6-5.6z'
  };

  function icon(name) {
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + ICON_PATHS[name] + '"/></svg>';
  }

  function flowerSvg() {
    var petals = '';
    for (var i = 0; i < 10; i++) {
      petals += '<ellipse cx="50" cy="27" rx="8.5" ry="15" fill="#ffd23f" stroke="#e0a800" stroke-width="2" transform="rotate(' + (i * 36) + ' 50 50)"/>';
    }
    return '<svg viewBox="0 0 100 100" class="sprite flower">' +
      '<ellipse cx="50" cy="88" rx="26" ry="6" fill="rgba(0,0,0,.14)"/>' +
      '<ellipse cx="25" cy="72" rx="15" ry="7" fill="#3f9b3a" transform="rotate(-30 25 72)"/>' +
      '<ellipse cx="75" cy="72" rx="15" ry="7" fill="#3f9b3a" transform="rotate(30 75 72)"/>' +
      petals +
      '<circle cx="50" cy="50" r="13" fill="#8a4b14"/>' +
      '<circle cx="46" cy="46" r="3" fill="#b5651d"/><circle cx="55" cy="53" r="2.5" fill="#b5651d"/>' +
      '</svg>';
  }

  var SPRITES = {
    rock: '<svg viewBox="0 0 100 100" class="sprite">' +
      '<ellipse cx="52" cy="84" rx="34" ry="8" fill="rgba(0,0,0,.16)"/>' +
      '<path d="M16 70Q12 48 30 36Q44 20 64 28Q84 33 87 55Q90 76 70 81Q44 88 26 81Z" fill="#a3abb5" stroke="#5d6672" stroke-width="4"/>' +
      '<path d="M30 70Q48 76 74 70" stroke="#838c97" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="M36 45Q47 35 60 39" stroke="#e1e5e9" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '</svg>',
    tree: '<svg viewBox="0 0 100 100" class="sprite">' +
      '<ellipse cx="54" cy="86" rx="32" ry="8" fill="rgba(0,0,0,.18)"/>' +
      '<circle cx="50" cy="48" r="36" fill="#2e7d32" stroke="#1b5e20" stroke-width="4"/>' +
      '<circle cx="38" cy="38" r="15" fill="#43a047"/>' +
      '<circle cx="62" cy="56" r="12" fill="#43a047"/>' +
      '<circle cx="33" cy="33" r="5" fill="#66bb6a"/>' +
      '</svg>',
    pond: '<svg viewBox="0 0 100 100" class="sprite water" preserveAspectRatio="none">' +
      '<rect width="100" height="100" fill="#4ba3e3"/>' +
      '<path d="M14 30q8-6 16 0t16 0M54 66q8-6 16 0t16 0M20 78q6-4 12 0" stroke="#bfe3ff" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '</svg>',
    flower: flowerSvg()
  };

  // Yukarıdan görünen robot; ok ve yüz baktığı yönü gösterir.
  var ROBOT_SVG = '<svg viewBox="0 0 100 100" class="sprite robot-svg">' +
    '<ellipse cx="50" cy="56" rx="38" ry="38" fill="rgba(0,0,0,.15)"/>' +
    '<polygon points="50,2 65,20 35,20" fill="#ff9f1c" stroke="#c26a00" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="9" y="30" width="15" height="44" rx="6" fill="#33415c"/>' +
    '<rect x="76" y="30" width="15" height="44" rx="6" fill="#33415c"/>' +
    '<rect x="20" y="20" width="60" height="62" rx="18" fill="#5aa9e6" stroke="#25507a" stroke-width="4"/>' +
    '<rect x="29" y="27" width="42" height="22" rx="8" fill="#16213e"/>' +
    '<circle cx="41" cy="38" r="5.5" fill="#7ff5ff"/>' +
    '<circle cx="59" cy="38" r="5.5" fill="#7ff5ff"/>' +
    '<circle cx="50" cy="66" r="7" fill="#ff9f1c" stroke="#c26a00" stroke-width="2.5"/>' +
    '</svg>';

  // Yukarıdan görünen yaramaz bahçe kedisi (yüzü ve ok işareti bir sonraki adım yönünü gösterir).
  function catSvg(isChase) {
    var arrowColor = isChase ? '#e03131' : '#ff922b';
    var bodyFill = isChase ? '#ff7b3a' : '#ffa94d';
    var bodyStroke = isChase ? '#9c2b1b' : '#b8560a';
    return '<svg viewBox="0 0 100 100" class="sprite actor-svg">' +
      '<ellipse cx="50" cy="58" rx="34" ry="32" fill="rgba(0,0,0,.16)"/>' +
      '<polygon points="50,2 62,17 38,17" fill="' + arrowColor + '" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M50 82Q68 92 78 78" stroke="' + bodyStroke + '" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<path d="M50 82Q68 92 78 78" stroke="' + bodyFill + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="58" rx="25" ry="24" fill="' + bodyFill + '" stroke="' + bodyStroke + '" stroke-width="4"/>' +
      '<path d="M34 56h32M36 66h28" stroke="' + bodyStroke + '" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>' +
      '<polygon points="27,38 22,19 42,27" fill="' + bodyFill + '" stroke="' + bodyStroke + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<polygon points="73,38 78,19 58,27" fill="' + bodyFill + '" stroke="' + bodyStroke + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="40" r="22" fill="' + bodyFill + '" stroke="' + bodyStroke + '" stroke-width="4"/>' +
      '<circle cx="42" cy="36" r="4.5" fill="#1f2d3d"/><circle cx="58" cy="36" r="4.5" fill="#1f2d3d"/>' +
      '<circle cx="41" cy="34.5" r="1.5" fill="#fff"/><circle cx="57" cy="34.5" r="1.5" fill="#fff"/>' +
      '<polygon points="50,43 46,39 54,39" fill="#ff6b6b"/>' +
      '<path d="M22 40h11M23 45h10M67 40h11M67 45h10" stroke="#5c3409" stroke-width="2.5" stroke-linecap="round"/>' +
      '</svg>';
  }

  // Yukarıdan görünen kötü robot (devriye veya takipçi).
  function badbotSvg(isChase) {
    var accent = isChase ? '#ff2e63' : '#ff6b6b';
    return '<svg viewBox="0 0 100 100" class="sprite actor-svg">' +
      '<ellipse cx="50" cy="56" rx="38" ry="38" fill="rgba(0,0,0,.2)"/>' +
      '<polygon points="50,2 64,19 36,19" fill="' + accent + '" stroke="#7a0922" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="9" y="29" width="14" height="46" rx="5" fill="#212529"/>' +
      '<rect x="77" y="29" width="14" height="46" rx="5" fill="#212529"/>' +
      '<rect x="20" y="20" width="60" height="62" rx="14" fill="#495057" stroke="#212529" stroke-width="4"/>' +
      '<rect x="28" y="27" width="44" height="22" rx="6" fill="#1a1b26"/>' +
      '<path d="M34 34l12 5-12 4zM66 34l-12 5 12 4z" fill="' + accent + '"/>' +
      '<path d="M35 64h30" stroke="#ff8787" stroke-width="5" stroke-dasharray="6 5" stroke-linecap="round"/>' +
      '</svg>';
  }

  var HERO_SVG = '<svg viewBox="0 0 240 120" class="hero-svg">' +
    '<ellipse cx="120" cy="108" rx="110" ry="10" fill="rgba(0,0,0,.08)"/>' +
    '<g transform="translate(18 18) scale(.86)">' + ROBOT_SVG.replace('class="sprite robot-svg"', '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g>' +
    '<path d="M112 64h44" stroke="#2e7d32" stroke-width="5" stroke-dasharray="2 11" stroke-linecap="round"/>' +
    '<g transform="translate(142 14) scale(.9)">' + flowerSvg().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</g>' +
    '</svg>';

  var CMD = {
    forward: { label: 'İleri', key: 'ArrowUp' },
    left: { label: 'Sola dön', key: 'ArrowLeft' },
    right: { label: 'Sağa dön', key: 'ArrowRight' },
    wait: { label: 'Bekle', key: 'ArrowDown' },
    repeat: { label: 'Tekrarla' }
  };

  // ---------- Kayıt (yalnızca bu cihazda) ----------

  function loadData() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) { d = null; }
    if (!d || typeof d !== 'object') d = {};
    d.levels = d.levels && typeof d.levels === 'object' ? d.levels : {};
    var s = d.settings || {};
    d.settings = {
      sound: s.sound !== false,
      slow: !!s.slow,
      unlockAll: !!s.unlockAll
    };
    return d;
  }

  function saveData() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) { /* kayıt yapılamıyorsa oyun yine çalışır */ }
  }

  function parseStudent(key, raw) {
    var student;
    try { student = JSON.parse(raw); } catch (e) { return null; }
    if (!student || typeof student.name !== 'string' || !student.levels || typeof student.levels !== 'object') return null;
    student.id = key.slice(STUDENT_PREFIX.length);
    student.revision = student.revision || '';
    return student;
  }

  function readStudent(id) {
    var key = STUDENT_PREFIX + id;
    return parseStudent(key, localStorage.getItem(key));
  }

  function loadStudents() {
    var records = Object.create(null);
    var readFailed = false;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (!key || key.indexOf(STUDENT_PREFIX) !== 0) continue;
        var student = parseStudent(key, localStorage.getItem(key));
        if (student) records[student.id] = student;
      }
    } catch (e) { readFailed = true; }

    Object.keys(unsavedStudents).forEach(function (id) {
      var pending = unsavedStudents[id];
      var saved = records[id];
      if (readFailed || pending.sessionOnly || (saved && saved.revision === pending.revision)) records[id] = pending;
      else delete unsavedStudents[id];
    });
    $('class-storage-warning').hidden = !readFailed && !Object.keys(unsavedStudents).length;
    $('class-storage-warning').textContent = readFailed
      ? 'Tarayıcı kayıtlarına erişilemiyor. Bu oturumdaki değişiklikler sayfa kapanınca kaybolabilir.'
      : 'Bazı öğrenci kayıtları tarayıcıya yazılamadı. Bu değişiklikler sayfa kapanırsa kaybolabilir.';
    return {
      students: Object.keys(records).sort().map(function (id) { return records[id]; }),
      readFailed: readFailed
    };
  }

  function writeStudent(student) {
    localStorage.setItem(STUDENT_PREFIX + student.id, JSON.stringify({
      name: student.name,
      levels: student.levels,
      revision: student.revision
    }));
    student.sessionOnly = false;
    delete unsavedStudents[student.id];
  }

  function saveStudent(student) {
    try { writeStudent(student); } catch (e) { unsavedStudents[student.id] = student; }
  }

  function updateStats(id, update) {
    if (activeStudent && !activeStudent.sessionOnly) {
      var saved;
      try { saved = readStudent(activeStudent.id); } catch (e) { saved = activeStudent; }
      if (!saved || saved.revision !== activeStudent.revision) {
        var label = activeStudent.label;
        delete unsavedStudents[activeStudent.id];
        goClassroom();
        $('class-feedback').textContent = saved
          ? label + ' için ilerleme sıfırlandı. Öğrenciyi yeniden seçebilirsiniz.'
          : label + ' sınıf listesinden çıkarıldı.';
        return false;
      }
      if (!unsavedStudents[activeStudent.id]) activeStudent.levels = saved.levels;
    }
    var levels = activeStudent ? activeStudent.levels : data.levels;
    if (!levels[id]) {
      levels[id] = { attempts: 0, crashes: 0, hints: 0, completed: false, best: null, route: null, reason: null };
    }
    update(levels[id]);
    if (activeStudent) saveStudent(activeStudent);
    else saveData();
    return true;
  }

  function peek(id) {
    return (activeStudent ? activeStudent.levels : data.levels)[id] || {};
  }

  var data = loadData();
  var activeStudent = null;
  var unsavedStudents = Object.create(null);
  Sound.setEnabled(data.settings.sound);

  // ---------- Yardımcılar ----------

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function nextAngle(curDeg, targetDir) {
    var target = targetDir * 90;
    var diff = ((target - curDeg) % 360 + 540) % 360 - 180;
    return curDeg + diff;
  }

  function isUnlocked(i) {
    return i === 0 || (!activeStudent && data.settings.unlockAll) || !!peek(LEVELS[i - 1].id).completed;
  }

  var currentScreen = 'modes';
  function showScreen(name) {
    ['modes', 'home', 'classroom', 'game', 'results'].forEach(function (n) {
      $('screen-' + n).hidden = n !== name;
    });
    currentScreen = name;
    window.scrollTo(0, 0);
  }

  // ---------- Açılır pencere ----------

  var modalOnClose = null;

  function showModal(opts) {
    $('modal-title').textContent = opts.title;
    $('modal-body').innerHTML = opts.html || '';
    $('modal-art').innerHTML = opts.art || '';
    var actions = $('modal-actions');
    actions.innerHTML = '';
    (opts.buttons || []).forEach(function (b) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'btn ' + (b.cls || 'btn-soft');
      el.innerHTML = b.html || esc(b.label);
      el.addEventListener('click', function () {
        if (b.keepOpen !== true) hideModal();
        b.onClick && b.onClick();
      });
      actions.appendChild(el);
    });
    modalOnClose = opts.dismissible === false ? null : (opts.onClose || function () {});
    $('screen-' + currentScreen).inert = true;
    $('modal').hidden = false;
    var first = actions.querySelector('button');
    if (first) first.focus();
  }

  function hideModal() {
    $('modal').hidden = true;
    $('screen-' + currentScreen).inert = false;
  }

  function modalOpen() { return !$('modal').hidden; }

  // ---------- Ana sayfa ----------

  function renderHome() {
    $('home-player').hidden = !activeStudent;
    $('home-player').textContent = activeStudent ? activeStudent.label : '';
    $('btn-home-back').textContent = activeStudent ? 'Sınıf listesi' : 'Oyun modu';
    $('btn-results').textContent = activeStudent ? 'Öğrenci sonuçları' : 'Öğretmen';
    var grid = $('level-grid');
    grid.innerHTML = '';
    var anyDone = false;
    LEVELS.forEach(function (lv, i) {
      var s = peek(lv.id);
      if (s.completed) anyDone = true;
      var unlocked = isUnlocked(i);
      var sizeText = lv.map[0].length + '×' + lv.map.length;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-tile' + (s.completed ? ' done' : '') + (unlocked ? '' : ' locked');
      btn.disabled = !unlocked;
      btn.innerHTML =
        '<span class="tile-size">' + sizeText + '</span>' +
        '<span class="tile-num">' + (i + 1) + '</span>' +
        '<span class="tile-title">' + esc(lv.title) + '</span>' +
        '<span class="tile-state">' + (s.completed ? icon('check') : unlocked ? '' : icon('lock')) + '</span>';
      btn.setAttribute('aria-label', 'Seviye ' + (i + 1) + ': ' + lv.title + ', ' + sizeText + (s.completed ? ', tamamlandı' : unlocked ? '' : ', kilitli'));
      btn.addEventListener('click', function () { openLevel(i); });
      grid.appendChild(btn);
    });
    var allDone = LEVELS.every(function (lv) { return peek(lv.id).completed; });
    $('btn-play').innerHTML = icon('play') + (allDone ? 'Baştan oyna' : anyDone ? 'Devam et' : 'Oyna');
    $('btn-sound-home').innerHTML = icon(data.settings.sound ? 'soundOn' : 'soundOff') + (data.settings.sound ? 'Ses açık' : 'Ses kapalı');
  }

  function goHome() {
    stopTimer();
    renderHome();
    showScreen('home');
    $('btn-play').focus();
  }

  function goModes() {
    stopTimer();
    activeStudent = null;
    showScreen('modes');
    $('modes-title').focus();
  }

  function nextLevelIndex() {
    for (var i = 0; i < LEVELS.length; i++) {
      if (!peek(LEVELS[i].id).completed && isUnlocked(i)) return i;
    }
    return 0;
  }

  function showHowTo() {
    showModal({
      title: 'Nasıl oynanır?',
      art: '<div class="howto-robot">' + ROBOT_SVG + '</div>',
      html:
        '<ol class="howto">' +
        '<li><span class="howto-icons">' + icon('forward') + icon('left') + icon('right') + '</span>Komut ekle</li>' +
        '<li><span class="howto-icons run">' + icon('play') + '</span>Çalıştır veya adım adım izle</li>' +
        '<li><span class="howto-icons wait">' + icon('wait') + '</span>Kedi ve kötü robota karşı Bekle kullan</li>' +
        '<li><span class="howto-icons fix">' + icon('tap') + '</span>Hata varsa komuta dokun, değiştir</li>' +
        '</ol>',
      buttons: [{ label: 'Anladım', cls: 'btn-play' }]
    });
  }

  // ---------- Oyun durumu ----------

  var game = {
    index: 0,
    level: null,
    board: null,
    program: [],
    openRepeat: null, // içine komut eklenen Tekrarla bloğunun sırası
    selected: null,   // seçili komutun yolu: "2" ya da "2.1"
    justAdded: null,  // yeni eklenen komutun yolu; yalnız o kutucuk belirerek gelir
    run: null,
    mode: 'edit',     // edit | running | stepping | finished
    timer: null,
    rotation: 0,
    actorRotations: [],
    tries: 0          // bu ziyaretteki deneme sayısı
  };

  function stepDelay() { return data.settings.slow ? 1050 : 580; }

  function openLevel(i) {
    stopTimer();
    hideModal();
    game.index = i;
    game.level = LEVELS[i];
    game.board = Engine.parseMap(game.level.map, game.level.actors);
    game.program = clone(game.level.preset || []);
    game.openRepeat = null;
    game.selected = null;
    game.run = null;
    game.mode = 'edit';
    game.tries = 0;

    $('level-num').textContent = 'Seviye ' + (i + 1) + ' · ' + game.board.w + '×' + game.board.h;
    $('level-title').textContent = game.level.title;
    $('game-player').hidden = !activeStudent;
    $('game-player').textContent = activeStudent ? activeStudent.label : '';
    $('btn-preset').hidden = !game.level.preset;

    renderBoard();
    renderPalette();
    renderProgram();
    updateControls();
    say('');
    showScreen('game');
    $('level-title').focus();
  }

  // ---------- Tahta ve hareketli engeller ----------

  function renderBoard() {
    var b = game.board;
    $('screen-game').style.setProperty('--w', b.w);
    $('screen-game').style.setProperty('--h', b.h);
    $('board-grid').innerHTML = b.cells.map(function (c) {
      return '<div class="cell ' + ((c.x + c.y) % 2 ? 'odd' : 'even') + ' kind-' + c.kind +
        '" data-x="' + c.x + '" data-y="' + c.y + '">' + (SPRITES[c.kind] || '') + '</div>';
    }).join('');
    $('robot-rot').innerHTML = ROBOT_SVG;

    var actorsWrap = $('actors');
    actorsWrap.innerHTML = b.actors.map(function (a) {
      var isChase = a.mode === 'chase';
      var svg = a.kind === 'cat' ? catSvg(isChase) : badbotSvg(isChase);
      return '<div class="actor actor-' + a.kind + (isChase ? ' actor-chase' : '') + '" data-actor="' + a.id + '">' +
        '<div class="actor-rot">' + svg + '</div></div>';
    }).join('');

    resetRobot();
  }

  function cellEl(x, y) {
    return $('board-grid').querySelector('.cell[data-x="' + x + '"][data-y="' + y + '"]');
  }

  function actorEl(id) {
    return $('actors').querySelector('.actor[data-actor="' + id + '"]');
  }

  function placeRobot(x, y) {
    $('robot').style.transform = 'translate(' + (x * 100) + '%, ' + (y * 100) + '%)';
  }

  function placeActor(id, x, y, dir, instant) {
    var el = actorEl(id);
    if (!el) return;
    var rot = el.querySelector('.actor-rot');
    if (instant) {
      el.classList.add('no-anim');
      rot.classList.add('no-anim');
      game.actorRotations[id] = dir * 90;
    } else {
      game.actorRotations[id] = nextAngle(game.actorRotations[id] || 0, dir);
    }
    el.style.transform = 'translate(' + (x * 100) + '%, ' + (y * 100) + '%)';
    rot.style.transform = 'rotate(' + game.actorRotations[id] + 'deg)';
    if (instant) {
      void el.offsetWidth;
      el.classList.remove('no-anim');
      rot.classList.remove('no-anim');
    }
  }

  function resetRobot() {
    var robot = $('robot');
    var rot = $('robot-rot');
    var start = game.board.start;
    robot.classList.add('no-anim');
    rot.classList.add('no-anim');
    game.rotation = start.dir * 90;
    placeRobot(start.x, start.y);
    rot.style.transform = 'rotate(' + game.rotation + 'deg)';
    void robot.offsetWidth;
    robot.classList.remove('no-anim');
    rot.classList.remove('no-anim');
    $('robot-bump').classList.remove('bumping', 'waiting');
    $('board-frame').classList.remove('shake');
    Array.prototype.forEach.call($('board-grid').querySelectorAll('.trail, .crash, .bloom'), function (el) {
      el.classList.remove('trail', 'crash', 'bloom');
    });

    game.actorRotations = [];
    game.board.actors.forEach(function (a) {
      var el = actorEl(a.id);
      if (el) el.classList.remove('caught');
      placeActor(a.id, a.x, a.y, a.dir, true);
    });

    $('fx').innerHTML = '';
    clearHighlights();
  }

  function bump(ev) {
    var d = Engine.DIRS[ev.from.dir];
    var el = $('robot-bump');
    el.style.setProperty('--bx', (d.dx * 30) + '%');
    el.style.setProperty('--by', (d.dy * 30) + '%');
    el.classList.remove('bumping');
    void el.offsetWidth;
    el.classList.add('bumping');
    var target = Engine.cellAt(game.board, ev.target.x, ev.target.y);
    if (target) {
      cellEl(ev.target.x, ev.target.y).classList.add('crash');
    } else {
      shakeBoard();
    }
  }

  function shakeBoard() {
    var frame = $('board-frame');
    frame.classList.remove('shake');
    void frame.offsetWidth;
    frame.classList.add('shake');
  }

  function pulseWait() {
    var el = $('robot-bump');
    el.classList.remove('waiting');
    void el.offsetWidth;
    el.classList.add('waiting');
  }

  function celebrate() {
    var g = game.board.goal;
    cellEl(g.x, g.y).classList.add('bloom');
    var fx = $('fx');
    fx.innerHTML = '';
    var colors = ['#ffd23f', '#ff6b6b', '#4dabf7', '#69db7c', '#f783ac', '#ff922b'];
    var cx = (g.x + 0.5) / game.board.w * 100;
    var cy = (g.y + 0.5) / game.board.h * 100;
    for (var i = 0; i < 28; i++) {
      var p = document.createElement('span');
      p.className = 'confetti';
      var angle = Math.random() * Math.PI * 2;
      var dist = 60 + Math.random() * 110;
      p.style.left = cx + '%';
      p.style.top = cy + '%';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--tx', Math.cos(angle) * dist + 'px');
      p.style.setProperty('--ty', Math.sin(angle) * dist - 40 + 'px');
      p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      p.style.animationDelay = (Math.random() * 0.12) + 's';
      fx.appendChild(p);
    }
  }

  // ---------- Komut düğmeleri ----------

  function newCommands() {
    var prev = game.index > 0 ? LEVELS[game.index - 1].allowed : [];
    return game.level.allowed.filter(function (c) { return prev.indexOf(c) < 0; });
  }

  function renderPalette() {
    var pal = $('palette');
    pal.innerHTML = '';
    var fresh = game.index > 0 ? newCommands() : [];
    game.level.allowed.forEach(function (type) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn cmd-btn cmd-' + type;
      btn.dataset.cmd = type;
      btn.innerHTML = icon(type) + '<span>' + CMD[type].label + '</span>' +
        (fresh.indexOf(type) >= 0 ? '<span class="new-badge">Yeni</span>' : '');
      btn.addEventListener('click', function () { addCommand(type); });
      pal.appendChild(btn);
    });
    pal.dataset.count = game.level.allowed.length;
  }

  // ---------- Komut listesi ----------

  function tileHtml(item, path, number) {
    return '<button type="button" class="tile cmd-' + item.type + (game.selected === path ? ' selected' : '') +
      (game.justAdded === path ? ' new' : '') +
      '" data-path="' + path + '" aria-label="' + number + '. komut: ' + CMD[item.type].label + '">' +
      '<span class="tile-n">' + number + '</span>' + icon(item.type) + '</button>';
  }

  // Komutlar aynı boyutta kutucuklar; kalan hak boş yuvalar olarak görünür.
  function renderProgram() {
    var free = game.level.maxCommands - Engine.countItems(game.program);
    var n = 0;
    var html = '';
    var nextShown = false;
    game.program.forEach(function (item, i) {
      if (item.type === 'repeat') {
        var open = game.openRepeat === i;
        n += 1;
        var group = '<button type="button" class="tile tile-head cmd-repeat' + (game.justAdded === String(i) ? ' new' : '') +
          '" data-times="' + i + '" aria-label="' + n +
          '. komut: Tekrarla, ' + item.times + ' kez. Değiştirmek için dokun.">' +
          '<span class="tile-n">' + n + '</span>' + icon('repeat') + '<span class="times">' + item.times + '×</span></button>';
        item.body.forEach(function (sub, j) {
          n += 1;
          group += tileHtml(sub, i + '.' + j, n);
        });
        if (open) {
          if (free > 0) {
            group += '<span class="slot slot-next" aria-hidden="true"></span>';
            free -= 1;
            nextShown = true;
          }
          group += '<button type="button" class="tile tile-done" data-open="' + i + '" aria-label="Tekrarla bloğunu kapat">' + icon('check') + '</button>';
        }
        html += '<li class="group' + (open ? ' open' : '') + '" data-path="' + i + '" data-open="' + i + '">' + group + '</li>';
      } else {
        n += 1;
        html += '<li>' + tileHtml(item, String(i), n) + '</li>';
      }
    });
    for (var k = 0; k < free; k++) {
      html += '<li class="slot' + (k === 0 && !nextShown ? ' slot-next' : '') + '" aria-hidden="true"></li>';
    }
    var list = $('program');
    list.classList.toggle('dense', game.level.maxCommands > 16);
    list.innerHTML = html;
    game.justAdded = null;
    list.setAttribute('aria-label', 'Komut listesi: ' + game.level.maxCommands + ' komuttan ' +
      Engine.countItems(game.program) + ' tanesi kullanıldı');
    updateControls();
  }

  function parsePath(path) {
    var parts = String(path).split('.');
    return { top: +parts[0], inner: parts.length > 1 ? +parts[1] : null };
  }

  // Değişiklik yapılınca robot ve hareketli engeller başa döner.
  function beginEdit() {
    if (game.mode === 'running') return false;
    if (game.mode !== 'edit') {
      stopTimer();
      game.mode = 'edit';
      game.run = null;
      resetRobot();
      say('');
    }
    return true;
  }

  function addCommand(type) {
    if (game.level.allowed.indexOf(type) < 0 || game.mode === 'running') return;
    var count = Engine.countItems(game.program);

    if (game.selected !== null) {
      if (type === 'repeat') return;
      if (!beginEdit()) return;
      var p = parsePath(game.selected);
      var target = p.inner === null ? game.program : game.program[p.top].body;
      var idx = p.inner === null ? p.top : p.inner;
      target[idx] = { type: type };
      game.justAdded = game.selected;
      game.selected = null;
      Sound.add();
      renderProgram();
      return;
    }

    if (count >= game.level.maxCommands) {
      say('En fazla ' + game.level.maxCommands + ' komut!', 'warn');
      Sound.fail();
      return;
    }
    if (!beginEdit()) return;

    if (type === 'repeat') {
      game.program.push({ type: 'repeat', times: 3, body: [] });
      game.openRepeat = game.program.length - 1;
      game.justAdded = String(game.openRepeat);
    } else if (game.openRepeat !== null) {
      var body = game.program[game.openRepeat].body;
      body.push({ type: type });
      game.justAdded = game.openRepeat + '.' + (body.length - 1);
    } else {
      game.program.push({ type: type });
      game.justAdded = String(game.program.length - 1);
    }
    Sound.add();
    renderProgram();
    scrollProgramToEnd();
  }

  function scrollProgramToEnd() {
    var list = $('program');
    list.scrollTop = list.scrollHeight;
  }

  function removeTop(i) {
    game.program.splice(i, 1);
    if (game.openRepeat !== null) {
      if (game.openRepeat === i) game.openRepeat = null;
      else if (game.openRepeat > i) game.openRepeat -= 1;
    }
  }

  function deleteCommand() {
    if (!game.program.length || !beginEdit()) return;
    if (game.selected !== null) {
      var p = parsePath(game.selected);
      if (p.inner === null) removeTop(p.top);
      else game.program[p.top].body.splice(p.inner, 1);
      game.selected = null;
    } else if (game.openRepeat !== null) {
      var block = game.program[game.openRepeat];
      if (block.body.length) block.body.pop();
      else removeTop(game.openRepeat);
    } else {
      removeTop(game.program.length - 1);
    }
    Sound.remove();
    renderProgram();
  }

  function clearProgram() {
    if (!game.program.length || !beginEdit()) return;
    game.program = [];
    game.openRepeat = null;
    game.selected = null;
    Sound.remove();
    renderProgram();
  }

  function restorePreset() {
    if (!game.level.preset || !beginEdit()) return;
    game.program = clone(game.level.preset);
    game.openRepeat = null;
    game.selected = null;
    renderProgram();
  }

  function onProgramClick(e) {
    if (game.mode === 'running') return;
    var t = e.target.closest('button');
    if (!t) {
      var area = e.target.closest('[data-open]');
      if (area && game.openRepeat !== +area.dataset.open) {
        game.openRepeat = +area.dataset.open;
        game.selected = null;
        renderProgram();
      }
      return;
    }
    if (t.dataset.times !== undefined) {
      if (!beginEdit()) return;
      var block = game.program[+t.dataset.times];
      block.times = block.times >= MAX_REPEAT ? MIN_REPEAT : block.times + 1;
      Sound.add();
      renderProgram();
    } else if (t.dataset.open !== undefined) {
      var i = +t.dataset.open;
      game.openRepeat = game.openRepeat === i ? null : i;
      game.selected = null;
      say('');
      renderProgram();
    } else if (t.dataset.path !== undefined) {
      game.selected = game.selected === t.dataset.path ? null : t.dataset.path;
      if (game.mode !== 'running') say(game.selected !== null ? 'Şimdi yeni komuta bas.' : '', 'hint');
      renderProgram();
    }
  }

  // ---------- Çalıştırma ----------

  function stopTimer() {
    if (game.timer) clearTimeout(game.timer);
    game.timer = null;
  }

  function clearHighlights() {
    Array.prototype.forEach.call($('program').querySelectorAll('.active, .error, .ran'), function (el) {
      el.classList.remove('active', 'error', 'ran');
    });
    Array.prototype.forEach.call($('program').querySelectorAll('.tile-head'), function (el) {
      var item = game.program[+el.dataset.times];
      el.classList.remove('looping');
      if (item && item.type === 'repeat') el.querySelector('.times').textContent = item.times + '×';
    });
  }

  function highlight(stepInfo, isError) {
    var list = $('program');
    Array.prototype.forEach.call(list.querySelectorAll('.active'), function (el) {
      el.classList.remove('active');
      el.classList.add('ran');
    });
    var el;
    if (stepInfo.inner === null) {
      el = list.querySelector('.tile[data-path="' + stepInfo.top + '"]');
    } else {
      var block = list.querySelector('.group[data-path="' + stepInfo.top + '"]');
      block.classList.add('active');
      var head = block.querySelector('.tile-head');
      head.classList.add('looping');
      head.querySelector('.times').textContent = stepInfo.iter + '/' + stepInfo.times;
      el = list.querySelector('.tile[data-path="' + stepInfo.top + '.' + stepInfo.inner + '"]');
    }
    if (el) {
      el.classList.remove('ran');
      el.classList.add(isError ? 'error' : 'active');
      var lr = list.getBoundingClientRect();
      var er = el.getBoundingClientRect();
      if (er.top < lr.top || er.bottom > lr.bottom) list.scrollTop += er.top - lr.top - lr.height / 2;
    }
  }

  function startRun(stepMode) {
    var err = Engine.validateProgram(game.program);
    if (err) {
      say(err, 'warn');
      Sound.fail();
      return;
    }
    stopTimer();
    game.selected = null;
    game.openRepeat = null;
    renderProgram();
    resetRobot();
    game.run = Engine.createRun(game.board, game.program);
    game.tries += 1;
    if (!updateStats(game.level.id, function (s) { s.attempts += 1; })) return;
    game.mode = stepMode ? 'stepping' : 'running';
    updateControls();
    say('');
    if (stepMode) doStep();
    else game.timer = setTimeout(tick, 150);
  }

  function tick() {
    game.timer = null;
    doStep();
    if (game.mode === 'running') game.timer = setTimeout(tick, stepDelay());
  }

  function doStep() {
    var ev = Engine.step(game.run);
    if (ev) applyEvent(ev);
    if (Engine.isFinished(game.run)) finishRun();
  }

  function applyEvent(ev) {
    highlight(ev.step, ev.kind === 'crash');
    var pKind = ev.playerKind || ev.kind;
    var actorCrash = ev.kind === 'crash' && ev.actorId !== undefined;

    if (pKind === 'turn') {
      game.rotation += ev.turn * 90;
      $('robot-rot').style.transform = 'rotate(' + game.rotation + 'deg)';
      if (!actorCrash) Sound.turn();
    } else if (pKind === 'move') {
      cellEl(ev.from.x, ev.from.y).classList.add('trail');
      placeRobot(ev.to.x, ev.to.y);
      if (!actorCrash) Sound.step();
    } else if (pKind === 'wait') {
      pulseWait();
      if (!actorCrash) Sound.wait();
    } else if (pKind === 'crash') {
      bump(ev);
      Sound.crash();
    }

    (ev.actors || []).forEach(function (ae) {
      placeActor(ae.id, ae.to.x, ae.to.y, ae.to.dir, false);
    });

    if (actorCrash) {
      var c = cellEl(ev.target.x, ev.target.y);
      if (c) c.classList.add('crash');
      var aEl = actorEl(ev.actorId);
      if (aEl) aEl.classList.add('caught');
      shakeBoard();
      if (ev.obstacle === 'cat') Sound.cat();
      else Sound.badbot();
    }
  }

  function finishRun() {
    stopTimer();
    var run = game.run;
    game.mode = 'finished';
    updateControls();
    if (run.status === 'success') {
      var count = Engine.countItems(game.program);
      var recorded = updateStats(game.level.id, function (s) {
        s.completed = true;
        if (s.best == null || count < s.best) s.best = count;
      });
      if (!recorded) return;
      say('Robot çiçeğe ulaştı!', 'success');
      celebrate();
      setTimeout(Sound.win, 250);
      game.timer = setTimeout(function () {
        game.timer = null;
        if (game.level.routes) showRouteModal(count);
        else showSuccessModal(count);
      }, 1200);
    } else {
      if (run.status === 'crash' && !updateStats(game.level.id, function (s) { s.crashes += 1; })) return;
      if (run.status === 'done') Sound.fail();
      say(Engine.outcomeMessage(run), run.status === 'crash' ? 'error' : 'warn');
    }
  }

  function onRun() {
    if (game.mode === 'running') {
      stopTimer();
      game.mode = 'stepping';
      updateControls();
    } else if (game.mode === 'stepping') {
      game.mode = 'running';
      updateControls();
      game.timer = setTimeout(tick, 100);
    } else {
      startRun(false);
    }
  }

  function onStep() {
    if (game.mode === 'running') {
      stopTimer();
      game.mode = 'stepping';
      updateControls();
      doStep();
    } else if (game.mode === 'stepping') {
      doStep();
    } else {
      startRun(true);
    }
  }

  // ---------- Sonuç pencereleri ----------

  function successArt() {
    return '<div class="modal-flower">' + flowerSvg() + '</div>';
  }

  function showSuccessModal(count) {
    var hasNext = game.index < LEVELS.length - 1;
    var title = game.level.preset ? 'Hatayı düzelttin!'
      : game.level.concept === 'Tekrar' ? 'Süper tekrar!'
      : (game.level.actors && game.level.actors.length) ? 'Harika kaçış!' : 'Harika!';
    showModal({
      title: title,
      art: successArt(),
      html: '<p class="modal-stat">' + count + ' komut</p>',
      buttons: [
        hasNext
          ? { html: 'Sonraki' + icon('play'), cls: 'btn-play wide', onClick: function () { openLevel(game.index + 1); } }
          : { label: 'Bitir', cls: 'btn-play wide', onClick: showFinalModal },
        { html: icon('clear') + 'Tekrar', cls: 'btn-soft', onClick: function () { openLevel(game.index); } },
        { html: icon('grid') + 'Seviyeler', cls: 'btn-soft', onClick: goHome }
      ]
    });
  }

  function showRouteModal(count) {
    var level = game.level;
    var r = Engine.routeOf(level, game.run.visited);
    var options = level.reasons.map(function (reason) {
      return {
        label: reason,
        cls: 'btn-soft wide',
        onClick: function () {
          var recorded = updateStats(level.id, function (s) {
            s.route = r >= 0 ? level.routes[r].name : null;
            s.reason = reason;
          });
          if (recorded) showCompareModal(r);
        }
      };
    });
    showModal({
      title: 'Neden bu yolu seçtin?',
      art: successArt(),
      html: r >= 0 ? '<p class="modal-stat">' + esc(level.routes[r].name) + ' · ' + count + ' komut</p>' : '',
      buttons: options,
      dismissible: false
    });
  }

  function showCompareModal(r) {
    var level = game.level;
    var rows = level.routes.map(function (route, i) {
      var others = [];
      level.routes.forEach(function (o, j) { if (j !== i) others = others.concat(o.cells); });
      var plan = Engine.shortestPlan(game.board, others);
      var turns = plan.filter(function (c) { return c !== 'forward'; }).length;
      return '<tr' + (i === r ? ' class="mine"' : '') + '><th scope="row">' + esc(route.name) +
        (i === r ? ' ' + icon('check') : '') + '</th><td>' + plan.length + '</td><td>' + turns + '</td></tr>';
    }).join('');
    showModal({
      title: 'Teşekkürler!',
      art: successArt(),
      html: '<table class="compare"><thead><tr><th>Yol</th><th>En az adım</th><th>Dönüş</th></tr></thead><tbody>' +
        rows + '</tbody></table>',
      buttons: [{ label: 'Bitir', cls: 'btn-play wide', onClick: showFinalModal }]
    });
  }

  function showFinalModal() {
    var done = LEVELS.filter(function (lv) { return peek(lv.id).completed; }).length;
    showModal({
      title: done === LEVELS.length ? 'Tebrikler!' : done + ' / ' + LEVELS.length + ' seviye',
      art: '<div class="final-art">' + ROBOT_SVG + flowerSvg() + '</div>',
      html: done === LEVELS.length ? '<p class="modal-stat">Bütün seviyeleri bitirdin!</p>' : '',
      buttons: [{
        html: icon('grid') + (activeStudent ? 'Sınıf listesi' : 'Ana sayfa'),
        cls: 'btn-play wide',
        onClick: activeStudent ? goClassroom : goHome
      }]
    });
  }

  // ---------- Mesaj ve düğme durumları ----------

  function say(text, tone) {
    var el = $('message');
    if (!text) {
      text = game.level ? game.level.goal : '';
      tone = 'goal';
    }
    el.className = 'message tone-' + (tone || 'info');
    el.textContent = text;
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function updateControls() {
    if (!game.level) return;
    var running = game.mode === 'running';
    var stepping = game.mode === 'stepping';
    var count = Engine.countItems(game.program);
    var full = count >= game.level.maxCommands;

    var run = $('btn-run');
    run.innerHTML = running ? icon('pause') + 'Durdur' : stepping ? icon('play') + 'Devam' : icon('play') + 'Çalıştır';
    run.classList.toggle('is-running', running);
    $('btn-step').innerHTML = icon('step') + (stepping ? 'Sonraki' : 'Adım adım');

    Array.prototype.forEach.call($('palette').querySelectorAll('.cmd-btn'), function (b) {
      var type = b.dataset.cmd;
      b.disabled = running || (game.selected !== null ? type === 'repeat' : false);
      b.classList.toggle('at-limit', full && game.selected === null);
    });

    var del = $('btn-delete');
    del.innerHTML = icon('trash') + 'Sil';
    del.setAttribute('aria-label', game.selected !== null ? 'Seçili komutu sil' : 'Son komutu sil');
    del.disabled = running || !game.program.length;
    $('btn-clear').innerHTML = icon('close') + 'Temizle';
    $('btn-clear').disabled = running || !game.program.length;
    $('btn-preset').innerHTML = icon('clear') + 'Baştan';
    $('btn-preset').setAttribute('aria-label', 'Hazır komutları geri getir');
    $('btn-preset').disabled = running;
    $('program').classList.toggle('locked', running);
  }

  function renderTopbar() {
    $('btn-back').innerHTML = icon('grid');
    $('btn-hint').innerHTML = icon('hint') + '<span>İpucu</span>';
    var slow = data.settings.slow;
    document.documentElement.style.setProperty('--move-ms', slow ? '680ms' : '400ms');
    $('btn-speed').innerHTML = icon(slow ? 'slow' : 'fast');
    $('btn-speed').setAttribute('aria-label', 'Hız: ' + (slow ? 'yavaş' : 'normal') + '. Değiştirmek için bas.');
    $('btn-sound').innerHTML = icon(data.settings.sound ? 'soundOn' : 'soundOff');
    $('btn-sound').setAttribute('aria-label', data.settings.sound ? 'Sesi kapat' : 'Sesi aç');
    $('btn-sound').setAttribute('aria-pressed', String(data.settings.sound));
  }

  function toggleSound() {
    data.settings.sound = !data.settings.sound;
    Sound.setEnabled(data.settings.sound);
    saveData();
    renderTopbar();
    renderHome();
    Sound.add();
  }

  // ---------- Sınıf listesi ve sonuçlar ----------

  function summarize(levels) {
    var totals = { done: 0, attempts: 0, crashes: 0, hints: 0 };
    LEVELS.forEach(function (lv) {
      var s = levels[lv.id] || {};
      if (s.completed) totals.done += 1;
      totals.attempts += s.attempts || 0;
      totals.crashes += s.crashes || 0;
      totals.hints += s.hints || 0;
    });
    return totals;
  }

  function levelStatus(s) {
    if (s.completed) return 'Tamamlandı';
    return s.attempts ? 'Denendi' : 'Başlanmadı';
  }

  function statusPill(s) {
    var tone = s.completed ? 'ok' : s.attempts ? 'try' : 'none';
    return '<span class="pill ' + tone + '">' + (s.completed ? icon('check') : '') + levelStatus(s) + '</span>';
  }

  function metricCells(s) {
    return '<td>' + (s.attempts || 0) + '</td><td>' + (s.crashes || 0) + '</td><td>' + (s.hints || 0) + '</td>';
  }

  function renderClassroom() {
    var students = loadStudents().students;
    var selected = $('class-level').value;
    var level = selected ? LEVELS[+selected - 1] : null;
    var nameCounts = Object.create(null);
    students.forEach(function (student) {
      var name = student.name.toLocaleLowerCase('tr');
      nameCounts[name] = (nameCounts[name] || 0) + 1;
    });

    $('class-empty').hidden = !!students.length;
    $('class-table-wrap').hidden = !students.length;
    $('class-tools').hidden = !students.length;
    $('class-progress-heading').textContent = level ? 'Durum' : 'Tamamlanan';
    $('class-best-heading').hidden = !level;

    var body = $('class-body');
    body.textContent = '';
    students.forEach(function (student, index) {
      var totals = summarize(student.levels);
      var s = level ? student.levels[level.id] || {} : totals;
      var progress = level ? statusPill(s) : '<b>' + totals.done + ' / ' + LEVELS.length + '</b>';
      var best = level ? '<td>' + (s.best == null ? '–' : s.best) + '</td>' : '';
      var play = totals.done === LEVELS.length ? 'Tekrar oyna' : totals.attempts || totals.hints ? 'Devam et' : 'Oyna';
      var duplicate = nameCounts[student.name.toLocaleLowerCase('tr')] > 1;
      student.label = student.name + (duplicate ? ' · Kayıt ' + (index + 1) : '');

      var row = document.createElement('tr');
      row.innerHTML = '<th scope="row">' + esc(student.label) + '</th><td>' + progress + '</td>' +
        metricCells(s) + best + '<td><div class="class-row-actions">' +
        '<button class="btn btn-soft btn-small" type="button" aria-label="' + esc(student.label + ' · ' + play) + '">' +
        icon('play') + play + '</button><button class="btn btn-soft btn-small" type="button" aria-label="' +
        esc(student.label + ' · Ayrıntılar') + '">Ayrıntılar</button></div></td>';
      var buttons = row.querySelectorAll('button');
      buttons[0].addEventListener('click', function () {
        activeStudent = student;
        openLevel(nextLevelIndex());
      });
      buttons[1].addEventListener('click', function () { showResults(student); });
      body.appendChild(row);
    });
  }

  function goClassroom() {
    stopTimer();
    activeStudent = null;
    $('class-feedback').textContent = '';
    renderClassroom();
    showScreen('classroom');
    $('classroom-title').focus();
  }

  function randomToken() {
    return window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID() : Math.random().toString(36).slice(2);
  }

  function addStudent(e) {
    e.preventDefault();
    var input = $('student-name');
    var name = input.value.trim().replace(/\s+/g, ' ');
    if (!name) {
      input.setCustomValidity('Öğrencinin adını ve soyadını girin.');
      input.reportValidity();
      return;
    }
    saveStudent({ id: Date.now() + '-' + randomToken(), name: name, levels: {}, revision: '', sessionOnly: true });
    input.value = '';
    renderClassroom();
    $('class-feedback').textContent = name + ' sınıf listesine eklendi.';
    input.focus();
  }

  var resetArmed = null;
  var resultsStudent = null;

  function confirmAction(trigger, title, message, label, onConfirm) {
    var cancel = function () { trigger.focus(); };
    showModal({
      title: title,
      html: '<p>' + esc(message) + '</p>',
      onClose: cancel,
      buttons: [
        { label: 'Vazgeç', onClick: cancel },
        { label: label, cls: 'btn-danger', onClick: onConfirm }
      ]
    });
  }

  function resetStudentProgress(student) {
    var reset = { id: student.id, name: student.name, levels: {}, revision: randomToken(), sessionOnly: student.sessionOnly };
    try {
      if (student.sessionOnly) saveStudent(reset);
      else {
        if (!readStudent(student.id)) return false;
        writeStudent(reset);
      }
    } catch (e) {
      return false;
    }
    student.levels = reset.levels;
    student.revision = reset.revision;
    student.sessionOnly = reset.sessionOnly;
    return true;
  }

  function confirmClassReset() {
    var button = $('btn-class-reset');
    confirmAction(button, 'Sınıf ilerlemesi sıfırlansın mı?',
      'Tüm sonuçlar silinecek. Sınıf listesindeki öğrenciler birinci seviyeden başlayacak.', 'İlerlemeyi sıfırla', function () {
        var roster = loadStudents();
        var failed = roster.readFailed;
        roster.students.forEach(function (student) { if (!resetStudentProgress(student)) failed = true; });
        renderClassroom();
        $('class-feedback').textContent = failed
          ? 'Bazı sınıf kayıtları sıfırlanamadı. Tarayıcı kayıtlarına erişimi kontrol edin.'
          : 'Sınıf ilerlemesi sıfırlandı.';
        (button.closest('[hidden]') ? $('classroom-title') : button).focus();
      });
  }

  function confirmStudentReset() {
    var student = resultsStudent;
    if (!student) return;
    var button = $('btn-student-reset');
    confirmAction(button, 'Öğrenci ilerlemesi sıfırlansın mı?',
      student.label + ' için tüm sonuçlar silinecek ve oyun birinci seviyeden başlayacak.', 'İlerlemeyi sıfırla', function () {
        if (resetStudentProgress(student)) {
          renderResults();
          $('results-feedback').textContent = student.label + ' için ilerleme sıfırlandı.';
        } else {
          $('results-feedback').textContent = 'Öğrenci ilerlemesi sıfırlanamadı. Sınıf listesini yeniden açın.';
        }
        button.focus();
      });
  }

  function confirmStudentRemoval() {
    var student = resultsStudent;
    if (!student) return;
    var button = $('btn-student-remove');
    confirmAction(button, 'Öğrenci sınıftan çıkarılsın mı?',
      student.label + ' için öğrenci kaydı ve tüm sonuçlar silinecek.', 'Öğrenciyi çıkar', function () {
        try {
          if (!student.sessionOnly) localStorage.removeItem(STUDENT_PREFIX + student.id);
        } catch (e) {
          $('results-feedback').textContent = 'Öğrenci kaydı silinemedi. Tarayıcı kayıtlarına erişimi kontrol edin.';
          button.focus();
          return;
        }
        delete unsavedStudents[student.id];
        resultsStudent = null;
        goClassroom();
        $('class-feedback').textContent = student.label + ' sınıf listesinden çıkarıldı.';
      });
  }

  function renderResults() {
    var levels = resultsStudent ? resultsStudent.levels : data.levels;
    var totals = summarize(levels);
    $('results-student').hidden = !resultsStudent;
    $('results-student').textContent = resultsStudent ? resultsStudent.label : '';
    $('results-body').innerHTML = LEVELS.map(function (lv, i) {
      var s = levels[lv.id] || {};
      var sizeText = lv.map[0].length + '×' + lv.map.length;
      return '<tr><th scope="row">' + (i + 1) + '. ' + esc(lv.title) + ' <span class="small">(' + sizeText + ')</span></th><td>' +
        esc(lv.concept) + '</td><td>' + statusPill(s) + '</td>' + metricCells(s) +
        '<td>' + (s.best == null ? '–' : s.best) + '</td></tr>';
    }).join('');
    $('results-summary').innerHTML = '<b>' + totals.done + ' / ' + LEVELS.length + '</b> seviye tamamlandı · toplam <b>' + totals.attempts + '</b> deneme';
    var last = LEVELS[LEVELS.length - 1];
    var ls = levels[last.id] || {};
    $('results-reason').innerHTML = ls.reason
      ? '<b>' + LEVELS.length + '. seviyedeki açıklama:</b> ' + esc(ls.route || 'Kendi yolu') + ' — “' + esc(ls.reason) + '”'
      : '';
    $('results-reason').hidden = !ls.reason;
    $('btn-unlock').hidden = !!resultsStudent;
    $('btn-unlock').textContent = data.settings.unlockAll ? 'Seviye kilitlerini geri getir' : 'Tüm seviyelerin kilidini aç';
    $('btn-reset').hidden = !!resultsStudent;
    $('btn-student-reset').hidden = !resultsStudent;
    $('btn-student-remove').hidden = !resultsStudent;
    clearResetConfirmation();
    $('btn-copy').textContent = 'Sonuçları kopyala';
    $('copy-fallback').hidden = true;
    $('results-feedback').textContent = '';
  }

  function showResults(student) {
    resultsStudent = student;
    $('btn-results-back').innerHTML = icon('back') + (student && !activeStudent ? 'Sınıf listesi' : 'Ana sayfa');
    renderResults();
    showScreen('results');
    $('results-title').focus();
  }

  function resultsText() {
    var levels = resultsStudent ? resultsStudent.levels : data.levels;
    var title = 'BahçeBot sonuçları' + (resultsStudent ? ' — ' + resultsStudent.label : '');
    var lines = [title, 'Seviye\tBoyut\tKavram\tDurum\tDeneme\tÇarpma\tİpucu\tEn az komut'];
    LEVELS.forEach(function (lv, i) {
      var s = levels[lv.id] || {};
      var sizeText = lv.map[0].length + 'x' + lv.map.length;
      lines.push([(i + 1) + '. ' + lv.title, sizeText, lv.concept, levelStatus(s),
        s.attempts || 0, s.crashes || 0, s.hints || 0, s.best == null ? '-' : s.best].join('\t'));
    });
    var ls = levels[LEVELS[LEVELS.length - 1].id] || {};
    if (ls.reason) lines.push('Son seviye açıklaması: ' + (ls.route || 'Kendi yolu') + ' - ' + ls.reason);
    return lines.join('\n');
  }

  function copyResults() {
    var text = resultsText();
    var student = resultsStudent;
    var revision = student && student.revision;
    var btn = $('btn-copy');
    var stillViewing = function () {
      return currentScreen === 'results' && student === resultsStudent && (!student || student.revision === revision);
    };
    var done = function () {
      if (!stillViewing()) return;
      btn.textContent = 'Kopyalandı!';
      setTimeout(function () { if (stillViewing()) btn.textContent = 'Sonuçları kopyala'; }, 1800);
    };
    var fallback = function () {
      if (!stillViewing()) return;
      var ta = $('copy-fallback');
      ta.hidden = false;
      ta.value = text;
      ta.focus();
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      if (ok) done();
      else btn.textContent = 'Metni seçip kopyalayın';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  function clearResetConfirmation() {
    if (resetArmed) clearTimeout(resetArmed);
    resetArmed = null;
    $('btn-reset').textContent = 'Tek oyuncu ilerlemesini sıfırla';
    $('btn-reset').classList.remove('armed');
  }

  function resetResults() {
    var btn = $('btn-reset');
    if (resultsStudent) return;
    if (!resetArmed) {
      btn.textContent = 'Emin misiniz? Silmek için tekrar basın';
      btn.classList.add('armed');
      resetArmed = setTimeout(clearResetConfirmation, 4000);
      return;
    }
    data.levels = {};
    saveData();
    renderResults();
    btn.textContent = 'Sıfırlandı';
  }

  // ---------- Olaylar ----------

  function bind() {
    $('btn-solo').addEventListener('click', goHome);
    $('btn-class').addEventListener('click', goClassroom);
    $('btn-class-back').addEventListener('click', goModes);
    $('btn-home-back').addEventListener('click', function () { if (activeStudent) goClassroom(); else goModes(); });
    $('student-form').addEventListener('submit', addStudent);
    $('student-name').addEventListener('input', function () { this.setCustomValidity(''); });
    $('class-level').addEventListener('change', renderClassroom);
    $('btn-class-reset').addEventListener('click', confirmClassReset);
    $('btn-play').addEventListener('click', function () { openLevel(nextLevelIndex()); });
    $('btn-howto').addEventListener('click', showHowTo);
    $('btn-results').addEventListener('click', function () { showResults(activeStudent); });
    $('btn-sound-home').addEventListener('click', toggleSound);
    $('btn-results-back').addEventListener('click', function () {
      clearResetConfirmation();
      if (resultsStudent && !activeStudent) goClassroom();
      else goHome();
    });
    $('btn-copy').addEventListener('click', copyResults);
    $('btn-reset').addEventListener('click', resetResults);
    $('btn-student-reset').addEventListener('click', confirmStudentReset);
    $('btn-student-remove').addEventListener('click', confirmStudentRemoval);
    $('btn-unlock').addEventListener('click', function () {
      data.settings.unlockAll = !data.settings.unlockAll;
      saveData();
      renderResults();
    });

    $('btn-back').addEventListener('click', goHome);
    $('btn-hint').addEventListener('click', function () {
      if (updateStats(game.level.id, function (s) { s.hints += 1; })) say(game.level.hint, 'hint');
    });
    $('btn-speed').addEventListener('click', function () {
      data.settings.slow = !data.settings.slow;
      saveData();
      renderTopbar();
    });
    $('btn-sound').addEventListener('click', toggleSound);
    $('btn-run').addEventListener('click', onRun);
    $('btn-step').addEventListener('click', onStep);
    $('btn-delete').addEventListener('click', deleteCommand);
    $('btn-clear').addEventListener('click', clearProgram);
    $('btn-preset').addEventListener('click', restorePreset);
    $('program').addEventListener('click', onProgramClick);

    $('modal').addEventListener('click', function (e) {
      if (e.target === $('modal') && modalOnClose) { hideModal(); modalOnClose(); }
    });

    document.addEventListener('keydown', function (e) {
      if (modalOpen()) {
        if (e.key === 'Escape' && modalOnClose) { hideModal(); modalOnClose(); }
        return;
      }
      if (currentScreen !== 'game' || e.ctrlKey || e.metaKey || e.altKey) return;
      var onButton = e.target && e.target.tagName === 'BUTTON';
      if (e.key === 'ArrowUp') { e.preventDefault(); addCommand('forward'); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); addCommand('left'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); addCommand('right'); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); addCommand('wait'); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); deleteCommand(); }
      else if (e.key === 'Enter' && !onButton) { e.preventDefault(); onRun(); }
      else if (e.key === 'Escape' && game.selected !== null) { game.selected = null; renderProgram(); }
    });
  }

  // İnternet üzerinden açıldığında çevrimdışı kullanım için dosyaları sakla.
  function registerOffline() {
    if (!/^https?:$/.test(location.protocol) || !('serviceWorker' in navigator)) return;
    var link = document.createElement('link');
    link.rel = 'manifest';
    link.href = 'manifest.webmanifest';
    document.head.appendChild(link);
    navigator.serviceWorker.register('sw.js').catch(function () { /* çevrimdışı önbellek isteğe bağlı */ });
  }

  $('modes-art').innerHTML = HERO_SVG;
  $('hero-art').innerHTML = HERO_SVG;
  LEVELS.forEach(function (lv, i) {
    var option = document.createElement('option');
    option.value = i + 1;
    option.textContent = (i + 1) + '. ' + lv.title;
    $('class-level').appendChild(option);
  });
  renderTopbar();
  renderHome();
  bind();
  registerOffline();

  // Testler için küçük bir kapı: durumu okuyabilir, seviyeyi doğrudan açabilir.
  window.BahceBot = { game: game, data: data, openLevel: openLevel, goHome: goHome, renderProgram: renderProgram };
})();
