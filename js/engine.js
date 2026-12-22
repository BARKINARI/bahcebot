/*
 * BahçeBot oyun motoru.
 * Seviye haritasını okur, komutları ve hareketli engelleri (kedi, kötü robot)
 * tamamen deterministik biçimde sırayla çalıştırır.
 * DOM kullanmaz; hem tarayıcıda hem Node testlerinde çalışır.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BahceBotEngine = api;
})(this, function () {
  'use strict';

  // 0: yukarı, 1: sağ, 2: aşağı, 3: sol
  var DIRS = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 }
  ];
  var START_CHARS = { '^': 0, '>': 1, 'v': 2, '<': 3 };
  var OBSTACLE_CHARS = { '#': 'rock', 'T': 'tree', '~': 'pond' };
  var BLOCKING = { rock: true, tree: true, pond: true };
  var ACTOR_KINDS = { cat: true, badbot: true };
  var ACTOR_MODES = { patrol: true, chase: true };

  var LABELS = {
    forward: 'İleri',
    left: 'Sola dön',
    right: 'Sağa dön',
    wait: 'Bekle',
    repeat: 'Tekrarla'
  };

  var CRASH_TEXT = {
    fence: 'çite çarptı',
    rock: 'taşa çarptı',
    tree: 'ağaca çarptı',
    pond: 'göle düşecekti',
    cat: 'kediye denk geldi',
    badbot: 'kötü robota yakalandı'
  };

  var ORDINALS = ['birinci', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı',
    'yedinci', 'sekizinci', 'dokuzuncu', 'onuncu', 'on birinci', 'on ikinci',
    'on üçüncü', 'on dördüncü', 'on beşinci', 'on altıncı', 'on yedinci',
    'on sekizinci', 'on dokuzuncu', 'yirminci', 'yirmi birinci', 'yirmi ikinci',
    'yirmi üçüncü', 'yirmi dördüncü', 'yirmi beşinci', 'yirmi altıncı',
    'yirmi yedinci', 'yirmi sekizinci', 'yirmi dokuzuncu', 'otuzuncu'];

  function ordinal(n) {
    return ORDINALS[n - 1] || (n + '.');
  }

  function cellAt(board, x, y) {
    if (x < 0 || y < 0 || x >= board.w || y >= board.h) return null;
    return board.cells[y * board.w + x];
  }

  function isActorBlocked(board, x, y) {
    var cell = cellAt(board, x, y);
    return !cell || !!BLOCKING[cell.kind] || cell.kind === 'flower';
  }

  function dirBetween(ax, ay, bx, by, fallback) {
    var dx = bx - ax;
    var dy = by - ay;
    if (dx === 0 && dy < 0) return 0;
    if (dx > 0 && dy === 0) return 1;
    if (dx === 0 && dy > 0) return 2;
    if (dx < 0 && dy === 0) return 3;
    return fallback;
  }

  function parseActors(board, specs) {
    if (!specs || !specs.length) return [];
    var seen = {};
    return specs.map(function (spec, idx) {
      if (!ACTOR_KINDS[spec.kind]) throw new Error('Bilinmeyen karakter türü: "' + spec.kind + '"');
      var mode = spec.mode || 'patrol';
      if (!ACTOR_MODES[mode]) throw new Error('Bilinmeyen hareket modu: "' + mode + '"');

      var path = null;
      var x = spec.x;
      var y = spec.y;
      var dir = spec.dir !== undefined ? spec.dir : 1;

      if (spec.path) {
        if (!Array.isArray(spec.path) || spec.path.length < 2) {
          throw new Error('Devriye rotası en az 2 kareden oluşmalı (karakter ' + idx + ')');
        }
        path = spec.path.map(function (pt) {
          var px = pt[0];
          var py = pt[1];
          if (isActorBlocked(board, px, py)) {
            throw new Error('Devriye rotası engelli kareye giriyor: ' + px + ',' + py);
          }
          return [px, py];
        });
        x = path[0][0];
        y = path[0][1];
        dir = dirBetween(path[0][0], path[0][1], path[1][0], path[1][1], dir);
      }

      if (isActorBlocked(board, x, y)) {
        throw new Error('Hareketli engel geçersiz karede başlıyor: ' + x + ',' + y);
      }
      if (x === board.start.x && y === board.start.y) {
        throw new Error('Hareketli engel robotla aynı karede başlayamaz');
      }
      var k = x + ',' + y;
      if (seen[k]) throw new Error('İki hareketli engel aynı karede başlayamaz: ' + k);
      seen[k] = true;

      var every = spec.every || (mode === 'chase' ? 2 : 1);
      return {
        id: idx,
        kind: spec.kind,
        mode: mode,
        x: x,
        y: y,
        dir: ((dir % 4) + 4) % 4,
        every: every,
        path: path,
        pathIndex: 0
      };
    });
  }

  function parseMap(rows, actorSpecs) {
    var h = rows.length;
    var w = rows[0].length;
    var start = null;
    var goal = null;
    var cells = [];
    for (var y = 0; y < h; y++) {
      if (rows[y].length !== w) throw new Error('Harita satırları aynı uzunlukta olmalı (satır ' + (y + 1) + ')');
      for (var x = 0; x < w; x++) {
        var ch = rows[y][x];
        var cell = { x: x, y: y, kind: 'grass' };
        if (ch in START_CHARS) {
          if (start) throw new Error('Haritada birden fazla robot var');
          start = { x: x, y: y, dir: START_CHARS[ch] };
        } else if (ch === 'F') {
          if (goal) throw new Error('Haritada birden fazla çiçek var');
          goal = { x: x, y: y };
          cell.kind = 'flower';
        } else if (OBSTACLE_CHARS[ch]) {
          cell.kind = OBSTACLE_CHARS[ch];
        } else if (ch !== '.') {
          throw new Error('Haritada bilinmeyen karakter: "' + ch + '"');
        }
        cells.push(cell);
      }
    }
    if (!start) throw new Error('Haritada robot yok');
    if (!goal) throw new Error('Haritada çiçek yok');
    var board = { w: w, h: h, start: start, goal: goal, cells: cells, actors: [] };
    board.actors = parseActors(board, actorSpecs);
    return board;
  }

  // Tekrarla bloğu kendisi ve içindeki her komut için birer sayılır.
  function countItems(program) {
    var n = 0;
    program.forEach(function (item) {
      n += 1;
      if (item.type === 'repeat') n += item.body.length;
    });
    return n;
  }

  function validateProgram(program) {
    if (!program.length) return 'Önce komut ekle.';
    for (var i = 0; i < program.length; i++) {
      if (program[i].type === 'repeat' && !program[i].body.length) {
        return 'Tekrarla bloğu boş.';
      }
    }
    return null;
  }

  // Programı tek tek çalıştırılacak adımlara açar; her adım hangi komuttan geldiğini bilir.
  function flatten(program) {
    var steps = [];
    program.forEach(function (item, i) {
      if (item.type === 'repeat') {
        for (var k = 0; k < item.times; k++) {
          item.body.forEach(function (sub, j) {
            steps.push({ type: sub.type, top: i, inner: j, iter: k + 1, times: item.times });
          });
        }
      } else {
        steps.push({ type: item.type, top: i, inner: null, iter: null });
      }
    });
    return steps;
  }

  function cloneActors(actors) {
    return (actors || []).map(function (a) {
      return {
        id: a.id,
        kind: a.kind,
        mode: a.mode,
        x: a.x,
        y: a.y,
        dir: a.dir,
        every: a.every,
        path: a.path,
        pathIndex: a.pathIndex
      };
    });
  }

  function createRun(board, program) {
    return {
      board: board,
      program: program,
      steps: flatten(program),
      index: 0,
      turn: 0,
      x: board.start.x,
      y: board.start.y,
      dir: board.start.dir,
      actors: cloneActors(board.actors),
      status: 'ready', // ready | running | success | crash | done
      visited: [{ x: board.start.x, y: board.start.y }],
      last: null
    };
  }

  function isFinished(run) {
    return run.status === 'success' || run.status === 'crash' || run.status === 'done';
  }

  function actorSnapshot(actors) {
    return actors.map(function (a) {
      var pos = { x: a.x, y: a.y, dir: a.dir };
      return { id: a.id, kind: a.kind, mode: a.mode, from: pos, to: pos, moved: false };
    });
  }

  function isOccupiedByOtherActor(actors, selfIdx, x, y) {
    for (var i = 0; i < actors.length; i++) {
      if (i !== selfIdx && actors[i].x === x && actors[i].y === y) return true;
    }
    return false;
  }

  function advanceActors(run) {
    var board = run.board;
    var actors = run.actors;
    var events = [];

    for (var i = 0; i < actors.length; i++) {
      var a = actors[i];
      var from = { x: a.x, y: a.y, dir: a.dir };
      var moved = false;

      if (run.turn % a.every === 0) {
        if (a.mode === 'patrol') {
          if (a.path) {
            var nextIdx = (a.pathIndex + 1) % a.path.length;
            var np = a.path[nextIdx];
            if (!isOccupiedByOtherActor(actors, i, np[0], np[1])) {
              a.x = np[0];
              a.y = np[1];
              a.pathIndex = nextIdx;
              moved = true;
              var afterIdx = (nextIdx + 1) % a.path.length;
              a.dir = dirBetween(a.x, a.y, a.path[afterIdx][0], a.path[afterIdx][1], a.dir);
            }
          } else {
            var d = DIRS[a.dir];
            var nx = a.x + d.dx;
            var ny = a.y + d.dy;
            if (isActorBlocked(board, nx, ny) || isOccupiedByOtherActor(actors, i, nx, ny)) {
              a.dir = (a.dir + 2) % 4;
              d = DIRS[a.dir];
              nx = a.x + d.dx;
              ny = a.y + d.dy;
            }
            if (!isActorBlocked(board, nx, ny) && !isOccupiedByOtherActor(actors, i, nx, ny)) {
              a.x = nx;
              a.y = ny;
              moved = true;
              // Bir sonraki turda yöneleceği kare engelliyse şimdiden geri dönük bak.
              var lx = a.x + DIRS[a.dir].dx;
              var ly = a.y + DIRS[a.dir].dy;
              if (isActorBlocked(board, lx, ly)) {
                a.dir = (a.dir + 2) % 4;
              }
            }
          }
        } else if (a.mode === 'chase') {
          var dx = run.x - a.x;
          var dy = run.y - a.y;
          var candidates = [];
          if (Math.abs(dx) >= Math.abs(dy)) {
            if (dx !== 0) candidates.push(dx > 0 ? 1 : 3);
            if (dy !== 0) candidates.push(dy > 0 ? 2 : 0);
          } else {
            if (dy !== 0) candidates.push(dy > 0 ? 2 : 0);
            if (dx !== 0) candidates.push(dx > 0 ? 1 : 3);
          }
          for (var c = 0; c < candidates.length; c++) {
            var cd = candidates[c];
            var cx = a.x + DIRS[cd].dx;
            var cy = a.y + DIRS[cd].dy;
            if (!isActorBlocked(board, cx, cy) && !isOccupiedByOtherActor(actors, i, cx, cy)) {
              a.x = cx;
              a.y = cy;
              a.dir = cd;
              moved = true;
              break;
            }
          }
        }
      }

      events.push({
        id: a.id,
        kind: a.kind,
        mode: a.mode,
        from: from,
        to: { x: a.x, y: a.y, dir: a.dir },
        moved: moved
      });
    }

    return events;
  }

  function step(run) {
    if (isFinished(run)) return null;
    if (run.index >= run.steps.length) {
      run.status = 'done';
      return null;
    }
    var s = run.steps[run.index++];
    run.turn += 1;
    run.status = 'running';
    var from = { x: run.x, y: run.y, dir: run.dir };
    var ev = { step: s, index: run.index - 1, turn: run.turn, from: from };
    var playerMoved = false;

    if (s.type === 'left' || s.type === 'right') {
      ev.kind = 'turn';
      ev.playerKind = 'turn';
      ev.turn = s.type === 'left' ? -1 : 1;
      run.dir = (run.dir + (s.type === 'left' ? 3 : 1)) % 4;
    } else if (s.type === 'wait') {
      ev.kind = 'wait';
      ev.playerKind = 'wait';
    } else if (s.type === 'forward') {
      var d = DIRS[run.dir];
      var nx = run.x + d.dx;
      var ny = run.y + d.dy;
      var cell = cellAt(run.board, nx, ny);
      ev.target = { x: nx, y: ny };
      if (!cell) {
        ev.kind = 'crash';
        ev.playerKind = 'crash';
        ev.obstacle = 'fence';
        run.status = 'crash';
      } else if (BLOCKING[cell.kind]) {
        ev.kind = 'crash';
        ev.playerKind = 'crash';
        ev.obstacle = cell.kind;
        run.status = 'crash';
      } else {
        ev.kind = 'move';
        ev.playerKind = 'move';
        run.x = nx;
        run.y = ny;
        playerMoved = true;
        run.visited.push({ x: nx, y: ny });
        if (nx === run.board.goal.x && ny === run.board.goal.y) run.status = 'success';
      }
    }

    if (run.status === 'running' && run.actors.length) {
      ev.actors = advanceActors(run);
      for (var i = 0; i < ev.actors.length; i++) {
        var ae = ev.actors[i];
        var sameCell = run.x === ae.to.x && run.y === ae.to.y;
        var swapped = playerMoved && ae.moved &&
          from.x === ae.to.x && from.y === ae.to.y &&
          run.x === ae.from.x && run.y === ae.from.y;
        if (sameCell || swapped) {
          ev.kind = 'crash';
          ev.obstacle = ae.kind;
          ev.actorId = ae.id;
          ev.target = { x: run.x, y: run.y };
          run.status = 'crash';
          break;
        }
      }
    } else {
      ev.actors = actorSnapshot(run.actors);
    }

    if (run.status === 'running' && run.index >= run.steps.length) run.status = 'done';
    ev.to = { x: run.x, y: run.y, dir: run.dir };
    ev.status = run.status;
    run.last = ev;
    return ev;
  }

  function runAll(board, program) {
    var run = createRun(board, program);
    while (!isFinished(run)) step(run);
    return run;
  }

  // Ekrandaki sıra numarası: Tekrarla kutusu ve içindeki her komut ayrı numara alır.
  function displayNumber(program, top, inner) {
    var n = 0;
    for (var i = 0; i < top; i++) n += 1 + (program[i].type === 'repeat' ? program[i].body.length : 0);
    return n + 1 + (inner === null ? 0 : inner + 1);
  }

  function whereText(program, s) {
    var where = displayNumber(program, s.top, s.inner) + '. komutta';
    return s.inner === null ? where : where + ' (' + s.iter + '. tur)';
  }

  function outcomeMessage(run) {
    if (run.status === 'success') return 'Robot çiçeğe ulaştı!';
    if (run.status === 'crash') {
      return 'Robot ' + whereText(run.program, run.last.step) + ' ' + CRASH_TEXT[run.last.obstacle] +
        '! Hangi komutu değiştirirsin?';
    }
    if (run.status === 'done') {
      return 'Komutlar bitti, robot çiçeğe ulaşamadı.';
    }
    return '';
  }

  // Robotun izlediği yol, seviyede tanımlı rotalardan hangisinden geçti?
  function routeOf(level, visited) {
    if (!level.routes) return -1;
    for (var r = 0; r < level.routes.length; r++) {
      var cells = level.routes[r].cells;
      for (var i = 0; i < visited.length; i++) {
        for (var c = 0; c < cells.length; c++) {
          if (cells[c][0] === visited[i].x && cells[c][1] === visited[i].y) return r;
        }
      }
    }
    return -1;
  }

  // Tekrarla kullanmadan en az kaç komutla çiçeğe gidilebilir? (Statik harita BFS)
  // forbidden: geçilmesi istenmeyen hücreler, [[x, y], ...]
  function shortestPlan(board, forbidden) {
    var banned = {};
    (forbidden || []).forEach(function (c) { banned[c[0] + ',' + c[1]] = true; });
    var key = function (x, y, d) { return x + ',' + y + ',' + d; };
    var startKey = key(board.start.x, board.start.y, board.start.dir);
    var prev = {};
    prev[startKey] = null;
    var queue = [{ x: board.start.x, y: board.start.y, dir: board.start.dir, k: startKey }];
    while (queue.length) {
      var cur = queue.shift();
      if (cur.x === board.goal.x && cur.y === board.goal.y) {
        var plan = [];
        var k = cur.k;
        while (prev[k]) { plan.unshift(prev[k].cmd); k = prev[k].from; }
        return plan;
      }
      var options = [
        { cmd: 'forward', x: cur.x + DIRS[cur.dir].dx, y: cur.y + DIRS[cur.dir].dy, dir: cur.dir },
        { cmd: 'left', x: cur.x, y: cur.y, dir: (cur.dir + 3) % 4 },
        { cmd: 'right', x: cur.x, y: cur.y, dir: (cur.dir + 1) % 4 }
      ];
      for (var i = 0; i < options.length; i++) {
        var o = options[i];
        var cell = cellAt(board, o.x, o.y);
        if (!cell || BLOCKING[cell.kind] || banned[o.x + ',' + o.y]) continue;
        var nk = key(o.x, o.y, o.dir);
        if (nk in prev) continue;
        prev[nk] = { from: cur.k, cmd: o.cmd };
        queue.push({ x: o.x, y: o.y, dir: o.dir, k: nk });
      }
    }
    return null;
  }

  return {
    DIRS: DIRS,
    LABELS: LABELS,
    ordinal: ordinal,
    parseMap: parseMap,
    cellAt: cellAt,
    countItems: countItems,
    displayNumber: displayNumber,
    validateProgram: validateProgram,
    flatten: flatten,
    createRun: createRun,
    step: step,
    isFinished: isFinished,
    runAll: runAll,
    outcomeMessage: outcomeMessage,
    routeOf: routeOf,
    shortestPlan: shortestPlan
  };
});
