(function() {
  const saved = localStorage.getItem("chat_theme") || "";
  if (saved === "dark") {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.style.colorScheme = "dark";
  } else if (saved === "light") {
    document.documentElement.dataset.theme = "light";
    document.documentElement.style.colorScheme = "light";
  }
  updateThemeToggle();
  $("themeToggle")?.addEventListener("click", function() {
    const current = document.documentElement.dataset.theme;
    const isDark = current === "dark" || !current && matchMedia("(prefers-color-scheme:dark)").matches;
    var newTheme = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = newTheme;
    document.documentElement.style.colorScheme = newTheme;
    localStorage.setItem("chat_theme", newTheme);
    var mt = document.querySelector('meta[name="theme-color"]');
    if (mt) mt.content = newTheme === "dark" ? "#20201F" : "#F8F8F6";
    updateThemeToggle();
  });
  function updateThemeToggle() {
    const isDark = document.documentElement.dataset.theme === "dark" || !document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme:dark)").matches;
    const knob = $("themeKnob");
    const btn = $("themeToggle");
    if (knob) {
      knob.style.left = isDark ? "20px" : "2px";
      knob.style.background = "#fff";
      knob.style.boxShadow = "0 2px 6px rgba(0,0,0,.15)";
    }
    if (btn) {
      btn.style.background = isDark ? "var(--sp-on,#5E5A55)" : "rgba(120,120,128,.16)";
    }
  }
  matchMedia("(prefers-color-scheme:dark)").addEventListener("change", e => {
    if (!localStorage.getItem("chat_theme")) updateThemeToggle();
  });
})();

(function() {
  updatePlainToggle();
  document.addEventListener("click", function(ev) {
    if (!ev.target.closest || !ev.target.closest("#plainToggle")) return;
    var on = !document.documentElement.classList.contains("ui-plain");
    document.documentElement.classList.toggle("ui-plain", on);
    localStorage.setItem("chat_ui_plain", on ? "1" : "0");
    updatePlainToggle();
    setTimeout(function() {
      location.reload();
    }, 180);
  }, true);
  function updatePlainToggle() {
    var on = document.documentElement.classList.contains("ui-plain");
    if (window._applyChatWall) window._applyChatWall();
    var knob = $("plainKnob"), btn = $("plainToggle");
    if (knob) {
      knob.style.left = on ? "20px" : "2px";
      knob.style.background = "#fff";
      knob.style.boxShadow = "0 2px 6px rgba(0,0,0,.15)";
    }
    if (btn) {
      btn.style.background = on ? "var(--sp-on,#5E5A55)" : "rgba(120,120,128,.16)";
    }
  }
})();

(function() {
  function apply() {
    var chat = document.getElementById("chat");
    if (!chat) return;
    var plain = document.documentElement.classList.contains("ui-plain");
    var drawer = document.getElementById("drawer");
    var rawStored = "", off = false;
    try {
      rawStored = localStorage.getItem("chat_wallpaper") || "";
      off = localStorage.getItem("chat_wall_off") === "1";
    } catch (e) {}
    var custom = rawStored && !off ? rawStored : "";
    var palette = "";
    try {
      palette = document.documentElement.dataset.palette || "";
    } catch (e) {}
    var THEME_WALLS = {
      pup: {
        chat: "/img/pup-chat.jpg?v=1",
        drawer: "/img/pup-drawer.jpg?v=1"
      }
    };
    var theme = THEME_WALLS[palette] || null;
    var chatImg = custom || theme && theme.chat || "";
    var drawerImg = custom || theme && theme.drawer || "";
    var usingTheme = !custom && !!(theme && theme.chat);
    var on = !!(chatImg && !plain);
    var backBtn = document.getElementById("chatWallBack");
    if (backBtn) {
      var can = !!(rawStored && !custom);
      backBtn.style.opacity = can ? "1" : ".35";
      backBtn.style.pointerEvents = can ? "" : "none";
    }
    document.documentElement.classList.toggle("wall-on", on);
    document.documentElement.classList.toggle("wall-theme", on && usingTheme);
    document.documentElement.classList.remove("wall-early");
    document.documentElement.style.removeProperty("--early-wall");
    function paint(el, img, veil) {
      if (!el) return;
      if (img) {
        el.style.backgroundImage = veil ? "linear-gradient(" + veil + "," + veil + "), url(" + img + ")" : "url(" + img + ")";
        el.style.backgroundSize = "cover";
        el.style.backgroundPosition = "center center";
        el.style.backgroundRepeat = "no-repeat";
        el.classList.add("has-wall");
      } else {
        el.style.backgroundImage = "";
        el.style.backgroundSize = "";
        el.style.backgroundPosition = "";
        el.style.backgroundRepeat = "";
        el.classList.remove("has-wall");
      }
    }
    if (on) {
      var veil = usingTheme ? "rgba(255,253,249,.4)" : "";
      paint(chat, chatImg, veil);
      paint(drawer, drawerImg, veil);
    } else {
      paint(chat, "", "");
      paint(drawer, "", "");
    }
    if (window._markPalette) window._markPalette();
  }
  window._applyChatWall = apply;
  apply();
  var pick = document.getElementById("chatWallPick");
  var clear = document.getElementById("chatWallClear");
  var back = document.getElementById("chatWallBack");
  var file = document.getElementById("chatWallFile");
  if (pick && file) pick.onclick = function() {
    file.click();
  };
  if (file) file.onchange = function() {
    var f = (this.files || [])[0];
    this.value = "";
    if (!f) return;
    if (typeof _moStoreImage !== "function") {
      toast("压图那段没加载到");
      return;
    }
    _moStoreImage(f, "chat_wallpaper", function() {
      try {
        localStorage.removeItem("chat_wall_off");
      } catch (e) {}
      apply();
    });
  };
  if (back) back.onclick = function() {
    var has = "";
    try {
      has = localStorage.getItem("chat_wallpaper") || "";
    } catch (e) {}
    if (!has) {
      if (file) file.click();
      return;
    }
    try {
      localStorage.removeItem("chat_wall_off");
    } catch (e) {}
    apply();
  };
  if (clear) clear.onclick = function() {
    try {
      localStorage.removeItem("chat_wallpaper");
      localStorage.removeItem("chat_wall_off");
    } catch (e) {}
    apply();
  };
})();

(function() {
  function mark() {
    var cur = document.documentElement.dataset.palette || "";
    var customOn = false;
    try {
      customOn = !!(localStorage.getItem("chat_wallpaper") && localStorage.getItem("chat_wall_off") !== "1");
    } catch (e) {}
    document.querySelectorAll(".palette-dot").forEach(function(b) {
      b.classList.toggle("on", !customOn && (b.dataset.palette || "") === cur);
    });
    var backBtn = document.getElementById("chatWallBack");
    if (backBtn) backBtn.classList.toggle("wall-active", customOn);
  }
  window._markPalette = mark;
  mark();
  document.addEventListener("click", function(ev) {
    var b = ev.target.closest && ev.target.closest(".palette-dot");
    if (!b) return;
    var p = b.dataset.palette || "";
    if (document.documentElement.classList.contains("ui-plain")) {
      document.documentElement.classList.remove("ui-plain");
      try { localStorage.setItem("chat_ui_plain", "0"); } catch (e) {}
      var pk = document.getElementById("plainKnob"), pb = document.getElementById("plainToggle");
      if (pk) pk.style.left = "2px";
      if (pb) pb.style.background = "rgba(120,120,128,.16)";
    }
    if (p) document.documentElement.dataset.palette = p; else delete document.documentElement.dataset.palette;
    try {
      if (p) localStorage.setItem("chat_palette", p); else localStorage.removeItem("chat_palette");
    } catch (e) {}
    try {
      localStorage.setItem("chat_wall_off", "1");
    } catch (e) {}
    if (window._applyChatWall) window._applyChatWall();
    mark();
  }, true);
})();

function openAtrio() {
  if (!$("atrioOverlay")) {
    var ov = document.createElement("div");
    ov.id = "atrioOverlay";
    ov.style.cssText = "position:fixed;inset:0;z-index:15;background:rgba(0,0,0,.22)";
    ov.onclick = closeAtrioPanel;
    document.body.appendChild(ov);
  }
  $("atrioPanel").style.display = "flex";
  showAtrioList();
}

function closeAtrioPanel() {
  $("atrioPanel").style.display = "none";
  var ov = $("atrioOverlay");
  if (ov) ov.remove();
}

$("closeAtrio").onclick = closeAtrioPanel;

$("atrioBtn")?.addEventListener("click", function() {
  closeDrawer && closeDrawer();
  openAtrio();
});

function _ago(iso) {
  var d = Date.now() - new Date(iso).getTime();
  if (d < 6e4) return "刚刚";
  if (d < 36e5) return Math.floor(d / 6e4) + " 分钟前";
  if (d < 864e5) return Math.floor(d / 36e5) + " 小时前";
  return Math.floor(d / 864e5) + " 天前";
}

async function showAtrioList() {
  $("atrioListView").style.display = "block";
  $("atrioNewView").style.display = "none";
  $("atrioSettingsView").style.display = "none";
  _checkAtrioKey();
  var box = $("atrioList");
  box.innerHTML = '<p style="font:13px var(--font-sans);color:var(--text-faint);padding:8px 2px">读取中…</p>';
  try {
    var r = await api("/api/guest/list");
    var list = await r.json();
    if (!Array.isArray(list) || !list.length) {
      box.innerHTML = '<p style="font:13.5px/1.7 var(--font-sans);color:var(--text-faint);padding:16px 2px">还没有人来过。</p>';
      return;
    }
    box.innerHTML = "";
    list.forEach(function(v) {
      var open = v.status !== "closed" && v.status !== "expired";
      var card = document.createElement("div");
      card.style.cssText = "padding:13px 14px;margin-bottom:10px;border-radius:12px;background:var(--bg-surface);border:1px solid var(--border)";
      var top = document.createElement("div");
      top.style.cssText = "display:flex;align-items:baseline;gap:8px;margin-bottom:6px";
      var nm = document.createElement("span");
      nm.style.cssText = "font:600 14.5px var(--font-sans);color:var(--text-primary)";
      nm.textContent = v.guestName || "（没写名字）";
      var st = document.createElement("span");
      st.style.cssText = "font:11.5px var(--font-sans);color:" + (open ? "var(--accent)" : "var(--text-faint)");
      st.textContent = open ? "进行中" : "已结束";
      var tm = document.createElement("span");
      tm.style.cssText = "margin-left:auto;font:11.5px var(--font-sans);color:var(--text-faint)";
      tm.textContent = _ago(v.createdAt);
      top.appendChild(nm);
      top.appendChild(st);
      top.appendChild(tm);
      card.appendChild(top);
      var body = document.createElement("p");
      body.style.cssText = "font:13.5px/1.65 var(--font-serif,serif);color:var(--text-secondary);white-space:pre-wrap;word-break:break-word";
      body.textContent = v.summary ? v.summary : open ? "还在聊。他聊完会跟你说一声。" : "这次他没留下话。";
      card.appendChild(body);
      var foot = document.createElement("div");
      foot.style.cssText = "display:flex;align-items:center;gap:10px;margin-top:9px";
      var cnt = document.createElement("span");
      cnt.style.cssText = "font:11.5px var(--font-sans);color:var(--text-faint)";
      cnt.textContent = "说了 " + (v.userTurns || 0) + " / " + (v.maxMessages || 0) + " 句";
      foot.appendChild(cnt);
      if (open) {
        var kill = document.createElement("button");
        kill.style.cssText = "margin-left:auto;padding:5px 11px;border:1px solid var(--border-strong,var(--border));border-radius:7px;font:12px var(--font-sans);background:none;color:var(--text-secondary);cursor:pointer";
        kill.textContent = "关掉";
        kill.onclick = async function() {
          kill.disabled = true;
          kill.textContent = "…";
          try {
            await api("/api/guest/" + v.id, {
              method: "DELETE"
            });
            showAtrioList();
          } catch (e) {
            kill.disabled = false;
            kill.textContent = "关掉";
            toast && toast("没关掉");
          }
        };
        foot.appendChild(kill);
      }
      card.appendChild(foot);
      box.appendChild(card);
    });
  } catch (e) {
    box.innerHTML = '<p style="font:13px var(--font-sans);color:var(--text-faint);padding:8px 2px">读不出来。</p>';
  }
}

$("newVisitBtn").onclick = function() {
  $("atrioListView").style.display = "none";
  $("atrioNewView").style.display = "flex";
  $("atrioLinkBox").style.display = "none";
  $("visitName").value = "";
  $("visitName").focus();
};

$("atrioBack").onclick = showAtrioList;

async function _checkAtrioKey() {
  var warn = $("atrioKeyWarning");
  try {
    var r = await api("/api/settings/atrio");
    var d = await r.json();
    warn.style.display = d.configured ? "none" : "block";
  } catch (e) {
    warn.style.display = "none";
  }
}

$("atrioSettingsBtn").onclick = function() {
  $("atrioListView").style.display = "none";
  $("atrioNewView").style.display = "none";
  $("atrioSettingsView").style.display = "flex";
  $("atrioApiKey").value = "";
  $("atrioBaseUrl").value = "";
  $("atrioModel").value = "";
  $("atrioSettingsStatus").style.display = "none";
};

$("atrioSettingsBack").onclick = showAtrioList;

$("saveAtrioSettingsBtn").onclick = async function() {
  var btn = this, key = $("atrioApiKey").value.trim();
  var body = {};
  if (key) body.atrio_api_key = key;
  body.atrio_base_url = $("atrioBaseUrl").value.trim();
  body.atrio_model = $("atrioModel").value.trim();
  btn.disabled = true;
  try {
    var r = await api("/api/settings/atrio", {
      method: "POST",
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error;
    var st = $("atrioSettingsStatus");
    st.textContent = key ? "已保存。" : "已保存（key 没改，留着原来的）。";
    st.style.display = "block";
    $("atrioApiKey").value = "";
  } catch (e) {
    var st2 = $("atrioSettingsStatus");
    st2.textContent = "保存失败，再试一次。";
    st2.style.display = "block";
  } finally {
    btn.disabled = false;
  }
};

$("makeLinkBtn").onclick = async function() {
  var name = $("visitName").value.trim();
  if (!name) {
    $("visitName").focus();
    return;
  }
  var cap = Math.max(1, Math.min(200, parseInt($("visitCap").value) || 40));
  var hrs = Math.max(1, Math.min(72, parseInt($("visitHours").value) || 1));
  var btn = $("makeLinkBtn");
  btn.disabled = true;
  btn.textContent = "生成中…";
  try {
    var r = await api("/api/guest/create", {
      method: "POST",
      body: JSON.stringify({
        guestName: name,
        maxMessages: cap,
        ttlMs: hrs * 36e5
      })
    });
    var d = await r.json();
    if (!d.url) throw Error("no url");
    var full = location.origin + d.url;
    $("atrioLink").textContent = full;
    $("atrioLinkBox").style.display = "block";
    $("copyLinkBtn").onclick = function() {
      navigator.clipboard.writeText(full).then(function() {
        $("copyLinkBtn").textContent = "复制好了";
        setTimeout(function() {
          $("copyLinkBtn").textContent = "复制";
        }, 1600);
      });
    };
  } catch (e) {
    toast && toast("没生成出来");
  }
  btn.disabled = false;
  btn.textContent = "生成链接";
};

$("closeProject").onclick = () => {
  $("projectPanel").style.display = "none";
  var ov = $("projectOverlay");
  if (ov) ov.remove();
};

$("projectsBtn")?.addEventListener("click", async () => {
  closeDrawer();
  if (!$("projectOverlay")) {
    var ov = document.createElement("div");
    ov.id = "projectOverlay";
    ov.style.cssText = "position:fixed;inset:0;z-index:15;background:rgba(0,0,0,.22)";
    ov.onclick = () => {
      $("projectPanel").style.display = "none";
      ov.remove();
    };
    document.body.appendChild(ov);
  }
  $("projectPanel").style.display = "flex";
  showProjectList();
});

$("artifactsBtn")?.addEventListener("click", () => {
  closeDrawer();
  if (typeof renderWorkplaceSheet === "function") renderWorkplaceSheet();
  sheet("workplace", true);
  $("workplaceSheet").classList.add("expanded");
  $("workplaceSheet").style.transform = "";
});

const _closeWp = () => {
  try {
    window.wpRoomStop?.();
  } catch (e) {}
  sheet("workplace", false);
};

$("closeWorkplace")?.addEventListener("click", _closeWp);

$("workplaceOverlay")?.addEventListener("click", _closeWp);

let currentProjectId = null;

function showProjectList() {
  $("projectListView").style.display = "block";
  $("projectDetailView").style.display = "none";
  loadProjects();
}

function showProjectDetail() {
  $("projectListView").style.display = "none";
  $("projectDetailView").style.display = "flex";
}

$("tabFiles").onclick = function() {
  this.style.color = "var(--accent)";
  this.style.borderBottom = "2px solid var(--accent)";
  $("tabInstructions").style.color = "var(--text-secondary)";
  $("tabInstructions").style.borderBottom = "2px solid transparent";
  $("tabFilesContent").style.display = "block";
  $("tabInstructionsContent").style.display = "none";
  $("projectFileEditor").style.display = "none";
};

$("tabInstructions").onclick = function() {
  this.style.color = "var(--accent)";
  this.style.borderBottom = "2px solid var(--accent)";
  $("tabFiles").style.color = "var(--text-secondary)";
  $("tabFiles").style.borderBottom = "2px solid transparent";
  $("tabFilesContent").style.display = "none";
  $("tabInstructionsContent").style.display = "flex";
  $("projectFileEditor").style.display = "none";
  loadProjectInstructions();
};

async function loadProjects() {
  const list = $("projectList");
  list.innerHTML = '<div style="color:var(--text-tertiary);text-align:center;padding:32px">Loading...</div>';
  try {
    const r = await api("/api/projects");
    const data = await r.json();
    if (!data.projects?.length) {
      list.innerHTML = '<div style="color:var(--text-tertiary);text-align:center;padding:40px 20px;font:14px var(--font-sans)">No projects yet<br><span style="font-size:12px">Click "New project" to get started</span></div>';
      return;
    }
    list.innerHTML = data.projects.map(p => {
      var desc = p.description ? '<div style="font:13px var(--font-sans);color:var(--text-tertiary);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + p.description + "</div>" : "";
      return '<div class="project-item" data-pid="' + p.id + '" data-pname="' + p.name.replace(/"/g, "&quot;") + '" data-pdesc="' + (p.description || "").replace(/"/g, "&quot;") + '" style="padding:14px 16px;border:1px solid var(--bg-sunken);border-radius:12px;margin-bottom:6px;cursor:pointer;position:relative">' + '<div style="display:flex;align-items:center;justify-content:space-between"><div style="font:600 15px var(--font-sans);color:var(--text-primary);flex:1">' + p.name + "</div>" + '<div style="display:flex;gap:4px;flex-shrink:0"><button class="proj-edit-btn" data-pid="' + p.id + '" data-pname="' + p.name.replace(/"/g, "&quot;") + '" data-pdesc="' + (p.description || "").replace(/"/g, "&quot;") + '" style="border:none;background:none;cursor:pointer;color:var(--text-tertiary);padding:2px 6px;font-size:14px" title="Edit"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>' + '<button class="proj-del-btn" data-pid="' + p.id + '" style="border:none;background:none;cursor:pointer;color:var(--text-tertiary);padding:2px 6px;font-size:14px" title="Delete"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button></div></div>' + desc + '<div style="font:12px var(--font-sans);color:var(--text-tertiary);margin-top:4px">' + (p.file_count || 0) + " files</div></div>";
    }).join("");
    list.querySelectorAll(".project-item").forEach(el => {
      el.onclick = function(e) {
        if (e.target.closest(".proj-edit-btn") || e.target.closest(".proj-del-btn")) return;
        window.openProject(this.dataset.pid, this.dataset.pname, this.dataset.pdesc);
      };
    });
    list.querySelectorAll(".proj-edit-btn").forEach(btn => {
      btn.onclick = function(e) {
        e.stopPropagation();
        var pid = this.dataset.pid, name = this.dataset.pname, desc = this.dataset.pdesc;
        var newName = prompt("Project name:", name);
        if (!newName || newName === name && desc === (prompt("Description:", desc) || "")) return;
        var newDesc = prompt("Description:", desc) || "";
        api("/api/projects/" + pid, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: newName,
            description: newDesc
          })
        }).then(r => {
          if (r.ok) {
            loadProjects();
            toast("Project updated");
          }
        });
      };
    });
    list.querySelectorAll(".proj-del-btn").forEach(btn => {
      btn.onclick = function(e) {
        e.stopPropagation();
        if (!confirm("Delete this project and all its files?")) return;
        api("/api/projects/" + this.dataset.pid, {
          method: "DELETE"
        }).then(r => {
          if (r.ok) {
            loadProjects();
            toast("Project deleted");
          }
        });
      };
    });
  } catch (e) {
    list.innerHTML = '<div style="color:red;text-align:center;padding:32px">Failed to load</div>';
  }
}

window.openProject = async function(id, name, desc) {
  currentProjectId = id;
  $("projectTitle").textContent = name;
  $("projectDesc").textContent = desc || "";
  showProjectDetail();
  $("tabFiles").onclick();
  loadProjectFiles(id);
};

$("projectBack").onclick = () => {
  currentProjectId = null;
  showProjectList();
};

$("chatInProjectBtn").onclick = () => {
  state.projectId = currentProjectId;
  state.convId = null;
  localStorage.removeItem("chat_conversation");
  $("projectPanel").style.display = "none";
  var ov = $("projectOverlay");
  if (ov) ov.remove();
  const badge = document.getElementById("projectBadge");
  if (badge) badge.remove();
  const b = document.createElement("div");
  b.id = "projectBadge";
  b.style.cssText = "position:absolute;top:8px;left:50%;transform:translateX(-50%);font:12px var(--font-sans);color:var(--text-tertiary);padding:4px 12px;border-radius:20px;border:1px solid var(--bg-sunken);background:var(--bg-surface);z-index:4;pointer-events:none";
  b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="vertical-align:-3px;margin-right:4px"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg> ' + $("projectTitle").textContent;
  document.querySelector("#app")?.prepend(b);
  resetEmpty();
};

async function loadProjectFiles(pid) {
  const list = $("projectFileList");
  list.innerHTML = '<div style="color:var(--text-tertiary);text-align:center;padding:16px">Loading...</div>';
  try {
    const r = await api("/api/projects/" + pid + "/files");
    const data = await r.json();
    if (!data.files?.length) {
      list.innerHTML = '<div style="color:var(--text-tertiary);text-align:center;padding:16px;font:13px var(--font-sans)">No files yet</div>';
      return;
    }
    list.innerHTML = data.files.map(f => '<div class="project-file-item" data-pid="' + pid + '" data-fid="' + f.id + '" data-fname="' + f.filename.replace(/"/g, "&quot;") + '" style="padding:10px 12px;border:1px solid var(--bg-sunken);border-radius:8px;margin-bottom:4px;cursor:pointer;display:flex;align-items:center;gap:8px">' + '<span style="font:14px var(--font-sans);flex:1;color:var(--text-primary)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="vertical-align:-2px;margin-right:4px"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> ' + f.filename + "</span>" + '<span style="font:11px var(--font-sans);color:var(--text-tertiary)">' + (f.size || 0) + "B</span>" + '<button class="file-del-btn" data-pid="' + pid + '" data-fid="' + f.id + '" style="border:none;background:none;color:var(--text-tertiary);cursor:pointer;font-size:14px;padding:2px 6px">×</button></div>').join("");
    list.querySelectorAll(".project-file-item").forEach(el => {
      el.onclick = function(e) {
        if (!e.target.classList.contains("file-del-btn")) window.openProjectFile(this.dataset.pid, this.dataset.fid, this.dataset.fname);
      };
    });
    list.querySelectorAll(".file-del-btn").forEach(btn => {
      btn.onclick = function(e) {
        e.stopPropagation();
        window.deleteProjectFile(this.dataset.pid, this.dataset.fid);
      };
    });
  } catch (e) {
    list.innerHTML = '<div style="color:red;padding:16px">Failed</div>';
  }
}

async function loadProjectInstructions() {
  try {
    const r = await api("/api/projects/" + currentProjectId + "/files");
    const data = await r.json();
    const instrFile = (data.files || []).find(f => f.filename === "INSTRUCTIONS.md");
    if (instrFile) {
      const r2 = await api("/api/projects/" + currentProjectId + "/files/" + instrFile.id);
      const fdata = await r2.json();
      $("projectInstructions").value = fdata.content || "";
    } else {
      $("projectInstructions").value = "";
    }
  } catch (e) {
    $("projectInstructions").value = "";
  }
}

$("saveInstructionsBtn").onclick = async function() {
  const content = $("projectInstructions").value;
  try {
    const r = await api("/api/projects/" + currentProjectId + "/files", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        filename: "INSTRUCTIONS.md",
        content: content
      })
    });
    if (r.ok) toast("Instructions saved");
  } catch (e) {
    toast("Save failed");
  }
};

window.openProjectFile = async function(pid, fid, name) {
  try {
    const r = await api("/api/projects/" + pid + "/files/" + fid);
    const data = await r.json();
    $("projectFileName").textContent = name;
    $("projectFileContent").value = data.content || "";
    $("projectFileEditor").style.display = "flex";
    $("tabFilesContent").style.display = "none";
    $("projectFileEditor")._pid = pid;
    $("projectFileEditor")._fid = fid;
    var isWeb = /\.(html|htm|css|js|mjs)$/i.test(name);
    $("previewFileBtn").style.display = isWeb ? "" : "none";
    $("projectFilePreview").style.display = "none";
    $("projectFileContent").style.display = "";
  } catch (e) {
    toast("Read failed");
  }
};

$("previewFileBtn").onclick = function() {
  var content = $("projectFileContent").value;
  var name = $("projectFileName").textContent;
  if (/\.html?$/i.test(name)) {
    $("projectFileContent").style.display = "none";
    $("projectFilePreview").style.display = "";
    var blob = new Blob([ content ], {
      type: "text/html"
    });
    $("projectFilePreview").src = URL.createObjectURL(blob);
  } else {
    $("projectFileContent").style.display = "none";
    $("projectFilePreview").style.display = "";
    var tag = /\.css$/i.test(name) ? "<style>" + content + "</style>" : "<script>" + content + "<\/script>";
    var wrap = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>' + tag + "</body></html>";
    var blob = new Blob([ wrap ], {
      type: "text/html"
    });
    $("projectFilePreview").src = URL.createObjectURL(blob);
  }
};

$("saveFileBtn").onclick = async function() {
  const ed = $("projectFileEditor");
  const pid = ed._pid, fid = ed._fid;
  const content = $("projectFileContent").value;
  try {
    const r = await api("/api/projects/" + pid + "/files/" + fid, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        content: content
      })
    });
    if (r.ok) {
      toast("Saved");
      $("projectFileEditor").style.display = "none";
      $("tabFilesContent").style.display = "block";
      loadProjectFiles(pid);
    }
  } catch (e) {
    toast("Save failed");
  }
};

$("addFileBtn").onclick = function() {
  const fname = prompt("File name (e.g. memories.md):");
  if (!fname) return;
  api("/api/projects/" + currentProjectId + "/files", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      filename: fname,
      content: ""
    })
  }).then(r => {
    if (r.ok) {
      loadProjectFiles(currentProjectId);
      toast("File created");
    }
  });
};

$("newProjectBtn").onclick = function() {
  const name = prompt("Project name:");
  if (!name) return;
  const desc = prompt("Description (optional):") || "";
  api("/api/projects", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      name: name,
      description: desc
    })
  }).then(r => {
    if (r.ok) {
      loadProjects();
      toast("Project created");
    }
  });
};

window.deleteProjectFile = async function(pid, fid) {
  if (!confirm("Delete this file?")) return;
  const r = await api("/api/projects/" + pid + "/files/" + fid, {
    method: "DELETE"
  });
  if (r.ok) {
    loadProjectFiles(pid);
    toast("Deleted");
  }
};