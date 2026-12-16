(function(w) {
  function noop() {}
  [ "laTurnStart", "laStopThinking", "laSetDetail", "laSetPose", "pollCommands", "showTimerWidget", "startTimerCountdown", "_timerCmd", "focusLockStart", "focusLockStop", "focusLockPickApps", "focusLockRequestAuth", "getScreenTimeReport", "openTidePage", "openDreamTree", "openNestShelf", "openTravelGlobe", "ledgerRefresh" ].forEach(function(n) {
    if (!w[n]) w[n] = noop;
  });
  if (!w._cmdToLocalClock) w._cmdToLocalClock = function(s) {
    return s;
  };
  if (!w._jcEscape) w._jcEscape = function(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function(c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;"
      }[c];
    });
  };
  if (!w._JC) w._JC = {};
  w._focusLockSupported = false;
  w._screenTimeSupported = false;
  w._pollTimer = null;
})(window);