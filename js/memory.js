console.log("[memory] v2 — anthropic editorial memory browser");

var _memoryView = "breath";

var _memoryText = "";

var _memoryWanderMode = "flotsam";

var _memoryRecall = null;

var _memorySearchTerm = "";

var _memorySearchTimer = null;

function openMemoryPanel() {
  try {
    closeDrawer();
  } catch (e) {}
  $("memoryPanel").style.display = "flex";
  $("memoryPanel").setAttribute("aria-hidden", "false");
  _loadBreath();
}

function closeMemoryPanel() {
  $("memoryPanel").style.display = "none";
  $("memoryPanel").setAttribute("aria-hidden", "true");
}

async function _loadBreath() {
  _memoryView = "breath";
  _renderMemoryShell();
  $("memoryContent").innerHTML = '<div class="mem-loading"><span class="mem-dot-spin"></span>Breathing...</div>';
  try {
    var r = await api("/api/memory/breath");
    if (!r.ok) throw Error();
    var data = await r.json();
    _memoryText = data.text || "";
    _renderMemoryContent();
  } catch (e) {
    $("memoryContent").innerHTML = '<p class="mem-error">Engine unreachable. Memories sleep.</p>';
  }
}

function _memorySearchInputChanged() {
  _memorySearchTerm = $("memorySearchInput")?.value || "";
  clearTimeout(_memorySearchTimer);
  _memorySearchTimer = setTimeout(function() {
    if (_memoryView === "recall") {
      _loadRecall();
      return;
    }
    _searchMemory();
  }, 300);
}

function _renderShellIfViewChanged(prev) {
  if (prev !== _memoryView) _renderMemoryShell();
}

async function _searchMemory() {
  var q = ($("memorySearchInput")?.value || "").trim();
  _memorySearchTerm = q;
  if (!q) {
    _loadBreath();
    return;
  }
  var _prev = _memoryView;
  _memoryView = "trace";
  _renderShellIfViewChanged(_prev);
  $("memoryContent").innerHTML = '<div class="mem-loading"><span class="mem-dot-spin"></span>Tracing...</div>';
  try {
    var r = await api("/api/memory/trace?q=" + encodeURIComponent(q));
    if (!r.ok) throw Error();
    var data = await r.json();
    _memoryText = data.text || "";
    _renderMemoryContent();
  } catch (e) {
    $("memoryContent").innerHTML = '<p class="mem-error">Search failed</p>';
  }
}

async function _loadWander(mode) {
  _memoryView = "wander";
  _memoryWanderMode = mode;
  _renderMemoryShell();
  $("memoryContent").innerHTML = '<div class="mem-loading"><span class="mem-dot-spin"></span>Drifting...</div>';
  try {
    var r = await api("/api/memory/wander?mode=" + mode);
    if (!r.ok) throw Error();
    var data = await r.json();
    _memoryText = data.text || "";
    _renderMemoryContent();
  } catch (e) {
    $("memoryContent").innerHTML = '<p class="mem-error">Wander failed</p>';
  }
}

function _quickRecall(word) {
  var inp = $("memorySearchInput");
  if (inp) inp.value = word;
  _memorySearchTerm = word;
  _loadRecall();
}

async function _loadRecall() {
  var q = ($("memorySearchInput")?.value || "").trim();
  _memorySearchTerm = q;
  var _prev = _memoryView;
  _memoryView = "recall";
  _renderShellIfViewChanged(_prev);
  if (!q) {
    $("memoryContent").innerHTML = '<div class="mem-empty">说一句话，看看会勾起什么。<br>' +
      '<span style="opacity:.75">这不是搜索——是引擎自己选的，还会告诉你为什么。</span>' +
      '<div class="mem-prompts">' +
      '<button type="button" onclick="_quickRecall(\'看海\')">看海</button>' +
      '<button type="button" onclick="_quickRecall(\'晚霞\')">晚霞</button>' +
      '<button type="button" onclick="_quickRecall(\'加班\')">加班</button>' +
      '<button type="button" onclick="_quickRecall(\'晚安\')">晚安</button>' +
      '</div></div>';
    return;
  }
  $("memoryContent").innerHTML = '<div class="mem-loading"><span class="mem-dot-spin"></span>Recalling...</div>';
  try {
    var r = await api("/api/memory/recall", {
      method: "POST",
      body: JSON.stringify({
        query: q
      })
    });
    if (!r.ok) throw Error();
    var data = await r.json();
    _memoryRecall = data;
    _renderRecallContent();
  } catch (e) {
    $("memoryContent").innerHTML = '<p class="mem-error">Recall failed</p>';
  }
}

var _RECALL_WHY_NAMES = {
  query: "这句话",
  salience: "本来就重",
  recency: "最近",
  neglect: "很久没想起",
  unfinished: "还没完",
  wear: "磨损"
};

function _renderRecallContent() {
  var el = $("memoryContent");
  var items = _memoryRecall && _memoryRecall.items || [];
  if (!items.length) {
    el.innerHTML = '<div class="mem-empty">什么都没勾起来。<br>' + '<span style="opacity:.7">换个说法试试——它认的是词，不是句子。</span></div>';
    return;
  }
  var html = "";
  var t = _memoryRecall.time;
  if (t && t.elapsed_phrase) {
    html += '<div class="mem-recall-time"><i class="mem-orb-mini"></i>隔了 ' + escHtml(t.elapsed_phrase) + (_memoryRecall.mode ? " · " + escHtml(_memoryRecall.mode) : "") + "</div>";
  }
  items.forEach(function(it, idx) {
    var why = it.why || {};
    var keys = Object.keys(why).filter(function(k) {
      return (why[k] || 0) > .001;
    }).sort(function(a, b) {
      return why[b] - why[a];
    });
    html += '<div class="mem-card" style="animation-delay:' + (idx * 75) + 'ms">';
    html += '<div class="mem-card-head"><i class="mem-tag-dot"></i><span>' + escHtml(it.name || "RESONANCE") + '</span><span class="mem-rule"></span>' + '<span class="mem-score">' + (Number(it.score) || 0).toFixed(2) + "</span></div>";
    html += '<div class="mem-card-body">' + _escapeMemText(it.content || "") + "</div>";
    if (keys.length) {
      html += '<div class="mem-why">';
      keys.forEach(function(k, bi) {
        var v = Math.max(0, Math.min(1, why[k]));
        html += '<div class="mem-why-row">' + '<span class="mem-why-name">' + escHtml(_RECALL_WHY_NAMES[k] || k) + "</span>" + '<span class="mem-why-bar"><i style="--w:' + (v * 100).toFixed(0) + '%;animation-delay:' + (idx * 75 + bi * 65 + 120) + 'ms"></i></span>' + '<span class="mem-why-val">' + v.toFixed(2) + "</span>" + "</div>";
      });
      html += "</div>";
    }
    html += "</div>";
  });
  el.innerHTML = html;
}

function _renderMemoryShell() {
  var panel = $("memoryPanel");
  var orbLabel = _memoryView === "breath" ? "BREATHING" : _memoryView === "recall" ? "RESONANCE" : _memoryWanderMode === "unresolved" ? "OPEN LOOPS" : "DRIFTING";
  panel.innerHTML =
    '<header class="mem-hdr">' +
      '<button class="mem-close-btn" onclick="closeMemoryPanel()" aria-label="返回">‹</button>' +
      '<div class="mem-title-wrap"><div class="mem-eyebrow">MEMORY ENGINE</div><div class="mem-title">Memory</div></div>' +
      '<div class="mem-orb-badge" data-mode="' + escHtml(_memoryView) + '"><span class="mem-orb"><i></i></span><span>' + orbLabel + '</span></div>' +
    '</header>' +
    '<div class="mem-tabs">' +
      '<button class="mem-tab' + (_memoryView === "breath" ? " active" : "") + '" onclick="_loadBreath()">Breath</button>' +
      '<button class="mem-tab' + (_memoryView === "wander" && _memoryWanderMode === "flotsam" ? " active" : "") + '" onclick="_loadWander(\'flotsam\')">Flotsam</button>' +
      '<button class="mem-tab' + (_memoryView === "wander" && _memoryWanderMode === "unresolved" ? " active" : "") + '" onclick="_loadWander(\'unresolved\')">Unresolved</button>' +
      '<button class="mem-tab' + (_memoryView === "recall" ? " active" : "") + '" onclick="_loadRecall()">Recall</button>' +
    '</div>' +
    '<div class="mem-search-bar"><div class="mem-search-bubble">' +
      '<span class="mem-search-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span>' +
      '<input class="mem-search-input" id="memorySearchInput" type="text" value="' + escHtml(_memorySearchTerm) + '" placeholder="' + (_memoryView === "recall" ? "说一句话，看看会勾起什么…" : "Search memories...") + '" oninput="_memorySearchInputChanged()">' +
    '</div></div>' +
    '<div class="mem-content" id="memoryContent"></div>';
}

function _memTone(title) {
  if (/Dream|Veil|Feel/i.test(title)) return "#6A9BCC";
  if (/Pulse|Weather/i.test(title)) return "#788C5D";
  if (/House|Rule/i.test(title)) return "#C9A53A";
  return "var(--accent,#DA7756)";
}

function _renderMemoryContent() {
  var el = $("memoryContent");
  if (!_memoryText) {
    el.innerHTML = '<div class="mem-empty">No memories surfaced.<br>The engine is quiet.</div>';
    return;
  }
  var sections = _memoryText.split(/^===? /gm).filter(function(s) {
    return s.trim();
  });
  if (sections.length <= 1) {
    el.innerHTML = '<div class="mem-card"><div class="mem-card-body">' + _escapeMemText(_memoryText) + "</div></div>";
    return;
  }
  var html = "";
  sections.forEach(function(s, idx) {
    var lines = s.split("\n");
    var title = lines[0].replace(/=+$/, "").trim();
    var body = lines.slice(1).join("\n").trim();
    if (!body) return;
    var tone = _memTone(title);
    html += '<div class="mem-card" style="--m-tone:' + tone + ';animation-delay:' + (idx * 75) + 'ms">';
    html += '<div class="mem-card-head"><i class="mem-tag-dot" style="background:' + tone + '"></i><span>' + escHtml(title.toUpperCase()) + '</span><span class="mem-rule"></span></div>';
    html += '<div class="mem-card-body">' + _escapeMemText(body) + "</div>";
    html += "</div>";
  });
  el.innerHTML = html;
}

function _escapeMemText(text) {
  return escHtml(text).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color:var(--accent)">$1</a>').replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/^---+/gm, '<hr style="border:none;border-top:1px solid var(--border);margin:16px 0">').replace(/\n/g, "<br>");
}

function _initMemoryStyles() {
  if (document.getElementById("memoryStyles")) return;
  var style = document.createElement("style");
  style.id = "memoryStyles";
  style.textContent = [
    "@keyframes memCardRise{from{opacity:0;transform:translate3d(0,16px,0) scale(.976)}to{opacity:1;transform:translate3d(0,0,0) scale(1)}}",
    "@keyframes memBreathe{0%,100%{transform:scale(.82);opacity:.72}50%{transform:scale(1.18);opacity:1}}",
    "@keyframes memHalo{0%{transform:scale(.8);opacity:.55}100%{transform:scale(2.1);opacity:0}}",
    "@keyframes memBarGrow{from{width:0}to{width:var(--w,0%)}}",
    "#memoryPanel{position:fixed;inset:0;z-index:80;display:none;flex-direction:column;background:var(--bg-primary);color:var(--text-primary);overflow:hidden;--mem-card:color-mix(in srgb,var(--bg-surface,#F3EFE7) 42%,var(--bg-primary,#FBF7F0))}",
    "#memoryPanel .mem-hdr{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 14px) 16px 12px;border-bottom:1px solid var(--border)}",
    "#memoryPanel .mem-close-btn{width:34px;height:34px;flex:0 0 auto;border:1px solid var(--border);border-radius:999px;background:var(--mem-card);color:var(--text-primary);font-size:20px;display:grid;place-items:center;cursor:pointer;transition:border-color .18s,transform .15s}",
    "#memoryPanel .mem-close-btn:active{transform:scale(.94)}",
    "#memoryPanel .mem-title-wrap{flex:1;min-width:0}",
    "#memoryPanel .mem-eyebrow{font:600 9.5px/1 'Poppins',var(--font-sans);letter-spacing:.18em;text-transform:uppercase;color:var(--text-faint);margin-bottom:3px}",
    "#memoryPanel .mem-title{font:600 20px/1.15 'Poppins',var(--font-serif);color:var(--text-primary)}",
    "#memoryPanel .mem-orb-badge{display:inline-flex;align-items:center;gap:7px;padding:5px 10px;border-radius:999px;border:1px solid var(--border);background:var(--mem-card);font:600 9.5px/1 'Poppins',var(--font-sans);letter-spacing:.14em;color:var(--text-secondary)}",
    "#memoryPanel .mem-orb{position:relative;width:10px;height:10px;display:grid;place-items:center}",
    "#memoryPanel .mem-orb::before{content:'';position:absolute;inset:0;border-radius:50%;background:var(--accent,#DA7756);animation:memHalo 2.8s cubic-bezier(.2,.7,.3,1) infinite}",
    "#memoryPanel .mem-orb i{position:relative;width:7px;height:7px;border-radius:50%;background:var(--accent,#DA7756);animation:memBreathe 2.8s ease-in-out infinite}",
    ".mem-tabs{display:flex;gap:6px;padding:12px 16px 0;overflow-x:auto;flex:none;scrollbar-width:none}",
    ".mem-tab{flex:none;padding:7px 14px;border:1px solid var(--border);border-radius:999px;font:500 12.5px/1 'Poppins',var(--font-sans);cursor:pointer;background:transparent;color:var(--text-secondary);transition:all .26s cubic-bezier(.32,.72,0,1)}",
    ".mem-tab:active{transform:scale(.94)}",
    ".mem-tab.active{background:var(--text-primary);border-color:var(--text-primary);color:var(--bg-primary)}",
    ".mem-search-bar{padding:12px 16px 8px;flex:none}",
    ".mem-search-bubble{display:flex;align-items:center;gap:8px;padding:0 14px;height:42px;border-radius:999px;border:1px solid var(--border);background:var(--mem-card);transition:border-color .2s}",
    ".mem-search-bubble:focus-within{border-color:var(--accent)}",
    ".mem-search-icon{color:var(--text-faint);display:grid;place-items:center}",
    ".mem-search-input{flex:1;border:0;outline:0;background:transparent;font:400 14.5px/1 var(--font-sans);color:var(--text-primary)}",
    ".mem-content{flex:1;overflow-y:auto;padding:8px 16px 40px}",
    ".mem-loading,.mem-error,.mem-empty{text-align:center;padding:56px 20px;font:italic 400 14px/1.7 'Lora',Georgia,var(--font-serif);color:var(--text-secondary)}",
    ".mem-dot-spin{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--accent);margin-right:8px;vertical-align:middle;animation:memBreathe 1.4s ease-in-out infinite}",
    ".mem-prompts{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:16px}",
    ".mem-prompts button{padding:7px 14px;border-radius:999px;border:1px solid var(--border);background:var(--mem-card);color:var(--text-primary);font:500 12.5px/1 'Poppins',var(--font-sans);cursor:pointer;transition:border-color .18s,transform .15s}",
    ".mem-prompts button:hover{border-color:var(--accent);transform:translateY(-1px)}",
    ".mem-card{position:relative;background:var(--mem-card);border:1px solid var(--border);border-radius:16px;padding:15px 17px;margin-bottom:12px;box-shadow:0 1px 0 rgba(20,20,19,.03);animation:memCardRise .44s cubic-bezier(.32,.72,0,1) backwards;transition:border-color .2s,transform .16s cubic-bezier(.32,.72,0,1)}",
    ".mem-card:hover{border-color:var(--border-strong)}",
    ".mem-card:active{transform:scale(.99)}",
    ".mem-card-head{font:600 10px/1 'Poppins',var(--font-sans);letter-spacing:.16em;color:var(--text-faint);margin-bottom:10px;display:flex;align-items:center;gap:7px}",
    ".mem-tag-dot{width:6px;height:6px;border-radius:50%;background:var(--accent,#DA7756);flex:none}",
    ".mem-rule{flex:1;height:1px;background:var(--border)}",
    ".mem-card-body{font:400 14.5px/1.75 'Lora',Georgia,var(--font-serif);color:var(--text-primary);word-break:break-word}",
    ".mem-card-body hr{margin:14px 0}",
    ".mem-recall-time{display:flex;align-items:center;gap:7px;font:500 11.5px/1 'Poppins',var(--font-sans);letter-spacing:.04em;color:var(--text-secondary);padding:4px 4px 12px}",
    ".mem-orb-mini{width:6px;height:6px;border-radius:50%;background:var(--accent);animation:memBreathe 2s ease-in-out infinite}",
    ".mem-score{font:600 11px/1 'Poppins',var(--font-mono,var(--font-sans));color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent);padding:4px 8px;border-radius:999px;letter-spacing:.04em}",
    ".mem-why{margin-top:12px;padding-top:10px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:6px}",
    ".mem-why-row{display:flex;align-items:center;gap:8px;font:400 11px/1 'Poppins',var(--font-sans);color:var(--text-secondary)}",
    ".mem-why-name{flex:none;width:5.5em}",
    ".mem-why-bar{flex:1;height:4px;border-radius:999px;background:var(--border);overflow:hidden}",
    ".mem-why-bar i{display:block;height:100%;width:var(--w,0%);border-radius:999px;background:var(--accent,#DA7756);animation:memBarGrow .75s cubic-bezier(.22,1,.36,1) backwards}",
    ".mem-why-val{flex:none;width:2.6em;text-align:right;font-variant-numeric:tabular-nums;color:var(--text-faint)}"
  ].join("\n");
  document.head.appendChild(style);
}

(function() {
  _initMemoryStyles();
  function _bind() {
    var ob = document.querySelector('#openMemory, [data-page="memory"]');
    if (ob) ob.onclick = function() {
      openMemoryPanel();
    };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", _bind);
  } else {
    _bind();
  }
})();
