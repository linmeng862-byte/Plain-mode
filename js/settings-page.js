(function() {
  var CHEV = '<svg class="sp-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';
  function ico(p) {
    return '<span class="sp-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg></span>";
  }
  var I = {
    search: ico('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    leto: ico('<path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>'),
    backup: ico('<path d="M4 8h13l-3-3M20 16H7l3 3"/>'),
    think: ico('<circle cx="12" cy="12" r="8"/><path d="M12 7.5v4.5l2.5 1.5"/>'),
    tr: ico('<path d="M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>'),
    voice: ico('<path d="M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3z"/><path d="M19 11a7 7 0 01-14 0M12 18v3"/>'),
    prefs: ico('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 11.5h7M8.5 15h4"/>'),
    look: ico('<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 000 18z" fill="currentColor"/>'),
    island: ico('<rect x="6" y="2.5" width="12" height="19" rx="3"/><rect x="9.5" y="4.5" width="5" height="1.6" rx=".8"/>'),
    exp: ico('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),
    membak: ico('<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12v6c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-6"/>')
  };
  function toggle(id) {
    return '<label class="attach-toggle" onclick="event.stopPropagation()"><input type="checkbox" id="' + id + '"><span class="attach-toggle-track"></span></label>';
  }
  function row(o) {
    return "<" + (o.sw ? "div" : 'button type="button"') + ' class="sp-row"' + (o.go ? ' data-go="' + o.go + '"' : "") + ">" + o.icon + '<span class="sp-txt">' + o.label + (o.sub ? "<small>" + o.sub + "</small>" : "") + "</span>" + (o.sw ? toggle(o.sw) : (o.val ? '<span class="sp-val" id="' + o.val + '"></span>' : "") + CHEV) + "</" + (o.sw ? "div" : "button") + ">";
  }
  var SUBS = {
    backup: {
      title: "备用线路",
      find: function() {
        return document.querySelector(".drawer-backup-section");
      },
      open: function() {
        if (typeof loadBackupConfig === "function") loadBackupConfig();
      }
    },
    voice: {
      title: "语音与推送",
      find: function() {
        return document.querySelector(".drawer-api-section");
      }
    },
    prefs: {
      title: "潜意识便签",
      find: function() {
        var s = document.getElementById("drawerPrefsStatus");
        return s && s.parentElement;
      },
      open: function() {
        if (typeof prefsStatus === "function") prefsStatus();
      }
    },
    look: {
      title: "外观",
      find: function() {
        return document.querySelector(".drawer-ombre-section");
      }
    },
    island: {
      title: "灵动岛自检",
      find: function() {
        var b = document.getElementById("laCheckBtn");
        return b && b.parentElement;
      }
    },
    membak: {
      title: "记忆备份",
      find: function() {
        var d = document.createElement("div");
        d.id = "spMemBak";
        return d;
      },
      open: function() {
        loadMemBak(true);
      }
    }
  };
  var X = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>';
  var BACK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  function build() {
    var root = document.createElement("div");
    root.id = "settingsPage";
    root.setAttribute("aria-hidden", "true");
    var main = '<div class="sp-view sp-main"><div class="sp-head"><button class="sp-x" data-close aria-label="关闭">' + X + '</button><div class="sp-title">Settings</div><span></span></div><div class="sp-body">' + '<div class="sp-label">他</div><div class="sp-card">' + row({
      icon: I.search,
      label: "联网搜索",
      sub: "改了下一句会重开一次进程",
      sw: "spWebSearch"
    }) + row({
      icon: I.leto,
      label: "Friend 叫醒",
      sub: "群里有人 @ 他就叫醒他",
      sw: "spFriendWake"
    }) + row({
      icon: I.backup,
      label: "备用线路",
      sub: "主线挂了自动切过去",
      sw: "spBackupOn"
    }) + "</div>" + '<div class="sp-label">显示</div><div class="sp-card">' + row({
      icon: I.think,
      label: "思考摘要",
      sub: "关了他照常想，只是不显示；改了下一句会重开一次进程",
      sw: "spThinkShow"
    }) + row({
      icon: I.tr,
      label: "思考摘要翻译",
      sub: "英文摘要翻成中文，只影响这台",
      sw: "spThinkTr"
    }) + row({
      icon: I.look,
      label: "外观",
      go: "look"
    }) + "</div>" + '<div class="sp-label">接口</div><div class="sp-card">' + row({
      icon: I.backup,
      label: "备用线路",
      go: "backup",
      val: "spBackupVal"
    }) + row({
      icon: I.voice,
      label: "语音与推送",
      go: "voice"
    }) + row({
      icon: I.prefs,
      label: "潜意识便签",
      go: "prefs"
    }) + row({
      icon: I.island,
      label: "灵动岛自检",
      go: "island"
    }) + "</div>" + '<div class="sp-label">数据</div><div class="sp-card">' + row({
      icon: I.membak,
      label: "记忆备份",
      sub: "每天凌晨四点多推到私有仓库",
      go: "membak",
      val: "spMemBakVal"
    }) + row({
      icon: I.exp,
      label: "导出聊天和记忆",
      sub: "对话、他的日记、feels 和 memories，一个 JSON",
      go: "exportchat"
    }) + "</div></div></div>";
    var sub = '<div class="sp-view sp-sub"><div class="sp-head"><button class="sp-x" data-back aria-label="返回">' + BACK + '</button><div class="sp-title" id="spSubTitle"></div><span></span></div><div class="sp-body"><div class="sp-slot" id="spSlot"></div></div></div>';
    root.innerHTML = '<div class="sp-mask" data-close></div><div class="sp-sheet">' + main + sub + "</div>";
    document.body.appendChild(root);
    var store = document.createElement("div");
    store.hidden = true;
    root.appendChild(store);
    Object.keys(SUBS).forEach(function(k) {
      var el = SUBS[k].find();
      if (el) {
        SUBS[k].el = el;
        store.appendChild(el);
      }
    });
    SUBS._store = store;
    root.addEventListener("click", function(e) {
      if (e.target.closest("[data-close]")) return close();
      if (e.target.closest("[data-back]")) return back();
      var go = e.target.closest("[data-go]");
      if (!go) return;
      var k = go.getAttribute("data-go");
      if (ACTS[k]) return ACTS[k]();
      openSub(k);
    });
    bindSwitch("spWebSearch", function(on) {
      return _setWebSearch(on);
    });
    bindSwitch("spFriendWake", function(on) {
      return _setFriendWake(on);
    });
    bindSwitch("spThinkShow", function(on) {
      return _setThinkShow(on);
    });
    bindSwitch("spThinkTr", function(on) {
      return _setThinkTr(on);
    });
    bindSwitch("spBackupOn", setBackup);
    return root;
  }
  function bindSwitch(id, fn) {
    var t = document.getElementById(id);
    t.onchange = function() {
      Promise.resolve(fn(t.checked)).catch(function() {}).then(sync);
    };
  }
  var _backup = null;
  function loadBackup() {
    return api("/api/settings/backup").then(function(r) {
      return r.json();
    }).then(function(d) {
      _backup = d;
    }).catch(function() {});
  }
  function setBackup(on) {
    return api("/api/settings/backup", {
      method: "POST",
      body: JSON.stringify({
        on: on
      })
    }).then(function(r) {
      return r.json();
    }).then(function(d) {
      if (on && !d.active) toast("开关开了，但这家还没填 key —— 进下面「备用线路」填一下"); else toast(on ? "备用线路开了：主线挂了会自动切过去" : "备用线路关了");
      return loadBackup().then(function() {
        if (typeof loadBackupConfig === "function") loadBackupConfig();
      });
    }).catch(function() {
      toast("没存上，再试一次");
    });
  }
  function sync() {
    function set(id, v) {
      var t = document.getElementById(id);
      if (t) t.checked = !!v;
    }
    try {
      set("spWebSearch", _webSearch);
    } catch (e) {}
    try {
      set("spFriendWake", _letoWake);
    } catch (e) {}
    try {
      set("spThinkShow", _thinkShow);
    } catch (e) {}
    try {
      set("spThinkTr", _thinkTr);
    } catch (e) {}
    set("spBackupOn", _backup && _backup.on);
    var v = document.getElementById("spBackupVal");
    if (v && _backup) {
      var p = _backup.providers && _backup.providers[_backup.provider];
      v.textContent = _backup.provider + (p && !p.configured ? " · 没填 key" : "");
    }
  }
  function _mbLast(days) {
    for (var i = days.length - 1; i >= 0; i--) if (!days[i].missed && !days[i].pending) return days[i];
    return null;
  }
  function _mbDate(s) {
    var p = s.split("-");
    return +p[1] + "月" + +p[2] + "日";
  }
  function loadMemBak(full) {
    return api("/api/settings/mem-backup").then(function(r) {
      return r.json();
    }).then(function(d) {
      var days = d.days || [], last = _mbLast(days), today = days.length && days[days.length - 1];
      var v = document.getElementById("spMemBakVal");
      if (v) {
        v.textContent = d.missing ? "没找到日志" : !last ? "14 天没跑" : last.ok ? (last === today ? "今天 " : _mbDate(last.date) + " ") + last.time + " 正常" : "上次失败";
        v.classList.toggle("sp-bad", !!(d.missing || !last || !last.ok));
      }
      if (!full) return;
      var el = document.getElementById("spMemBak");
      if (!el) return;
      if (d.missing) {
        el.innerHTML = '<div class="sp-note">这台没找到备份日志。</div>';
        return;
      }
      var grid = days.map(function(x) {
        var c = x.pending ? "pending" : x.missed ? "missed" : x.ok ? "ok" : "bad";
        var t = _mbDate(x.date) + "：" + (x.pending ? "今天还没到点" : x.missed ? "那天没跑" : x.ok ? "正常" : "失败 · " + x.fails.join("；"));
        return '<span class="mb-cell mb-' + c + '" title="' + t + '"></span>';
      }).join("");
      var h = '<div class="mb-grid">' + grid + '</div><div class="mb-axis"><span>' + _mbDate(days[0].date) + "</span><span>今天</span></div>";
      if (last) {
        var it = last.items || {};
        var rows = [ [ "窗口", it.traces, "个" ], [ "桶", it.buckets, "个" ], [ "会话", it.sessions, "个" ], [ "消息", it.messages, "条" ], [ "日记", it.diary, "天" ], [ "日记", it.posts, "篇" ] ].filter(function(r) {
          return r[1] != null;
        }).slice(0, 3).concat([ [ "数据库快照", it.db, "" ] ]);
        h += '<div class="mb-head">最近一次 · ' + _mbDate(last.date) + " " + last.time + (last.ok ? "" : ' · <b class="sp-bad">失败</b>') + '</div><div class="mb-stats">' + rows.map(function(r) {
          return '<div class="mb-stat"><b>' + (r[1] == null ? "—" : r[1]) + "</b><small>" + r[0] + (r[1] == null ? "" : r[2]) + "</small></div>";
        }).join("") + "</div>";
        if (last.fails && last.fails.length) h += '<div class="sp-note sp-bad">' + last.fails.join("<br>") + "</div>";
      }
      var nOk = days.filter(function(x) {
        return x.ok;
      }).length, nBad = days.filter(function(x) {
        return x.missed || x.fails && x.fails.length;
      }).length;
      h += '<div class="sp-note">近 14 天成功 ' + nOk + " 次" + (nBad ? "，" + nBad + " 天没成" : "，一天没断") + '。点格子看那天。</div><div class="sp-note mb-tip"></div>';
      el.innerHTML = h;
      el.onclick = function(e) {
        var c = e.target.closest(".mb-cell");
        if (!c) return;
        el.querySelectorAll(".mb-cell.on").forEach(function(x) {
          x.classList.remove("on");
        });
        c.classList.add("on");
        el.querySelector(".mb-tip").textContent = c.getAttribute("title");
      };
    }).catch(function() {
      var v = document.getElementById("spMemBakVal");
      if (v) v.textContent = "";
    });
  }
  var ACTS = {
    exportchat: function() {
      var name = "我和Claude-" + (new Date).toLocaleDateString("sv-SE") + ".json";
      var get = function() {
        return api("/api/export/chat").then(function(r) {
          if (!r.ok) throw Error(r.status);
          return r.blob();
        });
      };
      if (typeof _isNativeApp !== "undefined" && _isNativeApp && typeof _canShareFiles === "function" && _canShareFiles()) return _shareInApp("export:chat:" + name, name, get, "导出失败，再试一次");
      toast("正在导出…");
      get().then(function(b) {
        var u = URL.createObjectURL(b), a = document.createElement("a");
        a.href = u;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function() {
          URL.revokeObjectURL(u);
        }, 1e3);
        toast("导出好了");
      }).catch(function() {
        toast("导出失败，再试一次");
      });
    }
  };
  var root = null, cur = null;
  function open() {
    if (!root) root = build();
    if (typeof closeDrawer === "function") closeDrawer();
    sync();
    loadBackup().then(sync);
    loadMemBak(false);
    root.classList.add("show");
    root.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("sp-open");
  }
  function close() {
    if (!root) return;
    back(true);
    root.classList.remove("show");
    root.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("sp-open");
  }
  function openSub(k) {
    var s = SUBS[k];
    if (!s) return;
    var slot = document.getElementById("spSlot");
    if (!s.el) {
      slot.innerHTML = '<div class="sp-note">这一块没找到（侧栏里可能被改过了）</div>';
    } else slot.appendChild(s.el);
    document.getElementById("spSubTitle").textContent = s.title;
    cur = k;
    if (s.open) try {
      s.open();
    } catch (e) {}
    root.querySelector(".sp-sub").classList.add("on");
    root.classList.add("sub-on");
  }
  function back(instant) {
    if (!root) return;
    root.querySelector(".sp-sub").classList.remove("on");
    root.classList.remove("sub-on");
    var k = cur;
    cur = null;
    var put = function() {
      if (k && SUBS[k].el && !cur) SUBS._store.appendChild(SUBS[k].el);
      var slot = document.getElementById("spSlot");
      if (!cur && slot) slot.innerHTML = "";
    };
    if (instant === true) put(); else setTimeout(put, 330);
    sync();
  }
  window.openSettingsPage = open;
  var XSVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>';
  function _unifySheetX() {
    [ "closeThought", "closeModel", "closeArtifacts", "closeVoiceFav" ].forEach(function(id) {
      var b = document.getElementById(id);
      if (b && !b.querySelector("svg")) {
        b.innerHTML = XSVG;
        b.setAttribute("aria-label", "关闭");
      }
    });
  }
  function init() {
    root = build();
    var b = document.getElementById("openSettingsNav");
    if (b) b.onclick = open;
    try {
      _unifySheetX();
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();