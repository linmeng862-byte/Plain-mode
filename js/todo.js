var _todos = JSON.parse(localStorage.getItem("chat_todos") || "[]");

if (_todos.length && _todos[0].text !== undefined) {
  _todos = _todos.map(function(t) {
    return {
      id: t.id,
      body: t.text,
      done: t.done ? 1 : 0,
      is_fixed: 1,
      trigger_at: null,
      created_by: "user",
      notified: 0
    };
  });
}

try {
  if (!localStorage.getItem("chat_todos_unpin_v1")) {
    _todos.forEach(function(t) {
      if (t.is_fixed && t.created_by !== "assistant" && !t.trigger_at) t.is_fixed = 0;
    });
    localStorage.setItem("chat_todos_unpin_v1", "1");
    try {
      localStorage.setItem("chat_todos", JSON.stringify(_todos));
    } catch (_) {}
  }
} catch (e) {}

var _todosLastDate = localStorage.getItem("chat_todos_date") || "";

function _cmdTodoId(cmdId) {
  var s = String(cmdId);
  return /^cmd_/.test(s) ? s : "cmd_" + s;
}

function _saveTodos() {
  _todos = _dedupeTodos(_todos);
  localStorage.setItem("chat_todos", JSON.stringify(_todos));
  localStorage.setItem("chat_todos_date", _todayStr());
  _updateTodoBadge();
  _syncNativeNotifs();
  _syncTodosToServer();
}

function _syncTodosToServer() {
  if (!state.token) return;
  try {
    api("/api/checklist/sync", {
      method: "POST",
      body: JSON.stringify({
        items: _todos.map(function(t) {
          return {
            id: t.id,
            body: t.body,
            done: t.done,
            is_fixed: t.is_fixed,
            trigger_at: t.trigger_at,
            created_by: t.created_by,
            notified: t.notified,
            done_at: t.done_at,
            created_at: t.created_at || null,
            cmd_id: t._cmdId || null
          };
        })
      })
    }).catch(function() {});
  } catch (e) {}
}

var _todosPulled = false;

function _todoKey(id) {
  var n = Number(id);
  return Number.isFinite(n) ? String(n) : String(id);
}

function _pullTodosFromServer() {
  if (!state.token) return;
  api("/api/checklist").then(function(r) {
    return r.json();
  }).then(function(data) {
    _todosPulled = true;
    if (!data.items || !data.items.length) return;
    var serverMap = {};
    data.items.forEach(function(t) {
      if (t.cmd_id) t._cmdId = t.cmd_id;
      serverMap[_todoKey(t.id)] = t;
    });
    var localMap = {};
    _todos.forEach(function(t) {
      localMap[_todoKey(t.id)] = t;
    });
    var merged = [];
    for (var id in serverMap) {
      var sv = serverMap[id];
      if (!sv._cmdId && localMap[id] && localMap[id]._cmdId) sv._cmdId = localMap[id]._cmdId;
      merged.push(sv);
    }
    for (var id in localMap) {
      if (!serverMap[id]) merged.push(localMap[id]);
    }
    merged.sort(function(a, b) {
      return (a.created_at || 0) - (b.created_at || 0);
    });
    merged = _dedupeTodos(merged);
    var _before = JSON.stringify(_todos.map(function(t) {
      return [ t.id, t.body, t.done ];
    }));
    var _after = JSON.stringify(merged.map(function(t) {
      return [ t.id, t.body, t.done ];
    }));
    if (_before === _after) return;
    _todos = merged;
    _saveTodos();
    _renderTodos();
  }).catch(function() {});
}

function _dedupeTodos(list) {
  var seen = {}, out = [];
  for (var i = 0; i < list.length; i++) {
    var t = list[i];
    if (!t._cmdId) {
      out.push(t);
      continue;
    }
    var prev = seen[t._cmdId];
    if (prev === undefined) {
      seen[t._cmdId] = out.length;
      out.push(t);
      continue;
    }
    if (t.done && !out[prev].done) {
      out[prev] = t;
    }
  }
  return out;
}

function _syncNativeNotifs() {
  if (!window.Capacitor || !Capacitor.Plugins || !Capacitor.Plugins.LocalNotifications) return;
  try {
    var LN = Capacitor.Plugins.LocalNotifications;
    var _numId = function(t) {
      return typeof t.id === "number" || /^\d+(\.\d+)?$/.test(String(t.id));
    };
    LN.cancel({
      notifications: _todos.filter(_numId).map(function(t) {
        return {
          id: t.id
        };
      })
    }).catch(function() {});
    var now = Date.now();
    var pending = _todos.filter(function(t) {
      return _numId(t) && t.trigger_at && t.trigger_at > now && !t.done;
    });
    if (pending.length) {
      LN.schedule({
        notifications: pending.map(function(t) {
          return {
            id: t.id,
            title: "时间到了",
            body: t.body,
            schedule: {
              at: new Date(t.trigger_at)
            }
          };
        })
      }).catch(function() {});
    }
  } catch (e) {}
}

function _cmdDueAt(cmd) {
  if (!cmd) return null;
  var r = Number(cmd.remind_at);
  if (!Number.isFinite(r) || r <= 0) return null;
  return Math.floor(r * 1e3);
}

function _todayStr() {
  var d = new Date;
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function _dailyReset() {
  var today = _todayStr();
  if (_todosLastDate === today) return false;
  var d0 = new Date;
  d0.setHours(0, 0, 0, 0);
  var start = d0.getTime();
  var before = _todos.length;
  _todos = _todos.filter(function(t) {
    return t.is_fixed || t.trigger_at && t.trigger_at >= start || t.created_at && t.created_at * 1e3 >= start;
  });
  _todosLastDate = today;
  _saveTodos();
  return _todos.length !== before;
}

var _midnightTimer = null;

function _scheduleMidnightReset() {
  if (_midnightTimer) {
    clearTimeout(_midnightTimer);
    _midnightTimer = null;
  }
  var n = new Date, nx = new Date(n);
  nx.setHours(24, 0, 1, 0);
  var ms = nx.getTime() - n.getTime();
  if (ms < 1e3) ms = 1e3;
  if (ms > 2147483647) ms = 2147483647;
  _midnightTimer = setTimeout(function() {
    try {
      if (_dailyReset() && typeof _renderTodos === "function") _renderTodos();
    } catch (e) {}
    _scheduleMidnightReset();
  }, ms);
}

function _midnightCatchUp() {
  try {
    if (_dailyReset() && typeof _renderTodos === "function") _renderTodos();
  } catch (e) {}
  _scheduleMidnightReset();
}

document.addEventListener("visibilitychange", function() {
  if (!document.hidden) _midnightCatchUp();
});

window.addEventListener("focus", _midnightCatchUp);

_scheduleMidnightReset();

function _localEpochForHHMM(hh, mm) {
  var d = new Date;
  d.setHours(hh, mm, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return d.getTime();
}

function _resolveTriggerAt(o) {
  if (o.trigger_at != null) {
    var n = Number(o.trigger_at);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
  }
  if (o.in != null) {
    var n = Number(o.in);
    if (Number.isFinite(n) && n > 0) return Date.now() + Math.floor(n) * 6e4;
  }
  if (typeof o.at === "string") {
    var m = o.at.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (m) {
      var hh = +m[1], mm = +m[2];
      if (hh < 24 && mm < 60) return _localEpochForHHMM(hh, mm);
    }
  }
  return null;
}

function _badgeText(ts) {
  var d = new Date(ts), n = new Date;
  var hh = String(d.getHours()).padStart(2, "0"), mm = String(d.getMinutes()).padStart(2, "0");
  return d.toDateString() === n.toDateString() ? hh + ":" + mm : String(d.getMonth() + 1).padStart(2, "0") + "/" + String(d.getDate()).padStart(2, "0") + " " + hh + ":" + mm;
}

var _rcTimePicking = null;

var _rcBarCells = null;

var _rcFitting = false;

function _rcFitBar(c) {
  try {
    var bar = c.querySelector(".rc-progress-bar");
    if (!bar) return;
    var avail = bar.clientWidth;
    if (!avail) return;
    var probe = document.createElement("span");
    probe.textContent = "█".repeat(10);
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
    bar.appendChild(probe);
    var per = probe.getBoundingClientRect().width / 10;
    probe.remove();
    if (!per) return;
    var cells = Math.max(8, Math.min(64, Math.floor(avail / per)));
    if (cells !== _rcBarCells && !_rcFitting) {
      _rcBarCells = cells;
      _rcFitting = true;
      try {
        _renderTodos();
      } finally {
        _rcFitting = false;
      }
    }
  } catch (e) {}
}

function _renderTodos() {
  _dailyReset();
  var c = $("todoContent");
  c.innerHTML = "";
  var d = new Date;
  var y = d.getFullYear(), mo = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  var wd = [ "周日", "周一", "周二", "周三", "周四", "周五", "周六" ][d.getDay()];
  var hh = String(d.getHours()).padStart(2, "0"), mm = String(d.getMinutes()).padStart(2, "0");
  var total = _todos.length, done = _todos.filter(function(x) {
    return x.done;
  }).length;
  var pct = total ? done / total : 0, w = _rcBarCells || 16, filled = Math.round(pct * w);
  var minsLeft = (24 - d.getHours()) * 60 - d.getMinutes();
  var dash = "· ".repeat(80).trim();
  var settled = pct >= 1 && total > 0;
  var h = '<div class="rc-tear-top"></div>';
  h += '<div class="rc-dashes">' + dash + "</div>";
  h += '<div class="rc-head"><div class="rc-brand">PLAIN · GENERAL STORE</div><div class="rc-title">Today\'s Receipt</div><div class="rc-date">' + y + " / " + mo + " / " + day + " · " + wd + "</div></div>";
  h += '<div class="rc-dashes">' + dash + "</div>";
  h += '<div class="rc-meta-row"><span>开店</span><span>00:00</span></div>';
  h += '<div class="rc-meta-row"><span>柜员</span><span>Claude · 我</span></div>';
  h += '<div class="rc-meta-row"><span>此刻</span><span>' + hh + ":" + mm + "</span></div>";
  h += '<div class="rc-meta-row"><span>单据号</span><span>#' + String(y).slice(2) + "-" + mo + "-" + day + "-" + String(total).padStart(3, "0") + "</span></div>";
  h += '<div class="rc-dashes">' + dash + "</div>";
  h += '<div class="rc-section-label">TODAY\'S ORDER · ' + total + " 项</div>";
  var list = document.createElement("div");
  var tNow = Date.now();
  var incomplete = _todos.filter(function(x) {
    return !x.done;
  });
  var completed = _todos.filter(function(x) {
    return x.done;
  });
  var over = incomplete.filter(function(x) {
    return x.trigger_at && x.trigger_at <= tNow;
  });
  var pending = incomplete.filter(function(x) {
    return !(x.trigger_at && x.trigger_at <= tNow);
  });
  over.concat(pending).forEach(function(it) {
    list.appendChild(_buildRow(it));
  });
  list.appendChild(_buildNewRow());
  c.innerHTML = h;
  c.appendChild(list);
  var tearY = completed.length * 44;
  var tail = '<div style="height:8px"></div>';
  tail += '<div class="rc-dashes">' + dash + "</div>";
  tail += '<div class="rc-meta-row"><span>小计</span><span>' + total + " 项</span></div>";
  tail += '<div class="rc-meta-row faded"><span>已结清</span><span>' + done + " 项</span></div>";
  tail += '<div class="rc-meta-row"><span>未结清</span><span>' + (total - done) + " 项</span></div>";
  tail += '<div class="rc-progress-row"><span>进度</span><span class="rc-progress-bar">' + "█".repeat(filled) + "░".repeat(w - filled) + '</span><span class="rc-progress-pct">' + Math.round(pct * 100) + "%</span></div>";
  if (!settled) {
    tail += '<div class="rc-meta-row faded"><span>零点结账</span><span>' + String(Math.floor(minsLeft / 60)).padStart(2, "0") + ":" + String(minsLeft % 60).padStart(2, "0") + " 后</span></div>";
  }
  tail += '<div class="rc-dashes">' + dash + "</div>";
  if (settled) {
    tail += '<div class="rc-stamp-wrap"><span class="rc-stamp">PAID · THANK YOU</span></div>';
    tail += '<div class="rc-foot-note">今天也辛苦了，我。<br>小店打烊，明日再开。</div>';
  } else {
    tail += '<div class="rc-stamp-wrap"><span class="rc-stamp is-due">DUE</span></div>';
    tail += '<div class="rc-foot-note">今天也辛苦了，我。<br>没结清的会一直留着，跨天也不清。</div>';
  }
  var bar = "";
  for (var i = 0; i < 16; i++) bar += '<i style="width:' + (i % 3 + 1) + "px;height:" + (i % 5 === 0 ? 28 : 22) + 'px"></i>';
  tail += '<div class="rc-barcode">' + bar + '</div><div class="rc-barcode-serial">' + String(y).slice(2) + " " + mo + " " + day + " " + String(total).padStart(3, "0") + "</div>";
  tail += '<div class="rc-dashes">' + dash + "</div>";
  tail += '<div class="rc-tear-bottom"></div>';
  var tailDiv = document.createElement("div");
  tailDiv.innerHTML = tail;
  c.appendChild(tailDiv);
  var _cap = Math.max(0, (list.offsetTop || 0) - 8);
  c.style.transform = "translateY(-" + Math.min(tearY, _cap) + "px)";
  _rcFitBar(c);
}

function _buildRow(it) {
  var row = document.createElement("div");
  row.className = "rc-item" + (it.done ? " done" : "");
  row.dataset.todoId = it.id;
  var check = document.createElement("button");
  check.className = "rc-check";
  check.onclick = function() {
    _toggleItem(it);
  };
  row.appendChild(check);
  var tb = document.createElement("button");
  tb.className = "rc-time-btn" + (it.trigger_at ? " has-time" : "");
  tb.textContent = "⏱";
  tb.title = it.trigger_at ? "改时间 / 清掉" : "设个日期时刻";
  tb.onclick = function(e) {
    e.stopPropagation();
    _showTimePicker(tb, function(result) {
      if (result) {
        var ta = _resolveTriggerAt(result);
        if (ta) {
          it.trigger_at = ta;
          it.notified = 0;
        }
      } else {
        it.trigger_at = null;
        it.notified = 0;
      }
      _saveTodos();
      _renderTodos();
    });
  };
  row.appendChild(tb);
  if (it.trigger_at) {
    var t = document.createElement("span");
    t.className = "rc-trigger" + (it.trigger_at <= Date.now() && !it.done ? " overdue" : "");
    t.textContent = _badgeText(it.trigger_at);
    row.appendChild(t);
  }
  var body = document.createElement("div");
  body.className = "rc-body";
  body.textContent = it.body;
  row.appendChild(body);
  if (it.trigger_at && it.trigger_at <= Date.now() && !it.done) {
    var bang = document.createElement("span");
    bang.className = "rc-overdue-bang";
    bang.textContent = "!";
    row.appendChild(bang);
  }
  if (it.created_by === "assistant") {
    var by = document.createElement("span");
    by.className = "rc-by";
    by.textContent = "Claude";
    row.appendChild(by);
  }
  var del = document.createElement("button");
  del.className = "rc-del";
  del.onclick = function(e) {
    e.stopPropagation();
    _deleteItem(it);
  };
  row.appendChild(del);
  return row;
}

function _buildNewRow() {
  var row = document.createElement("div");
  row.className = "rc-item rc-item-new";
  row.innerHTML = '<button class="rc-check"></button><button class="rc-time-btn">⏱</button><div class="rc-body" contenteditable></div><button class="rc-del"></button>';
  var body = row.querySelector(".rc-body");
  var timeBtn = row.querySelector(".rc-time-btn");
  var pendingTime = null;
  body.addEventListener("keydown", function(e) {
    if (e.key === "Enter" && !e.shiftKey && body.textContent.trim()) {
      e.preventDefault();
      var item = {
        id: Date.now(),
        body: body.textContent.trim(),
        done: 0,
        is_fixed: 0,
        trigger_at: null,
        created_by: "user",
        notified: 0,
        created_at: Math.floor(Date.now() / 1e3)
      };
      if (pendingTime) {
        var ta = _resolveTriggerAt(pendingTime);
        if (ta) {
          item.trigger_at = ta;
        }
      }
      _todos.push(item);
      _saveTodos();
      _renderTodos();
    }
  });
  timeBtn.onclick = function(e) {
    e.stopPropagation();
    _showTimePicker(timeBtn, function(result) {
      pendingTime = result;
      if (result) {
        timeBtn.classList.add("has-time");
        timeBtn.textContent = "⏱ " + (result.trigger_at ? _badgeText(result.trigger_at) : result.in != null ? result.in + "m" : String(result.at || ""));
      } else {
        timeBtn.classList.remove("has-time");
        timeBtn.textContent = "⏱";
        pendingTime = null;
      }
    });
  };
  return row;
}

function _showTimePicker(anchor, onPick) {
  if (_rcTimePicking) {
    _rcTimePicking.remove();
    _rcTimePicking = null;
  }
  var pop = document.createElement("div");
  pop.className = "rc-time-popover";
  pop.innerHTML = '<button data-act="date">指定日期和时刻</button><button data-act="at">今天/明天某点</button><button data-act="in15">15 分钟后</button><button data-act="in30">30 分钟后</button><button data-act="in60">1 小时后</button><button data-act="clear">取消时间</button>';
  pop.querySelectorAll("button").forEach(function(btn) {
    btn.onclick = function(e) {
      e.stopPropagation();
      var act = btn.dataset.act;
      if (act === "date") {
        var pad = function(n) {
          return String(n).padStart(2, "0");
        };
        var dd = new Date(Date.now() + 36e5);
        var def = dd.getFullYear() + "-" + pad(dd.getMonth() + 1) + "-" + pad(dd.getDate()) + "T" + pad(dd.getHours()) + ":" + pad(dd.getMinutes());
        pop.innerHTML = '<div style="padding:4px 2px 8px;font-size:13px;color:var(--text-secondary)">选日期和时间</div>';
        var inp = document.createElement("input");
        inp.type = "datetime-local";
        inp.value = def;
        pop.style.minWidth = "280px";
        inp.style.cssText = "display:block;width:100%;min-width:0;box-sizing:border-box;-webkit-appearance:none;appearance:none;text-align:left;padding:9px 10px;border:1px solid var(--border-strong);border-radius:8px;font-size:14px;background:var(--bg-sunken);color:var(--text-primary);margin-bottom:8px";
        var ok = document.createElement("button");
        ok.textContent = "确定";
        ok.onclick = function(ev) {
          ev.stopPropagation();
          var v = inp.value;
          if (v) {
            var ms = new Date(v).getTime();
            if (Number.isFinite(ms) && ms > 0) onPick({
              trigger_at: ms
            });
          }
          if (_rcTimePicking) {
            _rcTimePicking.remove();
            _rcTimePicking = null;
          }
        };
        pop.appendChild(inp);
        pop.appendChild(ok);
        if (pop._reposition) pop._reposition();
        try {
          inp.focus();
          if (inp.showPicker) inp.showPicker();
        } catch (_) {}
        return;
      }
      if (act === "at") {
        var val = prompt("输入时间 (HH:MM，如 07:00)：");
        if (val && val.match(/^\d{1,2}:\d{2}$/)) {
          onPick({
            at: val
          });
          _rcTimePicking.remove();
          _rcTimePicking = null;
        }
        return;
      }
      if (act === "in15") {
        onPick({
          in: 15
        });
        _rcTimePicking.remove();
        _rcTimePicking = null;
        return;
      }
      if (act === "in30") {
        onPick({
          in: 30
        });
        _rcTimePicking.remove();
        _rcTimePicking = null;
        return;
      }
      if (act === "in60") {
        onPick({
          in: 60
        });
        _rcTimePicking.remove();
        _rcTimePicking = null;
        return;
      }
      if (act === "clear") {
        onPick(null);
        _rcTimePicking.remove();
        _rcTimePicking = null;
        return;
      }
    };
  });
  pop.style.position = "fixed";
  document.body.appendChild(pop);
  _rcTimePicking = pop;
  pop._reposition = function() {
    var r = anchor.getBoundingClientRect();
    var ph = pop.offsetHeight;
    var pw = pop.offsetWidth;
    var top = r.bottom + 4;
    if (top + ph > window.innerHeight - 8) {
      top = r.top - ph - 4;
    }
    if (top < 8) {
      top = 8;
    }
    if (top + ph > window.innerHeight - 8) {
      top = Math.max(8, window.innerHeight - 8 - ph);
    }
    pop.style.top = top + "px";
    pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 8)) + "px";
  };
  pop._reposition();
  setTimeout(function() {
    document.addEventListener("click", function _close(e) {
      if (!pop.contains(e.target) && e.target !== anchor) {
        pop.remove();
        _rcTimePicking = null;
        document.removeEventListener("click", _close);
      }
    }, {
      once: true
    });
  }, 50);
}

function _toggleItem(it) {
  it.done = it.done ? 0 : 1;
  it.done_at = it.done ? Date.now() : null;
  _saveTodos();
  _renderTodos();
  if (it._cmdId && it.done) {
    fetch("/api/commands/" + it._cmdId + "/complete", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + state.token
      }
    }).catch(function() {});
  }
}

function _deleteItem(it) {
  _todos = _todos.filter(function(x) {
    return x.id !== it.id;
  });
  _saveTodos();
  _renderTodos();
  if (it._cmdId) {
    fetch("/api/commands/" + it._cmdId + "/cancel", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + state.token
      }
    }).catch(function() {});
  }
}

var _rewriteCmd = null;

function showRewriteBar(cmd) {
  _rewriteCmd = cmd;
  $("rewriteReason").textContent = cmd.title || "再说一遍";
  $("rewriteBar").classList.remove("hidden");
}

function hideRewriteBar() {
  _rewriteCmd = null;
  $("rewriteBar").classList.add("hidden");
}

var _QUOTE_RE = /^\[QUOTE:(him|her)\]([\s\S]*?)\[\/QUOTE\]\n?/;

function _quoteStripMind(t) {
  return String(t || "").replace(/<想[·:：]?\s*[^>]{0,8}>[\s\S]*?<\/想>/g, "").replace(/<想[·:：]?\s*[^>]{0,8}>[\s\S]*$/, "").replace(/<(feel|memory|dream|flash|hold)>[\s\S]*?<\/\1>/gi, "").replace(/\[clawd:[^\]]*\]/g, "");
}

function _quoteSanitize(t) {
  return _quoteStripMind(t).replace(/\[\/?QUOTE[^\]]*\]/gi, "").replace(/\s+/g, " ").trim().slice(0, 300);
}

function _quoteTag(who, text) {
  var t = _quoteSanitize(text);
  return t ? "[QUOTE:" + who + "]" + t + "[/QUOTE]\n" : "";
}

function _parseQuote(raw) {
  var m = _QUOTE_RE.exec(String(raw || ""));
  return m ? {
    who: m[1],
    text: _quoteStripMind(m[2]).trim()
  } : null;
}

function _stripQuote(raw) {
  return String(raw || "").replace(_QUOTE_RE, "");
}

var _quoteRef = null;

function showQuoteBar(who, text) {
  var t = _quoteSanitize(text);
  if (!t) return;
  _quoteRef = {
    who: who,
    text: t
  };
  $("quoteBarWho").textContent = "“" + (who === "him" ? "回复 Claude" : "回复 我自己");
  var _bc = who === "him" ? "#6E9FC4" : "#D48FA6";
  var _bbg = "var(--bg-sunken)";
  $("quoteBarWho").style.color = _bc;
  var _qbar = $("quoteBar");
  _qbar.style.borderLeft = "none";
  _qbar.style.borderRadius = "10px";
  _qbar.style.background = _bbg;
  $("quoteBarText").textContent = t;
  var bar = $("quoteBar");
  bar.classList.remove("hidden");
  bar.style.display = "flex";
  try {
    input.focus();
  } catch (e) {}
}

function hideQuoteBar() {
  _quoteRef = null;
  var bar = $("quoteBar");
  if (bar) {
    bar.classList.add("hidden");
    bar.style.display = "";
  }
}

if ($("quoteBarClose")) $("quoteBarClose").onclick = function() {
  hideQuoteBar();
};

function _scrollToQuoted(who, text) {
  var sel = who === "him" ? ".msg-claude" : ".msg-user";
  var key = text.replace(/\s+/g, "").slice(0, 24);
  if (!key) return;
  var rows = [].slice.call(streamInner.querySelectorAll(sel));
  for (var i = rows.length - 1; i >= 0; i--) {
    var raw = (rows[i].dataset.raw || "").replace(/\s+/g, "");
    if (raw.indexOf(key) >= 0) {
      rows[i].scrollIntoView({
        block: "center",
        behavior: "smooth"
      });
      var b = rows[i].querySelector(".bubble") || rows[i];
      b.style.transition = "background .25s";
      var old = b.style.background;
      b.style.background = "var(--bg-sunken)";
      setTimeout(function() {
        b.style.background = old || "";
      }, 900);
      return;
    }
  }
  try {
    toast("那条还没加载出来");
  } catch (e) {}
}

function _bindQuoteDblTap(bubbleEl, who, getText) {
  if (!bubbleEl) return;
  function fire() {
    var t = _stripQuote(getText() || "");
    if (!t) return;
    showQuoteBar(who, t);
    try {
      toast("引用了" + (who === "him" ? "他" : "你") + "这句，在输入框上面");
    } catch (e) {}
  }
  bubbleEl.addEventListener("dblclick", function(ev) {
    ev.preventDefault();
    fire();
  });
  var _at = 0, _x = 0, _y = 0;
  bubbleEl.addEventListener("pointerup", function(ev) {
    if (ev.pointerType === "mouse") return;
    var now = Date.now();
    if (now - _at < 350 && Math.abs(ev.clientX - _x) < 20 && Math.abs(ev.clientY - _y) < 20) {
      _at = 0;
      ev.preventDefault();
      fire();
      return;
    }
    _at = now;
    _x = ev.clientX;
    _y = ev.clientY;
  });
}

function _renderQuoteCard(row, raw) {
  if (!row) return;
  var q = _parseQuote(raw !== undefined ? raw : row.dataset.raw || "");
  var b = row.querySelector(".bubble");
  if (!b) return;
  var host = b.parentNode;
  if (row.classList.contains("msg-user") && host && !host.classList.contains("msg-user-col")) {
    var col = document.createElement("div");
    col.className = "msg-user-col";
    col.style.cssText = "display:flex;flex-direction:column;align-items:flex-end;min-width:0";
    host.insertBefore(col, b);
    col.appendChild(b);
    host = col;
  }
  var old = row.querySelector(".quote-ref");
  if (!q) {
    if (old) old.remove();
    return;
  }
  if (old) {
    if (old.dataset.qtext === q.text) return;
    old.remove();
  }
  var card = document.createElement("div");
  card.className = "quote-ref";
  card.dataset.qtext = q.text;
  card.dataset.qwho = q.who;
  var _qc = q.who === "him" ? "#6E9FC4" : "#D48FA6";
  var _qbg = "rgba(0,0,0,.04)";
  card.style.cssText = "margin:3px 0 0;padding:3px 9px;border-radius:8px;background:" + _qbg + ";cursor:pointer;max-width:100%;box-sizing:border-box;order:2;align-self:" + (row.classList.contains("msg-user") ? "flex-end" : "flex-start");
  var _short = q.text.length > 5 ? q.text.slice(0, 5) + "…" : q.text;
  var tx = document.createElement("div");
  tx.style.cssText = "font:12px/1.4 var(--font-serif);color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
  var who = document.createElement("span");
  who.style.cssText = "font-weight:600;color:" + _qc + ";margin-right:4px";
  who.textContent = "“" + (q.who === "him" ? "Claude" : "Me") + "：";
  tx.append(who, document.createTextNode(_short));
  card.append(tx);
  card.onclick = function(e) {
    e.stopPropagation();
    _scrollToQuoted(q.who, q.text);
  };
  card.title = q.text;
  if (b.nextSibling) host.insertBefore(card, b.nextSibling); else host.appendChild(card);
}

if ($("rewriteDoBtn")) {
  $("rewriteDoBtn").onclick = function() {
    if (!_rewriteCmd) return;
    $("rewriteBar").classList.add("hidden");
    input.focus();
    toast("重写这条，发出去就替掉旧的");
  };
  $("rewriteSkipBtn").onclick = function() {
    if (!_rewriteCmd) return;
    var id = _rewriteCmd.id;
    hideRewriteBar();
    fetch("/api/commands/" + id + "/cancel", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + state.token
      }
    }).then(function() {
      toast("照原样过去了");
    }).catch(function() {});
  };
}

function _syncThinkBtn() {
  var b = $("thinkButton");
  if (!b) return;
  var has = (($("thinkText") || {}).value || "").trim().length > 0;
  b.style.color = has ? "var(--accent)" : "";
}

if ($("thinkButton")) {
  $("thinkButton").onclick = function() {
    var d = $("thinkDraft"), open = d.classList.contains("hidden");
    d.classList.toggle("hidden");
    if (open) {
      $("thinkText").focus();
    }
  };
  $("thinkText").addEventListener("input", _syncThinkBtn);
  $("thinkShare").addEventListener("change", function() {
    $("thinkHint").textContent = this.checked ? "这条会跟着消息一起递给他（只有这条）" : "不勾就只有你自己看得见（他能主动去翻）";
  });
}

$("todoTopBtn").onclick = function() {
  _renderTodos();
  sheet("todo", true);
  $("todoSheet").classList.add("expanded");
  $("todoSheet").style.transform = "";
};

$("closeTodo").onclick = function() {
  sheet("todo", false);
};

$("todoOverlay").onclick = function() {
  sheet("todo", false);
};

var _notifPerm = "default";

if ("Notification" in window) {
  _notifPerm = Notification.permission;
}

function _requestNotif() {
  if ("Notification" in window && _notifPerm === "default") {
    Notification.requestPermission().then(function(p) {
      _notifPerm = p;
    });
  }
  if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LocalNotifications) {
    Capacitor.Plugins.LocalNotifications.requestPermissions().catch(function() {});
  }
}

function _fireNotif(title, body) {
  if (_notifPerm === "granted") {
    try {
      var n = new Notification(title, {
        body: body,
        icon: "/icon-180.png",
        tag: "checklist-alarm",
        requireInteraction: true
      });
      n.onclick = function() {
        n.close();
        window.focus();
        _renderTodos();
        sheet("todo", true);
        $("todoSheet").classList.add("expanded");
        $("todoSheet").style.transform = "";
      };
      setTimeout(function() {
        n.close();
      }, 8e3);
    } catch (e) {}
  }
  var toast = document.createElement("div");
  toast.className = "alarm-toast";
  toast.innerHTML = "<span>" + _jcEscape(title) + "</span>";
  toast.onclick = function() {
    toast.remove();
    _renderTodos();
    sheet("todo", true);
    $("todoSheet").classList.add("expanded");
    $("todoSheet").style.transform = "";
  };
  document.body.appendChild(toast);
  setTimeout(function() {
    if (toast.parentNode) toast.remove();
  }, 6e3);
}

function _checkAlarms() {
  if (!_todos || !_todos.length) return;
  _dailyReset();
  var now = Date.now();
  var fired = 0;
  _todos.forEach(function(t) {
    if (t.trigger_at && t.trigger_at <= now && !t.done && !t.notified) {
      t.notified = 1;
      fired++;
      _fireNotif(t.body, _badgeText(t.trigger_at));
    }
  });
  if (fired) {
    _saveTodos();
    _updateTodoBadge();
  }
}

function _updateTodoBadge() {
  var btn = $("todoTopBtn");
  if (!btn) return;
  var now = Date.now();
  var overdue = _todos.filter(function(t) {
    return t.trigger_at && t.trigger_at <= now && !t.done;
  }).length;
  var badge = btn.querySelector(".capsule-badge");
  if (overdue > 0) {
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "capsule-badge";
      btn.appendChild(badge);
    }
    badge.textContent = overdue > 9 ? "9+" : String(overdue);
  } else {
    if (badge) badge.remove();
  }
}

function _showDueToday() {
  try {
    if (!_todos || !_todos.length) return;
    var last = 0;
    try {
      last = +localStorage.getItem("dueTodayShownAt") || 0;
    } catch (e) {}
    if (Date.now() - last < 2 * 3600 * 1e3) return;
    var d0 = new Date;
    d0.setHours(0, 0, 0, 0);
    var d1 = new Date;
    d1.setHours(24, 0, 0, 0);
    var due = _todos.filter(function(t) {
      return !t.done && t.trigger_at && t.trigger_at >= d0.getTime() && t.trigger_at < d1.getTime();
    });
    if (!due.length) return;
    try {
      localStorage.setItem("dueTodayShownAt", String(Date.now()));
    } catch (e) {}
    var pop = document.createElement("div");
    pop.className = "alarm-toast";
    pop.style.cssText = "flex-direction:column;align-items:flex-start;gap:6px;white-space:normal";
    pop.innerHTML = '<span style="opacity:.6;font-size:12px">今天到期</span>' + due.slice(0, 6).map(function(t) {
      return "<span>" + _jcEscape(t.body) + "</span>";
    }).join("") + (due.length > 6 ? '<span style="opacity:.6">还有 ' + (due.length - 6) + " 件</span>" : "");
    pop.onclick = function() {
      pop.remove();
      _renderTodos();
      sheet("todo", true);
      $("todoSheet").classList.add("expanded");
      $("todoSheet").style.transform = "";
    };
    document.body.appendChild(pop);
    setTimeout(function() {
      if (pop.parentNode) pop.remove();
    }, 8e3);
  } catch (e) {}
}

document.addEventListener("visibilitychange", function() {
  if (document.visibilityState === "visible") setTimeout(_showDueToday, 800);
});

setTimeout(_showDueToday, 2500);

setInterval(_checkAlarms, 3e4);

setTimeout(function() {
  _checkAlarms();
  _requestNotif();
  _pullTodosFromServer();
}, 2e3);