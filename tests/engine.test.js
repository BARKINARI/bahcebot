// Çalıştırmak için: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const LEVELS = require('../js/levels.js');

const F = { type: 'forward' };
const L = { type: 'left' };
const R = { type: 'right' };
const W = { type: 'wait' };
const rep = (times, body) => ({ type: 'repeat', times, body });

// Her seviye için örnek doğru çözüm.
const SOLUTIONS = {
  1: [F, F, F, F, F],
  2: [F, F, L, F, F, F, R, F, F, F],
  3: [F, F, R, F, F, F, L, F, F, F],
  4: [F, F, F, F, L, F, F, F, R, F, F, L, F],
  5: [rep(5, [F, L, F, R])],
  6: [rep(3, [F]), W, rep(4, [F])],
  7: [F, F, W, rep(3, [F]), L, rep(5, [F]), R, F, F],
  8: [rep(3, [F]), L, F, W, rep(4, [F]), R, F, F, L, F, R, rep(3, [F])],
  9: [F, L, rep(7, [F]), R, rep(8, [F])],
  10: [F, L, rep(7, [F]), R, rep(3, [F]), W, rep(5, [F])],
  11: [F, L, rep(8, [F]), R, rep(3, [F]), W, rep(5, [F])],
  12: [F, L, F, F, R, rep(5, [F]), W, rep(4, [F]), R, F, F, L, F]
};

const EXPECTED_SIZES = {
  1: [6, 6], 2: [6, 6], 3: [6, 6],
  4: [7, 7], 5: [7, 7],
  6: [8, 8], 7: [8, 8],
  8: [9, 9],
  9: [10, 10], 10: [10, 10],
  11: [11, 11],
  12: [12, 12]
};

const levelById = (id) => LEVELS.find((l) => l.id === id);
const board = (id) => {
  const lv = levelById(id);
  return E.parseMap(lv.map, lv.actors);
};

test('on iki seviye var, kimlikleri sıralı ve boyutlar 6×6 → 12×12 büyüyor', () => {
  assert.deepEqual(LEVELS.map((l) => l.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (const lv of LEVELS) {
    const b = E.parseMap(lv.map, lv.actors);
    assert.deepEqual([b.w, b.h], EXPECTED_SIZES[lv.id], `seviye ${lv.id} boyutu beklenenden farklı`);
  }
});

for (const level of LEVELS) {
  test(`seviye ${level.id}: harita geçerli, örnek çözüm çalışıyor ve sınırın içinde`, () => {
    const b = E.parseMap(level.map, level.actors);
    const sol = SOLUTIONS[level.id];
    const run = E.runAll(b, sol);
    assert.equal(run.status, 'success', `seviye ${level.id} durumu: ${run.status} (${E.outcomeMessage(run)})`);
    assert.ok(E.countItems(sol) <= level.maxCommands, 'çözüm komut sınırını aşıyor');
    const used = new Set();
    JSON.stringify(sol, (k, v) => { if (k === 'type') used.add(v); return v; });
    for (const t of used) assert.ok(level.allowed.includes(t), `${t} bu seviyede kullanılamıyor`);
  });
}

test('1–4. seviyelerde tekrar kullanmadan sınır içinde çözüm var', () => {
  for (const id of [1, 2, 3, 4]) {
    const lv = levelById(id);
    const plan = E.shortestPlan(E.parseMap(lv.map));
    assert.ok(plan, `seviye ${id} çözülemiyor`);
    assert.ok(plan.length <= lv.maxCommands, `seviye ${id}: en kısa çözüm ${plan.length}`);
  }
});

test('5. seviye Tekrarla olmadan komut sınırına sığmıyor', () => {
  const level = levelById(5);
  const plan = E.shortestPlan(E.parseMap(level.map));
  assert.ok(plan.length > level.maxCommands);
});

test('3. seviyedeki hazır komutlar sekizinci komutta taşa çarpıyor', () => {
  const level = levelById(3);
  const run = E.runAll(E.parseMap(level.map), level.preset);
  assert.equal(run.status, 'crash');
  assert.equal(run.last.obstacle, 'rock');
  assert.equal(run.last.step.top, 7);
  assert.equal(E.outcomeMessage(run), 'Robot 8. komutta taşa çarptı! Hangi komutu değiştirirsin?');
});

test('6. seviyede beklemeden yürümek kediye çarpar', () => {
  const run = E.runAll(board(6), [rep(7, [F])]);
  assert.equal(run.status, 'crash');
  assert.equal(run.last.obstacle, 'cat');
  assert.match(E.outcomeMessage(run), /kediye denk geldi/);
});

test('9. seviyede takipçi kedi alt koridorda robotu yakalar', () => {
  const run = E.runAll(board(9), [rep(5, [F])]);
  assert.equal(run.status, 'crash');
  assert.equal(run.last.obstacle, 'cat');
});

test('10. seviyede takipçi kötü robot alt koridorda yakalar, beklemeden üst geçit kediye çarpar', () => {
  const runBot = E.runAll(board(10), [rep(5, [F])]);
  assert.equal(runBot.status, 'crash');
  assert.equal(runBot.last.obstacle, 'badbot');
  assert.match(E.outcomeMessage(runBot), /kötü robota yakalandı/);

  const runCat = E.runAll(board(10), [F, L, rep(7, [F]), R, rep(8, [F])]);
  assert.equal(runCat.status, 'crash');
  assert.equal(runCat.last.obstacle, 'cat');
});

test('kafa kafaya yer değiştirme (swap collision) yakalanır', () => {
  const b = E.parseMap(['>..F'], [{ kind: 'cat', mode: 'patrol', x: 1, y: 0, dir: 3 }]);
  const run = E.runAll(b, [F]);
  assert.equal(run.status, 'crash');
  assert.equal(run.last.obstacle, 'cat');
});

test('wait komutu robotu yerinde tutar, kediyi ilerletir', () => {
  const b = E.parseMap(['>....F'], [{ kind: 'cat', mode: 'patrol', x: 3, y: 0, dir: 1 }]);
  const run = E.createRun(b, [W]);
  const ev = E.step(run);
  assert.equal(ev.kind, 'wait');
  assert.deepEqual([run.x, run.y], [0, 0]);
  assert.deepEqual([run.actors[0].x, run.actors[0].y], [4, 0]);
  // Bir sonraki kare çiçek (F) olduğu için kedi geri dönük bakmalı.
  assert.equal(run.actors[0].dir, 3);
});

test('çite çarpma mesajı', () => {
  const run = E.runAll(board(1), [L, L, F]);
  assert.equal(run.status, 'crash');
  assert.equal(run.last.obstacle, 'fence');
  assert.match(E.outcomeMessage(run), /3\. komutta çite çarptı/);
});

test('göl mesajı ve tekrar bloğu içindeki konum', () => {
  // 1. seviyede (0,3) -> (1,3) -> sağa dön -> (1,4) gölet
  const run = E.runAll(board(1), [F, R, rep(2, [F])]);
  assert.equal(run.status, 'crash');
  assert.equal(run.last.obstacle, 'pond');
  assert.equal(E.outcomeMessage(run),
    'Robot 4. komutta (1. tur) göle düşecekti! Hangi komutu değiştirirsin?');
});

test('komutlar biterse eksik komut mesajı verilir', () => {
  const run = E.runAll(board(1), [F]);
  assert.equal(run.status, 'done');
  assert.match(E.outcomeMessage(run), /Komutlar bitti/);
});

test('robot çiçeğe varınca kalan komutlar çalışmaz', () => {
  const run = E.runAll(board(1), [F, F, F, F, F, F, F]);
  assert.equal(run.status, 'success');
  assert.equal(run.index, 5);
});

test('dönüşler yerinde yapılır', () => {
  const run = E.createRun(board(1), [L, L, R]);
  E.step(run);
  assert.equal(run.dir, 0);
  E.step(run);
  assert.equal(run.dir, 3);
  E.step(run);
  assert.equal(run.dir, 0);
  assert.deepEqual([run.x, run.y], [0, 3]);
  assert.equal(run.status, 'done');
});

test('boş program ve boş tekrar bloğu engellenir', () => {
  assert.ok(E.validateProgram([]));
  assert.ok(E.validateProgram([rep(3, [])]));
  assert.equal(E.validateProgram([F]), null);
});

test('komut sayımı tekrar bloğunu ve içini sayar', () => {
  assert.equal(E.countItems([F, rep(3, [F, L]), R]), 5);
});

test('ekran numaraları tekrar bloğunu da sayar', () => {
  const p = [F, rep(3, [F, L]), R];
  assert.equal(E.displayNumber(p, 0, null), 1);
  assert.equal(E.displayNumber(p, 1, null), 2);
  assert.equal(E.displayNumber(p, 1, 1), 4);
  assert.equal(E.displayNumber(p, 2, null), 5);
});

test('12. seviyede her iki rota da sınır içinde çözülebilir ve tanınır', () => {
  const level = levelById(12);
  const b = E.parseMap(level.map, level.actors);

  const top = E.runAll(b, SOLUTIONS[12]);
  assert.equal(top.status, 'success');
  assert.equal(E.routeOf(level, top.visited), 0);

  const bottomSol = [F, R, rep(7, [F]), L, rep(9, [F]), L, rep(7, [F]), R, F];
  assert.ok(E.countItems(bottomSol) <= level.maxCommands);
  const bottom = E.runAll(b, bottomSol);
  assert.equal(bottom.status, 'success');
  assert.equal(E.routeOf(level, bottom.visited), 1);

  const topPlan = E.shortestPlan(b, level.routes[1].cells);
  const bottomPlan = E.shortestPlan(b, level.routes[0].cells);
  assert.ok(topPlan.length < bottomPlan.length, 'üst yol alt yoldan kısa olmalı');
});

test('harita ve hareketli engel hataları yakalanır', () => {
  assert.throws(() => E.parseMap(['..', '.']), /aynı uzunlukta/);
  assert.throws(() => E.parseMap(['..F']), /robot yok/);
  assert.throws(() => E.parseMap(['>..']), /çiçek yok/);
  assert.throws(() => E.parseMap(['>.X.F']), /bilinmeyen/);
  assert.throws(() => E.parseMap(['>#F'], [{ kind: 'cat', mode: 'patrol', x: 1, y: 0, dir: 1 }]), /geçersiz kare/);
  assert.throws(() => E.parseMap(['>.F'], [{ kind: 'cat', mode: 'patrol', x: 0, y: 0, dir: 1 }]), /aynı karede/);
  assert.throws(() => E.parseMap(['>.F'], [{ kind: 'dog', mode: 'patrol', x: 1, y: 0, dir: 1 }]), /Bilinmeyen karakter/);
});
