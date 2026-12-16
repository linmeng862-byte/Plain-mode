$("stickerButton").onclick = function() {
  $("stickerPanel").style.display = "block";
  if (!$("stickerBackdrop")) {
    var bd = document.createElement("div");
    bd.id = "stickerBackdrop";
    bd.style.cssText = "position:fixed;inset:0;z-index:24;background:rgba(0,0,0,.3)";
    bd.onclick = function() {
      $("stickerPanel").style.display = "none";
      bd.remove();
    };
    document.body.appendChild(bd);
  }
  loadStickers();
};

$("closeSticker").onclick = function() {
  $("stickerPanel").style.display = "none";
  var bd = $("stickerBackdrop");
  if (bd) bd.remove();
};

var _stkOwner = "user";

var _stkEditMode = false;

var _stkList = [];

var _stkEditing = null;

function _stkPaintTabs() {
  document.querySelectorAll("#stickerOwnerTabs .stk-tab").forEach(function(b) {
    var on = b.dataset.owner === _stkOwner;
    b.style.background = on ? "var(--bg-primary)" : "transparent";
    b.style.color = on ? "var(--text-primary)" : "var(--text-secondary)";
    b.style.boxShadow = on ? "0 1px 3px rgba(0,0,0,.08)" : "none";
  });
  var eb = $("stickerEditToggle");
  if (eb) {
    eb.style.background = _stkEditMode ? "var(--accent)" : "var(--bg-sunken)";
    eb.style.color = _stkEditMode ? "#fff" : "var(--text-secondary)";
  }
}

async function loadStickers() {
  _stkPaintTabs();
  var grid = $("stickerGrid");
  try {
    var r = await fetch("/api/stickers?owner=" + encodeURIComponent(_stkOwner));
    _stkList = await r.json();
  } catch (e) {
    _stkList = [];
  }
  if (!Array.isArray(_stkList)) _stkList = [];
  if (!_stkList.length) {
    grid.innerHTML = '<p style="color:var(--text-secondary);grid-column:1/-1;text-align:center;padding:20px;font:13px var(--font-sans)">这儿还没有表情，点右上角 + 添加</p>';
    return;
  }
  grid.innerHTML = _stkList.map(function(s) {
    var badge = s.status === "processing" ? '<span style="position:absolute;left:3px;bottom:3px;background:rgba(0,0,0,.55);color:#fff;font:10px var(--font-sans);padding:2px 5px;border-radius:6px">识别中</span>' : s.status === "failed" ? '<span style="position:absolute;left:3px;bottom:3px;background:#E54D2E;color:#fff;font:10px var(--font-sans);padding:2px 5px;border-radius:6px">待补充</span>' : "";
    return '<div style="position:relative;aspect-ratio:1;min-width:0" data-stk-id="' + escHtml(s.id) + '">' + '<img src="' + escHtml(assetUrl(s.url)) + '" loading="lazy" alt="' + escHtml(s.name || "") + '"' + ' style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;border-radius:8px;cursor:pointer;background:var(--bg-sunken)">' + badge + "</div>";
  }).join("");
}

$("stickerGrid").addEventListener("click", function(e) {
  var cell = e.target.closest("[data-stk-id]");
  if (!cell) return;
  var s = _stkList.find(function(x) {
    return x.id === cell.dataset.stkId;
  });
  if (!s) return;
  if (_stkEditMode) {
    openStickerEdit(s);
    return;
  }
  if (s.status !== "active") {
    toast(s.status === "processing" ? "他还在认这张，等一下" : "这张还差个描述，点编辑补一下");
    return;
  }
  sendSticker(s.url);
});

document.querySelectorAll("#stickerOwnerTabs .stk-tab").forEach(function(b) {
  b.onclick = function() {
    _stkOwner = b.dataset.owner;
    loadStickers();
  };
});

$("stickerEditToggle").onclick = function() {
  _stkEditMode = !_stkEditMode;
  _stkPaintTabs();
  toast(_stkEditMode ? "点表情可以编辑" : "点表情就发出去");
};

function sendSticker(url) {
  $("stickerPanel").style.display = "none";
  var bd = $("stickerBackdrop");
  if (bd) bd.remove();
  sendMessage("[Sticker] " + url, true);
}

function openStickerEdit(s) {
  _stkEditing = s;
  $("stkEditTitle").textContent = s.name || "未命名";
  $("stkEditStatus").textContent = s.status === "active" ? "已加入表情库" : s.status === "processing" ? "他正在认这张…" : "还没认出来，自己写一下";
  $("stkEditImg").src = assetUrl(s.url);
  $("stkEditName").value = s.name || "";
  $("stkEditDesc").value = s.description || "";
  $("stkEditTags").value = (s.emotion_tags || []).join("/");
  _stkPaintOwner(s.owner || "user");
  $("stickerEditSheet").style.display = "block";
}

function _stkPaintOwner(owner) {
  document.querySelectorAll("#stkEditOwner .stk-own").forEach(function(b) {
    var on = b.dataset.owner === owner;
    b.style.background = on ? "var(--bg-primary)" : "transparent";
    b.style.color = on ? "var(--text-primary)" : "var(--text-secondary)";
    b.style.boxShadow = on ? "0 1px 3px rgba(0,0,0,.08)" : "none";
    b.dataset.on = on ? "1" : "";
  });
}

document.querySelectorAll("#stkEditOwner .stk-own").forEach(function(b) {
  b.onclick = function() {
    _stkPaintOwner(b.dataset.owner);
  };
});

$("stkEditClose").onclick = function() {
  $("stickerEditSheet").style.display = "none";
};

$("stickerEditSheet").onclick = function(e) {
  if (e.target === this) this.style.display = "none";
};

$("stkEditSave").onclick = async function() {
  if (!_stkEditing) return;
  var desc = $("stkEditDesc").value.trim();
  if (!desc) {
    toast("描述不能空——他只看得到这一句");
    return;
  }
  var owner = (document.querySelector('#stkEditOwner .stk-own[data-on="1"]') || {}).dataset;
  try {
    var r = await api("/api/stickers/" + _stkEditing.id, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: $("stkEditName").value.trim(),
        description: desc,
        emotion_tags: $("stkEditTags").value,
        owner: owner ? owner.owner : "user"
      })
    });
    if (!r.ok) {
      var e = await r.json().catch(function() {
        return {};
      });
      toast(e.error || "保存失败");
      return;
    }
    $("stickerEditSheet").style.display = "none";
    toast("存好了");
    loadStickers();
  } catch (ex) {
    toast("保存失败: " + ex.message);
  }
};

$("stkEditReprocess").onclick = async function() {
  if (!_stkEditing) return;
  try {
    var r = await api("/api/stickers/" + _stkEditing.id + "/reprocess", {
      method: "POST"
    });
    if (!r.ok) {
      toast("重新处理失败");
      return;
    }
    $("stickerEditSheet").style.display = "none";
    toast("他重新看一遍，一会儿刷新一下");
    loadStickers();
  } catch (ex) {
    toast("重新处理失败");
  }
};

$("stkEditDelete").onclick = async function() {
  if (!_stkEditing) return;
  if (!confirm("删掉「" + (_stkEditing.name || "这张") + "」？")) return;
  try {
    var r = await api("/api/stickers/" + _stkEditing.id, {
      method: "DELETE"
    });
    if (!r.ok) {
      toast("删除失败");
      return;
    }
    $("stickerEditSheet").style.display = "none";
    toast("删了");
    loadStickers();
  } catch (ex) {
    toast("删除失败");
  }
};

$("stickerFileInput").onchange = async function() {
  var files = Array.prototype.slice.call(this.files || []);
  if (!files.length) return;
  this.value = "";
  var ok = 0, fail = 0, processing = 0;
  for (var i = 0; i < files.length; i++) {
    toast(files.length > 1 ? "上传中… " + (i + 1) + "/" + files.length : "上传中…");
    var fd = new FormData;
    fd.append("file", files[i]);
    fd.append("owner", _stkOwner);
    try {
      var r = await fetch("/api/stickers/upload", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + state.token
        },
        body: fd
      });
      var j = await r.json().catch(function() {
        return {};
      });
      if (!r.ok) {
        fail++;
        toast("上传失败: " + files[i].name + " " + (j.error || r.status));
        continue;
      }
      ok++;
      if (j.status === "processing") processing++;
    } catch (ex) {
      fail++;
      toast("上传失败: " + ex.message);
    }
  }
  toast(files.length === 1 ? fail ? "上传失败" : processing ? "存好了，他正在认这张" : "存好了" : "存好了 " + ok + " 张" + (fail ? "，" + fail + " 张失败" : "") + (processing ? "，" + processing + " 张他在认" : ""));
  loadStickers();
  if (processing) setTimeout(function() {
    if ($("stickerPanel").style.display !== "none") loadStickers();
  }, 3e4 * Math.min(processing, 4));
};

function _cmdIconSvg(type) {
  var p = type === "quiz" ? '<path d="M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/><circle cx="12" cy="12" r="10"/>' : type === "task" ? '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>' : '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/>';
  return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block">' + p + "</svg>";
}

var _currentQuizCmd = null;

function openCmdCapsule(cmdId) {
  if (!cmdId) return;
  api("/api/commands/" + cmdId).then(function(r) {
    return r.json();
  }).then(function(cmd) {
    _currentQuizCmd = cmd;
    if (cmd.type === "quiz") {
      openQuizSheet(cmd);
    } else if (cmd.type === "timer") {
      var _mins = Math.floor((cmd.countdown_seconds || 0) / 60);
      if (cmd.status === "active") {
        _timerCmd = typeof _cmdToLocalClock === "function" ? _cmdToLocalClock(cmd) : cmd;
        showTimerWidget();
        $("timerTitle").textContent = cmd.title || "专注";
        $("timerSub").textContent = _mins + " min";
        startTimerCountdown();
        if (typeof focusLockStart === "function") focusLockStart();
        toast("番茄钟还在跑");
        return;
      }
      if (cmd.status === "pending") {
        pollCommands();
        return;
      }
      var _doneTxt = cmd.status === "done" ? "✓ 已完成" : "已放弃";
      $("quizSheet").classList.add("qz-timer");
      sheet("quiz", true);
      $("quizSheetTitle").textContent = cmd.title || "番茄钟";
      $("quizQuestion").textContent = "";
      $("quizResult").classList.add("hidden");
      $("quizPager").style.display = "none";
      $("quizAnswerBar").style.display = "none";
      var tOpt = $("quizOptions");
      tOpt.classList.remove("hidden");
      tOpt.innerHTML = '<div style="font:15px/1.5 var(--font-serif);color:var(--text-secondary);padding:8px 0 4px">' + _mins + " min · " + _doneTxt + "</div>" + '<div style="font:13px/1.5 var(--font-sans);color:var(--text-time);padding:0 0 16px">这个番茄钟已经结束了。</div>' + '<div style="display:flex;gap:10px"><button id="timerAgainBtn" style="flex:1;padding:12px;background:#B8646B;color:#fff;border:none;border-radius:12px;font:600 15px/1 var(--font-sans);cursor:pointer">↻ 再来一个</button>' + '<button id="timerCloseBtn" style="flex:0 0 auto;padding:12px 20px;background:var(--text-primary);color:var(--bg-primary);border:none;border-radius:12px;font:500 14px/1 var(--font-sans);cursor:pointer">关闭</button></div>';
      $("timerCloseBtn").onclick = function() {
        sheet("quiz", false);
      };
      $("timerAgainBtn").onclick = function() {
        api("/api/commands", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            type: "timer",
            title: cmd.title || "专注",
            countdown_seconds: cmd.countdown_seconds || 1500
          })
        }).then(function(r) {
          return r.json();
        }).then(function() {
          sheet("quiz", false);
          pollCommands();
        }).catch(function() {
          toast("开不起来");
        });
      };
      return;
    } else if (cmd.type === "task") {
      var _t = _todos.find(function(x) {
        return x._cmdId === cmd.id;
      });
      if (!_t && cmd.status !== "done" && cmd.status !== "cancelled") {
        _t = {
          id: _cmdTodoId(cmd.id),
          body: cmd.title,
          done: 0,
          is_fixed: 0,
          trigger_at: _cmdDueAt(cmd),
          created_by: "assistant",
          notified: 0,
          created_at: Math.floor(Date.now() / 1e3),
          _cmdId: cmd.id
        };
        _todos.push(_t);
        _saveTodos();
        _updateTodoBadge();
      }
      _renderTodos();
      sheet("todo", true);
      $("todoSheet").classList.add("expanded");
      $("todoSheet").style.transform = "";
      if (_t) {
        setTimeout(function() {
          var rows = $("todoContent").querySelectorAll(".rc-item");
          for (var i = 0; i < rows.length; i++) {
            if (rows[i].dataset.todoId == String(_t.id)) {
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
      }
      return;
    }
  }).catch(function() {
    toast("加载失败");
  });
}

var _quizQueue = [], _quizIdx = 0, _quizView = [];

function _quizOpen(c) {
  return !c.quiz_answer && (c.status === "active" || c.status === "pending");
}

function _quizSiblingIds(cap) {
  var p = cap.parentNode;
  if (!p) return [ cap.getAttribute("data-cmd-id") ];
  return Array.prototype.filter.call(p.children, function(c) {
    return c.classList.contains("cmd-capsule") && c.getAttribute("data-cmd-type") === "quiz";
  }).map(function(c) {
    return c.getAttribute("data-cmd-id");
  });
}

function _refreshQuizQueue(cmds) {
  _quizQueue = (cmds || []).filter(function(c) {
    return c.type === "quiz" && !c.quiz_answer && (c.status === "active" || c.status === "pending");
  });
  _updateQuizCapsules();
}

function _updateQuizCapsules() {
  var pend = {};
  _quizQueue.forEach(function(c) {
    pend[c.id] = 1;
  });
  document.querySelectorAll('.cmd-capsule[data-cmd-type="quiz"]').forEach(function(cap) {
    var n = _quizSiblingIds(cap).filter(function(id) {
      return pend[id];
    }).length;
    var lbl = cap.querySelector(".cmd-capsule-label");
    if (lbl) lbl.textContent = n ? "答题 · " + n + " 道" : "答题 · 已答完";
    cap.style.opacity = n ? "" : ".45";
    cap.style.pointerEvents = "";
  });
}

function openQuizSheet(cmd) {
  var cap = null;
  document.querySelectorAll('.cmd-capsule[data-cmd-type="quiz"]').forEach(function(c) {
    if (!cap && c.getAttribute("data-cmd-id") === cmd.id) cap = c;
  });
  var ids = cap ? _quizSiblingIds(cap) : [ cmd.id ];
  Promise.all(ids.map(function(id) {
    if (id === cmd.id) return cmd;
    return api("/api/commands/" + id).then(function(r) {
      return r.ok ? r.json() : null;
    }).catch(function() {
      return null;
    });
  })).then(function(list) {
    _quizView = list.filter(function(c) {
      return c && c.type === "quiz";
    });
    if (!_quizView.length) _quizView = [ cmd ];
    var at = 0;
    for (var i = 0; i < _quizView.length; i++) {
      if (_quizOpen(_quizView[i])) {
        at = i;
        break;
      }
    }
    _quizIdx = at;
    $("quizPager").style.display = "flex";
    $("quizSheet").classList.remove("qz-timer");
    _renderQuizAt();
    sheet("quiz", true);
  });
}

function _renderQuizAt() {
  var cmd = _quizView[_quizIdx];
  if (!cmd) {
    sheet("quiz", false);
    return;
  }
  _currentQuizCmd = cmd;
  var qd = cmd.quiz_data || {};
  if (typeof qd === "string") {
    try {
      qd = JSON.parse(qd);
    } catch (e) {
      qd = {};
    }
  }
  $("quizPagerLabel").textContent = _quizIdx + 1 + " of " + _quizView.length;
  $("quizPrev").disabled = _quizIdx <= 0;
  $("quizNext").disabled = _quizIdx >= _quizView.length - 1;
  $("quizSheetTitle").textContent = cmd.title || "";
  $("quizQuestion").textContent = qd.question || cmd.title || "";
  $("quizResult").classList.add("hidden");
  $("quizInput").value = "";
  var isChoice = cmd.quiz_type === "choice" && qd.options && qd.options.length;
  if (!_quizOpen(cmd)) {
    var mine = String(cmd.quiz_answer || "").trim();
    var right = qd.correct != null && qd.correct !== "" ? String(qd.correct).trim() : "";
    var ok = mine && right ? mine === right : null;
    $("quizAnswerBar").style.display = "none";
    if (isChoice) {
      var optDiv0 = $("quizOptions");
      optDiv0.classList.remove("hidden");
      var h0 = "";
      qd.options.forEach(function(o) {
        var t = String(o).trim(), cls = "quiz-option-btn qz-done" + (t === mine ? " qz-picked" : "") + (right && t === right ? " qz-right" : "");
        h0 += '<button class="' + cls + '" disabled style="width:100%;padding:14px 16px;background:var(--bg-surface);border:1px solid var(--border);border-radius:14px;font:500 15px/1.3 var(--font-serif);color:var(--text-primary);text-align:left">' + escHtml(o) + "</button>";
      });
      optDiv0.innerHTML = h0;
    } else {
      $("quizOptions").classList.add("hidden");
    }
    var res = !mine ? "这道没答" : isChoice ? ok === true ? "答对了" : ok === false ? "答错了 · 答案是「" + right + "」" : "你选的是「" + mine + "」" : "你的回答：" + mine + (ok === true ? "\n答对了" : ok === false ? "\n答错了 · 答案是「" + right + "」" : "");
    $("quizResult").classList.remove("hidden");
    $("quizResult").style.whiteSpace = "pre-line";
    $("quizResult").textContent = res;
    return;
  }
  if (isChoice) {
    $("quizAnswerBar").style.display = "none";
    var optDiv = $("quizOptions");
    optDiv.classList.remove("hidden");
    var html = "";
    qd.options.forEach(function(o, i) {
      html += '<button class="quiz-option-btn" style="width:100%;padding:14px 16px;background:var(--bg-surface);border:1px solid var(--border);border-radius:14px;font:500 15px/1.3 var(--font-serif);color:var(--text-primary);cursor:pointer;text-align:left;transition:background .15s" data-idx="' + i + '">' + escHtml(o) + "</button>";
    });
    optDiv.innerHTML = html;
    optDiv.querySelectorAll(".quiz-option-btn").forEach(function(btn) {
      btn.addEventListener("click", function() {
        submitQuizAnswer(cmd.id, this.textContent);
      });
    });
  } else {
    $("quizOptions").classList.add("hidden");
    $("quizAnswerBar").style.display = "flex";
  }
}

function _quizGo(delta) {
  var n = _quizIdx + delta;
  if (n < 0 || n >= _quizView.length) return;
  _quizIdx = n;
  _renderQuizAt();
}

function submitQuizAnswer(cmdId, answer) {
  if (!answer) return;
  api("/api/commands/" + cmdId + "/answer", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      answer: answer
    })
  }).then(function(r) {
    return r.json();
  }).then(function(d) {
    $("quizOptions").classList.add("hidden");
    $("quizAnswerBar").style.display = "none";
    $("quizResult").classList.remove("hidden");
    $("quizResult").textContent = d.is_correct === true ? "答对了" : d.is_correct === false ? "答错了" : "已记下你的答案";
    _quizView.forEach(function(c) {
      if (c.id === cmdId) {
        c.quiz_answer = String(answer).trim();
        c.status = "done";
      }
    });
    _quizQueue = _quizQueue.filter(function(c) {
      return c.id !== cmdId;
    });
    _updateQuizCapsules();
    setTimeout(function() {
      var nx = -1;
      for (var i = 0; i < _quizView.length; i++) {
        if (_quizOpen(_quizView[i])) {
          nx = i;
          break;
        }
      }
      if (nx >= 0) {
        _quizIdx = nx;
        _renderQuizAt();
      } else {
        sheet("quiz", false);
      }
    }, 1100);
  }).catch(function() {
    toast("提交失败");
  });
}

$("quizPrev").onclick = function() {
  _quizGo(-1);
};

$("quizNext").onclick = function() {
  _quizGo(1);
};

$("quizSend").onclick = function() {
  var cmd = _quizView[_quizIdx];
  if (!cmd || !_quizOpen(cmd)) return;
  submitQuizAnswer(cmd.id, $("quizInput").value.trim());
};

$("quizInput").addEventListener("keydown", function(e) {
  if (e.key === "Enter") {
    e.preventDefault();
    $("quizSend").click();
  }
});

$("closeQuiz").onclick = function() {
  sheet("quiz", false);
};

$("quizOverlay").onclick = function() {
  sheet("quiz", false);
};

(function() {
  var _t = null, _row = null;
  var cancel = function() {
    clearTimeout(_t);
    _t = null;
  };
  document.addEventListener("pointerdown", function(e) {
    var row = e.target.closest && e.target.closest(".msg-claude");
    if (!row || e.target.closest(".message-actions")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    cancel();
    _t = setTimeout(function() {
      _t = null;
      document.querySelectorAll(".msg-claude.show-actions").forEach(function(r) {
        if (r !== row) r.classList.remove("show-actions");
      });
      row.classList.toggle("show-actions");
      _row = row;
      if (navigator.vibrate) navigator.vibrate(8);
    }, 500);
  }, true);
  document.addEventListener("pointerup", cancel, true);
  document.addEventListener("pointercancel", cancel, true);
  document.addEventListener("pointermove", function() {
    if (_t) cancel();
  }, true);
  document.addEventListener("click", function(e) {
    if (!_row) return;
    if (e.target.closest && e.target.closest(".msg-claude") === _row) return;
    _row.classList.remove("show-actions");
    _row = null;
  });
})();