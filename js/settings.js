function showMusicDialog() {
  var d = $("musicShareDialog");
  d.style.display = "flex";
  d.classList.remove("hidden");
  $("musicTitle").value = "";
  $("musicArtist").value = "";
  $("musicCover").value = "";
  $("musicTitle").focus();
}

function hideMusicDialog() {
  $("musicShareDialog").style.display = "none";
  $("musicShareDialog").classList.add("hidden");
}

function showNeteaseLogin() {
  fetch("/api/music/qr").then(function(r) {
    return r.json();
  }).then(function(d) {
    if (!d.qrimg) {
      toast("获取二维码失败");
      return;
    }
    var ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5);backdrop-filter:blur(4px)";
    var box = document.createElement("div");
    box.style.cssText = "background:#fff;border-radius:24px;padding:28px;text-align:center;max-width:320px";
    box.innerHTML = '<div style="font:600 18px var(--font-sans);margin-bottom:8px">登录网易云</div><div style="color:var(--text-secondary);font-size:14px;margin-bottom:16px">用网易云 App 扫码</div><img src="' + d.qrimg + '" style="width:200px;height:200px;border-radius:12px"><div style="margin-top:12px;color:var(--text-secondary);font-size:13px" class="qr-status">等待扫码…</div>';
    ov.append(box);
    ov.onclick = function(e) {
      if (e.target === ov) {
        clearInterval(iv);
        ov.remove();
      }
    };
    document.body.append(ov);
    var iv = setInterval(function() {
      fetch("/api/music/qr/check?key=" + d.key).then(function(r2) {
        return r2.json();
      }).then(function(s) {
        var st = box.querySelector(".qr-status");
        if (s.state === "ok") {
          st.textContent = "登录成功！";
          st.style.color = "#3a7d44";
          clearInterval(iv);
          setTimeout(function() {
            ov.remove();
          }, 1e3);
        } else if (s.state === "expired") {
          st.textContent = "二维码已过期，点此重试";
          st.style.color = "#EF4B45";
          st.style.cursor = "pointer";
          st.onclick = function() {
            ov.remove();
            clearInterval(iv);
            showNeteaseLogin();
          };
          clearInterval(iv);
        } else if (s.state === "scanning") {
          st.textContent = "已扫描，请在手机上确认";
        } else if (s.state === "waiting") {
          st.textContent = "等待扫码…";
        }
      });
    }, 2e3);
  }).catch(function() {
    toast("获取二维码失败");
  });
}

$("musicCancel").onclick = hideMusicDialog;

$("musicShareDialog").addEventListener("click", function(e) {
  if (e.target === this) hideMusicDialog();
});

$("musicShare").onclick = function() {
  var title = $("musicTitle").value.trim();
  var artist = $("musicArtist").value.trim();
  var cover = $("musicCover").value.trim();
  if (!title) {
    toast("请输入歌名");
    return;
  }
  hideMusicDialog();
  var card = document.createElement("div");
  card.className = "music-card";
  card.style.margin = "8px 0";
  var coverUrl = cover || "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23DE886D" width="100" height="100"/><circle cx="50" cy="45" r="18" fill="none" stroke="%23fff" stroke-width="3"/><polygon points="44,38 44,52 58,45" fill="%23fff"/></svg>');
  card.innerHTML = '<img class="music-card-cover" src="' + coverUrl + '" onerror="this.src=\'data:image/svg+xml,' + encodeURIComponent("<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23DE886D%22 width=%22100%22 height=%22100%22/><circle cx=%2250%22 cy=%2245%22 r=%2218%22 fill=%22none%22 stroke=%22%23fff%22 stroke-width=%223%22/><polygon points=%2244,38 44,52 58,45%22 fill=%22%23fff%22/></svg>") + "'\">" + '<div class="music-card-info"><div class="music-card-title">' + escHtml(title) + '</div><div class="music-card-artist">' + escHtml(artist || "Unknown") + '</div><div class="music-card-progress"><div class="music-card-progress-bar" style="width:30%"></div></div></div>' + '<button class="music-play-btn" onclick="openLyricsRoom(\'' + escHtml(title) + "','" + escHtml(artist || "Unknown") + "','" + coverUrl + '\')"><svg viewBox="0 0 24 24" fill="currentColor" style="width:14px;height:14px"><polygon points="6,3 20,12 6,21"/></svg></button>';
  streamInner.append(card);
  card.scrollIntoView({
    block: "end"
  });
};

function escHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function _formatFileSize(bytes) {
  if (!bytes || bytes === 0) return "0 B";
  var units = [ "B", "KB", "MB", "GB" ];
  var i = 0;
  var size = bytes;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i++;
  }
  return (size % 1 === 0 ? size : size.toFixed(1)) + " " + units[i];
}

document.addEventListener("click", function(e) {
  var img = e.target.closest(".image-card img");
  if (!img) return;
  var expand = document.createElement("div");
  expand.className = "image-expand";
  var clone = img.cloneNode(true);
  expand.append(clone);
  expand.onclick = function() {
    expand.remove();
  };
  document.body.append(expand);
});

async function saveApiConfig() {
  var baseURL = document.getElementById("drawerBaseURL").value.trim().replace(/\/+$/, "");
  var apiKey = document.getElementById("drawerApiKey").value.trim();
  var apiFormat = document.querySelector("input[name=api_format]:checked")?.value || "openai";
  var modelInput = document.getElementById("drawerModel").value.trim();
  if (!baseURL || !apiKey) {
    var st = document.getElementById("drawerApiStatus");
    st.style.display = "block";
    st.textContent = "请填写完整";
    st.style.color = "#e54d2e";
    return;
  }
  var btn = document.getElementById("drawerApiSave");
  btn.textContent = "验证中...";
  btn.disabled = true;
  try {
    var d = await siteLogin({
      base_url: baseURL,
      api_key: apiKey,
      api_format: apiFormat,
      model: modelInput
    });
    if (!d.token) throw Error("fail");
    localStorage.setItem("chat_api_config", JSON.stringify({
      base_url: baseURL,
      api_key: apiKey,
      api_format: apiFormat,
      model: modelInput
    }));
    var st2 = document.getElementById("drawerApiStatus");
    st2.style.display = "block";
    st2.textContent = "✅ 已连接";
    st2.style.color = "#16a34a";
  } catch (e) {
    var st3 = document.getElementById("drawerApiStatus");
    st3.style.display = "block";
    st3.textContent = "❌ 连接失败";
    st3.style.color = "#e54d2e";
  } finally {
    btn.textContent = "保存配置";
    btn.disabled = false;
  }
}

(function() {
  siteLogin().catch(function() {
    return {};
  }).then(function(d) {
    d = d || {};
    if (d.token) {
      state.token = d.token;
      localStorage.setItem("chat_token", d.token);
    }
    if (typeof openSession !== "function") return;
    return api("/api/sessions/main").then(function(r) {
      return r.json();
    }).then(function(m) {
      if (m && m.session) return openSession(m.session);
    });
  }).catch(function() {});
})();

async function goMainThread() {
  try {
    var r = await api("/api/sessions/main");
    var m = await r.json();
    if (m && m.session) await openSession(m.session);
  } catch (e) {
    toast("打不开主线对话");
  }
}

function saveSttConfig() {
  var k = document.getElementById("drawerSttKey")?.value.trim() || "";
  var u = document.getElementById("drawerSttUrl")?.value.trim() || "";
  var m = document.getElementById("drawerSttModel")?.value.trim() || "";
  var body = {};
  if (k) body.stt_api_key = k;
  if (u) body.stt_base_url = u;
  if (m) body.stt_model = m;
  if (!Object.keys(body).length) return;
  api("/api/settings/stt", {
    method: "POST",
    body: JSON.stringify(body)
  }).then(function() {
    var e = document.getElementById("drawerSttKey");
    if (e) {
      e.value = "";
      e.placeholder = "API Key（已保存）";
    }
  }).catch(function() {});
}

function loadSttConfig() {
  api("/api/settings/stt").then(function(r) {
    return r.json();
  }).then(function(d) {
    var u = document.getElementById("drawerSttUrl"), m = document.getElementById("drawerSttModel"), k = document.getElementById("drawerSttKey");
    if (u && !u.value) u.value = d.stt_base_url || "";
    if (m && !m.value) m.value = d.stt_model || "";
    if (k && d.has_key) k.placeholder = "API Key（已保存）";
  }).catch(function() {});
}

loadSttConfig();

function saveToneConfig() {
  var k = document.getElementById("drawerToneKey")?.value.trim() || "";
  var u = document.getElementById("drawerToneUrl")?.value.trim() || "";
  var m = document.getElementById("drawerToneModel")?.value.trim() || "";
  var body = {};
  if (k) body.tone_api_key = k;
  if (u) body.tone_base_url = u;
  if (m) body.tone_model = m;
  if (!Object.keys(body).length) return;
  api("/api/settings/tone", {
    method: "POST",
    body: JSON.stringify(body)
  }).then(function() {
    var e = document.getElementById("drawerToneKey");
    if (e) {
      e.value = "";
      e.placeholder = "API Key（已保存）";
    }
  }).catch(function() {});
}

function loadToneConfig() {
  api("/api/settings/tone").then(function(r) {
    return r.json();
  }).then(function(d) {
    var u = document.getElementById("drawerToneUrl"), m = document.getElementById("drawerToneModel"), k = document.getElementById("drawerToneKey");
    if (u && !u.value) u.value = d.tone_base_url || "";
    if (m && !m.value) m.value = d.tone_model || "";
    if (k && d.has_key) k.placeholder = "API Key（已保存）";
  }).catch(function() {});
}

loadToneConfig();

async function testTone(btn) {
  var box = document.getElementById("drawerToneTestResult");
  saveToneConfig();
  btn.disabled = true;
  var old = btn.textContent;
  btn.textContent = "试听中…";
  if (box) {
    box.style.display = "block";
    box.style.color = "var(--text-faint)";
    box.textContent = "正在把最近一条语音送过去…";
  }
  try {
    var r = await api("/api/settings/tone/test", {
      method: "POST",
      body: "{}"
    });
    var d = await r.json();
    if (box) {
      box.style.color = d.ok ? "#16a34a" : "#e54d2e";
      box.textContent = d.ok ? "✓ 听出来了：" + d.tone : "✗ " + (d.message || "失败");
    }
  } catch (e) {
    if (box) {
      box.style.color = "#e54d2e";
      box.textContent = "✗ " + (e.message || "请求失败");
    }
  }
  btn.disabled = false;
  btn.textContent = old;
}

function saveImageGenConfig() {
  var u = document.getElementById("drawerImgGenUrl")?.value.trim() || "";
  var k = document.getElementById("drawerImgGenKey")?.value.trim() || "";
  var m = document.getElementById("drawerImgGenModel")?.value.trim() || "";
  var body = {};
  if (u) body.base_url = u;
  if (k) body.api_key = k;
  if (m) body.model = m;
  if (!Object.keys(body).length) return;
  api("/api/auth/image-gen", {
    method: "POST",
    body: JSON.stringify(body)
  }).then(function() {
    var e = document.getElementById("drawerImgGenKey");
    if (e) {
      e.value = "";
      e.placeholder = "API Key（已保存）";
    }
  }).catch(function() {});
}

function loadImageGenConfig() {
  api("/api/auth/image-gen").then(function(r) {
    return r.json();
  }).then(function(d) {
    var u = document.getElementById("drawerImgGenUrl"), m = document.getElementById("drawerImgGenModel"), k = document.getElementById("drawerImgGenKey");
    if (u && !u.value) u.value = d.base_url || "";
    if (m && !m.value) m.value = d.model || "";
    if (k && d.has_key) k.placeholder = "API Key（已保存）";
  }).catch(function() {});
}

loadImageGenConfig();

async function testImageGen(btn) {
  var box = document.getElementById("drawerImgGenTestResult");
  saveImageGenConfig();
  btn.disabled = true;
  var old = btn.textContent;
  btn.textContent = "画着…";
  if (box) {
    box.style.display = "block";
    box.style.color = "var(--text-faint)";
    box.innerHTML = "正在画一只橘猫…（十几秒）";
  }
  try {
    var r = await api("/api/auth/image-gen/test", {
      method: "POST",
      body: "{}"
    });
    var d = await r.json();
    if (box) {
      if (d.ok) {
        box.style.color = "#16a34a";
        box.innerHTML = "✓ 通了（" + (d.model || "") + '）<br><img src="' + assetUrl(d.url) + '" style="max-width:160px;border-radius:10px;margin-top:6px;display:block">';
      } else {
        box.style.color = "#e54d2e";
        box.textContent = "✗ " + (d.message || "失败");
      }
    }
  } catch (e) {
    if (box) {
      box.style.color = "#e54d2e";
      box.textContent = "✗ " + (e.message || "请求失败");
    }
  }
  btn.disabled = false;
  btn.textContent = old;
}

var _backupCfg = null;

function _fillBackupFields() {
  if (!_backupCfg) return;
  var p = document.getElementById("drawerBackupProvider").value, c = _backupCfg.providers[p] || {};
  var k = document.getElementById("drawerBackupKey"), m = document.getElementById("drawerBackupModel");
  k.value = "";
  k.placeholder = c.configured ? "API Key（已保存，重填才覆盖）" : "API Key";
  m.value = c.model || "";
  m.style.display = c.default_model ? "" : "none";
  m.placeholder = "模型名（留空＝" + (c.default_model || "") + "）";
}

function _backupBadge() {
  var b = document.getElementById("drawerBackupBadge");
  if (!b || !_backupCfg) return;
  var c = _backupCfg.providers[_backupCfg.provider] || {};
  b.textContent = _backupCfg.on && c.configured ? "使用中" : "";
}

function loadBackupConfig() {
  return api("/api/settings/backup").then(function(r) {
    return r.json();
  }).then(function(d) {
    _backupCfg = d;
    document.getElementById("drawerBackupOn").checked = !!d.on;
    document.getElementById("drawerBackupProvider").value = d.provider;
    _fillBackupFields();
    _backupBadge();
  }).catch(function() {});
}

function saveBackupConfig(btn) {
  var box = document.getElementById("drawerBackupStatus");
  var body = {
    on: document.getElementById("drawerBackupOn").checked,
    provider: document.getElementById("drawerBackupProvider").value,
    model: document.getElementById("drawerBackupModel").value.trim()
  };
  var k = document.getElementById("drawerBackupKey").value.trim();
  if (k) body.api_key = k;
  btn.disabled = true;
  api("/api/settings/backup", {
    method: "POST",
    body: JSON.stringify(body)
  }).then(function(r) {
    return r.json();
  }).then(function(d) {
    box.style.display = "block";
    box.style.color = d.ok ? "var(--accent)" : "#c0392b";
    box.textContent = !d.ok ? "没存上：" + (d.error || "") : d.active ? d.via_gateway ? "已切到官方 API key，其余跟日常一样，下一条就走它。" : "已切到备用线，下一条就走它。" : body.on ? "开关开了，但这家还没填 key，仍走订阅。" : "已保存，现在走订阅。";
    return loadBackupConfig();
  }).catch(function() {
    box.style.display = "block";
    box.style.color = "#c0392b";
    box.textContent = "请求没发出去";
  }).finally(function() {
    btn.disabled = false;
  });
}

var _PREF_KIND_ZH = {
  like: "喜欢的",
  want: "想做的",
  care: "在意的",
  curious: "感兴趣的",
  habit: "习惯",
  dislike: "讨厌的",
  promise: "承诺"
}, _prefsTimer = null;

function prefsStatus() {
  var box = document.getElementById("drawerPrefsStatus");
  return api("/api/prefs/status").then(function(r) {
    return r.json();
  }).then(function(d) {
    var sum = {};
    (d.byKind || []).forEach(function(k) {
      var s = sum[k.kind] || (sum[k.kind] = {
        self: 0,
        her: 0
      });
      s[k.about === "her" ? "her" : "self"] += k.n;
    });
    var lines = Object.keys(_PREF_KIND_ZH).filter(function(k) {
      return sum[k];
    }).map(function(k) {
      return _PREF_KIND_ZH[k] + " " + sum[k].self + (sum[k].her ? "（关于你 " + sum[k].her + "）" : "");
    });
    box.style.display = "block";
    box.style.color = d.error ? "#c0392b" : "var(--text-secondary)";
    box.innerHTML = "";
    var head = d.running ? "在捡…这趟第 " + d.batches + " 批，捡到 " + d.added + " 条，还剩 " + d.left + " 条消息没扫" : d.error ? "停了：" + d.error + "（再点一下接着来）" : d.left ? "还有 " + d.left + " 条消息没扫" : "都扫完了";
    [ head ].concat(lines).forEach(function(t) {
      var e = document.createElement("div");
      e.textContent = t;
      box.append(e);
    });
    clearTimeout(_prefsTimer);
    if (d.running) _prefsTimer = setTimeout(prefsStatus, 4e3);
  }).catch(function() {
    box.style.display = "block";
    box.style.color = "#c0392b";
    box.textContent = "请求没发出去";
  });
}

function prefsExtract(btn) {
  var box = document.getElementById("drawerPrefsStatus");
  btn.disabled = true;
  api("/api/prefs/extract", {
    method: "POST"
  }).then(function(r) {
    return r.json();
  }).then(function(d) {
    if (d.error) {
      box.style.display = "block";
      box.style.color = "#c0392b";
      box.textContent = d.error;
      return;
    }
    return prefsStatus();
  }).catch(function() {
    box.style.display = "block";
    box.style.color = "#c0392b";
    box.textContent = "请求没发出去";
  }).finally(function() {
    btn.disabled = false;
  });
}

function saveBarkConfig() {
  var u = document.getElementById("drawerBarkUrl")?.value.trim() || "";
  if (!u) return Promise.resolve();
  return api("/api/settings/bark", {
    method: "POST",
    body: JSON.stringify({
      bark_url: u
    })
  }).then(function() {
    var e = document.getElementById("drawerBarkUrl");
    if (e) {
      e.value = "";
      e.placeholder = "Bark 地址（已保存）";
    }
  }).catch(function() {});
}

function testBark(btn) {
  var box = document.getElementById("drawerBarkTestResult");
  btn.disabled = true;
  btn.textContent = "推了…";
  saveBarkConfig().then(function() {
    return api("/api/settings/bark/test", {
      method: "POST",
      body: "{}"
    });
  }).then(function(r) {
    return r.json();
  }).then(function(d) {
    box.style.display = "block";
    box.style.color = d.ok ? "var(--accent)" : "#c0392b";
    box.textContent = d.ok ? "推过去了 —— 手机和手表上应该都看得见。" : "没推成功：" + (d.error || "不知道为什么");
  }).catch(function() {
    box.style.display = "block";
    box.style.color = "#c0392b";
    box.textContent = "请求没发出去";
  }).finally(function() {
    btn.disabled = false;
    btn.textContent = "推一条试试";
  });
}

function saveMiniMaxConfig() {
  var mk = document.getElementById("drawerMiniMaxKey")?.value.trim() || "";
  var mv = document.getElementById("drawerVoiceId")?.value.trim() || "";
  var mg = document.getElementById("drawerMiniMaxGroup")?.value.trim() || "";
  var body = {};
  if (mk) body.minimax_api_key = mk;
  if (mv) body.minimax_voice_id = mv;
  if (mg) body.minimax_group_id = mg;
  var ek = document.getElementById("drawerElevenKey")?.value.trim() || "";
  var ev = document.getElementById("drawerElevenVoice")?.value.trim() || "";
  var em = document.getElementById("drawerElevenModel")?.value.trim() || "";
  var eon = document.getElementById("drawerElevenOn");
  if (ek) body.elevenlabs_api_key = ek;
  if (ev) body.elevenlabs_voice_id = ev;
  if (em) body.elevenlabs_model_id = em;
  var est = document.getElementById("drawerElevenStab"), esi = document.getElementById("drawerElevenSim");
  if (est) body.elevenlabs_stability = est.value.trim();
  if (esi) body.elevenlabs_similarity = esi.value.trim();
  if (eon) body.tts_provider = eon.checked ? "elevenlabs" : "minimax";
  if (!Object.keys(body).length) return Promise.resolve();
  return api("/api/settings/tts", {
    method: "POST",
    body: JSON.stringify(body)
  }).then(function() {
    var e = document.getElementById("drawerMiniMaxKey");
    if (e) {
      e.value = "";
      e.placeholder = "MiniMax API Key（已保存）";
    }
    var e2 = document.getElementById("drawerElevenKey");
    if (e2 && ek) {
      e2.value = "";
      e2.placeholder = "ElevenLabs API Key（已保存）";
    }
  }).catch(function() {});
}

function loadMiniMaxConfig() {
  api("/api/settings/tts").then(function(r) {
    return r.json();
  }).then(function(d) {
    var v = document.getElementById("drawerVoiceId"), g = document.getElementById("drawerMiniMaxGroup"), k = document.getElementById("drawerMiniMaxKey");
    if (v && !v.value) v.value = d.minimax_voice_id || "";
    if (g && !g.value) g.value = d.minimax_group_id || "";
    if (k && d.has_key) k.placeholder = "MiniMax API Key（已保存）";
    var ev = document.getElementById("drawerElevenVoice"), em = document.getElementById("drawerElevenModel"), ek = document.getElementById("drawerElevenKey"), eon = document.getElementById("drawerElevenOn");
    if (ev && !ev.value) ev.value = d.elevenlabs_voice_id || "";
    if (em && !em.value) em.value = d.elevenlabs_model_id || "";
    var est = document.getElementById("drawerElevenStab"), esi = document.getElementById("drawerElevenSim");
    if (est && !est.value) est.value = d.elevenlabs_stability || "";
    if (esi && !esi.value) esi.value = d.elevenlabs_similarity || "";
    if (ek && d.has_elevenlabs_key) ek.placeholder = "ElevenLabs API Key（已保存）";
    if (eon) eon.checked = d.tts_provider === "elevenlabs";
  }).catch(function() {});
}

loadMiniMaxConfig();

async function testMiniMax(btn) {
  await saveMiniMaxConfig();
  var el = document.getElementById("drawerTtsTestResult");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "测试中…";
  }
  if (el) {
    el.style.display = "block";
    el.style.color = "var(--text-faint)";
    el.textContent = "正在让他说一句「在呢」…";
  }
  try {
    var r = await api("/api/tts/test", {
      method: "POST",
      body: JSON.stringify({
        provider: "minimax"
      })
    });
    var d = await r.json();
    if (el) {
      el.style.color = d.ok ? "#3E9B4F" : "#E54D2E";
      el.textContent = (d.ok ? "✓ " : "✗ ") + d.message;
    }
  } catch (e) {
    if (el) {
      el.style.color = "#E54D2E";
      el.textContent = "✗ " + e.message;
    }
  }
  if (btn) {
    btn.disabled = false;
    btn.textContent = "测试";
  }
}

async function testEleven(btn) {
  await saveMiniMaxConfig();
  var el = document.getElementById("drawerElevenTestResult");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "测试中…";
  }
  if (el) {
    el.style.display = "block";
    el.style.color = "var(--text-faint)";
    el.textContent = "正在让他说一句「在呢」…";
  }
  try {
    var r = await api("/api/tts/test", {
      method: "POST",
      body: JSON.stringify({
        provider: "elevenlabs"
      })
    });
    var d = await r.json();
    if (el) {
      el.style.color = d.ok ? "#3E9B4F" : "#E54D2E";
      el.textContent = (d.ok ? "✓ " : "✗ ") + d.message;
    }
  } catch (e) {
    if (el) {
      el.style.color = "#E54D2E";
      el.textContent = "✗ " + e.message;
    }
  }
  if (btn) {
    btn.disabled = false;
    btn.textContent = "测试";
  }
}

(function() {
  var mm = JSON.parse(localStorage.getItem("chat_minimax_config") || "{}");
  if (mm.key && document.getElementById("drawerMiniMaxKey")) document.getElementById("drawerMiniMaxKey").value = mm.key;
  if (mm.voice && document.getElementById("drawerVoiceId")) document.getElementById("drawerVoiceId").value = mm.voice;
})();