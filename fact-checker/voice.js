/* Reads an answer aloud from short recordings made ahead of time, so no key or paid service is on this page.
   window.VOICE_LINES (voice-lines.js) maps the exact words on the screen to a recording's file name.
   There is no computer voice here on purpose. Words with no recording are left for the reader. */
(function (root) {
  "use strict";
  var NOT_RECORDED = "Please read it on the screen.";
  var DATE_LINE = "The date we last checked the court news is on the screen.";
  var DATE = /^\(Court news checked [^()]+\)(?= |$)/;

  // Splits the words into recorded pieces. If some words have no recording, the list goes as far as it can and
  // ends by asking the person to read the rest on the screen.
  function plan(label, explanation, lines) {
    var keys = Object.keys(lines).sort(function (a, b) { return b.length - a.length; });
    var best = { at: 0, files: [] }, dead = {};
    function walk(at, files) {
      if (at > best.at) best = { at: at, files: files };
      if (at >= explanation.length) return files;
      if (dead[at]) return null;
      var rest = explanation.slice(at), d = rest.match(DATE), i, k, r;
      if (d) { r = walk(at + d[0].length + 1, files.concat(lines[DATE_LINE])); if (r) return r; }
      for (i = 0; i < keys.length; i++) {
        k = keys[i];
        if (rest === k || rest.indexOf(k + " ") === 0) { r = walk(at + k.length + 1, files.concat(lines[k])); if (r) return r; }
      }
      dead[at] = true;
      return null;
    }
    var first = lines[label + "."] ? [lines[label + "."]] : [], all = walk(0, []);
    return { complete: Boolean(all && first.length), files: first.concat(all || best.files.concat(lines[NOT_RECORDED])) };
  }

  // One audio player for the whole answer, because phones only let a tap start one.
  function Reader(lines, onStop) {
    var audio = new Audio(), queue = [], playing = false, saved = {}, timer = null;
    function url(f) { return "voice/" + f + ".mp3"; }
    // Download the later pieces while the first one plays, so there is no gap between them.
    function save(f) {
      if (saved[f]) return;
      fetch(url(f)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then(function (b) { saved[f] = URL.createObjectURL(new Blob([b], { type: "audio/mpeg" })); }).catch(function () {});
    }
    function stop(problem) {
      clearTimeout(timer);
      if (!playing) return;
      playing = false; queue = []; audio.pause(); onStop(problem === true);
    }
    function next() {
      clearTimeout(timer);
      if (!playing) return;
      if (!queue.length) { stop(); return; }
      var f = queue.shift();
      audio.src = saved[f] || url(f);
      timer = setTimeout(function () { stop(true); }, 15000); // nothing heard: say so instead of staying silent
      var p = audio.play();
      if (p) p.catch(function (e) { if (e.name !== "AbortError") stop(true); });
    }
    audio.addEventListener("playing", function () { clearTimeout(timer); });
    audio.addEventListener("ended", next);
    audio.addEventListener("error", function () { stop(true); });
    return {
      start: function (label, explanation) { queue = plan(label, explanation, lines).files; playing = true; next(); queue.forEach(save); },
      stop: stop,
      isPlaying: function () { return playing; }
    };
  }

  var api = { plan: plan, Reader: Reader };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.DmoVoice = api;
})(typeof window !== "undefined" ? window : this);
