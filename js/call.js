var _segRec = null, _segChunks = [], _segStart = 0, _segPausedAt = 0;

var _ttsPCM = [], _ttsPCMRate = 24e3, _hisPendingText = "", _hisPendingEl = null;

function _startSeg() {
  if (!_callMediaStream) return;
  try {
    _segChunks = [];
    _segStart = Date.now();
    _segPausedAt = 0;
    _segRec = new MediaRecorder(_callMediaStream);
    _segRec.ondataavailable = function(e) {
      if (e.data && e.data.size) _segChunks.push(e.data);
    };
    _segRec.start();
  } catch (e) {
    _segRec = null;
    console.warn("[call] 录音起不来:", e.message);
  }
}

function _cutSeg(text, el) {
  if (!_segRec || _segRec.state === "inactive") {
    _segRec = null;
    return;
  }
  var rec = _segRec;
  if (_segPausedAt) {
    _segStart += Date.now() - _segPausedAt;
    _segPausedAt = 0;
  }
  var secs = Math.max(1, Math.round((Date.now() - _segStart) / 1e3));
  var type = rec.mimeType || "audio/webm";
  var chunks = _segChunks;
  _segRec.onstop = function() {
    var blob = new Blob(chunks, {
      type: type
    });
    _uploadCallVoice(blob, secs, type, "user", text, el);
  };
  _segRec = null;
  try {
    rec.stop();
  } catch (e) {}
}

function _stopSeg() {
  if (_segRec && _segRec.state !== "inactive") {
    _segRec.onstop = null;
    try {
      _segRec.stop();
    } catch (e) {}
  }
  _segRec = null;
  _segChunks = [];
  _segPausedAt = 0;
}

function _pauseSeg() {
  if (!_segRec || _segPausedAt) return;
  _segPausedAt = Date.now();
  try {
    _segRec.pause();
  } catch (e) {}
}

function _resumeSeg() {
  if (!_segRec || !_segPausedAt) return;
  _segStart += Date.now() - _segPausedAt;
  _segPausedAt = 0;
  try {
    _segRec.resume();
  } catch (e) {}
}

function _flushHisVoice(force) {
  if (!_hisPendingText || !_ttsPCM.length) {
    if (force && _hisPendingText) console.warn("[call] 最后一句没有音频可挂:", _hisPendingText.slice(0, 24));
    return;
  }
  if (!force && (_ttsPumping || _ttsQueue.length)) return;
  var pcm = _ttsPCM, rate = _ttsPCMRate, txt = _hisPendingText, el = _hisPendingEl;
  _ttsPCM = [];
  _hisPendingText = "";
  _hisPendingEl = null;
  var n = 0;
  for (var i = 0; i < pcm.length; i++) n += pcm[i].length;
  _uploadCallVoice(_pcmToWav(pcm, rate), Math.max(1, Math.round(n / rate)), "audio/wav", "assistant", txt, el);
}

function _pcmToWav(chunks, rate) {
  var total = 0, i;
  for (i = 0; i < chunks.length; i++) total += chunks[i].length;
  var buf = new ArrayBuffer(44 + total * 2), v = new DataView(buf);
  function str(off, x) {
    for (var j = 0; j < x.length; j++) v.setUint8(off + j, x.charCodeAt(j));
  }
  str(0, "RIFF");
  v.setUint32(4, 36 + total * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, total * 2, true);
  var off = 44;
  for (i = 0; i < chunks.length; i++) {
    var c = chunks[i];
    for (var k = 0; k < c.length; k++) {
      v.setInt16(off, c[k], true);
      off += 2;
    }
  }
  return new Blob([ buf ], {
    type: "audio/wav"
  });
}

async function _uploadCallVoice(blob, secs, type, role, text, el) {
  if (!text || !text.trim() || !blob || blob.size < 1200) return;
  if (!state.convId) return;
  var ext = /wav/.test(type) ? ".wav" : /mp4|aac/.test(type) ? ".m4a" : /ogg/.test(type) ? ".ogg" : ".webm";
  try {
    var form = new FormData;
    form.append("file", blob, "call-" + Date.now() + ext);
    var r = await fetch("/api/files/upload", {
      method: "POST",
      body: form,
      headers: {
        Authorization: "Bearer " + (state.token || "")
      }
    });
    if (!r.ok) throw Error("upload " + r.status);
    var d = await r.json();
    await fetch("/api/call/attach-voice", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + (state.token || "")
      },
      body: JSON.stringify({
        conv_id: state.convId,
        role: role,
        file_id: d.id,
        dur: _fmtDur(secs),
        text: text.trim()
      })
    });
    _swapToVoiceCard(el, d.id, _fmtDur(secs), text.trim());
  } catch (e) {
    console.warn("[call] 语音条没挂上:", e.message);
  }
}

var _interimEl = null;

function _showInterim(t) {
  if (!t) {
    if (_interimEl) {
      _interimEl.remove();
      _interimEl = null;
    }
    return;
  }
  if (!_interimEl) {
    _interimEl = document.createElement("div");
    _interimEl.className = "msg-user msg-interim";
    _interimEl.style.cssText = "padding:8px 16px;margin:4px 0;background:var(--bubble-user);border-radius:14px;font:14px var(--font-sans);color:var(--text-time);text-align:right;opacity:.55;font-style:italic";
    _callAppend(_interimEl);
  }
  _interimEl.textContent = t + "…";
}

var _SPEECH_GAP = 1500, _SPEECH_MAX = 12e3;

var _VAD_FINAL_GRACE = 420;

var _VAD_LATE_FINAL = 900;

var _speechBuf = "", _speechTimer = null, _speechFirstAt = 0;

var _lastSpeechText = "", _lastSpeechAt = 0;

var _lastInterim = "", _interimSent = {
  text: "",
  at: 0
};

function _bigramSim(a, b) {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  var A = {}, hit = 0, i, g;
  for (i = 0; i < a.length - 1; i++) {
    g = a.substr(i, 2);
    A[g] = (A[g] || 0) + 1;
  }
  for (i = 0; i < b.length - 1; i++) {
    g = b.substr(i, 2);
    if (A[g]) {
      A[g]--;
      hit++;
    }
  }
  return 2 * hit / (a.length - 1 + (b.length - 1));
}

function _matchSentInterim(fin) {
  var s = _interimSent;
  if (!s.text || Date.now() - s.at > 5e3) return fin;
  _interimSent = {
    text: "",
    at: 0
  };
  var f = _norm(fin), p = _norm(s.text);
  if (f.indexOf(p) === 0) {
    if (f.length - p.length < 2) {
      console.log("[call] final 跟发过的草稿一样，丢掉");
      return "";
    }
    var seen = 0, i = 0;
    for (;i < fin.length && seen < p.length; i++) {
      if (!/\s/.test(fin[i])) seen++;
    }
    console.log("[call] final 比草稿多一截，只补尾巴");
    return fin.slice(i).trim();
  }
  if (_bigramSim(f, p) >= .6) {
    console.log("[call] final 跟发过的草稿差不多，丢掉");
    return "";
  }
  return fin;
}

function _queueSpeech(t) {
  _speechBuf = _speechBuf ? _speechBuf + " " + t : t;
  if (!_speechFirstAt) _speechFirstAt = Date.now();
  if (_speechTimer) clearTimeout(_speechTimer);
  if (Date.now() - _speechFirstAt >= _SPEECH_MAX) {
    _flushSpeech();
    return;
  }
  var _wait = !_vadOn ? _SPEECH_GAP : _vadSpeaking ? _VAD_LATE_FINAL : 150;
  _speechTimer = setTimeout(_flushSpeech, _wait);
}

function _flushSpeech() {
  if (_speechTimer) {
    clearTimeout(_speechTimer);
    _speechTimer = null;
  }
  var t = _speechBuf.trim();
  _speechBuf = "";
  _speechFirstAt = 0;
  var _usedInterim = false;
  if (_vadOn && !_vadSpeaking && _lastInterim) {
    t = t ? t + " " + _lastInterim : _lastInterim;
    _interimSent = {
      text: _lastInterim,
      at: Date.now()
    };
    _lastInterim = "";
    _usedInterim = true;
  }
  if (!t) {
    _showInterim("");
    _stopSeg();
    return;
  }
  if (!_callWs || _callWs.readyState !== WebSocket.OPEN) {
    console.error("[call] 这句没发出去，ws readyState=" + (_callWs ? _callWs.readyState : "null") + " 内容=" + t);
    _showInterim("");
    _stopSeg();
    toast("没连上他，这句没发出去");
    return;
  }
  _showInterim("");
  if (t === _lastSpeechText && Date.now() - _lastSpeechAt < 6e3) {
    console.warn("[call] 丢弃重复识别:", t);
    _stopSeg();
    return;
  }
  _lastSpeechText = t;
  _lastSpeechAt = Date.now();
  var _wasBarge = _bargedIn;
  _bargedIn = false;
  _callTurn++;
  _vm = {
    turn: _callTurn,
    end: _vmEnd,
    sent: Date.now(),
    barged: _wasBarge,
    interim: _usedInterim
  };
  _vmEnd = 0;
  _resetTTSStream();
  _callWs.send(JSON.stringify({
    type: "speech",
    text: t,
    turn: _callTurn
  }));
  var bubble = _buildUserRow(t, String(Date.now()), []);
  _pendingVoiceRow(bubble, t);
  _callAppend(bubble);
  _cutSeg(t, bubble);
}

var _vadCtx = null, _vadNode = null, _vadOn = false;

var _vadNoise = .01, _vadHot = 0, _vadHotSince = 0, _vadSilenceSince = 0, _vadLastHotAt = 0, _vadSpeechMin = 1;

var _vadSpeaking = false;

var VAD = {
  startHold: 3,
  endSilenceMs: 650,
  bargeInMs: 560,
  bargeGapMs: 160,
  floor: .006,
  gain: 3.2,
  exitRatio: .62,
  speakingGain: 2.8,
  watchdogMs: 1600
};

var _VAD_WORKLET = "class VadMeter extends AudioWorkletProcessor{" + "constructor(){super();this.n=0;this.s=0}" + "process(i){var c=i[0]&&i[0][0];if(!c)return true;" + "for(var k=0;k<c.length;k++){this.s+=c[k]*c[k];this.n++}" + "if(this.n>=2048){this.port.postMessage(Math.sqrt(this.s/this.n));this.s=0;this.n=0}" + "return true}}" + 'registerProcessor("vad-meter",VadMeter);';

async function _startVAD() {
  if (!_callMediaStream || _vadOn) return false;
  try {
    _vadCtx = new (window.AudioContext || window.webkitAudioContext);
    await _vadCtx.resume();
    var url = URL.createObjectURL(new Blob([ _VAD_WORKLET ], {
      type: "application/javascript"
    }));
    await _vadCtx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    var src = _vadCtx.createMediaStreamSource(_callMediaStream);
    _vadNode = new AudioWorkletNode(_vadCtx, "vad-meter");
    _vadNode.port.onmessage = function(e) {
      _onVadLevel(e.data);
    };
    src.connect(_vadNode);
    _vadOn = true;
    _vadNoise = .01;
    _vadHot = 0;
    _vadHotSince = 0;
    _vadSilenceSince = 0;
    _vadLastHotAt = 0;
    _vadSpeaking = false;
    _vadSpeechMin = 1;
    console.log("[vad] 起来了，分句和打断都交给它");
    return true;
  } catch (e) {
    console.warn("[vad] 起不来，退回定时器分句:", e.message);
    _stopVAD();
    return false;
  }
}

function _stopVAD() {
  if (_vadNode) {
    try {
      _vadNode.port.onmessage = null;
      _vadNode.disconnect();
    } catch (e) {}
    _vadNode = null;
  }
  if (_vadCtx) {
    try {
      _vadCtx.close();
    } catch (e) {}
    _vadCtx = null;
  }
  _vadOn = false;
  _vadSpeaking = false;
  _vadHot = 0;
  _vadHotSince = 0;
  _vadSilenceSince = 0;
  _vadLastHotAt = 0;
}

function _onVadLevel(rms) {
  if (!_vadOn) return;
  var now = Date.now();
  var enter = Math.max(VAD.floor, _vadNoise * VAD.gain);
  if (_callSpeaking) enter *= VAD.speakingGain;
  if (!_vadSpeaking) {
    if (rms <= enter) _vadNoise = _vadNoise * .97 + rms * .03;
  } else {
    _vadSpeechMin = Math.min(_vadSpeechMin, rms);
    _vadNoise = Math.min(_vadNoise * 1.0015, Math.max(_vadNoise, _vadSpeechMin));
  }
  var exit = enter * VAD.exitRatio;
  if (rms > enter) _vadLastHotAt = now;
  if (!_vadSpeaking) {
    if (rms > enter) {
      _vadHot++;
      if (!_vadHotSince) _vadHotSince = now;
      if (_vadHot >= VAD.startHold) {
        var needed = _callSpeaking ? VAD.bargeInMs : 0;
        if (now - _vadHotSince >= needed) _vadSpeechStart();
      }
    } else if (!_callSpeaking || !_vadLastHotAt || now - _vadLastHotAt > VAD.bargeGapMs) {
      _vadHot = 0;
      _vadHotSince = 0;
    }
    return;
  }
  if (rms < exit) {
    if (!_vadSilenceSince) _vadSilenceSince = now; else if (now - _vadSilenceSince >= VAD.endSilenceMs) {
      _vadSpeechEnd();
      return;
    }
  } else {
    _vadSilenceSince = 0;
  }
  if (_vadLastHotAt && now - _vadLastHotAt >= VAD.watchdogMs) _vadSpeechEnd();
}

function _vadSpeechStart() {
  _vadSpeaking = true;
  _vadSpeechMin = 1;
  _vadLastHotAt = Date.now();
  _vadSilenceSince = 0;
  if (_callSpeaking) _bargeIn();
  if (!_segRec && !_callSpeaking) _startSeg();
}

function _vadSpeechEnd() {
  _vmEnd = Date.now();
  _vadSpeaking = false;
  _vadSilenceSince = 0;
  _vadHot = 0;
  _vadHotSince = 0;
  if (_speechTimer) clearTimeout(_speechTimer);
  _speechTimer = setTimeout(_flushSpeech, _VAD_FINAL_GRACE);
}

var _bargedIn = false;

var _callTurn = 0;

var _vm = {}, _vmEnd = 0;

function _vmSend() {
  var v = _vm, d = function(a, b) {
    return a && b ? b - a : -1;
  };
  if (!_callWs || _callWs.readyState !== 1) return;
  try {
    _callWs.send(JSON.stringify({
      type: "voice_metrics",
      turn: v.turn,
      endpoint_ms: d(v.end, v.sent),
      first_text_ms: d(v.sent, v.delta),
      cut_ms: d(v.delta, v.tts),
      tts_ms: d(v.tts, v.audio),
      first_sound_ms: d(v.end || v.sent, v.audio),
      barged: !!v.barged,
      interim: !!v.interim
    }));
  } catch (e) {}
}

var _hangupPending = false, _hangupGotResp = false, _hangupTimer = null;

function _maybeFinishHangup() {
  if (!_hangupPending || !_hangupGotResp || _ttsPumping || _ttsQueue.length) return;
  _finishHisHangup();
}

function _finishHisHangup() {
  if (!_hangupPending) return;
  _hangupPending = false;
  if (_hangupTimer) {
    clearTimeout(_hangupTimer);
    _hangupTimer = null;
  }
  toast("他挂断了");
  _hangupBy = "him";
  _stopCall();
}

function _bargeIn() {
  if (_bargedIn) return;
  console.log("[call] 她插话了，掐掉他这一轮");
  _bargedIn = true;
  if (_callWs && _callWs.readyState === 1) {
    try {
      _callWs.send(JSON.stringify({
        type: "interrupt",
        turn: _callTurn
      }));
    } catch (e) {}
  }
  _dropPrefetch();
  _ttsQueue.length = 0;
  _rawBuf = "";
  _stopTTSPlayback();
  _callSpeaking = false;
  _flushHisVoice(true);
  _resumeSeg();
  if (_callWs && _callRecording) {
    try {
      _callRecording.start();
    } catch (e) {}
  }
}

var _ttsSources = [];

function _stopTTSPlayback() {
  for (var i = 0; i < _ttsSources.length; i++) {
    try {
      _ttsSources[i].onended = null;
      _ttsSources[i].stop();
    } catch (e) {}
  }
  _ttsSources.length = 0;
  if (_audioCtx) {
    try {
      _audioCtx.close();
    } catch (e) {}
    _audioCtx = null;
  }
  _nextPlayTime = 0;
}

async function _startCall(incoming) {
  if (_callWs && (_callWs.readyState === 0 || _callWs.readyState === 1)) {
    _stopCall();
    return;
  }
  if (_callWs) {
    try {
      _callWs.close();
    } catch (e) {}
    _callWs = null;
  }
  var btn = $("callButton");
  btn.style.color = "#E54D2E";
  btn.title = "通话中…点击结束";
  _startCallTimer();
  try {
    _callWs = new WebSocket(wsUrl("/call"));
    if (!incoming) _showOutgoingCall();
    _callWs.onopen = function() {
      try {
        _callWs.send(JSON.stringify({
          type: "dial",
          turn: _callTurn
        }));
      } catch (e) {}
    };
    _callWs.onmessage = function(e) {
      var msg = JSON.parse(e.data);
      if (msg.type === "busy") {
        toast("他还在说上一句，等一下");
        return;
      }
      var _stale = msg.turn !== undefined && msg.turn !== _callTurn;
      if (msg.type === "delta") {
        if (!_stale) {
          if (_vm.turn === _callTurn && !_vm.delta) _vm.delta = Date.now();
          _feedCallDelta(msg.text);
        }
        return;
      }
      if (msg.type === "response") {
        _clearOutgoingCall();
        if (_stale) {
          if (msg.text) _callAppend(_buildClaudeRow(msg.text, "", "", String(Date.now())));
          return;
        }
        _hisPendingText = (msg.text || "").trim();
        _flushCallDelta(msg.text);
        var bubble = _buildClaudeRow(msg.text, "", "", String(Date.now()));
        _pendingVoiceRow(bubble, msg.text);
        _callAppend(bubble);
        _hisPendingEl = bubble;
        _flushHisVoice();
        if (_hangupPending) {
          _hangupGotResp = true;
          _maybeFinishHangup();
        }
      } else if (msg.type === "hangup") {
        if (!_hangupPending) {
          _hangupPending = true;
          _hangupGotResp = false;
          _hangupTimer = setTimeout(_finishHisHangup, 2e4);
        }
      } else if (msg.type === "error") {
        _clearOutgoingCall();
        toast("通话出错: " + msg.text);
      }
    };
    _callWs.onclose = function(ev) {
      console.error("[call] ws closed code=" + ev.code + " reason=" + (ev.reason || "(空)") + " clean=" + ev.wasClean);
      var wasUp = !!_callWs;
      _callWs = null;
      if (wasUp) {
        toast("通话连接断了（code " + ev.code + "）");
        _stopCall();
      }
      btn.style.color = "";
      btn.title = "点一下给他打电话 · 实时通话";
    };
    _callWs.onerror = function() {
      var ws = _callWs;
      console.error("[call] ws error, url=" + wsUrl + " readyState=" + (ws && ws.readyState));
      _callWs = null;
      try {
        if (ws) ws.close();
      } catch (e) {}
      toast("连不上通话服务，这通没接通");
      _stopCall();
      btn.style.color = "";
      btn.title = "点一下给他打电话 · 实时通话";
    };
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast("这台设备不支持实时听写（iPhone 上的 Safari 就不支持），先用语音消息吧");
      _stopCall();
      return;
    }
    _callMediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1
      }
    });
    await _startVAD();
    var rec = new SR;
    _srErrShown = {};
    rec.lang = "zh-CN";
    rec.interimResults = true;
    rec.continuous = true;
    rec.onresult = function(e) {
      if (_callSpeaking || !_bargedIn && Date.now() - _ttsEndAt < 350) {
        _lastInterim = "";
        _showInterim("");
        return;
      }
      var t = "", interim = "";
      for (var i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) t += e.results[i][0].transcript; else interim += e.results[i][0].transcript;
      }
      if (!_segRec) _startSeg();
      _lastInterim = interim.trim();
      if (t.trim()) {
        var _ft = _matchSentInterim(t.trim());
        if (_ft) _queueSpeech(_ft);
      }
      _showInterim(interim.trim() || (t.trim() ? "" : ""));
    };
    rec.onspeechstart = function() {
      if (!_segRec && !_callSpeaking) _startSeg();
    };
    rec.onerror = function(e) {
      if (e.error === "no-speech" || e.error === "aborted") return;
      console.error("[call]", e.error);
      if (_srErrShown[e.error]) return;
      _srErrShown[e.error] = 1;
      var _why = {
        "not-allowed": "没有听写权限（设置→隐私与安全→语音识别 / 麦克风）",
        "service-not-allowed": "听写服务被关了（设置→通用→键盘→启用听写）",
        "audio-capture": "麦克风被别的东西占着",
        network: "听写连不上网"
      }[e.error] || e.error;
      toast("听不见你说话：" + _why);
    };
    rec.onend = function() {
      if (_callWs && _callRecording === rec) {
        try {
          rec.start();
        } catch (e) {}
      }
    };
    rec.start();
    _callRecording = rec;
  } catch (e) {
    console.error("[call] 起电话时出错:", e);
    if (_callWs) {
      _callWs.onerror = null;
      _callWs.onclose = null;
    }
    var _perm = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
    toast(_perm ? "请允许麦克风权限" : "通话起不来：" + (e && e.name + " " + e.message || e));
    _stopCall();
  }
}

function _stopCall() {
  if (_callSeconds > 0) {
    var _m = Math.floor(_callSeconds / 60), _s = _callSeconds % 60;
    _logCall("ended", String(_m).padStart(2, "0") + ":" + String(_s).padStart(2, "0"), _hangupBy);
  }
  _hangupPending = false;
  if (_hangupTimer) {
    clearTimeout(_hangupTimer);
    _hangupTimer = null;
  }
  _hangupBy = "her";
  if (_speechTimer) {
    clearTimeout(_speechTimer);
    _speechTimer = null;
  }
  _speechBuf = "";
  _speechFirstAt = 0;
  _lastInterim = "";
  _interimSent = {
    text: "",
    at: 0
  };
  _showInterim("");
  _stopSeg();
  _stopVAD();
  _stopTTSPlayback();
  _bargedIn = false;
  _flushHisVoice(true);
  _ttsPCM = [];
  _hisPendingText = "";
  _resetTTSStream();
  _clearOutgoingCall();
  if (_callTimer) {
    clearInterval(_callTimer);
    _callTimer = null;
  }
  _callSeconds = 0;
  if (_callRecording) {
    _callRecording.stop();
    _callRecording = null;
  }
  if (_callMediaStream) {
    _callMediaStream.getTracks().forEach(function(t) {
      t.stop();
    });
    _callMediaStream = null;
  }
  if (_callWs) {
    _callWs.close();
    _callWs = null;
  }
  var btn = $("callButton");
  btn.style.color = "";
  btn.title = "点一下给他打电话 · 实时通话";
  _stopCallTimer();
}

function _startCallTimer() {
  _callSeconds = 0;
  _callTimer = setInterval(function() {
    _callSeconds++;
    var m = Math.floor(_callSeconds / 60), s = _callSeconds % 60;
    var btn = $("callButton");
    if (btn) btn.title = "通话中 " + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0") + "…点击结束";
  }, 1e3);
}

function _stopCallTimer() {
  var btn = $("callButton");
  if (btn) btn.title = "点一下给他打电话 · 实时通话";
}

window._toggleCall = function() {
  if (_callWs) {
    _stopCall();
    return;
  }
  _startCall();
};

var _callSpeaking = false;

var _srErrShown = {};

var _ttsEndAt = 0;

var _ttsPlayedAny = false;

var _rawBuf = "";

var _spokenNorm = "";

var _ttsQueue = [], _ttsPumping = false;

function _norm(x) {
  return (x || "").replace(/\s+/g, "");
}

function _speakableFront(x) {
  return (x || "").replace(/<(feel|memory|dream|flash|hold)>[\s\S]*?<\/\1>/g, "").replace(/<(feel|memory|dream|flash|hold)>[\s\S]*$/g, "").replace(/```[\s\S]*?```/g, "（这段代码我发到聊天框里了）").replace(/<想[·:][^>]*>([\s\S]*?)<\/想>/g, "$1").replace(/\[clawd:[^\]]*\]/g, "").replace(/\[music:[^\]]*\]/g, "").replace(/\[相册:[^\]]*\]/g, "").replace(/\[VOICE:[^\]]*\]/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/`([^`]*)`/g, "$1").replace(/^\s*#{1,6}\s*/gm, "").replace(/\*\*([^*]*)\*\*/g, "$1").replace(/(^|\s)\*([^*]+)\*/g, "$1$2").replace(/^\s*[-*+]\s+/gm, "").replace(/\n{2,}/g, "\n");
}

function _bufHeld(b) {
  if (/<(feel|memory|dream|flash|hold)>(?![\s\S]*<\/\1>)/.test(b)) return true;
  if (/<[^>]*$/.test(b)) return true;
  if (/\[[^\]]*$/.test(b)) return true;
  if (/```[\s\S]*$/.test(b) && (b.split("```").length - 1) % 2 === 1) return true;
  return false;
}

var _SENT_RE = /[。！？…；!?;]+["'”’」』)）\]]*|[.]+["'”’)\]]*(?=\s)/g;

var _COMMA_RE = /[，,、：:—]+["'”’)）\]]*/g;

var _FIRST_COMMA_MIN = 8;

function _feedCallDelta(t) {
  if (!t) return;
  _rawBuf += t;
  if (_bufHeld(_rawBuf)) return;
  var clean = _speakableFront(_rawBuf);
  var last = -1, m;
  _SENT_RE.lastIndex = 0;
  while ((m = _SENT_RE.exec(clean)) !== null) last = m.index + m[0].length;
  if (last < 0 && !_spokenNorm) {
    _COMMA_RE.lastIndex = 0;
    while ((m = _COMMA_RE.exec(clean)) !== null) {
      var end = m.index + m[0].length;
      if (_norm(clean.slice(0, end)).length >= _FIRST_COMMA_MIN) {
        last = end;
        break;
      }
    }
  }
  if (last < 0) return;
  var head = clean.slice(0, last), tail = clean.slice(last);
  var floor = _spokenNorm ? 12 : 4;
  if (_norm(head).length < floor) return;
  _rawBuf = tail;
  _spokenNorm += _norm(head);
  _enqueueTTS(head.trim());
}

function _flushCallDelta(finalText) {
  var full = (finalText || "").trim();
  var rest = full;
  if (_spokenNorm) {
    var seen = 0, cut = 0, acc = "";
    for (var i = 0; i < full.length && seen < _spokenNorm.length; i++) {
      if (!/\s/.test(full[i])) {
        seen++;
        acc += full[i];
      }
      cut = i + 1;
    }
    if (seen >= _spokenNorm.length && acc === _spokenNorm) {
      rest = full.slice(cut);
    } else {
      console.warn("[call] 收口对不上水位，跳过补念（已念" + _spokenNorm.length + "字）");
      rest = "";
    }
  }
  _rawBuf = "";
  _spokenNorm = "";
  if (rest.trim()) _enqueueTTS(rest.trim());
}

function _openTTSStream(text) {
  var h = {
    chunks: [],
    sampleRate: 24e3,
    done: false,
    err: null,
    cancelled: false,
    _wake: null,
    reader: null
  };
  h._notify = function() {
    if (h._wake) {
      var w = h._wake;
      h._wake = null;
      w();
    }
  };
  h.cancel = function() {
    if (h.cancelled) return;
    h.cancelled = true;
    try {
      if (h.reader) h.reader.cancel();
    } catch (e) {}
    h._notify();
  };
  h.wait = function() {
    return new Promise(function(rs) {
      if (h.chunks.length || h.done || h.err || h.cancelled) return rs();
      h._wake = rs;
    });
  };
  (async function() {
    var hd = {
      "Content-Type": "application/json"
    };
    if (state.token) hd.Authorization = "Bearer " + state.token;
    var r = await fetch("/api/tts/stream", {
      method: "POST",
      headers: hd,
      body: JSON.stringify({
        text: text
      })
    });
    if (!r.ok) throw new Error("stream endpoint returned " + r.status);
    var reader = h.reader = r.body.getReader();
    var decoder = new TextDecoder, buf = "";
    while (true) {
      var c = await reader.read();
      if (c.done) break;
      if (h.cancelled) {
        try {
          reader.cancel();
        } catch (e) {}
        break;
      }
      buf += decoder.decode(c.value, {
        stream: true
      });
      var lines = buf.split("\n");
      buf = lines.pop() || "";
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        if (line.indexOf("data: ") !== 0) continue;
        var obj = null;
        try {
          obj = JSON.parse(line.slice(6));
        } catch (e) {
          continue;
        }
        if (!obj) continue;
        if (obj.type === "meta") h.sampleRate = obj.sampleRate || 24e3; else if (obj.type === "audio") h.chunks.push(obj.data); else if (obj.type === "error") throw new Error(obj.message);
      }
      h._notify();
    }
  })().then(function() {
    h.done = true;
    h._notify();
  }, function(e) {
    h.err = e;
    h.done = true;
    h._notify();
  });
  return h;
}

function _ensurePrefetch() {
  if (!_ttsPumping) return;
  var nx = _ttsQueue[0];
  if (!nx || nx._pre || nx.turn !== _callTurn || _bargedIn) return;
  nx._pre = _openTTSStream(nx.text);
  console.log("[tts] 提前合成下一句:", JSON.stringify(nx.text.slice(0, 30)));
}

function _dropPrefetch() {
  for (var i = 0; i < _ttsQueue.length; i++) {
    if (_ttsQueue[i]._pre) {
      try {
        _ttsQueue[i]._pre.cancel();
      } catch (e) {}
    }
  }
}

function _enqueueTTS(text) {
  if (!text || !text.trim()) return;
  if (_bargedIn) {
    console.log("[tts] 这轮被打断了，不念:", JSON.stringify(text.slice(0, 30)));
    return;
  }
  console.log("[tts] 念:", JSON.stringify(text.slice(0, 60)), "(队列" + _ttsQueue.length + ")");
  if (_vm.turn === _callTurn && !_vm.tts) _vm.tts = Date.now();
  _ttsQueue.push({
    text: text,
    turn: _callTurn
  });
  if (!_ttsPumping) _pumpTTS(); else _ensurePrefetch();
}

async function _pumpTTS() {
  if (_ttsPumping) return;
  _ttsPumping = true;
  _callSpeaking = true;
  _pauseSeg();
  try {
    while (_ttsQueue.length) {
      var next = _ttsQueue.shift();
      if (next.turn !== _callTurn) continue;
      _callSpeaking = true;
      _pauseSeg();
      _ensurePrefetch();
      try {
        await _playStreamTTS(next.text, next.turn, next._pre);
      } catch (e) {
        console.warn("[tts] 这句没念成:", e.message);
      }
    }
  } finally {
    _ttsPumping = false;
    _callSpeaking = false;
    _ttsEndAt = Date.now();
    _resumeSeg();
    _flushHisVoice();
    if (_hangupPending) {
      _maybeFinishHangup();
      if (!_callWs) return;
    }
    setTimeout(function() {
      if (_callWs && _callRecording && !_ttsPumping) {
        try {
          _callRecording.start();
        } catch (e) {}
      }
    }, 350);
  }
}

function _resetTTSStream() {
  _rawBuf = "";
  _spokenNorm = "";
  _dropPrefetch();
  _ttsQueue.length = 0;
}

async function _speakWithMicPaused(text) {
  _callSpeaking = true;
  if (_callRecording) {
    try {
      _callRecording.abort ? _callRecording.abort() : _callRecording.stop();
    } catch (e) {}
  }
  try {
    await _playStreamTTS(text);
  } finally {
    _callSpeaking = false;
    setTimeout(function() {
      if (_callWs && _callRecording) {
        try {
          _callRecording.start();
        } catch (e) {}
      }
    }, 350);
  }
}

async function _playStreamTTS(text, turn, pre) {
  function _gone() {
    return _bargedIn || turn !== undefined && turn !== _callTurn;
  }
  var h = pre || _openTTSStream(text);
  try {
    _ttsPlayedAny = false;
    while (true) {
      if (_gone()) {
        h.cancel();
        break;
      }
      if (h.chunks.length) {
        var hex = h.chunks.shift();
        _ttsPlayedAny = true;
        if (!_gone()) _feedPCMChunk(hex, h.sampleRate);
        continue;
      }
      if (h.err) throw h.err;
      if (h.done) break;
      await h.wait();
    }
    if (_gone()) return;
    while (!_gone() && _audioCtx && _nextPlayTime > _audioCtx.currentTime) {
      await new Promise(function(rs) {
        setTimeout(rs, 100);
      });
    }
    if (!_gone()) await new Promise(function(rs) {
      setTimeout(rs, 120);
    });
  } catch (e) {
    if (_ttsPlayedAny) {
      console.warn("[tts] 播到一半失败，但已经出过声，不走兜底（避免念两遍）:", e.message);
      return;
    }
    if (_callWs) {
      console.warn("[tts] 通话中不走 speechSynthesis 兜底（避免换个嗓子念两遍）:", e.message);
      return;
    }
    console.warn("[tts] stream failed, fallback speechSynthesis:", e.message);
    await new Promise(function(rs) {
      try {
        var u = new SpeechSynthesisUtterance(text);
        u.lang = "zh-CN";
        u.rate = 1.1;
        u.onend = rs;
        u.onerror = rs;
        window.speechSynthesis.speak(u);
        setTimeout(rs, Math.min(3e4, 2e3 + text.length * 220));
      } catch (e2) {
        rs();
      }
    });
  }
}

function _feedPCMChunk(hex, sampleRate) {
  if (_bargedIn) return;
  if (!_audioCtx) {
    _audioCtx = new (window.AudioContext || window.webkitAudioContext);
    _nextPlayTime = _audioCtx.currentTime;
  }
  var len = Math.floor(hex.length / 4);
  var raw = new Int16Array(len);
  for (var i = 0; i < len; i++) {
    raw[i] = parseInt(hex.substr(i * 4, 2), 16) | parseInt(hex.substr(i * 4 + 2, 2), 16) << 8;
  }
  if (_callWs) {
    _ttsPCM.push(raw);
    _ttsPCMRate = sampleRate;
  }
  if (_callWs && _vm.turn === _callTurn && _vm.sent && !_vm.audio) {
    _vm.audio = Date.now();
    _vmSend();
  }
  var audioBuf = _audioCtx.createBuffer(1, raw.length, sampleRate);
  var ch = audioBuf.getChannelData(0);
  for (var i = 0; i < raw.length; i++) ch[i] = raw[i] / 32768;
  var src = _audioCtx.createBufferSource();
  src.buffer = audioBuf;
  src.connect(_audioCtx.destination);
  _ttsSources.push(src);
  var now = _audioCtx.currentTime;
  if (_nextPlayTime < now) _nextPlayTime = now;
  src.start(_nextPlayTime);
  _nextPlayTime += audioBuf.duration;
  src.onended = function() {
    var k = _ttsSources.indexOf(src);
    if (k >= 0) _ttsSources.splice(k, 1);
    if (!_audioCtx) return;
    if (_nextPlayTime <= _audioCtx.currentTime + .05) {
      _audioCtx.close();
      _audioCtx = null;
      _nextPlayTime = 0;
    }
  };
}