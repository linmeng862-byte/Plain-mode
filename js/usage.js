function _fmtNum(n) {
  n = Number(n || 0);
  if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "k";
  return String(n);
}

function _usageTile(label, val, sub) {
  return '<div style="flex:1;min-width:96px;background:var(--bg-surface);border:1px solid var(--bg-sunken);border-radius:14px;padding:12px 14px">' + '<div style="font:12px var(--font-sans);color:var(--text-faint);margin-bottom:4px">' + escHtml(label) + "</div>" + '<div style="font:600 19px/1.2 var(--font-sans);color:var(--text-primary)">' + escHtml(val) + "</div>" + (sub ? '<div style="font:11px var(--font-sans);color:var(--text-faint);margin-top:3px">' + escHtml(sub) + "</div>" : "") + "</div>";
}

function _usageBlock(title, d) {
  if (!d) d = {};
  return '<div style="margin-bottom:20px">' + '<div style="font:600 13px var(--font-sans);color:var(--text-secondary);margin-bottom:8px">' + escHtml(title) + "</div>" + '<div style="display:flex;gap:8px;flex-wrap:wrap">' + _usageTile("花费", "$" + Number(d.cost_usd || 0).toFixed(3)) + _usageTile("对话次数", String(d.calls || 0)) + _usageTile("输出 token", _fmtNum(d.output_tokens)) + _usageTile("缓存命中", _fmtNum(d.cache_read_tokens)) + "</div></div>";
}

function _usageBar(label, spent, limit) {
  spent = Number(spent || 0);
  limit = Number(limit || 0);
  var pct = limit > 0 ? Math.min(100, spent / limit * 100) : 0;
  var col = _spendColor(pct);
  var txt = limit > 0 ? "$" + spent.toFixed(2) + " / $" + limit.toFixed(2) : "$" + spent.toFixed(2) + " · 未设上限";
  return '<div style="margin-bottom:12px">' + '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px">' + '<span style="font:12px var(--font-sans);color:var(--text-secondary)">' + escHtml(label) + "</span>" + '<span style="font:600 12px var(--font-sans);color:' + col + '">' + escHtml(txt) + (limit > 0 ? "  " + Math.round(pct) + "%" : "") + "</span></div>" + '<div style="height:7px;background:var(--bg-sunken);border-radius:4px;overflow:hidden">' + '<div style="height:100%;width:' + pct + "%;background:" + col + ';border-radius:4px;transition:width .3s"></div></div></div>';
}

function _opusCard(d) {
  var bar = null;
  if (d && d.ok && d.bars) for (var i = 0; i < d.bars.length; i++) {
    if (/opus/i.test(String(d.bars[i].label || ""))) {
      bar = d.bars[i];
      break;
    }
  }
  var body;
  if (!d) {
    body = '<div style="font:13px var(--font-sans);color:var(--text-faint)">正在跑…</div>';
  } else if (!bar) {
    body = '<div style="font:13px/1.6 var(--font-sans);color:var(--text-faint)">这次的 /usage 里没有 Opus 那根条。</div>';
  } else {
    var p = Math.max(0, Math.min(100, Number(bar.pct) || 0)), c = _spendColor(p);
    body = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px">' + '<span style="font:600 14px var(--font-sans);color:var(--text-primary)">Opus 5</span>' + '<span style="font:600 14px var(--font-sans);color:' + c + '">' + p + "%</span></div>" + '<div style="height:8px;border-radius:999px;background:var(--bg-sunken);overflow:hidden">' + '<div style="height:100%;width:' + p + "%;background:" + c + ';border-radius:999px"></div></div>' + (bar.resets ? '<div style="font:11px var(--font-sans);color:var(--text-faint);margin-top:4px">重置于 ' + escHtml(bar.resets) + "</div>" : "");
  }
  return '<div style="margin-bottom:22px;background:var(--bg-surface);border:1px solid var(--bg-sunken);border-radius:14px;padding:14px 16px">' + '<div style="font:600 13px var(--font-sans);color:var(--text-secondary);margin-bottom:10px">Opus 5 用量</div>' + body + "</div>";
}

async function _wanderToggle() {
  var c = $("wanderOn"), on = c.checked;
  if ($("wanderOnTxt")) $("wanderOnTxt").textContent = on ? "on" : "off";
  try {
    await api("/api/wander/toggle", {
      method: "POST",
      body: JSON.stringify({
        on: on
      })
    });
  } catch (e) {
    toast("改不动，看看后端");
    c.checked = !on;
    if ($("wanderOnTxt")) $("wanderOnTxt").textContent = !on ? "on" : "off";
  }
}

async function _wanderNow() {
  var b = $("wanderNow");
  if (b) {
    b.textContent = "叫他了，最多 5 分钟…";
    b.disabled = true;
  }
  try {
    await api("/api/wander/run", {
      method: "POST",
      body: "{}"
    });
    setTimeout(function() {
      loadUsage();
    }, 33e4);
  } catch (e) {
    toast("叫不动他");
    if (b) {
      b.textContent = "Wander now";
      b.disabled = false;
    }
  }
}

function _usageLimitsCard(d) {
  var L = d.limits || {}, s = d.spent || {};
  return '<div style="margin-bottom:22px;background:var(--bg-surface);border:1px solid var(--bg-sunken);border-radius:14px;padding:14px 16px">' + '<div style="font:600 13px var(--font-sans);color:var(--text-secondary);margin-bottom:2px">花费上限</div>' + '<div style="font:11px/1.5 var(--font-sans);color:var(--text-faint);margin-bottom:10px">按 API 单价折算的估算值，不是你订阅真实消耗。留着是因为它会真的拦截发送。</div>' + _usageBar("日 usage", s.day, L.daily_usd) + _usageBar("周 usage", s.week, L.weekly_usd) + (d.blocked ? '<div style="margin:10px 0 4px;padding:8px 10px;background:rgba(229,77,46,.1);border-radius:9px;font:12px var(--font-sans);color:#e54d2e">已达上限，暂时发不出消息。调高下面的数值即可继续。</div>' : "") + '<div style="display:flex;gap:8px;align-items:flex-end;margin-top:12px;padding-top:12px;border-top:1px dashed var(--bg-sunken)">' + '<label style="flex:1;min-width:0"><div style="font:11px var(--font-sans);color:var(--text-faint);margin-bottom:4px">每日上限 $</div>' + '<input id="limDaily" type="number" min="0" step="0.5" value="' + Number(L.daily_usd || 0) + '" style="width:100%;min-width:0;box-sizing:border-box;padding:7px 10px;border:1px solid var(--bg-sunken);border-radius:10px;font:14px var(--font-sans);background:var(--bg-primary);color:var(--text-primary);outline:none"></label>' + '<label style="flex:1;min-width:0"><div style="font:11px var(--font-sans);color:var(--text-faint);margin-bottom:4px">每周上限 $</div>' + '<input id="limWeekly" type="number" min="0" step="1" value="' + Number(L.weekly_usd || 0) + '" style="width:100%;min-width:0;box-sizing:border-box;padding:7px 10px;border:1px solid var(--bg-sunken);border-radius:10px;font:14px var(--font-sans);background:var(--bg-primary);color:var(--text-primary);outline:none"></label>' + '<button id="limSave" style="flex:0 0 auto;padding:8px 16px;border:none;border-radius:10px;background:var(--text-primary);color:var(--bg-primary);font:600 13px var(--font-sans);cursor:pointer">保存</button></div>' + '<label style="display:flex;align-items:center;gap:7px;margin-top:11px;cursor:pointer">' + '<input id="limEnforce" type="checkbox" ' + (L.enforce ? "checked" : "") + ' style="accent-color:var(--text-primary)">' + '<span style="font:12px var(--font-sans);color:var(--text-secondary)">超出上限时阻断发送</span></label>' + '<div style="font:11px var(--font-sans);color:var(--text-faint);margin-top:6px">填 0 = 不限制。取消勾选则只显示进度、不拦截。</div>' + "</div>";
}

async function _saveLimits() {
  var btn = $("limSave");
  if (btn) {
    btn.textContent = "保存中…";
    btn.disabled = true;
  }
  try {
    await api("/api/usage/limits", {
      method: "PUT",
      body: JSON.stringify({
        daily_usd: parseFloat($("limDaily").value) || 0,
        weekly_usd: parseFloat($("limWeekly").value) || 0,
        enforce: $("limEnforce").checked ? 1 : 0,
        dev_mode: 0
      })
    });
    toast("额度已更新");
    loadUsage();
  } catch (e) {
    toast("保存失败");
    if (btn) {
      btn.textContent = "保存";
      btn.disabled = false;
    }
  }
}

function _renewCard() {
  return '<div style="margin-top:22px;background:var(--bg-surface);border:1px solid var(--bg-sunken);border-radius:14px;padding:14px 16px">' + '<div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:10px"><span style="font:600 13px var(--font-sans);color:var(--text-primary)">订阅到期</span>' + '<span id="renewIn" style="font:12px var(--font-sans);color:var(--text-faint)"></span></div>' + '<div style="display:flex;gap:8px;align-items:center">' + '<input id="renewAt" type="text" inputmode="numeric" placeholder="2026-11-20" style="flex:1;min-width:0;padding:7px 10px;border:1px solid var(--bg-sunken);border-radius:10px;font:14px ui-monospace,monospace;background:var(--bg-primary);color:var(--text-primary);outline:none">' + '<button id="renewSave" style="flex:0 0 auto;padding:8px 16px;border:none;border-radius:10px;background:var(--text-primary);color:var(--bg-primary);font:600 13px var(--font-sans);cursor:pointer">保存</button></div>' + '<div style="margin-top:8px;font:11px/1.6 var(--font-sans);color:var(--text-faint)">桌面小组件「还剩几天」读这个。过了会自动按月顺延。</div></div>';
}

function _showRenew(d) {
  if (!d) return;
  if ($("renewAt") && document.activeElement !== $("renewAt")) $("renewAt").value = d.renewAt || "";
  if ($("renewIn")) $("renewIn").textContent = typeof d.renewIn === "number" ? d.renewIn >= 0 ? "还剩 " + d.renewIn + " 天" : "已过期 " + -d.renewIn + " 天" : "";
}

async function _loadRenew() {
  try {
    var r = await api("/api/presence");
    if (r.ok) _showRenew(await r.json());
  } catch (e) {}
}

async function _saveRenew() {
  var v = ($("renewAt").value || "").trim();
  if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    toast("写成 2026-11-20 这样");
    return;
  }
  var btn = $("renewSave");
  btn.textContent = "保存中…";
  btn.disabled = true;
  try {
    var r = await api("/api/presence/renew", {
      method: "PUT",
      body: JSON.stringify({
        renewAt: v
      })
    });
    if (!r.ok) throw Error();
    try {
      window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.LiveActivity && Capacitor.Plugins.LiveActivity.laSetRenewAt({
        renewAt: v
      });
    } catch (e) {}
    toast("存好了");
    await _loadRenew();
  } catch (e) {
    toast("没存上");
  }
  btn.textContent = "保存";
  btn.disabled = false;
}

function _cacheCard(recent) {
  if (!recent || !recent.length) return "";
  var rows = recent.map(function(x) {
    var w = Number(x.w) || 0, r = Number(x.r) || 0;
    var st = w < 2e3 ? [ "命中", "var(--cache-hit,#7A9E86)" ] : w < 25e3 ? [ "重建", "var(--cache-rebuild,#C9A87C)" ] : [ "重写", "var(--cache-miss,#C88080)" ];
    var tot = w + r, pct = tot ? Math.round(r / tot * 100) : 0;
    return '<div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--bg-sunken)">' + '<span style="flex:0 0 38px;font:11px var(--font-sans);color:var(--text-faint)">' + escHtml(x.hm || "") + "</span>" + '<span style="flex:0 0 40px;font:600 10px var(--font-sans);color:' + st[1] + '">' + st[0] + "</span>" + '<span style="flex:1;min-width:0;height:6px;background:var(--bg-sunken);border-radius:3px;overflow:hidden">' + '<span style="display:block;height:100%;width:' + pct + "%;background:" + st[1] + ';opacity:.75"></span></span>' + '<span style="flex:0 0 62px;text-align:right;font:11px var(--font-sans);color:var(--text-faint)">写' + _fmtNum(w) + "</span>" + '<span style="flex:0 0 52px;text-align:right;font:600 11px var(--font-sans);color:var(--text-secondary)">$' + Number(x.cost_usd || 0).toFixed(3) + "</span></div>";
  }).join("");
  var hit = recent.filter(function(x) {
    return (Number(x.w) || 0) < 2e3;
  }).length;
  return '<div style="margin-bottom:22px;background:var(--bg-surface);border:1px solid var(--bg-sunken);border-radius:14px;padding:14px 16px">' + '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">' + '<span style="font:600 13px var(--font-sans);color:var(--text-secondary)">缓存命中（最近 ' + recent.length + " 条）</span>" + '<span style="font:600 13px var(--font-sans);color:' + (hit > recent.length / 2 ? "var(--cache-hit,#7A9E86)" : "var(--cache-miss,#C88080)") + '">' + hit + "/" + recent.length + "</span></div>" + rows + '<div style="font:11px/1.6 var(--font-sans);color:var(--text-faint);margin-top:8px">' + '<b style="color:var(--cache-hit,#7A9E86)">命中</b>=几乎不花钱　<b style="color:var(--cache-rebuild,#C9A87C)">重建</b>=换会话时的一次性　<b style="color:var(--cache-miss,#C88080)">重写</b>=整段重来<br>' + "连着聊命中率高；隔一小时以上回来，第一条必定是重写。</div></div>";
}

function _staleNote(sec) {
  if (sec === null || sec === undefined) return {
    txt: "不知道是什么时候的",
    dim: true
  };
  var h = sec / 3600;
  if (h < 1) return {
    txt: Math.round(sec / 60) + " 分钟前",
    dim: false
  };
  if (h < 3) return {
    txt: h.toFixed(1) + " 小时前",
    dim: false
  };
  return {
    txt: h.toFixed(1) + " 小时前 · 已经很旧了，只能当参考",
    dim: true
  };
}

function _fmtAbs(v) {
  if (v === undefined || v === null || v === "") return "";
  var d = typeof v === "number" ? new Date(v < 1e12 ? v * 1e3 : v) : new Date(v);
  if (isNaN(d.getTime())) return String(v);
  return d.getMonth() + 1 + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

var _WINDOW_NAME = {
  five_hour: "5 小时窗口",
  seven_day: "7 天窗口"
};

var _liveUsageData = null;

var _wanderData = null;

function _subscriptionCards(list) {
  list = list || [];
  if (!list.length) {
    return '<div style="margin-bottom:20px;padding:14px 16px;border:1px solid var(--border);border-radius:14px;background:var(--bg-surface)">' + '<div style="font:600 13px var(--font-sans);color:var(--text-secondary);margin-bottom:8px">订阅额度</div>' + '<div style="font:13px var(--font-sans);color:var(--text-faint);line-height:1.6">' + "还没收到额度信息。<br>Claude 不是每轮都报这个——额度宽裕时它可能一直不说话，" + "等接近上限了才会带下来。<b>所以这里空着通常是好事。</b></div></div>";
  }
  var rows = list.map(function(r) {
    var warn = r.status === "rejected" || r.status === "allowed_warning";
    var st = _staleNote(r.stale_sec);
    var map = {
      allowed: "额度正常",
      allowed_warning: "⚠️ 快用完了",
      rejected: "❌ 已用完"
    };
    var label = map[r.status] || r.status || "未知";
    var op = st.dim ? ".5" : "1";
    return '<div style="padding:12px 14px;border:1px solid ' + (warn && !st.dim ? "#C4704F" : "var(--border)") + ";border-radius:12px;background:var(--bg-surface);margin-bottom:10px;opacity:" + op + '">' + '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">' + '<span style="font:600 14px var(--font-sans);color:' + (warn && !st.dim ? "#C4704F" : "var(--text-primary)") + '">' + escHtml(label) + "</span>" + '<span style="font:11px var(--font-sans);color:var(--text-faint)">' + escHtml(_WINDOW_NAME[r.type] || r.type || "") + "</span>" + "</div>" + (r.resets_at ? '<div style="font:12px var(--font-sans);color:var(--text-secondary);margin-top:5px">重置于 ' + escHtml(_fmtAbs(r.resets_at)) + "</div>" : "") + '<div style="font:11px var(--font-sans);color:var(--text-faint);margin-top:4px">📷 快照：' + escHtml(st.txt) + "</div>" + "</div>";
  }).join("");
  return '<div style="margin-bottom:20px">' + '<div style="font:600 13px var(--font-sans);color:var(--text-secondary);margin-bottom:8px">订阅额度 —— 真正会卡住你的</div>' + rows + '<div style="font:11px/1.6 var(--font-sans);color:var(--text-faint)">' + "这是 Claude 自己报上来的额度快照，不是实时值。它只在接近上限时才报，" + "所以你看到的可能是几小时前的——上面每条都标了。</div>" + '<div id="rateLimitLine" style="display:none"></div></div>';
}

function _subscriptionCard(rl) {
  var body, tone;
  if (!rl) {
    body = '<div style="font:13px var(--font-sans);color:var(--text-faint);line-height:1.6">' + "还没收到额度信息。<br>Claude 不是每轮都报这个——额度宽裕时它可能一直不说话，" + "等接近上限了才会带下来。<b>所以这里空着通常是好事。</b></div>";
    tone = "var(--border)";
  } else {
    var t = _rateLimitText(rl);
    var warn = rl.status === "rejected" || rl.status === "allowed_warning";
    tone = warn ? "#C4704F" : "var(--border)";
    body = '<div style="font:600 15px var(--font-sans);color:' + (warn ? "#C4704F" : "var(--text-primary)") + '">' + escHtml(t || "") + "</div>";
    if (rl.at) body += '<div style="font:11px var(--font-sans);color:var(--text-faint);margin-top:4px">' + "更新于 " + escHtml(_fmtResetAt(rl.at).split("（")[0]) + "</div>";
  }
  return '<div style="margin-bottom:20px;padding:14px 16px;border:1px solid ' + tone + ';border-radius:14px;background:var(--bg-surface)">' + '<div style="font:600 13px var(--font-sans);color:var(--text-secondary);margin-bottom:8px">订阅额度（真实）</div>' + body + '<div id="rateLimitLine" style="display:none"></div>' + "</div>";
}

var _LIVE_LABEL = {
  "Current session": "当前会话窗口",
  "Current week (all models)": "本周 · 全部模型",
  "Current week (Opus)": "本周 · Opus",
  "Current week (all models, including Opus)": "本周 · 含 Opus"
};

function _spendColor(p) {
  p = Number(p) || 0;
  return p >= 100 ? "#B0413F" : p >= 85 ? "#C25A5A" : p >= 60 ? "#D9788F" : "#E9A8B8";
}

function _liveBarColor(p) {
  return _spendColor(p);
}

function _liveUsageCard(d) {
  var head = '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">' + '<span style="font:600 13px var(--font-sans);color:var(--text-secondary)">现在的额度 —— 当场跑的 /usage</span>' + '<button id="liveUsageRefresh" style="font:12px var(--font-sans);color:var(--text-primary);background:none;border:none;cursor:pointer;padding:0">重新跑一次</button></div>';
  var body;
  if (!d) {
    body = '<div style="font:13px var(--font-sans);color:var(--text-faint)">正在跑…</div>';
  } else if (!d.ok || !d.bars || !d.bars.length) {
    body = '<div style="font:13px/1.6 var(--font-sans);color:var(--text-faint)">没跑出额度条。' + (d.error ? "<br>" + escHtml(String(d.error)).slice(0, 300) : "") + (d.raw ? '<pre style="white-space:pre-wrap;font:11px var(--font-mono,monospace);color:var(--text-faint);margin-top:8px">' + escHtml(d.raw).slice(0, 800) + "</pre>" : "") + "</div>";
  } else {
    body = d.bars.map(function(b) {
      var p = Math.max(0, Math.min(100, Number(b.pct) || 0)), c = _liveBarColor(p);
      return '<div style="margin-bottom:12px">' + '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px">' + '<span style="font:600 14px var(--font-sans);color:var(--text-primary)">' + escHtml(_LIVE_LABEL[b.label] || b.label) + "</span>" + '<span style="font:600 14px var(--font-sans);color:' + c + '">' + p + "%</span></div>" + '<div style="height:8px;border-radius:999px;background:var(--bg-sunken);overflow:hidden">' + '<div style="height:100%;width:' + p + "%;background:" + c + ';border-radius:999px"></div></div>' + (b.resets ? '<div style="font:11px var(--font-sans);color:var(--text-faint);margin-top:4px">重置于 ' + escHtml(b.resets) + "</div>" : "") + "</div>";
    }).join("");
    if (d.cached) body += '<div style="font:11px var(--font-sans);color:var(--text-faint);margin-top:6px">（20 秒内的结果，直接给你上一次的）</div>';
  }
  return '<div id="liveUsageCard" style="margin-bottom:20px;padding:14px 16px;border:1px solid var(--border);border-radius:14px;background:var(--bg-surface)">' + head + body + "</div>";
}

async function _loadLiveUsage() {
  var el = document.getElementById("liveUsageCard");
  if (el) el.outerHTML = _liveUsageCard(null);
  var d;
  try {
    var r = await api("/api/usage/live");
    d = await r.json();
  } catch (e) {
    d = {
      ok: false,
      error: e.message || "请求失败"
    };
  }
  var el2 = document.getElementById("liveUsageCard");
  if (el2) {
    el2.outerHTML = _liveUsageCard(d);
    _bindLiveRefresh();
  }
}

function _bindLiveRefresh() {
  var b = document.getElementById("liveUsageRefresh");
  if (b) b.onclick = function() {
    _loadLiveUsage();
  };
}

function _renderUsage(data) {
  if (data && data.rate_limit) _rateLimitState = data.rate_limit;
  var daily = data.daily || [];
  var max = Math.max.apply(null, daily.map(function(x) {
    return Number(x.cost_usd) || 0;
  }).concat([ 1e-4 ]));
  var bars = daily.slice().reverse().map(function(x) {
    var h = Math.max(3, Math.round((Number(x.cost_usd) || 0) / max * 88));
    return '<div style="flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px" title="' + escHtml(x.day) + "  $" + Number(x.cost_usd || 0).toFixed(3) + "  " + (x.calls || 0) + '次">' + '<div style="width:100%;max-width:26px;height:' + h + 'px;background:var(--accent);border-radius:5px 5px 2px 2px;opacity:.85"></div>' + '<div style="font:10px var(--font-sans);color:var(--text-faint);white-space:nowrap">' + escHtml(String(x.day).slice(5)) + "</div></div>";
  }).join("");
  $("usageBody").innerHTML = _liveUsageCard(_liveUsageData) + _usageLimitsCard(data) + _cacheCard(data.recent) + _elevenCard(_elUsageData) + '<div style="margin-top:18px;font:11px/1.6 var(--font-sans);color:var(--text-faint)">缓存命中越高越省钱。</div>' + _renewCard();
  if ($("limSave")) $("limSave").onclick = _saveLimits;
  if ($("renewSave")) $("renewSave").onclick = _saveRenew;
  _loadRenew();
  if ($("wanderOn")) $("wanderOn").onchange = _wanderToggle;
  if ($("wanderNow")) $("wanderNow").onclick = _wanderNow;
  _bindLiveRefresh();
  if (!_liveUsageData) _loadLiveUsage();
}

async function loadUsage() {
  $("usageBody").innerHTML = '<div style="color:var(--text-faint);font:14px var(--font-sans);text-align:center;padding:40px 0">加载中…</div>';
  _liveUsageData = null;
  try {
    var wr = await api("/api/wander/status");
    _wanderData = await wr.json();
  } catch (e) {
    _wanderData = null;
  }
  try {
    var er = await api("/api/usage/elevenlabs");
    _elUsageData = await er.json();
  } catch (e) {
    _elUsageData = null;
  }
  try {
    var r = await api("/api/usage");
    var d = await r.json();
    _renderUsage(d);
  } catch (e) {
    $("usageBody").innerHTML = '<div style="color:var(--text-faint);font:14px var(--font-sans);text-align:center;padding:40px 0">加载失败：' + escHtml(e.message || "未知错误") + "</div>";
  }
}

function openUsagePanel() {
  var p = $("usagePanel");
  p.style.display = "flex";
  p.setAttribute("aria-hidden", "false");
  loadUsage();
}

function closeUsagePanel() {
  var p = $("usagePanel");
  p.style.display = "none";
  p.setAttribute("aria-hidden", "true");
}

if ($("openUsage")) $("openUsage").onclick = function() {
  try {
    closeDrawer();
  } catch (e) {}
  openUsagePanel();
};

if ($("usageTopBtn")) $("usageTopBtn").onclick = function() {
  openUsagePanel();
};

var _camUrl = null, _camBusy = false;

function _camSetHint(t) {
  var h = $("cameraHint");
  if (h) {
    h.textContent = t;
    h.style.display = "";
  }
  $("cameraImg").style.display = "none";
}

async function loadCameraSnapshot() {
  if (_camBusy) return;
  _camBusy = true;
  _camSetHint("拍一张…");
  try {
    var r = await api("/api/camera/snapshot", {
      cache: "no-store"
    });
    if (!r.ok) {
      var d = {};
      try {
        d = await r.json();
      } catch (e) {}
      _camSetHint(d.detail || "取不到快照（" + r.status + "）");
      return;
    }
    var b = await r.blob();
    if (_camUrl) URL.revokeObjectURL(_camUrl);
    _camUrl = URL.createObjectURL(b);
    var img = $("cameraImg");
    img.src = _camUrl;
    img.style.display = "";
    $("cameraHint").style.display = "none";
  } catch (e) {
    _camSetHint("取不到快照");
  } finally {
    _camBusy = false;
  }
}

function openCameraPanel() {
  var p = $("cameraPanel");
  p.style.display = "flex";
  p.setAttribute("aria-hidden", "false");
  loadCameraSnapshot();
}

function closeCameraPanel() {
  var p = $("cameraPanel");
  p.style.display = "none";
  p.setAttribute("aria-hidden", "true");
  if (_camUrl) {
    URL.revokeObjectURL(_camUrl);
    _camUrl = null;
    $("cameraImg").removeAttribute("src");
  }
  _camSetHint("点右上角刷新看一眼");
}

if ($("openCamera")) $("openCamera").onclick = function() {
  try {
    closeDrawer();
  } catch (e) {}
  openCameraPanel();
};

if ($("closeCamera")) $("closeCamera").onclick = closeCameraPanel;

if ($("refreshCamera")) $("refreshCamera").onclick = loadCameraSnapshot;

if ($("closeUsage")) $("closeUsage").onclick = closeUsagePanel;

if ($("refreshUsage")) $("refreshUsage").onclick = loadUsage;

var _elUsageData = null;

function _charBar(label, used, limit) {
  used = Number(used || 0);
  limit = Number(limit || 0);
  var pct = limit > 0 ? Math.min(100, used / limit * 100) : 0;
  var col = _spendColor(pct);
  var txt = limit > 0 ? _fmtNum(used) + " / " + _fmtNum(limit) + " 字符" : _fmtNum(used) + " 字符";
  return '<div style="margin-bottom:12px">' + '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px">' + '<span style="font:12px var(--font-sans);color:var(--text-secondary)">' + escHtml(label) + "</span>" + '<span style="font:600 12px var(--font-sans);color:' + col + '">' + escHtml(txt) + (limit > 0 ? "  " + Math.round(pct) + "%" : "") + "</span></div>" + '<div style="height:7px;background:var(--bg-sunken);border-radius:4px;overflow:hidden">' + '<div style="height:100%;width:' + pct + "%;background:" + col + ';border-radius:4px;transition:width .3s"></div></div></div>';
}

function _elResetNote(unix) {
  if (!unix) return "";
  var d = new Date(Number(unix) * 1e3);
  var days = Math.ceil((d - new Date) / 864e5);
  return d.getMonth() + 1 + "月" + d.getDate() + "日重置" + (days >= 0 ? "（还有 " + days + " 天）" : "");
}

function _elevenCard(d) {
  if (!d) return "";
  var on = d.provider_now === "elevenlabs";
  var o = d.official || {};
  var body = "";
  if (o.ok) {
    body += _charBar("本期已用", o.used, o.limit);
    var meta = [];
    if (o.tier) meta.push(String(o.tier));
    if (o.status && o.status !== "active") meta.push(String(o.status));
    var rn = _elResetNote(o.reset_unix);
    if (rn) meta.push(rn);
    if (meta.length) body += '<div style="font:11px var(--font-sans);color:var(--text-faint);margin:-4px 0 10px">' + escHtml(meta.join(" · ")) + "</div>";
  } else {
    body += '<div style="background:var(--bg-sunken);border-radius:10px;padding:10px 12px;margin-bottom:12px">' + '<div style="font:12px/1.6 var(--font-sans);color:var(--text-secondary)">' + escHtml(o.detail || "拿不到官方用量") + "</div>" + (o.reason === "missing_scope" ? '<div style="font:11px/1.6 var(--font-sans);color:var(--text-faint);margin-top:4px">勾上之后这儿会变成真的额度条（还剩多少、几号重置）。下面是我们自己记的，不受影响。</div>' : "") + "</div>";
  }
  var L = d.local || {}, M = d.minimax || {}, G = d.legacy || {};
  function row(label, v, strong) {
    v = v || {};
    return '<div style="display:flex;justify-content:space-between;padding:5px 0;font:' + (strong ? "600 " : "") + "12px var(--font-sans);color:var(--" + (strong ? "text-primary" : "text-secondary") + ')">' + "<span>" + escHtml(label) + "</span>" + "<span>" + _fmtNum(v.chars || 0) + ' 字符 <span style="color:var(--text-faint);font-weight:400">· ' + (v.calls || 0) + " 条</span></span></div>";
  }
  body += '<div style="border-top:1px solid var(--bg-sunken);padding-top:10px">' + '<div style="font:11px var(--font-sans);color:var(--text-faint);margin-bottom:4px">我们自己记的（ElevenLabs 那条路）</div>' + row("今天", L.today) + row("近 7 天", L.week) + row("近 30 天", L.month, true) + "</div>";
  if (M.total && M.total.chars || 0) body += '<div style="border-top:1px solid var(--bg-sunken);margin-top:8px;padding-top:8px">' + '<div style="font:11px var(--font-sans);color:var(--text-faint);margin-bottom:4px">回落到 MiniMax 的（不算 ElevenLabs 额度）</div>' + row("近 30 天", M.month) + "</div>";
  if (G.total && G.total.chars || 0) body += '<div style="border-top:1px dashed var(--bg-sunken);margin-top:8px;padding-top:8px">' + '<div style="font:11px/1.5 var(--font-sans);color:var(--text-faint)">10-06 之前两家记在一起、分不开，' + "共 " + _fmtNum(G.total.chars) + " 字符 / " + G.total.calls + " 条（近 30 天 " + _fmtNum((G.month || {}).chars || 0) + "）。" + "这段补不回去，往后才分得清。</div></div>";
  return '<div style="background:var(--bg-surface);border:1px solid var(--bg-sunken);border-radius:14px;padding:14px 16px;margin-bottom:14px">' + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">' + '<span style="font:600 13px var(--font-sans);color:var(--text-primary)">ElevenLabs 语音额度</span>' + '<span style="font:11px var(--font-sans);padding:2px 7px;border-radius:6px;background:' + (on ? "var(--accent)" : "var(--bg-sunken)") + ";color:" + (on ? "var(--accent-fg)" : "var(--text-faint)") + '">' + (on ? "语音条正在用" : "没在用") + "</span></div>" + body + "</div>";
}