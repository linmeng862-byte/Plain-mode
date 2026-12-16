console.log("[moments] v2 — feed 结构（微信骨架 + ins 干净）");

var _moData = [];

var _moDraftImgs = [];

var _moUploading = false;

function _moEsc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function _moLS(k) {
  try {
    return localStorage.getItem(k) || "";
  } catch (e) {
    return "";
  }
}

var _MO_AUTHORS = {
  me: {
    nameKey: "home_name",
    avKey: "home_avatar",
    name: "Me",
    deletable: true,
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">' + '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/></svg>'
  },
  him: {
    nameKey: "claude_name",
    avKey: "claude_avatar",
    name: "Claude",
    deletable: false,
    icon: '<svg viewBox="0 0 16 16" fill="currentColor"><use href="#claude-mark"/></svg>'
  },
  helper: {
    name: "W",
    deletable: true,
    img: "",
    icon: "W"
  }
};

function _moWho(a) {
  return _MO_AUTHORS[a] ? a : "me";
}

function _moName(a) {
  var p = _MO_AUTHORS[_moWho(a)];
  return p.nameKey && _moLS(p.nameKey).trim() || p.name;
}

function _moAvatar(a, cls) {
  var w = _moWho(a), p = _MO_AUTHORS[w];
  var src = p.avKey && _moLS(p.avKey) || p.img;
  if (src) return '<div class="' + cls + '"><img src="' + _moEsc(src) + '" alt=""></div>';
  return '<div class="' + cls + " " + w + '">' + p.icon + "</div>";
}

var _MO_HEART = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20c-3.2-2.6-8-5.8-8-10.4C4 6.5 6.2 4.6 8.6 4.6c1.5 0 2.7.7 3.4 1.8.7-1.1 1.9-1.8 3.4-1.8 2.4 0 4.6 1.9 4.6 5 0 4.6-4.8 7.8-8 10.4z"/></svg>';

var _MO_HEART_O = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20c-3.2-2.6-8-5.8-8-10.4C4 6.5 6.2 4.6 8.6 4.6c1.5 0 2.7.7 3.4 1.8.7-1.1 1.9-1.8 3.4-1.8 2.4 0 4.6 1.9 4.6 5 0 4.6-4.8 7.8-8 10.4z"/></svg>';

var _MO_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 21c4-5 7-8.1 7-11a7 7 0 1 0-14 0c0 2.9 3 6 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';

var _MO_DOTS = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/></svg>';

var _MO_CMT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M20 12c0 3.9-3.6 7-8 7-1 0-2-.2-2.9-.5L5 20l1.4-3.3C5.2 15.5 4 13.9 4 12c0-3.9 3.6-7 8-7s8 3.1 8 7z"/></svg>';

function _moWhen(ts) {
  var d = new Date(ts * 1e3), now = new Date;
  var diff = (now - d) / 1e3;
  if (diff < 60) return "刚刚";
  if (diff < 3600) return Math.floor(diff / 60) + " 分钟前";
  var hm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  var sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return hm;
  var y = new Date(now.getTime() - 864e5);
  if (d.toDateString() === y.toDateString()) return "昨天 " + hm;
  if (d.getFullYear() === now.getFullYear()) return d.getMonth() + 1 + "月" + d.getDate() + "日";
  return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日";
}

function openMomentsPanel() {
  try {
    closeDrawer();
  } catch (e) {}
  var p = document.getElementById("momentsPanel");
  if (!p) return;
  try {
    localStorage.setItem("moments_dot_seen_at", String(Math.floor(Date.now() / 1e3)));
  } catch (e) {}
  _moSetEntryDot(false);
  p.classList.add("show");
  p.setAttribute("aria-hidden", "false");
  _moRenderWall();
  _moRenderCover();
  _moLoad();
}

function closeMomentsPanel() {
  var p = document.getElementById("momentsPanel");
  if (!p) return;
  p.classList.remove("show");
  p.setAttribute("aria-hidden", "true");
  _moCloseSheet();
}

document.addEventListener("click", function(e) {
  if (e.target.closest && (e.target.closest(".mo-pop") || e.target.closest(".mo-dots"))) return;
  _moCloseMenus();
}, true);

async function _moLoad() {
  var feed = document.getElementById("moFeed");
  try {
    var r = await api("/api/moments?limit=60");
    if (!r.ok) throw Error(r.status);
    var d = await r.json();
    _moData = d.moments || [];
  } catch (e) {
    console.error("[moments] load failed", e);
    if (feed) feed.innerHTML = '<div class="mo-empty">没拉到 —— 刷新试试</div>';
    return;
  }
  _moRender();
}

function _moUnread() {
  var seen = parseInt(_moLS("moments_seen_at"), 10) || 0;
  var out = [];
  _moData.forEach(function(m) {
    if (m.author !== "me") return;
    (m.likes_at || []).forEach(function(l) {
      if (l.author === "him" && l.at > seen) out.push({
        id: m.id,
        at: l.at,
        kind: "like"
      });
    });
    (m.comments || []).forEach(function(c) {
      if (c.author === "him" && c.created_at > seen) out.push({
        id: m.id,
        at: c.created_at,
        kind: "cmt"
      });
    });
  });
  return out.sort(function(a, b) {
    return b.at - a.at;
  });
}

function _moRenderUnread() {
  var bar = document.getElementById("moUnread");
  if (!bar) return;
  var u = _moUnread();
  if (!u.length) {
    bar.classList.remove("show");
    bar.innerHTML = "";
    return;
  }
  var last = u[0].kind === "like" ? "给你点了个赞" : "评论了你";
  bar.innerHTML = _moAvatar("him", "mo-unread-av") + "<span>" + _moEsc(_moName("him")) + " " + last + (u.length > 1 ? "，共 " + u.length + " 条互动" : "") + "</span>" + '<span class="mo-unread-go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' + 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span>';
  bar.onclick = function() {
    try {
      localStorage.setItem("moments_seen_at", String(Math.floor(Date.now() / 1e3)));
    } catch (e) {}
    var el = document.querySelector('.mo-post[data-id="' + u[0].id + '"]');
    if (el) el.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
    _moRenderUnread();
  };
  bar.classList.add("show");
}

function _moUnreadCount(seenKey) {
  var seen = parseInt(_moLS(seenKey), 10) || 0;
  var n = 0;
  _moData.forEach(function(m) {
    if (m.author !== "me") return;
    (m.likes_at || []).forEach(function(l) {
      if (l.author === "him" && l.at > seen) n++;
    });
    (m.comments || []).forEach(function(c) {
      if (c.author === "him" && c.created_at > seen) n++;
    });
  });
  return n;
}

function _moSetEntryDot(on) {
  var btn = document.querySelector('.home-nav-item[data-page="moments"]');
  if (!btn) return;
  var dot = btn.querySelector(".mo-nav-dot");
  if (on && !dot) {
    dot = document.createElement("span");
    dot.className = "mo-nav-dot";
    btn.appendChild(dot);
  } else if (!on && dot) {
    dot.remove();
  }
}

async function _moRefreshEntryDot() {
  try {
    var r = await api("/api/moments?limit=60");
    if (!r.ok) return;
    var d = await r.json();
    _moData = d.moments || [];
    _moSetEntryDot(_moUnreadCount("moments_dot_seen_at") > 0);
  } catch (e) {}
}

function _moRender() {
  var feed = document.getElementById("moFeed");
  if (!feed) return;
  if (!_moData.length) {
    feed.innerHTML = '<div class="mo-empty">这里还空着。<br>你发第一条，他翻到了会给你点赞。</div>';
    _moRenderUnread();
    return;
  }
  feed.innerHTML = _moData.map(_moCard).join("");
  _moRenderUnread();
}

function _moCard(m) {
  var who = _moWho(m.author);
  var id = _moEsc(m.id);
  var imgs = (m.images || []).length ? '<div class="mo-imgs n' + Math.min(m.images.length, 9) + '">' + m.images.map(function(u) {
    return '<img src="' + _moEsc(u) + '" loading="lazy" onclick="_moZoom(this.src)">';
  }).join("") + "</div>" : "";
  var likes = m.likes || [];
  var iLiked = likes.indexOf("me") >= 0;
  var comments = m.comments || [];
  var engage = "";
  if (likes.length || comments.length) {
    engage = '<div class="mo-engage">' + (likes.length ? '<div class="mo-liked-by">' + _MO_HEART_O + "<span>" + likes.map(_moName).map(_moEsc).join("、") + "</span></div>" : "") + comments.map(function(c) {
      var ca = _moWho(c.author);
      var rt = null;
      if (c.reply_to) {
        for (var ri = 0; ri < comments.length; ri++) {
          if (comments[ri].id === c.reply_to) {
            rt = comments[ri];
            break;
          }
        }
        if (rt && rt.author === c.author) rt = null;
      }
      var ra = rt ? _moWho(rt.author) : "";
      var onc = ca !== "me" ? " onclick=\"_moReplyTo('" + id + "','" + _moEsc(c.id) + "','" + _moEsc(_moName(c.author)) + '\')" style="cursor:pointer"' : "";
      return '<div class="mo-cmt"' + onc + ">" + (ca !== "him" ? '<button class="mo-del" onclick="_moDelComment(\'' + id + "','" + _moEsc(c.id) + "')\">×</button>" : "") + '<b class="' + ca + '">' + _moEsc(_moName(c.author)) + "</b>" + (rt ? '<span class="mo-reply-to"> 回复 </span><b class="' + ra + '">' + _moEsc(_moName(rt.author)) + "</b>" : "") + "：" + _moEsc(c.content) + "</div>";
    }).join("") + "</div>";
  }
  return '<article class="mo-post" data-id="' + id + '">' + _moAvatar(m.author, "mo-av") + '<div class="mo-main">' + '<div class="mo-name ' + who + '">' + _moEsc(_moName(m.author)) + "</div>" + (m.content ? '<div class="mo-text">' + _moEsc(m.content) + "</div>" : "") + imgs + (m.place ? '<div class="mo-place">' + _MO_PIN + "<span>" + _moEsc(m.place) + "</span></div>" : "") + '<div class="mo-meta">' + '<span class="mo-time">' + _moEsc(_moWhen(m.created_at)) + "</span>" + '<div class="mo-pop" id="moPop_' + id + '">' + '<button class="' + (iLiked ? "on" : "") + '" onclick="_moLike(\'' + id + "')\">" + (iLiked ? _MO_HEART : _MO_HEART_O) + (iLiked ? "取消" : "赞") + "</button>" + '<span class="mo-pop-div"></span>' + "<button onclick=\"_moToggleReply('" + id + "')\">" + _MO_CMT + "评论</button>" + (_MO_AUTHORS[who].deletable ? '<span class="mo-pop-div"></span><button onclick="_moDelete(\'' + id + "')\">删除</button>" : "") + "</div>" + '<button class="mo-dots" aria-label="操作" onclick="_moMenu(event,\'' + id + "')\">" + _MO_DOTS + "</button>" + "</div>" + engage + '<div class="mo-reply" id="moReply_' + id + '">' + '<input type="text" placeholder="说点什么…" onkeydown="if(event.key===\'Enter\')_moSendComment(\'' + id + "')\">" + "<button onclick=\"_moSendComment('" + id + "')\">发送</button>" + "</div>" + "</div>" + "</article>";
}

function _moFillAvatar(id, who) {
  var el = document.getElementById(id);
  if (!el) return;
  var html = _moAvatar(who, "mo-who-av");
  var m = html.match(/^<div class="mo-who-av([^"]*)">([\s\S]*)<\/div>$/);
  el.className = "mo-who-av" + (m ? m[1] : "") + (id === "moCoverAvHim" ? " him" : "");
  el.innerHTML = m ? m[2] : "";
}

function _moRenderCover() {
  _moFillAvatar("moCoverAvHim", "him");
  _moFillAvatar("moCoverAv", "me");
}

function _moStoreImage(file, key, done) {
  var fr = new FileReader;
  fr.onload = function(e) {
    var im = new Image;
    im.onload = function() {
      var w = Math.min(im.width, 1200), h = Math.round(im.height * (w / im.width));
      var cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      cv.getContext("2d").drawImage(im, 0, 0, w, h);
      try {
        localStorage.setItem(key, cv.toDataURL("image/jpeg", .82));
      } catch (err) {
        toast("这张太大了，换一张小点的");
        return;
      }
      done();
    };
    im.src = e.target.result;
  };
  fr.readAsDataURL(file);
}

function _moPickWall(input) {
  var f = (input.files || [])[0];
  input.value = "";
  if (!f) return;
  _moStoreImage(f, "moments_wallpaper", _moRenderWall);
}

function _moRenderWall() {
  var p = document.getElementById("momentsPanel");
  if (!p) return;
  var w = _moLS("moments_wallpaper");
  if (w) {
    p.style.backgroundImage = "url(" + w + ")";
    p.classList.add("has-wall");
  } else {
    p.style.backgroundImage = "";
    p.classList.remove("has-wall");
  }
}

function _moClearWall() {
  try {
    localStorage.removeItem("moments_wallpaper");
  } catch (e) {}
  _moRenderWall();
}

async function _moLike(id) {
  _moCloseMenus();
  var m = _moData.filter(function(x) {
    return x.id === id;
  })[0];
  if (!m) return;
  var i = (m.likes || []).indexOf("me");
  if (i >= 0) m.likes.splice(i, 1); else (m.likes = m.likes || []).push("me");
  _moRender();
  try {
    var r = await api("/api/moments/" + encodeURIComponent(id) + "/like", {
      method: "POST",
      body: JSON.stringify({
        author: "me"
      })
    });
    var d = await r.json();
    if (d && d.likes) {
      m.likes = d.likes;
      _moRender();
    }
  } catch (e) {
    toast("点赞没成功");
    _moLoad();
  }
}

function _moMenu(ev, id) {
  if (ev) ev.stopPropagation();
  var box = document.getElementById("moPop_" + id);
  var was = box && box.classList.contains("show");
  _moCloseMenus();
  if (box && !was) box.classList.add("show");
}

function _moCloseMenus() {
  var all = document.querySelectorAll(".mo-pop.show");
  for (var i = 0; i < all.length; i++) all[i].classList.remove("show");
}

function _moToggleReply(id) {
  _moCloseMenus();
  var box = document.getElementById("moReply_" + id);
  if (!box) return;
  box.classList.toggle("show");
  if (box.classList.contains("show")) box.querySelector("input").focus();
}

var _moReplyTarget = {};

function _moReplyTo(id, cid, name) {
  var box = document.getElementById("moReply_" + id);
  if (!box) return;
  _moReplyTarget[id] = cid;
  box.classList.add("show");
  var input = box.querySelector("input");
  input.placeholder = "回复 " + name + "…";
  input.focus();
}

async function _moSendComment(id) {
  var box = document.getElementById("moReply_" + id);
  if (!box) return;
  var input = box.querySelector("input");
  var text = (input.value || "").trim();
  if (!text) return;
  input.value = "";
  var rt = _moReplyTarget[id] || "";
  delete _moReplyTarget[id];
  input.placeholder = "说点什么…";
  try {
    var r = await api("/api/moments/" + encodeURIComponent(id) + "/comments", {
      method: "POST",
      body: JSON.stringify({
        author: "me",
        content: text,
        reply_to: rt
      })
    });
    if (!r.ok) throw Error(r.status);
    await _moLoad();
  } catch (e) {
    toast("评论没发出去");
    input.value = text;
  }
}

async function _moDelComment(mid, cid) {
  try {
    await api("/api/moments/" + encodeURIComponent(mid) + "/comments/" + encodeURIComponent(cid), {
      method: "DELETE"
    });
    await _moLoad();
  } catch (e) {
    toast("删不掉");
  }
}

async function _moDelete(id) {
  _moCloseMenus();
  if (!confirm("删掉这条？下面的评论和赞会一起没。")) return;
  try {
    await api("/api/moments/" + encodeURIComponent(id), {
      method: "DELETE"
    });
    await _moLoad();
  } catch (e) {
    toast("删不掉");
  }
}

function _moOpenSheet() {
  _moDraftImgs = [];
  var s = document.getElementById("moSheet"), mask = document.getElementById("moSheetMask");
  document.getElementById("moText").value = "";
  _moRenderThumbs();
  mask.classList.add("show");
  requestAnimationFrame(function() {
    s.classList.add("show");
  });
  setTimeout(function() {
    document.getElementById("moText").focus();
  }, 380);
}

function _moCloseSheet() {
  var s = document.getElementById("moSheet"), mask = document.getElementById("moSheetMask");
  if (!s) return;
  s.classList.remove("show");
  setTimeout(function() {
    mask.classList.remove("show");
  }, 340);
}

function _moRenderThumbs() {
  var box = document.getElementById("moThumbs");
  if (!box) return;
  box.innerHTML = _moDraftImgs.map(function(u, i) {
    return '<div class="mo-thumb"><img src="' + _moEsc(u) + '">' + '<button onclick="_moDropImg(' + i + ')">×</button></div>';
  }).join("");
  var btn = document.getElementById("moPostBtn");
  if (btn) btn.disabled = _moUploading;
}

function _moDropImg(i) {
  _moDraftImgs.splice(i, 1);
  _moRenderThumbs();
}

async function _moPickImg(input) {
  var files = Array.prototype.slice.call(input.files || []);
  input.value = "";
  if (!files.length) return;
  if (_moDraftImgs.length + files.length > 9) {
    toast("最多九张");
    files = files.slice(0, 9 - _moDraftImgs.length);
  }
  _moUploading = true;
  _moRenderThumbs();
  for (var i = 0; i < files.length; i++) {
    try {
      var fd = new FormData;
      fd.append("file", files[i]);
      var r = await api("/api/gallery/upload", {
        method: "POST",
        body: fd
      });
      var d = await r.json();
      if (d && d.url) _moDraftImgs.push(d.url);
    } catch (e) {
      toast("有张图没传上去");
    }
  }
  _moUploading = false;
  _moRenderThumbs();
}

async function _moPost() {
  var text = (document.getElementById("moText").value || "").trim();
  if (!text && !_moDraftImgs.length) {
    toast("写点什么，或者配张图");
    return;
  }
  var btn = document.getElementById("moPostBtn");
  btn.disabled = true;
  try {
    var r = await api("/api/moments", {
      method: "POST",
      body: JSON.stringify({
        author: "me",
        content: text,
        images: _moDraftImgs
      })
    });
    if (!r.ok) throw Error(r.status);
    _moDraftImgs = [];
    _moCloseSheet();
    await _moLoad();
  } catch (e) {
    toast("没发出去");
  }
  btn.disabled = false;
}

function _moZoom(src) {
  var lb = document.getElementById("moLightbox");
  if (!lb) return;
  lb.querySelector("img").src = src;
  lb.classList.add("show");
}