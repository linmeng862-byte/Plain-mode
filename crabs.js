// 灵动岛小螃蟹 · 照 scripts/crabs/ 的原稿逐格移植（common.py + sleep / think / letter / watch / music 的 gen.py）
// 一圈 10 秒，每整秒一个姿势，变化放在 s-0.5；只用慢层。class 统一加 k- 前缀，免得跟页面上的 .phone 之类撞名。
(function () {
  var L = 10;
  var BODY = '#DE886D', BLACK = '#000000', WHITE = '#F4F4F6', BLUSH = '#FF97A2', RED = '#FF4D5E';
  var SKY = '#BFD7FF', GREEN = '#6DBF6A', YELLOW = '#FFE27A', GREY = '#5A5F6B';
  var HEART = ['X.X', 'XXX', '.X.'], NOTE = ['.XX', '.X.', 'XX.'], BANG = ['X', 'X', '.', 'X'];
  var Z = ['XXX', '..X', '.X.', 'X..', 'XXX'];

  function R(x, y, w, h, f) { return '<rect x="' + x + '" y="' + y + '" width="' + (w || 1) + '" height="' + (h || 1) + '"' + (f ? ' fill="' + f + '"' : '') + '/>'; }
  function cl(c) { return c ? ' class="k-' + c + '"' : ''; }
  function pix(rows, x0, y0, color, c) {
    var s = '';
    rows.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (row[x] === 'X') s += R(x0 + x, y0 + y); });
    return '<g' + cl(c) + ' fill="' + color + '">' + s + '</g>';
  }
  function pts(points, color, c) { return '<g' + cl(c) + ' fill="' + color + '">' + points.map(function (p) { return R(p[0], p[1]); }).join('') + '</g>'; }
  function pct(t) { return (+(t / L * 100).toFixed(3)) + '%'; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function perSecond(vals) {
    var eps = 0.02, fr = [[0, vals[0]]];
    for (var s = 1; s < 10; s++) if (!same(vals[s], vals[s - 1])) fr.push([s - 0.5 - eps, vals[s - 1]], [s - 0.5, vals[s]]);
    if (!same(vals[0], vals[9])) fr.push([9.5 - eps, vals[9]], [9.5, vals[0]]);
    return fr;
  }
  function rep(v, n) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }

  function Crab(key) { this.key = key; this.css = []; this.svg = []; }
  Crab.prototype._anim = function (name, frames, fmt) {
    var fr = frames.slice().sort(function (a, b) { return a[0] - b[0]; });
    if (fr[fr.length - 1][0] < L) fr.push([L, fr[0][1]]);
    var n = 'k-' + name, kf = n + '-' + this.key;
    this.css.push('.' + n + '{animation:' + kf + ' 10s infinite linear}');
    this.css.push('@keyframes ' + kf + '{' + fr.map(function (f) { return pct(f[0]) + '{' + fmt(f[1]) + '}'; }).join('') + '}');
  };
  Crab.prototype.show = function (c, secs) {
    var v = []; for (var s = 0; s < 10; s++) v.push(secs.indexOf(s) >= 0 ? 1 : 0);
    this._anim(c, perSecond(v), function (x) { return 'opacity:' + x; });
  };
  Crab.prototype.move = function (c, offs) {
    this._anim(c, perSecond(offs), function (x) { return 'transform:translate(' + x[0] + 'px,' + x[1] + 'px)'; });
  };
  Crab.prototype.add = function (s) { this.svg.push(s); };
  Crab.prototype.shadow = function (x, w) { this.add('<rect x="' + (x == null ? 3 : x) + '" y="15" width="' + (w || 9) + '" height="1" fill="#000" opacity="0.5"/>'); };
  Crab.prototype.legs = function (c) { this.add('<g' + cl(c) + ' fill="' + BODY + '">' + [3, 5, 9, 11].map(function (x) { return R(x, 13, 1, 2); }).join('') + '</g>'); };
  Crab.prototype.torso = function () { this.add(R(2, 6, 11, 7, BODY)); };
  var SHAPES = {
    open: [[4, 8], [4, 9], [10, 8], [10, 9]], closed: [[3, 9], [4, 9], [10, 9], [11, 9]],
    smile: [[4, 8], [3, 9], [5, 9], [10, 8], [9, 9], [11, 9]],
    wide: [[4, 8], [4, 9], [5, 8], [5, 9], [9, 8], [9, 9], [10, 8], [10, 9]],
    up: [[4, 7], [4, 8], [10, 7], [10, 8]], left: [[3, 8], [3, 9], [9, 8], [9, 9]],
    right: [[5, 8], [5, 9], [11, 8], [11, 9]], wink: [[3, 9], [4, 9], [10, 8], [10, 9]],
    down: [[4, 9], [4, 10], [10, 9], [10, 10]]
  };
  Crab.prototype.eyes = function (faces) {
    for (var n in faces) { this.add(pts(SHAPES[n], BLACK, 'eye-' + n)); this.show('eye-' + n, faces[n]); }
  };
  Crab.prototype.blush = function (secs) { this.add('<g class="k-blush" fill="' + BLUSH + '">' + R(3, 10, 2, 1) + R(10, 10, 2, 1) + '</g>'); this.show('blush', secs); };
  Crab.prototype.arm = function (side, c, offs, secs) {
    this.add('<g class="k-' + c + '" fill="' + BODY + '">' + R(side === 'l' ? 0 : 13, 9, 2, 2) + '</g>');
    if (offs) this.move(c, offs);
    if (secs) this.show(c, secs);
  };
  Crab.prototype.pops = function (items, color, prefix) {
    var k = this;
    items.forEach(function (it, i) { k.add(pix(it[1], it[2], it[3], color, prefix + i)); k.show(prefix + i, [it[0]]); });
  };
  // viewBox 收到紧凑态那块安全区（x -3..18、y 0..16）
  Crab.prototype.svgText = function () {
    // 12-16：每只的类名/动画名加上自己的 key —— 同页好几只时 <style> 是全局的，共用的 k-eye-open 会被后画的那只盖掉（「在想」那只就丢过一帧眼睛）
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -1 24 18" shape-rendering="crispEdges"><style>' + this.css.join('') + '</style>' + this.svg.join('') + '</svg>';
    return svg.replace(/\bk-/g, 'k' + this.key + '-');
  };

  var B = {};
  B.sleep = function () {   // 睡帽小毯子，S6 偷看、S7 看见你冒心、S8 笑、S9 又睡
    var k = new Crab('sleep'), CAP = '#8FA3C0', BLANKET = '#C7A9B0', ZC = '#BFD7FF';
    var breath = [0, 1, 0, 1, 0, 1, -1, -1, -1, 1];
    k.move('arms', breath.map(function (b) { return [0, b]; }));
    k.show('closed', [0, 1, 2, 3, 4, 5, 9]); k.show('peek', [6]); k.show('open', [7]); k.show('smile', [8]); k.show('blush', [7, 8]);
    k.move('pom', rep([0, 0], 6).concat(rep([0, -1], 3), [[0, 0]]));
    var zs = ['XX', '.X', 'XX'];
    var pops = [[0, zs, 15, 4], [1, Z, 16, 1], [2, Z, 17, 0], [3, zs, 15, 4], [4, Z, 16, 1], [5, Z, 17, 0], [9, zs, 15, 4]];
    var hp = [[7, HEART, 15, 3], [8, HEART, 16, 0]];
    pops.forEach(function (p, i) { k.show('z' + i, [p[0]]); });
    hp.forEach(function (p, i) { k.show('h' + i, [p[0]]); });
    k.add('<rect x="1" y="15" width="13" height="1" fill="#000" opacity="0.5"/>');
    k.add(R(2, 6, 11, 7, BODY));
    k.add('<g class="k-closed" fill="#000">' + R(3, 9) + R(4, 9) + R(10, 9, 2, 1) + '</g>');
    k.add('<g class="k-peek" fill="#000">' + R(3, 9, 2, 1) + R(10, 8, 1, 2) + '</g>');
    k.add('<g class="k-open" fill="#000">' + R(4, 8, 1, 2) + R(10, 8, 1, 2) + '</g>');
    k.add('<g class="k-smile" fill="#000">' + R(4, 8) + R(3, 9) + R(5, 9) + R(10, 8) + R(9, 9) + R(11, 9) + '</g>');
    k.add('<g class="k-blush" fill="' + BLUSH + '">' + R(3, 10, 2, 1) + R(10, 10, 2, 1) + '</g>');
    k.add('<g fill="' + WHITE + '">' + R(2, 5, 11, 1) + '</g>');
    k.add(pix(['.......XXXX', '....XXXXXX.', '..XXXXXXX..', '.XXXXXXXXX.'], 2, 1, CAP, 'cap'));
    k.add('<g class="k-pom" fill="' + WHITE + '">' + R(13, 1, 2, 2) + '</g>');
    k.add('<g fill="' + BLANKET + '">' + R(1, 11, 13, 4) + '</g>');
    k.add('<g fill="' + WHITE + '" opacity="0.55">' + R(1, 11, 13, 1) + '</g>');
    k.add('<g class="k-arms" fill="' + BODY + '">' + R(0, 10, 2, 2) + R(13, 10, 2, 2) + '</g>');
    pops.forEach(function (p, i) { k.add(pix(p[1], p[2], p[3], ZC, 'z' + i)); });
    hp.forEach(function (p, i) { k.add(pix(p[1], p[2], p[3], RED, 'h' + i)); });
    return k;
  };
  B.think = function () {   // 托腮想你 → 想到了脸红 → 捧手机打字 → 纸飞机发出去
    var k = new Crab('think');
    k.shadow(); k.legs(); k.torso();
    k.eyes({ up: [0, 1, 2], smile: [3, 9], wide: [4], down: [5, 6, 7], open: [8] });
    k.blush([3, 9]);
    k.add(pts([[13, 5]], WHITE, 'b0')); k.show('b0', [0, 1, 2, 3]);
    k.add(pts([[15, 3], [16, 3], [15, 4], [16, 4]], WHITE, 'b1')); k.show('b1', [1]);
    k.add(pix(['.XXX.', 'XXXXX', 'XXXXX', 'XXXXX', '.XXX.'], 14, 0, WHITE, 'cloud')); k.show('cloud', [2, 3]);
    k.add(pix(HEART, 15, 1, RED, 'cheart')); k.show('cheart', [2, 3]);
    k.add(pix(BANG, 7, 0, YELLOW, 'bang')); k.show('bang', [4]);
    k.arm('l', 'al', rep([0, 0], 5).concat(rep([1, 1], 4), [[0, 0]]));
    k.arm('r', 'ar', rep([0, -1], 4).concat([[0, 0]], rep([-1, 1], 4), [[0, 0]]));
    k.add('<g class="k-phn">' + R(5, 11, 5, 3, GREY) + R(6, 12, 3, 1, SKY) + '</g>'); k.show('phn', [5, 6, 7, 8]);
    k.add(pix(['XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'X......'], 13, 0, WHITE, 'say')); k.show('say', [5, 6, 7]);
    k.add(pts([[14, 1]], BLACK, 'd0')); k.show('d0', [5, 6, 7]);
    k.add(pts([[16, 1]], BLACK, 'd1')); k.show('d1', [6, 7]);
    k.add(pts([[18, 1]], BLACK, 'd2')); k.show('d2', [7]);
    k.add(pix(['X....', 'XXX..', 'XXXXX', 'XXX..'], 15, 0, WHITE, 'plane')); k.show('plane', [8]);
    return k;
  };
  B.letter = function () {  // 铺信纸 → 写 → 笔抵着脸想你 → 装信封贴邮票 → 举高 → 飞走冒心
    var k = new Crab('letter'), PAPER = '#E9DCC4', FLAP = '#C9B79A';
    k.legs(); k.torso();
    k.eyes({ down: [0, 1, 2, 5, 6], up: [3], smile: [4, 7, 8], open: [9] });
    k.blush([3, 8]);
    k.add('<rect class="k-paper" x="3" y="11" width="9" height="3" fill="' + PAPER + '"/>'); k.show('paper', [0, 1, 2, 3, 4, 9]);
    k.add(pts([[4, 12], [5, 12]], BLACK, 'w1')); k.show('w1', [1, 2, 3, 4]);
    k.add(pts([[7, 12], [8, 12]], BLACK, 'w2')); k.show('w2', [2, 3, 4]);
    k.add(pts([[10, 12]], BLACK, 'w3')); k.show('w3', [4]);
    k.add(pix(HEART, 9, 11, RED, 'wh')); k.show('wh', [4]);
    function env(c, x, y, secs, ss) {
      k.add('<g class="k-' + c + '">' + R(x, y, 9, 4, PAPER) + R(x, y, 9, 1, FLAP) + R(x + 2, y + 1, 5, 1, FLAP) + '</g>'); k.show(c, secs);
      k.add(pts([[x + 7, y + 2], [x + 8, y + 2], [x + 7, y + 3], [x + 8, y + 3]], RED, c + 's')); k.show(c + 's', ss);
    }
    env('elow', 3, 10, [5, 6], [6]);
    env('eup', 3, 0, [7], [7]);
    k.add('<g class="k-efly">' + R(14, 0, 5, 3, PAPER) + R(14, 0, 5, 1, FLAP) + '</g>'); k.show('efly', [8]);
    k.add(pts([[17, 1], [18, 1]], RED, 'eflys')); k.show('eflys', [8]);
    k.arm('l', 'al', rep([0, 0], 7).concat([[1, -5]], rep([0, 0], 2)));
    k.arm('r', 'ar', rep([-1, 1], 3).concat([[0, -2]], [[-1, 1]], rep([0, 0], 2), [[-1, -5]], [[0, 0]], [[-1, 1]]));
    k.add('<g class="k-penv">' + pts([[14, 9], [15, 8]], YELLOW, 'pen') + '</g>'); k.show('penv', [0, 1, 2, 3, 4, 9]);
    k.move('pen', rep([-1, 1], 3).concat([[0, -2]], [[-1, 1]], rep([0, 0], 4), [[-1, 1]]));
    k.add(pix(HEART, 8, 1, RED, 'heart')); k.show('heart', [8]);
    return k;
  };
  B.watch = function () {   // 抱着番茄钟陪你
    var k = new Crab('watch');
    k.legs(); k.torso();
    k.eyes({ open: [0, 3, 6, 9], closed: [1], down: [2], smile: [4, 5], left: [7], right: [8] });
    k.blush([4, 9]);
    k.add(pix(['.XXX.', 'XXXXX', 'XXXXX', '.XXX.'], 5, 10, RED));
    k.add(pts([[6, 9], [8, 9], [7, 8]], GREEN));
    var ring = [[7, 10], [8, 10], [9, 11], [9, 12], [8, 13], [7, 13], [6, 13], [5, 12], [5, 11], [6, 10]];
    ring.forEach(function (p, s) { k.add(pts([p], WHITE, 't' + s)); k.show('t' + s, [s]); });
    k.arm('l', 'al');
    k.arm('r', 'ar', rep([0, 0], 5).concat([[0, -5]], rep([0, 0], 4)));
    k.add(pix(HEART, 12, 1, RED, 'heart')); k.show('heart', [4]);
    k.add(pix(['.X.', 'XXX', '.X.'], 16, 1, YELLOW, 'spark')); k.show('spark', [5]);
    return k;
  };
  B.music = function () {   // 戴耳机点头
    var k = new Crab('music');
    k.legs();
    k.add('<g class="k-bob">');
    k.torso();
    k.eyes({ smile: [0, 1, 2, 3, 6, 9], closed: [4, 5], open: [7], wink: [8] });
    k.blush([7, 8]);
    k.add(pix(['.XXXXXXXXX.', 'X.........X'], 2, 4, GREY));
    k.add('<g fill="' + BLUSH + '">' + R(1, 6, 2, 3) + R(12, 6, 2, 3) + '</g>');
    k.arm('l', 'al', rep([0, 0], 4).concat([[0, -4], [0, -3]], rep([0, 0], 4)));
    k.arm('r', 'ar', rep([0, 0], 4).concat([[0, -3], [0, -4]], rep([0, 0], 4)));
    k.add('</g>');
    var bob = []; for (var s = 0; s < 10; s++) bob.push([0, s % 2]);
    k.move('bob', bob);
    k.pops([[0, NOTE, 16, 2], [2, NOTE, -3, 1], [4, NOTE, 16, 0], [6, NOTE, -3, 3], [8, NOTE, 16, 1]], SKY, 'ns');
    k.pops([[1, NOTE, -3, 3], [3, NOTE, 16, 0], [5, NOTE, -2, 0], [7, NOTE, 16, 3], [9, NOTE, -3, 0]], YELLOW, 'ny');
    return k;
  };

  var cache = {};
  window.crabSVG = function (key) {
    if (!cache[key]) cache[key] = B[key]().svgText();
    return cache[key];
  };
})();
