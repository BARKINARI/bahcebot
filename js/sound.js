/* BahçeBot sesleri: dosya gerektirmeden Web Audio ile üretilen kısa tonlar. */
(function (root) {
  'use strict';

  var ctx = null;
  var enabled = true;

  function audio() {
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, opts) {
    if (!enabled) return;
    var c = audio();
    if (!c) return;
    opts = opts || {};
    var t = c.currentTime + (opts.delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(opts.vol || 0.12, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  root.BahceBotSound = {
    setEnabled: function (v) { enabled = !!v; },
    add: function () { tone(660, 0.06, { type: 'triangle', vol: 0.07 }); },
    remove: function () { tone(330, 0.07, { type: 'triangle', vol: 0.07 }); },
    step: function () { tone(392, 0.09, { type: 'triangle', vol: 0.09 }); },
    turn: function () { tone(523, 0.09, { to: 698, vol: 0.07 }); },
    wait: function () { tone(440, 0.06, { type: 'sine', vol: 0.06 }); tone(440, 0.06, { type: 'sine', delay: 0.09, vol: 0.04 }); },
    crash: function () { tone(190, 0.38, { type: 'sawtooth', to: 60, vol: 0.1 }); },
    cat: function () { tone(780, 0.14, { type: 'triangle', to: 520, vol: 0.1 }); tone(520, 0.22, { type: 'triangle', delay: 0.12, to: 360, vol: 0.09 }); },
    badbot: function () { tone(240, 0.14, { type: 'square', to: 140, vol: 0.08 }); tone(180, 0.22, { type: 'sawtooth', delay: 0.14, to: 80, vol: 0.09 }); },
    fail: function () { tone(330, 0.16, { type: 'triangle', vol: 0.08 }); tone(262, 0.22, { type: 'triangle', delay: 0.15, vol: 0.08 }); },
    win: function () {
      [523, 659, 784, 1047].forEach(function (f, i) {
        tone(f, 0.2, { type: 'triangle', delay: i * 0.11, vol: 0.12 });
      });
    }
  };
})(window);
