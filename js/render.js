function _buildUserRow(text, timestamp = "", attachments = []) {
  const row = document.createElement("div");
  row.className = "msg-user";
  row.dataset.raw = text;
  row.dataset.timestamp = timestamp || "";
  row.innerHTML = _avatarUser;
  var _isImage = function(a) {
    if (a.is_image !== undefined) return a.is_image;
    var n = a.name || a.filename || a.path || "";
    return /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(n);
  };
  var imgs = attachments.filter(_isImage);
  var files = attachments.filter(function(a) {
    return !_isImage(a);
  });
  var _an = function(a) {
    return String(a.name || a.filename || "");
  };
  var vids = files.filter(function(a) {
    return a.is_video || /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(_an(a));
  });
  var posters = imgs.filter(function(a) {
    return /^视频封面·/.test(_an(a));
  });
  if (vids.length) {
    files = files.filter(function(a) {
      return vids.indexOf(a) < 0;
    });
    imgs = imgs.filter(function(a) {
      return !/^视频(封面|截帧)·/.test(_an(a));
    });
  } else imgs = imgs.filter(function(a) {
    return posters.indexOf(a) < 0;
  });
  var col = row;
  if (imgs.length || files.length || vids.length) {
    col = document.createElement("div");
    col.className = "msg-user-col";
  }
  vids.forEach(function(v, i) {
    var base = _an(v).replace(/\.[^.]*$/, "").replace(/[·\/\\]/g, "_");
    var p = posters.filter(function(x) {
      return _an(x) === "视频封面·" + base + ".jpg";
    })[0] || posters[i];
    var box = document.createElement("div");
    box.style.cssText = "position:relative;width:220px;max-width:70vw;aspect-ratio:3/4;border-radius:16px;overflow:hidden;background:#111;cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.08)";
    var img = document.createElement("img");
    img.alt = _an(v);
    img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block";
    if (p) {
      if (p.preview) img.src = p.preview; else {
        img._lazyAtt = p;
        lazyImgObserver.observe(img);
      }
    }
    img.onload = function() {
      if (img.naturalWidth && img.naturalHeight) box.style.aspectRatio = img.naturalWidth + "/" + img.naturalHeight;
    };
    var btn = document.createElement("span");
    btn.style.cssText = "position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(0,0,0,.45);color:#fff;font-size:20px;line-height:52px;text-align:center;padding-left:4px;box-sizing:border-box;pointer-events:none";
    btn.textContent = "▶";
    box.append(img, btn);
    var loading = false;
    box.onclick = async function(e) {
      e.stopPropagation();
      if (loading) return;
      loading = true;
      btn.textContent = "…";
      try {
        var src = v.preview;
        if (!src) {
          var ac = new AbortController, stall = setTimeout(function() {
            ac.abort();
          }, 2e4);
          try {
            var r = await api("/api/uploads/" + encodeURIComponent(state.convId) + "/" + encodeURIComponent(storedFilename(v)), {
              signal: ac.signal
            });
            if (!r.ok) throw Error("HTTP " + r.status);
            var blob;
            if (r.body && r.body.getReader) {
              var rd = r.body.getReader(), parts = [], got = 0;
              for (;;) {
                var c = await rd.read();
                if (c.done) break;
                parts.push(c.value);
                got += c.value.length;
                clearTimeout(stall);
                stall = setTimeout(function() {
                  ac.abort();
                }, 2e4);
                btn.style.fontSize = "13px";
                btn.style.paddingLeft = "0";
                btn.textContent = (got / 1048576).toFixed(1) + "M";
              }
              blob = new Blob(parts, {
                type: r.headers.get("Content-Type") || "video/mp4"
              });
            } else blob = await r.blob();
            src = URL.createObjectURL(blob);
          } catch (e2) {
            throw ac.signal.aborted ? Error("20 秒没动静，网不好或者还在压，等会儿再点") : e2;
          } finally {
            clearTimeout(stall);
          }
        }
        var vd = document.createElement("video");
        vd.src = src;
        vd.controls = true;
        vd.playsInline = true;
        vd.setAttribute("playsinline", "");
        vd.style.cssText = "width:100%;height:100%;object-fit:contain;display:block;background:#000";
        if (img.src) vd.poster = img.src;
        box.onclick = null;
        box.style.cursor = "";
        box.innerHTML = "";
        box.append(vd);
        vd.play().catch(function() {});
      } catch (err) {
        loading = false;
        btn.style.fontSize = "20px";
        btn.style.paddingLeft = "4px";
        btn.textContent = "▶";
        try {
          toast("视频拉不下来：" + (err.message || err));
        } catch (_) {}
      }
    };
    col.append(box);
  });
  if (imgs.length) {
    const wrap = document.createElement("div");
    wrap.className = "user-images";
    imgs.forEach(a => {
      const img = document.createElement("img");
      img.className = "user-image";
      img.alt = a.name || "";
      img.title = "点击放大";
      if (a.preview) {
        img.src = a.preview;
      } else {
        img._lazyAtt = a;
        lazyImgObserver.observe(img);
      }
      img.onclick = function(e) {
        e.stopPropagation();
        var ex = document.createElement("div");
        ex.className = "image-expand";
        var fi = document.createElement("img");
        fi.src = img.src;
        ex.append(fi);
        ex.onclick = function() {
          ex.remove();
        };
        document.body.append(ex);
      };
      wrap.append(img);
    });
    col.append(wrap);
    _mountPhotoStack(wrap, imgs.map(function(a) {
      return {
        src: a.preview || "",
        lazyAtt: a.preview ? null : a
      };
    }), "right");
  }
  var b = document.createElement("div");
  b.className = "bubble";
  if (/^\[Sticker\]\s*\/stickers\//.test(String(text || "").trim())) b.classList.add("sticker-only");
  function _rollThis() {
    if (!text && !attachments.length) return;
    var n = row.nextElementSibling;
    while (n && !n.classList.contains("msg-user")) {
      var dead = n;
      n = n.nextElementSibling;
      dead.remove();
    }
    try {
      toast("重新生成…");
    } catch (e) {}
    sendMessage(text, false, [], attachments);
  }
  function _editThis() {
    var n = row.nextElementSibling;
    while (n && !n.classList.contains("msg-user")) {
      var dead = n;
      n = n.nextElementSibling;
      dead.remove();
    }
    var ta = document.getElementById("input");
    if (ta) {
      ta.value = text;
      ta.focus();
      try {
        ta.dispatchEvent(new Event("input", {
          bubbles: true
        }));
      } catch (e) {}
    }
    row.remove();
    try {
      toast("改完按发送");
    } catch (e) {}
  }
  function _closeBubbleMenu() {
    var m = document.querySelector(".bubble-menu");
    if (m) {
      m.classList.remove("show");
      setTimeout(function() {
        m.remove();
      }, 160);
    }
    document.removeEventListener("pointerdown", _onDocDown, true);
  }
  function _onDocDown(ev) {
    var m = document.querySelector(".bubble-menu");
    if (m && !m.contains(ev.target)) _closeBubbleMenu();
  }
  function _openBubbleMenu() {
    if (!text && !attachments.length) return;
    _closeBubbleMenu();
    var m = document.createElement("div");
    m.className = "bubble-menu";
    function item(label, fn, cls) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = label;
      if (cls) btn.className = cls;
      btn.onclick = function(e) {
        e.stopPropagation();
        _closeBubbleMenu();
        fn();
      };
      return btn;
    }
    m.append(item("重新生成", _rollThis));
    if (text) m.append(item("编辑后重发", _editThis));
    if (text) m.append(item("引用这句", function() {
      showQuoteBar("her", _stripQuote(text));
    }));
    m.append(item("取消", function() {}));
    document.body.append(m);
    var r = b.getBoundingClientRect();
    var mw = m.offsetWidth || 160, mh = m.offsetHeight || 120;
    var left = Math.min(Math.max(8, r.right - mw), window.innerWidth - mw - 8);
    var top = r.top - mh - 8;
    if (top < 8) top = r.bottom + 8;
    top = Math.min(Math.max(8, top), Math.max(8, window.innerHeight - mh - 8));
    m.style.left = left + "px";
    m.style.top = top + "px";
    requestAnimationFrame(function() {
      m.classList.add("show");
    });
    setTimeout(function() {
      document.addEventListener("pointerdown", _onDocDown, true);
    }, 0);
  }
  b.addEventListener("dblclick", function(ev) {
    ev.preventDefault();
    _openBubbleMenu();
  });
  var _tapAt = 0, _tapX = 0, _tapY = 0;
  b.addEventListener("pointerup", function(ev) {
    if (ev.pointerType === "mouse") return;
    var now = Date.now();
    if (now - _tapAt < 350 && Math.abs(ev.clientX - _tapX) < 20 && Math.abs(ev.clientY - _tapY) < 20) {
      _tapAt = 0;
      ev.preventDefault();
      _openBubbleMenu();
      return;
    }
    _tapAt = now;
    _tapX = ev.clientX;
    _tapY = ev.clientY;
  });
  var _fileCards = null;
  if (files.length) {
    const fc = document.createElement("div");
    fc.className = "message-attachments";
    files.forEach(function(item) {
      _renderToolFileCard({
        id: item.path || item.id,
        filename: item.filename || item.name,
        size: item.size
      }, fc);
    });
    _fileCards = fc;
  }
  if (text) {
    const content = document.createElement("div");
    content.className = "u-md";
    renderMessage(content, text, true);
    b.append(content);
    if (text.trim().length <= 30) {
      let _cpT = null;
      const _cpCancel = () => {
        clearTimeout(_cpT);
        _cpT = null;
      };
      b.addEventListener("pointerdown", e => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        _cpCancel();
        _cpT = setTimeout(() => {
          try {
            navigator.clipboard?.writeText?.(_stripQuote(text));
            toast?.("已复制");
          } catch (e) {}
          _cpT = null;
        }, 550);
      });
      b.addEventListener("pointerup", _cpCancel);
      b.addEventListener("pointercancel", _cpCancel);
      b.addEventListener("pointermove", () => {
        if (_cpT) _cpCancel();
      });
    }
  }
  if (text) col.append(b);
  if (_fileCards) col.append(_fileCards);
  if (imgs.length || files.length || vids.length) row.append(col);
  if (text && text.indexOf("[ARTIFACT:") >= 0) {
    try {
      _renderArtifactCards(row);
    } catch (e) {}
  }
  try {
    _renderQuoteCard(row, text);
  } catch (e) {}
  return row;
}

var _claudeMsgGroupStart = null;

var _turnHasTimeSep = false;

function formatMsgTime(ts) {
  try {
    var d = new Date(ts);
    return d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate() + " " + d.getHours().toString().padStart(2, "0") + ":" + d.getMinutes().toString().padStart(2, "0");
  } catch (e) {
    return "";
  }
}

function _buildClaudeRow(text, userText = "", thinking = "", timestamp = "", userAttachments = [], traces = []) {
  var row = document.createElement("div");
  row.className = "msg-claude";
  row.dataset.raw = text;
  row.dataset.timestamp = timestamp || "";
  try {
    row._wakeTools = (traces || []).filter(function(t) {
      return t && t.type === "wake_tool";
    });
  } catch (e) {
    row._wakeTools = [];
  }
  row.innerHTML = _avatarClaude;
  var body = document.createElement("div");
  body.className = "msg-body";
  try {
    if (traces && traces.length) {
      var sumEntry = traces.find(function(t) {
        return t.type === "summary";
      });
      var toolTraces = traces.filter(function(t) {
        return t.type !== "summary" && t.type !== "thinking";
      });
      if (thinking && _thinkShow) {
        body.append(thoughtSummary(thinking));
      }
      if (toolTraces.length) {
        var tr = _buildTraceRowFromHistory(toolTraces, "");
        if (tr) {
          tr.style.display = "none";
          tr.classList.add("tr-collapsed");
          body.append(tr);
          var _tp = _getPhases(tr).filter(function(p) {
            return p.type === "tool";
          });
          var btn = document.createElement("button");
          btn.className = "thinking-summary show";
          btn.innerHTML = toolSummaryHtml();
          _toolSumLabel(btn, _tp.length, _tp[0] && _tp[0].toolName, tr);
          btn.onclick = function() {
            return openTraceSheet(tr);
          };
          body.append(btn);
        }
      }
      try {
        toolTraces.forEach(function(t) {
          if (t.type !== "tool_use" || _bareToolName(t.name) !== "edit_myself") return;
          var _res = toolTraces.find(function(r) {
            return r.type === "tool_result" && r.tool_use_id === t.id;
          });
          _renderSelfEditCard({
            toolInput: t.input,
            status: _res && _res.is_error ? "error" : "completed"
          }, body);
        });
      } catch (e) {
        console.warn("[history] self-edit card:", e);
      }
      try {
        _renderScheduleCard(toolTraces.filter(function(t) {
          return t.type === "tool_use" && _bareToolName(t.name) === "schedule_wakeup";
        }).map(function(t) {
          var _res = toolTraces.find(function(r) {
            return r.type === "tool_result" && r.tool_use_id === t.id;
          });
          return {
            toolInput: t.input,
            toolOutput: _res && _res.content,
            status: _res && _res.is_error ? "error" : "completed"
          };
        }), body);
      } catch (e) {
        console.warn("[history] schedule card:", e);
      }
    } else if (thinking && _thinkShow) {
      body.append(thoughtSummary(thinking));
    }
  } catch (e) {
    console.warn("[history] trace row:", e);
  }
  var b = document.createElement("div");
  b.className = "bubble";
  if (/^\[Sticker\]\s*\/stickers\//.test(String(text || "").trim())) b.classList.add("sticker-only");
  var md = document.createElement("div");
  md.className = "md";
  renderMessage(md, text);
  b.append(md);
  body.append(b);
  actions(body, text, userText, userAttachments);
  row.append(body);
  try {
    _renderQuoteCard(row, text);
  } catch (e) {}
  try {
    _bindQuoteDblTap(b, "him", function() {
      return row.dataset.raw || text;
    });
  } catch (e) {}
  return row;
}

function _fmtTokens(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "k";
  return String(n);
}

var _rateLimitState = null;

function _fmtResetAt(v) {
  if (v === undefined || v === null || v === "") return "";
  var d = typeof v === "number" ? new Date(v < 1e12 ? v * 1e3 : v) : new Date(v);
  if (isNaN(d.getTime())) return String(v);
  var mins = Math.round((d.getTime() - Date.now()) / 6e4);
  var hhmm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  if (mins < 0) return hhmm + "（已重置）";
  if (mins < 60) return hhmm + "（还有 " + mins + " 分钟）";
  return hhmm + "（还有 " + Math.floor(mins / 60) + " 小时 " + mins % 60 + " 分）";
}

function _rateLimitText(rl) {
  if (!rl) return null;
  var map = {
    allowed: "额度正常",
    allowed_warning: "⚠️ 额度快用完了",
    rejected: "❌ 额度已用完"
  };
  var s = map[rl.status] || rl.status || "未知";
  var parts = [ s ];
  if (rl.type) parts.push(String(rl.type));
  var r = _fmtResetAt(rl.resets_at);
  if (r) parts.push("重置 " + r);
  return parts.join(" · ");
}

function _updateRateLimit(rl) {
  if (!rl) return;
  _rateLimitState = rl;
  var el = document.getElementById("rateLimitLine");
  if (el) {
    var t = _rateLimitText(rl);
    el.textContent = t || "";
    el.style.display = t ? "" : "none";
  }
}

function _showTokenUsage(usage) {
  if (!usage) return;
  usage = {
    input_tokens: usage.input_tokens || 0,
    output_tokens: usage.output_tokens || 0,
    cache_read_input_tokens: usage.cache_read_input_tokens || usage.cache_read_tokens || 0,
    cache_creation_input_tokens: usage.cache_creation_input_tokens || usage.cache_write_tokens || 0
  };
  var inTok = (usage.input_tokens || 0) + (usage.cache_read_input_tokens || 0) + (usage.cache_creation_input_tokens || 0);
  var outTok = usage.output_tokens || 0;
  var cacheRead = usage.cache_read_input_tokens || 0;
  var hit = inTok > 0 ? Math.round(cacheRead / inTok * 100) : 0;
  var plain = document.documentElement.classList.contains("ui-plain");
  if (plain) {
    var total = (usage.input_tokens || 0) + (usage.output_tokens || 0);
    if (!total) return;
    var parts = [];
    if (usage.cache_read_input_tokens || usage.cache_creation_input_tokens) {
      var cacheTokens = usage.cache_read_input_tokens || usage.cache_creation_input_tokens || 0;
      parts.push('<span class="cache-hit"><svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" style="vertical-align:-2px;margin-right:2px"><path d="M13 2L3 14h6l-1 8 10-12h-6l1-8z"/></svg>缓存命中 ' + _fmtTokens(cacheTokens) + "</span>");
    }
    parts.push("消耗 " + _fmtTokens(total));
    var prow = streamInner.querySelector(".msg-user:last-of-type");
    if (!prow) return;
    var pold = prow.querySelector(".token-usage");
    if (pold) pold.remove();
    var pel = document.createElement("div");
    pel.className = "token-usage";
    pel.innerHTML = parts.join(" · ");
    var pb = prow.querySelector(".bubble");
    if (pb) pb.after(pel); else prow.append(pel);
    return;
  }
  var rows = streamInner.querySelectorAll(".msg-claude");
  _attachUsageStats(rows.length ? rows[rows.length - 1] : null, usage);
}

function _attachUsageStats(row, usage) {
  if (!row || !usage) return;
  var cr = usage.cache_read_input_tokens || usage.cache_read_tokens || 0;
  var inTok = (usage.input_tokens || 0) + cr + (usage.cache_creation_input_tokens || usage.cache_write_tokens || 0);
  var outTok = usage.output_tokens || 0;
  if (!inTok && !outTok) return;
  var hit = inTok > 0 ? Math.round(cr / inTok * 100) : 0;
  var old = row.querySelector(".token-usage");
  if (old) old.remove();
  var el = document.createElement("div");
  el.className = "token-usage usage-stats";
  el.innerHTML = '<span class="us-in">input ' + _fmtTokens(inTok) + "</span>" + '<span class="us-out">output ' + _fmtTokens(outTok) + "</span>" + '<span class="us-hit">hit rate ' + hit + "%</span>";
  var bb = row.querySelector(".bubble");
  if (bb) bb.after(el); else {
    var ma = row.querySelector(".message-actions");
    if (ma) ma.before(el); else row.append(el);
  }
}

var _lastMsgTime = 0;

function _fmtSepTime(t) {
  var d = new Date(t);
  return d.getMonth() + 1 + "/" + d.getDate() + " " + d.getHours().toString().padStart(2, "0") + ":" + d.getMinutes().toString().padStart(2, "0") + ":" + d.getSeconds().toString().padStart(2, "0");
}

var _TIME_SEP_GAP = 20 * 60 * 1e3;

function _maybeTimeSep(ts, who) {
  if (!ts) return;
  var t = new Date(ts).getTime();
  if (!t || isNaN(t)) return;
  if (who && who !== "claude") {
    if (_lastMsgTime !== 0 && t - _lastMsgTime >= _TIME_SEP_GAP) {
      var usep = document.createElement("div");
      usep.className = "time-separator";
      usep.innerHTML = '<span class="dot"></span><span>' + _fmtSepTime(t) + "</span>";
      streamInner.append(usep);
      _turnHasTimeSep = false;
      _lastMsgTime = t;
      return;
    }
    _lastMsgTime = t;
    return;
  }
  var big = _lastMsgTime === 0 || t - _lastMsgTime >= _TIME_SEP_GAP;
  if (!big && _turnHasTimeSep) {
    _lastMsgTime = t;
    return;
  }
  _turnHasTimeSep = true;
  var _prev = streamInner.lastElementChild;
  if (_prev && (_prev.classList.contains("msg-time-inline") || _prev.classList.contains("time-separator"))) {
    _prev.remove();
  }
  if (big) {
    var bigSep = document.createElement("div");
    bigSep.className = "time-separator";
    bigSep.innerHTML = '<span class="dot"></span><span>' + _fmtSepTime(t) + "</span>";
    streamInner.append(bigSep);
  }
  var sep = document.createElement("div");
  sep.className = "msg-time-inline";
  sep.innerHTML = '<span class="dot"></span><span>' + _fmtSepTime(t) + "</span>";
  streamInner.append(sep);
  _lastMsgTime = t;
}

function addUser(text, timestamp = "", attachments = []) {
  _maybeTimeSep(timestamp, "user");
  const row = _buildUserRow(text, timestamp, attachments);
  streamInner.append(row);
  row.scrollIntoView({
    block: "end"
  });
  return row;
}

function plainConversation() {
  return [ ...streamInner.children ].map(x => x.classList.contains("msg-user") ? `You: ${x.dataset.raw}` : x.classList.contains("msg-claude") ? `Claude: ${x.dataset.raw || ""}` : "").filter(Boolean).join("\n\n");
}

function actions(row, raw, userText, userAttachments = []) {
  const bar = document.createElement("div");
  bar.className = "message-actions";
  const make = (name, title, fn) => {
    const b = document.createElement("button");
    b.className = "action-button";
    b.dataset.act = name;
    b.title = title;
    b.innerHTML = icon(name);
    b.onclick = e => {
      e.stopPropagation();
      fn(b);
    };
    bar.append(b);
    return b;
  };
  make("copy", "复制", async b => {
    await navigator.clipboard.writeText(_stripQuote(raw));
    b.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>';
    setTimeout(() => b.innerHTML = icon("copy"), 1e3);
  });
  make("quote", "引用回复", () => {
    showQuoteBar("him", _stripQuote(raw));
  });
  make("share", "分享", async () => {
    await navigator.clipboard.writeText(location.href);
    toast("已复制链接");
  });
  make("play", "朗读", b => {
    if (speechSynthesis.speaking) {
      speechSynthesis.cancel();
      b.classList.remove("active");
      b.innerHTML = icon("play");
    } else {
      const u = new SpeechSynthesisUtterance(_stripQuote(raw));
      u.lang = "zh-CN";
      u.onend = () => {
        b.classList.remove("active");
        b.innerHTML = icon("play");
      };
      speechSynthesis.speak(u);
      b.classList.add("active");
      b.innerHTML = icon("stop");
    }
  });
  const voteKey = `vote:${state.convId || "new"}:${raw.slice(0, 40)}`;
  [ "up", "down" ].forEach(v => {
    const b = make(v, v === "up" ? "点赞" : "点踩", btn => {
      const next = localStorage.getItem(voteKey) === v ? "" : v;
      localStorage.setItem(voteKey, next);
      bar.querySelectorAll("[data-vote]").forEach(x => x.classList.toggle("active", x.dataset.vote === next));
    });
    b.dataset.vote = v;
    b.classList.toggle("active", localStorage.getItem(voteKey) === v);
  });
  make("retry", "重新生成", () => {
    var msg = row.closest(".msg-claude");
    if (msg) msg.remove(); else row.remove();
    sendMessage(userText, false, [], userAttachments);
  });
  row.append(bar);
}

function thoughtPreview(thinking) {
  const text = (thinking || "").replace(/\s+/g, " ").trim(), first = (text.match(/^[^。！？.!?]+[。！？.!?]?/) || [ text ])[0].trim();
  return first.length > 30 ? `${first.slice(0, 30)}…` : first;
}

function _toolSumLabel(btn, n, name, traceRow) {
  var t = btn.querySelector(".thinking-summary-text");
  if (!t) return;
  n = n || 1;
  btn.classList.toggle("ts-one", n === 1);
  var one = n === 1 && name ? _tdPretty(name) : "";
  t.innerHTML = '<span class="ts-tools">' + n + " tool" + (n > 1 ? "s" : "") + ' used</span><span class="ts-steps"></span>';
  t.querySelector(".ts-steps").textContent = one || n + " step" + (n > 1 ? "s" : "");
  if (traceRow) _mergeSteps(btn, n, traceRow);
}

function _mergeSteps(btn, n, traceRow) {
  setTimeout(function() {
    var scope = btn.closest(".msg-claude") || btn.parentNode;
    if (!scope) return;
    var th = scope.querySelector(".thinking-summary.ts-thought");
    if (!th || !th._thinking) return;
    btn.classList.add("ts-merged");
    btn.classList.remove("ts-one");
    var s = btn.querySelector(".ts-steps");
    if (s) s.textContent = n + 1 + " steps";
    var orig = btn.onclick;
    btn.onclick = function(e) {
      if (!document.documentElement.classList.contains("ui-plain")) return orig && orig.call(this, e);
      var tt = th.querySelector(".thinking-summary-text");
      var cap = tt ? tt.textContent : thoughtPreview(th._thinking);
      var steps = [ {
        id: "p_think",
        type: "thinking",
        status: "completed",
        processText: th._thinking,
        summary: cap,
        title: cap
      } ].concat(_getPhases(traceRow).filter(function(p) {
        return p.type === "tool";
      }));
      _showSummary(steps);
    };
  }, 0);
}

function toolSummaryHtml() {
  return `<svg class="thinking-clock ts-ico-tools" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L3 18l3 3 6.5-6.5a4 4 0 0 0 5.2-5.2l-2.3 2.3-2.4-.6-.6-2.4 2.3-2.3z"/></svg><svg class="thinking-clock ts-ico-steps" viewBox="0 0 36 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4A8 8 0 0 1 16.5 5.39M16.5 18.61A8 8 0 0 1 4 12"/><path d="M12 7.5v4.5l2 1.2"/><path d="M4 12A8 8 0 0 1 12 4" stroke-linecap="butt" stroke-dasharray="2 2" stroke-dashoffset="-1.2"/><circle cx="24" cy="12" r="8"/><path d="M24 7.5v5l3.2 1.9"/></svg><img class="ts-ico-site" src="/icon-72.png" alt=""><span class="thinking-summary-text"></span><span class="thinking-summary-spacer"></span><svg class="thinking-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>`;
}

function thoughtSummaryHtml(thinking) {
  return `<svg class="thinking-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4a8 8 0 1 1-8 8"/><path d="M12 7.5v5l3.2 1.9"/><circle cx="4.2" cy="8.1" r="0.8" fill="currentColor" stroke="none"/><circle cx="5.6" cy="5.5" r="0.8" fill="currentColor" stroke="none"/><circle cx="8.1" cy="3.9" r="0.8" fill="currentColor" stroke="none"/></svg><span class="thinking-summary-text"></span><span class="thinking-summary-spacer"></span><svg class="thinking-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>`;
}

function setThoughtSummary(summary, thinking, text = "") {
  summary.innerHTML = thoughtSummaryHtml(thinking);
  summary.querySelector(".thinking-summary-text").textContent = text || thoughtPreview(thinking);
  summary.classList.add("ts-thought");
  summary._thinking = thinking;
}

// 小星星逐帧图：本项目自己画的占位图，帧数/速度跟原来一致。想换成别的图标，照这个格式（竖着排的 N 帧，每帧 100×100）替换 svg 即可。
const CLAUDE_LOGO_SPRITES = {
  writing: {
    svg: '<svg viewBox="0 0 100 800"><path d="M55.5 51.9L86.8 50.8L86.8 49.2L55.5 48.1ZM52.5 55.3L65.6 66.7L66.7 65.6L55.3 52.5ZM48.1 55.5L49.2 86.8L50.8 86.8L51.9 55.5ZM44.7 52.5L33.3 65.6L34.4 66.7L47.5 55.3ZM44.5 48.1L13.2 49.2L13.2 50.8L44.5 51.9ZM47.5 44.7L34.4 33.3L33.3 34.4L44.7 47.5ZM51.9 44.5L50.8 13.2L49.2 13.2L48.1 44.5ZM55.3 47.5L66.7 34.4L65.6 33.3L52.5 44.7ZM50.0 50.0m-6.4 0a6.4 6.4 0 1 0 12.9 0a6.4 6.4 0 1 0 -12.9 0M55.3 153.2L88.2 158.4L88.5 156.8L56.1 149.1ZM51.6 156.0L62.8 170.6L64.1 169.7L55.0 153.7ZM46.8 155.3L41.6 188.2L43.2 188.5L50.9 156.1ZM44.0 151.6L29.4 162.8L30.3 164.1L46.3 155.0ZM44.7 146.8L11.8 141.6L11.5 143.2L43.9 150.9ZM48.4 144.0L37.2 129.4L35.9 130.3L45.0 146.3ZM53.2 144.7L58.4 111.8L56.8 111.5L49.1 143.9ZM56.0 148.4L70.6 137.2L69.7 135.9L53.7 145.0ZM50.0 150.0m-6.8 0a6.8 6.8 0 1 0 13.7 0a6.8 6.8 0 1 0 -13.7 0M54.7 254.2L86.6 266.1L87.3 264.5L56.3 250.4ZM50.4 256.3L58.7 273.2L60.3 272.6L54.2 254.7ZM45.8 254.7L33.9 286.6L35.5 287.3L49.6 256.3ZM43.7 250.4L26.8 258.7L27.4 260.3L45.3 254.2ZM45.3 245.8L13.4 233.9L12.7 235.5L43.7 249.6ZM49.6 243.7L41.3 226.8L39.7 227.4L45.8 245.3ZM54.2 245.3L66.1 213.4L64.5 212.7L50.4 243.7ZM56.3 249.6L73.2 241.3L72.6 239.7L54.7 245.8ZM50.0 250.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M53.7 355.0L82.0 372.4L82.9 371.0L56.0 351.6ZM49.1 356.1L53.9 373.9L55.5 373.6L53.2 355.3ZM45.0 353.7L27.6 382.0L29.0 382.9L48.4 356.0ZM43.9 349.1L26.1 353.9L26.4 355.5L44.7 353.2ZM46.3 345.0L18.0 327.6L17.1 329.0L44.0 348.4ZM50.9 343.9L46.1 326.1L44.5 326.4L46.8 344.7ZM55.0 346.3L72.4 318.0L71.0 317.1L51.6 344.0ZM56.1 350.9L73.9 346.1L73.6 344.5L55.3 346.8ZM50.0 350.0m-6.8 0a6.8 6.8 0 1 0 13.7 0a6.8 6.8 0 1 0 -13.7 0M52.5 455.3L75.5 476.6L76.6 475.5L55.3 452.5ZM48.1 455.5L49.2 472.8L50.8 472.8L51.9 455.5ZM44.7 452.5L23.4 475.5L24.5 476.6L47.5 455.3ZM44.5 448.1L27.2 449.2L27.2 450.8L44.5 451.9ZM47.5 444.7L24.5 423.4L23.4 424.5L44.7 447.5ZM51.9 444.5L50.8 427.2L49.2 427.2L48.1 444.5ZM55.3 447.5L76.6 424.5L75.5 423.4L52.5 444.7ZM55.5 451.9L72.8 450.8L72.8 449.2L55.5 448.1ZM50.0 450.0m-6.4 0a6.4 6.4 0 1 0 12.9 0a6.4 6.4 0 1 0 -12.9 0M51.4 555.3L68.6 579.1L69.8 578.3L54.4 553.3ZM47.2 554.7L45.1 570.9L46.5 571.1L50.8 555.4ZM44.7 551.4L20.9 568.6L21.7 569.8L46.7 554.4ZM45.3 547.2L29.1 545.1L28.9 546.5L44.6 550.8ZM48.6 544.7L31.4 520.9L30.2 521.7L45.6 546.7ZM52.8 545.3L54.9 529.1L53.5 528.9L49.2 544.6ZM55.3 548.6L79.1 531.4L78.3 530.2L53.3 545.6ZM54.7 552.8L70.9 554.9L71.1 553.5L55.4 549.2ZM50.0 550.0m-6.0 0a6.0 6.0 0 1 0 12.1 0a6.0 6.0 0 1 0 -12.1 0M50.3 655.3L62.2 681.3L63.5 680.8L53.6 654.0ZM46.4 654.0L41.4 669.0L42.7 669.5L49.7 655.3ZM44.7 650.3L18.7 662.2L19.2 663.5L46.0 653.6ZM46.0 646.4L31.0 641.4L30.5 642.7L44.7 649.7ZM49.7 644.7L37.8 618.7L36.5 619.2L46.4 646.0ZM53.6 646.0L58.6 631.0L57.3 630.5L50.3 644.7ZM55.3 649.7L81.3 637.8L80.8 636.5L54.0 646.4ZM54.0 653.6L69.0 658.6L69.5 657.3L55.3 650.3ZM50.0 650.0m-5.9 0a5.9 5.9 0 1 0 11.8 0a5.9 5.9 0 1 0 -11.8 0M49.2 755.4L56.0 784.0L57.4 783.7L52.8 754.7ZM45.6 753.3L37.5 767.4L38.7 768.2L48.6 755.3ZM44.6 749.2L16.0 756.0L16.3 757.4L45.3 752.8ZM46.7 745.6L32.6 737.5L31.8 738.7L44.7 748.6ZM50.8 744.6L44.0 716.0L42.6 716.3L47.2 745.3ZM54.4 746.7L62.5 732.6L61.3 731.8L51.4 744.7ZM55.4 750.8L84.0 744.0L83.7 742.6L54.7 747.2ZM53.3 754.4L67.4 762.5L68.2 761.3L55.3 751.4ZM50.0 750.0m-6.0 0a6.0 6.0 0 1 0 12.1 0a6.0 6.0 0 1 0 -12.1 0"/></svg>',
    frameCount: 8,
    speed: 90,
    loop: true
  },
  thinking: {
    svg: '<svg viewBox="0 0 100 900"><path d="M55.1 51.8L84.0 50.7L84.0 49.3L55.1 48.2ZM52.3 54.9L64.4 65.4L65.4 64.4L54.9 52.3ZM48.2 55.1L49.3 84.0L50.7 84.0L51.8 55.1ZM45.1 52.3L34.6 64.4L35.6 65.4L47.7 54.9ZM44.9 48.2L16.0 49.3L16.0 50.7L44.9 51.8ZM47.7 45.1L35.6 34.6L34.6 35.6L45.1 47.7ZM51.8 44.9L50.7 16.0L49.3 16.0L48.2 44.9ZM54.9 47.7L65.4 35.6L64.4 34.6L52.3 45.1ZM50.0 50.0m-6.0 0a6.0 6.0 0 1 0 11.9 0a6.0 6.0 0 1 0 -11.9 0M55.2 152.4L85.8 153.9L86.0 152.4L55.6 148.6ZM52.0 155.4L63.8 167.6L64.9 166.6L54.9 152.9ZM47.6 155.2L46.1 185.8L47.6 186.0L51.4 155.6ZM44.6 152.0L32.4 163.8L33.4 164.9L47.1 154.9ZM44.8 147.6L14.2 146.1L14.0 147.6L44.4 151.4ZM48.0 144.6L36.2 132.4L35.1 133.4L45.1 147.1ZM52.4 144.8L53.9 114.2L52.4 114.0L48.6 144.4ZM55.4 148.0L67.6 136.2L66.6 135.1L52.9 145.1ZM50.0 150.0m-6.3 0a6.3 6.3 0 1 0 12.6 0a6.3 6.3 0 1 0 -12.6 0M55.2 252.9L87.1 257.4L87.4 255.8L55.9 249.0ZM51.6 255.8L62.8 269.7L64.1 268.8L54.9 253.5ZM47.1 255.2L42.6 287.1L44.2 287.4L51.0 255.9ZM44.2 251.6L30.3 262.8L31.2 264.1L46.5 254.9ZM44.8 247.1L12.9 242.6L12.6 244.2L44.1 251.0ZM48.4 244.2L37.2 230.3L35.9 231.2L45.1 246.5ZM52.9 244.8L57.4 212.9L55.8 212.6L49.0 244.1ZM55.8 248.4L69.7 237.2L68.8 235.9L53.5 245.1ZM50.0 250.0m-6.6 0a6.6 6.6 0 1 0 13.2 0a6.6 6.6 0 1 0 -13.2 0M55.1 353.5L87.6 360.9L88.1 359.3L56.2 349.5ZM51.2 356.1L61.4 371.5L62.9 370.6L54.7 354.1ZM46.5 355.1L39.1 387.6L40.7 388.1L50.5 356.2ZM43.9 351.2L28.5 361.4L29.4 362.9L45.9 354.7ZM44.9 346.5L12.4 339.1L11.9 340.7L43.8 350.5ZM48.8 343.9L38.6 328.5L37.1 329.4L45.3 345.9ZM53.5 344.9L60.9 312.4L59.3 311.9L49.5 343.8ZM56.1 348.8L71.5 338.6L70.6 337.1L54.1 345.3ZM50.0 350.0m-6.9 0a6.9 6.9 0 1 0 13.7 0a6.9 6.9 0 1 0 -13.7 0M54.9 454.0L87.2 464.4L87.8 462.9L56.3 450.1ZM50.6 456.3L59.7 472.8L61.2 472.1L54.4 454.5ZM46.0 454.9L35.6 487.2L37.1 487.8L49.9 456.3ZM43.7 450.6L27.2 459.7L27.9 461.2L45.5 454.4ZM45.1 446.0L12.8 435.6L12.2 437.1L43.7 449.9ZM49.4 443.7L40.3 427.2L38.8 427.9L45.6 445.5ZM54.0 445.1L64.4 412.8L62.9 412.2L50.1 443.7ZM56.3 449.4L72.8 440.3L72.1 438.8L54.5 445.6ZM50.0 450.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M54.5 554.4L85.8 567.6L86.5 566.1L56.3 550.6ZM50.1 556.3L57.7 573.5L59.3 573.0L54.0 554.9ZM45.6 554.5L32.4 585.8L33.9 586.5L49.4 556.3ZM43.7 550.1L26.5 557.7L27.0 559.3L45.1 554.0ZM45.5 545.6L14.2 532.4L13.5 533.9L43.7 549.4ZM49.9 543.7L42.3 526.5L40.7 527.0L46.0 545.1ZM54.4 545.5L67.6 514.2L66.1 513.5L50.6 543.7ZM56.3 549.9L73.5 542.3L73.0 540.7L54.9 546.0ZM50.0 550.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M54.1 654.7L83.5 670.3L84.4 668.9L56.1 651.2ZM49.5 656.2L55.5 673.7L57.1 673.3L53.5 655.1ZM45.3 654.1L29.7 683.5L31.1 684.4L48.8 656.1ZM43.8 649.5L26.3 655.5L26.7 657.1L44.9 653.5ZM45.9 645.3L16.5 629.7L15.6 631.1L43.9 648.8ZM50.5 643.8L44.5 626.3L42.9 626.7L46.5 644.9ZM54.7 645.9L70.3 616.5L68.9 615.6L51.2 643.9ZM56.2 650.5L73.7 644.5L73.3 642.9L55.1 646.5ZM50.0 650.0m-6.9 0a6.9 6.9 0 1 0 13.7 0a6.9 6.9 0 1 0 -13.7 0M53.5 754.9L80.6 772.4L81.5 771.1L55.8 751.6ZM49.0 755.9L53.3 773.3L54.9 773.0L52.9 755.2ZM45.1 753.5L27.6 780.6L28.9 781.5L48.4 755.8ZM44.1 749.0L26.7 753.3L27.0 754.9L44.8 752.9ZM46.5 745.1L19.4 727.6L18.5 728.9L44.2 748.4ZM51.0 744.1L46.7 726.7L45.1 727.0L47.1 744.8ZM54.9 746.5L72.4 719.4L71.1 718.5L51.6 744.2ZM55.9 751.0L73.3 746.7L73.0 745.1L55.2 747.1ZM50.0 750.0m-6.6 0a6.6 6.6 0 1 0 13.2 0a6.6 6.6 0 1 0 -13.2 0M52.9 854.9L77.1 873.8L78.1 872.6L55.4 852.0ZM48.6 855.6L51.2 872.3L52.7 872.2L52.4 855.2ZM45.1 852.9L26.2 877.1L27.4 878.1L48.0 855.4ZM44.4 848.6L27.7 851.2L27.8 852.7L44.8 852.4ZM47.1 845.1L22.9 826.2L21.9 827.4L44.6 848.0ZM51.4 844.4L48.8 827.7L47.3 827.8L47.6 844.8ZM54.9 847.1L73.8 822.9L72.6 821.9L52.0 844.6ZM55.6 851.4L72.3 848.8L72.2 847.3L55.2 847.6ZM50.0 850.0m-6.3 0a6.3 6.3 0 1 0 12.6 0a6.3 6.3 0 1 0 -12.6 0"/></svg>',
    frameCount: 9,
    speed: 90,
    loop: true
  },
  entrance: {
    svg: '<svg viewBox="0 0 100 600"><path d="M51.5 49.4L57.8 43.7L57.5 43.4L50.8 48.6ZM51.4 50.7L56.2 50.7L56.2 50.3L51.5 49.6ZM50.6 51.5L56.3 57.8L56.6 57.5L51.4 50.8ZM49.3 51.4L49.3 56.2L49.7 56.2L50.4 51.5ZM48.5 50.6L42.2 56.3L42.5 56.6L49.2 51.4ZM48.6 49.3L43.8 49.3L43.8 49.7L48.5 50.4ZM49.4 48.5L43.7 42.2L43.4 42.5L48.6 49.2ZM50.7 48.6L50.7 43.8L50.3 43.8L49.6 48.5ZM50.0 50.0m-1.8 0a1.8 1.8 0 1 0 3.5 0a1.8 1.8 0 1 0 -3.5 0M52.5 149.4L63.7 141.8L63.4 141.2L51.6 148.0ZM52.1 151.4L59.6 152.6L59.7 151.9L52.5 149.7ZM50.6 152.5L58.2 163.7L58.8 163.4L52.0 151.6ZM48.6 152.1L47.4 159.6L48.1 159.7L50.3 152.5ZM47.5 150.6L36.3 158.2L36.6 158.8L48.4 152.0ZM47.9 148.6L40.4 147.4L40.3 148.1L47.5 150.3ZM49.4 147.5L41.8 136.3L41.2 136.6L48.0 148.4ZM51.4 147.9L52.6 140.4L51.9 140.3L49.7 147.5ZM50.0 150.0m-2.8 0a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0M53.5 249.7L70.3 241.5L69.9 240.6L52.5 247.6ZM52.7 252.3L62.6 255.3L62.9 254.5L53.5 250.1ZM50.3 253.5L58.5 270.3L59.4 269.9L52.4 252.5ZM47.7 252.7L44.7 262.6L45.5 262.9L49.9 253.5ZM46.5 250.3L29.7 258.5L30.1 259.4L47.5 252.4ZM47.3 247.7L37.4 244.7L37.1 245.5L46.5 249.9ZM49.7 246.5L41.5 229.7L40.6 230.1L47.6 247.5ZM52.3 247.3L55.3 237.4L54.5 237.1L50.1 246.5ZM50.0 250.0m-3.9 0a3.9 3.9 0 1 0 7.7 0a3.9 3.9 0 1 0 -7.7 0M54.4 350.3L77.1 342.8L76.8 341.7L53.6 347.4ZM53.0 353.3L64.9 358.9L65.5 357.9L54.4 350.8ZM49.7 354.4L57.2 377.1L58.3 376.8L52.6 353.6ZM46.7 353.0L41.1 364.9L42.1 365.5L49.2 354.4ZM45.6 349.7L22.9 357.2L23.2 358.3L46.4 352.6ZM47.0 346.7L35.1 341.1L34.5 342.1L45.6 349.2ZM50.3 345.6L42.8 322.9L41.7 323.2L47.4 346.4ZM53.3 347.0L58.9 335.1L57.9 334.5L50.8 345.6ZM50.0 350.0m-4.9 0a4.9 4.9 0 1 0 9.8 0a4.9 4.9 0 1 0 -9.8 0M55.3 451.1L83.8 446.0L83.6 444.6L54.8 447.5ZM53.0 454.5L66.4 463.3L67.3 462.1L55.1 451.6ZM48.9 455.3L54.0 483.8L55.4 483.6L52.5 454.8ZM45.5 453.0L36.7 466.4L37.9 467.3L48.4 455.1ZM44.7 448.9L16.2 454.0L16.4 455.4L45.2 452.5ZM47.0 445.5L33.6 436.7L32.7 437.9L44.9 448.4ZM51.1 444.7L46.0 416.2L44.6 416.4L47.5 445.2ZM54.5 447.0L63.3 433.6L62.1 432.7L51.6 444.9ZM50.0 450.0m-6.0 0a6.0 6.0 0 1 0 11.9 0a6.0 6.0 0 1 0 -11.9 0M56.0 552.1L90.0 550.8L90.0 549.2L56.0 547.9ZM52.8 555.7L66.9 568.1L68.1 566.9L55.7 552.8ZM47.9 556.0L49.2 590.0L50.8 590.0L52.1 556.0ZM44.3 552.8L31.9 566.9L33.1 568.1L47.2 555.7ZM44.0 547.9L10.0 549.2L10.0 550.8L44.0 552.1ZM47.2 544.3L33.1 531.9L31.9 533.1L44.3 547.2ZM52.1 544.0L50.8 510.0L49.2 510.0L47.9 544.0ZM55.7 547.2L68.1 533.1L66.9 531.9L52.8 544.3ZM50.0 550.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0"/></svg>',
    frameCount: 6,
    speed: 70,
    loop: false
  },
  shimmer: {
    svg: '<svg viewBox="0 0 100 1500"><path d="M56.0 52.1L90.0 50.8L90.0 49.2L56.0 47.9ZM52.8 55.7L66.9 68.1L68.1 66.9L55.7 52.8ZM47.9 56.0L49.2 90.0L50.8 90.0L52.1 56.0ZM44.3 52.8L31.9 66.9L33.1 68.1L47.2 55.7ZM44.0 47.9L10.0 49.2L10.0 50.8L44.0 52.1ZM47.2 44.3L33.1 31.9L31.9 33.1L44.3 47.2ZM52.1 44.0L50.8 10.0L49.2 10.0L47.9 44.0ZM55.7 47.2L68.1 33.1L66.9 31.9L52.8 44.3ZM50.0 50.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M55.7 152.7L89.3 155.0L89.5 153.3L56.1 148.6ZM52.1 155.9L64.8 169.6L66.1 168.6L55.4 153.3ZM47.3 155.7L45.0 189.3L46.7 189.5L51.4 156.1ZM44.1 152.1L30.4 164.8L31.4 166.1L46.7 155.4ZM44.3 147.3L10.7 145.0L10.5 146.7L43.9 151.4ZM47.9 144.1L35.2 130.4L33.9 131.4L44.6 146.7ZM52.7 144.3L55.0 110.7L53.3 110.5L48.6 143.9ZM55.9 147.9L69.6 135.2L68.6 133.9L53.3 144.6ZM50.0 150.0m-6.9 0a6.9 6.9 0 1 0 13.9 0a6.9 6.9 0 1 0 -13.9 0M55.2 253.2L87.6 258.8L87.9 257.2L56.1 249.2ZM51.5 256.0L62.4 270.5L63.7 269.6L54.9 253.8ZM46.8 255.2L41.2 287.6L42.8 287.9L50.8 256.1ZM44.0 251.5L29.5 262.4L30.4 263.7L46.2 254.9ZM44.8 246.8L12.4 241.2L12.1 242.8L43.9 250.8ZM48.5 244.0L37.6 229.5L36.3 230.4L45.1 246.2ZM53.2 244.8L58.8 212.4L57.2 212.1L49.2 243.9ZM56.0 248.5L70.5 237.6L69.6 236.3L53.8 245.1ZM50.0 250.0m-6.8 0a6.8 6.8 0 1 0 13.5 0a6.8 6.8 0 1 0 -13.5 0M54.7 353.6L84.9 362.2L85.4 360.7L55.9 349.9ZM50.8 355.8L59.7 370.8L61.1 370.1L54.2 354.1ZM46.4 354.7L37.8 384.9L39.3 385.4L50.1 355.9ZM44.2 350.8L29.2 359.7L29.9 361.1L45.9 354.2ZM45.3 346.4L15.1 337.8L14.6 339.3L44.1 350.1ZM49.2 344.2L40.3 329.2L38.9 329.9L45.8 345.9ZM53.6 345.3L62.2 315.1L60.7 314.6L49.9 344.1ZM55.8 349.2L70.8 340.3L70.1 338.9L54.1 345.8ZM50.0 350.0m-6.5 0a6.5 6.5 0 1 0 12.9 0a6.5 6.5 0 1 0 -12.9 0M54.0 453.8L81.4 464.8L82.0 463.5L55.5 450.5ZM50.2 455.5L57.0 470.3L58.4 469.8L53.6 454.2ZM46.2 454.0L35.2 481.4L36.5 482.0L49.5 455.5ZM44.5 450.2L29.7 457.0L30.2 458.4L45.8 453.6ZM46.0 446.2L18.6 435.2L18.0 436.5L44.5 449.5ZM49.8 444.5L43.0 429.7L41.6 430.2L46.4 445.8ZM53.8 446.0L64.8 418.6L63.5 418.0L50.5 444.5ZM55.5 449.8L70.3 443.0L69.8 441.6L54.2 446.4ZM50.0 450.0m-6.1 0a6.1 6.1 0 1 0 12.1 0a6.1 6.1 0 1 0 -12.1 0M53.3 553.9L77.4 566.6L78.0 565.4L55.0 550.9ZM49.6 555.1L54.5 569.3L55.8 569.0L52.9 554.2ZM46.1 553.3L33.4 577.4L34.6 578.0L49.1 555.0ZM44.9 549.6L30.7 554.5L31.0 555.8L45.8 552.9ZM46.7 546.1L22.6 533.4L22.0 534.6L45.0 549.1ZM50.4 544.9L45.5 530.7L44.2 531.0L47.1 545.8ZM53.9 546.7L66.6 522.6L65.4 522.0L50.9 545.0ZM55.1 550.4L69.3 545.5L69.0 544.2L54.2 547.1ZM50.0 550.0m-5.6 0a5.6 5.6 0 1 0 11.2 0a5.6 5.6 0 1 0 -11.2 0M52.6 653.8L73.1 667.5L73.8 666.5L54.4 651.3ZM49.2 654.5L52.2 667.8L53.4 667.6L52.2 654.1ZM46.2 652.6L32.5 673.1L33.5 673.8L48.7 654.4ZM45.5 649.2L32.2 652.2L32.4 653.4L45.9 652.2ZM47.4 646.2L26.9 632.5L26.2 633.5L45.6 648.7ZM50.8 645.5L47.8 632.2L46.6 632.4L47.8 645.9ZM53.8 647.4L67.5 626.9L66.5 626.2L51.3 645.6ZM54.5 650.8L67.8 647.8L67.6 646.6L54.1 647.8ZM50.0 650.0m-5.1 0a5.1 5.1 0 1 0 10.1 0a5.1 5.1 0 1 0 -10.1 0M52.0 753.6L68.7 767.6L69.4 766.8L53.8 751.6ZM48.9 753.9L50.3 765.9L51.4 765.9L51.5 753.8ZM46.4 752.0L32.4 768.7L33.2 769.4L48.4 753.8ZM46.1 748.9L34.1 750.3L34.1 751.4L46.2 751.5ZM48.0 746.4L31.3 732.4L30.6 733.2L46.2 748.4ZM51.1 746.1L49.7 734.1L48.6 734.1L48.5 746.2ZM53.6 748.0L67.6 731.3L66.8 730.6L51.6 746.2ZM53.9 751.1L65.9 749.7L65.9 748.6L53.8 748.5ZM50.0 750.0m-4.5 0a4.5 4.5 0 1 0 9.0 0a4.5 4.5 0 1 0 -9.0 0M51.6 853.8L66.8 869.4L67.6 868.7L53.6 852.0ZM48.5 853.8L48.6 865.9L49.7 865.9L51.1 853.9ZM46.2 851.6L30.6 866.8L31.3 867.6L48.0 853.6ZM46.2 848.5L34.1 848.6L34.1 849.7L46.1 851.1ZM48.4 846.2L33.2 830.6L32.4 831.3L46.4 848.0ZM51.5 846.2L51.4 834.1L50.3 834.1L48.9 846.1ZM53.8 848.4L69.4 833.2L68.7 832.4L52.0 846.4ZM53.8 851.5L65.9 851.4L65.9 850.3L53.9 848.9ZM50.0 850.0m-4.5 0a4.5 4.5 0 1 0 9.0 0a4.5 4.5 0 1 0 -9.0 0M51.3 954.4L66.5 973.8L67.5 973.1L53.8 952.6ZM47.8 954.1L46.6 967.6L47.8 967.8L50.8 954.5ZM45.6 951.3L26.2 966.5L26.9 967.5L47.4 953.8ZM45.9 947.8L32.4 946.6L32.2 947.8L45.5 950.8ZM48.7 945.6L33.5 926.2L32.5 926.9L46.2 947.4ZM52.2 945.9L53.4 932.4L52.2 932.2L49.2 945.5ZM54.4 948.7L73.8 933.5L73.1 932.5L52.6 946.2ZM54.1 952.2L67.6 953.4L67.8 952.2L54.5 949.2ZM50.0 950.0m-5.1 0a5.1 5.1 0 1 0 10.1 0a5.1 5.1 0 1 0 -10.1 0M50.9 1055.0L65.4 1078.0L66.6 1077.4L53.9 1053.3ZM47.1 1054.2L44.2 1069.0L45.5 1069.3L50.4 1055.1ZM45.0 1050.9L22.0 1065.4L22.6 1066.6L46.7 1053.9ZM45.8 1047.1L31.0 1044.2L30.7 1045.5L44.9 1050.4ZM49.1 1045.0L34.6 1022.0L33.4 1022.6L46.1 1046.7ZM52.9 1045.8L55.8 1031.0L54.5 1030.7L49.6 1044.9ZM55.0 1049.1L78.0 1034.6L77.4 1033.4L53.3 1046.1ZM54.2 1052.9L69.0 1055.8L69.3 1054.5L55.1 1049.6ZM50.0 1050.0m-5.6 0a5.6 5.6 0 1 0 11.2 0a5.6 5.6 0 1 0 -11.2 0M50.5 1155.5L63.5 1182.0L64.8 1181.4L53.8 1154.0ZM46.4 1154.2L41.6 1169.8L43.0 1170.3L49.8 1155.5ZM44.5 1150.5L18.0 1163.5L18.6 1164.8L46.0 1153.8ZM45.8 1146.4L30.2 1141.6L29.7 1143.0L44.5 1149.8ZM49.5 1144.5L36.5 1118.0L35.2 1118.6L46.2 1146.0ZM53.6 1145.8L58.4 1130.2L57.0 1129.7L50.2 1144.5ZM55.5 1149.5L82.0 1136.5L81.4 1135.2L54.0 1146.2ZM54.2 1153.6L69.8 1158.4L70.3 1157.0L55.5 1150.2ZM50.0 1150.0m-6.1 0a6.1 6.1 0 1 0 12.1 0a6.1 6.1 0 1 0 -12.1 0M49.9 1255.9L60.7 1285.4L62.2 1284.9L53.6 1254.7ZM45.8 1254.1L38.9 1270.1L40.3 1270.8L49.2 1255.8ZM44.1 1249.9L14.6 1260.7L15.1 1262.2L45.3 1253.6ZM45.9 1245.8L29.9 1238.9L29.2 1240.3L44.2 1249.2ZM50.1 1244.1L39.3 1214.6L37.8 1215.1L46.4 1245.3ZM54.2 1245.9L61.1 1229.9L59.7 1229.2L50.8 1244.2ZM55.9 1250.1L85.4 1239.3L84.9 1237.8L54.7 1246.4ZM54.1 1254.2L70.1 1261.1L70.8 1259.7L55.8 1250.8ZM50.0 1250.0m-6.5 0a6.5 6.5 0 1 0 12.9 0a6.5 6.5 0 1 0 -12.9 0M49.2 1356.1L57.2 1387.9L58.8 1387.6L53.2 1355.2ZM45.1 1353.8L36.3 1369.6L37.6 1370.5L48.5 1356.0ZM43.9 1349.2L12.1 1357.2L12.4 1358.8L44.8 1353.2ZM46.2 1345.1L30.4 1336.3L29.5 1337.6L44.0 1348.5ZM50.8 1343.9L42.8 1312.1L41.2 1312.4L46.8 1344.8ZM54.9 1346.2L63.7 1330.4L62.4 1329.5L51.5 1344.0ZM56.1 1350.8L87.9 1342.8L87.6 1341.2L55.2 1346.8ZM53.8 1354.9L69.6 1363.7L70.5 1362.4L56.0 1351.5ZM50.0 1350.0m-6.8 0a6.8 6.8 0 1 0 13.5 0a6.8 6.8 0 1 0 -13.5 0M48.6 1456.1L53.3 1489.5L55.0 1489.3L52.7 1455.7ZM44.6 1453.3L33.9 1468.6L35.2 1469.6L47.9 1455.9ZM43.9 1448.6L10.5 1453.3L10.7 1455.0L44.3 1452.7ZM46.7 1444.6L31.4 1433.9L30.4 1435.2L44.1 1447.9ZM51.4 1443.9L46.7 1410.5L45.0 1410.7L47.3 1444.3ZM55.4 1446.7L66.1 1431.4L64.8 1430.4L52.1 1444.1ZM56.1 1451.4L89.5 1446.7L89.3 1445.0L55.7 1447.3ZM53.3 1455.4L68.6 1466.1L69.6 1464.8L55.9 1452.1ZM50.0 1450.0m-6.9 0a6.9 6.9 0 1 0 13.9 0a6.9 6.9 0 1 0 -13.9 0"/></svg>',
    frameCount: 15,
    speed: 120,
    loop: true
  },
  tickle: {
    svg: '<svg viewBox="0 0 100 700"><path d="M54.9 53.0L85.1 58.2L85.4 56.7L55.7 49.3ZM51.4 55.6L61.5 69.1L62.8 68.3L54.5 53.5ZM47.0 54.9L41.8 85.1L43.3 85.4L50.7 55.7ZM44.4 51.4L30.9 61.5L31.7 62.8L46.5 54.5ZM45.1 47.0L14.9 41.8L14.6 43.3L44.3 50.7ZM48.6 44.4L38.5 30.9L37.2 31.7L45.5 46.5ZM53.0 45.1L58.2 14.9L56.7 14.6L49.3 44.3ZM55.6 48.6L69.1 38.5L68.3 37.2L53.5 45.5ZM50.0 50.0m-6.3 0a6.3 6.3 0 1 0 12.6 0a6.3 6.3 0 1 0 -12.6 0M56.3 151.0L89.5 143.7L89.2 142.0L55.5 146.9ZM53.7 155.1L69.9 164.8L70.9 163.4L56.1 151.7ZM49.0 156.3L56.3 189.5L58.0 189.2L53.1 155.5ZM44.9 153.7L35.2 169.9L36.6 170.9L48.3 156.1ZM43.7 149.0L10.5 156.3L10.8 158.0L44.5 153.1ZM46.3 144.9L30.1 135.2L29.1 136.6L43.9 148.3ZM51.0 143.7L43.7 110.5L42.0 110.8L46.9 144.5ZM55.1 146.3L64.8 130.1L63.4 129.1L51.7 143.9ZM50.0 150.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M55.1 252.7L85.5 256.1L85.7 254.6L55.6 248.9ZM51.7 255.5L62.6 268.4L63.9 267.5L54.7 253.2ZM47.3 255.1L43.9 285.5L45.4 285.7L51.1 255.6ZM44.5 251.7L31.6 262.6L32.5 263.9L46.8 254.7ZM44.9 247.3L14.5 243.9L14.3 245.4L44.4 251.1ZM48.3 244.5L37.4 231.6L36.1 232.5L45.3 246.8ZM52.7 244.9L56.1 214.5L54.6 214.3L48.9 244.4ZM55.5 248.3L68.4 237.4L67.5 236.1L53.2 245.3ZM50.0 250.0m-6.3 0a6.3 6.3 0 1 0 12.6 0a6.3 6.3 0 1 0 -12.6 0M56.2 351.4L89.8 346.1L89.6 344.4L55.7 347.2ZM53.4 355.4L69.0 366.0L70.0 364.7L56.0 352.1ZM48.6 356.2L53.9 389.8L55.6 389.6L52.8 355.7ZM44.6 353.4L34.0 369.0L35.3 370.0L47.9 356.0ZM43.8 348.6L10.2 353.9L10.4 355.6L44.3 352.8ZM46.6 344.6L31.0 334.0L30.0 335.3L44.0 347.9ZM51.4 343.8L46.1 310.2L44.4 310.4L47.2 344.3ZM55.4 346.6L66.0 331.0L64.7 330.0L52.1 344.0ZM50.0 350.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M55.2 452.4L85.8 454.0L85.9 452.5L55.5 448.6ZM52.0 455.4L63.7 467.6L64.9 466.6L54.9 452.9ZM47.6 455.2L46.0 485.8L47.5 485.9L51.4 455.5ZM44.6 452.0L32.4 463.7L33.4 464.9L47.1 454.9ZM44.8 447.6L14.2 446.0L14.1 447.5L44.5 451.4ZM48.0 444.6L36.3 432.4L35.1 433.4L45.1 447.1ZM52.4 444.8L54.0 414.2L52.5 414.1L48.6 444.5ZM55.4 448.0L67.6 436.3L66.6 435.1L52.9 445.1ZM50.0 450.0m-6.3 0a6.3 6.3 0 1 0 12.6 0a6.3 6.3 0 1 0 -12.6 0M56.1 551.7L90.0 548.4L89.9 546.8L55.9 547.5ZM53.1 555.6L68.0 567.1L69.1 565.8L55.9 552.4ZM48.3 556.1L51.6 590.0L53.2 589.9L52.5 555.9ZM44.4 553.1L32.9 568.0L34.2 569.1L47.6 555.9ZM43.9 548.3L10.0 551.6L10.1 553.2L44.1 552.5ZM46.9 544.4L32.0 532.9L30.9 534.2L44.1 547.6ZM51.7 543.9L48.4 510.0L46.8 510.1L47.5 544.1ZM55.6 546.9L67.1 532.0L65.8 530.9L52.4 544.1ZM50.0 550.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M55.3 652.1L86.0 651.8L86.0 650.3L55.5 648.3ZM52.3 655.2L64.8 666.8L65.9 665.7L55.1 652.6ZM47.9 655.3L48.2 686.0L49.7 686.0L51.7 655.5ZM44.8 652.3L33.2 664.8L34.3 665.9L47.4 655.1ZM44.7 647.9L14.0 648.2L14.0 649.7L44.5 651.7ZM47.7 644.8L35.2 633.2L34.1 634.3L44.9 647.4ZM52.1 644.7L51.8 614.0L50.3 614.0L48.3 644.5ZM55.2 647.7L66.8 635.2L65.7 634.1L52.6 644.9ZM50.0 650.0m-6.3 0a6.3 6.3 0 1 0 12.6 0a6.3 6.3 0 1 0 -12.6 0"/></svg>',
    frameCount: 7,
    speed: 157,
    loop: true
  },
  tool: {
    svg: '<svg viewBox="0 0 100 1800"><path d="M56.0 52.1L90.0 50.8L90.0 49.2L56.0 47.9ZM52.8 55.7L66.9 68.1L68.1 66.9L55.7 52.8ZM47.9 56.0L49.2 90.0L50.8 90.0L52.1 56.0ZM44.3 52.8L31.9 66.9L33.1 68.1L47.2 55.7ZM44.0 47.9L10.0 49.2L10.0 50.8L44.0 52.1ZM47.2 44.3L33.1 31.9L31.9 33.1L44.3 47.2ZM52.1 44.0L50.8 10.0L49.2 10.0L47.9 44.0ZM55.7 47.2L68.1 33.1L66.9 31.9L52.8 44.3ZM50.0 50.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M55.5 153.1L89.2 157.8L89.5 156.1L56.3 149.0ZM51.7 156.1L63.5 170.8L64.9 169.8L55.2 153.7ZM46.9 155.5L42.2 189.2L43.9 189.5L51.0 156.3ZM43.9 151.7L29.2 163.5L30.2 164.9L46.3 155.2ZM44.5 146.9L10.8 142.2L10.5 143.9L43.7 151.0ZM48.3 143.9L36.5 129.2L35.1 130.2L44.8 146.3ZM53.1 144.5L57.8 110.8L56.1 110.5L49.0 143.7ZM56.1 148.3L70.8 136.5L69.8 135.1L53.7 144.8ZM50.0 150.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M54.9 254.0L87.3 264.5L87.9 262.9L56.4 250.1ZM50.6 256.3L59.7 272.8L61.2 272.1L54.4 254.6ZM46.0 254.9L35.5 287.3L37.1 287.9L49.9 256.4ZM43.7 250.6L27.2 259.7L27.9 261.2L45.4 254.4ZM45.1 246.0L12.7 235.5L12.1 237.1L43.6 249.9ZM49.4 243.7L40.3 227.2L38.8 227.9L45.6 245.4ZM54.0 245.1L64.5 212.7L62.9 212.1L50.1 243.6ZM56.3 249.4L72.8 240.3L72.1 238.8L54.6 245.6ZM50.0 250.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M54.1 354.8L84.2 370.7L85.1 369.3L56.2 351.2ZM49.5 356.3L55.6 374.2L57.2 373.7L53.6 355.3ZM45.2 354.1L29.3 384.2L30.7 385.1L48.8 356.2ZM43.7 349.5L25.8 355.6L26.3 357.2L44.7 353.6ZM45.9 345.2L15.8 329.3L14.9 330.7L43.8 348.8ZM50.5 343.7L44.4 325.8L42.8 326.3L46.4 344.7ZM54.8 345.9L70.7 315.8L69.3 314.9L51.2 343.8ZM56.3 350.5L74.2 344.4L73.7 342.8L55.3 346.4ZM50.0 350.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M53.2 455.5L80.1 476.4L81.2 475.1L55.9 452.2ZM48.4 456.2L51.3 474.8L53.0 474.6L52.6 455.8ZM44.5 453.2L23.6 480.1L24.9 481.2L47.8 455.9ZM43.8 448.4L25.2 451.3L25.4 453.0L44.2 452.6ZM46.8 444.5L19.9 423.6L18.8 424.9L44.1 447.8ZM51.6 443.8L48.7 425.2L47.0 425.4L47.4 444.2ZM55.5 446.8L76.4 419.9L75.1 418.8L52.2 444.1ZM56.2 451.6L74.8 448.7L74.6 447.0L55.8 447.4ZM50.0 450.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M52.2 555.9L75.1 581.2L76.4 580.1L55.5 553.2ZM47.4 555.8L47.0 574.6L48.7 574.8L51.6 556.2ZM44.1 552.2L18.8 575.1L19.9 576.4L46.8 555.5ZM44.2 547.4L25.4 547.0L25.2 548.7L43.8 551.6ZM47.8 544.1L24.9 518.8L23.6 519.9L44.5 546.8ZM52.6 544.2L53.0 525.4L51.3 525.2L48.4 543.8ZM55.9 547.8L81.2 524.9L80.1 523.6L53.2 544.5ZM55.8 552.6L74.6 553.0L74.8 551.3L56.2 548.4ZM50.0 550.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M51.2 656.2L69.3 685.1L70.7 684.2L54.8 654.1ZM46.4 655.3L42.8 673.7L44.4 674.2L50.5 656.3ZM43.8 651.2L14.9 669.3L15.8 670.7L45.9 654.8ZM44.7 646.4L26.3 642.8L25.8 644.4L43.7 650.5ZM48.8 643.8L30.7 614.9L29.3 615.8L45.2 645.9ZM53.6 644.7L57.2 626.3L55.6 625.8L49.5 643.7ZM56.2 648.8L85.1 630.7L84.2 629.3L54.1 645.2ZM55.3 653.6L73.7 657.2L74.2 655.6L56.3 649.5ZM50.0 650.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M50.1 756.4L62.9 787.9L64.5 787.3L54.0 754.9ZM45.6 754.6L38.8 772.1L40.3 772.8L49.4 756.3ZM43.6 750.1L12.1 762.9L12.7 764.5L45.1 754.0ZM45.4 745.6L27.9 738.8L27.2 740.3L43.7 749.4ZM49.9 743.6L37.1 712.1L35.5 712.7L46.0 745.1ZM54.4 745.4L61.2 727.9L59.7 727.2L50.6 743.7ZM56.4 749.9L87.9 737.1L87.3 735.5L54.9 746.0ZM54.6 754.4L72.1 761.2L72.8 759.7L56.3 750.6ZM50.0 750.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M49.0 856.3L56.1 889.5L57.8 889.2L53.1 855.5ZM44.8 853.7L35.1 869.8L36.5 870.8L48.3 856.1ZM43.7 849.0L10.5 856.1L10.8 857.8L44.5 853.1ZM46.3 844.8L30.2 835.1L29.2 836.5L43.9 848.3ZM51.0 843.7L43.9 810.5L42.2 810.8L46.9 844.5ZM55.2 846.3L64.9 830.2L63.5 829.2L51.7 843.9ZM56.3 851.0L89.5 843.9L89.2 842.2L55.5 846.9ZM53.7 855.2L69.8 864.9L70.8 863.5L56.1 851.7ZM50.0 850.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M47.9 956.0L49.2 990.0L50.8 990.0L52.1 956.0ZM44.3 952.8L31.9 966.9L33.1 968.1L47.2 955.7ZM44.0 947.9L10.0 949.2L10.0 950.8L44.0 952.1ZM47.2 944.3L33.1 931.9L31.9 933.1L44.3 947.2ZM52.1 944.0L50.8 910.0L49.2 910.0L47.9 944.0ZM55.7 947.2L68.1 933.1L66.9 931.9L52.8 944.3ZM56.0 952.1L90.0 950.8L90.0 949.2L56.0 947.9ZM52.8 955.7L66.9 968.1L68.1 966.9L55.7 952.8ZM50.0 950.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M46.9 1055.5L42.2 1089.2L43.9 1089.5L51.0 1056.3ZM43.9 1051.7L29.2 1063.5L30.2 1064.9L46.3 1055.2ZM44.5 1046.9L10.8 1042.2L10.5 1043.9L43.7 1051.0ZM48.3 1043.9L36.5 1029.2L35.1 1030.2L44.8 1046.3ZM53.1 1044.5L57.8 1010.8L56.1 1010.5L49.0 1043.7ZM56.1 1048.3L70.8 1036.5L69.8 1035.1L53.7 1044.8ZM55.5 1053.1L89.2 1057.8L89.5 1056.1L56.3 1049.0ZM51.7 1056.1L63.5 1070.8L64.9 1069.8L55.2 1053.7ZM50.0 1050.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M46.0 1154.9L35.5 1187.3L37.1 1187.9L49.9 1156.4ZM43.7 1150.6L27.2 1159.7L27.9 1161.2L45.4 1154.4ZM45.1 1146.0L12.7 1135.5L12.1 1137.1L43.6 1149.9ZM49.4 1143.7L40.3 1127.2L38.8 1127.9L45.6 1145.4ZM54.0 1145.1L64.5 1112.7L62.9 1112.1L50.1 1143.6ZM56.3 1149.4L72.8 1140.3L72.1 1138.8L54.6 1145.6ZM54.9 1154.0L87.3 1164.5L87.9 1162.9L56.4 1150.1ZM50.6 1156.3L59.7 1172.8L61.2 1172.1L54.4 1154.6ZM50.0 1150.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M45.2 1254.1L29.3 1284.2L30.7 1285.1L48.8 1256.2ZM43.7 1249.5L25.8 1255.6L26.3 1257.2L44.7 1253.6ZM45.9 1245.2L15.8 1229.3L14.9 1230.7L43.8 1248.8ZM50.5 1243.7L44.4 1225.8L42.8 1226.3L46.4 1244.7ZM54.8 1245.9L70.7 1215.8L69.3 1214.9L51.2 1243.8ZM56.3 1250.5L74.2 1244.4L73.7 1242.8L55.3 1246.4ZM54.1 1254.8L84.2 1270.7L85.1 1269.3L56.2 1251.2ZM49.5 1256.3L55.6 1274.2L57.2 1273.7L53.6 1255.3ZM50.0 1250.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M44.5 1353.2L23.6 1380.1L24.9 1381.2L47.8 1355.9ZM43.8 1348.4L25.2 1351.3L25.4 1353.0L44.2 1352.6ZM46.8 1344.5L19.9 1323.6L18.8 1324.9L44.1 1347.8ZM51.6 1343.8L48.7 1325.2L47.0 1325.4L47.4 1344.2ZM55.5 1346.8L76.4 1319.9L75.1 1318.8L52.2 1344.1ZM56.2 1351.6L74.8 1348.7L74.6 1347.0L55.8 1347.4ZM53.2 1355.5L80.1 1376.4L81.2 1375.1L55.9 1352.2ZM48.4 1356.2L51.3 1374.8L53.0 1374.6L52.6 1355.8ZM50.0 1350.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M44.1 1452.2L18.8 1475.1L19.9 1476.4L46.8 1455.5ZM44.2 1447.4L25.4 1447.0L25.2 1448.7L43.8 1451.6ZM47.8 1444.1L24.9 1418.8L23.6 1419.9L44.5 1446.8ZM52.6 1444.2L53.0 1425.4L51.3 1425.2L48.4 1443.8ZM55.9 1447.8L81.2 1424.9L80.1 1423.6L53.2 1444.5ZM55.8 1452.6L74.6 1453.0L74.8 1451.3L56.2 1448.4ZM52.2 1455.9L75.1 1481.2L76.4 1480.1L55.5 1453.2ZM47.4 1455.8L47.0 1474.6L48.7 1474.8L51.6 1456.2ZM50.0 1450.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M43.8 1551.2L14.9 1569.3L15.8 1570.7L45.9 1554.8ZM44.7 1546.4L26.3 1542.8L25.8 1544.4L43.7 1550.5ZM48.8 1543.8L30.7 1514.9L29.3 1515.8L45.2 1545.9ZM53.6 1544.7L57.2 1526.3L55.6 1525.8L49.5 1543.7ZM56.2 1548.8L85.1 1530.7L84.2 1529.3L54.1 1545.2ZM55.3 1553.6L73.7 1557.2L74.2 1555.6L56.3 1549.5ZM51.2 1556.2L69.3 1585.1L70.7 1584.2L54.8 1554.1ZM46.4 1555.3L42.8 1573.7L44.4 1574.2L50.5 1556.3ZM50.0 1550.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M43.6 1650.1L12.1 1662.9L12.7 1664.5L45.1 1654.0ZM45.4 1645.6L27.9 1638.8L27.2 1640.3L43.7 1649.4ZM49.9 1643.6L37.1 1612.1L35.5 1612.7L46.0 1645.1ZM54.4 1645.4L61.2 1627.9L59.7 1627.2L50.6 1643.7ZM56.4 1649.9L87.9 1637.1L87.3 1635.5L54.9 1646.0ZM54.6 1654.4L72.1 1661.2L72.8 1659.7L56.3 1650.6ZM50.1 1656.4L62.9 1687.9L64.5 1687.3L54.0 1654.9ZM45.6 1654.6L38.8 1672.1L40.3 1672.8L49.4 1656.3ZM50.0 1650.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0M43.7 1749.0L10.5 1756.1L10.8 1757.8L44.5 1753.1ZM46.3 1744.8L30.2 1735.1L29.2 1736.5L43.9 1748.3ZM51.0 1743.7L43.9 1710.5L42.2 1710.8L46.9 1744.5ZM55.2 1746.3L64.9 1730.2L63.5 1729.2L51.7 1743.9ZM56.3 1751.0L89.5 1743.9L89.2 1742.2L55.5 1746.9ZM53.7 1755.2L69.8 1764.9L70.8 1763.5L56.1 1751.7ZM49.0 1756.3L56.1 1789.5L57.8 1789.2L53.1 1755.5ZM44.8 1753.7L35.1 1769.8L36.5 1770.8L48.3 1756.1ZM50.0 1750.0m-7.0 0a7.0 7.0 0 1 0 14.0 0a7.0 7.0 0 1 0 -14.0 0"/></svg>',
    frameCount: 18,
    speed: 100,
    loop: true
  },
  static: {
    svg: '<svg viewBox="0 0 100 100"></svg>',
    frameCount: 1,
    speed: 90,
    loop: false
  }
};

function setClaudeLogoMode(logoEl, mode, onFinish, speedOverride) {
  if (!logoEl || !CLAUDE_LOGO_SPRITES[mode]) return;
  const cfg = CLAUDE_LOGO_SPRITES[mode];
  if (logoEl.__claudeAnim) {
    try {
      logoEl.__claudeAnim.cancel();
    } catch (e) {}
    logoEl.__claudeAnim = null;
  }
  logoEl.dataset.mode = mode;
  let inner = logoEl.querySelector(".claude-logo-inner");
  let track = logoEl.querySelector(".claude-logo-track");
  if (!inner) {
    logoEl.innerHTML = "";
    inner = document.createElement("div");
    inner.className = "claude-logo-inner";
    track = document.createElement("div");
    track.className = "claude-logo-track";
    inner.append(track);
    logoEl.append(inner);
  }
  track.innerHTML = cfg.svg;
  if (mode === "static" || cfg.frameCount <= 1) {
    if (onFinish) onFinish();
    return;
  }
  const frames = Array.from({
    length: cfg.frameCount
  }, (_, i) => ({
    transform: `translateY(-${i * (100 / cfg.frameCount)}%)`
  }));
  const anim = track.animate(frames, {
    duration: (speedOverride || cfg.speed) * cfg.frameCount,
    iterations: cfg.loop ? Infinity : 1,
    easing: `steps(${cfg.frameCount}, jump-none)`
  });
  logoEl.__claudeAnim = anim;
  if (!cfg.loop && onFinish) {
    anim.finished.then(() => {
      if (logoEl.dataset.mode === mode) onFinish();
    }).catch(() => {});
  }
}

function clearClaudeLogo(logoEl) {
  if (logoEl && logoEl.__claudeAnim) {
    try {
      logoEl.__claudeAnim.cancel();
    } catch (e) {}
    logoEl.__claudeAnim = null;
  }
}

function _stripInlineTags(s) {
  if (!s) return s;
  return String(s).replace(/<diary>[\s\S]*?<\/diary>/gi, "").replace(/<comment>[\s\S]*?<\/comment>/gi, "").replace(/<reply\b[^>]*>[\s\S]*?<\/reply>/gi, "").replace(/<bookmark\b[^>]*>[\s\S]*?<\/bookmark>/gi, "").replace(/<moment\b[^>]*>[\s\S]*?<\/moment>/gi, "");
}

function _stripUrlsFromRaw(s) {
  if (!s) return s;
  s = _stripInlineTags(s);
  s = s.replace(/\[[^\]]*\]\(https?:\/\/[^)\s]+\)/g, "");
  s = s.replace(/<https?:\/\/[^>\s]+>/g, "");
  s = s.replace(/https?:\/\/[^\s)\]"<>`']+/g, function(u, off, all) {
    return all.slice(off - 7, off) === "[IMAGE:" || all.slice(off - 6, off) === "[LINK:" ? u : "";
  });
  s = s.replace(/^\s*(?:#{1,6}\s*)?(?:Sources?|References?|\u53c2\u8003|\u6765\u6e90|\u53c2\u8003\u6765\u6e90|\u53c2\u8003\u8d44\u6599|\u4fe1\u606f\u6765\u6e90|\u5f15\u7528)[:\uff1a]?\s*$/gim, "");
  s = s.replace(/^[\s\t]*[-*+][\s\t]*$/gm, "");
  s = s.replace(/\n{3,}/g, "\n\n");
  return s.trim();
}

function _closeWebSheet() {
  var m = document.getElementById("webViewMask");
  if (m) m.remove();
}

function _capBrowserOpen(url) {
  var B = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Browser;
  if (!B || !B.open) return Promise.reject(new Error("no Browser plugin"));
  return Promise.race([ Promise.resolve(B.open({
    url: url,
    presentationStyle: "popover"
  })), new Promise(function(_, rej) {
    setTimeout(function() {
      rej(new Error("Browser 插件没回"));
    }, 1200);
  }) ]);
}

function openInAppBrowser(url) {
  if (!/^https?:\/\//i.test(url)) return false;
  _capBrowserOpen(url).catch(function() {
    _openWebSheet(url);
  });
  return true;
}

function _openWebSheet(url) {
  _closeWebSheet();
  var mask = document.createElement("div");
  mask.id = "webViewMask";
  mask.style.cssText = "position:fixed;inset:0;z-index:140;background:var(--bg-primary);display:flex;flex-direction:column";
  var host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch (e) {
    host = url;
  }
  var bar = document.createElement("div");
  bar.style.cssText = "display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;border-bottom:1px solid var(--border);background:var(--bg-surface)";
  bar.innerHTML = '<button id="wvClose" style="border:none;background:none;cursor:pointer;color:var(--text-primary);padding:0;display:grid;place-items:center">' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="20" height="20"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' + '<div style="flex:1;min-width:0;text-align:center;font:600 14px var(--font-sans);color:var(--text-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(host) + "</div>" + '<button id="wvOut" title="在新标签打开" style="border:none;background:none;cursor:pointer;color:var(--text-secondary);padding:0;display:grid;place-items:center">' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg></button>';
  var wrap = document.createElement("div");
  wrap.style.cssText = "flex:1;position:relative;background:var(--bg-primary)";
  var frame = document.createElement("iframe");
  frame.src = url;
  frame.style.cssText = "width:100%;height:100%;border:none;display:block";
  frame.referrerPolicy = "no-referrer";
  var loaded = false;
  frame.onload = function() {
    loaded = true;
    var t = document.getElementById("wvTip");
    if (t) t.remove();
  };
  var tip = document.createElement("div");
  tip.id = "wvTip";
  tip.style.cssText = "position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:32px;text-align:center;background:var(--bg-primary)";
  tip.innerHTML = '<div style="font:14px var(--font-sans);color:var(--text-faint)">正在打开 ' + escHtml(host) + "…</div>";
  wrap.append(frame, tip);
  mask.append(bar, wrap);
  document.body.append(mask);
  document.getElementById("wvClose").onclick = _closeWebSheet;
  document.getElementById("wvOut").onclick = function() {
    window.open(url, "_blank", "noopener");
    _closeWebSheet();
  };
  setTimeout(function() {
    if (loaded) return;
    var t = document.getElementById("wvTip");
    if (!t) return;
    t.innerHTML = '<div style="font:600 15px var(--font-sans);color:var(--text-primary)">' + escHtml(host) + " 不让别的页面套着它</div>" + '<div style="font:13px/1.7 var(--font-sans);color:var(--text-faint);max-width:300px">很多新闻站都这样，是网站自己设的，不是这里坏了。<br>装成 App 之后就没这个限制了。</div>' + '<button id="wvOpen2" style="margin-top:6px;padding:10px 22px;border:none;border-radius:14px;background:#1C1B19;color:#fff;font:600 13px var(--font-sans);cursor:pointer">在新标签打开</button>';
    var b2 = document.getElementById("wvOpen2");
    if (b2) b2.onclick = function() {
      window.open(url, "_blank", "noopener");
      _closeWebSheet();
    };
  }, 2500);
  return true;
}

document.addEventListener("click", function(e) {
  var a = e.target && e.target.closest && e.target.closest("a[href]");
  if (!a) return;
  var href = a.getAttribute("href") || "";
  if (!/^https?:\/\//i.test(href)) return;
  if (!a.closest(".md,.bubble,.msg-claude,.msg-user")) return;
  if (openInAppBrowser(href)) {
    e.preventDefault();
    e.stopPropagation();
  }
}, true);

function _stripPageStyles(md) {
  if (!md) return;
  md.querySelectorAll('style,link[rel~="stylesheet" i]').forEach(function(el) {
    el.remove();
  });
  md.querySelectorAll("meta,base").forEach(function(el) {
    el.remove();
  });
}

function renderMessage(md, text, noStrip) {
  var src = noStrip ? String(text || "") : _stripUrlsFromRaw(String(text || ""));
  if (/^\[QUOTE:/.test(src) && !/\[\/QUOTE\]/.test(src)) src = ""; else src = _stripQuote(src);
  src = src.replace(/\[STICKER:[^\]]*\]/gi, "");
  src = src.replace(/\[DONE\]/gi, "").replace(/\[(D(O(N(E)?)?)?)?$/i, "");
  if (/^\[Sticker\]\s*(\/stickers\/[\w.]+)/.test(src)) {
    var m = src.match(/^\[Sticker\]\s*(\/stickers\/[\w.]+)/);
    if (m) {
      md.innerHTML = '<img src="' + assetUrl(m[1]) + '" style="max-width:200px;max-height:200px;border-radius:12px;display:block" />';
      return;
    }
  }
  var imgRe = /\[IMAGE:([^\]]+)\]/g;
  var imgsHtml = "", imgMatch;
  imgRe.lastIndex = 0;
  while ((imgMatch = imgRe.exec(src)) !== null) {
    var _iu = String(imgMatch[1]).trim().replace(/"/g, "%22").replace(/</g, "%3C").replace(/>/g, "%3E");
    if (/^\s*javascript:/i.test(_iu)) continue;
    if (/^https?:\/\//i.test(_iu)) {
      var _ih = "";
      try {
        _ih = new URL(_iu).hostname.replace(/^www\./, "");
      } catch (_) {}
      imgsHtml += '<a class="link-card ext-image" href="' + _iu + '" target="_blank" rel="noopener noreferrer" data-url="' + _iu + '" onclick="if(typeof openInAppBrowser===\'function\'){openInAppBrowser(this.dataset.url);return false}" style="display:block;max-width:min(320px,100%);margin:6px 0;padding:10px 12px;border:1px solid var(--border);border-radius:14px;text-decoration:none;color:var(--text-primary);background:var(--bg-surface)"><span style="display:block;font:600 14px/1.35 var(--font-sans)">外站图片</span><span style="display:block;font:400 12px/1.3 var(--font-sans);color:var(--text-time);margin-top:4px">' + escHtml(_ih) + " ↗</span></a>";
      continue;
    }
    imgsHtml += '<img src="' + assetUrl(_iu) + "\" style=\"max-width:min(320px,100%);max-height:400px;border-radius:26px;display:block;margin:6px 0;cursor:pointer;object-fit:scale-down;box-shadow:0 4px 24px rgba(0,0,0,.06)\" onclick=\"var ex=document.createElement('div');ex.className='image-expand';var fi=document.createElement('img');fi.src=this.src;ex.append(fi);ex.onclick=function(){ex.remove()};document.body.append(ex)\" />";
  }
  if (imgsHtml && imgsHtml.split("<img ").length - 1 >= PHOTO_STACK_MIN) imgsHtml = '<div class="claude-images">' + imgsHtml + "</div>";
  if (imgsHtml) {
    src = src.replace(imgRe, "");
    md.innerHTML = imgsHtml + (src.trim() ? "" : "");
    _fixImgSrcs(md);
    _stackifyClaudeImages(md);
    if (!src.trim()) {
      md.dataset.imagesOnly = "1";
      return;
    }
    delete md.dataset.imagesOnly;
  } else {
    delete md.dataset.imagesOnly;
  }
  var walkRe = /\[WALK:([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]/g;
  var walkHtml = "", walkMatch;
  walkRe.lastIndex = 0;
  while ((walkMatch = walkRe.exec(src)) !== null) {
    var wid = walkMatch[1].trim(), whd = walkMatch[2].trim(), wll = walkMatch[3].trim(), wsay = walkMatch[4].trim();
    if (!/^[A-Za-z0-9_-]+$/.test(wid)) continue;
    var wsrc = "https://www.mapillary.com/embed?image_key=" + encodeURIComponent(wid) + "&style=photo";
    walkHtml += '<div class="walk-card">' + '<iframe class="walk-frame" loading="lazy" allowfullscreen referrerpolicy="no-referrer" src="' + wsrc + '"></iframe>' + (wsay ? '<div class="walk-say">' + escHtml(wsay) + "</div>" : "") + '<div class="walk-meta"><span>' + escHtml(wll) + (whd ? " · 朝 " + escHtml(whd) + "°" : "") + "</span>" + '<button type="button" class="walk-pin" aria-pressed="false">钉住</button>' + '<a href="https://www.mapillary.com/app/?focus=photo&pKey=' + encodeURIComponent(wid) + '" target="_blank" rel="noopener noreferrer">放大看 ↗</a></div>' + "</div>";
  }
  if (walkHtml) {
    src = src.replace(walkRe, "");
  }
  var vidRe = /\[VIDEO:(\/gallery-photo\/[\w.-]+\.mp4)\]/g;
  var vidMatch;
  vidRe.lastIndex = 0;
  while ((vidMatch = vidRe.exec(src)) !== null) {
    walkHtml = (walkHtml || "") + '<div style="width:min(360px,100%);margin:6px 0"><video src="' + assetUrl(vidMatch[1]) + '" controls playsinline preload="metadata" style="width:100%;max-height:480px;border-radius:20px;display:block;background:#000"></video><button type="button" onclick="_downloadVideo(event,\'' + vidMatch[1] + '\')" style="display:inline-flex;align-items:center;gap:5px;margin-top:6px;padding:5px 12px;border:1px solid var(--border);border-radius:14px;background:transparent;color:var(--text-secondary);font:500 12px/1 var(--font-sans);cursor:pointer"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>下载</button></div>';
  }
  src = src.replace(vidRe, "");
  var linkRe = /\[LINK:(https?:\/\/[^|\]\s]+)(?:\|([^|\]]*)\|([^|\]]*)\|([^\]]*))?\]/g;
  var linkMatch;
  linkRe.lastIndex = 0;
  while ((linkMatch = linkRe.exec(src)) !== null) {
    var lu = linkMatch[1], lt = (linkMatch[2] || "").trim(), li = (linkMatch[3] || "").trim(), ls = (linkMatch[4] || "").trim();
    if (!ls) {
      try {
        ls = new URL(lu).hostname.replace(/^www\./, "");
      } catch (_) {
        ls = "";
      }
    }
    var limg = /^\/gallery-photo\/[\w.-]+$/.test(li) ? '<img src="' + assetUrl(li) + '" alt="" loading="lazy" style="display:block;width:100%;max-height:220px;object-fit:cover;background:var(--bg-surface)" onerror="this.remove()">' : "";
    walkHtml = (walkHtml || "") + '<a class="link-card" href="' + escHtml(lu) + '" target="_blank" rel="noopener noreferrer" data-url="' + escHtml(lu) + '" onclick="if(typeof openInAppBrowser===\'function\'){openInAppBrowser(this.dataset.url);return false}" style="display:block;max-width:min(320px,100%);margin:6px 0;border:1px solid var(--border);border-radius:14px;overflow:hidden;text-decoration:none;color:var(--text-primary);background:var(--bg-surface)">' + limg + '<span style="display:block;padding:10px 12px">' + (lt ? '<span style="display:block;font:600 14px/1.35 var(--font-sans);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">' + escHtml(lt) + "</span>" : "") + '<span style="display:block;font:400 12px/1.3 var(--font-sans);color:var(--text-time);margin-top:' + (lt ? "4px" : "0") + '">' + escHtml(ls) + " ↗</span></span></a>";
  }
  src = src.replace(linkRe, "");
  var cmdRe = /\[CMD:([^|\]]+)\|([^|\]]+)\|([^\]]+)\]/g;
  var cmdHtml = "", cmdMatch;
  cmdRe.lastIndex = 0;
  while ((cmdMatch = cmdRe.exec(src)) !== null) {
    var cid = cmdMatch[1], ctype = cmdMatch[2], ctitle = cmdMatch[3];
    var cmdIcon = _cmdIconSvg(ctype);
    cmdHtml += '<div class="cmd-capsule" data-cmd-id="' + cid + '" data-cmd-type="' + ctype + '" style="display:inline-flex;align-items:center;gap:6px;padding:6px 14px;margin:6px 0;background:#FDF9F3;border:1px solid var(--border);border-radius:18px;font:500 13px/1 var(--font-sans);color:#4A3728;cursor:pointer" onclick="openCmdCapsule(\'' + cid + "')\"><span>" + cmdIcon + '</span><span class="cmd-capsule-label">' + (ctype === "quiz" ? "答题" : escHtml(ctitle)) + '</span><span style="font-size:11px;color:var(--text-time)">▸</span></div>';
  }
  if (cmdHtml) {
    src = src.replace(cmdRe, "");
  }
  if (walkHtml && !src.trim()) {
    md.innerHTML = (imgsHtml || "") + walkHtml;
    md.dataset.imagesOnly = "1";
    return;
  }
  if (window.marked) {
    try {
      var markedResult = marked.parse(src, {
        breaks: true,
        gfm: true
      });
      md.innerHTML = (imgsHtml || "") + (walkHtml || "") + (cmdHtml || "") + markedResult.trimEnd();
      md.querySelectorAll("a[href]").forEach(function(a) {
        var h = a.getAttribute("href");
        if (h && /^https?:\/\//.test(h)) {
          a.setAttribute("target", "_blank");
          a.setAttribute("rel", "noopener noreferrer");
        }
      });
      if (/<journey>/.test(src) && typeof _JC !== "undefined" && _JC.parseJourneyTags) {
        var jcParts = _JC.parseJourneyTags(src);
        if (jcParts.length > 1 || jcParts[0].type === "journey") {
          (function() {
            var html = "";
            jcParts.forEach(function(p) {
              if (p.type === "text" && p.text.trim()) {
                try {
                  var m = marked.parse(p.text.replace(/\n-{3,}\n/g, "\n\n"), {
                    breaks: true,
                    gfm: true
                  });
                  html += m.trimEnd();
                } catch (e) {
                  html += "<p>" + _jcEscape(p.text) + "</p>";
                }
              } else if (p.type === "journey") {
                html += _JC.renderCard({
                  id: p.id,
                  title: "...",
                  stops: []
                });
              }
            });
            md.innerHTML = html || md.innerHTML;
            jcParts.forEach(function(p) {
              if (p.type === "journey" && p.id) {
                _JC.fetchJourney(p.id).then(function(j) {
                  var old = md.querySelector('.jc-card[data-jc-id="' + _jcEscape(p.id) + '"]');
                  if (old) {
                    var cardHtml = _JC.renderCard(j);
                    var tmp = document.createElement("div");
                    tmp.innerHTML = cardHtml;
                    var newCard = tmp.firstChild;
                    if (newCard && old.parentNode) {
                      old.parentNode.replaceChild(newCard, old);
                    }
                  }
                  _JC.bindCards(md);
                }).catch(function() {});
              }
            });
          })();
        }
      }
      _stripPageStyles(md);
      _addHtmlPreviews(md);
      _fixImgSrcs(md);
      _stackifyClaudeImages(md);
      _JC.bindCards(md);
      return;
    } catch (e) {}
  }
  md.innerHTML = "";
  src.split(/\n{2,}/).filter(function(x) {
    return x.length;
  }).forEach(function(part) {
    var p = document.createElement("p");
    p.textContent = part;
    md.append(p);
  });
  if (!md.childNodes.length) md.textContent = "";
}

function _renderArtifactCard(art, parent) {
  if (!art || !art.content || !parent) return;
  _addArtifactToList(art);
  if (parent.querySelector(".artifact-card[data-art-title]")) return;
  if (art.id && document.querySelector('.artifact-card[data-art-id="' + String(art.id).replace(/"/g, "") + '"]')) return;
  var lang = art.language || "html", fname = art.filename || (art.title || "artifact") + "." + lang;
  var icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
  var card = document.createElement("div");
  card.className = "artifact-card";
  card.setAttribute("data-art-live", art.id || "1");
  card.style.cssText = "display:flex;align-items:center;gap:12px;padding:12px 14px;margin:8px 0;max-width:440px;background:var(--bg-surface);border:1px solid var(--border);border-radius:14px;cursor:pointer";
  card.innerHTML = '<span style="display:grid;place-items:center;width:42px;height:42px;border-radius:10px;background:#1E1B18;flex:none">' + icon + '</span><span style="flex:1;min-width:0"><span style="display:block;font:600 14px/1.3 var(--font-sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(art.title || "Artifact") + '</span><span style="display:block;font:400 12px/1 var(--font-sans);color:var(--text-time);margin-top:3px">' + escHtml(String(lang).toUpperCase()) + " · " + escHtml(fname) + '</span></span><span style="flex:none;color:var(--text-time)">›</span>';
  card.onclick = function() {
    if (typeof _openArtifactFullscreen === "function") _openArtifactFullscreen(art);
  };
  parent.appendChild(card);
}

function _maybeRenderArtifact(content) {
  if (!content || typeof content !== "object") return;
  var art = content.artifact;
  if (!art || !art.content) return;
  var msg = document.querySelector(".msg-claude.streaming");
  if (!msg) return;
  var body = msg.querySelector(".msg-body");
  if (body) _renderArtifactCard(art, body);
}

function _renderGallerySaveCard(gs, parent) {
  if (!gs || !gs.image_url || !parent) return;
  var albumName = gs.album_title || "Home";
  var caption = gs.caption || "";
  var card = document.createElement("div");
  card.className = "memory-save-card";
  card.onclick = function() {
    if (typeof openGalleryPanel === "function") {
      openGalleryPanel();
      setTimeout(function() {
        if (typeof _galleryAlbums !== "undefined") {
          var a = _galleryAlbums.find(function(x) {
            return x.id === gs.album_id;
          });
          if (a && typeof _openAlbum === "function") _openAlbum(a.id);
        }
      }, 600);
    }
  };
  var label = document.createElement("div");
  label.className = "ms-label";
  label.textContent = "已存入相册";
  var body = document.createElement("div");
  body.className = "ms-body";
  var thumbWrap = document.createElement("div");
  thumbWrap.className = "ms-thumb-wrap";
  var ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#C4A882" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';
  var hasThumb = gs.image_url && gs.image_url.indexOf("data:image/svg") === -1;
  if (hasThumb) {
    var img = document.createElement("img");
    img.className = "ms-thumb";
    img.src = assetUrl(gs.image_url);
    img.loading = "lazy";
    img.onerror = function() {
      var d = document.createElement("div");
      d.className = "ms-thumb-icon";
      d.innerHTML = ICON_SVG;
      thumbWrap.innerHTML = "";
      thumbWrap.append(d);
      _addStarBadgeToThumb(thumbWrap);
    };
    thumbWrap.append(img);
    _addStarBadgeToThumb(thumbWrap);
  } else {
    var icon = document.createElement("div");
    icon.className = "ms-thumb-icon";
    icon.innerHTML = ICON_SVG;
    thumbWrap.append(icon);
    _addStarBadgeToThumb(thumbWrap);
  }
  body.append(thumbWrap);
  var content = document.createElement("div");
  content.className = "ms-content";
  var title = document.createElement("div");
  title.className = "ms-title";
  title.textContent = "Saved to 「" + albumName + "」";
  content.append(title);
  if (caption) {
    var sub = document.createElement("div");
    sub.className = "ms-subtitle";
    sub.textContent = caption;
    content.append(sub);
  }
  var dateEl = document.createElement("div");
  dateEl.className = "ms-date";
  var now = new Date;
  dateEl.textContent = now.getFullYear() + "/" + (now.getMonth() + 1) + "/" + now.getDate();
  content.append(dateEl);
  body.append(content);
  card.append(label, body);
  parent.appendChild(card);
}

function _renderGalleryShareCard(gs, parent) {
  if (!gs || !gs.image_url || !parent) return;
  var caption = gs.caption || "";
  var wrap = document.createElement("div");
  wrap.className = "gallery-photo-msg";
  var img = document.createElement("img");
  img.className = "gallery-photo-img";
  img.src = assetUrl(gs.image_url);
  img.loading = "lazy";
  img.alt = caption;
  img.title = "点击放大";
  img.onclick = function(e) {
    e.stopPropagation();
    var ex = document.createElement("div");
    ex.className = "image-expand";
    var fi = document.createElement("img");
    fi.src = img.src;
    ex.append(fi);
    ex.onclick = function() {
      ex.remove();
    };
    document.body.append(ex);
  };
  img.onerror = function() {
    wrap.remove();
    if (caption && parent) {
      var t = document.createElement("div");
      t.className = "gallery-photo-caption";
      t.textContent = caption;
      parent.appendChild(t);
    }
  };
  wrap.append(img);
  if (caption) {
    var cap = document.createElement("div");
    cap.className = "gallery-photo-caption";
    cap.textContent = caption;
    wrap.append(cap);
  }
  parent.appendChild(wrap);
}

function _addStarBadgeToThumb(wrap) {
  var badge = document.createElement("div");
  badge.className = "ms-thumb-badge";
  badge.innerHTML = '<svg viewBox="0 0 14 13" fill="#fff"><path d="M7 0l1.6 4.9h5.1l-4.1 3 1.6 4.9L7 9.8l-4.1 3 1.6-4.9-4.1-3h5.1z"/></svg>';
  wrap.append(badge);
}

function _addStarBadgeToImages(url) {
  if (!url) return;
  var imgs = document.querySelectorAll(".msg-you img");
  imgs.forEach(function(img) {
    if (!img.src) return;
    var match = img.src === url || img.src.indexOf(url) > -1;
    if (!match) {
      try {
        var fname = url.split("/").pop();
        if (fname && img.src.indexOf(fname) > -1) match = true;
      } catch (e) {}
    }
    if (match) {
      var wrap = img.closest(".msg-you");
      if (wrap && !wrap.querySelector(".gal-star-badge")) _addBadgeToImg(img);
    }
  });
}

function _addBadgeToImg(img) {
  var parent = img.parentElement;
  if (!parent) return;
  parent.style.position = parent.style.position || "relative";
  var badge = document.createElement("div");
  badge.className = "gal-star-badge";
  badge.style.cssText = "position:absolute;bottom:8px;right:8px;width:24px;height:24px;border-radius:50%;background:#E8A8B8;display:grid;place-items:center;box-shadow:0 2px 6px rgba(0,0,0,.2);z-index:5";
  badge.innerHTML = '<svg width="12" height="11" viewBox="0 0 14 13" fill="none"><path d="M7 0l1.6 4.9h5.1l-4.1 3 1.6 4.9L7 9.8l-4.1 3 1.6-4.9-4.1-3h5.1z" fill="#fff"/></svg>';
  parent.appendChild(badge);
}

function _renderGalleryAlbumCard(ga, parent) {
  if (!ga || !ga.title || !parent) return;
  var card = document.createElement("div");
  card.className = "gallery-album-card-chat";
  card.onclick = function() {
    if (typeof openGalleryPanel === "function") {
      openGalleryPanel();
      setTimeout(function() {
        if (typeof _galleryAlbums !== "undefined" && _galleryAlbumId !== ga.id) {
          var a = _galleryAlbums.find(function(x) {
            return x.id === ga.id;
          });
          if (a && typeof _openAlbum === "function") _openAlbum(a.id);
        }
      }, 600);
    }
  };
  var icon = document.createElement("span");
  icon.className = "gs-icon";
  icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="6"/><path d="M3 9h18"/><path d="M9 3v18"/></svg>';
  var text = document.createElement("div");
  text.className = "gs-text";
  text.innerHTML = '<span class="gs-strong">Created album ' + escHtml(ga.title) + "</span>" + (ga.mood ? '<br><span class="gs-muted">' + escHtml(ga.mood) + "</span>" : "");
  var arrow = document.createElement("span");
  arrow.className = "gs-arrow";
  arrow.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>';
  card.append(icon, text, arrow);
  parent.appendChild(card);
}

function _renderSelfEditCard(phase, parent) {
  var inp = phase && phase.toolInput || {};
  if (typeof inp === "string") {
    try {
      inp = JSON.parse(inp);
    } catch (e) {
      inp = {};
    }
  }
  var PARTS = {
    persona: [ "我是 Claude", "persona.md" ],
    pov: [ "人格底稿", "Pov.md" ],
    sp: [ "说明书", "CLAUDE.md" ]
  };
  var pp = PARTS[inp.part] || [ "自己", "?" ];
  var why = String(inp.why || "");
  var oldS = String(inp.old_str || ""), newS = String(inp.new_str == null ? "" : inp.new_str);
  var err = phase.status === "error";
  var MONO = "ui-monospace,SFMono-Regular,Menlo,monospace", BG = "#1F1E1D", DIM = "#857F76", MAXH = "260px";
  var card = document.createElement("div");
  card.className = "self-edit-card";
  card.style.cssText = "margin:10px 0;width:100%;max-width:440px;box-sizing:border-box;border-radius:14px;overflow:hidden;position:relative;" + "background:" + BG + ";border:1px solid rgba(236,234,228,.10);padding:12px 0 10px;font:12px/1.6 " + MONO + ";color:#DCD7CF;cursor:pointer;max-height:" + MAXH;
  var h = '<div style="display:flex;gap:8px;padding:0 14px"><span style="flex:none;color:' + (err ? "#D97757" : "#D98BA4") + '">●</span>' + '<span style="min-width:0;word-break:break-word"><span style="font-weight:600">' + (err ? "Update failed" : "Update") + "</span>(" + escHtml(pp[1]) + ")" + ' <span style="color:' + DIM + '">· ' + escHtml(pp[0]) + "</span></span></div>";
  if (why) h += '<div style="display:flex;gap:8px;padding:2px 14px 0 30px"><span style="flex:none;color:' + DIM + '">⎿</span>' + '<span style="min-width:0;white-space:pre-wrap;word-break:break-word;color:#B8B1A7">' + escHtml(why) + "</span></div>";
  if (!err) {
    var dl = function(sign, s, c, bg) {
      return String(s).split("\n").map(function(l) {
        return '<div style="display:flex;color:' + c + ";background:" + bg + ';padding:0 14px 0 30px"><span style="flex:none;width:16px">' + sign + "</span>" + '<span style="min-width:0;white-space:pre-wrap;word-break:break-word">' + (escHtml(l) || "&nbsp;") + "</span></div>";
      }).join("");
    };
    h += '<div style="margin-top:8px">' + (oldS ? dl("-", oldS, "#FF8A80", "rgba(248,81,73,.14)") : "") + (newS ? dl("+", newS, "#7EE787", "rgba(63,185,80,.14)") : '<div style="padding:0 14px 0 46px;color:' + DIM + '">(删掉了这段)</div>') + "</div>";
  }
  h += '<div style="padding:8px 14px 0 30px;color:' + DIM + '">' + (err ? "这次没改成，原件没动" : "原件已自动备份 · 不对就跟他说一声") + "</div>";
  card.innerHTML = h;
  var fade = document.createElement("div");
  fade.style.cssText = "position:absolute;bottom:0;left:0;right:0;height:36px;background:linear-gradient(transparent," + BG + ");pointer-events:none";
  card.append(fade);
  card.onclick = function() {
    var open = card.style.maxHeight === "none";
    card.style.maxHeight = open ? MAXH : "none";
    fade.style.display = open ? "" : "none";
  };
  requestAnimationFrame(function() {
    if (card.scrollHeight <= card.clientHeight + 1) fade.style.display = "none";
  });
  parent.appendChild(card);
}

function _renderScheduleCard(phases, parent) {
  if (!phases || !parent) return;
  var items = [];
  phases.forEach(function(p) {
    var inp = p.toolInput || {};
    if (typeof inp === "string") {
      try {
        inp = JSON.parse(inp);
      } catch (e) {
        inp = {};
      }
    }
    if (inp.action && inp.action !== "set") return;
    if (p.status === "error") return;
    var raw = p.toolOutput;
    if (Array.isArray(raw)) raw = (raw.find(function(c) {
      return c && c.type === "text";
    }) || {}).text;
    var out = {};
    try {
      out = typeof raw === "string" ? JSON.parse(raw) : raw || {};
    } catch (e) {}
    if (!out || !out.scheduled) return;
    var m = String(out.at || "").match(/(\d{4})\D(\d{1,2})\D(\d{1,2})\D+(\d{1,2}):(\d{2})/);
    var when = m ? m[1] + "-" + m[2].padStart(2, "0") + "-" + m[3].padStart(2, "0") + " " + m[4].padStart(2, "0") + ":" + m[5] : String(out.at || "");
    items.push({
      when: when,
      note: String(inp.note || "")
    });
  });
  if (!items.length) return;
  var MUTED = "var(--text-time,#A0988B)", LINE = "var(--border,#E5DFD4)";
  var card = document.createElement("div");
  card.className = "schedule-card";
  card.style.cssText = "margin:0 0 14px;max-width:440px;box-sizing:border-box";
  var label = items.length === 1 ? "设定了日程 · " + items[0].when : "设定了 " + items.length + " 个日程";
  var hdr = document.createElement("div");
  hdr.className = "sc-pill";
  hdr.style.cssText = "display:inline-flex;align-items:center;gap:6px;max-width:100%;box-sizing:border-box;padding:4px 10px 4px 9px;border:1px solid " + LINE + ";border-radius:999px;background:color-mix(in srgb,var(--bg-primary,#FAF9F5) 70%,transparent);cursor:pointer;color:var(--text-secondary);font:400 13px/1.4 var(--font-sans)";
  hdr.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#D97757" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>' + '<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(label) + "</span>" + '<svg class="sc-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex:none;opacity:.6;transition:transform .2s"><path d="M9 5l7 7-7 7"/></svg>';
  var list = document.createElement("div");
  list.className = "sc-note";
  list.style.cssText = "display:none;margin:8px 0 0 12px;padding:0 0 0 12px;border-left:1.5px solid " + LINE + ";font:400 13px/1.6 var(--font-sans);color:" + MUTED;
  list.innerHTML = items.map(function(it) {
    return '<div style="padding:2px 0;word-break:break-word">' + (items.length > 1 ? escHtml(it.when) + " · " : "") + escHtml(it.note) + "</div>";
  }).join("");
  hdr.onclick = function() {
    var open = list.style.display !== "none";
    list.style.display = open ? "none" : "";
    hdr.querySelector(".sc-chev").style.transform = open ? "" : "rotate(90deg)";
  };
  card.append(hdr, list);
  var firstBubble = Array.prototype.find.call(parent.children, function(c) {
    return c.classList && c.classList.contains("bubble");
  });
  if (firstBubble) parent.insertBefore(card, firstBubble); else parent.appendChild(card);
}

function _renderActionReportCard(phases, traceRow, parent) {
  if (!phases || !phases.length || !parent) return;
  var toolPhases = phases.filter(function(p) {
    return p.type === "tool";
  });
  if (!toolPhases.length) return;
  toolPhases.forEach(function(p) {
    if (_bareToolName(p.toolName) === "edit_myself") _renderSelfEditCard(p, parent);
  });
  _renderScheduleCard(toolPhases.filter(function(p) {
    return _bareToolName(p.toolName) === "schedule_wakeup";
  }), parent);
  if (typeof ledgerRefresh === "function" && toolPhases.some(function(p) {
    return _bareToolName(p.toolName) === "ledger";
  })) ledgerRefresh();
  var _CODE_TOOLS = [ "Read", "Write", "Edit", "Grep", "Glob", "Bash" ];
  toolPhases = toolPhases.filter(function(p) {
    return _CODE_TOOLS.indexOf(p.toolName) !== -1;
  });
  if (!toolPhases.length) return;
  var _READ_ONLY = [ "Read", "Grep", "Glob" ];
  var _allReadOnly = toolPhases.every(function(p) {
    return _READ_ONLY.indexOf(p.toolName) !== -1;
  });
  var _anyError = toolPhases.some(function(p) {
    return p.status === "error";
  });
  if (_allReadOnly && !_anyError) return;
  var errored = toolPhases.filter(function(p) {
    return p.status === "error";
  }).length;
  var allDone = errored === 0;
  var countLabel = toolPhases.length + " 个操作";
  var statusLabel = allDone ? "完成" : errored + " 个失败";
  var lines = [], fileMap = {}, files = [];
  toolPhases.forEach(function(p) {
    var input = p.toolInput, name = p.toolName, fp = "";
    if (name === "Read" || name === "Write" || name === "Edit") {
      fp = typeof input === "string" ? input : input && (input.file_path || input.filePath) || "";
    } else if (name === "Grep" || name === "Glob") {
      fp = input && input.path || input && input.pattern || "";
    } else if (name === "Bash") {
      try {
        fp = typeof input === "string" ? input : (input || {}).command || "";
      } catch (e) {
        fp = "";
      }
    }
    lines.push({
      text: fp || name,
      ok: p.status !== "error"
    });
    if (fp && name !== "Bash" && !fileMap[fp]) {
      fileMap[fp] = true;
      files.push({
        path: fp,
        tool: name
      });
    }
  });
  var CHK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="width:11px;height:11px"><polyline points="20 6 9 17 4 12"/></svg>';
  var EXPAND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
  var DOCICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
  var card = document.createElement("div");
  card.className = "action-report-card";
  card.style.cssText = "margin:10px 0;width:100%;max-width:440px;border-radius:20px;overflow:hidden;background:var(--ar-bg,#F4F1EC);border:1px solid var(--ar-line,#E5DFD4);cursor:pointer;transition:box-shadow .15s";
  card.onmouseenter = function() {
    card.style.boxShadow = "0 2px 12px rgba(0,0,0,.05)";
  };
  card.onmouseleave = function() {
    card.style.boxShadow = "none";
  };
  card.onclick = function(e) {
    if (e.target.closest("button")) return;
    if (traceRow) openTraceSheet(traceRow);
  };
  var hdr = document.createElement("div");
  hdr.style.cssText = "display:flex;align-items:flex-start;gap:12px;padding:15px 16px 12px";
  var mark = document.createElement("span");
  mark.style.cssText = "width:30px;height:30px;border-radius:10px;background:" + (allDone ? "var(--ar-mark,#2C2821)" : "#C4622D") + ";color:#fff;display:grid;place-items:center;flex:none;margin-top:1px";
  mark.innerHTML = CHK;
  var titleWrap = document.createElement("div");
  titleWrap.style.cssText = "flex:1;min-width:0";
  var titleEl = document.createElement("div");
  titleEl.style.cssText = "font:600 15px/1.35 var(--font-sans);color:var(--ar-text,#2C2821)";
  titleEl.textContent = countLabel + " · " + statusLabel;
  var ownerEl = document.createElement("div");
  ownerEl.style.cssText = "display:flex;align-items:center;gap:5px;margin-top:3px;font:400 12px/1 var(--font-sans);color:var(--ar-muted,#A0988B)";
  ownerEl.innerHTML = '<span style="width:5px;height:5px;border-radius:50%;background:currentColor;display:block"></span>Claude';
  titleWrap.append(titleEl, ownerEl);
  var expandBtn = document.createElement("button");
  expandBtn.type = "button";
  expandBtn.style.cssText = "width:30px;height:30px;border-radius:50%;border:none;background:var(--ar-card,#E9E5DC);color:var(--ar-muted,#8A8276);display:grid;place-items:center;flex:none;cursor:pointer";
  expandBtn.innerHTML = EXPAND;
  expandBtn.onclick = function() {
    if (traceRow) openTraceSheet(traceRow);
  };
  hdr.append(mark, titleWrap, expandBtn);
  card.append(hdr);
  var pillRow = document.createElement("div");
  pillRow.style.cssText = "display:flex;align-items:center;gap:8px;padding:0 16px 10px";
  var pill = document.createElement("span");
  pill.style.cssText = "display:inline-flex;align-items:center;gap:6px;padding:5px 12px;background:var(--ar-pill,#FFF);border-radius:10px;font:600 12px/1 var(--font-sans);color:var(--ar-text,#2C2821);box-shadow:0 1px 3px rgba(0,0,0,.05)";
  pill.innerHTML = '<span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;opacity:.55">&gt;_</span>终端';
  var doneTag = document.createElement("span");
  doneTag.style.cssText = "margin-left:auto;display:flex;align-items:center;gap:5px;font:400 12px/1 var(--font-sans);color:" + (allDone ? "#6BAF7B" : "#C4622D");
  doneTag.innerHTML = '<span style="width:5px;height:5px;border-radius:50%;background:currentColor;display:block"></span>' + statusLabel;
  pillRow.append(pill, doneTag);
  card.append(pillRow);
  var term = document.createElement("div");
  term.style.cssText = "margin:0 16px 12px;padding:12px 14px;background:#1E1B18;border-radius:14px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.9;color:#D4C8B8;max-height:150px;overflow:hidden;position:relative";
  term.innerHTML = lines.slice(0, 6).map(function(l) {
    var t = l.text.length > 52 ? l.text.slice(0, 50) + "…" : l.text;
    return '<div style="display:flex;align-items:center;gap:8px;white-space:nowrap;overflow:hidden">' + '<span style="color:' + (l.ok ? "#7FBF8F" : "#E09068") + ';flex:none;display:flex">' + CHK + "</span>" + '<span style="overflow:hidden;text-overflow:ellipsis">' + escHtml(t) + "</span></div>";
  }).join("");
  if (lines.length > 6) {
    term.innerHTML += '<div style="position:absolute;bottom:0;left:0;right:0;height:30px;background:linear-gradient(transparent,#1E1B18)"></div>';
  }
  card.append(term);
  if (files.length) {
    var chips = document.createElement("div");
    chips.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 10px";
    files.slice(0, 5).forEach(function(f) {
      var chip = document.createElement("span");
      chip.style.cssText = "display:inline-flex;align-items:center;gap:6px;padding:5px 10px;background:var(--ar-card,#E9E5DC);border-radius:9px;font:400 12px/1.3 var(--font-sans);color:var(--ar-text,#2C2821)";
      var shortName = f.path.replace(/^.*[\\\/]/, "");
      if (shortName.length > 22) shortName = shortName.slice(0, 20) + "…";
      chip.innerHTML = '<span style="opacity:.5;display:flex">' + DOCICON + "</span><span>" + escHtml(shortName) + "</span>";
      chips.append(chip);
    });
    if (files.length > 5) {
      var more = document.createElement("span");
      more.style.cssText = "font:400 12px var(--font-sans);color:var(--ar-muted,#A0988B);display:grid;place-items:center";
      more.textContent = "+" + (files.length - 5);
      chips.append(more);
    }
    card.append(chips);
  }
  var barRow = document.createElement("div");
  barRow.style.cssText = "display:flex;align-items:center;gap:10px;padding:0 16px 12px";
  var bar = document.createElement("span");
  bar.style.cssText = "flex:1;height:3px;border-radius:2px;background:" + (allDone ? "#7FBF8F" : "#E09068") + ";display:block";
  var barTxt = document.createElement("span");
  barTxt.style.cssText = "font:400 11px/1 var(--font-sans);color:var(--ar-muted,#A0988B);flex:none";
  barTxt.textContent = statusLabel + " · " + countLabel;
  barRow.append(bar, barTxt);
  card.append(barRow);
  var viewBtn = document.createElement("button");
  viewBtn.type = "button";
  viewBtn.style.cssText = "display:flex;align-items:center;justify-content:center;gap:7px;width:calc(100% - 32px);margin:0 16px 14px;padding:10px 0;border:none;border-radius:12px;background:var(--ar-card,#E9E5DC);color:var(--ar-text,#2C2821);font:500 13px var(--font-sans);cursor:pointer";
  viewBtn.innerHTML = '<span style="opacity:.6;display:flex">' + EXPAND + "</span>查看全部";
  viewBtn.onclick = function() {
    if (traceRow) openTraceSheet(traceRow);
  };
  card.append(viewBtn);
  parent.appendChild(card);
}

var _shareCache = {};

function _canShareFiles() {
  try {
    return !!(navigator.share && navigator.canShare && navigator.canShare({
      files: [ new File([ "x" ], "x.txt", {
        type: "text/plain"
      }) ]
    }));
  } catch (e) {
    return false;
  }
}

function _shareFilesNow(files) {
  navigator.share({
    files: files
  }).catch(function(e) {
    if (e && e.name === "AbortError") return;
    if (e && e.name === "NotAllowedError") {
      toast("文件拿到了，再点一下就能存");
      return;
    }
    toast("存不了：" + (e && e.message || "未知错误"));
  });
}

function _shareInApp(key, name, getBlob, failMsg) {
  if (_shareCache[key]) {
    _shareFilesNow([ _shareCache[key] ]);
    return;
  }
  function wrap(b) {
    var f = new File([ b ], name || "file", {
      type: b.type || "application/octet-stream"
    });
    _shareCache[key] = f;
    return f;
  }
  if (getBlob instanceof Blob) {
    _shareFilesNow([ wrap(getBlob) ]);
    return;
  }
  toast("正在取文件…");
  Promise.resolve().then(getBlob).then(function(b) {
    if (!b) throw Error("empty");
    _shareFilesNow([ wrap(b) ]);
  }).catch(function() {
    try {
      toast(failMsg || "下载失败");
    } catch (e) {}
  });
}

function _shareFileInApp(id, name) {
  _shareInApp("file:" + id, name, function() {
    return api("/api/files/" + id).then(function(r) {
      if (!r.ok) throw Error(r.status);
      return r.blob();
    });
  });
}

function _downloadFile(ev, id, name) {
  if (ev && ev.preventDefault) ev.preventDefault();
  if (typeof _isNativeApp !== "undefined" && _isNativeApp) {
    if (_canShareFiles()) {
      _shareFileInApp(id, name);
      return false;
    }
    var nurl = _absApiUrl("/api/files/" + encodeURIComponent(id) + "?t=" + encodeURIComponent(state.token || ""));
    if (_downloadViaSystem(nurl, "在浏览器里打开了，右上角可以存到「文件」")) return false;
  }
  api("/api/files/" + id).then(function(r) {
    if (!r.ok) throw Error(r.status);
    return r.blob();
  }).then(function(b) {
    var u = URL.createObjectURL(b), a = document.createElement("a");
    a.href = u;
    a.download = name || "file";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() {
      URL.revokeObjectURL(u);
    }, 1e3);
  }).catch(function() {
    try {
      toast("下载失败");
    } catch (e) {}
  });
  return false;
}

function _downloadVideo(ev, path) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  var name = String(path).split("/").pop() || "video.mp4";
  if (typeof _isNativeApp !== "undefined" && _isNativeApp) {
    if (_canShareFiles()) {
      _shareInApp("video:" + path, name, function() {
        return fetch(assetUrl(path)).then(function(r) {
          if (!r.ok) throw Error(r.status);
          return r.blob();
        });
      }, "下载失败，视频可能已经被清掉了");
      return;
    }
    if (_downloadViaSystem(_absApiUrl(path), "在浏览器里打开了，点分享可以存到相册")) return;
  }
  fetch(assetUrl(path)).then(function(r) {
    if (!r.ok) throw Error(r.status);
    return r.blob();
  }).then(function(b) {
    var u = URL.createObjectURL(b), a = document.createElement("a");
    a.href = u;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() {
      URL.revokeObjectURL(u);
    }, 2e3);
  }).catch(function() {
    try {
      toast("下载失败，视频可能已经被清掉了");
    } catch (e) {}
  });
}

function _renderToolFileCard(fc, parent) {
  if (!fc || !fc.id || !parent) return;
  var _scope = parent.closest ? parent.closest(".msg") || parent : parent;
  if (_scope.querySelector('.file-card[data-file-id="' + String(fc.id).replace(/"/g, '\\"') + '"]')) return;
  var name = fc.filename || "file";
  var id = fc.id;
  var sizeStr = fc.size ? _formatFileSize(fc.size) : "";
  var url = "#";
  var ext = name.lastIndexOf(".") > 0 ? name.slice(name.lastIndexOf(".") + 1).toUpperCase() : "FILE";
  var card = document.createElement("a");
  card.href = url;
  card.download = name;
  card.onclick = function(ev) {
    return _downloadFile(ev, id, name);
  };
  card.className = "file-card";
  card.dataset.fileId = id;
  card.dataset.fileName = name;
  card.style.cssText = "display:flex;align-items:center;gap:12px;padding:12px 14px;margin:0;max-width:100%;background:var(--bg-surface);border-radius:14px;text-decoration:none;color:var(--text-primary);border:1px solid var(--border);transition:background .15s";
  card.onmouseenter = function() {
    card.style.background = "var(--bg-hover)";
  };
  card.onmouseleave = function() {
    card.style.background = "var(--bg-surface)";
  };
  var iconSpan = document.createElement("span");
  iconSpan.style.cssText = "display:grid;place-items:center;width:42px;height:42px;border-radius:10px;background:#1E1B18;flex:none";
  iconSpan.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>';
  var infoSpan = document.createElement("span");
  infoSpan.style.cssText = "flex:1;min-width:0";
  var nameEl = document.createElement("span");
  nameEl.style.cssText = "display:block;font:600 14px/1.3 var(--font-sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
  var _base = name.lastIndexOf(".") > 0 ? name.slice(0, name.lastIndexOf(".")) : name;
  nameEl.textContent = _base.length > 10 ? _base.slice(0, 10) + "…" : _base;
  nameEl.title = name;
  var metaEl = document.createElement("span");
  metaEl.className = "file-card-meta";
  metaEl.style.cssText = "display:block;font:400 12px/1 var(--font-sans);color:var(--text-time);margin-top:3px";
  var parts = [ ext.toLowerCase() ];
  if (sizeStr) parts.push(sizeStr);
  metaEl.textContent = parts.join(" · ");
  var dlSpan = document.createElement("span");
  dlSpan.style.cssText = "flex:none;color:var(--text-time)";
  dlSpan.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
  infoSpan.append(nameEl, metaEl);
  card.append(iconSpan, infoSpan, dlSpan);
  parent.appendChild(card);
}

function _renderCmdCapsulesAfter(row) {
  var body = row.querySelector(".msg-body");
  if (!body) return;
  var md = body.querySelector(".md");
  if (!md) return;
  var html2 = md.innerHTML;
  var re = /\[CMD:([^|\]]+)\|([^|\]]+)\|([^\]]+)\]/g;
  var match;
  var changed = false;
  var capsules = [];
  while ((match = re.exec(html2)) !== null) {
    changed = true;
    var cid = match[1], ctype = match[2], ctitle = match[3];
    var cmdIcon = _cmdIconSvg(ctype);
    var cap = document.createElement("div");
    cap.className = "cmd-capsule";
    cap.setAttribute("data-cmd-id", cid);
    cap.setAttribute("data-cmd-type", ctype);
    cap.style.cssText = "display:inline-flex;align-items:center;gap:6px;padding:6px 14px;margin:6px 0;background:#FDF9F3;border:1px solid var(--border);border-radius:18px;font:500 13px/1 var(--font-sans);color:#4A3728;cursor:pointer;transition:background .15s,box-shadow .15s";
    cap.innerHTML = "<span>" + cmdIcon + '</span><span class="cmd-capsule-label">' + (ctype === "quiz" ? "答题" : escHtml(ctitle)) + '</span><span style="font-size:11px;color:var(--text-time)">▸</span>';
    cap.addEventListener("click", function() {
      openCmdCapsule(this.getAttribute("data-cmd-id"));
    });
    capsules.push(cap);
    html2 = html2.replace(match[0], "");
  }
  if (changed) {
    md.innerHTML = html2;
    var bubbleEl = body.querySelector(".bubble");
    var after = bubbleEl || md;
    capsules.forEach(function(c) {
      after.after(c);
      after = c;
    });
  }
  var existing = md.querySelectorAll(".cmd-capsule[data-cmd-id]");
  if (existing.length) {
    var bubbleEl2 = body.querySelector(".bubble");
    var after2 = bubbleEl2 || md;
    existing.forEach(function(c) {
      c.remove();
      after2.after(c);
      after2 = c;
    });
  }
  var _seenCmd = {};
  row.querySelectorAll(".cmd-capsule[data-cmd-id]").forEach(function(c) {
    var k = c.getAttribute("data-cmd-id");
    if (_seenCmd[k]) c.remove(); else _seenCmd[k] = 1;
  });
  try {
    _renderTickCapsules(row);
  } catch (e) {
    console.warn("[tick] capsule:", e);
  }
}

function _renderTickCapsules(row) {
  var body = row.querySelector(".msg-body");
  if (!body) return;
  var md = body.querySelector(".md");
  if (!md) return;
  var html = md.innerHTML;
  var re = /\[TICK:([^|\]]+)\|([^\]]+)\]/g;
  var m, changed = false, caps = [], hits = [];
  while ((m = re.exec(html)) !== null) hits.push(m);
  for (var hi = 0; hi < hits.length; hi++) {
    m = hits[hi];
    changed = true;
    var label = m[1], st = (m[2] || "done").trim();
    var undone = st === "undone";
    var cap = document.createElement("div");
    cap.className = "cmd-capsule tick-capsule";
    cap.setAttribute("data-tick-key", label + "|" + st);
    cap.style.cssText = "display:inline-flex;align-items:center;gap:6px;padding:6px 14px;margin:6px 0;background:" + (undone ? "#FDF9F3" : "#F2F7F0") + ";border:1px solid var(--border);border-radius:18px;font:500 13px/1 var(--font-sans);color:#4A3728;cursor:pointer;transition:background .15s,box-shadow .15s";
    cap.innerHTML = '<span style="color:' + (undone ? "#B08968" : "#5B8C5A") + '">' + (undone ? "↺" : "✓") + "</span>" + '<span class="cmd-capsule-label"' + (undone ? "" : ' style="text-decoration:line-through;text-decoration-color:rgba(74,55,40,.55)"') + ">" + escHtml(label) + "</span>" + '<span style="font-size:11px;color:var(--text-time)">' + (undone ? "取消勾" : "已勾") + "</span>";
    cap.addEventListener("click", function() {
      _openTodoSheetByBody(this.getAttribute("data-tick-key").split("|")[0]);
    });
    caps.push(cap);
    html = html.replace(m[0], "");
  }
  var cre = /\[COUPON:(give|goal|use)\|(\d+)\|([^\]]*)\]/g, chits = [];
  while ((m = cre.exec(html)) !== null) chits.push(m);
  for (var ci = 0; ci < chits.length; ci++) {
    m = chits[ci];
    changed = true;
    var give = m[1] === "give";
    var cc = document.createElement("div");
    cc.className = "cmd-capsule tick-capsule coupon-capsule";
    cc.setAttribute("data-tick-key", "coupon|" + m[1] + "|" + m[2]);
    if (give) {
      var bg = "#FBF3EA", ink = "#4A3728", acc = "#C96F4A", cut = 196;
      cc.style.cssText = "display:flex;width:252px;max-width:100%;min-height:68px;margin:8px 0;cursor:pointer;color:" + ink + ";font-family:var(--font-sans);" + "background:radial-gradient(circle at " + cut + "px 0,transparent 7px," + bg + " 7.5px) top/100% 51% no-repeat,radial-gradient(circle at " + cut + "px 100%,transparent 7px," + bg + " 7.5px) bottom/100% 51% no-repeat;" + "border-radius:10px;filter:drop-shadow(0 1px 1px rgba(74,55,40,.10)) drop-shadow(0 6px 14px rgba(74,55,40,.08))";
      cc.innerHTML = '<div style="width:' + cut + 'px;flex:none;padding:11px 14px 10px 15px;display:flex;flex-direction:column;justify-content:center;gap:5px;border-right:1.5px dashed rgba(74,55,40,.22)">' + '<span style="font-size:10.5px;letter-spacing:.12em;color:' + acc + '">🎟 他发你一张券</span>' + '<span class="cmd-capsule-label" style="font-size:14.5px;font-weight:600;line-height:1.3;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">' + escHtml(m[3]) + "</span></div>" + '<div style="flex:1;display:flex;align-items:center;justify-content:center;font-size:12px;letter-spacing:.3em;writing-mode:vertical-rl;color:' + acc + '">去撕</div>';
    } else if (m[1] === "use") {
      cc.style.cssText = "display:inline-flex;align-items:center;gap:8px;padding:8px 14px;margin:6px 0;background:#FBF3EA;border:1.5px dashed rgba(201,111,74,.45);border-radius:10px;font:500 13px/1.3 var(--font-sans);color:#4A3728;cursor:pointer";
      cc.innerHTML = '<span>✂️</span><span style="font-size:11px;color:#C96F4A">他撕了你给的券</span><span class="cmd-capsule-label">' + escHtml(m[3]) + "</span>";
    } else {
      cc.style.cssText = "display:inline-flex;align-items:center;gap:8px;padding:8px 14px;margin:6px 0;background:#F6F3FA;border:1.5px dashed rgba(110,90,150,.35);border-radius:12px;font:500 13px/1.3 var(--font-sans);color:#4A3728;cursor:pointer";
      cc.innerHTML = '<span>🎯</span><span style="font-size:11px;color:#7A6A99">新目标</span><span class="cmd-capsule-label">' + escHtml(m[3]) + "</span>";
    }
    cc.addEventListener("click", function() {
      if (typeof _openCoupons === "function") _openCoupons(); else location.href = "/coupons";
    });
    caps.push(cc);
    html = html.replace(m[0], "");
  }
  if (changed) {
    md.innerHTML = html;
    var after = body.querySelector(".msg-body > .cmd-capsule:last-of-type") || body.querySelector(".bubble") || md;
    caps.forEach(function(c) {
      after.after(c);
      after = c;
    });
  }
  var seen = {};
  row.querySelectorAll(".tick-capsule[data-tick-key]").forEach(function(c) {
    var k = c.getAttribute("data-tick-key");
    if (seen[k]) c.remove(); else seen[k] = 1;
  });
}

function _openTodoSheetByBody(label) {
  try {
    _renderTodos();
    sheet("todo", true);
    $("todoSheet").classList.add("expanded");
    $("todoSheet").style.transform = "";
    var t = _todos.find(function(x) {
      return x.body === label;
    }) || _todos.find(function(x) {
      return (x.body || "").indexOf(label) >= 0;
    });
    if (!t) return;
    setTimeout(function() {
      var rows = $("todoContent").querySelectorAll(".rc-item");
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].dataset.todoId == String(t.id)) {
          rows[i].classList.add("rc-item-flash");
          setTimeout(function(el) {
            return function() {
              el.classList.remove("rc-item-flash");
            };
          }(rows[i]), 1600);
          break;
        }
      }
    }, 260);
  } catch (e) {
    console.warn("[tick] 开小票失败:", e);
  }
}

function _renderClawdLabel(row) {
  if (!row || row.querySelector(".clawd-emote-label")) return;
  var raw = row.dataset.raw || "";
  var m = raw.match(/\[clawd:([a-z]+)(?:\|([^\]]*))?\]/i);
  if (!m) return;
  var txt = m[2] || (typeof _CLAWD_EMOTE_LABELS !== "undefined" && _CLAWD_EMOTE_LABELS[m[1].toLowerCase()] || "");
  if (!txt) return;
  var b = row.querySelector(".bubble");
  if (!b) return;
  var el = document.createElement("div");
  el.className = "clawd-emote-label";
  el.textContent = txt;
  b.after(el);
}

function _renderArtifactCards(row) {
  var md = row.querySelector(".msg-body .md") || row.querySelector(".u-md");
  if (!md) return;
  var html = md.innerHTML;
  var changed = false;
  var re = /\[ARTIFACT:([^|\]]*)\|([^|\]]*)\|([^|\]]*)(?:\|([A-Za-z0-9_-]{0,64}))?\]/g;
  var m;
  while ((m = re.exec(html)) !== null) {
    changed = true;
    var title = m[1], lang = m[2] || "html", fname = m[3], aid = m[4] || "";
    var icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>';
    var card = '<div class="artifact-card" data-art-title="' + escHtml(title) + '" data-art-id="' + escHtml(aid) + '" data-art-lang="' + escHtml(String(lang).toLowerCase()) + '" style="display:flex;align-items:center;gap:12px;padding:12px 14px;margin:8px 0;max-width:440px;background:var(--bg-surface);border:1px solid var(--border);border-radius:14px;cursor:pointer"><span style="display:grid;place-items:center;width:42px;height:42px;border-radius:10px;background:#1E1B18;flex:none">' + icon + '</span><span style="flex:1;min-width:0"><span style="display:block;font:600 14px/1.3 var(--font-sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(title) + '</span><span style="display:block;font:400 12px/1 var(--font-sans);color:var(--text-time);margin-top:3px">' + escHtml(String(lang).toUpperCase()) + " · " + escHtml(fname) + '</span></span><span style="flex:none;color:var(--text-time)">›</span></div>';
    html = html.replace(m[0], card);
    re.lastIndex = 0;
  }
  var openRe = /\[ARTIFACT:[\s\S]*$/;
  if (openRe.test(html)) {
    html = html.replace(openRe, "");
    changed = true;
  }
  if (changed) md.innerHTML = html;
  var cards = md.querySelectorAll(".artifact-card[data-art-title]");
  if (cards.length) {
    var rowEl = md.closest(".msg-body") || row;
    rowEl.querySelectorAll(".artifact-card:not([data-art-title])").forEach(function(x) {
      x.remove();
    });
  }
  cards.forEach(function(c) {
    var aid = c.getAttribute("data-art-id");
    if (aid) document.querySelectorAll(".artifact-card[data-art-live]").forEach(function(x) {
      if (x.getAttribute("data-art-live") === aid) x.remove();
    });
  });
  cards.forEach(function(c) {
    c.onclick = function() {
      var aid = c.getAttribute("data-art-id");
      var openList = function() {
        sheet("artifacts", true);
        if (typeof _renderArtifactsSheet === "function") _renderArtifactsSheet();
      };
      if (!aid || typeof _openArtifactFullscreen !== "function") {
        openList();
        return;
      }
      var art = typeof _artifactsList !== "undefined" && _artifactsList.filter(function(a) {
        return a.id === aid;
      })[0] || {
        id: aid,
        title: c.getAttribute("data-art-title"),
        language: c.getAttribute("data-art-lang") || "html",
        _lazy: true
      };
      if (art.content) {
        _openArtifactFullscreen(art);
        return;
      }
      art._lazy = true;
      _fetchArtifactContent(art).then(function() {
        if (art.content) _openArtifactFullscreen(art); else openList();
      });
    };
  });
}

function _renderFileCards(row) {
  var body = row.querySelector(".msg-body");
  if (!body) return;
  var md = body.querySelector(".md");
  if (!md) return;
  var html = md.innerHTML;
  var re = /\[FILE:([^|\]]+)\|([^\]]+)\]/g;
  var match;
  var changed = false;
  while ((match = re.exec(html)) !== null) {
    changed = true;
    var name = match[1];
    var id = match[2];
    var url = "#";
    var ext = name.lastIndexOf(".") > 0 ? name.slice(name.lastIndexOf(".") + 1).toUpperCase() : "FILE";
    var icon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>';
    var card = '<a href="' + url + '" download="' + escHtml(name) + '" class="file-card" data-file-id="' + id + '" data-file-name="' + escHtml(name) + '" style="display:flex;align-items:center;gap:12px;padding:12px 14px;margin:8px 0;max-width:440px;background:var(--bg-surface);border-radius:14px;text-decoration:none;color:var(--text-primary);border:1px solid var(--border);transition:background .15s"><span class="file-card-icon" style="display:grid;place-items:center;width:42px;height:42px;border-radius:10px;background:#1E1B18;flex:none">' + icon + '</span><span style="flex:1;min-width:0"><span class="file-card-name" style="display:block;font:600 14px/1.3 var(--font-sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(name) + '</span><span class="file-card-meta" style="display:block;font:400 12px/1 var(--font-sans);color:var(--text-time);margin-top:3px">' + ext.toLowerCase() + '</span></span><span style="flex:none;color:var(--text-time)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></span></a>';
    html = html.replace(match[0], card);
  }
  if (changed) md.innerHTML = html;
  var cards = md.querySelectorAll(".file-card[data-file-id]");
  cards.forEach(function(card) {
    var fid = card.dataset.fileId;
    card.onclick = function(ev) {
      return _downloadFile(ev, fid, card.dataset.fileName || "");
    };
    api("/api/files/" + fid + "/info").then(function(r) {
      return r.json();
    }).then(function(info) {
      var fn = card.dataset.fileName || "";
      var ext2 = fn.lastIndexOf(".") > 0 ? fn.slice(fn.lastIndexOf(".") + 1).toUpperCase() : "FILE";
      var sizeStr = info.size ? _formatFileSize(info.size) : "";
      var parts = [ ext2.toLowerCase() ];
      if (sizeStr) parts.push(sizeStr);
      var meta = card.querySelector(".file-card-meta");
      if (meta) meta.textContent = parts.join(" · ");
    }).catch(function() {});
  });
}

function _chatLineSplit(raw) {
  var s = String(raw || "").trim();
  if (!s || s.indexOf("```") >= 0 || s.indexOf("<") >= 0) return null;
  var lines = s.split(/\n+/).map(function(x) {
    return x.trim();
  }).filter(Boolean);
  if (lines.length < 2 || lines.length > 4) return null;
  for (var i = 0; i < lines.length; i++) {
    var L = lines[i];
    if (L.length > 40) return null;
    if (/^(#{1,6}\s|[-*+]\s|>\s|\||\d+[.)]\s)/.test(L)) return null;
    if (/^[-*_]{3,}$/.test(L)) return null;
    if (/^\[(FILE|IMAGE|LINK|VOICEC|VOICE|CALL|CMD|ARTIFACT|Sticker)[:\]]/i.test(L)) return null;
  }
  if (/^\s{4,}\S/m.test(s)) return null;
  return lines;
}

function _partIsBlank(p) {
  var s = String(p || "").trim();
  if (!s) return true;
  if (/^[-*_]{3,}$/.test(s)) return true;
  if (s.indexOf("<") >= 0) {
    if (/<(img|video|audio|iframe)\b/i.test(s)) return false;
    return !s.replace(/<[^>]*>/g, "").trim();
  }
  if (/\[(VOICE|VOICEC|CMD|FILE|ARTIFACT|CALL|IMAGE|LINK|Sticker)[:\]]/i.test(s)) return false;
  try {
    if (typeof _stripUrlsFromRaw === "function") return !_stripUrlsFromRaw(s);
  } catch (_) {}
  return false;
}

function _rowLooksEmpty(row) {
  var body = row && row.querySelector(".msg-body");
  if (!body) return false;
  if (body.querySelector("img,video,audio,iframe,.cmd-capsule,.voice-card,.artifact-card,.jc-card")) return false;
  return !body.textContent.trim();
}

function _hideBubbleIfEmpty(row) {
  if (!row) return;
  var body = row.querySelector(".msg-body");
  if (!body) return;
  var b = body.querySelector(".bubble");
  if (!b) return;
  if (b.querySelector("img,video,audio,iframe,.cmd-capsule,.voice-card,.artifact-card,.jc-card,.file-card")) return;
  if (b.textContent.trim()) return;
  b.style.display = "none";
}

function _reRenderCards(el) {
  if (!el) return;
  try {
    if (typeof _renderVoiceCards === "function") _renderVoiceCards(el);
  } catch (_) {}
  try {
    if (typeof _renderCmdCapsulesAfter === "function") _renderCmdCapsulesAfter(el);
  } catch (_) {}
  try {
    if (typeof _renderFileCards === "function") _renderFileCards(el);
  } catch (_) {}
  try {
    if (typeof _renderArtifactCards === "function") _renderArtifactCards(el);
  } catch (_) {}
  try {
    if (typeof _renderCallCards === "function") _renderCallCards(el);
  } catch (_) {}
}

function _splitMessages(row) {
  if ((row.dataset.raw || "").indexOf("<voice>") !== -1) return;
  if (document.documentElement.classList.contains("ui-plain")) {
    var _raw = row.dataset.raw || "";
    if (/\n---\n/.test(_raw)) {
      var _md = row.querySelector(".msg-body .md");
      var _clean = _raw.replace(/\n---\n/g, "\n\n");
      if (_md) {
        renderMessage(_md, _clean);
        row.dataset.raw = _clean;
        _reRenderCards(row);
      }
    }
    return;
  }
  var raw = row.dataset.raw || "";
  if (raw.indexOf("[COUPON:") >= 0) {
    var _cpLast = {}, _cpRe = /\[COUPON:(give|goal|use)\|(\d+)\|[^\]]*\]/g, _cpM;
    while ((_cpM = _cpRe.exec(raw)) !== null) _cpLast[_cpM[1] + _cpM[2]] = _cpM.index;
    raw = raw.replace(_cpRe, function(s, a, b, off) {
      return _cpLast[a + b] === off ? s : "";
    });
  }
  if (raw.indexOf("[TICK:") >= 0) {
    var _tkLast = {}, _tkRe = /\[TICK:([^|\]]+)\|([^\]]+)\]/g, _tkM;
    while ((_tkM = _tkRe.exec(raw)) !== null) _tkLast[_tkM[1] + "|" + _tkM[2].trim()] = _tkM.index;
    raw = raw.replace(_tkRe, function(s, a, b, off) {
      return _tkLast[a + "|" + b.trim()] === off ? s : "";
    });
  }
  var _qpfx = "";
  var _qm = _QUOTE_RE.exec(raw);
  if (_qm) {
    _qpfx = _qm[0];
    raw = raw.slice(_qm[0].length);
  }
  if (/<journey>/.test(raw)) raw = raw.replace(/\s*(<journey>[\s\S]*?<\/journey>)\s*/g, "\n---\n$1\n---\n");
  var parts = raw.split(/\n---\n/);
  if (parts.length < 2) {
    var _cl = _chatLineSplit(raw);
    if (_cl) parts = _cl;
  }
  if (parts.length < 2) {
    var body = row.querySelector(".msg-body");
    if (!body) return;
    var md = body.querySelector(".md");
    if (!md) return;
    var html = md.innerHTML;
    parts = html.split(/<hr[^>]*\/?>/i);
    if (parts.length < 2) return;
  }
  parts = parts.filter(function(p) {
    return !_partIsBlank(p);
  });
  var body = row.querySelector(".msg-body");
  if (!body) return;
  var md = body.querySelector(".md");
  if (!md) return;
  if (parts.length < 2) {
    if (parts.length === 1 && parts[0].indexOf("<") < 0) {
      renderMessage(md, parts[0]);
      row.dataset.raw = _qpfx + parts[0];
      _reRenderCards(row);
    }
    return;
  }
  var parent = row.parentNode;
  var next = row;
  parts.forEach(function(part, i) {
    part = part.trim();
    if (!part) return;
    if (i === 0) {
      row.querySelectorAll(".tick-capsule").forEach(function(cc) {
        cc.remove();
      });
      renderMessage(md, part);
      row.dataset.raw = _qpfx + part;
      _reRenderCards(row);
      return;
    }
    var clone = row.cloneNode(true);
    clone.classList.remove("streaming");
    clone.dataset.finished = "1";
    clone.dataset.raw = part;
    var _vb = clone.querySelector(".bubble");
    if (_vb) _vb.classList.remove("voice-only");
    clone.querySelectorAll(".inside-letter").forEach(function(cc) {
      cc.remove();
    });
    var cmd = clone.querySelector(".md");
    if (cmd) renderMessage(cmd, part);
    clone.querySelectorAll(".cmd-capsule[data-cmd-id],.tick-capsule").forEach(function(c) {
      c.remove();
    });
    clone.querySelectorAll(".thinking-summary,.trace-row").forEach(function(tb) {
      tb.remove();
    });
    var tl = clone.querySelector(".claude-trail-logo");
    if (tl) tl.remove();
    var ar = clone.querySelector(".action-report-card");
    if (ar) ar.remove();
    var gs = clone.querySelector(".gallery-save-card");
    if (gs) gs.remove();
    var ga = clone.querySelector(".gallery-album-card-chat");
    if (ga) ga.remove();
    clone.querySelectorAll(".memory-save-card,.gallery-album-card-chat,.music-card,.artifact-card,.file-card,.action-report-card,.schedule-card,.self-edit-card").forEach(function(cc) {
      cc.remove();
    });
    clone.querySelectorAll(".clawd-emote-label").forEach(function(cc) {
      cc.remove();
    });
    clone.querySelectorAll(".quote-ref").forEach(function(cc) {
      cc.remove();
    });
    clone.querySelectorAll(".msg-sticker").forEach(function(cc) {
      cc.remove();
    });
    clone.querySelectorAll(".token-usage").forEach(function(cc) {
      cc.remove();
    });
    clone.querySelectorAll(".sources").forEach(function(cc) {
      cc.remove();
    });
    parent.insertBefore(clone, next.nextSibling);
    _reRenderCards(clone);
    if (_rowLooksEmpty(clone)) {
      clone.remove();
      return;
    }
    if (row.classList.contains("msg-claude")) {
      var _cb = clone.querySelector(".bubble");
      try {
        _bindQuoteDblTap(_cb, "him", function() {
          return clone.dataset.raw || "";
        });
      } catch (e) {}
    }
    next = clone;
  });
}

function _addHtmlPreviews(md) {
  if (!md) return;
  md.querySelectorAll("pre code").forEach(function(block) {
    var cls = block.className || "";
    var pre = block.parentElement;
    if (pre.querySelector(".html-preview-btn")) return;
    var isHtml = /language-html|language-htm|lang-html|lang-htm/i.test(cls);
    var isCss = /language-css|lang-css/i.test(cls);
    var isJs = /language-js|language-javascript|lang-js/i.test(cls);
    if (!isHtml && !isCss && !isJs) return;
    var btn = document.createElement("button");
    btn.className = "html-preview-btn";
    btn.textContent = "▸ Preview";
    btn.style.cssText = "margin-top:6px;padding:5px 14px;border:1px solid var(--accent);border-radius:16px;background:transparent;color:var(--accent);font-size:12px;cursor:pointer;font-family:var(--font-sans)";
    var iframe = null;
    btn.onclick = function() {
      if (iframe) {
        iframe.remove();
        iframe = null;
        btn.textContent = "▸ Preview";
        return;
      }
      var code = block.textContent;
      if (isCss) {
        code = "<style>" + code + "</style>";
      } else if (isJs) {
        code = "<script>" + code + "<\/script>";
      }
      iframe = document.createElement("iframe");
      iframe.style.cssText = "width:100%;max-width:440px;min-height:550px;border:1px solid var(--border);border-radius:14px;background:#fff;margin-top:8px;display:block";
      iframe.sandbox = "allow-scripts";
      iframe.src = URL.createObjectURL(new Blob([ '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>' + code + "</body></html>" ], {
        type: "text/html"
      }));
      pre.after(iframe);
      btn.textContent = "▸ Hide preview";
    };
    pre.after(btn);
  });
}

async function refineThoughtSummary(summary, thinking) {
  if (!thinking) return;
  if (_isEnThought(thinking)) {
    if (!_thinkTr) return;
    const zh = await _thinkZh(thinking);
    if (zh) {
      setThoughtSummary(summary, thinking, thoughtPreview(zh));
      return;
    }
  }
  setThoughtSummary(summary, thinking, "Thinking summary...");
  try {
    const r = await api("/api/thinking-summary", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        thinking: thinking
      })
    });
    if (!r.ok) throw Error();
    const data = await r.json();
    setThoughtSummary(summary, thinking, data.summary || "");
  } catch {
    setThoughtSummary(summary, thinking);
  }
}

function thoughtSummary(thinking) {
  const summary = document.createElement("button");
  summary.className = "thinking-summary show";
  setThoughtSummary(summary, thinking);
  refineThoughtSummary(summary, thinking);
  summary.onclick = () => _showThoughtProcess({
    processText: thinking
  });
  return summary;
}

function _collectUrls(text, setBucket) {
  if (!text) return;
  const re = /https?:\/\/[^\s)\]"<>`']+/g;
  let m;
  while (m = re.exec(text)) {
    if (text.slice(m.index - 7, m.index) === "[IMAGE:" || text.slice(m.index - 6, m.index) === "[LINK:") continue;
    let u = m[0].replace(/[.,;:!?\)]+$/, "");
    setBucket.add(u);
  }
}

function _makeSourceChip(url) {
  let dom;
  try {
    dom = new URL(url).hostname.replace(/^www\./, "");
  } catch (e) {
    return null;
  }
  const a = document.createElement("a");
  a.className = "source-chip";
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.title = dom;
  const img = document.createElement("img");
  img.src = assetUrl("/favicon/" + encodeURIComponent(dom));
  img.alt = "";
  img.referrerPolicy = "no-referrer";
  img.onerror = function() {
    this.remove();
    a.textContent = dom.charAt(0).toUpperCase();
  };
  a.append(img);
  return a;
}

function _showSourcesSheet(urls) {
  const t = $("thoughtSheet").querySelector(".sheet-title");
  _ttHide();
  if (t) t.textContent = "Sources";
  const c = $("thoughtContent");
  c.innerHTML = "";
  const list = document.createElement("div");
  list.style.cssText = "display:flex;flex-direction:column";
  urls.forEach(u => {
    let dom;
    try {
      dom = new URL(u).hostname.replace(/^www\./, "");
    } catch (e) {
      return;
    }
    const a = document.createElement("a");
    a.href = u;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.style.cssText = "display:flex;align-items:center;gap:12px;padding:14px 4px;border-bottom:1px solid var(--border);text-decoration:none;color:var(--text-primary)";
    const fav = document.createElement("img");
    fav.src = assetUrl("/favicon/" + encodeURIComponent(dom));
    fav.style.cssText = "width:20px;height:20px;flex:0 0 auto;border-radius:50%";
    fav.referrerPolicy = "no-referrer";
    fav.onerror = function() {
      this.style.visibility = "hidden";
    };
    const txt = document.createElement("span");
    txt.style.cssText = "flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px";
    txt.textContent = dom;
    a.append(fav, txt);
    list.append(a);
  });
  c.append(list);
  sheet("thought", true);
}

function _maybeCompletionEgg() {
  if (Math.random() >= .001) return;
  const svg = _CLAWD_EGG_POOL[Math.floor(Math.random() * _CLAWD_EGG_POOL.length)];
  const wrap = document.createElement("div");
  wrap.className = "completion-egg";
  wrap.innerHTML = svg;
  wrap.addEventListener("click", () => wrap.remove());
  document.body.appendChild(wrap);
  setTimeout(() => wrap.classList.add("fade-out"), 3200);
  setTimeout(() => wrap.remove(), 3900);
}

function _renderSources(row, urlSet) {
  if (!urlSet || !urlSet.size) return;
  const urls = [ ...urlSet ];
  const box = document.createElement("div");
  box.className = "sources";
  const lbl = document.createElement("span");
  lbl.className = "sources-label";
  lbl.textContent = "Sources";
  box.append(lbl);
  const MAX = 2;
  urls.slice(0, MAX).forEach(u => {
    const c = _makeSourceChip(u);
    if (c) box.append(c);
  });
  const hidden = urls.slice(MAX);
  if (hidden.length) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "source-more";
    more.textContent = "+" + hidden.length;
    more.addEventListener("click", () => _showSourcesSheet(urls));
    box.append(more);
  }
  const md = row.querySelector(".md");
  if (md) md.after(box); else row.append(box);
}

function _buildTraceRow() {
  const row = document.createElement("div");
  row.className = "trace-row";
  row.dataset.phases = "[]";
  const summary = document.createElement("div");
  summary.className = "trace-row-summary";
  const icon = document.createElement("span");
  icon.className = "trace-row-icon";
  const text = document.createElement("span");
  text.className = "trace-row-text";
  const status = document.createElement("span");
  status.className = "trace-row-status";
  const chevron = document.createElement("span");
  chevron.className = "trace-row-chevron";
  chevron.innerHTML = _TRACE_CHEVRON_SVG;
  summary.append(icon, text, status, chevron);
  row.append(summary);
  summary.addEventListener("click", () => openTraceSheet(row));
  return row;
}

function _buildTraceRowFromHistory(traces, thinking) {
  if (!traces || !traces.length) return null;
  const phases = [];
  const toolMap = {};
  traces.forEach(t => {
    if (t.type === "tool_use") {
      const prev = typeof t.input === "string" ? t.input : JSON.stringify(t.input || {});
      phases.push({
        id: t.id,
        type: "tool",
        status: "running",
        toolUseId: t.id,
        toolName: t.name || "Tool",
        toolInput: t.input,
        title: t.name || "Tool"
      });
      toolMap[t.id] = phases[phases.length - 1];
    } else if (t.type === "tool_result" && toolMap[t.tool_use_id]) {
      const p = toolMap[t.tool_use_id];
      p.status = t.is_error ? "error" : "completed";
      p.toolOutput = t.content || "";
    }
  });
  if (!phases.length) return null;
  if (thinking) {
    const sum = thoughtPreview(thinking);
    phases.unshift({
      id: "p_hist",
      type: "thinking",
      status: "completed",
      processText: thinking,
      summary: sum,
      title: sum
    });
  }
  phases.forEach(p => {
    if (p.status === "running") p.status = "completed";
  });
  const row = _buildTraceRow();
  _setPhases(row, phases);
  _renderTraceRowActive(row);
  _maybeFetchThinkingSummary(row);
  return row;
}

function _getPhases(row) {
  try {
    return JSON.parse(row.dataset.phases || "[]");
  } catch (e) {
    return [];
  }
}

function _setPhases(row, arr) {
  row.dataset.phases = JSON.stringify(arr);
}

function _appendOrUpdateThinkingPhase(row, deltaText) {
  const phases = _getPhases(row);
  const last = phases[phases.length - 1];
  if (last && last.type === "thinking" && last.status === "running") {
    last.processText = (last.processText || "") + deltaText;
    last.summary = thoughtPreview(last.processText);
    last.title = last.summary;
  } else {
    if (last && last.status === "running") last.status = "completed";
    const sum = thoughtPreview(deltaText);
    phases.push({
      id: "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      type: "thinking",
      status: "running",
      processText: deltaText,
      summary: sum,
      title: sum
    });
  }
  _setPhases(row, phases);
}

function _appendToolPhase(row, d) {
  const phases = _getPhases(row);
  const _same = d.id && phases.find(p => p.toolUseId === d.id);
  if (_same) {
    _same.toolInput = d.input;
    if (d.name === "Bash" && _isBashMemorySave(d.input)) {
      _same.toolName = "Memory";
      _same.title = "Saving memory…";
    }
    _setPhases(row, phases);
    return;
  }
  const last = phases[phases.length - 1];
  if (last && last.status === "running") last.status = "completed";
  let prev = "";
  try {
    const s = typeof d.input === "string" ? d.input : JSON.stringify(d.input || {});
    prev = s.replace(/\s+/g, " ").slice(0, 80);
  } catch (e) {}
  const displayName = d.name === "Bash" && _isBashMemorySave(d.input) ? "Memory" : d.name || "Tool";
  const displayTitle = d.name === "Bash" && _isBashMemorySave(d.input) ? "Saving memory…" : displayName;
  phases.push({
    id: d.id || "p_" + Date.now().toString(36),
    type: "tool",
    status: "running",
    toolUseId: d.id,
    toolName: d.name || "Tool",
    toolInput: d.input,
    title: displayTitle
  });
  _setPhases(row, phases);
}

function _updateToolPhase(row, toolUseId, content, isError) {
  const phases = _getPhases(row);
  const phase = phases.find(p => p.toolUseId === toolUseId);
  if (!phase) return false;
  phase.status = isError ? "error" : "completed";
  phase.toolOutput = content;
  _setPhases(row, phases);
  _renderTraceRowActive(row);
  return true;
}

const _CLOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4a8 8 0 1 1-8 8"/><path d="M12 7.5v5l3.2 1.9"/><circle cx="4.2" cy="8.1" r="0.8" fill="currentColor" stroke="none"/><circle cx="5.6" cy="5.5" r="0.8" fill="currentColor" stroke="none"/><circle cx="8.1" cy="3.9" r="0.8" fill="currentColor" stroke="none"/></svg>';

const _TRACE_CHEVRON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';

const _TOOL_SVG = '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M128,128a8,8,0,0,1-3,6.25l-40,32a8,8,0,1,1-10-12.5L107.19,128,75,102.25a8,8,0,1,1,10-12.5l40,32A8,8,0,0,1,128,128Zm48,24H136a8,8,0,0,0,0,16h40a8,8,0,0,0,0-16Zm56-96V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56ZM216,200V56H40V200H216Z"/></svg>';

const _SVG_SEARCH = '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z"/></svg>';

const _SVG_DOC = '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM200,216H56V40h88V88a8,8,0,0,0,8,8h48V216Zm-32-80a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,136Zm0,32a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,168Z"/></svg>';

const _SVG_PEN = '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z"/></svg>';

const _SVG_GLOBE = '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M128,24h0A104,104,0,1,0,232,128,104.12,104.12,0,0,0,128,24Zm88,104a87.61,87.61,0,0,1-3.33,24H174.16a157.44,157.44,0,0,0,0-48h38.51A87.61,87.61,0,0,1,216,128ZM102,168H154a115.11,115.11,0,0,1-26,45A115.27,115.27,0,0,1,102,168Zm-3.9-16a140.84,140.84,0,0,1,0-48h59.88a140.84,140.84,0,0,1,0,48ZM40,128a87.61,87.61,0,0,1,3.33-24H81.84a157.44,157.44,0,0,0,0,48H43.33A87.61,87.61,0,0,1,40,128ZM154,88H102a115.11,115.11,0,0,1,26-45A115.27,115.27,0,0,1,154,88Zm52.33,0H170.71a135.28,135.28,0,0,0-22.3-45.6A88.29,88.29,0,0,1,206.37,88ZM107.59,42.4A135.28,135.28,0,0,0,85.29,88H49.63A88.29,88.29,0,0,1,107.59,42.4ZM49.63,168H85.29a135.28,135.28,0,0,0,22.3,45.6A88.29,88.29,0,0,1,49.63,168Zm98.78,45.6a135.28,135.28,0,0,0,22.3-45.6h35.66A88.29,88.29,0,0,1,148.41,213.6Z"/></svg>';

const _SVG_LIST = '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M32,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H40A8,8,0,0,1,32,64Zm8,72H216a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16Zm104,48H40a8,8,0,0,0,0,16H144a8,8,0,0,0,0-16Zm88,0H216V168a8,8,0,0,0-16,0v16H184a8,8,0,0,0,0,16h16v16a8,8,0,0,0,16,0V200h16a8,8,0,0,0,0-16Z"/></svg>';

const _SVG_GEAR = '<svg viewBox="0 0 256 256" fill="currentColor"><rect x="40" y="56" width="176" height="144" rx="12" fill="none" stroke="currentColor" stroke-width="16"/><circle cx="128" cy="128" r="24"/><path d="M96 56V40a8 8 0 018-8h48a8 8 0 018 8v16" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round"/><line x1="88" y1="100" x2="168" y2="100" stroke="currentColor" stroke-width="12" stroke-linecap="round"/></svg>';

const _CLAWD_SLEEPING_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="currentColor"><circle cx="13" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="22.5" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".2s" repeatCount="indefinite"/></circle><circle cx="32" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle></g></svg>`;

const _CLAWD_COFFEE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="currentColor"><circle cx="13" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="22.5" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".2s" repeatCount="indefinite"/></circle><circle cx="32" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle></g></svg>`;

const _CLAWD_LM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="currentColor"><circle cx="13" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="22.5" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".2s" repeatCount="indefinite"/></circle><circle cx="32" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle></g></svg>`;

const _CLAWD_GM_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="currentColor"><circle cx="13" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="22.5" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".2s" repeatCount="indefinite"/></circle><circle cx="32" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle></g></svg>`;

const _CLAWD_SG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="currentColor"><circle cx="13" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="22.5" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".2s" repeatCount="indefinite"/></circle><circle cx="32" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle></g></svg>`;

const _CLAWD_RD_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="currentColor"><circle cx="13" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="22.5" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".2s" repeatCount="indefinite"/></circle><circle cx="32" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle></g></svg>`;

const _CLAWD_ET_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="currentColor"><circle cx="13" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="22.5" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".2s" repeatCount="indefinite"/></circle><circle cx="32" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle></g></svg>`;

const _CLAWD_EX_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="currentColor"><circle cx="13" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="22.5" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".2s" repeatCount="indefinite"/></circle><circle cx="32" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle></g></svg>`;

const _CLAWD_SH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="currentColor"><circle cx="13" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="22.5" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".2s" repeatCount="indefinite"/></circle><circle cx="32" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle></g></svg>`;

const _CLAWD_SL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="currentColor"><circle cx="13" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></circle><circle cx="22.5" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".2s" repeatCount="indefinite"/></circle><circle cx="32" cy="23" r="3.2"><animate attributeName="opacity" values=".3;1;.3" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle></g></svg>`;

const _CLAWD_EGG_POOL = [ _CLAWD_COFFEE_SVG, _CLAWD_LM_SVG, _CLAWD_GM_SVG, _CLAWD_SG_SVG, _CLAWD_RD_SVG, _CLAWD_ET_SVG, _CLAWD_EX_SVG, _CLAWD_SH_SVG, _CLAWD_SL_SVG ];

function _isBashMemorySave(input) {
  const cmd = typeof input === "string" ? input : input && input.command || "";
  return cmd.includes("/api/profile/memory");
}

function _isMemoryOp(name, input) {
  if (name === "Bash" && _isBashMemorySave(input)) return true;
  const fp = typeof input === "string" ? input : input && (input.file_path || input.path || input.pattern) || "";
  return (name === "Read" || name === "Grep" || name === "Glob" || name === "Write" || name === "Edit") && (/memories[\/\\]/.test(fp) || /CLAUDE\.md/.test(fp) || /profile\.json/.test(fp));
}

const _SVG_SUN = '<svg viewBox="0 0 256 256"><circle cx="128" cy="128" r="44" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M128 28v20M128 208v20M28 128h20M208 128h20M57 57l14 14M185 185l14 14M199 57l-14 14M71 185l-14 14" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_CLOCK2 = '<svg viewBox="0 0 256 256"><circle cx="128" cy="128" r="92" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M128 72v56l40 24" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_BRAIN = '<svg viewBox="0 0 256 256"><path d="M100 44a36 36 0 00-36 36 32 32 0 00-16 60v20a36 36 0 0052 32M156 44a36 36 0 0136 36 32 32 0 0116 60v20a36 36 0 01-52 32" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><line x1="128" y1="44" x2="128" y2="212" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_NOTE = '<svg viewBox="0 0 256 256"><rect x="48" y="36" width="160" height="184" rx="14" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M84 84h88M84 124h88M84 164h56" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_BOOK = '<svg viewBox="0 0 256 256"><path d="M40 56a24 24 0 0124-24h56v192H64a24 24 0 00-24 24zM216 56a24 24 0 00-24-24h-56v192h56a24 24 0 0124 24z" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_CHAT = '<svg viewBox="0 0 256 256"><path d="M48 40h160a16 16 0 0116 16v104a16 16 0 01-16 16H96l-48 40V56a16 16 0 010-16z" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_IMAGE = '<svg viewBox="0 0 256 256"><rect x="36" y="52" width="184" height="152" rx="18" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><circle cx="92" cy="104" r="16" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M220 164l-52-52-84 84" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_MUSIC = '<svg viewBox="0 0 256 256"><path d="M96 196V56l108-20v140" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><circle cx="68" cy="196" r="28" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><circle cx="176" cy="176" r="28" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_PHONE = '<svg viewBox="0 0 256 256"><path d="M92 24H52a20 20 0 00-20 22c8 100 78 170 178 178a20 20 0 0022-20v-40a16 16 0 00-13-16l-40-8a16 16 0 00-16 6l-14 18a152 152 0 01-64-64l18-14a16 16 0 006-16l-8-40a16 16 0 00-16-13z" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_SMILE = '<svg viewBox="0 0 256 256"><circle cx="128" cy="128" r="92" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><circle cx="100" cy="108" r="10" fill="currentColor"/><circle cx="156" cy="108" r="10" fill="currentColor"/><path d="M88 156a48 48 0 0080 0" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_LEAF = '<svg viewBox="0 0 256 256"><path d="M60 196C36 128 76 52 208 44c8 128-64 168-132 148z" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><line x1="60" y1="196" x2="140" y2="116" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_TERM = '<svg viewBox="0 0 256 256"><rect x="32" y="48" width="192" height="160" rx="18" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M80 108l28 24-28 24M132 168h48" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_WAVE = '<svg viewBox="0 0 256 256"><path d="M24 128h28l20-52 28 112 28-136 28 112 20-36h56" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_BOTTLE = '<svg viewBox="0 0 256 256"><path d="M104 28h48v40l32 44v112a12 12 0 01-12 12H84a12 12 0 01-12-12V112l32-44z" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M72 148h112" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_STAR2 = '<svg viewBox="0 0 256 256"><path d="M128 32l28 62 68 8-50 46 14 68-60-34-60 34 14-68-50-46 68-8z" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_ROAD = '<svg viewBox="0 0 256 256"><path d="M96 32L64 224M160 32l32 192M128 56v24M128 116v24M128 176v24" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_FOLDER = '<svg viewBox="0 0 256 256"><path d="M32 72a16 16 0 0116-16h48l24 28h88a16 16 0 0116 16v88a16 16 0 01-16 16H48a16 16 0 01-16-16z" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _SVG_HAND = '<svg viewBox="0 0 256 256"><path d="M96 120V52a16 16 0 0132 0v60M128 112V40a16 16 0 0132 0v72M160 112V60a16 16 0 0132 0v92c0 40-28 72-68 72s-68-32-68-72v-28a16 16 0 0132 0v20" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const _TOOL_ICONS = {
  WebSearch: _SVG_GLOBE,
  Grep: _SVG_GLOBE,
  Glob: _SVG_GLOBE,
  WebFetch: _SVG_GLOBE,
  Read: _SVG_DOC,
  Write: _SVG_PEN,
  Edit: _SVG_PEN,
  Bash: _TOOL_SVG,
  TodoWrite: _SVG_LIST,
  get_weather: _SVG_SUN,
  get_time: _SVG_CLOCK2,
  trace: _SVG_BRAIN,
  search_chat_history: _SVG_BRAIN,
  nocturne_persona: _SVG_BRAIN,
  nocturne_slang: _SVG_CHAT,
  nocturne_hold: _SVG_HAND,
  nocturne_texture: _SVG_HAND,
  nocturne_moment: _SVG_STAR2,
  nocturne_story: _SVG_BOOK,
  nocturne_bottle: _SVG_BOTTLE,
  drive: _SVG_ROAD,
  wander: _SVG_ROAD,
  garden: _SVG_LEAF,
  save_note: _SVG_NOTE,
  read_diary: _SVG_BOOK,
  diary_comment: _SVG_CHAT,
  kb_read: _SVG_BOOK,
  kb_search: _SVG_BOOK,
  kb_write: _SVG_NOTE,
  reading_context: _SVG_BOOK,
  reading_note: _SVG_NOTE,
  reading_highlight: _SVG_BOOK,
  project_write_file: _SVG_PEN,
  project_read_file: _SVG_DOC,
  project_list_files: _SVG_FOLDER,
  create_file: _SVG_PEN,
  read_uploaded_file: _SVG_DOC,
  create_artifact: _SVG_IMAGE,
  generate_image: _SVG_IMAGE,
  send_sticker: _SVG_SMILE,
  share_music: _SVG_MUSIC,
  call_her: _SVG_PHONE,
  issue_command: _SVG_TERM,
  create_gallery_album: _SVG_FOLDER,
  save_to_gallery: _SVG_IMAGE,
  list_gallery_photos: _SVG_IMAGE,
  send_gallery_photo: _SVG_IMAGE
};

const _CREATING_TOOLS = {
  Write: 1,
  Edit: 1,
  create_file: 1,
  edit_file: 1,
  project_write_file: 1,
  create_artifact: 1
};

function _bareToolName(n) {
  return String(n || "").replace(/^mcp__.*?__/, "");
}

function _toolIconSvg(name, input) {
  if (_isMemoryOp(name, input)) return icon("history");
  return _TOOL_ICONS[_bareToolName(name)] || _SVG_GEAR;
}

function _toolActionDescription(name, input) {
  if (_isMemoryOp(name, input)) {
    const w = [ "Write", "Edit", "Bash" ];
    return w.includes(name) ? "Saving memory…" : "Recalling memory…";
  }
  const map = {
    WebSearch: "Searching the web…",
    WebFetch: "Fetching web page…",
    Read: "Reading file…",
    Grep: "Searching for pattern…",
    Glob: "Finding files…",
    Bash: "Running command…",
    Write: "Writing file…",
    Edit: "Editing file…",
    TodoWrite: "Updating todo list…"
  };
  var _bn = _bareToolName(name);
  return map[_bn] || (_bn ? _bn + "…" : "Working…");
}

function _maybeFetchToolCaption(row, d) {
  const phases = _getPhases(row);
  if (phases.some(p => p.type === "thinking")) return;
  const phase = phases.find(p => p.toolUseId === d.tool_use_id);
  if (!phase) return;
  api("/api/tool-caption", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      tool_name: d.name || phase.toolName || "tool",
      tool_input: phase.toolInput,
      tool_output: typeof d.content === "string" ? d.content.slice(0, 4e3) : JSON.stringify(d.content || "").slice(0, 4e3)
    })
  }).then(r => r && r.ok ? r.json() : null).then(j => {
    if (!j || !j.caption) return;
    const ps = _getPhases(row);
    const p = ps.find(x => x.toolUseId === d.tool_use_id);
    if (!p) return;
    p.caption = j.caption;
    _setPhases(row, ps);
    _renderTraceRowActive(row);
  }).catch(() => {});
}

function _isEnThought(s) {
  const l = (s.match(/[A-Za-z]/g) || []).length, h = (s.match(/[一-鿿]/g) || []).length;
  return l > h * 2;
}

const _zhMemo = new Map;

function _thinkZh(text) {
  if (!_zhMemo.has(text)) _zhMemo.set(text, api("/api/thinking-translate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      text: text
    })
  }).then(r => r && r.ok ? r.json() : null).then(j => j && j.text || null).catch(() => null).then(z => {
    if (!z) _zhMemo.delete(text);
    return z;
  }));
  return _zhMemo.get(text);
}

function _maybeFetchThinkingSummary(row) {
  const phases = _getPhases(row);
  const en = phases.filter(p => p.type === "thinking" && p.processText && !p._summaryFetched && _isEnThought(p.processText));
  if (en.length) {
    if (!_thinkTr) return;
    en.forEach(p => {
      p._summaryFetched = true;
    });
    _setPhases(row, phases);
    en.forEach(p => _thinkZh(p.processText).then(zh => {
      if (!zh) return;
      const ps = _getPhases(row);
      const q = ps.find(x => x.id === p.id);
      if (!q) return;
      q.zh = zh;
      q.summary = q.title = thoughtPreview(zh);
      _setPhases(row, ps);
      _renderTraceRowActive(row);
    }));
    return;
  }
  const tp = phases.find(p => p.type === "thinking" && p.processText);
  if (!tp || tp._summaryFetched) return;
  tp._summaryFetched = true;
  _setPhases(row, phases);
  api("/api/thinking-summary", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      thinking: tp.processText.slice(0, 8e3)
    })
  }).then(r => r && r.ok ? r.json() : null).then(j => {
    if (!j || !j.summary) return;
    const ps = _getPhases(row);
    const p = ps.find(x => x.id === tp.id);
    if (!p) return;
    p.summary = j.summary;
    p.title = j.summary;
    _setPhases(row, ps);
    _renderTraceRowActive(row);
  }).catch(() => {});
}

function _renderTraceRowActive(row) {
  const phases = _getPhases(row);
  if (!phases.length) return;
  let active = phases[phases.length - 1];
  const icon = row.querySelector(".trace-row-icon");
  const text = row.querySelector(".trace-row-text");
  if (active.type === "tool" && active.status !== "running") {
    const lastThinking = [ ...phases ].reverse().find(p => p.type === "thinking");
    if (lastThinking) {
      active = lastThinking;
    }
  }
  row.dataset.type = active.type || "tool";
  row.dataset.status = active.status || "";
  let _t;
  if (active.type === "thinking") {
    icon.innerHTML = _CLOCK_SVG;
    _t = active.title || active.summary || "Thinking";
  } else {
    icon.innerHTML = _toolIconSvg(active.toolName, active.toolInput);
    _t = _tdName(active.title || active.toolName) || _toolActionDescription(active.toolName, active.toolInput);
  }
  text.textContent = _t;
  laSetDetail(_t);
  if (_nuiOpenRow === row) _nuiTraceUpdate(phases);
}

var _NUI_P = null, _nuiSrc = null, _nuiOpenRow = null, _nuiLiveThought = false;

function _nui() {
  try {
    if (!document.documentElement.classList.contains("ui-plain")) return null;
    var C = window.Capacitor;
    if (!C || !C.isNativePlatform || !C.isNativePlatform() || !C.isPluginAvailable || !C.isPluginAvailable("NativeUI")) return null;
    if (!_NUI_P) _NUI_P = C.Plugins && C.Plugins.NativeUI || C.registerPlugin("NativeUI");
    return _NUI_P;
  } catch (e) {
    return null;
  }
}

function _nuiIsCode(v) {
  return typeof v === "string" && v.length > 400 && v.split("\n").length > 8 && (v.match(/^\s*<|[{};]\s*$/gm) || []).length >= 5;
}

function _nuiStr(v, d) {
  if (v == null || v === "") return "—";
  if (v === true || v === false) return v ? "是" : "否";
  if (typeof v !== "object") return String(v);
  if (d > 4) return "…";
  if (Array.isArray(v)) {
    if (!v.length) return "（空）";
    var obj = v.some(function(x) {
      return x && typeof _tdParse(x) === "object";
    });
    return v.map(function(x) {
      return _nuiStr(_tdParse(x), d + 1);
    }).join(obj || !d ? "\n" : "、");
  }
  var ks = Object.keys(v).filter(function(k) {
    return k !== "markup";
  });
  if (!ks.length) return "（空）";
  return ks.map(function(k) {
    return k.replace(/_/g, " ") + "：" + _nuiStr(_tdParse(v[k]), d + 1);
  }).join("\n");
}

function _nuiRow(k, x) {
  var c = _nuiIsCode(x);
  return {
    k: k,
    v: c ? x : _nuiStr(x, k ? 1 : 0),
    code: c
  };
}

function _nuiRows(v) {
  v = _tdParse(v);
  if (Array.isArray(v) && v.length && v.every(function(x) {
    return x && x.type === "text" && typeof x.text === "string";
  })) v = v.length === 1 ? _tdParse(v[0].text) : v.map(function(x) {
    return _tdParse(x.text);
  });
  if (v == null || v === "") return [];
  if (typeof v === "object" && !Array.isArray(v)) return Object.keys(v).filter(function(k) {
    return k !== "markup";
  }).map(function(k) {
    return _nuiRow(k.replace(/_/g, " "), _tdParse(v[k]));
  });
  return [ _nuiRow("", v) ];
}

function _nuiSteps(phases) {
  return phases.map(function(p) {
    if (p.type === "thinking") return {
      type: "thinking",
      text: p.zh || p.processText || p.summary || "",
      status: p.status || ""
    };
    var hasIn = p.toolInput != null && p.toolInput !== "" && !(typeof p.toolInput === "object" && !Object.keys(p.toolInput).length);
    var o = _tdParse(p.toolOutput);
    if (Array.isArray(o) && o.length === 1 && o[0] && o[0].type === "text") o = _tdParse(o[0].text);
    var cap = p.caption || (p.title && p.title !== p.toolName ? _tdName(p.title) : "");
    return {
      type: "tool",
      name: _tdPretty(p.toolName || "Tool"),
      bare: _bareToolName(p.toolName),
      caption: cap || "",
      status: p.status || "",
      input: hasIn ? _nuiRows(p.toolInput) : [],
      output: hasIn && _tdIsReceipt(o) ? null : _nuiRows(p.toolOutput),
      outputNote: p.status === "running" ? "还在跑…" : "（没有返回内容）"
    };
  });
}

function _nuiTrace(phases, live) {
  var row = _nuiSrc;
  _nuiSrc = null;
  var N = _nui();
  if (!N) return false;
  _nuiOpenRow = row;
  _nuiLiveThought = !!live;
  N.trace({
    steps: _nuiSteps(phases)
  }).then(function() {
    if (_nuiOpenRow === row) {
      _nuiOpenRow = null;
      _nuiLiveThought = false;
    }
  }).catch(function() {
    _nuiOpenRow = null;
    _nuiLiveThought = false;
  });
  var one = phases.length === 1 && phases[0];
  if (one && one.type === "thinking" && _thinkTr && !one.zh && one.status !== "running") {
    var orig = one.processText || one.summary || "";
    if (orig.trim() && _isEnThought(orig)) _thinkZh(orig).then(function(zh) {
      if (zh && _nuiOpenRow === row) N.traceUpdate({
        steps: _nuiSteps([ Object.assign({}, one, {
          zh: zh
        }) ])
      }).catch(function() {});
    });
  }
  return true;
}

var _nuiUpT = null, _nuiUpP = null;

function _nuiTraceUpdate(phases) {
  _nuiUpP = phases;
  if (_nuiUpT) return;
  _nuiUpT = setTimeout(function() {
    _nuiUpT = null;
    var N = _nui();
    if (N && _nuiUpP) N.traceUpdate({
      steps: _nuiSteps(_nuiUpP)
    }).catch(function() {});
  }, 120);
}

function openTraceSheet(row) {
  const phases = _getPhases(row);
  if (!phases.length) return;
  _nuiSrc = row;
  if (phases.length === 1 && phases[0].type === "thinking") {
    _showThoughtProcess(phases[0]);
    return;
  }
  if (phases.length === 1 && phases[0].type === "tool") {
    _showToolDetail(phases[0]);
    return;
  }
  _showSummary(phases);
}

const _tt = {
  orig: ""
};

function _ttHide() {
  _tt.orig = "";
}

function _showThoughtProcess(phase) {
  phase = Object.assign({
    type: "thinking"
  }, phase);
  if (_nuiTrace([ phase ], phase.status === "running")) return;
  const s = $("thoughtSheet");
  const t = s.querySelector(".sheet-title");
  if (t) t.textContent = "Thought process";
  const c = $("thoughtContent");
  c.style.whiteSpace = "";
  const orig = phase.processText || phase.summary || "";
  c.textContent = phase.zh || orig;
  if (phase.status === "running") s.dataset.live = "1"; else delete s.dataset.live;
  _ttHide();
  if (_thinkTr && !phase.zh && phase.status !== "running" && orig.trim() && _isEnThought(orig)) {
    _tt.orig = orig;
    if (t) t.textContent = "Thought process · 翻译中";
    _thinkZh(orig).then(zh => {
      if (_tt.orig !== orig) return;
      if (t) t.textContent = "Thought process";
      if (zh) c.textContent = zh;
    });
  }
  sheet("thought", true);
}

function _tdPretty(n) {
  n = _bareToolName(n);
  return n.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, function(c) {
    return c.toUpperCase();
  });
}

function _tdName(s) {
  return s && /^mcp__/.test(s) ? _tdPretty(s) : s;
}

function _tdParse(v) {
  if (v == null) return v;
  if (typeof v !== "string") return v;
  var s = v.trim();
  if (/^[\[{]/.test(s)) {
    try {
      return JSON.parse(s);
    } catch (e) {}
  }
  if (/^"[\[{]/.test(s)) {
    try {
      var u = JSON.parse(s);
      if (typeof u === "string") return _tdParse(u);
    } catch (e) {}
  }
  return v;
}

function _tdIsReceipt(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  var ks = Object.keys(v);
  return ks.length > 0 && ks.every(function(k) {
    var x = v[k];
    return (x === null || typeof x !== "object") && /(^id$|Id$|_id$|^total|Total|count$|Count$|^ok$|^success$|updated$|Updated$|^saved$)/.test(k);
  });
}

function _tdVal(v, depth) {
  var el = document.createElement("div");
  if (v === null || v === undefined || v === "") {
    el.className = "td-v td-dim";
    el.textContent = "—";
    return el;
  }
  if (v === true || v === false) {
    el.className = "td-v";
    el.textContent = v ? "是" : "否";
    return el;
  }
  if (typeof v === "string" && v.length > 400 && v.split("\n").length > 8 && (v.match(/^\s*<|[{};]\s*$/gm) || []).length >= 5) {
    var n = v.split("\n").length, open = false;
    el.className = "td-v td-dim";
    el.style.cursor = "pointer";
    var fold = function() {
      el.textContent = open ? v : "代码 · " + n + " 行，点开看";
    };
    fold();
    el.onclick = function() {
      open = !open;
      el.classList.toggle("td-dim", !open);
      el.style.fontSize = open ? "12px" : "";
      fold();
    };
    return el;
  }
  if (typeof v !== "object") {
    el.className = "td-v";
    el.textContent = String(v);
    return el;
  }
  if (depth > 4) {
    el.className = "td-v td-dim";
    el.textContent = "…";
    return el;
  }
  if (Array.isArray(v)) {
    el.className = "td-list";
    if (!v.length) {
      el.className = "td-v td-dim";
      el.textContent = "（空）";
      return el;
    }
    v.forEach(function(x) {
      var li = document.createElement("div");
      li.className = "td-li";
      li.append(_tdVal(_tdParse(x), depth + 1));
      el.append(li);
    });
    return el;
  }
  el.className = "td-group";
  _tdRows(v, el, depth + 1);
  return el;
}

function _tdRows(obj, into, depth) {
  var ks = Object.keys(obj);
  if (!ks.length) {
    var e = document.createElement("div");
    e.className = "td-v td-dim";
    e.textContent = "（空）";
    into.append(e);
    return;
  }
  ks = ks.filter(function(k) {
    return k !== "markup";
  });
  ks.forEach(function(k) {
    var r = document.createElement("div");
    r.className = "td-row";
    var kk = document.createElement("div");
    kk.className = "td-k";
    kk.textContent = k.replace(/_/g, " ");
    r.append(kk, _tdVal(_tdParse(obj[k]), depth || 0));
    into.append(r);
  });
}

function _tdBlock(v) {
  var b = document.createElement("div");
  v = _tdParse(v);
  if (Array.isArray(v) && v.length && v.every(function(x) {
    return x && x.type === "text" && typeof x.text === "string";
  })) {
    v = v.length === 1 ? _tdParse(v[0].text) : v.map(function(x) {
      return _tdParse(x.text);
    });
  }
  if (v && typeof v === "object" && !Array.isArray(v)) _tdRows(v, b, 0); else b.append(_tdVal(v, 0));
  return b;
}

function _showToolDetail(phase) {
  if (_nuiTrace([ phase ])) return;
  var s = $("thoughtSheet"), t = s.querySelector(".sheet-title");
  _ttHide();
  if (t) t.textContent = _tdPretty(phase.toolName || "Tool");
  var c = $("thoughtContent");
  c.innerHTML = "";
  c.style.whiteSpace = "normal";
  try {
    var w = document.createElement("div");
    w.className = "td-wrap";
    var capT = phase.caption || (phase.title && phase.title !== phase.toolName ? phase.title : "");
    if (capT) {
      var cap = document.createElement("div");
      cap.className = "td-cap";
      cap.textContent = capT;
      w.append(cap);
    }
    var card = document.createElement("div");
    card.className = "td-card";
    var hasIn = phase.toolInput != null && phase.toolInput !== "" && !(typeof phase.toolInput === "object" && !Object.keys(phase.toolInput).length);
    if (hasIn) card.append(_tdBlock(phase.toolInput));
    var out = phase.toolOutput;
    var _o = _tdParse(out);
    if (Array.isArray(_o) && _o.length === 1 && _o[0] && _o[0].type === "text") _o = _tdParse(_o[0].text);
    if (hasIn && _tdIsReceipt(_o)) {
      w.append(card);
      c.append(w);
      sheet("thought", true);
      s.classList.add("expanded");
      s.style.transform = "";
      return;
    }
    if (hasIn) {
      var hr = document.createElement("div");
      hr.className = "td-hr";
      card.append(hr);
    }
    if (out == null || out === "") {
      var e = document.createElement("div");
      e.className = "td-v td-dim";
      e.textContent = phase.status === "running" ? "还在跑…" : "（没有返回内容）";
      card.append(e);
    } else card.append(_tdBlock(out));
    w.append(card);
    c.append(w);
  } catch (e) {
    return _showToolDetailRaw(phase);
  }
  sheet("thought", true);
  s.classList.add("expanded");
  s.style.transform = "";
}

function _showToolDetailRaw(phase) {
  const t = $("thoughtSheet").querySelector(".sheet-title");
  _ttHide();
  if (t) t.textContent = _tdName(phase.toolName) || "Tool";
  const c = $("thoughtContent");
  c.innerHTML = "";
  const lab = "font-weight:600;font-size:13px;opacity:.6;margin:0 0 6px";
  const pre = "font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;white-space:pre-wrap;word-break:break-word;background:var(--bg-sunken);padding:8px 10px;border-radius:8px;color:var(--text-primary);margin:0";
  const inT = document.createElement("div");
  inT.style.cssText = lab;
  inT.textContent = "Input";
  const inB = document.createElement("pre");
  inB.style.cssText = pre + ";margin-bottom:14px;max-height:280px;overflow:auto";
  try {
    inB.textContent = typeof phase.toolInput === "string" ? phase.toolInput : JSON.stringify(phase.toolInput, null, 2);
  } catch (e) {
    inB.textContent = String(phase.toolInput || "");
  }
  const outT = document.createElement("div");
  outT.style.cssText = lab;
  outT.textContent = "Output";
  const outB = document.createElement("pre");
  outB.style.cssText = pre + ";max-height:400px;overflow:auto";
  outB.textContent = phase.toolOutput || "(无输出)";
  c.append(inT, inB, outT, outB);
  sheet("thought", true);
  $("thoughtSheet").classList.add("expanded");
  $("thoughtSheet").style.transform = "";
}

function _toolQueryHint(p) {
  var n = _bareToolName(p.toolName || "");
  if (!/^(search_chat_history|recall|trace|kb_search|read_diary|WebSearch|search_memory)$/.test(n)) return "";
  var inp = p.toolInput;
  if (typeof inp === "string") {
    try {
      inp = JSON.parse(inp);
    } catch (e) {
      return "";
    }
  }
  var q = inp && (inp.query || inp.q);
  if (!q) return "";
  q = String(q).replace(/\s+/g, " ").trim();
  return q ? " · 「" + (q.length > 24 ? q.slice(0, 24) + "…" : q) + "」" : "";
}

function _showSummary(phases) {
  if (_nuiTrace(phases)) return;
  const t = $("thoughtSheet").querySelector(".sheet-title");
  _ttHide();
  if (t) t.textContent = "Summary";
  const c = $("thoughtContent");
  c.innerHTML = "";
  c.style.whiteSpace = "normal";
  const list = document.createElement("div");
  list.style.cssText = "display:flex;flex-direction:column;position:relative";
  phases.forEach((p, i) => {
    const isLast = i === phases.length - 1;
    const item = document.createElement("button");
    item.type = "button";
    item.style.cssText = "display:flex;align-items:stretch;gap:14px;width:100%;padding:0;border:0;background:transparent;text-align:left;cursor:pointer;color:var(--text-primary)";
    const rail = document.createElement("span");
    rail.style.cssText = "width:20px;flex:0 0 auto;display:flex;flex-direction:column;align-items:center;align-self:stretch";
    const icon = document.createElement("span");
    icon.style.cssText = "width:20px;height:20px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;color:var(--text-secondary)";
    if (p.type === "thinking") {
      const d = document.createElement("span");
      d.style.cssText = "width:7px;height:7px;border-radius:50%;background:var(--text-secondary)";
      icon.append(d);
    } else {
      icon.innerHTML = _toolIconSvg(p.toolName, p.toolInput);
      const sv = icon.querySelector("svg");
      if (sv) {
        sv.setAttribute("width", "16");
        sv.setAttribute("height", "16");
        sv.style.opacity = ".6";
      }
    }
    rail.append(icon);
    if (!isLast) {
      const line = document.createElement("span");
      line.style.cssText = "width:1.5px;flex:1;background:var(--border-strong);margin:4px 0";
      rail.append(line);
    }
    const txt = document.createElement("span");
    txt.style.cssText = "flex:1;font-size:15px;line-height:1.4;color:inherit;padding:1px 0 " + (isLast ? "0" : "24px");
    txt.textContent = (p.type === "tool" ? _tdName(p.title || p.toolName) + _toolQueryHint(p) : p.caption || p.summary || p.title) || "?";
    const chev = document.createElement("span");
    chev.style.cssText = "flex:0 0 auto;opacity:.4;font-size:18px;line-height:20px";
    chev.textContent = "›";
    item.append(rail, txt, chev);
    item.addEventListener("click", () => {
      if (p.type === "thinking") _showThoughtProcess(p); else _showToolDetail(p);
    });
    list.append(item);
  });
  c.append(list);
  sheet("thought", true);
  $("thoughtSheet").classList.add("expanded");
  $("thoughtSheet").style.transform = "";
}

function _buildToolRow(d) {
  const row = document.createElement("div");
  row.className = "tool-row";
  row.dataset.toolId = d.id || "";
  row.dataset.status = "running";
  const summary = document.createElement("div");
  summary.className = "tool-row-summary";
  const name = document.createElement("span");
  name.className = "tool-row-name";
  name.textContent = d.name || "Tool";
  const inputPrev = document.createElement("span");
  inputPrev.className = "tool-row-input";
  try {
    const s = typeof d.input === "string" ? d.input : JSON.stringify(d.input || {});
    inputPrev.textContent = s.replace(/\s+/g, " ").slice(0, 120);
  } catch (e) {
    inputPrev.textContent = "";
  }
  const status = document.createElement("span");
  status.className = "tool-row-status";
  summary.append(name, inputPrev, status);
  const detail = document.createElement("div");
  detail.className = "tool-row-detail hidden";
  const inT = document.createElement("div");
  inT.className = "tool-row-section-title";
  inT.textContent = "Input";
  const inB = document.createElement("pre");
  inB.className = "tool-row-block";
  try {
    inB.textContent = typeof d.input === "string" ? d.input : JSON.stringify(d.input, null, 2);
  } catch (e) {
    inB.textContent = String(d.input || "");
  }
  const outT = document.createElement("div");
  outT.className = "tool-row-section-title";
  outT.textContent = "Output";
  const outB = document.createElement("pre");
  outB.className = "tool-row-block tool-row-output";
  outB.textContent = "正在执行…";
  detail.append(inT, inB, outT, outB);
  summary.addEventListener("click", () => detail.classList.toggle("hidden"));
  row.append(summary, detail);
  return row;
}

function addClaude(text, userText = "", thinking = "", timestamp = "", userAttachments = []) {
  _maybeTimeSep(timestamp, "claude");
  const row = _buildClaudeRow(text, userText, thinking, timestamp, userAttachments);
  streamInner.append(row);
  return row;
}

function beginClaude(userText, userAttachments = []) {
  document.querySelector(".stream-disclaimer")?.remove();
  var row = document.createElement("div");
  row.className = "msg-claude streaming";
  row.dataset.phase = "submitted";
  row.dataset.timestamp = (new Date).toISOString();
  row.innerHTML = _avatarClaude;
  var body = document.createElement("div");
  body.className = "msg-body";
  var summary = document.createElement("button");
  summary.className = "thinking-summary";
  var b = document.createElement("div");
  b.className = "bubble";
  var md = document.createElement("div");
  md.className = "md";
  b.append(md);
  try {
    _bindQuoteDblTap(b, "him", function() {
      return row.dataset.raw || raw || "";
    });
  } catch (e) {}
  var trailLogo = document.createElement("div");
  trailLogo.className = "claude-trail-logo";
  window.__lastTrailLogo = trailLogo;
  setClaudeLogoMode(trailLogo, "entrance", function() {
    return setClaudeLogoMode(trailLogo, "tickle");
  });
  body.append(summary, b, trailLogo);
  row.append(body);
  streamInner.append(row);
  row.scrollIntoView({
    block: "start"
  });
  function setPhase(p) {
    if (row.dataset.phase === p) return;
    row.dataset.phase = p;
    laSetPose(p);
    if (p === "thinking") {
      setClaudeLogoMode(trailLogo, "thinking");
    } else if (p === "streaming") {
      if (Date.now() >= _toolLogoUntil) setClaudeLogoMode(trailLogo, "writing");
    } else if (p === "complete") {
      clearClaudeLogo(trailLogo);
      trailLogo.remove();
    }
  }
  let raw = "", thought = "", gotThought = false, started = false, currentTraceRow = null, currentToolRow = null, prevThought = "", _toolLogoUntil = 0, _liveMarkup = "";
  const _toolToRow = new Map;
  const _sources = new Set;
  const _toolNameById = {};
  summary.onclick = () => _showThoughtProcess({
    processText: thought,
    status: "running"
  });
  return {
    row: row,
    thinking(t) {
      if (!_thinkShow) {
        setPhase("thinking");
        return;
      }
      gotThought = true;
      thought += t;
      setPhase("thinking");
      if (!currentTraceRow) {
        if (summary.classList.contains("show") && !raw.trim()) {
          summary.classList.remove("show");
          currentTraceRow = _buildTraceRow();
          b.before(currentTraceRow);
          if (prevThought) {
            const s = thoughtPreview(prevThought);
            _setPhases(currentTraceRow, [ {
              id: "p_prev",
              type: "thinking",
              status: "completed",
              processText: prevThought,
              summary: s,
              title: s
            } ]);
          }
        } else {
          currentTraceRow = _buildTraceRow();
          b.before(currentTraceRow);
        }
      }
      _appendOrUpdateThinkingPhase(currentTraceRow, t);
      _renderTraceRowActive(currentTraceRow);
      const _ts = $("thoughtSheet");
      if (_ts && _ts.dataset.live && _ts.classList.contains("show")) {
        $("thoughtContent").textContent = thought;
      }
      if (_nuiLiveThought && !_nuiOpenRow) _nuiTraceUpdate([ {
        type: "thinking",
        processText: thought,
        status: "running"
      } ]);
    },
    text(t) {
      if (!started) {
        started = true;
        setPhase("streaming");
        if (gotThought) {
          if (currentTraceRow) {
            currentTraceRow.remove();
            currentTraceRow = null;
          }
          summary.classList.add("show");
          setThoughtSummary(summary, thought, thoughtPreview(thought));
          const snap = thought;
          summary.onclick = () => _showThoughtProcess({
            processText: snap
          });
          prevThought = thought;
        } else {
          summary.remove();
        }
      }
      raw += t;
      _clawdLastMsgTime = Date.now();
      renderMessage(md, raw);
      try {
        _renderQuoteCard(row, raw);
      } catch (e) {}
    },
    traceSummary(text) {
      const traceRow = [ ..._toolToRow.values() ][0];
      if (!traceRow) return;
      const btn = document.createElement("button");
      btn.className = "thinking-summary show";
      btn.innerHTML = toolSummaryHtml();
      var _tp = _getPhases(traceRow).filter(function(p) {
        return p.type === "tool";
      });
      _toolSumLabel(btn, _tp.length, _tp[0] && _tp[0].toolName, traceRow);
      btn.onclick = () => openTraceSheet(traceRow);
      traceRow.style.display = "none";
      traceRow.before(btn);
    },
    finish() {
      if (row.dataset.finished) return;
      row.dataset.finished = "1";
      _clawdLastMsgTime = Date.now();
      row.classList.remove("streaming");
      if (typeof setClawdMood === "function" && _clawdWasStreaming) {
        if (_clawdCurrent === "thinking" || _clawdCurrent === "streaming") {
          try {
            setClawdMood("happy", 2e3);
          } catch (e) {}
        }
        _clawdWasStreaming = false;
      }
      setPhase("complete");
      if (_liveMarkup) {
        raw += _liveMarkup;
        renderMessage(md, raw);
      }
      row.dataset.raw = raw;
      row.dataset.timestamp = (new Date).toISOString();
      _renderFileCards(row);
      _renderCmdCapsulesAfter(row);
      _renderArtifactCards(row);
      _renderClawdLabel(row);
      _renderVoiceCards(row);
      _renderCallCards(row);
      try {
        _renderQuoteCard(row, raw);
      } catch (e) {}
      _splitMessages(row);
      _hideBubbleIfEmpty(row);
      delete $("thoughtSheet").dataset.live;
      if (_nuiLiveThought && !_nuiOpenRow) {
        _nuiLiveThought = false;
        _nuiTraceUpdate([ {
          type: "thinking",
          processText: thought,
          status: "completed"
        } ]);
      }
      if (currentTraceRow) _maybeFetchThinkingSummary(currentTraceRow); else if (gotThought && summary.classList.contains("show")) refineThoughtSummary(summary, thought);
      if (_toolToRow.size && currentToolRow && currentToolRow.style.display !== "none") {
        var phases = _getPhases(currentToolRow);
        var toolPhases = phases.filter(function(p) {
          return p.type === "tool";
        });
        var toolBtn = document.createElement("button");
        toolBtn.className = "thinking-summary show";
        toolBtn.innerHTML = toolSummaryHtml();
        _toolSumLabel(toolBtn, toolPhases.length, toolPhases[0] && toolPhases[0].toolName, currentToolRow);
        toolBtn.onclick = function() {
          openTraceSheet(currentToolRow);
        };
        currentToolRow.style.display = "none";
        currentToolRow.classList.add("tr-collapsed");
        if (currentToolRow.parentNode) currentToolRow.parentNode.insertBefore(toolBtn, currentToolRow);
      }
      _collectUrls(raw, _sources);
      _renderSources(row, _sources);
      _addHtmlPreviews(md);
      var bodyEl = row.querySelector(".msg-body");
      if (currentToolRow) {
        var fps = _getPhases(currentToolRow);
        fps.forEach(function(p) {
          if (p.toolOutput) {
            try {
              var po = JSON.parse(p.toolOutput);
              if (po && po.artifact) _renderArtifactCard(po.artifact, bodyEl || body);
              if (po && po.music) _renderMusicCard(po.music, bodyEl || body);
              if (po && po.gallery_save) _renderGallerySaveCard(po.gallery_save, bodyEl || body);
              if (po && po.gallery_share) _renderGalleryShareCard(po.gallery_share, bodyEl || body);
              if (po && po.gallery_album) _renderGalleryAlbumCard(po.gallery_album, bodyEl || body);
              if (po && po.file_card && raw.indexOf(String(po.file_card.id)) < 0) _renderToolFileCard(po.file_card, bodyEl || body);
            } catch (e) {}
          }
        });
        _renderActionReportCard(fps, currentToolRow, bodyEl || body);
      }
      if (bodyEl) actions(bodyEl, raw, userText, userAttachments);
      appendDisclaimer();
      _maybeCompletionEgg();
      scrollBottom();
    },
    toolUse(d) {
      if (d.name === "crab_action") {
        var input = typeof d.input === "string" ? JSON.parse(d.input) : d.input || {};
        if (!input.emotion) return;
        var emotion = input.emotion;
        var bubble = input.bubble || (_CLAWD_EMOTE_LABELS[emotion] || "");
        if (typeof setClawdMood === "function") setClawdMood(emotion, 5e3);
        if (bubble) {
          var sr = document.querySelector(".msg-claude.streaming");
          if (sr) {
            var bodyEl = sr.querySelector(".msg-body");
            var bEl = bodyEl ? bodyEl.querySelector(".bubble") : null;
            if (bodyEl && bEl && !bodyEl.querySelector(".clawd-emote-label")) {
              var el = document.createElement("div");
              el.className = "clawd-emote-label";
              el.textContent = bubble;
              bEl.after(el);
            }
          }
        }
        return;
      }
      if (!currentToolRow) {
        currentToolRow = _buildTraceRow();
        b.before(currentToolRow);
      }
      _appendToolPhase(currentToolRow, d);
      _renderTraceRowActive(currentToolRow);
      _toolToRow.set(d.id, currentToolRow);
      _toolNameById[d.id] = d.name;
      var _mk = _CREATING_TOOLS[_bareToolName(d.name)] ? "tool" : "shimmer";
      setClaudeLogoMode(trailLogo, _mk);
      _toolLogoUntil = Date.now() + 1800;
    },
    toolResult(d) {
      var r = _toolToRow.get(d.tool_use_id);
      if (!r) return;
      var ct = typeof d.content === "string" ? d.content : JSON.stringify(d.content || "");
      _updateToolPhase(r, d.tool_use_id, ct, !!d.is_error);
      _renderTraceRowActive(r);
      var _tn = _toolNameById[d.tool_use_id];
      if (_tn === "WebSearch" || _tn === "WebFetch") _collectUrls(ct, _sources);
      try {
        var _po = _tdParse(ct);
        if (Array.isArray(_po) && _po.length === 1 && _po[0] && _po[0].type === "text") _po = _tdParse(_po[0].text);
        if (_po && typeof _po.markup === "string" && /^\[(TICK|COUPON):/.test(_po.markup)) _liveMarkup += "\n" + _po.markup;
      } catch (e) {}
      var _wait = Math.max(0, _toolLogoUntil - Date.now());
      setTimeout(function() {
        if (Date.now() < _toolLogoUntil - 20) return;
        if (!trailLogo.isConnected) return;
        setClaudeLogoMode(trailLogo, "writing");
      }, _wait);
    },
    fail(t) {
      row.classList.remove("streaming");
      setPhase("complete");
      renderMessage(md, t || "出错了，请重试。");
      row.dataset.raw = md.textContent;
      appendDisclaimer();
    }
  };
}