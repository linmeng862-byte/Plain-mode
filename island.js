// Plain Mode · 灵动岛网页演示动画（不含 Clawd 形象）
(function (global) {
  'use strict';
  var TOMATO = '<svg viewBox="0 0 24 24"><path d="M12 7c-4.8 0-8 3-8 7s3.4 7 8 7 8-3 8-7-3.2-7-8-7z" fill="#FF5A4E"/><path d="M12 7l-2.6-2.2M12 7l2.8-2.4M12 7V3.6M12 7l-4 .6M12 7l4 .5" stroke="#53C26B" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="9" cy="12" rx="1.6" ry="1" fill="#fff" opacity=".45"/></svg>';
  var CUP = '<svg viewBox="0 0 24 24" fill="none" stroke="#7CC4FF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12l-1.4 15a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8z"/><path d="M6.7 10h10.6"/></svg>';
  var PHONE = '<svg viewBox="0 0 24 24" fill="#34C759"><path d="M20 15.5v3a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 4 5.6 1.5 1.5 0 0 1 5.5 4h3a1.5 1.5 0 0 1 1.5 1.3l.4 2.2a1.5 1.5 0 0 1-.4 1.3l-1.3 1.3a12 12 0 0 0 5.2 5.2l1.3-1.3a1.5 1.5 0 0 1 1.3-.4l2.2.4a1.5 1.5 0 0 1 1.3 1.5z"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function bars(n, c) {
    var s = '';
    for (var i = 0; i < n; i++) s += '<i style="animation-delay:' + (-(i * 137 % 900) / 1000) + 's"></i>';
    return '<span class="wv ' + (c || '') + '">' + s + '</span>';
  }
  function cd(sec) {
    sec = Math.max(0, sec | 0);
    return String(sec / 60 | 0).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }
  function crab(k) { try { return typeof crabSVG === 'function' ? crabSVG(k) : ''; } catch (e) { return ''; } }
  function compactHtml(o) {
    switch (o.type) {
      case 'crab': return '<b class="i-l i-crab">' + crab(o.crab || 'sleep') + '</b><span class="i-r">' + (o.v || '') + '</span>';
      case 'pomo': return '<b class="i-l i-crab">' + crab('watch') + '</b><span class="i-r cdn" data-end="' + o.end + '" style="color:#FF7A6E">' + cd((o.end - Date.now()) / 1000) + '</span>';
      case 'task': return o.done
        ? '<b class="i-l ok-c">' + CHECK + '</b><span class="i-r" style="color:#53C26B">完成啦</span>'
        : '<b class="i-l">' + CUP + '</b><span class="i-r cdn" data-end="' + o.end + '" style="color:#7CC4FF">' + cd((o.end - Date.now()) / 1000) + '</span>';
      case 'call': return '<b class="i-l">' + PHONE + '</b><span class="i-r">' + bars(5, 'g') + '<span class="cup" data-start="' + o.start + '" style="color:#34C759">00:00</span></span>';
      case 'music': return '<b class="i-l art"></b><span class="i-r">' + bars(6, 'p') + '</span>';
    }
    return '<span class="i-r" style="margin:auto;font-size:12px;opacity:.6">Plain</span>';
  }
  function expHtml(o) {
    if (o.type === 'pomo') return '<div class="ix"><div class="ix-top"><b class="ix-ic i-crab" style="width:46px;height:36px">' + crab('watch') + '</b><div><div class="ix-k">专注中 · 抱着番茄陪你</div><div class="ix-s">正在陪你倒计时</div></div><span class="ix-big cdn" data-end="' + o.end + '" style="color:#FF7A6E">' + cd((o.end - Date.now()) / 1000) + '</span></div><div class="ix-bar"><i style="width:28%;background:#FF7A6E"></i></div></div>';
    if (o.type === 'task') return '<div class="ix"><div class="ix-top"><b class="ix-ic">' + CUP + '</b><div><div class="ix-k">喝一杯温水</div><div class="ix-s">今日小任务</div></div><span class="ix-big cdn" data-end="' + o.end + '" style="color:#7CC4FF">' + cd((o.end - Date.now()) / 1000) + '</span></div><div class="ix-btns"><span class="ok" data-done>喝完了</span><span data-later>再等等</span></div></div>';
    return compactHtml(o);
  }

  var wrap = null, el = null, cur = null, isExp = false, timer = null;
  function ensure() {
    if (el) return el;
    wrap = document.createElement('div');
    wrap.className = 'pm-isl-wrap';
    el = document.createElement('div');
    el.className = 'pm-isl wide';
    el.onclick = function (e) {
      if (e.target && e.target.hasAttribute('data-done') && cur) {
        cur.done = true; isExp = false; render(); return;
      }
      if (e.target && e.target.hasAttribute('data-later')) {
        isExp = false; render(); return;
      }
      if (cur && (cur.type === 'pomo' || cur.type === 'task')) {
        isExp = !isExp; render();
      }
    };
    wrap.appendChild(el);
    document.body.appendChild(wrap);
    if (!timer) {
      timer = setInterval(function () {
        var n = Date.now();
        el.querySelectorAll('.cdn').forEach(function (x) { x.textContent = cd((+x.dataset.end - n) / 1000); });
        el.querySelectorAll('.cup').forEach(function (x) { x.textContent = cd((n - +x.dataset.start) / 1000); });
      }, 250);
    }
    return el;
  }
  function render() {
    ensure();
    el.classList.toggle('exp', !!(isExp && cur && (cur.type === 'pomo' || cur.type === 'task') && !cur.done));
    el.innerHTML = (isExp && cur && (cur.type === 'pomo' || cur.type === 'task') && !cur.done) ? expHtml(cur) : compactHtml(cur || {});
  }

  global.PlainIsland = {
    show: function (o, exp) { cur = o; isExp = !!exp; render(); },
    hide: function () { if (wrap) { wrap.remove(); wrap = el = null; } }
  };
})(window);
