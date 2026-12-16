(function() {
  var wpBusy = false;
  var convo = [];
  var picked = {};
  function h(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    return e;
  }
  function authHeaders(extra) {
    var o = extra || {};
    if (typeof state !== "undefined" && state.token) o.Authorization = "Bearer " + state.token;
    return o;
  }
  function esc(s) {
    return String(s).replace(/[&<>]/g, function(c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;"
      }[c];
    });
  }
  function renderDiff(text, dark) {
    var base = dark ? "#C9C5BF" : "var(--text-secondary)";
    var faint = dark ? "#7C766E" : "var(--text-faint)";
    return text.split("\n").map(function(l) {
      var color = "", bg = "";
      if (/^\+\+\+|^---/.test(l)) {
        color = faint;
      } else if (l[0] === "+") {
        color = dark ? "#7EE787" : "#1a7f37";
        bg = dark ? "rgba(63,185,80,.14)" : "rgba(46,160,67,.10)";
      } else if (l[0] === "-") {
        color = dark ? "#FF8A80" : "#cf222e";
        bg = dark ? "rgba(248,81,73,.14)" : "rgba(207,34,46,.10)";
      } else if (l.slice(0, 2) === "@@") {
        color = faint;
        bg = dark ? "rgba(255,255,255,.06)" : "rgba(128,128,128,.08)";
      }
      return '<div style="color:' + (color || base) + ";background:" + (bg || "transparent") + ';padding:0 8px;white-space:pre">' + (esc(l) || "&nbsp;") + "</div>";
    }).join("");
  }
  function _wpInjectStyle() {
    if (document.getElementById("wp-pages-style")) return;
    var s = document.createElement("style");
    s.id = "wp-pages-style";
    s.textContent = ".wp-pages{scrollbar-width:none;-ms-overflow-style:none}" + ".wp-pages>*{min-width:0;max-width:100%}" + ".wp-pages *{min-width:0}" + ".wp-term-body,.wp-term-body *{overflow-wrap:anywhere;word-break:break-word}" + ":root{--wt-bg:#FAF6F1;--wt-bar:#F0EBE3;--wt-line:rgba(31,30,29,.12);" + "--wt-txt:#1F1E1D;--wt-dim:#8A857C;--wt-green:#3E8E57;--wt-orange:#C25B36;--wt-her:#EDE8E1;" + "--wt-shell-txt:#6E6D66;--wt-shell-line:rgba(31,30,29,.12);--wt-shell-key:rgba(31,30,29,.04);" + "--wt-input:#FFFDFA;--wt-input-txt:#1F1E1D}" + '@media(prefers-color-scheme:dark){html:not([data-theme="light"]){' + "--wt-bg:#1F1E1D;--wt-bar:#141419;--wt-line:rgba(236,234,228,.10);" + "--wt-txt:#DCD7CF;--wt-dim:#857F76;--wt-green:#6BAF7B;--wt-orange:#D97757;--wt-her:#33302C;" + "--wt-shell-txt:#9A948A;--wt-shell-line:rgba(255,255,255,.10);--wt-shell-key:rgba(255,255,255,.04);" + "--wt-input:#22222A;--wt-input-txt:#F2EEE8}}" + 'html[data-theme="dark"]{' + "--wt-bg:#1F1E1D;--wt-bar:#141419;--wt-line:rgba(236,234,228,.10);" + "--wt-txt:#DCD7CF;--wt-dim:#857F76;--wt-green:#6BAF7B;--wt-orange:#D97757;--wt-her:#33302C;" + "--wt-shell-txt:#9A948A;--wt-shell-line:rgba(255,255,255,.10);--wt-shell-key:rgba(255,255,255,.04);" + "--wt-input:#22222A;--wt-input-txt:#F2EEE8}" + ".wp-term-shell{color:var(--wt-shell-txt)}" + ".wp-term-in{color:var(--wt-input-txt)}" + ".wp-term-in::placeholder{color:#8F887E}" + ".wp-pages::-webkit-scrollbar{display:none}" + "@keyframes wp-dot-breathe{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:1;transform:scale(1.5)}}" + ".wp-dot-live{animation:wp-dot-breathe 1.3s ease-in-out infinite;background:var(--accent)!important}" + "@media (prefers-reduced-motion:reduce){.wp-dot-live{animation:none;opacity:1!important}}";
    document.head.appendChild(s);
  }
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="width:13px;height:13px"><polyline points="20 6 9 17 4 12"/></svg>';
  window.renderWorkplaceSheet = function() {
    var c = document.getElementById("workplaceContent");
    if (!c) return;
    c.innerHTML = "";
    c.style.cssText = "display:flex;flex-direction:column;height:100%;padding:0!important;overflow:hidden";
    var MONO = "ui-monospace,SFMono-Regular,Menlo,monospace";
    var T_BG = "var(--wt-bg)", T_BAR = "var(--wt-bar)", T_LINE = "var(--wt-line)", T_TXT = "var(--wt-txt)", T_DIM = "var(--wt-dim)", T_GREEN = "var(--wt-green)", T_ORANGE = "var(--wt-orange)", T_HER = "var(--wt-her)";
    _wpInjectStyle();
    var pager = h("div", "flex:none;display:flex;align-items:center;gap:10px;padding:8px 14px 7px;border-bottom:1px solid var(--border)");
    var avatar = h("div", "flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;" + "background:var(--bubble-him,var(--bg-surface));color:var(--text-secondary);font:600 15px var(--font-serif,var(--font-sans))", "W");
    var titleCol = h("div", "flex:1;min-width:0;display:flex;flex-direction:column;gap:1px");
    titleCol.append(h("div", "font:600 15px/1.2 var(--font-sans);color:var(--text-primary)", "工作台"));
    var statusLine = h("div", "font:12px/1.3 var(--font-sans);color:var(--text-faint);overflow:hidden;text-overflow:ellipsis;white-space:nowrap", "等你说");
    titleCol.append(statusLine);
    var WP_MODELS = [ "claude-opus-4-6", "claude-opus-4-8", "claude-opus-5", "claude-opus-5-5" ];
    var WP_MODEL_LABEL = {
      "claude-opus-4-6": "Opus 4.6",
      "claude-opus-4-8": "Opus 4.8",
      "claude-opus-5": "Opus 5",
      "claude-opus-5-5": "Opus 5.5"
    };
    var WP_EFFORTS = [ "low", "medium", "high", "xhigh" ];
    function wpPref(k, def, ok) {
      var v;
      try {
        v = localStorage.getItem("wp_" + k);
      } catch (e) {}
      return v && ok.indexOf(v) >= 0 ? v : def;
    }
    var wpModel = wpPref("model2", "claude-opus-5-5", WP_MODELS);
    var wpEffort = wpPref("effort", "high", WP_EFFORTS);
    function pickChip(list, cur, label, onPick) {
      var b = h("button", "flex:none;padding:5px 10px;border:1px solid var(--border);border-radius:999px;" + "background:var(--bg-surface);color:var(--text-secondary);font:500 12px var(--font-sans);cursor:pointer", label ? label[cur] : cur);
      b._v = cur;
      b.onclick = function() {
        var i = (list.indexOf(b._v) + 1) % list.length;
        b._v = list[i];
        b.textContent = label ? label[b._v] : b._v;
        onPick(b._v);
      };
      return b;
    }
    var mdChip = pickChip(WP_MODELS, wpModel, WP_MODEL_LABEL, function(v) {
      wpModel = v;
      try {
        localStorage.setItem("wp_model2", v);
      } catch (e) {}
      if (wsFoot) wsFoot.textContent = (WP_MODEL_LABEL[wpModel] || wpModel) + " · " + wpEffort;
    });
    mdChip.title = "模型。下一句起生效";
    var efChip = pickChip(WP_EFFORTS, wpEffort, null, function(v) {
      wpEffort = v;
      try {
        localStorage.setItem("wp_effort", v);
      } catch (e) {}
      if (wsFoot) wsFoot.textContent = (WP_MODEL_LABEL[wpModel] || wpModel) + " · " + wpEffort;
    });
    efChip.title = "思考力度。下一句起生效";
    var pgName = h("div", "font:600 13px var(--font-sans);color:var(--text-secondary);min-width:44px;text-align:right", "对话");
    var dotWrap = h("div", "display:flex;gap:7px;align-items:center");
    var dotEls = [ "对话", "工作区" ].map(function(_, i) {
      var d = h("button", "width:7px;height:7px;padding:0;border:none;border-radius:50%;cursor:pointer;background:var(--text-faint);opacity:.3;transition:opacity .18s");
      d.setAttribute("aria-label", "第 " + (i + 1) + " 页");
      d.onclick = function() {
        goPage(i);
      };
      dotWrap.append(d);
      return d;
    });
    pager.append(avatar, titleCol, mdChip, efChip, dotWrap);
    c.append(pager);
    var main = h("div", "flex:1;display:flex;min-height:0;overflow-x:auto;overflow-y:hidden;" + "scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch");
    main.className = "wp-pages";
    c.append(main);
    var pgChat = h("div", "flex:none;width:100%;min-width:0;max-width:100%;display:flex;flex-direction:column;overflow:hidden;scroll-snap-align:start");
    var flow = h("div", "flex:1;min-width:0;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:12px");
    pgChat.append(flow);
    var wsPane = h("div", "flex:none;width:100%;min-width:0;max-width:100%;display:flex;flex-direction:column;overflow:hidden;scroll-snap-align:start;background:" + T_BG);
    var wsBar = h("div", "flex:none;display:flex;align-items:center;gap:10px;" + "padding:calc(env(safe-area-inset-top, 0px) + 10px) 14px 10px;background:" + T_BAR + ";border-bottom:1px solid var(--wt-shell-line)");
    wsBar.className = "wp-term-shell";
    [ [ "#FF5F57", "退出", function() {
      wsLight("exit");
    } ], [ "#FEBC2E", "最小化（他接着跑）", function() {
      wsLight("min");
    } ], [ "#28C840", "全屏", function() {
      wsLight("full");
    } ] ].forEach(function(kv) {
      var d = h("button", "width:34px;height:34px;margin:-10px -11px;padding:0;border:0;background:transparent;" + "flex:none;cursor:pointer;display:grid;place-items:center;-webkit-tap-highlight-color:transparent");
      var dot = h("span", "width:11px;height:11px;border-radius:50%;display:block;background:" + kv[0] + ";transition:transform .15s");
      d.append(dot);
      if (kv[0] === "#FF5F57") {
        var lp = null, fired = false;
        var startLP = function(e) {
          fired = false;
          dot.style.transform = "scale(.7)";
          lp = setTimeout(function() {
            fired = true;
            dot.style.transform = "";
            roomStop();
            roomApi("kill").then(function() {
              if (roomTerm) {
                roomTerm.dispose();
                roomTerm = null;
              }
              if (roomTermEl) {
                roomTermEl.remove();
                roomTermEl = null;
              }
              roomScreen = null;
              roomThemeSent = false;
              roomLastBody = null;
              roomLastTail = null;
              toast("房间关掉了，400MB 还回去了");
            }).catch(function() {
              toast("关不掉，看看网关活着没");
            });
          }, 650);
        };
        var endLP = function() {
          dot.style.transform = "";
          if (lp) {
            clearTimeout(lp);
            lp = null;
          }
        };
        d.addEventListener("pointerdown", startLP);
        d.addEventListener("pointerup", endLP);
        d.addEventListener("pointerleave", endLP);
        d.addEventListener("pointercancel", endLP);
        d.onclick = function(e) {
          if (fired) {
            fired = false;
            return;
          }
          kv[2]();
        };
        d.title = "短按退出 · 长按关掉房间";
        wsBar.append(d);
        return;
      }
      d.setAttribute("aria-label", kv[1]);
      d.title = kv[1];
      d.onclick = kv[2];
      wsBar.append(d);
    });
    function wsLight(what) {
      var sh = document.getElementById("workplaceSheet");
      if (what === "full") {
        if (document.fullscreenElement) {
          document.exitFullscreen && document.exitFullscreen();
        } else if (sh && sh.requestFullscreen) {
          sh.requestFullscreen().catch(function() {});
        }
        return;
      }
      roomStop();
      if (what === "min") wsMinPill();
      if (typeof sheet === "function") sheet("workplace", false); else if (sh) sh.classList.remove("expanded");
    }
    function wsMinPill() {
      if (!wpBusy) return;
      if (document.getElementById("wpMinPill")) return;
      var pill = h("button", "position:fixed;left:50%;transform:translateX(-50%);" + "bottom:calc(env(safe-area-inset-bottom) + 76px);z-index:60;display:flex;align-items:center;gap:8px;" + "padding:8px 14px;border:1px solid var(--border);border-radius:999px;background:var(--bg-surface);" + "box-shadow:0 4px 16px rgba(0,0,0,.12);font:500 12px var(--font-sans);color:var(--text-secondary);cursor:pointer");
      pill.id = "wpMinPill";
      pill.append(h("span", "width:7px;height:7px;border-radius:50%;background:var(--accent)"), h("span", "", "他还在跑 · 回去看"));
      pill.querySelector("span").className = "wp-dot-live";
      pill.onclick = function() {
        pill.remove();
        if (typeof sheet === "function") sheet("workplace", true);
        var sh2 = document.getElementById("workplaceSheet");
        if (sh2) {
          sh2.classList.add("expanded");
          sh2.style.transform = "";
        }
      };
      document.body.append(pill);
    }
    function wsMinPillDone() {
      var p = document.getElementById("wpMinPill");
      if (p) p.remove();
    }
    var wsCount = h("div", "");
    var wsTitle = h("div", "flex:1;display:flex;align-items:center;justify-content:center;gap:6px");
    wsTitle.append(h("span", "width:6px;height:6px;border-radius:50%;background:" + T_GREEN));
    wsTitle.append(h("span", "font:11px " + MONO + ";color:" + T_DIM, "terminal"));
    wsBar.append(wsTitle);
    var wsBack = h("button", "flex:none;border:0;background:transparent;color:" + T_DIM + ";font:11px " + MONO + ";cursor:pointer;padding:4px 2px", "back");
    wsBack.onclick = function() {
      goPage(PAGE_CHAT);
    };
    wsBar.append(wsBack);
    var wsDot = h("div", "flex:none;width:7px;height:7px;border-radius:50%;background:" + T_GREEN + ";opacity:0;transition:opacity .2s");
    wsBar.append(wsDot);
    var wsReload = h("button", "");
    var wsPend = h("div", "display:none;flex:none;align-items:center;gap:9px;padding:9px 11px;background:" + T_BAR + ";border-bottom:1px solid var(--wt-shell-line)");
    var wsPendTxt = h("div", "flex:1;min-width:0;font:11px/1.45 " + MONO + ";color:" + T_TXT + ";overflow:hidden;text-overflow:ellipsis;white-space:nowrap");
    var wsPendBtn = h("button", "flex:none;padding:5px 11px;border:none;border-radius:8px;background:" + T_GREEN + ";color:#10231A;font:600 11px " + MONO + ";cursor:pointer", "提交并推送");
    wsPend.append(wsPendTxt, wsPendBtn);
    var wsBody = h("div", "flex:1;min-width:0;max-width:100%;overflow-x:hidden;overflow-y:auto;padding:8px 0;font:12px/1.6 " + MONO + ";overflow-wrap:anywhere;display:flex;flex-direction:column;justify-content:flex-start");
    var wsDock = h("div", "flex:none;background:" + T_BAR + ";border-top:1px solid var(--wt-shell-line);" + "box-shadow:0 -1px 0 var(--wt-shell-line);padding-top:2px");
    wsDock.className = "wp-term-shell";
    var wsInputRow = h("div", "display:flex;align-items:center;gap:8px;padding:8px 10px 6px");
    var wsInBox = h("div", "flex:1;min-width:0;display:flex;align-items:center;gap:8px;padding:9px 11px;" + "background:var(--wt-input);border:1px solid var(--wt-shell-line);border-radius:10px");
    wsInBox.append(h("span", "flex:none;color:" + T_GREEN + ";font:12px " + MONO, "❯"));
    var wsIn = h("input", "flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--wt-input-txt)" + ";font:12px " + MONO + ";caret-color:" + T_GREEN);
    wsIn.className = "wp-term-in";
    wsIn.setAttribute("placeholder", "tap here to type…");
    wsIn.setAttribute("enterkeyhint", "send");
    wsInBox.append(wsIn);
    var wsEnter = h("button", "flex:none;padding:9px 13px;border:1px solid var(--wt-shell-line);border-radius:10px;" + "background:var(--wt-shell-key);color:var(--wt-shell-txt);font:12px " + MONO + ";cursor:pointer", "Enter");
    var wsPicker = document.createElement("input");
    wsPicker.type = "file";
    wsPicker.multiple = true;
    wsPicker.style.display = "none";
    var wsClip = h("button", "flex:none;padding:9px 11px;border:1px solid var(--wt-shell-line);border-radius:10px;" + "background:var(--wt-shell-key);color:var(--wt-shell-txt);font:12px " + MONO + ";cursor:pointer", typeof icon === "function" ? "" : "+");
    if (typeof icon === "function") wsClip.innerHTML = icon("paperclip");
    wsClip.title = "发图 / 文件给房间里的他（他会 Read）";
    wsClip.setAttribute("aria-label", "发文件");
    wsClip.addEventListener("pointerdown", function(e) {
      e.preventDefault();
    });
    wsClip.onclick = function() {
      wsPicker.click();
    };
    wsPicker.onchange = function() {
      var fl = Array.prototype.slice.call(wsPicker.files || []);
      wsPicker.value = "";
      if (fl.length) wsSendImages(fl);
    };
    wsInputRow.append(wsClip, wsInBox, wsEnter);
    wsDock.append(wsPicker);
    var wsHist = [], wsHistI = 0;
    function wsSlash(v) {
      var cmd = v.slice(1).trim().toLowerCase().split(/\s+/)[0];
      function say(t) {
        liveSaid = null;
        liveLine(t, T_DIM);
      }
      if (cmd === "help" || cmd === "?") {
        say("/clear   忘掉上下文，开一个新话题（改出来的文件不受影响）");
        say("/resume  把之前的对话铺回屏幕");
        say("/model   换模型     /effort  换思考力度");
        say("/records 展开 / 收起最近的记录");
        say("/clean   只清屏，不动上下文（= Ctrl+L）");
        return true;
      }
      if (cmd === "clear") {
        fresh.onclick();
        if (liveSec) liveSec.innerHTML = "";
        return true;
      }
      if (cmd === "clean") {
        if (liveSec) liveSec.innerHTML = "";
        wsWelcomeGone();
        return true;
      }
      if (cmd === "model") {
        mdChip.onclick();
        say("模型 → " + (WP_MODEL_LABEL[wpModel] || wpModel) + "（下一句起生效）");
        return true;
      }
      if (cmd === "effort") {
        efChip.onclick();
        say("力度 → " + wpEffort + "（下一句起生效）");
        return true;
      }
      if (cmd === "records") {
        ensureHistBox();
        wsHistToggle.onclick();
        return true;
      }
      if (cmd === "resume") {
        if (liveSec) liveSec.innerHTML = "";
        wsWelcomeGone();
        if (convo.length) {
          replayTerm(convo);
          say("— 接回 " + convo.length + " 条 —");
          return true;
        }
        api("/api/workplace/history").then(function(r) {
          return r.json();
        }).then(function(d) {
          var list = d && d.messages || [];
          if (!list.length) return say("没有可接回的记录。");
          replayTerm(list);
          say("— 接回 " + list.length + " 条 —");
        }).catch(function() {
          say("接不回来。");
        });
        return true;
      }
      say("不认识的命令：/" + cmd + "。/help 看有哪些。");
      return true;
    }
    function wsSend() {
      var v = wsIn.value.trim();
      if (!v) {
        if (roomOn) {
          roomFast();
          roomSend("", [ "Enter" ]);
        }
        return;
      }
      if (v.charAt(0) === "/") {
        wsIn.value = "";
        wsHist.push(v);
        wsHistI = wsHist.length;
        if (roomOn) {
          roomFast();
          roomSend(v, [ "Enter" ]);
          return;
        }
        wsSlash(v);
        return;
      }
      wsHist.push(v);
      wsHistI = wsHist.length;
      wsIn.value = "";
      if (roomOn) {
        liveHerRoom(v);
        roomPinned = false;
        wsBody.scrollTop = wsBody.scrollHeight;
        roomFast();
        roomSend(v, [ "Enter" ]);
        return;
      }
      if (wpBusy) return;
      wsWelcomeGone();
      ta.value = v;
      doSend();
    }
    function wsSendClick() {
      wsSend();
    }
    wsEnter.addEventListener("pointerdown", function(e) {
      e.preventDefault();
    });
    wsEnter.onclick = wsSendClick;
    wsIn.addEventListener("input", function() {});
    wsIn.addEventListener("paste", function(e) {
      var items = e.clipboardData && e.clipboardData.items || [];
      var imgs = [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].kind === "file" && /^image\//.test(items[i].type)) {
          var f = items[i].getAsFile();
          if (f) imgs.push(f);
        }
      }
      if (imgs.length) {
        e.preventDefault();
        wsSendImages(imgs);
      }
    });
    wsIn.onkeydown = function(e) {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        wsSend();
      } else if (e.key === "ArrowUp" && wsHistI > 0) {
        e.preventDefault();
        wsIn.value = wsHist[--wsHistI] || "";
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        wsHistI = Math.min(wsHistI + 1, wsHist.length);
        wsIn.value = wsHist[wsHistI] || "";
      }
    };
    var wsStatus = h("div", "display:flex;align-items:center;gap:8px;padding:0 12px 6px;font:11px " + MONO + ";color:" + T_DIM);
    var wsShortcuts = h("button", "flex:none;border:0;background:transparent;color:" + T_DIM + ";font:11px " + MONO + ";cursor:pointer;padding:2px 0", "? for shortcuts");
    wsShortcuts.onclick = function() {
      wsSlash("/help");
    };
    wsStatus.append(wsShortcuts, h("div", "flex:1"));
    var wsMode = h("span", "flex:none;color:" + T_ORANGE + ";font:11px " + MONO, "▶▶ 改动待确认");
    wsStatus.append(wsMode);
    function wsSelect(list, cur, label, onPick) {
      var sel = h("select", "border:1px solid var(--wt-shell-line);border-radius:6px;background:var(--wt-input)" + ";color:var(--wt-shell-txt);font:11px " + MONO + ";padding:3px 5px;cursor:pointer");
      list.forEach(function(v) {
        var o = document.createElement("option");
        o.value = v;
        o.textContent = label ? label[v] : v;
        if (v === cur) o.selected = true;
        sel.append(o);
      });
      sel.onchange = function() {
        onPick(sel.value);
      };
      return sel;
    }
    var wsModelSel = wsSelect(WP_MODELS, wpModel, WP_MODEL_LABEL, function(v) {
      wpModel = v;
      try {
        localStorage.setItem("wp_model2", v);
      } catch (e) {}
      mdChip.textContent = WP_MODEL_LABEL[v] || v;
      mdChip._v = v;
      if (roomOn) roomSend("/model " + v, [ "Enter" ]);
      wsFootSync();
    });
    var wsEffortSel = wsSelect(WP_EFFORTS, wpEffort, null, function(v) {
      wpEffort = v;
      try {
        localStorage.setItem("wp_effort", v);
      } catch (e) {}
      efChip.textContent = v;
      efChip._v = v;
      if (roomOn) roomSend("/effort " + v, [ "Enter" ]);
      wsFootSync();
    });
    var wsUsageBtn = h("button", "border:1px solid var(--wt-shell-line);border-radius:6px;background:var(--wt-input)" + ";color:var(--wt-shell-txt);font:11px " + MONO + ";padding:3px 7px;cursor:pointer", "/usage");
    wsUsageBtn.addEventListener("pointerdown", function(e) {
      e.preventDefault();
    });
    wsUsageBtn.onclick = function() {
      if (!roomOn) {
        liveSaid = null;
        liveLine("/usage 要在终端房间里按 —— 先把房间开起来", T_DIM);
        return;
      }
      roomFast();
      roomSend("/usage", [ "Enter" ]);
    };
    wsStatus.append(h("span", "width:6px;height:6px;border-radius:50%;background:" + T_GREEN), wsModelSel, wsEffortSel, wsUsageBtn);
    var wsFoot = h("div", "display:none");
    var wsFoot2 = h("div", "display:none");
    function wsFootSync() {
      if (wsWelcome) {
        wsWelcomeGone();
        wsWelcomeShow();
      }
    }
    var ctrlOn = false;
    function setCaret(d) {
      var i2 = wsIn.selectionStart == null ? wsIn.value.length : wsIn.selectionStart;
      var n = Math.max(0, Math.min(wsIn.value.length, i2 + d));
      wsIn.setSelectionRange(n, n);
    }
    function insert(ch) {
      var a = wsIn.selectionStart == null ? wsIn.value.length : wsIn.selectionStart;
      var b = wsIn.selectionEnd == null ? a : wsIn.selectionEnd;
      wsIn.value = wsIn.value.slice(0, a) + ch + wsIn.value.slice(b);
      wsIn.setSelectionRange(a + ch.length, a + ch.length);
    }
    function ctrlDo(k) {
      if (roomOn) {
        roomSend("", [ "C-" + k ]);
        return;
      }
      if (k === "l") {
        if (liveSec) liveSec.innerHTML = "";
        wsWelcomeGone();
      } else if (k === "u" || k === "c") {
        wsIn.value = "";
      } else if (k === "r") {
        loadActivity();
      }
    }
    function keyBtn(label, fn, grow) {
      var b = h("button", "flex:" + (grow || "1") + ";min-width:0;padding:7px 0;border:1px solid var(--wt-shell-line);" + "border-radius:6px;background:var(--wt-shell-key);color:var(--wt-shell-txt);font:11px " + MONO + ";cursor:pointer;-webkit-tap-highlight-color:transparent", label);
      b.addEventListener("pointerdown", function(e) {
        e.preventDefault();
      });
      b.onclick = function() {
        fn();
      };
      return b;
    }
    var wsKeys = h("div", "display:flex;flex-direction:column;gap:5px;padding:0 8px calc(env(safe-area-inset-bottom) + 8px)");
    var row1 = h("div", "display:flex;gap:5px");
    var ctrlBtn = keyBtn("CTRL", function() {
      ctrlOn = !ctrlOn;
      ctrlBtn.style.background = ctrlOn ? T_GREEN : "var(--wt-shell-key)";
      ctrlBtn.style.color = ctrlOn ? "#FFF" : "var(--wt-shell-txt)";
    });
    function key(name, local) {
      return function() {
        if (roomOn) roomSend("", [ name ]); else if (local) local();
      };
    }
    row1.append(keyBtn("ESC", function() {
      wsIn.value = "";
      if (roomOn) {
        roomSend("", [ "C-u", "Escape" ]);
      }
    }), keyBtn("TAB", key("Tab", function() {
      goPage(curPage === PAGE_WS ? PAGE_CHAT : PAGE_WS);
    })), keyBtn("S-TAB", key("BTab")), ctrlBtn, keyBtn("PgUp", function() {
      roomGestureAt = Date.now();
      key("PageUp", function() {
        wsBody.scrollTop -= wsBody.clientHeight * .8;
      })();
    }), keyBtn("PgDn", function() {
      roomGestureAt = Date.now();
      key("PageDown", function() {
        wsBody.scrollTop += wsBody.clientHeight * .8;
      })();
    }), keyBtn("↑", key("Up", function() {
      if (wsHistI > 0) wsIn.value = wsHist[--wsHistI] || "";
    })), keyBtn("↓", key("Down", function() {
      wsHistI = Math.min(wsHistI + 1, wsHist.length);
      wsIn.value = wsHist[wsHistI] || "";
    })), keyBtn("←", key("Left", function() {
      setCaret(-1);
    })), keyBtn("→", key("Right", function() {
      setCaret(1);
    })));
    var row2 = h("div", "display:flex;gap:4px");
    var copyBtn = keyBtn("复制", function() {
      roomCopySheet();
    });
    copyBtn.style.flex = "none";
    copyBtn.style.padding = "7px 10px";
    row2.append(copyBtn);
    "/ \\ | - _ = + ~ ` ( ) [ ] { } * & $ # @ ! ? : ; ' \"".split(" ").forEach(function(ch) {
      row2.append(keyBtn(ch, function() {
        insert(ch);
      }));
    });
    row2.style.overflowX = "auto";
    wsKeys.append(row1, row2);
    wsIn.addEventListener("keydown", function(e) {
      if (!ctrlOn || e.key.length !== 1) return;
      e.preventDefault();
      ctrlDo(e.key.toLowerCase());
      ctrlOn = false;
      ctrlBtn.style.background = "var(--wt-shell-key)";
      ctrlBtn.style.color = "var(--wt-shell-txt)";
    }, true);
    wsDock.append(wsInputRow, wsStatus, wsKeys, wsFoot, wsFoot2);
    wsBody.className = "wp-term-body";
    var roomTail = h("pre", "display:none;flex:none;margin:0;padding:6px 12px 8px;font:12px/1.45 " + MONO + ";color:" + T_TXT + ";white-space:pre-wrap;overflow-wrap:anywhere;background:" + T_BG);
    var roomOn = false, roomTimer = null, roomScreen = null, roomBusy = false;
    var roomLastBody = null, roomLastTail = null;
    var roomThemeSent = false;
    var roomPinned = false;
    var roomScrollAt = 0;
    var ROOM_POST = {
      open: 1,
      send: 1,
      kill: 1,
      reset: 1,
      attach: 1
    };
    function roomApi(path, body) {
      var init = ROOM_POST[path] ? {
        method: "POST",
        headers: authHeaders({
          "Content-Type": "application/json"
        }),
        body: JSON.stringify(body || {})
      } : undefined;
      return api("/api/room/" + path, init).then(function(r) {
        return r.json();
      });
    }
    var roomTerm = null, roomTermEl = null;
    function roomXtermTheme() {
      var dark = matchMedia("(prefers-color-scheme: dark)").matches;
      var forced = document.documentElement.getAttribute("data-theme");
      if (forced) dark = forced === "dark";
      return dark ? {
        background: "#1F1E1D",
        foreground: "#DCD7CF",
        cursor: "#DCD7CF",
        selectionBackground: "rgba(255,255,255,0.2)",
        black: "#1F1E1D",
        red: "#D97757",
        green: "#6BAF7B",
        yellow: "#D4A64A",
        blue: "#6B92D8",
        magenta: "#B87BC4",
        cyan: "#5BAFAF",
        white: "#DCD7CF",
        brightBlack: "#857F76",
        brightRed: "#D97757",
        brightGreen: "#6BAF7B",
        brightYellow: "#D4A64A",
        brightBlue: "#6B92D8",
        brightMagenta: "#B87BC4",
        brightCyan: "#5BAFAF",
        brightWhite: "#DCD7CF"
      } : {
        background: "#FAF6F1",
        foreground: "#1F1E1D",
        cursor: "#1F1E1D",
        selectionBackground: "rgba(0,0,0,0.15)",
        black: "#FAF6F1",
        red: "#C25B36",
        green: "#3E8E57",
        yellow: "#B98A2E",
        blue: "#4A72B8",
        magenta: "#9A5BA8",
        cyan: "#3E8E8E",
        white: "#1F1E1D",
        brightBlack: "#8A857C",
        brightRed: "#C25B36",
        brightGreen: "#3E8E57",
        brightYellow: "#B98A2E",
        brightBlue: "#4A72B8",
        brightMagenta: "#9A5BA8",
        brightCyan: "#3E8E8E",
        brightWhite: "#1F1E1D"
      };
    }
    function roomEnsureScreen() {
      if (roomTermEl) return roomTermEl;
      wsWelcomeGone();
      roomTermEl = h("div", "margin:0;flex:1;min-height:0");
      wsBody.append(roomTermEl);
      roomTerm = new Terminal({
        disableStdin: true,
        convertEol: true,
        fontSize: 12,
        lineHeight: 1,
        fontFamily: MONO,
        theme: roomXtermTheme(),
        cols: roomCols(),
        rows: roomRows(),
        scrollback: 200,
        cursorBlink: false,
        allowTransparency: true
      });
      roomTerm.open(roomTermEl);
      return roomTermEl;
    }
    function roomCopySheet() {
      var raw = roomLastBody || "";
      var text = raw.replace(/\x1b\][^\x07\x1b]*(\x07|\x1b\\)/g, "").replace(/\x1b\[[0-9;?]*[ -\/]*[@-~]/g, "").replace(/\x1b[()][0-9A-Za-z]/g, "").split("\n").map(function(l) {
        return l.replace(/\s+$/, "");
      }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
      var ov = h("div", "position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:var(--bg-primary,#FAF6F1);" + "padding-top:env(safe-area-inset-top)");
      var bar = h("div", "display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--border,#ddd)");
      var tip = h("div", "flex:1;font:12px var(--font-sans);color:var(--text-faint,#888)", "长按选字，链接直接点");
      var all = h("button", "padding:8px 14px;border:1px solid var(--border-strong,#999);border-radius:8px;background:none;" + "color:var(--text-primary,#1F1E1D);font:13px var(--font-sans);cursor:pointer", "全部复制");
      var close = h("button", "padding:8px 14px;border:none;border-radius:8px;background:var(--bg-sunken,#eee);" + "color:var(--text-primary,#1F1E1D);font:13px var(--font-sans);cursor:pointer", "关");
      bar.append(tip, all, close);
      var pre = h("pre", "flex:1;margin:0;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 12px calc(env(safe-area-inset-bottom) + 24px);" + "font:13px/1.6 " + MONO + ";color:var(--text-primary,#1F1E1D);white-space:pre-wrap;overflow-wrap:anywhere;" + "-webkit-user-select:text;user-select:text;-webkit-touch-callout:default");
      var esc4 = text.replace(/[&<>"]/g, function(c) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;"
        }[c];
      });
      pre.innerHTML = esc4 ? esc4.replace(/https?:\/\/[^\s<>"'（）()【】，。]+/g, function(u) {
        return '<a href="' + u + '" target="_blank" rel="noopener noreferrer" style="color:var(--accent-text,#4A72B8);text-decoration:underline">' + u + "</a>";
      }) : "还没有内容。";
      ov.append(bar, pre);
      document.body.append(ov);
      pre.scrollTop = pre.scrollHeight;
      close.onclick = function() {
        ov.remove();
      };
      all.onclick = function() {
        var done = function() {
          all.textContent = "复制好了";
          setTimeout(function() {
            all.textContent = "全部复制";
          }, 1500);
        };
        var fallback = function() {
          var r = document.createRange();
          r.selectNodeContents(pre);
          var s = getSelection();
          s.removeAllRanges();
          s.addRange(r);
          try {
            document.execCommand("copy");
            done();
          } catch (e) {
            tip.textContent = "复制不了，长按自己选吧";
          }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
      };
    }
    function liveHerRoom(text) {
      var row = h("div", "display:flex;gap:7px;margin:3px 0;padding:2px 12px;background:" + T_HER + ";color:" + T_TXT + ";font:12px/1.6 " + MONO + ";white-space:pre-wrap;overflow-wrap:anywhere");
      row.append(h("span", "flex:none;color:" + T_DIM, "〉"));
      row.append(h("div", "flex:1;min-width:0", text));
      if (roomTermEl) wsBody.insertBefore(row, roomTermEl); else wsBody.append(row);
      wsBody.scrollTop = wsBody.scrollHeight;
    }
    function xterm256(n, isBg) {
      n = n | 0;
      if (n < 16) {
        if (n === 0) return isBg ? "var(--wt-bg)" : "var(--wt-txt)";
        if (n === 7 || n === 15) return isBg ? "var(--wt-her)" : "var(--wt-txt)";
        return [ "var(--wt-bg)", "#C25B36", "#3E8E57", "#B98A2E", "#4A72B8", "#9A5BA8", "#3E8E8E", "var(--wt-txt)", "var(--wt-dim)", "#D97757", "#6BAF7B", "#D4A64A", "#6B92D8", "#B87BC4", "#5BAFAF", "var(--wt-txt)" ][n];
      }
      if (n >= 232 && n <= 237) return isBg ? "var(--wt-her)" : "var(--wt-txt)";
      if (n >= 250) return isBg ? "var(--wt-her)" : "var(--wt-txt)";
      if (n === 16) return isBg ? "var(--wt-bg)" : "var(--wt-txt)";
      if (n < 232) {
        var c = n - 16, r = Math.floor(c / 36), g = Math.floor(c % 36 / 6), b = c % 6;
        var f = function(v) {
          return v ? v * 40 + 55 : 0;
        };
        return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
      }
      var v2 = (n - 232) * 10 + 8;
      return "rgb(" + v2 + "," + v2 + "," + v2 + ")";
    }
    var DOT_COLOR = "#D98BA4";
    function colorDots(html) {
      return html.replace(/●/g, '<span style="color:' + DOT_COLOR + '">●</span>');
    }
    function ansiToHTML(str) {
      var out = "", open = 0, fg = null, bg = null, bold = false, inv = false;
      function esc2(t) {
        return t.replace(/[&<>]/g, function(c) {
          return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;"
          }[c];
        });
      }
      var parts = String(str).split(/\x1b\[([0-9;]*)m/);
      for (var i = 0; i < parts.length; i++) {
        if (i % 2 === 0) {
          if (parts[i]) out += esc2(parts[i]);
          continue;
        }
        var codes = parts[i].split(";").map(function(n) {
          return parseInt(n || "0", 10);
        });
        for (var ci = 0; ci < codes.length; ci++) {
          var c0 = codes[ci];
          if ((c0 === 38 || c0 === 48) && codes[ci + 1] === 5) {
            var col = xterm256(codes[ci + 2], c0 === 48);
            if (c0 === 38) fg = col; else bg = col;
            ci += 2;
            continue;
          }
          if ((c0 === 38 || c0 === 48) && codes[ci + 1] === 2) {
            var rgb = "rgb(" + (codes[ci + 2] | 0) + "," + (codes[ci + 3] | 0) + "," + (codes[ci + 4] | 0) + ")";
            if (c0 === 38) fg = rgb; else bg = rgb;
            ci += 4;
            continue;
          }
          if (c0 === 0) {
            fg = bg = null;
            bold = inv = false;
          } else if (c0 === 1) bold = true; else if (c0 === 22) bold = false; else if (c0 === 7) inv = true; else if (c0 === 27) inv = false; else if (c0 === 39) fg = null; else if (c0 === 49) bg = null; else if (c0 >= 30 && c0 <= 37) fg = xterm256(c0 - 30, false); else if (c0 >= 90 && c0 <= 97) fg = xterm256(c0 - 90 + 8, false); else if (c0 >= 40 && c0 <= 47) bg = xterm256(c0 - 40, true); else if (c0 >= 100 && c0 <= 107) bg = xterm256(c0 - 100 + 8, true);
        }
        while (open > 0) {
          out += "</span>";
          open--;
        }
        var f2 = inv ? "var(--wt-txt)" : fg;
        var b2 = inv ? "var(--wt-her)" : bg;
        if (f2 || b2 || bold) {
          out += "<span" + (inv ? ' data-inv="1"' : "") + ' style="' + (f2 ? "color:" + f2 + ";" : "") + (b2 ? "background:" + b2 + ";" : "") + (bold ? "font-weight:600" : "") + '">';
          open++;
        }
      }
      while (open > 0) {
        out += "</span>";
        open--;
      }
      return out;
    }
    function splitScreen(raw) {
      var lines = String(raw).replace(/\s+$/, "").split("\n");
      function plain(l) {
        return l.replace(/\x1b\[[0-9;]*m/g, "");
      }
      function isRule(l) {
        var t = plain(l).trim();
        return t.length > 7 && /^[─━_\s]+$/.test(t);
      }
      var tail = [];
      var guard = 0;
      while (lines.length && guard++ < 8) {
        var l = lines[lines.length - 1], t = plain(l).trim();
        if (!t) {
          lines.pop();
          continue;
        }
        if (isRule(l) || /^[❯>»]/.test(t) || /⏵|shift\+tab|for agents|to manage|bypass permissions|accept edits|auto mode/i.test(t) || /^Try ".*"/.test(t)) {
          tail.unshift(lines.pop());
          continue;
        }
        break;
      }
      var body = [], blank = 0;
      lines.forEach(function(l) {
        if (!plain(l).trim()) {
          blank++;
          if (blank > 1) return;
        } else blank = 0;
        body.push(l);
      });
      return {
        body: body.join("\n").replace(/\s+$/, ""),
        tail: tail.join("\n")
      };
    }
    function renderBody(raw) {
      return String(raw).split("\n").map(function(line) {
        var html = colorDots(ansiToHTML(line));
        if (html.indexOf('data-inv="1"') === -1 && html.indexOf("background:var(--wt-her)") === -1) return html;
        return '<span style="display:block;background:var(--wt-her);color:var(--wt-txt);' + 'margin:1px -12px;padding:1px 12px">' + html.replace(/background:[^;"]+;?/g, "") + "</span>";
      }).join("\n");
    }
    var roomIdleTicks = 0;
    function roomSchedule(ms) {
      if (roomTimer) clearInterval(roomTimer);
      roomTimer = setInterval(roomPoll, ms);
      roomTickMs = ms;
    }
    var roomTickMs = 1500;
    function roomFast() {
      roomIdleTicks = 0;
      if (roomTickMs !== 1200) roomSchedule(1200);
    }
    var roomTailRaw = "";
    function paintTail() {
      if (!roomTailRaw) {
        roomTail.style.display = "none";
        return;
      }
      roomTail.style.display = "block";
      var typing = wsIn && wsIn.value ? wsIn.value : "";
      var lines = roomTailRaw.split("\n").map(function(l) {
        var plain = l.replace(/\x1b\[[0-9;]*m/g, "");
        if (!typing || !/^\s*[❯>»]/.test(plain.trim())) return ansiToHTML(l);
        var esc3 = typing.replace(/[&<>]/g, function(c) {
          return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;"
          }[c];
        });
        return '<span style="color:var(--wt-green,#6BAF7B)">❯</span> ' + '<span style="color:var(--wt-txt)">' + esc3 + "</span>" + '<span style="background:var(--wt-txt);color:var(--wt-bg)"> </span>';
      });
      roomTail.innerHTML = lines.join("\n");
    }
    function roomPoll() {
      if (!roomOn || roomBusy) return;
      roomBusy = true;
      roomApi("view").then(function(d) {
        roomBusy = false;
        if (!roomOn) return;
        if (d && d.alive) {
          var raw = d.screen || "";
          if (raw !== roomLastBody) {
            roomEnsureScreen();
            roomTerm.write("[2J[H");
            roomTerm.write(raw);
            roomLastBody = raw;
            roomIdleTicks = 0;
            if (roomTickMs !== 1200) roomSchedule(1200);
          } else {
            roomIdleTicks++;
            if (roomIdleTicks === 4 && roomTickMs !== 4e3) roomSchedule(4e3);
          }
          if (wsMode) wsMode.textContent = "";
        } else if (d && !d.alive) {
          roomEnsureScreen();
          if (roomTerm) {
            roomTerm.write("[2J[H");
            roomTerm.write("房间不在了（闲置自动收了）。说句话我就重新起一个。");
          }
        }
      }).catch(function() {
        roomBusy = false;
      });
    }
    function roomCols() {
      var probe = h("span", "position:absolute;visibility:hidden;white-space:pre;font:12px " + MONO, "0".repeat(50));
      wsBody.append(probe);
      var per = probe.getBoundingClientRect().width / 50;
      probe.remove();
      var usable = wsBody.clientWidth - 4;
      if (!per || !usable) return 50;
      return Math.max(30, Math.min(200, Math.floor(usable / per)));
    }
    function roomRows() {
      return Math.max(12, Math.min(80, Math.floor(wsBody.clientHeight / (12 * 1.45)) || 30));
    }
    var roomGestureAt = 0;
    function roomGesture(dir) {
      if (!roomOn) return;
      var now = Date.now();
      if (now - roomGestureAt < 400) return;
      roomGestureAt = now;
      roomPinned = false;
      roomSend("", [ dir > 0 ? "PageUp" : "PageDown" ]);
    }
    wsBody.addEventListener("touchmove", function() {
      roomScrollAt = Date.now();
    }, {
      passive: true
    });
    wsBody.addEventListener("wheel", function() {
      roomScrollAt = Date.now();
    }, {
      passive: true
    });
    wsBody.addEventListener("wheel", function(e) {
      if (!roomOn) return;
      if (e.deltaY < 0 && wsBody.scrollTop <= 0) roomGesture(1); else if (e.deltaY > 0 && wsBody.scrollTop + wsBody.clientHeight >= wsBody.scrollHeight - 1) roomGesture(-1);
    }, {
      passive: true
    });
    var touchY0 = null;
    wsBody.addEventListener("touchstart", function(e) {
      touchY0 = e.touches && e.touches[0] ? e.touches[0].clientY : null;
    }, {
      passive: true
    });
    wsBody.addEventListener("touchmove", function(e) {
      if (!roomOn || touchY0 == null || !e.touches || !e.touches[0]) return;
      var dy = e.touches[0].clientY - touchY0;
      if (dy > 60 && wsBody.scrollTop <= 0) {
        roomGesture(1);
        touchY0 = e.touches[0].clientY;
      } else if (dy < -60 && wsBody.scrollTop + wsBody.clientHeight >= wsBody.scrollHeight - 1) {
        roomGesture(-1);
        touchY0 = e.touches[0].clientY;
      }
    }, {
      passive: true
    });
    function roomStart() {
      if (roomOn) return;
      roomOn = true;
      if (liveSec) {
        liveSec.remove();
        liveSec = null;
      }
      liveSaid = null;
      wsWelcomeGone();
      roomEnsureScreen();
      if (roomTerm) roomTerm.write("正在起房间…（第一次要十几秒）");
      var roomBoot = roomApi("status").then(function(st) {
        var open = function() {
          return roomApi("open", {
            model: wpModel,
            cols: roomCols(),
            rows: roomRows()
          });
        };
        if (st && st.alive) return open();
        return roomApi("reset").then(open, open);
      });
      roomBoot.then(function() {
        if (!roomThemeSent) {
          roomThemeSent = true;
          var dark = matchMedia("(prefers-color-scheme: dark)").matches;
          var forced = document.documentElement.getAttribute("data-theme");
          if (forced) dark = forced === "dark";
          setTimeout(function() {
            roomSend("/config theme=" + (dark ? "dark" : "light"), [ "Enter" ]);
          }, 2500);
        }
        roomSchedule(1500);
        setTimeout(roomPoll, 1200);
      }).catch(function() {
        if (roomTerm) {
          roomTerm.write("[2J[H");
          roomTerm.write("房间起不来。看看网关活着没。");
        }
      });
    }
    function roomStop() {
      roomOn = false;
      if (roomTimer) {
        clearInterval(roomTimer);
        roomTimer = null;
      }
    }
    function roomSyncTheme() {
      if (roomTerm) roomTerm.options.theme = roomXtermTheme();
    }
    if (matchMedia("(prefers-color-scheme: dark)").addEventListener) {
      matchMedia("(prefers-color-scheme: dark)").addEventListener("change", roomSyncTheme);
    }
    new MutationObserver(function(muts) {
      muts.forEach(function(m) {
        if (m.attributeName === "data-theme") roomSyncTheme();
      });
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: [ "data-theme" ]
    });
    window.wpRoomStop = roomStop;
    document.addEventListener("visibilitychange", function() {
      if (document.hidden) roomStop(); else if (curPage === PAGE_WS && !wide.matches) roomStart();
    });
    function roomSend(text, keys) {
      if (!roomOn) return;
      roomPinned = false;
      roomFast();
      roomApi("send", {
        text: text || "",
        keys: keys || []
      }).then(function() {
        setTimeout(roomPoll, 250);
        setTimeout(roomPoll, 900);
      }).catch(function() {});
    }
    function wsSendImages(files) {
      files = (files || []).filter(Boolean);
      if (!files.length) return;
      var restore = wsClip.innerHTML;
      wsClip.innerHTML = "…";
      wsClip.disabled = true;
      var prep = roomOn ? Promise.resolve() : roomApi("open", {
        model: wpModel,
        cols: roomCols(),
        rows: roomRows()
      }).then(function() {
        if (!roomOn) roomStart();
      });
      Promise.all(files.map(function(f) {
        if (!/^image\//.test(f.type) || typeof _shrinkImage !== "function") return Promise.resolve(f);
        return _shrinkImage(f).catch(function() {
          return f;
        });
      })).then(function(ready) {
        var BATCH = 10, batches = [], ids = [];
        for (var i = 0; i < ready.length; i += BATCH) batches.push(ready.slice(i, i + BATCH));
        return batches.reduce(function(chain, group) {
          return chain.then(function() {
            var fd = new FormData;
            group.forEach(function(f) {
              fd.append("files", f);
            });
            return fetch("/api/upload", {
              method: "POST",
              headers: authHeaders(),
              body: fd
            }).then(function(r) {
              if (!r.ok) return r.json().catch(function() {
                return {};
              }).then(function(j) {
                throw new Error(j.detail || "上传失败 " + r.status);
              });
              return r.json();
            }).then(function(j) {
              (j.attachments || []).forEach(function(a) {
                ids.push(a.path);
              });
            });
          });
        }, Promise.resolve()).then(function() {
          return ids;
        });
      }).then(function(ids) {
        if (!ids.length) throw new Error("没有文件传上去");
        return prep.then(function() {
          return roomApi("attach", {
            upload_ids: ids
          });
        });
      }).then(function(d) {
        if (d && d.error) throw new Error(d.error);
        roomPinned = false;
        roomFast();
        toast((d && d.sent ? d.sent : 0) + " 个文件已递进去，补一句话再回车");
        setTimeout(roomPoll, 300);
        setTimeout(roomPoll, 900);
        if (wsIn && wsIn.focus) wsIn.focus();
      }).catch(function(e) {
        toast(e && e.message || "传图失败");
      }).then(function() {
        wsClip.innerHTML = restore;
        wsClip.disabled = false;
      });
    }
    var wsWelcome = null;
    function wsWelcomeShow() {
      if (wsWelcome) return;
      wsWelcome = h("div", "margin:10px 12px;border:1px solid " + T_ORANGE + ";border-radius:8px;padding:14px 12px 16px;text-align:center");
      wsWelcome.append(h("div", "font:11px " + MONO + ";color:" + T_ORANGE + ";text-align:left;margin:-22px 0 8px 4px;" + "background:" + T_BG + ";display:inline-block;padding:0 6px", "Claude Code"));
      wsWelcome.append(h("div", "font:600 14px " + MONO + ";color:" + T_TXT + ";margin-bottom:10px", "Welcome back!"));
      var crab = h("img", "width:76px;height:auto;display:block;margin:0 auto 10px;image-rendering:pixelated");
      crab.src = "/clawd-idle.gif";
      crab.alt = "clawd";
      wsWelcome.append(crab);
      var meta = h("div", "font:11px/1.7 " + MONO + ";color:" + T_DIM);
      meta.append(h("div", "", WP_MODEL_LABEL[wpModel] || wpModel));
      meta.append(h("div", "", "~/your-project"));
      wsWelcome.append(meta);
      wsBody.insertBefore(wsWelcome, wsBody.firstChild);
    }
    function wsWelcomeGone() {
      if (wsWelcome) {
        wsWelcome.remove();
        wsWelcome = null;
      }
    }
    wsWelcomeShow();
    wsPane.append(wsBar, wsPend, wsBody, wsDock);
    main.append(pgChat, wsPane);
    var wide = window.matchMedia("(min-width: 980px)");
    var PAGE_CHAT = 0, PAGE_WS = 1;
    var curPage = PAGE_CHAT;
    function goPage(i) {
      if (wide.matches) return;
      main.scrollTo({
        left: i * main.clientWidth,
        behavior: "smooth"
      });
    }
    function syncPager() {
      if (wide.matches) {
        pager.style.display = "none";
        main.style.scrollSnapType = "none";
        pgChat.style.width = "50%";
        wsPane.style.width = "50%";
        wsPane.style.borderLeft = "1px solid var(--bg-sunken)";
      } else {
        pager.style.display = "flex";
        main.style.scrollSnapType = "x mandatory";
        pgChat.style.width = "100%";
        wsPane.style.width = "100%";
        wsPane.style.borderLeft = "";
      }
      pgName.textContent = curPage === PAGE_WS ? "工作区" : "对话";
      pager.style.display = wide.matches || curPage === PAGE_CHAT ? "flex" : "none";
      var head = document.querySelector("#workplaceSheet > .sheet-head");
      if (head) head.style.display = wide.matches || curPage === PAGE_CHAT ? "" : "none";
      dotEls.forEach(function(d, i) {
        d.style.opacity = i === curPage ? "1" : ".3";
        d.style.background = i === curPage ? "var(--accent)" : "var(--text-faint)";
      });
      dock.style.display = wide.matches || curPage === PAGE_CHAT ? "" : "none";
    }
    main.addEventListener("scroll", function() {
      if (wide.matches || !main.clientWidth) return;
      var p = Math.round(main.scrollLeft / main.clientWidth);
      if (p === curPage) return;
      curPage = p;
      syncPager();
      if (curPage === PAGE_WS) roomStart(); else roomStop();
    }, {
      passive: true
    });
    if (wide.addEventListener) wide.addEventListener("change", syncPager); else if (wide.addListener) wide.addListener(syncPager);
    var wsLoaded = false;
    function ago(ts) {
      if (!ts) return "";
      var s = Math.floor(Date.now() / 1e3) - ts;
      if (s < 60) return "刚刚";
      if (s < 3600) return Math.floor(s / 60) + " 分钟前";
      if (s < 86400) return Math.floor(s / 3600) + " 小时前";
      var d = new Date(ts * 1e3);
      function pad(n) {
        return (n < 10 ? "0" : "") + n;
      }
      return d.getMonth() + 1 + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    }
    function wsCard(r) {
      var isPending = r.kind === "pending";
      var isOp = r.kind === "op";
      var dotColor = isPending ? T_ORANGE : isOp ? T_DIM : T_GREEN;
      var block = h("div", "flex:none");
      var hdr = h("div", "display:flex;align-items:flex-start;gap:8px;padding:4px 12px;cursor:pointer;user-select:none");
      hdr.onmouseenter = function() {
        hdr.style.background = "rgba(255,255,255,.05)";
      };
      hdr.onmouseleave = function() {
        hdr.style.background = "transparent";
      };
      hdr.append(h("span", "width:7px;height:7px;border-radius:50%;flex:none;margin-top:7px;background:" + dotColor));
      var mid = h("div", "flex:1;min-width:0");
      var line1 = h("div", "display:flex;align-items:baseline;gap:8px");
      line1.append(h("span", "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:12px " + MONO + ";color:" + T_TXT, r.title || ""));
      if (r.kind === "commit") {
        line1.append(h("span", "flex:none;font:11px " + MONO + ";color:" + T_DIM, r.sha));
      } else if (isPending) {
        line1.append(h("span", "flex:none;font:11px " + MONO + ";color:" + T_ORANGE, "待确认"));
      }
      mid.append(line1);
      var line2 = h("div", "font:11px " + MONO + ";color:" + T_DIM + ";overflow:hidden;text-overflow:ellipsis;white-space:nowrap");
      if (isOp) {
        line2.textContent = (r.items || []).map(function(it) {
          return it.verb + (it.target ? " " + it.target : "");
        }).join(" · ") + " · " + ago(r.ts);
      } else {
        var fs = r.files || [];
        line2.textContent = (fs.length ? fs.slice(0, 3).join(" · ") + (fs.length > 3 ? " 等 " + fs.length + " 个" : "") : "") + (r.ts ? " · " + ago(r.ts) : "");
      }
      mid.append(line2);
      hdr.append(mid);
      var chev = h("span", "flex:none;color:" + T_DIM + ";font:11px " + MONO + ";transition:transform .15s;margin-top:3px", "⌄");
      hdr.append(chev);
      block.append(hdr);
      var fold = h("div", "display:none;margin:2px 0 6px 15px;padding-left:11px;border-left:1px solid " + T_LINE);
      fold.style.position = "relative";
      block.append(fold);
      var opened = false, fetched = false;
      hdr.onclick = function() {
        opened = !opened;
        fold.style.display = opened ? "block" : "none";
        chev.style.transform = opened ? "rotate(180deg)" : "";
        if (!opened || fetched) return;
        fetched = true;
        if (isOp) {
          var box = h("div", "padding:4px 0;display:flex;flex-direction:column;gap:4px");
          (r.items || []).forEach(function(it) {
            var row = h("div", "font:11px/1.5 " + MONO + ";color:" + T_DIM + ";word-break:break-all");
            row.append(h("span", "color:" + T_TXT + ";font-weight:600", it.name + " "), h("span", "", it.input || ""));
            box.append(row);
          });
          box.append(h("div", "font:11px " + MONO + ";color:" + T_DIM + ";padding-top:2px", "这类记录只有调用参数，没有 diff（当时的文件内容没留底）。"));
          fold.append(box);
          return;
        }
        var loading = h("div", "padding:4px 0;font:11px " + MONO + ";color:" + T_DIM, "读取中…");
        fold.append(loading);
        var url = "/api/workplace/show?" + (isPending ? "" : "sha=" + encodeURIComponent(r.id));
        fetch(url, {
          headers: authHeaders()
        }).then(function(x) {
          return x.json();
        }).then(function(d) {
          loading.remove();
          if (d.error) {
            fold.append(h("div", "padding:4px 0;font:11px " + MONO + ";color:#FF8A80", d.error));
            return;
          }
          if (d.empty) {
            fold.append(h("div", "padding:4px 0;font:11px " + MONO + ";color:" + T_DIM, "这条没有文本 diff（可能是新文件、二进制或只改了权限）。"));
            return;
          }
          var pre = h("div", "font:11px/1.55 " + MONO + ";max-height:46vh;overflow:auto;padding:2px 0");
          pre.innerHTML = renderDiff(String(d.diff).replace(/^\n+/, ""), true);
          fold.append(pre);
        }).catch(function(e) {
          loading.remove();
          fold.append(h("div", "padding:4px 0;font:11px " + MONO + ";color:#FF8A80", esc(e.message)));
        });
      };
      return block;
    }
    var wsHistBox = null, wsHistToggle = null;
    function ensureHistBox() {
      if (wsHistBox) return;
      wsHistToggle = h("button", "width:100%;text-align:left;padding:7px 12px;border:0;border-top:1px solid " + T_LINE + ";background:transparent;color:" + T_DIM + ";font:11px " + MONO + ";cursor:pointer", "└ 最近的记录");
      wsHistBox = h("div", "display:none;padding:2px 0 6px");
      wsHistToggle.onclick = function() {
        var on = wsHistBox.style.display === "none";
        wsHistBox.style.display = on ? "block" : "none";
        wsHistToggle.textContent = (on ? "┌ " : "└ ") + "最近的记录";
      };
      wsBody.append(wsHistToggle, wsHistBox);
    }
    function loadActivity() {
      wsLoaded = true;
      ensureHistBox();
      wsHistBox.innerHTML = "";
      var tip = h("div", "padding:6px 12px;font:11px " + MONO + ";color:" + T_DIM, "读取中…");
      wsHistBox.append(tip);
      fetch("/api/workplace/activity?limit=20", {
        headers: authHeaders()
      }).then(function(r) {
        return r.json();
      }).then(function(d) {
        tip.remove();
        var list = d && d.records || [];
        if (d && d.error) {
          wsHistBox.append(h("div", "padding:6px 12px;font:11px " + MONO + ";color:#FF8A80", d.error));
          return;
        }
        if (!list.length) {
          wsHistBox.append(h("div", "padding:10px 12px;font:12px " + MONO + ";color:" + T_DIM, "还没有记录。"));
          return;
        }
        list.forEach(function(r) {
          wsHistBox.append(wsCard(r));
        });
        var nCommit = 0, nOp = 0, nPend = 0;
        list.forEach(function(r) {
          if (r.kind === "pending") nPend++; else if (r.kind === "op") nOp++; else nCommit++;
        });
        wsCount.textContent = "project — 提交" + nCommit + " 操作" + nOp + (nPend ? " 待确认" + nPend : "");
        wsHistToggle.textContent = (wsHistBox.style.display === "none" ? "└ " : "┌ ") + "最近的记录（" + list.length + "）";
        wsFoot.textContent = (WP_MODEL_LABEL[wpModel] || wpModel) + " · " + wpEffort + " · " + list.length + " 条记录";
      }).catch(function(e) {
        tip.textContent = "";
        wsBody.append(h("div", "padding:6px 12px;font:11px " + MONO + ";color:#FF8A80", esc(e.message)));
      });
    }
    wsReload.onclick = function() {
      loadActivity();
    };
    function wsRefreshIfLoaded() {
      if (wsLoaded) loadActivity();
    }
    var liveSec = null;
    function liveHer(text) {
      if (roomOn) return;
      wsWelcomeGone();
      if (!liveSec) liveLine("", T_DIM);
      var row = h("div", "display:flex;gap:7px;margin:3px 0;padding:2px 12px;background:" + T_HER + ";color:" + T_TXT + ";font:12px/1.6 " + MONO + ";white-space:pre-wrap;overflow-wrap:anywhere");
      row.append(h("span", "flex:none;color:" + T_DIM, "〉"));
      row.append(h("div", "flex:1;min-width:0", text));
      liveSec.append(row);
      if (curPage === PAGE_WS || wide.matches) scheduleScroll();
    }
    var liveSaid = null;
    function liveLine(text, color, bullet) {
      if (roomOn) return h("div", "");
      if (!liveSec) {
        liveSec = h("div", "flex:none;padding:4px 0 8px");
        wsBody.insertBefore(liveSec, wsBody.firstChild);
      }
      var row = h("div", "padding:1px 12px;font:12px/1.6 " + MONO + ";color:" + (color || T_TXT) + ";word-break:break-all;white-space:pre-wrap", text);
      if (bullet) {
        var wrap = h("div", "display:flex;gap:8px;padding:3px 12px 1px");
        wrap.append(h("span", "flex:none;color:" + T_GREEN + ";font:12px/1.6 " + MONO, "●"));
        row.style.padding = "0";
        row.style.flex = "1";
        row.style.minWidth = "0";
        wrap.append(row);
        liveSec.append(wrap);
        if (curPage === PAGE_WS || wide.matches) scheduleScroll();
        return row;
      }
      liveSec.append(row);
      if (curPage === PAGE_WS || wide.matches) scheduleScroll();
      return row;
    }
    var _scrollPending = false;
    function scheduleScroll() {
      if (_scrollPending) return;
      _scrollPending = true;
      requestAnimationFrame(function() {
        _scrollPending = false;
        wsBody.scrollTop = wsBody.scrollHeight;
      });
    }
    function liveReset() {
      liveSaid = null;
    }
    function setRunning(on) {
      dotEls[PAGE_WS].classList[on ? "add" : "remove"]("wp-dot-live");
      wsDot.style.opacity = on ? "1" : "0";
      setStatus(on ? "正在想…" : "等你说");
    }
    function setStatus(text) {
      if (statusLine) statusLine.textContent = text;
    }
    function preflightText(p) {
      var L = [];
      L.push("这次会推到 GitHub（公开仓库）：");
      L.push("· " + p.files.length + " 个文件" + (p.ahead && p.ahead !== "0" ? "（另有 " + p.ahead + " 个没推的提交）" : ""));
      L.push("  " + p.files.slice(0, 8).join("\n  ") + (p.files.length > 8 ? "\n  …" : ""));
      var warn = [];
      if (p.bad_files.length) warn.push("✗ 不该进仓库的文件：" + p.bad_files.join(" "));
      if (p.secret_lines) warn.push("✗ 有 " + p.secret_lines + " 行像密钥（内容不显示）");
      if (p.domains.length) warn.push("! 域名：" + p.domains.join(" "));
      if (p.abs_paths.length) warn.push("! 绝对路径：" + p.abs_paths.slice(0, 5).join(" "));
      if (p.ips.length) warn.push("! IP：" + p.ips.join(" "));
      if (p.emails.length) warn.push("! 邮箱：" + p.emails.join(" "));
      L.push("");
      L.push(warn.length ? "会新暴露：\n" + warn.join("\n") : "没扫到域名 / 路径 / IP / 邮箱 / 密钥。");
      L.push("");
      L.push("确定提交并推送？");
      return L.join("\n");
    }
    function commitAndPush(msg, cb) {
      fetch("/api/workplace/preflight", {
        headers: authHeaders()
      }).then(function(r) {
        return r.json();
      }).catch(function() {
        return {
          error: "请求失败"
        };
      }).then(function(p) {
        var text = p && !p.error && p.files ? preflightText(p) : "推前检查没跑成（" + (p && p.error || "未知") + "），看不到这次会暴露什么。\n\n还是要提交并推送？";
        if (p && p.files && !p.files.length) return cb(new Error("没有改动可提交"));
        if (!confirm(text)) return cb(new Error("已取消，什么都没动"));
        doApply(msg, cb);
      });
    }
    function doApply(msg, cb) {
      fetch("/api/workplace/apply", {
        method: "POST",
        headers: authHeaders({
          "Content-Type": "application/json"
        }),
        body: JSON.stringify({
          message: msg
        })
      }).then(function(r) {
        return r.json();
      }).then(function(d) {
        if (!d.ok) throw new Error(d.error || "提交失败");
        cb(null, d);
      }).catch(function(e) {
        cb(e);
      });
    }
    function applyResultText(d) {
      return d.pushed ? "已提交 " + d.commit + " 并推送，服务重启中…" : "已提交 " + d.commit + "，但没推上去：" + (d.push_error || "未知原因") + "（提交还在本地，回终端 git push 就行）";
    }
    function syncPending(d) {
      var changed = d && d.changed || [];
      wsPend.style.display = d && !d.clean && changed.length ? "flex" : "none";
      if (!changed.length) return;
      var files = changed.map(function(x) {
        return x.file;
      });
      wsPendTxt.textContent = changed.length + " 个文件待提交 · " + files.slice(0, 3).join(" ") + (files.length > 3 ? " …" : "");
    }
    wsPendBtn.onclick = function() {
      var m = prompt("这次改动写句说明（会写进 git 提交记录）", "workplace: ");
      if (m === null) return;
      wsPendBtn.textContent = "提交中…";
      wsPendBtn.style.opacity = ".6";
      commitAndPush(m, function(err, d) {
        wsPendBtn.textContent = "提交并推送";
        wsPendBtn.style.opacity = "1";
        if (err) {
          toast(err.message);
          return;
        }
        toast(applyResultText(d));
        liveLine("$ git commit && git push", T_DIM);
        liveLine(applyResultText(d), d.pushed ? T_GREEN : T_ORANGE);
        wsPend.style.display = "none";
        setTimeout(wsRefreshIfLoaded, 6200);
      });
    };
    function toBottom() {
      flow.scrollTop = flow.scrollHeight;
    }
    function stampOn(wrap, align) {
      var d = new Date;
      var t = (d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes();
      var el = h("div", "font:11px var(--font-sans);color:var(--text-time);padding:0 4px;text-align:" + align, t);
      wrap._wpTime = el;
      wrap.append(el);
    }
    function bubbleHer(text) {
      var wrap = h("div", "display:flex;flex-direction:column;align-items:flex-end;gap:4px");
      var b = h("div", "max-width:78%;background:var(--bubble-her,var(--accent));color:var(--text-primary);border-radius:18px 18px 4px 18px;padding:9px 13px;font:14px/1.6 var(--font-sans);white-space:pre-wrap;word-break:break-word", text);
      wrap.append(b);
      stampOn(wrap, "right");
      flow.append(wrap);
      toBottom();
      return b;
    }
    function bubbleHim() {
      var wrap = h("div", "display:flex;flex-direction:column;align-items:flex-start;gap:6px");
      var b = h("div", "max-width:88%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-primary);border-radius:18px 18px 18px 4px;padding:10px 13px;font:14px/1.65 var(--font-sans);white-space:pre-wrap;word-break:break-word");
      wrap.append(b);
      stampOn(wrap, "left");
      flow.append(wrap);
      toBottom();
      return {
        wrap: wrap,
        body: b
      };
    }
    function toolLine(parent, name, input) {
      setStatus("正在用 " + name + "…");
      var row = h("div", "display:flex;align-items:center;gap:7px;padding:5px 11px;background:var(--bg-sunken);border-radius:10px;font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--text-secondary);max-width:88%;box-sizing:border-box");
      var dot = h("span", "width:14px;height:14px;border-radius:50%;background:#6BAF7B;color:#fff;display:grid;place-items:center;flex:none");
      dot.innerHTML = CHECK;
      var txt = h("span", "flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap", name + " · " + input);
      row.append(dot, txt);
      parent.insertBefore(row, parent.firstChild);
      toBottom();
    }
    function diffCard(d, ops) {
      ops = ops || [];
      if (d.clean && !ops.length) return;
      var card = h("div", "align-self:flex-start;width:100%;max-width:88%;background:var(--bg-surface);border:1px solid var(--border);border-radius:18px;overflow:hidden");
      var hdr = h("div", "display:flex;align-items:flex-start;gap:11px;padding:14px 14px 10px;cursor:pointer;user-select:none");
      var circle = h("span", "width:30px;height:30px;border-radius:10px;background:" + (d.clean ? "var(--text-faint)" : "var(--text-primary)") + ";color:#6BAF7B;display:grid;place-items:center;flex:none");
      circle.innerHTML = CHECK;
      var n = (d.changed || []).length;
      var titleWrap = h("div", "flex:1;min-width:0");
      titleWrap.append(h("div", "font:600 15px var(--font-sans);color:var(--text-primary)", d.clean ? "没有改动" : ops.length ? ops.length + " 个操作 · 完成" : n + " 个文件 · 待确认"));
      var sub = h("div", "display:flex;align-items:center;gap:5px;margin-top:3px;font:12px " + MONO + ";color:var(--text-faint)");
      sub.append(h("span", "width:6px;height:6px;border-radius:50%;background:var(--text-faint);flex:none"), h("span", "", "opus"));
      titleWrap.append(sub);
      var chev = h("span", "width:28px;height:28px;flex:none;display:grid;place-items:center;border-radius:50%;background:var(--bg-sunken);color:var(--text-secondary);font:12px var(--font-sans);transition:transform .15s", "⤢");
      hdr.append(circle, titleWrap, chev);
      card.append(hdr);
      if (d.clean) {
        flow.append(card);
        toBottom();
        return;
      }
      var tabRow = h("div", "display:flex;align-items:center;gap:8px;padding:0 14px 8px");
      var tab = h("span", "display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:var(--bg-primary);border:1px solid var(--border);font:600 12px var(--font-sans);color:var(--text-primary)");
      tab.append(h("span", "font:11px " + MONO + ";color:var(--text-faint)", ">_"), h("span", "", "终端"));
      var st = h("span", "margin-left:auto;display:inline-flex;align-items:center;gap:5px;font:12px var(--font-sans);color:var(--text-secondary)");
      st.append(h("span", "width:6px;height:6px;border-radius:50%;background:#6BAF7B;flex:none"), h("span", "", "完成"));
      tabRow.append(tab, st);
      card.append(tabRow);
      var lines = ops.length ? ops.map(function(t) {
        return t.name + " " + (t.input || "");
      }) : (d.changed || []).map(function(x) {
        return x.status + " " + x.file;
      });
      var term = h("div", "margin:0 14px;padding:10px 12px;background:#1a1816;border-radius:14px;display:flex;flex-direction:column;gap:7px;max-height:38vh;overflow:auto");
      lines.slice(0, 8).forEach(function(t) {
        var row = h("div", "display:flex;align-items:center;gap:9px;min-width:0");
        var ck = h("span", "color:#6BAF7B;flex:none;display:grid;place-items:center");
        ck.innerHTML = CHECK;
        row.append(ck, h("span", "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:12px/1.5 " + MONO + ";color:#C9C3BB", t));
        term.append(row);
      });
      if (lines.length > 8) term.append(h("div", "font:12px " + MONO + ";color:var(--text-faint);padding-left:22px", "… 还有 " + (lines.length - 8) + " 条"));
      card.append(term);
      var chips = h("div", "display:flex;flex-wrap:wrap;gap:8px;padding:11px 14px 0");
      (d.changed || []).forEach(function(x) {
        var c = h("span", "display:inline-flex;align-items:center;gap:5px;font:12px " + MONO + ";color:var(--text-secondary);max-width:100%");
        c.append(h("span", "font-size:11px;opacity:.6", "📄"), h("span", "overflow:hidden;text-overflow:ellipsis;white-space:nowrap", x.file));
        chips.append(c);
      });
      card.append(chips);
      var barRow = h("div", "display:flex;align-items:center;gap:11px;padding:11px 14px 0");
      var bar = h("div", "flex:1;height:3px;border-radius:2px;background:#6BAF7B");
      barRow.append(bar, h("span", "font:12px var(--font-sans);color:var(--text-faint);flex:none", ops.length ? "完成 · " + ops.length + " 个操作" : n + " 个文件"));
      card.append(barRow);
      var fold = h("div", "display:none;margin-top:11px;font:11px/1.55 " + MONO + ";max-height:38vh;overflow:auto;border-top:1px solid var(--bg-sunken);border-bottom:1px solid var(--bg-sunken)");
      fold.innerHTML = renderDiff(d.diff || "(新文件，没有 diff)");
      card.append(fold);
      var moreWrap = h("div", "padding:11px 14px 0");
      var more = h("button", "display:inline-flex;align-items:center;gap:7px;padding:9px 14px;border:none;border-radius:12px;background:var(--bg-sunken);color:var(--text-primary);font:600 13px var(--font-sans);cursor:pointer");
      more.append(h("span", "", "⤢"), h("span", "", "查看全部"));
      moreWrap.append(more);
      card.append(moreWrap);
      function toggle() {
        var open = fold.style.display !== "none";
        fold.style.display = open ? "none" : "";
        more.lastChild.textContent = open ? "查看全部" : "收起";
        chev.style.transform = open ? "" : "rotate(180deg)";
      }
      more.onclick = toggle;
      hdr.onclick = toggle;
      var acts = h("div", "display:flex;gap:8px;padding:11px 14px 13px");
      var apply = h("button", "flex:1;padding:9px;border:none;border-radius:11px;background:#1a7f37;color:#fff;font:600 13px var(--font-sans);cursor:pointer", "提交并推送");
      var reject = h("button", "padding:9px 13px;border:1px solid #cf222e;border-radius:11px;background:transparent;color:#cf222e;font:600 13px var(--font-sans);cursor:pointer", "一键还原");
      acts.append(apply, reject);
      card.append(acts);
      apply.onclick = function() {
        var m = prompt("这次改动写句说明（会写进 git 提交记录）", "workplace: ");
        if (m === null) return;
        apply.textContent = "提交中…";
        apply.style.opacity = ".6";
        commitAndPush(m, function(err, d2) {
          if (err) {
            toast("失败: " + err.message);
            apply.textContent = "提交并推送";
            apply.style.opacity = "1";
            return;
          }
          toast(applyResultText(d2));
          acts.remove();
          card.append(h("div", "padding:11px 14px;font:12px var(--font-sans);color:" + (d2.pushed ? "#1a7f37" : "#B85C38"), applyResultText(d2)));
          setTimeout(function() {
            loadDiff();
          }, 6e3);
          setTimeout(wsRefreshIfLoaded, 6200);
        });
      };
      reject.onclick = function() {
        if (!confirm("把所有改动还原？他这次改的东西会全部丢掉，撤不回来。")) return;
        fetch("/api/workplace/reject", {
          method: "POST",
          headers: authHeaders()
        }).then(function(r) {
          return r.json();
        }).then(function(d2) {
          toast("已还原");
          if (d2.untracked && d2.untracked.length) {
            alert("这些是新建的文件，没有自动删除（可能是你自己放的）：\n" + d2.untracked.join("\n"));
          }
          acts.remove();
          card.append(h("div", "padding:11px 14px;font:12px var(--font-sans);color:var(--text-faint)", "已还原，这次的改动都没了。"));
          wsRefreshIfLoaded();
        }).catch(function(e) {
          toast("失败: " + e.message);
        });
      };
      flow.append(card);
      toBottom();
    }
    function replay(list) {
      list.forEach(function(m) {
        if (m.who === "her") bubbleHer(m.text); else if (m.who === "him") {
          var hb = bubbleHim();
          hb.body.textContent = m.text;
          (m.tools || []).forEach(function(t) {
            toolLine(hb.wrap, t.name, t.input);
          });
        } else if (m.who === "diff") diffCard(m.diff);
      });
    }
    function replayTerm(list) {
      list.forEach(function(m) {
        if (m.who === "her") {
          liveSaid = null;
          liveHer(m.text);
        } else if (m.who === "him") {
          (m.tools || []).forEach(function(t) {
            liveLine("└ " + t.name + " " + (t.input || ""), T_DIM);
          });
          if (m.text) {
            liveSaid = null;
            liveLine(m.text, T_TXT, true);
            liveSaid = null;
          }
        } else if (m.who === "diff") {
          liveLine("└ 改动（" + (m.diff && m.diff.changed || []).length + " 个文件）", T_DIM);
        }
      });
    }
    replay(convo);
    if (!convo.length) {
      api("/api/workplace/history").then(function(r) {
        return r.json();
      }).then(function(d) {
        var list = d && d.messages || [];
        if (!list.length || convo.length) return;
        convo = list.slice();
        replay(list);
        toBottom();
      }).catch(function() {});
    }
    api("/api/workplace/run").then(function(r) {
      return r.json();
    }).then(function(d) {
      if (!d || !d.running || wpBusy) return;
      wpBusy = true;
      send.textContent = "…";
      send.style.opacity = ".6";
      liveReset();
      setRunning(true);
      liveLine("· 他还在跑上一轮（已经 " + Math.round((d.elapsed_ms || 0) / 1e3) + "s），接回来了", T_DIM);
      var him = bubbleHim();
      var himRec = {
        who: "him",
        text: d.text || "",
        tools: (d.tools || []).slice()
      };
      him.body.textContent = himRec.text;
      himRec.tools.forEach(function(t) {
        var inp = "";
        try {
          inp = JSON.stringify(t.input).slice(0, 70);
        } catch (e) {}
        toolLine(him.wrap, t.name, inp);
      });
      convo.push(himRec);
      wpRunId = d.run_id;
      wpSeq = d.seq || 0;
      wpFollow(api("/api/workplace/stream?run_id=" + encodeURIComponent(d.run_id) + "&from=" + wpSeq), him, himRec, []);
    }).catch(function() {});
    var outSeen = {};
    function pollOutbox(firstRun) {
      api("/api/workplace/outbox").then(function(r) {
        return r.json();
      }).then(function(d) {
        (d.files || []).slice().reverse().forEach(function(f) {
          if (outSeen[f.name]) return;
          outSeen[f.name] = 1;
          if (firstRun) return;
          var wrap = h("div", "display:flex;flex-direction:column;align-items:flex-start;gap:4px");
          var b = h("a", "display:flex;align-items:center;gap:11px;max-width:88%;padding:10px 13px;" + "background:var(--bg-surface);border:1px solid var(--border);border-radius:14px;" + "text-decoration:none;color:var(--text-primary);font:13px var(--font-sans)");
          b.href = "/api/workplace/outbox/file?name=" + encodeURIComponent(f.name);
          b.setAttribute("download", f.name);
          var kb = f.size < 1024 ? f.size + " B" : f.size < 1048576 ? (f.size / 1024).toFixed(1) + " KB" : (f.size / 1048576).toFixed(1) + " MB";
          var _ext = (f.name.match(/\.([^.]+)$/) || [ , "" ])[1].toLowerCase();
          var _tag = _ext === "html" || _ext === "htm" || _ext === "svg" ? "</>" : _ext ? _ext.slice(0, 3).toUpperCase() : "FILE";
          var iconBox = h("span", "width:38px;height:38px;border-radius:11px;background:#3D3A36;color:#F5F2ED;" + "display:grid;place-items:center;font:700 12px var(--font-mono);flex:none", _tag);
          b.append(iconBox);
          var col = h("div", "min-width:0");
          col.append(h("div", "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600", f.name));
          col.append(h("div", "font:11px var(--font-sans);color:var(--text-faint)", kb + " · 点一下下载"));
          b.append(col);
          wrap.append(b);
          flow.append(wrap);
          toBottom();
          liveLine("└ 给你：" + f.name + "（" + kb + "）", T_GREEN);
        });
      }).catch(function() {});
    }
    pollOutbox(true);
    var dock = h("div", "flex:none;padding:8px var(--page-pad) calc(env(safe-area-inset-bottom) + 8px);background:transparent");
    var chipRow = h("div", "display:flex;gap:8px;align-items:center;margin-bottom:8px");
    var mlChip = h("button", "display:flex;align-items:center;gap:5px;padding:5px 11px;border:1px solid var(--border);border-radius:999px;background:var(--bg-surface);color:var(--text-secondary);font:500 12px var(--font-sans);cursor:pointer");
    var fresh = h("button", "margin-left:auto;padding:5px 11px;border:1px solid var(--border);border-radius:999px;background:var(--bg-surface);color:var(--text-secondary);font:500 12px var(--font-sans);cursor:pointer", "新话题");
    chipRow.append(mlChip, fresh);
    dock.append(chipRow);
    var mlBody = h("div", "display:none;max-height:30vh;overflow:auto;border:1px solid var(--border);border-radius:14px;margin-bottom:8px;background:var(--bg-surface)");
    dock.append(mlBody);
    var fileStrip = h("div", "display:none;flex-wrap:wrap;gap:6px;margin-bottom:8px");
    dock.append(fileStrip);
    var atts = [];
    function syncStrip() {
      fileStrip.innerHTML = "";
      fileStrip.style.display = atts.length ? "flex" : "none";
      atts.forEach(function(a, i) {
        var chip = h("span", "display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border:1px solid var(--border);border-radius:999px;background:var(--bg-surface);font:12px var(--font-sans);color:var(--text-secondary);max-width:220px");
        var nm = h("span", "overflow:hidden;text-overflow:ellipsis;white-space:nowrap", a.name);
        var x = h("button", "border:none;background:none;cursor:pointer;color:var(--text-faint);font:12px var(--font-sans);padding:0;line-height:1", "✕");
        x.onclick = function() {
          atts.splice(i, 1);
          syncStrip();
        };
        chip.append(nm, x);
        fileStrip.append(chip);
      });
    }
    var box = h("div", "");
    box.className = "composer-box";
    var composer = h("div", "");
    composer.className = "composer";
    var inputRow = h("div", "");
    inputRow.className = "composer-input-row";
    var actions = h("div", "");
    actions.className = "composer-actions";
    var ta = h("textarea", "");
    ta.className = "wp-input";
    ta.rows = 1;
    ta.setAttribute("enterkeyhint", "send");
    ta.placeholder = "说要改什么…";
    ta.title = "他只能动 Chat-C 自己的代码，改完你确认才生效";
    ta.oninput = function() {
      ta.style.height = "auto";
      ta.style.height = Math.min(ta.scrollHeight, 144) + "px";
    };
    var send = h("button", "", "↑");
    send.className = "wp-send";
    var picker = document.createElement("input");
    picker.type = "file";
    picker.multiple = true;
    picker.style.display = "none";
    var clip = h("button", "cursor:pointer");
    clip.className = "composer-icon composer-circle";
    clip.setAttribute("aria-label", "添加文件");
    if (typeof icon === "function") clip.innerHTML = icon("paperclip"); else clip.textContent = "+";
    clip.title = "发文件给他（图片 / PDF / 任意文件，单个最大 20MB）";
    clip.onclick = function() {
      picker.click();
    };
    picker.onchange = function() {
      var fl = Array.prototype.slice.call(picker.files || []);
      if (!fl.length) return;
      var _clipHTML = clip.innerHTML;
      clip.innerHTML = "…";
      clip.disabled = true;
      Promise.all(fl.map(function(f) {
        if (!/^image\//.test(f.type) || typeof _shrinkImage !== "function") return Promise.resolve(f);
        return _shrinkImage(f).catch(function() {
          return f;
        });
      })).then(function(ready) {
        var BATCH = 10;
        var batches = [];
        for (var i = 0; i < ready.length; i += BATCH) batches.push(ready.slice(i, i + BATCH));
        return batches.reduce(function(chain, group, gi) {
          return chain.then(function() {
            if (batches.length > 1) clip.innerHTML = gi + 1 + "/" + batches.length;
            var fd = new FormData;
            group.forEach(function(f) {
              fd.append("files", f);
            });
            var ac = typeof AbortController === "function" ? new AbortController : null;
            var tmo = ac && setTimeout(function() {
              ac.abort();
            }, 9e4);
            return fetch("/api/upload", {
              method: "POST",
              headers: authHeaders(),
              body: fd,
              signal: ac ? ac.signal : undefined
            }).catch(function(e) {
              throw new Error(e && e.name === "AbortError" ? "上传 90 秒没传完，网络卡住了，再试一次" : "上传没连上服务器：" + (e && e.message || "网络错误"));
            }).then(function(r) {
              clearTimeout(tmo);
              if (!r.ok) return r.json().catch(function() {
                return {};
              }).then(function(j) {
                throw new Error(j.detail || "上传失败 " + r.status);
              });
              return r.json();
            }).then(function(j) {
              (j.attachments || []).forEach(function(a) {
                atts.push({
                  id: a.path,
                  name: a.name || a.filename
                });
              });
              syncStrip();
            });
          });
        }, Promise.resolve()).catch(function(e) {
          toast(e.message || "上传失败");
        }).then(function() {
          clip.innerHTML = _clipHTML;
          clip.disabled = false;
          picker.value = "";
        });
      });
    };
    inputRow.append(ta);
    actions.append(clip, h("span", "flex:1"), send);
    composer.append(inputRow, actions);
    box.append(composer, picker);
    dock.append(box);
    c.append(dock);
    var mlOpen = false, mlLoaded = false;
    function syncMlCount() {
      var n = Object.keys(picked).length;
      mlChip.textContent = n ? "已带主线 " + n + " 条" : "+ 带上主线";
      mlChip.style.color = n ? "var(--accent)" : "var(--text-secondary)";
      mlChip.style.borderColor = n ? "var(--accent)" : "var(--border)";
    }
    function loadMainline() {
      mlBody.innerHTML = '<div style="padding:12px;color:var(--text-faint);font:12px var(--font-sans)">读取中…</div>';
      fetch("/api/workplace/mainline?limit=20", {
        headers: authHeaders()
      }).then(function(r) {
        return r.json();
      }).then(function(d) {
        mlBody.innerHTML = "";
        if (!d.messages || !d.messages.length) {
          mlBody.append(h("div", "padding:14px;color:var(--text-faint);font:13px var(--font-sans)", "主线还没有消息"));
          mlLoaded = true;
          return;
        }
        d.messages.forEach(function(m) {
          var row = h("label", "display:flex;gap:9px;align-items:flex-start;padding:8px 12px;cursor:pointer;border-bottom:1px solid var(--bg-sunken)");
          var cb = document.createElement("input");
          cb.type = "checkbox";
          cb.checked = !!picked[m.id];
          cb.style.cssText = "margin-top:3px;flex:none;accent-color:var(--accent)";
          cb.onchange = function() {
            if (cb.checked) picked[m.id] = true; else delete picked[m.id];
            syncMlCount();
          };
          var who = h("span", "flex:none;font:600 11px var(--font-sans);min-width:26px;color:" + (m.role === "user" ? "var(--accent)" : "var(--text-secondary)"), m.role === "user" ? "我" : "小克");
          var txt = h("span", "flex:1;font:12px/1.5 var(--font-sans);color:var(--text-secondary);word-break:break-word", m.preview + (m.truncated ? "…" : ""));
          row.append(cb, who, txt);
          mlBody.append(row);
        });
        mlLoaded = true;
      }).catch(function(e) {
        mlBody.innerHTML = '<div style="padding:12px;color:#cf222e;font:12px var(--font-sans)">' + esc(e.message) + "</div>";
      });
    }
    mlChip.onclick = function() {
      mlOpen = !mlOpen;
      mlBody.style.display = mlOpen ? "block" : "none";
      if (mlOpen && !mlLoaded) loadMainline();
    };
    syncMlCount();
    function loadDiff(ops, _try) {
      _try = _try || 0;
      fetch("/api/workplace/diff", {
        headers: authHeaders()
      }).then(function(r) {
        if (!r.ok) throw new Error("后端返回 " + r.status);
        return r.json();
      }).then(function(d) {
        if (d.error) {
          toast(d.error);
          return;
        }
        syncPending(d);
        if (d.clean) return;
        convo.push({
          who: "diff",
          diff: d,
          ops: ops || []
        });
        diffCard(d, ops);
        wsRefreshIfLoaded();
      }).catch(function() {
        if (_try >= 3) return;
        setTimeout(function() {
          loadDiff(ops, _try + 1);
        }, 2e3 * (_try + 1));
      });
    }
    var wpT0 = 0, wpFirst = 0;
    function secs(ms) {
      var t = Math.round(ms / 1e3);
      return t < 60 ? t + "s" : Math.floor(t / 60) + "m " + t % 60 + "s";
    }
    function clockNow() {
      var d = new Date;
      return (d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes();
    }
    function doSend() {
      var msg = ta.value.trim();
      if (wpBusy) return;
      var ids = Object.keys(picked).map(Number);
      var _upIds = atts.map(function(a) {
        return a.id;
      });
      if (!msg && !_upIds.length && !ids.length) return;
      if (!msg) msg = _upIds.length ? "看看我发给你的文件。" : "看看我挑的这几条。";
      wpBusy = true;
      send.textContent = "…";
      send.style.opacity = ".6";
      liveReset();
      setRunning(true);
      liveSaid = null;
      liveHer(msg);
      wpT0 = Date.now();
      wpFirst = 0;
      convo.push({
        who: "her",
        text: msg
      });
      bubbleHer(msg);
      ta.value = "";
      ta.style.height = "auto";
      var him = bubbleHim();
      var himRec = {
        who: "him",
        text: "",
        tools: []
      };
      convo.push(himRec);
      if (ids.length) {
        him.body.textContent = "";
        toolLine(him.wrap, "主线背景", ids.length + " 条");
      }
      var upIds = _upIds;
      if (upIds.length) toolLine(him.wrap, "附件", upIds.length + " 个");
      atts = [];
      syncStrip();
      wpFollow(fetch("/api/workplace/chat", {
        method: "POST",
        headers: authHeaders({
          "Content-Type": "application/json"
        }),
        body: JSON.stringify({
          message: msg,
          mainline_ids: ids,
          upload_ids: upIds,
          model: wpModel,
          effort: wpEffort
        })
      }), him, himRec, ids);
    }
    var wpRunId = null;
    var wpSeq = 0;
    var wpRetry = 0;
    var wpLive = null;
    var wpStreaming = false;
    var wpTimer = null;
    function wpFollow(p, him, himRec, ids) {
      wpLive = {
        him: him,
        himRec: himRec,
        ids: ids
      };
      clearTimeout(wpTimer);
      wpTimer = null;
      wpStreaming = true;
      p.then(function(r) {
        if (r.status === 429) return r.json().then(function(j) {
          throw new Error(j.error || "超出额度");
        });
        if (!r.ok || !r.body) throw new Error("后端返回 " + r.status);
        var reader = r.body.getReader(), dec = new TextDecoder, buf = "", ev = "", ended = false;
        return function pump() {
          return reader.read().then(function(res) {
            if (res.done) return;
            buf += dec.decode(res.value, {
              stream: true
            });
            var lines = buf.split("\n");
            buf = lines.pop() || "";
            lines.forEach(function(line) {
              if (line.indexOf("event: ") === 0) {
                ev = line.slice(7).trim();
                return;
              }
              if (line.indexOf("data: ") !== 0) return;
              var j;
              try {
                j = JSON.parse(line.slice(6));
              } catch (e) {
                return;
              }
              if (typeof j._i === "number") wpSeq = j._i + 1;
              if (ev === "run") {
                wpRunId = j.run_id;
                wpRetry = 0;
                return;
              }
              if (ev === "done" || ev === "gone") {
                ended = true;
                return;
              }
              if (ev === "delta" && j.text) {
                himRec.text += j.text;
                him.body.textContent = himRec.text;
                toBottom();
                if (!wpFirst && wpT0) {
                  wpFirst = Date.now();
                  liveLine("Thought for " + secs(wpFirst - wpT0), T_DIM);
                }
                if (!liveSaid) liveSaid = liveLine("", T_TXT, true);
                liveSaid.textContent += j.text;
                if (curPage === PAGE_WS || wide.matches) scheduleScroll();
              } else if (ev === "tool_use") {
                var inp = "";
                try {
                  inp = JSON.stringify(j.input).slice(0, 70);
                } catch (e) {}
                himRec.tools.push({
                  name: j.name,
                  input: inp
                });
                toolLine(him.wrap, j.name, inp);
                liveSaid = null;
                liveLine("└ " + j.name + " " + inp, T_DIM);
              } else if (ev === "error") {
                himRec.text += "\n⚠️ " + (j.message || "") + "\n";
                him.body.textContent = himRec.text;
                liveLine("!! " + (j.message || ""), "#FF8A80");
                if (j.restore_text && !ta.value.trim()) {
                  ta.value = j.restore_text;
                  ta.oninput();
                }
              } else if (ev === "usage") liveLine("# 本次 $" + Number(j.cost_usd || 0).toFixed(4), T_DIM);
            });
            return pump();
          });
        }().then(function() {
          wpStreaming = false;
          if (ended) wpFinish(); else wpReconnect();
        });
      }).catch(function(e) {
        wpStreaming = false;
        if (wpRunId) return wpReconnect();
        himRec.text += "\n⚠️ " + e.message;
        him.body.textContent = himRec.text;
        wpFinish();
      });
    }
    function wpReconnect() {
      if (!wpRunId || !wpLive) return wpFinish();
      if (wpStreaming || wpTimer) return;
      var wait = Math.min(1e3 * Math.pow(2, wpRetry++), 15e3);
      liveLine("… 连接断了，" + Math.round(wait / 1e3) + "s 后接回去（他还在跑）", T_DIM);
      wpTimer = setTimeout(function() {
        wpTimer = null;
        if (!wpBusy) return;
        wpFollow(api("/api/workplace/stream?run_id=" + encodeURIComponent(wpRunId) + "&from=" + wpSeq), wpLive.him, wpLive.himRec, wpLive.ids);
      }, wait);
    }
    function wpFinish() {
      if (wpT0) {
        liveSaid = null;
        liveLine("✳ Crunched for " + secs(Date.now() - wpT0) + " · done " + clockNow(), T_DIM);
        wpT0 = 0;
      }
      pollOutbox();
      wsMinPillDone();
      if (!wpLive) return;
      var him = wpLive.him, himRec = wpLive.himRec, ids = wpLive.ids;
      wpLive = null;
      wpRunId = null;
      wpSeq = 0;
      wpRetry = 0;
      clearTimeout(wpTimer);
      wpTimer = null;
      wpStreaming = false;
      wpBusy = false;
      send.textContent = "↑";
      send.style.opacity = "1";
      setRunning(false);
      if (!himRec.text) {
        himRec.text = "（他没说话，直接改了）";
        him.body.textContent = himRec.text;
      }
      if (ids && ids.length) {
        picked = {};
        syncMlCount();
        mlLoaded = false;
        if (mlOpen) loadMainline();
      }
      loadDiff(himRec.tools);
    }
    document.addEventListener("visibilitychange", function() {
      if (document.visibilityState !== "visible" || !wpBusy || !wpLive) return;
      if (wpStreaming) return;
      wpRetry = 0;
      clearTimeout(wpTimer);
      wpTimer = null;
      wpReconnect();
    });
    window.__wpTestCard = diffCard;
    send.onclick = doSend;
    ta.onkeydown = function(e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && window.innerWidth > 700) {
        e.preventDefault();
        doSend();
      }
    };
    fresh.onclick = function() {
      if (!confirm("开一个新话题？他会忘掉刚才聊的上下文。已经改出来的文件不受影响。")) return;
      fetch("/api/workplace/chat", {
        method: "POST",
        headers: authHeaders({
          "Content-Type": "application/json"
        }),
        body: JSON.stringify({
          message: "（新话题）",
          reset: true
        })
      }).then(function() {
        convo = [];
        flow.innerHTML = "";
        picked = {};
        syncMlCount();
        mlLoaded = false;
        if (mlOpen) loadMainline();
        toast("已开新话题");
      });
    };
    syncPager();
    fetch("/api/workplace/diff", {
      headers: authHeaders()
    }).then(function(r) {
      return r.json();
    }).then(function(d) {
      if (d && !d.error) syncPending(d);
    }).catch(function() {});
  };
})();