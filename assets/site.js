/* ==========================================================================
   Bohuainter — site behaviour and tool logic
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- navigation ---------- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("primary-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", nav.classList.contains("open") ? "true" : "false");
    });
  }
  /* mobile: tap "Tools" to expand the dropdown */
  document.querySelectorAll(".nav-item > .nav-link").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      if (window.innerWidth <= 860 && btn.parentElement.classList.contains("nav-item")) {
        if (btn.dataset.dropdown === "true") {
          e.preventDefault();
          btn.parentElement.classList.toggle("open");
        }
      }
    });
  });

  /* ---------- text metrics ---------- */
  function splitWords(t) {
    return t.trim() ? t.trim().split(/\s+/) : [];
  }
  function countWords(t) {
    return splitWords(t).length;
  }
  function countChars(t, spaces) {
    return spaces ? t.length : t.replace(/\s/g, "").length;
  }
  function countGraphemes(t) {
    try {
      if (typeof Intl !== "undefined" && Intl.Segmenter) {
        var seg = new Intl.Segmenter("en", { granularity: "grapheme" });
        var n = 0;
        seg.segment(t).forEach(function () { n++; });
        return n;
      }
    } catch (e) {}
    return Array.from(t).length;
  }
  var NOEMOJI_RE = /[\p{Extended_Pictographic}\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}\p{S}]/gu;
  function countNoEmoji(t) {
    try {
      return t.replace(NOEMOJI_RE, "").length;
    } catch (e) {
      return t.length;
    }
  }
  function countSentences(t) {
    var parts = t.split(/[.!?]+(?:\s|$)/).filter(function (s) {
      return s.trim().length > 0;
    });
    return parts.length;
  }
  function countParagraphs(t) {
    return t.split(/\n\s*\n|\n/).filter(function (s) {
      return s.trim().length > 0;
    }).length;
  }
  function readTime(words, wpm) {
    if (!words) return "0 min";
    var m = Math.ceil(words / (wpm || 225));
    return (m < 1 ? "<1" : m) + " min";
  }
  function fmt(n) {
    return (n || 0).toLocaleString("en-US");
  }
  function copyText(text) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {});
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }
  }
  function syllWord(word) {
    var w = word.toLowerCase().replace(/[^a-z]/g, "");
    if (!w) return 0;
    if (w.length <= 3) return 1;
    w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
    w = w.replace(/^y/, "");
    var m = w.match(/[aeiouy]{1,2}/g);
    return m ? m.length : 1;
  }
  /* shared limit bar renderer (used by the Instagram and LinkedIn counters) */
  function applyLimit(used, limit, outUsed, outTotal, outLeft, meter) {
    outUsed.textContent = fmt(used);
    outTotal.textContent = fmt(limit);
    outLeft.textContent = fmt(limit - used);
    var pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
    meter.style.width = pct + "%";
    meter.classList.toggle("is-over", used > limit);
  }

  /* ---------- shared live stats ---------- */
  window.Bohua = { countWords: countWords, countChars: countChars, fmt: fmt };

  /* ==========================================================
     Tool 1 — character counter
     ========================================================== */
  var cc = document.getElementById("cc-input");
  if (cc) {
    var ccOut = {
      chars: document.getElementById("cc-chars"),
      charsNs: document.getElementById("cc-chars-ns"),
      words: document.getElementById("cc-words"),
      sentences: document.getElementById("cc-sentences"),
      paragraphs: document.getElementById("cc-paragraphs"),
      lines: document.getElementById("cc-lines"),
      reading: document.getElementById("cc-reading"),
      emoji: document.getElementById("cc-emoji"),
      noemoji: document.getElementById("cc-noemoji")
    };
    var ccLimit = document.getElementById("cc-limit");
    var ccRemain = document.getElementById("cc-remaining");
    var render = function () {
      var t = cc.value;
      ccOut.chars.textContent = fmt(t.length);
      ccOut.charsNs.textContent = fmt(countChars(t, false));
      if (ccOut.emoji) ccOut.emoji.textContent = fmt(countGraphemes(t));
      if (ccOut.noemoji) ccOut.noemoji.textContent = fmt(countNoEmoji(t));
      ccOut.words.textContent = fmt(countWords(t));
      ccOut.sentences.textContent = fmt(countSentences(t));
      ccOut.paragraphs.textContent = fmt(countParagraphs(t));
      if (ccOut.lines) ccOut.lines.textContent = fmt(t ? t.split(/\n/).length : 0);
      ccOut.reading.textContent = readTime(countWords(t));
      if (ccRemain && ccLimit) {
        var lim = parseInt(ccLimit.value, 10);
        if (isNaN(lim) || lim < 0) {
          ccRemain.textContent = "\u221E";
          ccRemain.classList.remove("neg");
        } else {
          var left = lim - t.length;
          ccRemain.textContent = fmt(left);
          ccRemain.classList.toggle("neg", left < 0);
        }
      }
    };
    cc.addEventListener("input", render);
    if (ccLimit) ccLimit.addEventListener("input", render);
    render();

    document.querySelectorAll("[data-cc-action]").forEach(function (b) {
      b.addEventListener("click", function () {
        var act = b.dataset.ccAction;
        if (act === "clear") cc.value = "";
        if (act === "copy") {
          cc.select();
          document.execCommand("copy");
          b.textContent = "Copied";
          setTimeout(function () { b.textContent = "Copy text"; }, 1400);
          return;
        }
        if (act === "sample") {
          cc.value =
            "Clear writing is a habit, not a talent. Writers who count their words learn something surprising about their own rhythm. Short sentences carry weight. Longer ones give the reader room to breathe before the next idea arrives.\n\nTry writing without stopping for ten minutes, then count what you produced. The number is less important than the shape of the paragraph.";
        }
        render();
      });
    });
  }

  /* ==========================================================
     Tool 2 — words to pages calculator
     ========================================================== */
  var wp = document.getElementById("wp-words");
  if (wp) {
    var wpPage = document.getElementById("wp-per-page");
    var wpSize = document.getElementById("wp-size");
    var wpSpace = document.getElementById("wp-space");

    var wpOut = {
      pages: document.getElementById("wp-pages"),
      exact: document.getElementById("wp-exact"),
      sheets: document.getElementById("wp-sheets"),
      time: document.getElementById("wp-time"),
      single: document.getElementById("wp-single"),
      note: document.getElementById("wp-note")
    };

    var calcWp = function () {
      var words = parseFloat(wp.value) || 0;
      var perPage = parseFloat(wpPage.value) || 500;
      var size = wpSize.value;
      var dbl = wpSpace.value === "double";
      var single = perPage;
      var pages = words / perPage;
      var sheets = Math.ceil(pages * (dbl ? 2 : 1));

      wpOut.pages.textContent = fmt(Math.ceil(pages));
      wpOut.exact.textContent = pages.toFixed(pages < 10 ? 2 : 1);
      wpOut.sheets.textContent = fmt(sheets);
      wpOut.time.textContent = readTime(words);
      wpOut.single.textContent = fmt(perPage);
      wpOut.note.textContent =
        size === "a4" ? "Based on A4 at 12pt, 1 inch margins" : "Based on US Letter at 12pt, 1 inch margins";
    };

    [wp, wpPage].forEach(function (el) { el.addEventListener("input", calcWp); });
    [wpSize, wpSpace].forEach(function (el) { el.addEventListener("change", calcWp); });

    document.querySelectorAll("[data-preset]").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll("[data-preset]").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        wpPage.value = b.dataset.preset;
        calcWp();
      });
    });
    calcWp();

    /* the reverse direction: pages to words */
    var pv = document.getElementById("pv-pages");
    if (pv) {
      var pvOut = document.getElementById("pv-words");
      var calcPv = function () {
        var p = parseFloat(pv.value) || 0;
        var per = parseFloat(wpPage.value) || 500;
        pvOut.textContent = fmt(Math.round(p * per));
      };
      pv.addEventListener("input", calcPv);
      wpPage.addEventListener("input", calcPv);
      calcPv();
    }
  }

  /* ==========================================================
     Tool 3 — characters to words
     ========================================================== */
  var c2w = document.getElementById("c2w-chars");
  if (c2w) {
    var c2wOut = {
      words: document.getElementById("c2w-words"),
      sentences: document.getElementById("c2w-sentences"),
      minutes: document.getElementById("c2w-minutes"),
      paragraphs: document.getElementById("c2w-paragraphs"),
      perWord: document.getElementById("c2w-perword"),
      mode: document.getElementById("c2w-mode")
    };
    var calcC2w = function () {
      var withSpaces = c2wOut.mode.value === "with";
      var chars = parseFloat(c2w.value) || 0;
      var effective = withSpaces ? chars * 0.83 : chars;
      var words = effective / 5.1;
      var sentences = words / 15;
      var paragraphs = sentences / 4;
      var empty = chars <= 0;
      c2wOut.words.textContent = fmt(Math.round(words));
      c2wOut.sentences.textContent = empty ? "0" : fmt(Math.max(1, Math.round(sentences)));
      c2wOut.minutes.textContent = empty ? "0 min" : Math.max(1, Math.ceil(words / 225)) + " min";
      c2wOut.paragraphs.textContent = empty ? "0" : fmt(Math.max(1, Math.round(paragraphs)));
      c2wOut.perWord.textContent = words > 0 ? (chars / words).toFixed(2) : "0.00";
    };
    c2w.addEventListener("input", calcC2w);
    c2wOut.mode.addEventListener("change", calcC2w);
    calcC2w();
  }

  /* ==========================================================
     Tool 4 — essay word counter
     ========================================================== */
  var ew = document.getElementById("ew-input");
  if (ew) {
    var ewTarget = document.getElementById("ew-target");
    var ewOut = {
      words: document.getElementById("ew-words"),
      chars: document.getElementById("ew-chars"),
      sentences: document.getElementById("ew-sentences"),
      paragraphs: document.getElementById("ew-paragraphs"),
      avg: document.getElementById("ew-avg"),
      reading: document.getElementById("ew-reading"),
      progress: document.getElementById("ew-progress"),
      remain: document.getElementById("ew-remain"),
      meter: document.getElementById("ew-meter"),
      pages: document.getElementById("ew-pages")
    };
    var calcEw = function () {
      var t = ew.value;
      var words = countWords(t);
      var sentences = countSentences(t);
      var target = parseFloat(ewTarget.value) || 0;
      var pct = target > 0 ? Math.min(100, (words / target) * 100) : 0;
      ewOut.words.textContent = fmt(words);
      ewOut.chars.textContent = fmt(countChars(t, true));
      ewOut.sentences.textContent = fmt(sentences);
      ewOut.paragraphs.textContent = fmt(countParagraphs(t));
      ewOut.avg.textContent = sentences > 0 ? (words / sentences).toFixed(1) : "0";
      if (ewOut.reading) ewOut.reading.textContent = readTime(words);
      ewOut.pages.textContent = (words / 275).toFixed(1);
      ewOut.progress.textContent = target > 0 ? Math.round(pct) + "%" : "--";
      ewOut.remain.textContent = target > 0 ? fmt(Math.max(0, target - words)) : "--";
      ewOut.meter.style.width = pct + "%";
      ewOut.meter.style.background = words > target && target > 0 ? "#f59e0b" : "var(--blue)";
    };
    ew.addEventListener("input", calcEw);
    ewTarget.addEventListener("input", calcEw);
    calcEw();
  }

  /* ==========================================================
     Tool 5 & 6 — upper / lower case
     ========================================================== */
  var caseInput = document.getElementById("case-input");
  if (caseInput) {
    var caseOut = document.getElementById("case-output");
    var caseCount = document.getElementById("case-count");
    var run = function () {
      var mode = document.querySelector("[data-case].active");
      var v = caseInput.value;
      var r = v;
      if (mode) {
        switch (mode.dataset.case) {
          case "upper": r = v.toUpperCase(); break;
          case "lower": r = v.toLowerCase(); break;
          case "firstbig":
            r = v.replace(/(^|\s|["'(\[])(\S)/g, function (m, p, c) { return p + c.toUpperCase(); });
            break;
          case "title":
            r = (function (str) {
              var minor = { a: 1, an: 1, the: 1, and: 1, but: 1, or: 1, nor: 1, for: 1, so: 1, yet: 1, at: 1, by: 1, in: 1, of: 1, on: 1, per: 1, to: 1, up: 1, via: 1, as: 1, vs: 1 };
              var words = str.toLowerCase().split(/(\s+)/);
              var seen = 0;
              var total = words.filter(function (w) { return /\S/.test(w); }).length;
              return words.map(function (w) {
                if (!/\S/.test(w)) return w;
                seen++;
                var bare = w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
                var keepLower = seen > 1 && seen < total && minor[bare] === 1;
                return w.replace(/[a-z]/, function (c) { return keepLower ? c : c.toUpperCase(); });
              }).join("");
            })(v);
            break;
          case "alternating":
            r = (function (str) {
              var n = 0;
              return str.replace(/[a-zA-Z]/g, function (c) {
                n++;
                return n % 2 === 1 ? c.toLowerCase() : c.toUpperCase();
              });
            })(v);
            break;
          case "sentence":
            r = v.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, function (m) { return m.toUpperCase(); });
            break;
          case "slug":
            r = v.toLowerCase().trim()
              .replace(/['"\u2018\u2019\u201C\u201D]/g, "")
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "");
            break;
          case "inverse":
            r = v.replace(/[a-zA-Z]/g, function (c) {
              return c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase();
            });
            break;
          case "snake":
            r = v.toLowerCase().trim()
              .replace(/['"\u2018\u2019\u201C\u201D]/g, "")
              .replace(/[^a-z0-9]+/g, "_")
              .replace(/^_+|_+$/g, "");
            break;
          case "camel":
            r = v.toLowerCase().replace(/[^a-z0-9]+(.)/g, function (m, c) { return c.toUpperCase(); })
              .replace(/^[A-Z]/, function (c) { return c.toLowerCase(); });
            break;
          case "pascal":
            r = v.toLowerCase().replace(/(^|[^a-z0-9]+)(.)/g, function (m, p, c) { return c.toUpperCase(); });
            break;
        }
      }
      caseOut.value = r;
      caseOut.dispatchEvent(new Event("input"));
      if (caseCount) {
        caseCount.textContent = fmt(r.length) + " characters · " + fmt(countWords(r)) + " words";
      }
    };
    caseInput.addEventListener("input", run);
    document.querySelectorAll("[data-case]").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll("[data-case]").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        run();
      });
    });
    document.querySelectorAll("[data-case-copy]").forEach(function (b) {
      b.addEventListener("click", function () {
        caseOut.select();
        document.execCommand("copy");
        var old = b.textContent;
        b.textContent = "Copied";
        setTimeout(function () { b.textContent = old; }, 1400);
      });
    });
    document.querySelectorAll("[data-case-clear]").forEach(function (b) {
      b.addEventListener("click", function () {
        caseInput.value = "";
        caseOut.value = "";
        if (caseCount) caseCount.textContent = "0 characters · 0 words";
      });
    });
    document.querySelectorAll("[data-case-download]").forEach(function (b) {
      b.addEventListener("click", function () {
        var text = caseOut.value || "";
        var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "converted-text.txt";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      });
    });
    var sample = document.getElementById("case-sample");
    if (sample) {
      sample.addEventListener("click", function () {
        caseInput.value = sample.dataset.sample;
        run();
      });
    }
    run();
  }

  /* ==========================================================
     Tool 7 — twitter counter
     ========================================================== */
  var tw = document.getElementById("tw-input");
  if (tw) {
    var twOut = {
      chars: document.getElementById("tw-chars"),
      words: document.getElementById("tw-words"),
      meter: document.getElementById("tw-meter"),
      ring: document.getElementById("tw-ring"),
      status: document.getElementById("tw-status"),
      weighted: document.getElementById("tw-weighted"),
      para: document.getElementById("tw-para")
    };
    var limit = 280;
    document.querySelectorAll("[data-limit]").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll("[data-limit]").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        limit = parseInt(b.dataset.limit, 10);
        calcTw();
      });
    });
    /* X counts most CJK characters as 2 units */
    function weightedLength(str) {
      var n = 0;
      for (var i = 0; i < str.length; i++) {
        var code = str.charCodeAt(i);
        n += code > 0x2e80 ? 2 : 1;
      }
      return n;
    }
    /* X wraps every link in t.co and charges a flat 23 units regardless of length */
    var URL_RE = /(https?:\/\/|www\.)[^\s]+/gi;
    function weightedWithLinks(str) {
      var total = 0;
      var last = 0;
      var m;
      URL_RE.lastIndex = 0;
      while ((m = URL_RE.exec(str)) !== null) {
        total += weightedLength(str.slice(last, m.index)) + 23;
        last = m.index + m[0].length;
      }
      total += weightedLength(str.slice(last));
      return total;
    }
    var calcTw = function () {
      var v = tw.value;
      var used = weightedWithLinks(v);
      var remain = limit - used;
      var pct = Math.min(100, (used / limit) * 100);
      twOut.chars.textContent = fmt(used);
      twOut.words.textContent = fmt(countWords(v));
      /* No space：去掉所有空白后的字符数 */
      twOut.weighted.textContent = fmt(v.replace(/\s+/g, "").length);
      if (twOut.para) twOut.para.textContent = fmt(countParagraphs(v));
      twOut.meter.style.width = pct + "%";
      twOut.meter.style.background = remain < 0 ? "#dc2626" : remain < limit * 0.1 ? "#f59e0b" : "var(--blue)";
      twOut.ring.textContent = remain >= 0 ? "You have room for " + fmt(remain) + " more characters" : fmt(-remain) + " characters over the limit";
      twOut.status.textContent = remain < 0 ? "Too long" : remain < 20 ? "Almost full" : "Ready to post";
      twOut.status.style.color = remain < 0 ? "#dc2626" : remain < 20 ? "#b45309" : "#047857";
    };
    tw.addEventListener("input", calcTw);
    calcTw();
    var twSample = document.getElementById("tw-sample");
    if (twSample) {
      twSample.addEventListener("click", function () {
        tw.value = twSample.dataset.sample;
        calcTw();
      });
    }
  }

  /* ==========================================================
     Tool 8 — google meta counter
     ========================================================== */
  var metaTitle = document.getElementById("meta-title");
  if (metaTitle) {
    var metaDesc = document.getElementById("meta-desc");
    var mOut = {
      titleChars: document.getElementById("meta-title-chars"),
      titlePx: document.getElementById("meta-title-px"),
      titleState: document.getElementById("meta-title-state"),
      titleBar: document.getElementById("meta-title-bar"),
      descChars: document.getElementById("meta-desc-chars"),
      descPx: document.getElementById("meta-desc-px"),
      descState: document.getElementById("meta-desc-state"),
      descBar: document.getElementById("meta-desc-bar"),
      prevTitle: document.getElementById("prev-title"),
      prevDesc: document.getElementById("prev-desc"),
      prevUrl: document.getElementById("prev-url"),
      prevSlug: document.getElementById("prev-slug")
    };

    /* rough pixel estimator: desktop ~ 9px per char at avg width */
    function px(str, base) {
      var w = 0;
      for (var i = 0; i < str.length; i++) {
        var c = str[i];
        if (/[iljtfIr.,'!|]/.test(c)) w += base * 0.42;
        else if (/[mwMW]/.test(c)) w += base * 1.35;
        else if (/[A-Z0-9]/.test(c)) w += base * 1.05;
        else if (c === " ") w += base * 0.55;
        else w += base;
      }
      return Math.round(w);
    }

    function setState(el, bar, value, max, min) {
      var pct = Math.min(100, (value / max) * 100);
      bar.style.width = pct + "%";
      var label, color;
      if (value === 0) { label = "Empty"; color = "#9ca3af"; bar.style.background = "#d1d5db"; }
      else if (value < min) { label = "Too short"; color = "#b45309"; bar.style.background = "#f59e0b"; }
      else if (value > max) { label = "Cut off by Google"; color = "#b91c1c"; bar.style.background = "#dc2626"; }
      else { label = "Good length"; color = "#047857"; bar.style.background = "#10b981"; }
      el.textContent = label;
      el.style.color = color;
    }

    var calcMeta = function () {
      var t = metaTitle.value, d = metaDesc.value;
      mOut.titleChars.textContent = fmt(t.length);
      mOut.titlePx.textContent = fmt(px(t, 10.5)) + " px";
      mOut.descChars.textContent = fmt(d.length);
      mOut.descPx.textContent = fmt(px(d, 9.2)) + " px";
      setState(mOut.titleState, mOut.titleBar, t.length, 60, 30);
      setState(mOut.descState, mOut.descBar, d.length, 160, 70);
      mOut.prevTitle.textContent = t || "Your page title appears here";
      mOut.prevDesc.textContent = d || "Write a meta description that earns the click. Google shows roughly 155 characters on desktop.";
      mOut.prevUrl.textContent = "https://bohuainter.com/" + (mOut.prevSlug.value ? mOut.prevSlug.value.replace(/^\/|\/$/g, "") + "/" : "");
    };
    metaTitle.addEventListener("input", calcMeta);
    metaDesc.addEventListener("input", calcMeta);
    mOut.prevSlug.addEventListener("input", calcMeta);
    calcMeta();
  }

  /* ==========================================================
     Tool 9 — image alt text generator
     ========================================================== */
  var altInput = document.getElementById("alt-input");
  if (altInput) {
    var altOut = document.getElementById("alt-out");
    var altNameOut = document.getElementById("alt-name-out");
    var altPre = document.getElementById("alt-copy-pre");
    var altCopyAll = document.getElementById("alt-copy-all");

    function altTitleCase(v) {
      var clean = v.replace(/\s+/g, " ").trim();
      if (!clean) return "";
      return clean.split(" ").map(function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      }).join(" ");
    }

    function altSlug(v) {
      return v.trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-+|-+$/g, "")
        .replace(/-{2,}/g, "-");
    }

    function altBlock(alt, name) {
      return "Image name: " + name + "\nImage alt: " + alt;
    }

    function setAltValue(el, value) {
      el.textContent = value;
      el.classList.toggle("is-empty", !value);
    }

    function flashCopied(btn) {
      var original = btn.dataset.originalLabel || btn.textContent;
      btn.dataset.originalLabel = original;
      btn.textContent = "Copied";
      clearTimeout(btn._altTimer);
      btn._altTimer = setTimeout(function () {
        btn.textContent = original;
      }, 1400);
    }

    function copyAltText(text, btn) {
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-1000px";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); flashCopied(btn); } catch (e) {}
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () {
          flashCopied(btn);
        }, fallback);
      } else {
        fallback();
      }
    }

    var renderAlt = function () {
      var raw = altInput.value;
      var alt = altTitleCase(raw);
      var name = altSlug(raw);
      setAltValue(altOut, alt);
      setAltValue(altNameOut, name);
      altPre.textContent = altBlock(alt, name);
      altCopyAll.disabled = !raw.trim();
    };

    altInput.addEventListener("input", renderAlt);
    renderAlt();

    document.querySelectorAll("[data-alt-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var value = btn.dataset.altCopy === "alt" ? altOut.textContent : altNameOut.textContent;
        if (value) copyAltText(value, btn);
      });
    });

    altCopyAll.addEventListener("click", function () {
      if (!altInput.value.trim()) return;
      copyAltText(altBlock(altOut.textContent, altNameOut.textContent), altCopyAll);
    });

    var altSample = document.getElementById("alt-sample");
    if (altSample) {
      altSample.addEventListener("click", function () {
        altInput.value = "blue ceramic coffee mug on a wooden table";
        renderAlt();
        altInput.focus();
      });
    }

    var altClear = document.getElementById("alt-clear");
    if (altClear) {
      altClear.addEventListener("click", function () {
        altInput.value = "";
        renderAlt();
        altInput.focus();
      });
    }
  }

  /* ==========================================================
     Tool 10 — chinese word counter
     ========================================================== */
  var cw = document.getElementById("cwc-input");
  if (cw) {
    var HANZI_RE = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/g;
    var CJK_PUNCT_RE = /[，。！？；：、“”‘’（）《》〈〉【】〔〕「」『』～·—…•﹐﹒﹔﹕﹖﹗＄％＼｜]/g;
    var LAT_PUNCT_RE = /[,.!?;:"'()[\]{}<>\/\\|@#$%^&*~`+=\-_]/g;
    var cwOut = {
      hanzi: document.getElementById("cwc-hanzi"),
      words: document.getElementById("cwc-words"),
      chars: document.getElementById("cwc-chars"),
      enwords: document.getElementById("cwc-enwords"),
      punct: document.getElementById("cwc-punct"),
      sentences: document.getElementById("cwc-sentences"),
      paragraphs: document.getElementById("cwc-paragraphs"),
      reading: document.getElementById("cwc-reading")
    };
    var calcCw = function () {
      var t = cw.value;
      var hanzi = (t.match(HANZI_RE) || []).length;
      var enWords = (t.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
      var wordCount = hanzi + enWords;
      var charsNoSpace = t.replace(/\s/g, "").length;
      var punct = (t.match(CJK_PUNCT_RE) || []).length + (t.match(LAT_PUNCT_RE) || []).length;
      var sentences = t.split(/[。！？]+|[.!?]+(?:\s|$)/).filter(function (s) {
        return s.trim().length > 0;
      }).length;
      var paragraphs = t.split(/\n\s*\n|\n/).filter(function (s) {
        return s.trim().length > 0;
      }).length;
      cwOut.hanzi.textContent = fmt(hanzi);
      cwOut.words.textContent = fmt(wordCount);
      cwOut.chars.textContent = fmt(charsNoSpace);
      cwOut.enwords.textContent = fmt(enWords);
      cwOut.punct.textContent = fmt(punct);
      cwOut.sentences.textContent = fmt(sentences);
      cwOut.paragraphs.textContent = fmt(paragraphs);
      if (cwOut.reading) {
        cwOut.reading.textContent = (hanzi + enWords) > 0 ? Math.max(1, Math.round((hanzi + enWords) / 300)) + " min" : "0 min";
      }
    };
    cw.addEventListener("input", calcCw);
    var cwcClear = document.getElementById("cwc-clear");
    if (cwcClear) {
      cwcClear.addEventListener("click", function () {
        cw.value = "";
        calcCw();
        cw.focus();
      });
    }
    var cwcSample = document.getElementById("cwc-sample");
    if (cwcSample) {
      cwcSample.addEventListener("click", function () {
        cw.value = "中文文本没有空格，所以统计字数和统计词数是两件事。一个汉字算一个字，两个或多个字再组成一个词，例如电脑和人工智能。Mixed English words are counted separately.";
        calcCw();
        cw.focus();
      });
    }
    calcCw();
  }

  /* ==========================================================
     Tool 11 — instagram character counter
     ========================================================== */
  var ig = document.getElementById("ic-input");
  if (ig) {
    var igLimit = 2200;
    var igOut = {
      field: document.getElementById("ic-field"),
      chars: document.getElementById("ic-chars"),
      nospace: document.getElementById("ic-nospace"),
      words: document.getElementById("ic-words"),
      hashtags: document.getElementById("ic-hashtags"),
      mentions: document.getElementById("ic-mentions"),
      lines: document.getElementById("ic-lines"),
      used: document.getElementById("ic-used"),
      total: document.getElementById("ic-total"),
      left: document.getElementById("ic-left"),
      meter: document.getElementById("ic-meter")
    };
    var HASHTAG_RE = /#[\p{L}\p{N}_]+/gu;
    var MENTION_RE = /@[\p{L}\p{N}._]+/gu;

    function igTagCount(text, re, fallback) {
      try {
        return (text.match(re) || []).length;
      } catch (e) {
        return (text.match(fallback) || []).length;
      }
    }

    var calcIg = function () {
      var t = ig.value;
      var chars = countGraphemes(t);
      var words = countWords(t);
      igOut.chars.textContent = fmt(chars);
      igOut.nospace.textContent = fmt(countChars(t, false));
      igOut.words.textContent = fmt(words);
      igOut.hashtags.textContent = fmt(igTagCount(t, HASHTAG_RE, /#[A-Za-z0-9_]+/g));
      igOut.mentions.textContent = fmt(igTagCount(t, MENTION_RE, /@[A-Za-z0-9._]+/g));
      igOut.lines.textContent = fmt(t ? t.split("\n").length : 0);
      applyLimit(chars, igLimit, igOut.used, igOut.total, igOut.left, igOut.meter);
    };
    ig.addEventListener("input", calcIg);

    document.querySelectorAll("[data-ic-limit]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        document.querySelectorAll("[data-ic-limit]").forEach(function (c) {
          c.classList.toggle("active", c === chip);
        });
        igLimit = parseInt(chip.dataset.icLimit, 10) || 2200;
        igOut.field.textContent = chip.dataset.icField || "Caption";
        calcIg();
      });
    });

    var icSample = document.getElementById("ic-sample");
    if (icSample) {
      icSample.addEventListener("click", function () {
        ig.value = "One small change that saved our launch week.\n\nWe shipped the pricing page on a Tuesday instead of a Friday, and support tickets fell by half.\n\n#launchweek @ourteam";
        calcIg();
        ig.focus();
      });
    }
    var icClear = document.getElementById("ic-clear");
    if (icClear) {
      icClear.addEventListener("click", function () {
        ig.value = "";
        calcIg();
        ig.focus();
      });
    }
    calcIg();
  }

  /* ==========================================================
     Tool 12 — linkedin character counter
     ========================================================== */
  var li = document.getElementById("li-input");
  if (li) {
    var liLimit = 3000;
    var liOut = {
      field: document.getElementById("li-field"),
      chars: document.getElementById("li-chars"),
      nospace: document.getElementById("li-nospace"),
      words: document.getElementById("li-words"),
      lines: document.getElementById("li-lines"),
      hook: document.getElementById("li-hook"),
      reading: document.getElementById("li-reading"),
      used: document.getElementById("li-used"),
      total: document.getElementById("li-total"),
      left: document.getElementById("li-left"),
      meter: document.getElementById("li-meter")
    };

    var calcLi = function () {
      var t = li.value;
      var chars = countGraphemes(t);
      var words = countWords(t);
      var hook = t.split("\n")[0];
      liOut.chars.textContent = fmt(chars);
      liOut.nospace.textContent = fmt(countChars(t, false));
      liOut.words.textContent = fmt(words);
      liOut.lines.textContent = fmt(t ? t.split("\n").length : 0);
      liOut.hook.textContent = fmt(t ? hook.length : 0);
      liOut.reading.textContent = readTime(words, 220);
      applyLimit(chars, liLimit, liOut.used, liOut.total, liOut.left, liOut.meter);
    };
    li.addEventListener("input", calcLi);

    document.querySelectorAll("[data-li-limit]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        document.querySelectorAll("[data-li-limit]").forEach(function (c) {
          c.classList.toggle("active", c === chip);
        });
        liLimit = parseInt(chip.dataset.liLimit, 10) || 3000;
        liOut.field.textContent = chip.dataset.liField || "Post";
        calcLi();
      });
    });

    var liSample = document.getElementById("li-sample");
    if (liSample) {
      liSample.addEventListener("click", function () {
        li.value = "We cut our onboarding from nine screens to three and activation rose 22 percent.\n\nHere is what we removed. The company size field nobody used, the role picker that duplicated the job title, and the tour that ran before the first real task.\n\nWhat would you cut first?";
        calcLi();
        li.focus();
      });
    }
    var liClear = document.getElementById("li-clear");
    if (liClear) {
      liClear.addEventListener("click", function () {
        li.value = "";
        calcLi();
        li.focus();
      });
    }
    calcLi();
  }

  /* ==========================================================
     Tool 13 — website word counter
     ========================================================== */
  var ww = document.getElementById("ww-input");
  if (ww) {
    var WW_STOP = "the a an and or of to in for on at with is are was were be been it this that as by from you your we our its not but if then than so can will just into out up".split(" ");
    var wwOut = {
      words: document.getElementById("ww-words"),
      unique: document.getElementById("ww-unique"),
      chars: document.getElementById("ww-chars"),
      paras: document.getElementById("ww-paras"),
      reading: document.getElementById("ww-reading"),
      hits: document.getElementById("ww-hits"),
      top: document.getElementById("ww-top"),
      term: document.getElementById("ww-term")
    };

    function wwClean(raw) {
      var t = raw;
      if (/<\/?[a-z][\s\S]*>/i.test(t)) {
        t = t.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " ");
        t = t.replace(/<!--[\s\S]*?-->/g, " ");
        t = t.replace(/<[^>]+>/g, " ");
        t = t.replace(/&nbsp;/gi, " ")
             .replace(/&amp;/gi, "&")
             .replace(/&lt;/gi, "<")
             .replace(/&gt;/gi, ">")
             .replace(/&quot;/gi, '"')
             .replace(/&#39;/g, "'");
      }
      return t;
    }

    function wwToken(w) {
      try {
        return w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      } catch (e) {
        return w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
      }
    }

    var calcWw = function () {
      var text = wwClean(ww.value);
      var words = splitWords(text);
      var freq = {};
      var uniqueSet = {};
      words.forEach(function (raw) {
        var k = wwToken(raw);
        if (!k) return;
        uniqueSet[k] = true;
        if (k.length > 2 && WW_STOP.indexOf(k) === -1) freq[k] = (freq[k] || 0) + 1;
      });
      wwOut.words.textContent = fmt(words.length);
      wwOut.unique.textContent = fmt(Object.keys(uniqueSet).length);
      wwOut.chars.textContent = fmt(countChars(text, true));
      wwOut.paras.textContent = fmt(text.split(/\n\s*\n/).filter(function (p) {
        return p.trim().length > 0;
      }).length);
      wwOut.reading.textContent = readTime(words.length, 230);

      var term = (wwOut.term && wwOut.term.value || "").trim().toLowerCase();
      if (!term) {
        wwOut.hits.textContent = "0";
      } else {
        var hay = text.toLowerCase();
        var hits = 0;
        var idx = hay.indexOf(term);
        while (idx !== -1) {
          hits++;
          idx = hay.indexOf(term, idx + term.length);
        }
        wwOut.hits.textContent = fmt(hits);
      }

      var top = Object.keys(freq).sort(function (a, b) {
        return freq[b] - freq[a] || a.localeCompare(b);
      }).slice(0, 8);
      wwOut.top.innerHTML = top.length
        ? top.map(function (w) {
            return '<span class="chip" style="cursor:default">' + w + " " + freq[w] + "</span>";
          }).join("")
        : '<span style="font-size:13px;color:var(--gray-400)">Paste a page to see its most repeated words.</span>';
    };

    ww.addEventListener("input", calcWw);
    if (wwOut.term) wwOut.term.addEventListener("input", calcWw);
    var wwSample = document.getElementById("ww-sample");
    if (wwSample) {
      wwSample.addEventListener("click", function () {
        ww.value = "<h1>Shipping a static site in a weekend</h1>\n\nA static site is a folder of files. Every page is a file, every asset is a file, and the host serves them as they are. That simplicity is why a static site loads fast and costs almost nothing to run.\n\nThe trade off is that anything dynamic has to happen somewhere else. Forms need a service. Search needs an index. Comments need a third party or a build step that rebuilds the pages when someone posts.";
        calcWw();
        ww.focus();
      });
    }
    var wwClear = document.getElementById("ww-clear");
    if (wwClear) {
      wwClear.addEventListener("click", function () {
        ww.value = "";
        calcWw();
        ww.focus();
      });
    }
    calcWw();
  }

  /* ==========================================================
     Tool 14 — number counter (tap counter)
     ========================================================== */
  var ncTap = document.getElementById("nc-tap");
  if (ncTap) {
    var nc = { taps: 0, total: 0 };
    var ncStepEl = document.getElementById("nc-step");
    var ncTargetEl = document.getElementById("nc-target");
    var ncOut = {
      value: document.getElementById("nc-value"),
      taps: document.getElementById("nc-taps"),
      sum: document.getElementById("nc-sum"),
      step: document.getElementById("nc-step-out"),
      target: document.getElementById("nc-target-out"),
      left: document.getElementById("nc-left"),
      percent: document.getElementById("nc-percent"),
      progress: document.getElementById("nc-progress"),
      remain: document.getElementById("nc-remain"),
      meter: document.getElementById("nc-meter")
    };

    function ncStep() {
      var v = parseInt(ncStepEl.value, 10);
      return isNaN(v) || v < 1 ? 1 : v;
    }
    function ncTarget() {
      var v = parseInt(ncTargetEl.value, 10);
      return isNaN(v) || v < 0 ? 0 : v;
    }

    var calcNc = function () {
      var step = ncStep();
      var target = ncTarget();
      var pct = target > 0 ? Math.min(100, (nc.total / target) * 100) : 0;
      ncOut.value.textContent = fmt(nc.total);
      ncOut.taps.textContent = fmt(nc.taps);
      ncOut.sum.textContent = fmt(nc.total);
      ncOut.step.textContent = fmt(step);
      ncOut.target.textContent = target ? fmt(target) : "none";
      ncOut.left.textContent = target ? fmt(Math.max(0, target - nc.total)) : "-";
      ncOut.percent.textContent = Math.round(pct) + "%";
      ncOut.progress.textContent = Math.round(pct) + "%";
      ncOut.remain.textContent = target ? Math.max(0, target - nc.total) : 0;
      ncOut.meter.style.width = pct + "%";
    };

    ncTap.addEventListener("click", function () {
      nc.taps += 1;
      nc.total += ncStep();
      calcNc();
    });
    var ncMinus = document.getElementById("nc-minus");
    if (ncMinus) {
      ncMinus.addEventListener("click", function () {
        nc.total = Math.max(0, nc.total - ncStep());
        nc.taps += 1;
        calcNc();
      });
    }
    var ncClear = document.getElementById("nc-clear");
    if (ncClear) {
      ncClear.addEventListener("click", function () {
        nc.taps = 0;
        nc.total = 0;
        calcNc();
      });
    }
    [ncStepEl, ncTargetEl].forEach(function (el) {
      el.addEventListener("input", calcNc);
    });
    document.addEventListener("keydown", function (e) {
      if (e.code !== "Space" && e.key !== " ") return;
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      nc.taps += 1;
      nc.total += ncStep();
      calcNc();
    });
    calcNc();
  }

  /* ==========================================================
     Tool 15 — haiku checker
     ========================================================== */
  var hkL1 = document.getElementById("hk-l1");
  if (hkL1) {
    var hkLines = [
      { input: hkL1, target: 5, badge: document.getElementById("hk-s1") },
      { input: document.getElementById("hk-l2"), target: 7, badge: document.getElementById("hk-s2") },
      { input: document.getElementById("hk-l3"), target: 5, badge: document.getElementById("hk-s3") }
    ];
    var hkOut = {
      total: document.getElementById("hk-total"),
      words: document.getElementById("hk-words"),
      lines: document.getElementById("hk-lines"),
      longest: document.getElementById("hk-longest"),
      form: document.getElementById("hk-form"),
      verdict: document.getElementById("hk-verdict")
    };

    function hkSyllWord(word) {
      var w = word.toLowerCase().replace(/[^a-z]/g, "");
      if (!w) return 0;
      if (w.length <= 3) return 1;
      w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
      w = w.replace(/^y/, "");
      var m = w.match(/[aeiouy]{1,2}/g);
      return m ? m.length : 1;
    }

    function hkSyllLine(text) {
      var words = splitWords(text);
      if (!words.length) return 0;
      var n = 0;
      for (var i = 0; i < words.length; i++) n += hkSyllWord(words[i]);
      return n;
    }

    var calcHk = function () {
      var total = 0;
      var words = 0;
      var filled = 0;
      var longest = 0;
      var ok = true;
      hkLines.forEach(function (row) {
        var n = hkSyllLine(row.input.value);
        total += n;
        words += countWords(row.input.value);
        if (row.input.value.trim()) filled++;
        longest = Math.max(longest, n);
        row.badge.textContent = n + " / " + row.target;
        row.badge.classList.toggle("ok", n === row.target);
        row.badge.classList.toggle("over", n > row.target);
        if (n !== row.target) ok = false;
      });
      hkOut.total.textContent = fmt(total);
      hkOut.words.textContent = fmt(words);
      hkOut.lines.textContent = fmt(filled);
      hkOut.longest.textContent = fmt(longest);
      hkOut.form.textContent = ok && filled === 3 ? "5-7-5" : "Off";
      if (filled < 3) {
        hkOut.verdict.textContent = "Add three lines to check the form.";
        hkOut.verdict.style.color = "var(--gray-500)";
      } else if (ok) {
        hkOut.verdict.textContent = "5-7-5 holds. This poem is in haiku form.";
        hkOut.verdict.style.color = "#047857";
      } else {
        hkOut.verdict.textContent = "Not 5-7-5 yet. " + total + " syllables across three lines, 17 needed.";
        hkOut.verdict.style.color = "#b45309";
      }
    };

    hkLines.forEach(function (row) {
      row.input.addEventListener("input", calcHk);
    });

    var HK_FIVE = ["a morning glory", "beside the still pond", "the old wooden gate", "one crow on the wire"];
    var HK_SEVEN = ["and the white petals open", "the morning glory climbs on", "a river under the bridge"];

    var hkSample = document.getElementById("hk-sample");
    if (hkSample) {
      hkSample.addEventListener("click", function () {
        hkLines[0].input.value = HK_FIVE[0];
        hkLines[1].input.value = HK_SEVEN[0];
        hkLines[2].input.value = HK_FIVE[1];
        calcHk();
      });
    }
    var hkMake = document.getElementById("hk-make");
    if (hkMake) {
      hkMake.addEventListener("click", function () {
        hkLines[0].input.value = HK_FIVE[Math.floor(Math.random() * HK_FIVE.length)];
        hkLines[1].input.value = HK_SEVEN[Math.floor(Math.random() * HK_SEVEN.length)];
        hkLines[2].input.value = HK_FIVE[Math.floor(Math.random() * HK_FIVE.length)];
        calcHk();
      });
    }
    var hkClear = document.getElementById("hk-clear");
    if (hkClear) {
      hkClear.addEventListener("click", function () {
        hkLines.forEach(function (row) { row.input.value = ""; });
        calcHk();
      });
    }
    calcHk();
  }

  /* ==========================================================
     Tool 16 — link counter and URL length checker
     ========================================================== */
  var lk = document.getElementById("lk-input");
  if (lk) {
    var lkOut = {
      count: document.getElementById("lk-count"),
      unique: document.getElementById("lk-unique"),
      domains: document.getElementById("lk-domains"),
      over: document.getElementById("lk-over"),
      longest: document.getElementById("lk-longest"),
      average: document.getElementById("lk-average"),
      list: document.getElementById("lk-list")
    };

    function lkDomain(url) {
      var m = url.match(/^[a-z][a-z0-9+.-]*:\/\/([^\/?#:]+)/i);
      if (m) return m[1].toLowerCase().replace(/^www\./, "");
      m = url.match(/^([a-z0-9-]+(?:\.[a-z0-9-]+)+)/i);
      return m ? m[1].toLowerCase().replace(/^www\./, "") : "";
    }

    var calcLk = function () {
      var urls = lk.value.split(/\n+/).map(function (s) {
        return s.trim();
      }).filter(Boolean);
      var seen = {};
      var domains = {};
      var over = 0;
      var longest = 0;
      var sum = 0;
      urls.forEach(function (u) {
        seen[u] = true;
        var dom = lkDomain(u);
        if (dom) domains[dom] = true;
        if (u.length > 75) over++;
        longest = Math.max(longest, u.length);
        sum += u.length;
      });
      lkOut.count.textContent = fmt(urls.length);
      lkOut.unique.textContent = fmt(Object.keys(seen).length);
      lkOut.domains.textContent = fmt(Object.keys(domains).length);
      lkOut.over.textContent = fmt(over);
      lkOut.longest.textContent = fmt(longest);
      lkOut.average.textContent = urls.length ? fmt(Math.round(sum / urls.length)) : "0";
      lkOut.list.innerHTML = urls.slice(0, 8).map(function (u) {
        var cls = u.length > 75 ? "lk-row over" : "lk-row";
        return '<div class="' + cls + '"><span class="lk-url">' + u.replace(/&/g, "&amp;").replace(/</g, "&lt;") +
               '</span><span class="lk-len">' + u.length + "</span></div>";
      }).join("");
    };

    lk.addEventListener("input", calcLk);
    var lkSample = document.getElementById("lk-sample");
    if (lkSample) {
      lkSample.addEventListener("click", function () {
        lk.value = "https://bohuainter.com/tool/character-counter/\nhttps://bohuainter.com/tool/number-counter/\nhttps://example.com/a/very/long/path/that/keeps/going/and/going/until/it/is/cut/off/in/a/search/result\nhttps://bohuainter.com/tool/character-counter/";
        calcLk();
        lk.focus();
      });
    }
    var lkClear = document.getElementById("lk-clear");
    if (lkClear) {
      lkClear.addEventListener("click", function () {
        lk.value = "";
        calcLk();
        lk.focus();
      });
    }
    calcLk();
  }

  /* ==========================================================
     Tool 17 — word frequency counter
     ========================================================== */
  var wf = document.getElementById("wf-input");
  if (wf) {
    var wfOut = {
      words: document.getElementById("wf-words"),
      unique: document.getElementById("wf-unique"),
      chars: document.getElementById("wf-chars"),
      sents: document.getElementById("wf-sents"),
      longest: document.getElementById("wf-longest"),
      avg: document.getElementById("wf-avg"),
      top: document.getElementById("wf-top")
    };
    var wfNorm = function (w) {
      return w.toLowerCase().replace(/[^a-z0-9'-]/g, "");
    };
    var calcWf = function () {
      var words = splitWords(wf.value).map(wfNorm).filter(Boolean);
      var freq = {};
      var longest = 0;
      var sum = 0;
      words.forEach(function (w) {
        freq[w] = (freq[w] || 0) + 1;
        if (w.length > longest) longest = w.length;
        sum += w.length;
      });
      wfOut.words.textContent = fmt(words.length);
      wfOut.unique.textContent = fmt(Object.keys(freq).length);
      wfOut.chars.textContent = fmt(wf.value.length);
      wfOut.sents.textContent = fmt(countSentences(wf.value));
      wfOut.longest.textContent = fmt(longest);
      wfOut.avg.textContent = words.length ? (sum / words.length).toFixed(1) : "0";
      var top = Object.keys(freq).sort(function (a, b) {
        return freq[b] - freq[a] || a.localeCompare(b);
      }).slice(0, 8);
      wfOut.top.innerHTML = top.length
        ? top.map(function (w) {
            return '<span class="chip" style="cursor:default">' + w + " " + freq[w] + "</span>";
          }).join("")
        : '<span style="font-size:13px;color:var(--gray-400)">Paste a text to see its most frequent words.</span>';
    };
    wf.addEventListener("input", calcWf);
    var wfSample = document.getElementById("wf-sample");
    if (wfSample) {
      wfSample.addEventListener("click", function () {
        wf.value = "The old bridge crosses the river at the edge of town. Every morning the same birds cross the bridge, and every evening the same lights come on. The bridge does not care what crosses it. It only knows the river below and the weight above.";
        calcWf();
        wf.focus();
      });
    }
    var wfClear = document.getElementById("wf-clear");
    if (wfClear) {
      wfClear.addEventListener("click", function () {
        wf.value = "";
        calcWf();
        wf.focus();
      });
    }
    calcWf();
  }

  /* ==========================================================
     Tool 18 — sentence counter
     ========================================================== */
  var sc = document.getElementById("sc-input");
  if (sc) {
    var scOut = {
      sents: document.getElementById("sc-sents"),
      words: document.getElementById("sc-words"),
      chars: document.getElementById("sc-chars"),
      avg: document.getElementById("sc-avg"),
      longest: document.getElementById("sc-longest"),
      read: document.getElementById("sc-read")
    };
    var calcSc = function () {
      var t = sc.value;
      var parts = t.split(/[.!?]+(?:\s|$)/).filter(function (s) {
        return s.trim().length > 0;
      });
      var words = countWords(t);
      var longest = 0;
      parts.forEach(function (s) {
        longest = Math.max(longest, countWords(s));
      });
      scOut.sents.textContent = fmt(parts.length);
      scOut.words.textContent = fmt(words);
      scOut.chars.textContent = fmt(t.length);
      scOut.avg.textContent = parts.length ? (words / parts.length).toFixed(1) : "0";
      if (scOut.longest) scOut.longest.textContent = fmt(longest);
      scOut.read.textContent = readTime(words);
    };
    sc.addEventListener("input", calcSc);
    var scSample = document.getElementById("sc-sample");
    if (scSample) {
      scSample.addEventListener("click", function () {
        sc.value = "Morning fog kept the valley quiet. By ten the sun had burned it off, and the trail was dry again. We walked to the ridge, ate quickly, and started down before the wind picked up. Nobody said much on the way back.";
        calcSc();
        sc.focus();
      });
    }
    var scClear = document.getElementById("sc-clear");
    if (scClear) {
      scClear.addEventListener("click", function () {
        sc.value = "";
        calcSc();
        sc.focus();
      });
    }
    calcSc();
  }

  /* ==========================================================
     Tool 19 — paragraph counter
     ========================================================== */
  var pc = document.getElementById("pc-input");
  if (pc) {
    var pcOut = {
      paras: document.getElementById("pc-paras"),
      words: document.getElementById("pc-words"),
      sents: document.getElementById("pc-sents"),
      chars: document.getElementById("pc-chars"),
      avg: document.getElementById("pc-avg"),
      longest: document.getElementById("pc-longest")
    };
    var calcPc = function () {
      var t = pc.value;
      var parts = t.split(/\n\s*\n|\n/).filter(function (s) {
        return s.trim().length > 0;
      });
      var longest = 0;
      parts.forEach(function (s) {
        longest = Math.max(longest, countWords(s));
      });
      pcOut.paras.textContent = fmt(parts.length);
      pcOut.words.textContent = fmt(countWords(t));
      pcOut.sents.textContent = fmt(countSentences(t));
      pcOut.chars.textContent = fmt(t.length);
      pcOut.avg.textContent = parts.length ? (countWords(t) / parts.length).toFixed(1) : "0";
      pcOut.longest.textContent = fmt(longest);
    };
    pc.addEventListener("input", calcPc);
    var pcSample = document.getElementById("pc-sample");
    if (pcSample) {
      pcSample.addEventListener("click", function () {
        pc.value = "The kitchen was the heart of the house.\n\nNobody cooked much, but everyone ended up there with a cup of something, talking over the day. The table had three different chairs from three different sets, and nobody could remember where the fourth had gone.\n\nWhen the house was sold, the table went to the youngest, chairs and all.";
        calcPc();
        pc.focus();
      });
    }
    var pcClear = document.getElementById("pc-clear");
    if (pcClear) {
      pcClear.addEventListener("click", function () {
        pc.value = "";
        calcPc();
        pc.focus();
      });
    }
    calcPc();
  }

  /* ==========================================================
     Tool 20 — line counter
     ========================================================== */
  var lc = document.getElementById("lc-input");
  if (lc) {
    var lcOut = {
      lines: document.getElementById("lc-lines"),
      filled: document.getElementById("lc-filled"),
      empty: document.getElementById("lc-empty"),
      words: document.getElementById("lc-words"),
      chars: document.getElementById("lc-chars"),
      longest: document.getElementById("lc-longest")
    };
    var calcLc = function () {
      var t = lc.value;
      var lines = t.length ? t.split("\n") : [];
      var filled = lines.filter(function (s) {
        return s.trim().length > 0;
      }).length;
      var longest = 0;
      lines.forEach(function (s) {
        longest = Math.max(longest, s.length);
      });
      lcOut.lines.textContent = fmt(lines.length);
      lcOut.filled.textContent = fmt(filled);
      lcOut.empty.textContent = fmt(lines.length - filled);
      lcOut.words.textContent = fmt(countWords(t));
      lcOut.chars.textContent = fmt(t.length);
      lcOut.longest.textContent = fmt(longest);
      calcLcDetails();
    };
    lc.addEventListener("input", calcLc);
    var lcSample = document.getElementById("lc-sample");
    if (lcSample) {
      lcSample.addEventListener("click", function () {
        lc.value = "app/\n  main.py\n  helpers.py\n  settings.py\ntests/\n  test_main.py\nREADME.md\nLICENSE";
        calcLc();
        lc.focus();
      });
    }
    var lcClear = document.getElementById("lc-clear");
    if (lcClear) {
      lcClear.addEventListener("click", function () {
        lc.value = "";
        calcLc();
        lc.focus();
      });
    }
    var lcBlankSel = document.getElementById("lc-blank");
    var lcSortSel = document.getElementById("lc-sort");
    var lcRows = document.getElementById("lc-rows");
    var lcSummary = document.getElementById("lc-summary");
    var lcCopyCsv = document.getElementById("lc-copy-csv");

    var lcState = { blank: "include", sort: "original" };

    var lcEsc = function (str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    };

    var calcLcDetails = function () {
      if (!lcRows) return;
      var t = lc.value;
      var lines = t.length ? t.split("\n") : [];
      var items = lines.map(function (s, i) {
        return { no: i + 1, text: s, chars: s.length, words: s.trim() ? countWords(s) : 0, filled: s.trim().length > 0 };
      });

      var blank = lcState.blank;
      var shown = items.filter(function (it) {
        if (blank === "include") return true;
        return it.filled;
      });

      // Exclude 模式下，可见行重新从 1 开始编号；其它模式保留原始行号
      var view = shown.map(function (it, idx) {
        return { no: blank === "exclude" ? idx + 1 : it.no, text: it.text, chars: it.chars, words: it.words, filled: it.filled };
      });

      var sort = lcState.sort;
      if (sort !== "original") {
        var filledRows = view.filter(function (it) { return it.filled; });
        var blankRows = view.filter(function (it) { return !it.filled; });
        filledRows.sort(function (a, b) {
          if (sort === "longest") return b.chars - a.chars || a.no - b.no;
          if (sort === "shortest") return a.chars - b.chars || a.no - b.no;
          var ta = a.text.trim().toLowerCase(), tb = b.text.trim().toLowerCase();
          if (ta === tb) return a.no - b.no;
          return sort === "az" ? (ta < tb ? -1 : 1) : (ta > tb ? -1 : 1);
        });
        view = filledRows.concat(blankRows);
      }

      var html = "";
      if (!view.length) {
        html = '<tr class="lc-empty-row"><td colspan="4">' + (lines.length ? "No lines to show" : "No text entered") + "</td></tr>";
      } else {
        var totalChars = 0, totalWords = 0;
        shown.forEach(function (it) { if (it.filled) { totalChars += it.chars; totalWords += it.words; } });
        view.forEach(function (it) {
          html += '<tr class="' + (it.filled ? "lc-row" : "lc-row is-blank") + '">'
            + '<td class="lc-col-num">' + it.no + "</td>"
            + '<td class="lc-col-text">' + (it.filled ? '<code>' + lcEsc(it.text) + "</code>" : '<span class="lc-blankmark">blank line</span>') + "</td>"
            + '<td class="lc-col-chars">' + it.chars + "</td>"
            + '<td class="lc-col-words">' + it.words + "</td>"
            + "</tr>";
        });
      }
      lcRows.innerHTML = html;

      if (lcSummary) {
        if (!view.length) lcSummary.textContent = "";
        else {
          var filledShown = shown.filter(function (it) { return it.filled; }).length;
          var avgC = filledShown ? Math.round(totalChars / filledShown) : 0;
          var avgW = filledShown ? (Math.round((totalWords / filledShown) * 10) / 10) : 0;
          lcSummary.textContent = "Showing " + view.length + " of " + lines.length + " lines \u00b7 " + filledShown + " non-empty \u00b7 avg " + avgC + " chars / " + avgW + " words per line";
        }
      }
      lcCopyCsv.lastCsv = view;
    };

    if (lcBlankSel) lcBlankSel.addEventListener("change", function () { lcState.blank = lcBlankSel.value; calcLcDetails(); });
    if (lcSortSel) lcSortSel.addEventListener("change", function () { lcState.sort = lcSortSel.value; calcLcDetails(); });

    if (lcCopyCsv) {
      lcCopyCsv.lastCsv = [];
      lcCopyCsv.addEventListener("click", function () {
        var rows = lcCopyCsv.lastCsv || [];
        var csv = "Line,Contents,Characters,Words\n" + rows.map(function (it) {
          var c = '"' + String(it.text).replace(/"/g, '""') + '"';
          return it.no + "," + c + "," + it.chars + "," + it.words;
        }).join("\n");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(csv).then(function () {
            var old = lcCopyCsv.textContent;
            lcCopyCsv.textContent = "Copied";
            setTimeout(function () { lcCopyCsv.textContent = old; }, 1400);
          });
        }
      });
    }

    calcLcDetails();
  }

  /* ==========================================================
     Tool 21 — syllable counter
     ========================================================== */
  var sy = document.getElementById("sy-input");
  if (sy) {
    var syOut = {
      syll: document.getElementById("sy-syll"),
      words: document.getElementById("sy-words"),
      chars: document.getElementById("sy-chars"),
      avg: document.getElementById("sy-avg"),
      one: document.getElementById("sy-one"),
      longest: document.getElementById("sy-longest")
    };
    var calcSy = function () {
      var words = splitWords(sy.value);
      var total = 0;
      var one = 0;
      var most = 0;
      words.forEach(function (w) {
        var n = syllWord(w);
        total += n;
        if (n === 1) one++;
        most = Math.max(most, n);
      });
      syOut.syll.textContent = fmt(total);
      syOut.words.textContent = fmt(words.length);
      syOut.chars.textContent = fmt(sy.value.length);
      syOut.avg.textContent = words.length ? (total / words.length).toFixed(1) : "0";
      syOut.one.textContent = fmt(one);
      syOut.longest.textContent = fmt(most);
    };
    sy.addEventListener("input", calcSy);
    var sySample = document.getElementById("sy-sample");
    if (sySample) {
      sySample.addEventListener("click", function () {
        sy.value = "The quiet harbor waited under a gray morning sky. Fishing boats rocked gently beside the stone pier, and gulls argued over scraps near the market stalls.";
        calcSy();
        sy.focus();
      });
    }
    var syClear = document.getElementById("sy-clear");
    if (syClear) {
      syClear.addEventListener("click", function () {
        sy.value = "";
        calcSy();
        sy.focus();
      });
    }
    calcSy();
  }

  /* ==========================================================
     Tool 22 — hashtag counter
     ========================================================== */
  /* ---- 平台标签数量上限（改这里即可）---- */
  var PLATFORM_LIMITS = [
    { name: "X",         recMin: 1, recMax: 2, max: null },
    { name: "Instagram", recMin: 3, recMax: 5, max: 5 },
    { name: "TikTok",    recMin: 3, recMax: 5, max: 5 },
    { name: "Facebook",  recMin: 1, recMax: 2, max: null },
    { name: "LinkedIn",  recMin: 3, recMax: 5, max: null },
    { name: "YouTube",   recMin: 3, recMax: 5, max: 60 }
  ];

  var hg = document.getElementById("hg-input");
  if (hg) {
    var hgOut = {
      count: document.getElementById("hg-count"),
      unique: document.getElementById("hg-unique"),
      dups: document.getElementById("hg-dups"),
      chars: document.getElementById("hg-chars"),
      words: document.getElementById("hg-words"),
      longest: document.getElementById("hg-longest"),
      top: document.getElementById("hg-top")
    };
    var calcHg = function () {
      var t = hg.value;
      var matches = t.match(/#[A-Za-z0-9_]+/g) || [];
      var seen = {};
      var longest = 0;
      matches.forEach(function (m) {
        seen[m.toLowerCase()] = true;
        longest = Math.max(longest, m.length - 1);
      });
      hgOut.count.textContent = fmt(matches.length);
      hgOut.unique.textContent = fmt(Object.keys(seen).length);
      hgOut.dups.textContent = fmt(matches.length - Object.keys(seen).length);
      hgOut.chars.textContent = fmt(t.length);
      hgOut.words.textContent = fmt(countWords(t));
      hgOut.longest.textContent = fmt(longest);
      hgOut.top.innerHTML = matches.length
        ? matches.slice(0, 12).map(function (m) {
            return '<span class="chip" style="cursor:default">' + m + "</span>";
          }).join("")
        : '<span style="font-size:13px;color:var(--gray-400)">Paste a caption to see every hashtag pulled out of it.</span>';
      var hgBtn = document.getElementById("hg-dedupe");
      if (hgBtn) hgBtn.disabled = (matches.length - Object.keys(seen).length) <= 0;
      updateHgLimits(matches.length);
    };

    /* 侧栏 HASHTAG LIMITS 状态：≤推荐=绿 / 超推荐未超上限=橙 / 超上限=红 Over limit / 空=中性 */
    var updateHgLimits = function (count) {
      var rows = document.querySelectorAll("#hashtag-limits .hl-row");
      if (!rows.length) return;
      var byName = {};
      PLATFORM_LIMITS.forEach(function (p) { byName[p.name] = p; });
      Array.prototype.forEach.call(rows, function (row) {
        var name = row.getAttribute("data-platform");
        var p = byName[name];
        if (!p) return;
        var st = row.querySelector(".hl-state");
        row.classList.remove("is-ok", "is-warn", "is-over");
        if (!st) return;
        if (!count) {                      // 空输入：中性
          st.textContent = "";
          return;
        }
        if (p.max != null && count > p.max) {
          row.classList.add("is-over");
          st.textContent = count + " tags \u2014 max is " + p.max;
        } else if (count > p.recMax) {
          row.classList.add("is-warn");
          st.textContent = count + " tags \u2014 above the recommended " + p.recMax;
        } else if (count < p.recMin) {
          row.classList.add("is-warn");
          st.textContent = count + " tags \u2014 below the recommended " + p.recMin;
        } else {
          row.classList.add("is-ok");
          st.textContent = count + " tags \u2014 within the recommended range";
        }
      });
    };
    hg.addEventListener("input", calcHg);
    var hgSample = document.getElementById("hg-sample");
    if (hgSample) {
      hgSample.addEventListener("click", function () {
        hg.value = "#morningrun #running #5k #citylife #morningrun #fitness #waterfront #sunrise #morningrun";
        calcHg();
        hg.focus();
      });
    }
    var hgClear = document.getElementById("hg-clear");
    if (hgClear) {
      hgClear.addEventListener("click", function () {
        hg.value = "";
        calcHg();
        hg.focus();
      });
    }
    /* 删除重复 hashtag：大小写不敏感，保留首次出现的写法 */
    var hgDedupe = function (text) {
      var re = /#[A-Za-z0-9_]+/g;
      var seen = {};
      var out = "";
      var last = 0;
      var m;
      var removed = 0;
      while ((m = re.exec(text)) !== null) {
        var tag = m[0];
        var key = tag.toLowerCase();
        var tagEnd = m.index + tag.length;
        if (seen[key]) {
          removed++;
          // 跳过重复标签及其后连续空格（不多吃，避免吃掉前一个标签的分隔符）
          var skip = tagEnd;
          while (text.charAt(skip) === " " || text.charAt(skip) === "\t") skip++;
          out += text.slice(last, m.index);
          last = skip;
          continue;
        }
        seen[key] = true;
      }
      out += text.slice(last);
      // 空白清理：连续空格→单空格；行尾空格去掉；3+ 换行压缩为 2；首尾修剪
      out = out.replace(/[ \t]{2,}/g, " ");
      out = out.replace(/[ \t]+$/gm, "");
      out = out.replace(/\n{3,}/g, "\n\n");
      out = out.replace(/^[ \t\n]+|[ \t\n]+$/g, "");
      return { text: out, removed: removed };
    };
    var hgDedupeBtn = document.getElementById("hg-dedupe");
    if (hgDedupeBtn) {
      hgDedupeBtn.addEventListener("click", function () {
        if (hgDedupeBtn.disabled) return;
        var _r = hgDedupe(hg.value);
        hg.value = _r.text;
        calcHg();
        hg.focus();
        // 短暂提示
        var tip = document.getElementById("hg-tip");
        if (tip) {
          tip.textContent = "Removed " + _r.removed + " duplicate " + (_r.removed === 1 ? "tag" : "tags") + ".";
          tip.style.opacity = "1";
          clearTimeout(hgDedupe._t);
          hgDedupe._t = setTimeout(function () { tip.style.opacity = "0"; }, 2000);
        }
      });
    }
    calcHg();
  }

  /* ==========================================================
     Tool 23 — comma counter
     ========================================================== */
  var cm = document.getElementById("cm-input");
  if (cm) {
    var cmOut = {
      commas: document.getElementById("cm-commas"),
      words: document.getElementById("cm-words"),
      sents: document.getElementById("cm-sents"),
      chars: document.getElementById("cm-chars"),
      per: document.getElementById("cm-per"),
      longest: document.getElementById("cm-longest")
    };
    var calcCm = function () {
      var t = cm.value;
      var commas = (t.match(/,/g) || []).length;
      var words = countWords(t);
      var parts = t.split(/[.!?]+(?:\s|$)/).filter(function (s) {
        return s.trim().length > 0;
      });
      var longest = 0;
      parts.forEach(function (s) {
        longest = Math.max(longest, countWords(s));
      });
      cmOut.commas.textContent = fmt(commas);
      cmOut.words.textContent = fmt(words);
      cmOut.sents.textContent = fmt(parts.length);
      cmOut.chars.textContent = fmt(t.length);
      cmOut.per.textContent = commas ? fmt(Math.round(words / commas)) : "0";
      cmOut.longest.textContent = fmt(longest);
    };
    cm.addEventListener("input", calcCm);
    var cmSample = document.getElementById("cm-sample");
    if (cmSample) {
      cmSample.addEventListener("click", function () {
        cm.value = "The plan was simple, the budget was not, and the timeline kept moving. We hired slowly, spent carefully, and shipped the first version in the spring. By summer the numbers worked, mostly because nobody panicked, and the second version paid for the first.";
        calcCm();
        cm.focus();
      });
    }
    var cmClear = document.getElementById("cm-clear");
    if (cmClear) {
      cmClear.addEventListener("click", function () {
        cm.value = "";
        calcCm();
        cm.focus();
      });
    }
    calcCm();
  }

  /* ==========================================================
     Tool 24 — character frequency counter
     ========================================================== */
  var cf = document.getElementById("cf-input");
  if (cf) {
    var cfOut = {
      chars: document.getElementById("cf-chars"),
      letters: document.getElementById("cf-letters"),
      digits: document.getElementById("cf-digits"),
      spaces: document.getElementById("cf-spaces"),
      unique: document.getElementById("cf-unique"),
      punct: document.getElementById("cf-punct"),
      top: document.getElementById("cf-top")
    };
    var calcCf = function () {
      var t = cf.value;
      var freq = {};
      var letters = 0;
      var digits = 0;
      var spaces = 0;
      var punct = 0;
      for (var i = 0; i < t.length; i++) {
        var c = t[i];
        if (/[a-zA-Z]/.test(c)) {
          letters++;
          var w = c.toLowerCase();
          freq[w] = (freq[w] || 0) + 1;
        } else if (/[0-9]/.test(c)) {
          digits++;
        } else if (c === " ") {
          spaces++;
        } else if (/\S/.test(c)) {
          punct++;
        }
      }
      cfOut.chars.textContent = fmt(t.length);
      cfOut.letters.textContent = fmt(letters);
      cfOut.digits.textContent = fmt(digits);
      cfOut.spaces.textContent = fmt(spaces);
      cfOut.unique.textContent = fmt(Object.keys(freq).length);
      cfOut.punct.textContent = fmt(punct);
      var top = Object.keys(freq).sort(function (a, b) {
        return freq[b] - freq[a] || a.localeCompare(b);
      }).slice(0, 10);
      cfOut.top.innerHTML = top.length
        ? top.map(function (w) {
            return '<span class="chip" style="cursor:default">' + w + " " + freq[w] + "</span>";
          }).join("")
        : '<span style="font-size:13px;color:var(--gray-400)">Paste a text to see its most frequent letters.</span>';
    };
    cf.addEventListener("input", calcCf);
    var cfSample = document.getElementById("cf-sample");
    if (cfSample) {
      cfSample.addEventListener("click", function () {
        cf.value = "Set a watchman on the tower at the edge of the field. The storm is coming from the west, and the bridge will flood before midnight. Send word to the ferryman tonight.";
        calcCf();
        cf.focus();
      });
    }
    var cfClear = document.getElementById("cf-clear");
    if (cfClear) {
      cfClear.addEventListener("click", function () {
        cf.value = "";
        calcCf();
        cf.focus();
      });
    }
    calcCf();
  }

  /* ==========================================================
     Tool 25 — noun finder (listing nouns)
     ========================================================== */
  var LN_NOUNS = ("time year people way day man thing woman life child world school state family student group country problem hand part place case week company system program question work government number night point home water room mother area money story fact month lot right study book eye job word business issue side kind head house service friend father power hour game line end member law car city name team minute idea kid body information back parent face level office door health person art war history party result change morning reason research girl moment air teacher force education foot boy age policy process music market sense nation plan college interest death experience effect class control care field development role effort rate heart drug show leader light voice wife police mind price report decision son view relationship town road arm difference value building action model season society tax director position player record paper space ground form event matter range evening bridge river edge birds bird sun trail wind valley fog kitchen table chair cup afternoon window lesson fence children silence classroom stall gull pier stone boat fishing harbor sky customer courier parcel bell photo street delivery head heart hand eye foot face night limit section budget forecast summary client order flow noise weather").split(/\s+/);
  var LN_SUFFIXES = ["tion", "sion", "ment", "ness", "ity", "ance", "ence", "ship", "ism"];
  var ln = document.getElementById("ln-input");
  if (ln) {
    var lnSet = {};
    LN_NOUNS.forEach(function (w) { lnSet[w] = true; });
    var lnOut = {
      nouns: document.getElementById("ln-nouns"),
      words: document.getElementById("ln-words"),
      unique: document.getElementById("ln-unique"),
      sents: document.getElementById("ln-sents"),
      chars: document.getElementById("ln-chars"),
      per: document.getElementById("ln-per"),
      top: document.getElementById("ln-top")
    };
    var lnCheck = function (raw) {
      var w = raw.toLowerCase().replace(/[^a-z]/g, "");
      if (!w) return false;
      if (lnSet[w]) return true;
      if (w.length > 3 && w.slice(-1) === "s" && lnSet[w.slice(0, -1)]) return true;
      if (w.length > 4 && w.slice(-3) === "ies" && lnSet[w.slice(0, -3) + "y"]) return true;
      if (w.length > 4 && w.slice(-2) === "es" && lnSet[w.slice(0, -2)]) return true;
      for (var i = 0; i < LN_SUFFIXES.length; i++) {
        if (w.length >= 6 && w.slice(-LN_SUFFIXES[i].length) === LN_SUFFIXES[i]) return true;
      }
      return false;
    };
    var calcLn = function () {
      var t = ln.value;
      var words = splitWords(t);
      var nouns = [];
      var seen = {};
      words.forEach(function (w) {
        if (lnCheck(w)) {
          nouns.push(w);
          seen[w.toLowerCase().replace(/[^a-z]/g, "")] = true;
        }
      });
      lnOut.nouns.textContent = fmt(nouns.length);
      lnOut.words.textContent = fmt(words.length);
      lnOut.unique.textContent = fmt(Object.keys(seen).length);
      lnOut.sents.textContent = fmt(countSentences(t));
      lnOut.chars.textContent = fmt(t.length);
      lnOut.per.textContent = parts_length_helper(t, nouns.length);
      lnOut.top.innerHTML = nouns.length
        ? nouns.slice(0, 12).map(function (w) {
            return '<span class="chip" style="cursor:default">' + w + "</span>";
          }).join("")
        : '<span style="font-size:13px;color:var(--gray-400)">Paste a sentence to see the nouns in it.</span>';
    };
    function parts_length_helper(t, nouns) {
      var parts = t.split(/[.!?]+(?:\s|$)/).filter(function (s) {
        return s.trim().length > 0;
      }).length;
      return parts ? fmt(Math.round(nouns / parts)) : "0";
    }
    ln.addEventListener("input", calcLn);
    var lnSample = document.getElementById("ln-sample");
    if (lnSample) {
      lnSample.addEventListener("click", function () {
        ln.value = "The teacher opened the window because the classroom felt warm after the morning lesson. A bird landed on the fence outside, and the children watched it in silence.";
        calcLn();
        ln.focus();
      });
    }
    var lnClear = document.getElementById("ln-clear");
    if (lnClear) {
      lnClear.addEventListener("click", function () {
        ln.value = "";
        calcLn();
        ln.focus();
      });
    }
    calcLn();
  }

  /* ==========================================================
     Tool 26 — adverb checker
     ========================================================== */
  var LY_NOT = ("only family reply apply supply july fly multiply imply comply belly silly bully holly jelly rally tally valley ally assembly anatomy anomaly monopoly lily").split(/\s+/);
  var ADV_IRREG = ("very quite rather too also well fast hard late early never always often sometimes usually rarely seldom here there now then just almost nearly really already soon still yet again away ago together instead perhaps maybe much forward afterward anyway everywhere somewhere nowhere abroad ahead aloud apart aside enough").split(/\s+/);
  var av = document.getElementById("av-input");
  if (av) {
    var avNot = {};
    LY_NOT.forEach(function (w) { avNot[w] = true; });
    var avIrreg = {};
    ADV_IRREG.forEach(function (w) { avIrreg[w] = true; });
    var avOut = {
      count: document.getElementById("av-count"),
      words: document.getElementById("av-words"),
      unique: document.getElementById("av-unique"),
      sents: document.getElementById("av-sents"),
      density: document.getElementById("av-density"),
      chars: document.getElementById("av-chars"),
      top: document.getElementById("av-top")
    };
    var avCheck = function (raw) {
      var w = raw.toLowerCase().replace(/[^a-z]/g, "");
      if (!w) return false;
      if (avIrreg[w]) return true;
      if (w.length >= 4 && w.slice(-2) === "ly" && !avNot[w]) return true;
      return false;
    };
    var calcAv = function () {
      var t = av.value;
      var words = splitWords(t);
      var adverbs = [];
      var seen = {};
      words.forEach(function (w) {
        if (avCheck(w)) {
          adverbs.push(w);
          seen[w.toLowerCase().replace(/[^a-z]/g, "")] = true;
        }
      });
      avOut.count.textContent = fmt(adverbs.length);
      avOut.words.textContent = fmt(words.length);
      avOut.unique.textContent = fmt(Object.keys(seen).length);
      avOut.sents.textContent = fmt(countSentences(t));
      avOut.density.textContent = words.length ? Math.round(adverbs.length / words.length * 100) + "%" : "0%";
      avOut.chars.textContent = fmt(t.length);
      avOut.top.innerHTML = adverbs.length
        ? adverbs.slice(0, 12).map(function (w) {
            return '<span class="chip" style="cursor:default">' + w + "</span>";
          }).join("")
        : '<span style="font-size:13px;color:var(--gray-400)">Paste a sentence to see the adverbs in it.</span>';
    };
    av.addEventListener("input", calcAv);
    var avSample = document.getElementById("av-sample");
    if (avSample) {
      avSample.addEventListener("click", function () {
        av.value = "She quickly finished the report and then carefully reviewed every number again. The summary was quite clear, and the client almost approved it immediately, but the budget section was slightly over the limit, so the team quietly adjusted the forecast.";
        calcAv();
        av.focus();
      });
    }
    var avClear = document.getElementById("av-clear");
    if (avClear) {
      avClear.addEventListener("click", function () {
        av.value = "";
        calcAv();
        av.focus();
      });
    }
    calcAv();
  }

  /* ==========================================================
     Tool 27 — verb finder
     ========================================================== */
  var VF_AUX = ("be am is are was were been being have has had do does did will would shall should may might must can could").split(/\s+/);
  var VF_VERBS = ("say go get make know think take see come want look use find give tell work call try ask need feel become leave put mean keep let begin seem talk show turn start like help speak run move live believe bring happen write provide sit stand lose pay meet include continue set learn change lead understand watch follow stop create read spend grow open walk win teach offer remember consider appear buy wait serve die send expect build stay fall cut reach kill remain suggest raise pass sell require report decide pull return drive break hear hold bring carry wear catch choose cover deal draw drink eat fly forget forgive grow hide hit hold hurt keep lead lie lose make pay mean meet pay put quit ride ring rise run say see seek sell send shake shine shoot shut sing sink sit sleep slide speak spend stand steal stick strike swim swing take teach tear tell think throw understand wake wear win wind write answer arrive attack bake behave boil borrow brush cause chase climb collect combine compare complete consist contain correct count crash dance deliver destroy disappear discover drag dream dress employ escape examine excite exercise exist expand expect explain express fail fill finish fit flash float flow fold force form found gather greet guess handle hang happen hire hug imagine install invite jump kick kiss knit knock laugh lift light listen load lock mail manage march match measure miss mix mount move multiply observe obtain occur offer organize paint park perform pick point pour practice prepare press prevent print produce promise protect provide publish punish push question reach realize receive refuse regard regret relax release remind remove repair replace reply rescue rest retire review ride ring rise roll rot rub ruin rule rush satisfy scatter search settle sew shelter shift shock smile smoke snatch sneeze soak solve sort spark spell spill spoil spray squeeze stain stamp start steal step stick stir stop stretch stroke stuff suck supply support suppose surprise surrender suspect swallow sway tame taste tease tempt thank threaten throw tick tie touch tour trace travel treat trip trust twist type urge use vanish vary visit vote wake wander warn waste weave weigh welcome whip whisper whistle widen wipe wish wonder wrap wreck yell yell zip").split(/\s+/);
  var VF_PAST = ("said went got made knew thought took saw came felt found gave told kept began seemed showed turned started helped spoke moved lived brought happened wrote sat stood lost paid met set led understood read spent grew opened walked won taught offered remembered bought waited served died expected built stayed fell cut reached remained suggested raised passed sold pulled returned broke called tried asked needed used included continued created followed stopped provided decided required reported drove rang left sent finished reviewed approved adjusted worked shipped hired panicked watched landed opened").split(/\s+/);
  var vf = document.getElementById("vf-input");
  if (vf) {
    var vfAux = {};
    VF_AUX.forEach(function (w) { vfAux[w] = true; });
    var vfBase = {};
    VF_VERBS.concat(VF_PAST).forEach(function (w) { vfBase[w] = true; });
    var vfOut = {
      count: document.getElementById("vf-count"),
      words: document.getElementById("vf-words"),
      aux: document.getElementById("vf-aux"),
      unique: document.getElementById("vf-unique"),
      sents: document.getElementById("vf-sents"),
      per: document.getElementById("vf-per"),
      top: document.getElementById("vf-top")
    };
    var vfStem = function (w) {
      if (w.length > 4 && w.slice(-3) === "ing") {
        var s = w.slice(0, -3);
        if (vfBase[s]) return true;
        if (s.length > 2 && s.slice(-1) === s.slice(-2) && vfBase[s.slice(0, -1)]) return true;
      }
      if (w.length > 3 && w.slice(-2) === "ed") {
        var s2 = w.slice(0, -2);
        if (vfBase[s2]) return true;
        if (s2.length > 2 && s2.slice(-1) === s2.slice(-2) && vfBase[s2.slice(0, -1)]) return true;
        if (vfBase[w.slice(0, -1)]) return true;
      }
      return false;
    };
    var vfCheck = function (raw) {
      var w = raw.toLowerCase().replace(/[^a-z]/g, "");
      if (!w) return false;
      if (vfAux[w]) return true;
      if (vfBase[w]) return true;
      return vfStem(w);
    };
    var calcVf = function () {
      var t = vf.value;
      var words = splitWords(t);
      var verbs = [];
      var seen = {};
      var aux = 0;
      words.forEach(function (w) {
        if (vfCheck(w)) {
          verbs.push(w);
          var k = w.toLowerCase().replace(/[^a-z]/g, "");
          seen[k] = true;
          if (vfAux[k]) aux++;
        }
      });
      var parts = t.split(/[.!?]+(?:\s|$)/).filter(function (s) {
        return s.trim().length > 0;
      }).length;
      vfOut.count.textContent = fmt(verbs.length);
      vfOut.words.textContent = fmt(words.length);
      vfOut.aux.textContent = fmt(aux);
      vfOut.unique.textContent = fmt(Object.keys(seen).length);
      vfOut.sents.textContent = fmt(parts);
      vfOut.per.textContent = parts ? fmt(Math.round(verbs.length / parts)) : "0";
      vfOut.top.innerHTML = verbs.length
        ? verbs.slice(0, 12).map(function (w) {
            return '<span class="chip" style="cursor:default">' + w + "</span>";
          }).join("")
        : '<span style="font-size:13px;color:var(--gray-400)">Paste a sentence to see the verbs in it.</span>';
    };
    vf.addEventListener("input", calcVf);
    var vfSample = document.getElementById("vf-sample");
    if (vfSample) {
      vfSample.addEventListener("click", function () {
        vf.value = "The courier left the parcel at the door and rang the bell twice, but nobody was home. He took a photo, sent it to the customer, and drove on to the next street, where another delivery was waiting.";
        calcVf();
        vf.focus();
      });
    }
    var vfClear = document.getElementById("vf-clear");
    if (vfClear) {
      vfClear.addEventListener("click", function () {
        vf.value = "";
        calcVf();
        vf.focus();
      });
    }
    calcVf();
  }

  /* ==========================================================
     Tool 28 — text to url formatter
     ========================================================== */
  var tu = document.getElementById("tu-text");
  if (tu) {
    var tuDomain = document.getElementById("tu-domain");
    var tuPath = document.getElementById("tu-path");
    var tuOut = document.getElementById("tu-url");
    var tuSlug = document.getElementById("tu-slug");
    var tuStats = {
      urlchars: document.getElementById("tu-urlchars"),
      slugchars: document.getElementById("tu-slugchars"),
      slugwords: document.getElementById("tu-slugwords"),
      segments: document.getElementById("tu-segments"),
      domainchars: document.getElementById("tu-domainchars"),
      ready: document.getElementById("tu-ready")
    };
    var tuSlugify = function (t) {
      return t.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    };
    var tuBuild = function () {
      var d = tuDomain.value.trim();
      if (d && !/^https?:\/\//i.test(d)) d = "https://" + d;
      d = d.replace(/\/+$/, "");
      var p = tuPath.value.trim().replace(/^\/+|\/+$/g, "");
      if (p) {
        p = p.split("/").map(tuSlugify).filter(function (s) {
          return s.length > 0;
        }).join("/");
      }
      var slugs = tu.value.split(/\n+/).map(function (t) {
        return tuSlugify(t);
      }).filter(function (s) {
        return s.length > 0;
      });
      var urls = slugs.map(function (slug) {
        var url = "";
        if (slug) {
          url = (d ? d + "/" : "/") + (p ? p + "/" : "") + slug + "/";
        }
        return url;
      }).filter(function (u) {
        return u.length > 0;
      });
      var hostChars = d ? d.replace(/^https?:\/\//i, "").length : 0;
      var segs = (p ? p.split("/").length : 0) + (slugs.length ? 1 : 0);
      tuOut.textContent = urls.length ? urls.join("\n") : "One link text per line gets its own URL. Add your domain for full links.";
      tuSlug.textContent = slugs.length ? slugs.join("\n") : "your-slug";
      tuStats.urlchars.textContent = fmt(urls.join("").length);
      tuStats.slugchars.textContent = fmt(slugs.join("").length);
      tuStats.slugwords.textContent = fmt(slugs.reduce(function (n, s) {
        return n + s.split("-").length;
      }, 0));
      tuStats.segments.textContent = fmt(segs);
      tuStats.domainchars.textContent = fmt(hostChars);
      tuStats.ready.textContent = urls.length ? "Yes" : "No";
      return urls.join("\n");
    };
    [tu, tuDomain, tuPath].forEach(function (el) {
      el.addEventListener("input", tuBuild);
    });
    var tuSample = document.getElementById("tu-sample");
    if (tuSample) {
      tuSample.addEventListener("click", function () {
        tuDomain.value = "https://bohuainter.com";
        tuPath.value = "tool";
        tu.value = "text to url formatter\nhow to make text into link";
        tuBuild();
        tu.focus();
      });
    }
    var tuCopy = document.getElementById("tu-copy");
    if (tuCopy) {
      tuCopy.addEventListener("click", function () {
        var url = tuBuild();
        if (!url) return;
        var done = function () {
          var old = tuCopy.textContent;
          tuCopy.textContent = "Copied";
          setTimeout(function () {
            tuCopy.textContent = old;
          }, 1200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done);
        } else {
          var ta = document.createElement("textarea");
          ta.value = url;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
          done();
        }
      });
    }
    var tuClear = document.getElementById("tu-clear");
    if (tuClear) {
      tuClear.addEventListener("click", function () {
        tuDomain.value = "";
        tuPath.value = "";
        tu.value = "";
        tuBuild();
        tu.focus();
      });
    }
    tuBuild();
  }

  /* ==========================================================
     Tool 29 — instagram font generator (Unicode text styles)
     ========================================================== */
  var fg = document.getElementById("fg-input");
  if (fg) {
    // Offset maps: base A-Z / a-z / 0-9 glyph ranges in the Mathematical
    // Alphanumeric Symbols block. Each map stores [offsetA, offseta, offset0]
    // relative to the plain value, or null when that class has no glyph.
    var FG = {};
    var buildFG = function (name, offUpper, offLower, offDigit) {
      var m = {};
      var i;
      for (i = 0; i < 26; i++) {
        if (offUpper !== null) m[String.fromCharCode(65 + i)] = String.fromCodePoint(0x1D400 + offUpper + i);
      }
      for (i = 0; i < 26; i++) {
        if (offLower !== null) m[String.fromCharCode(97 + i)] = String.fromCodePoint(0x1D400 + offLower + i);
      }
      for (i = 0; i < 10; i++) {
        if (offDigit !== null) m[String.fromCharCode(48 + i)] = String.fromCodePoint(0x1D7CE + i);
      }
      FG[name] = m;
    };
    // offsets within U+1D400 block (Mathematical Alphanumeric Symbols).
    // Order is exactly the Unicode block order below.
    buildFG("bold-serif", 0, 26, null);          // 𝐀 / 𝐚
    buildFG("bold-italic", 104, 130, null);      // 𝑨 / 𝒂
    buildFG("script", 156, 182, null);           // 𝒜 / 𝒶
    buildFG("bold-script", 208, 234, null);      // 𝓐 / 𝓪
    buildFG("fraktur", 260, 286, null);          // 𝔄 / 𝔞
    buildFG("double-struck", 312, 338, null);    // 𝔸 / 𝕒
    buildFG("bold-fraktur", 364, 390, null);     // 𝕬 / 𝖆
    buildFG("sans-serif", 416, 442, null);       // 𝖠 / 𝖺
    buildFG("sans-bold", 468, 494, 26);          // 𝗔 / 𝗮 + 𝟬..𝟵
    buildFG("sans-italic", 520, 546, null);      // 𝘈 / 𝘢
    buildFG("sans-bold-italic", 572, 598, null); // 𝘼 / 𝙖
    buildFG("monospace", 624, 650, null);        // 𝙰 / 𝚊

    // italic has known holes in its block; build it explicitly.
    FG["italic"] = {};
    (function () {
      var i;
      for (i = 0; i < 26; i++) FG["italic"][String.fromCharCode(65 + i)] = String.fromCodePoint(0x1D434 + i); // 𝐴
      for (i = 0; i < 26; i++) FG["italic"][String.fromCharCode(97 + i)] = String.fromCodePoint(0x1D44E + i);  // 𝑎 (the h slot is the planck constant)
    })();
    FG["italic"]["h"] = "\u210E";

    // script and fraktur blocks have holes (letterlike symbols) not in the
    // continuous offset ranges. Patch the known gaps so every letter styles.
    var patchMap = {
      script: { "B":"\u212C","E":"\u2130","F":"\u2131","H":"\u210B","I":"\u2110","L":"\u2112","M":"\u2133","R":"\u211B","e":"\u212F","g":"\u210A","o":"\u2134" },
      fraktur: { "C":"\u212D","H":"\u210C","I":"\u2111","R":"\u211C","Z":"\u2128" }
    };
    Object.keys(patchMap).forEach(function (k) {
      var patches = patchMap[k];
      Object.keys(patches).forEach(function (c) {
        FG[k][c] = patches[c];
      });
    });

    // decorative styles that are not simple offset maps
    var circled = "ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ";
    var circledU = "ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ";
    FG["bubble"] = {};
    for (var bi = 0; bi < 26; bi++) {
      FG["bubble"][String.fromCharCode(97 + bi)] = circled.charAt(bi);
      FG["bubble"][String.fromCharCode(65 + bi)] = circledU.charAt(bi);
    }
    for (var bd = 0; bd < 10; bd++) FG["bubble"][String.fromCharCode(48 + bd)] = "⓪①②③④⑤⑥⑦⑧⑨".charAt(bd);

    // upper-case circled as its own style (reuses the same U+24B6 range)
    FG["circled-upper"] = {};
    for (var cu = 0; cu < 26; cu++) {
      FG["circled-upper"][String.fromCharCode(65 + cu)] = circledU.charAt(cu);
      FG["circled-upper"][String.fromCharCode(97 + cu)] = circledU.charAt(cu);
    }
    for (var cud = 0; cud < 10; cud++) FG["circled-upper"][String.fromCharCode(48 + cud)] = "⓪①②③④⑤⑥⑦⑧⑨".charAt(cud);

    // negative circled (black disc, white letter) U+1F150..U+1F169 -> a..z
    FG["negative-circled"] = {};
    for (var ncl = 0; ncl < 26; ncl++) {
      FG["negative-circled"][String.fromCharCode(97 + ncl)] = String.fromCodePoint(0x1F150 + ncl);
      FG["negative-circled"][String.fromCharCode(65 + ncl)] = String.fromCodePoint(0x1F150 + ncl);
    }

    // negative squared (black square, white letter) U+1F170..U+1F189 -> A..Z
    FG["negative-squared"] = {};
    for (var nsu = 0; nsu < 26; nsu++) {
      FG["negative-squared"][String.fromCharCode(65 + nsu)] = String.fromCodePoint(0x1F170 + nsu);
      FG["negative-squared"][String.fromCharCode(97 + nsu)] = String.fromCodePoint(0x1F170 + nsu);
    }

    var fullwidth = function (c) {
      var code = c.charCodeAt(0);
      if (code === 32) return "\u3000";
      if (code >= 33 && code <= 126) return String.fromCharCode(code + 0xFEE0);
      return c;
    };
    FG["fullwidth"] = {};
    for (var fw = 33; fw <= 126; fw++) FG["fullwidth"][String.fromCharCode(fw)] = fullwidth(String.fromCharCode(fw));

    var smallcapsL = "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ";
    FG["smallcaps"] = {};
    for (var sc = 0; sc < 26; sc++) {
      FG["smallcaps"][String.fromCharCode(97 + sc)] = smallcapsL.charAt(sc);
      FG["smallcaps"][String.fromCharCode(65 + sc)] = String.fromCharCode(65 + sc);
    }

    var upside = { "a":"ɐ","b":"q","c":"ɔ","d":"p","e":"ǝ","f":"ɟ","g":"ƃ","h":"ɥ","i":"ᴉ","j":"ɾ","k":"ʞ","l":"l","m":"ɯ","n":"u","o":"o","p":"d","q":"b","r":"ɹ","s":"s","t":"ʇ","u":"n","v":"ʌ","w":"ʍ","x":"x","y":"ʎ","z":"z","A":"∀","B":"B","C":"Ɔ","D":"D","E":"Ǝ","F":"Ⅎ","G":"פ","H":"H","I":"I","J":"ſ","K":"K","L":"˥","M":"W","N":"N","O":"O","P":"Ԁ","Q":"Ό","R":"ᴚ","S":"S","T":"⊥","U":"∩","V":"Λ","W":"M","X":"X","Y":"⅄","Z":"Z","1":"Ɩ","2":"ᄅ","3":"Ɛ","4":"ㄣ","5":"ϛ","6":"9","7":"ㄥ","8":"8","9":"6","0":"0",".":"˙",",":"'","?":"¿","!":"¡","\"":",,","'":",","(":")",")":"(","[":"]","]":"[","{":"}","}":"{" };
    FG["upside"] = upside;

    // adding combining marks for strikethrough / underline / slash
    FG["strike"] = { overlay: "\u0336" };
    FG["underline"] = { overlay: "\u0332" };
    FG["slash"] = { overlay: "\u0338" };

    var FG_STYLES = [
      // Bold & Italic
      { key: "bold-serif", label: "Bold Serif", cat: "bold-italic" },
      { key: "italic", label: "Italic", cat: "bold-italic" },
      { key: "bold-italic", label: "Bold Italic", cat: "bold-italic" },
      { key: "sans-serif", label: "Sans Serif", cat: "bold-italic" },
      { key: "sans-bold", label: "Bold Sans", cat: "bold-italic" },
      { key: "sans-italic", label: "Sans Italic", cat: "bold-italic" },
      { key: "sans-bold-italic", label: "Bold Sans Italic", cat: "bold-italic" },
      { key: "monospace", label: "Monospace", cat: "bold-italic" },
      // Script
      { key: "script", label: "Script (Cursive)", cat: "script" },
      { key: "bold-script", label: "Bold Script", cat: "script" },
      // Gothic
      { key: "fraktur", label: "Gothic", cat: "gothic" },
      { key: "bold-fraktur", label: "Bold Gothic", cat: "gothic" },
      // Decorative
      { key: "double-struck", label: "Double Struck", cat: "decorative" },
      { key: "smallcaps", label: "Small Caps", cat: "decorative" },
      { key: "fullwidth", label: "Fullwidth", cat: "decorative" },
      { key: "bubble", label: "Bubble (Circled)", cat: "decorative" },
      { key: "circled-upper", label: "Circled Upper", cat: "decorative" },
      { key: "negative-circled", label: "Black Disc", cat: "decorative" },
      { key: "negative-squared", label: "Black Square", cat: "decorative" },
      // Effects
      { key: "strike", label: "Strikethrough", cat: "effects" },
      { key: "underline", label: "Underline", cat: "effects" },
      { key: "slash", label: "Slashed", cat: "effects" },
      { key: "upside", label: "Upside Down", cat: "effects" },
      // Effects — combined (base style + overlay)
      { key: "bold-underline", label: "Bold + Underline", cat: "effects", base: "bold-serif", overlay: "\u0332" },
      { key: "bold-strike", label: "Bold + Strikethrough", cat: "effects", base: "bold-serif", overlay: "\u0336" },
      { key: "italic-underline", label: "Italic + Underline", cat: "effects", base: "italic", overlay: "\u0332" },
      { key: "bold-italic-underline", label: "Bold Italic + Underline", cat: "effects", base: "bold-italic", overlay: "\u0332" },
      { key: "script-underline", label: "Script + Underline", cat: "effects", base: "script", overlay: "\u0332" },
      { key: "gothic-underline", label: "Gothic + Underline", cat: "effects", base: "fraktur", overlay: "\u0332" },
      { key: "dbl-underline", label: "Double Struck + Underline", cat: "effects", base: "double-struck", overlay: "\u0332" },
      { key: "sans-bold-underline", label: "Bold Sans + Underline", cat: "effects", base: "sans-bold", overlay: "\u0332" }
    ];

    var fgGrid = document.getElementById("fg-grid");
    var fgCount = document.getElementById("fg-count");

    var applyFGStyle = function (key, text) {
      var style = null;
      var i;
      for (i = 0; i < FG_STYLES.length; i++) {
        if (FG_STYLES[i].key === key) { style = FG_STYLES[i]; break; }
      }
      // combined styles (base map + overlay or second pass)
      if (style && (style.base || style.second)) {
        var out = text;
        if (style.base) out = applyFGStyle(style.base, out);
        if (style.second) out = applyFGStyle(style.second, out);
        if (style.overlay) {
          out = out.split("").map(function (c) { return c === " " || c === "\n" ? c : c + style.overlay; }).join("");
        }
        return out;
      }
      var map = FG[key];
      if (!map) return text;
      if (key === "upside") {
        var rev = [];
        for (var i2 = text.length - 1; i2 >= 0; i2--) {
          var ch = text.charAt(i2);
          rev.push(Object.prototype.hasOwnProperty.call(upside, ch) ? upside[ch] : ch);
        }
        return rev.join("");
      }
      if (map.overlay) {
        return text.split("").map(function (c) { return c === " " || c === "\n" ? c : c + map.overlay; }).join("");
      }
      return text.split("").map(function (c) {
        if (Object.prototype.hasOwnProperty.call(map, c)) return map[c];
        return c;
      }).join("");
    };

    var FG_CATS = [
      { id: "all", label: "All" },
      { id: "bold-italic", label: "Bold & Italic" },
      { id: "script", label: "Script" },
      { id: "gothic", label: "Gothic" },
      { id: "decorative", label: "Decorative" },
      { id: "effects", label: "Effects" }
    ];
    var activeCat = "all";

    var fgTabs = document.getElementById("fg-tabs");
    if (fgTabs) {
      FG_CATS.forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "fg-tab" + (c.id === activeCat ? " is-active" : "");
        b.textContent = c.label;
        b.setAttribute("data-fg-cat", c.id);
        b.addEventListener("click", function () {
          activeCat = c.id;
          var all = fgTabs.querySelectorAll(".fg-tab");
          for (var t = 0; t < all.length; t++) all[t].classList.remove("is-active");
          b.classList.add("is-active");
          renderFG();
        });
        fgTabs.appendChild(b);
      });
    }

    var renderFG = function () {
      var text = fg.value;
      fgCount.textContent = text.length + "/120 characters";
      fgGrid.innerHTML = "";
      FG_STYLES.forEach(function (s) {
        if (activeCat !== "all" && s.cat !== activeCat) return;
        var styled = applyFGStyle(s.key, text);
        var card = document.createElement("div");
        card.className = "fg-card";
        var name = document.createElement("span");
        name.className = "fg-name";
        name.textContent = s.label;
        var preview = document.createElement("span");
        preview.className = "fg-preview";
        preview.textContent = styled || "Preview";
        card.appendChild(name);
        card.appendChild(preview);
        card.addEventListener("click", function () {
          copyText(styled);
          preview.classList.add("fg-copied");
          var old = name.textContent;
          name.textContent = "Copied!";
          setTimeout(function () { name.textContent = old; preview.classList.remove("fg-copied"); }, 1200);
        });
        fgGrid.appendChild(card);
      });
      // update the "X styles" counter if present
      var fgTotal = document.getElementById("fg-total");
      if (fgTotal) fgTotal.textContent = FG_STYLES.length + " styles for IG Fonts";
    };

    // live Instagram bio mockup preview (styled in bold-script so the effect is obvious)
    var fgIgBio = document.getElementById("fg-ig-bio");
    var renderIGBio = function () {
      if (!fgIgBio) return;
      var t = fg.value || "Your bio preview appears here";
      fgIgBio.textContent = applyFGStyle("bold-script", t);
    };

    var fgSample = document.getElementById("fg-sample");
    if (fgSample) fgSample.addEventListener("click", function () { fg.value = "Bohuainter is the best tool I've ever used! I use it every day and honestly recommend it to everyone I know."; renderFG(); renderIGBio(); fg.focus(); });
    var fgClear = document.getElementById("fg-clear");
    if (fgClear) fgClear.addEventListener("click", function () { fg.value = ""; renderFG(); renderIGBio(); fg.focus(); });

    fg.addEventListener("input", function () { renderFG(); renderIGBio(); });

    // prefill with the demo sentence so the tool and the IG mockup show a real example on load
    if (fg && !fg.value) {
      fg.value = "Bohuainter is the best tool I've ever used! I use it every day and honestly recommend it to everyone I know.";
    }
    renderFG();
    renderIGBio();
  }

  /* ==========================================================
     Tool 30 — instagram name generator
     ========================================================== */
  var ngInput = document.getElementById("ng-input");
  if (ngInput) {
    var ngResults = document.getElementById("ng-results");
    var ngVibes = document.getElementById("ng-vibes");
    var ngGen = document.getElementById("ng-generate");
    var ngSample = document.getElementById("ng-sample");
    var curVibe = "aesthetic";

    var NG_BANK = {
      aesthetic: {
        pre: ["Golden", "Dreamy", "Velvet", "Lunar", "Wild"],
        post: ["Wander", "Glow", "Aura", "Haze", "Bloom"],
        sep: [" | ", " · ", " x "],
        tilde: ["dreamy", "lune", "aurora"]
      },
      minimal: {
        pre: ["The", "Plain", "Solo", "One", "Every"],
        post: ["Studio", "Notes", "Daily", "Form", "Lines"],
        sep: ["", " ", " "],
        tilde: ["studio", "daily", "notes"]
      },
      playful: {
        pre: ["Happy", "Silly", "Bouncy", "Giggly", "Sunny"],
        post: ["Pixel", "Panda", "Waffle", "Bunny", "Sprout"],
        sep: ["", " & ", " + "],
        tilde: ["pixel", "sprout", "bunny"]
      },
      professional: {
        pre: ["Elite", "Prime", "Apex", "Nova", "Core"],
        post: ["Agency", "Group", "Collective", "Co", "Studio"],
        sep: ["", " & ", " "],
        tilde: ["co", "group", "agency"]
      },
      edgy: {
        pre: ["Rogue", "Rebel", "Void", "Static", "Grim"],
        post: ["Syndicate", "Cult", "Wave", "Zone", "Code"],
        sep: ["", " x ", " / "],
        tilde: ["syndicate", "wave", "void"]
      }
    };

    var clean = function (s) {
      return s.toLowerCase().replace(/[^a-z0-9]/g, "");
    };

    var slugify = function (s) {
      return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "").replace(/\s+/g, "");
    };

    var titleCase = function (s) {
      return s.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    };

    var renderNG = function () {
      var seed = (ngInput.value || "").trim();
      var bank = NG_BANK[curVibe];
      var pre = bank.pre, post = bank.post, sep = bank.sep, tilde = bank.tilde;
      ngResults.innerHTML = "";
      if (!seed) {
        ngResults.innerHTML = '<p class="muted" style="font-size:14.5px;margin:0">Enter a name or keyword and press Generate. Try coffee, travel, fitness or your own name.</p>';
        return;
      }
      var seedTitle = titleCase(seed);
      var seedSlug = slugify(seed);

      var displayNames = [];
      var usernames = [];
      var i;
      for (i = 0; i < pre.length; i++) {
        var a = pre[i] + " " + seedTitle;
        var b = seedTitle + " " + post[i];
        var c = seedTitle + sep[i % sep.length] + pre[i];
        displayNames.push(a, b, c);
      }
      for (i = 0; i < tilde.length; i++) {
        var u1 = seedSlug + tilde[i];
        var u2 = tilde[i] + seedSlug;
        var u3 = "the" + seedSlug;
        usernames.push("@" + u1, "@" + u2, "@" + u3);
      }

      // dedupe, keep order
      displayNames = displayNames.filter(function (v, idx, arr) { return arr.indexOf(v) === idx; });
      usernames = usernames.filter(function (v, idx, arr) { return arr.indexOf(v) === idx; });

      var makeChips = function (arr, prefix) {
        var wrap = document.createElement("div");
        wrap.className = "ng-chips";
        arr.forEach(function (name) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ng-chip";
          btn.innerHTML = (prefix ? '<span class="ng-at">' + prefix + "</span>" : "") + name.replace(/&/g, "&amp;");
          btn.addEventListener("click", function () {
            copyText(name);
            var old = btn.getAttribute("data-label") || btn.textContent;
            btn.textContent = "Copied!";
            setTimeout(function () { btn.textContent = name.replace(/&/g, "&amp;"); }, 1200);
          });
          wrap.appendChild(btn);
        });
        return wrap;
      };

      var dTitle = document.createElement("div");
      dTitle.className = "ng-col-title";
      dTitle.textContent = "Display names";
      var uTitle = document.createElement("div");
      uTitle.className = "ng-col-title";
      uTitle.textContent = "Usernames";

      ngResults.appendChild(dTitle);
      ngResults.appendChild(makeChips(displayNames, ""));
      ngResults.appendChild(uTitle);
      ngResults.appendChild(makeChips(usernames, ""));
    };

    var setVibe = function (v) {
      curVibe = v;
      Array.prototype.slice.call(ngVibes.querySelectorAll(".ng-vibe")).forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-ng-vibe") === v);
      });
      if (ngInput.value.trim()) renderNG();
    };

    ngVibes.addEventListener("click", function (e) {
      var b = e.target.closest(".ng-vibe");
      if (b) setVibe(b.getAttribute("data-ng-vibe"));
    });
    if (ngGen) ngGen.addEventListener("click", function () { renderNG(); });
    ngInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { renderNG(); } });
    if (ngSample) ngSample.addEventListener("click", function () { ngInput.value = "coffee"; setVibe("aesthetic"); renderNG(); ngGen.click(); });
    renderNG();
  }

  /* ==========================================================
     Tool 31 — instagram username checker (format validation)
     ========================================================== */
  var ucInput = document.getElementById("uc-input");
  if (ucInput) {
    var ucResults = document.getElementById("uc-results");
    var ucSample = document.getElementById("uc-sample");
    var ucClear = document.getElementById("uc-clear");

    // Instagram username rules (as accepted by the signup field):
    // 1-30 chars, letters/numbers/periods/underscores only.
    // Periods cannot start, end, or sit beside another period.
    var validateHandle = function (raw) {
      var h = raw.trim();
      if (!h) return null;
      var problems = [];
      if (h.length > 30) problems.push("over 30 characters");
      if (!/^[a-zA-Z0-9._]+$/.test(h)) problems.push("has characters Instagram rejects (spaces, hyphens, emoji and other symbols are not allowed)");
      if (/^\./.test(h)) problems.push("starts with a period");
      if (/\.$/.test(h)) problems.push("ends with a period");
      if (/\.\./.test(h)) problems.push("has two periods in a row");
      return { handle: h, ok: problems.length === 0, problems: problems };
    };

    var renderUC = function () {
      var lines = ucInput.value.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
      ucResults.innerHTML = "";
      if (!lines.length) {
        ucResults.innerHTML = '<p class="muted" style="font-size:14.5px;margin:0">Type a handle, or paste a list one per line. Each one is checked against Instagram&#39;s username rules.</p>';
        return;
      }
      var list = document.createElement("div");
      list.className = "uc-list";
      lines.slice(0, 20).forEach(function (line) {
        var r = validateHandle(line);
        if (!r) return;
        var row = document.createElement("div");
        row.className = "uc-row";
        // left: status + handle
        var left = document.createElement("div");
        left.className = "uc-left";
        var dot = document.createElement("span");
        dot.className = "uc-dot" + (r.ok ? " is-ok" : " is-bad");
        dot.textContent = r.ok ? "✓" : "✗";
        var name = document.createElement("span");
        name.className = "uc-name";
        name.textContent = r.handle;
        left.appendChild(dot);
        left.appendChild(name);
        row.appendChild(left);
        // right: message or link
        var right = document.createElement("div");
        right.className = "uc-right";
        if (r.ok) {
          var link = document.createElement("a");
          link.className = "uc-check";
          link.href = "https://instagram.com/" + r.handle.replace(/^@/, "");
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = "Check it →";
          right.appendChild(link);
        } else {
          var msg = document.createElement("span");
          msg.className = "uc-msg";
          msg.textContent = r.problems.join("; ");
          right.appendChild(msg);
        }
        row.appendChild(right);
        list.appendChild(row);
      });
      ucResults.appendChild(list);
    };

    if (ucSample) ucSample.addEventListener("click", function () { ucInput.value = "your.brand\ncafe_travel\nbad..name\n.hidden"; renderUC(); ucInput.focus(); });
    if (ucClear) ucClear.addEventListener("click", function () { ucInput.value = ""; renderUC(); ucInput.focus(); });
    ucInput.addEventListener("input", renderUC);
    renderUC();
  }

  /* ==========================================================
     Tool 32 — instagram bio generator (template-based)
     ========================================================== */
  var bgInput = document.getElementById("bg-input");
  if (bgInput) {
    var bgResults = document.getElementById("bg-results");
    var bgVibes = document.getElementById("bg-vibes");
    var bgGen = document.getElementById("bg-generate");
    var bgSample = document.getElementById("bg-sample");
    var bgIgBio = document.getElementById("bg-ig-bio");
    var bgIgCount = document.getElementById("bg-ig-count");
    var bgVibe = "casual";

    var showBioPreview = function (bio) {
      if (bgIgBio) bgIgBio.textContent = bio;
      if (bgIgCount) bgIgCount.textContent = bio.length + " / 150 characters";
    };

    var BG_BANK = {
      casual: {
        open: ["hey, I'm", "hi, I'm", "just your average"],
        about: ["talking about", "into all things", "obsessed with"],
        tag: ["everyday adventures", "good vibes only", "the little things"],
        emoji: ["✨", "🌿", "☕"]
      },
      professional: {
        open: ["Founder of", "Helping brands with", "Building"],
        about: ["specializing in", "focused on", "delivering"],
        tag: ["growth that compounds", "work that speaks", "results, not promises"],
        emoji: ["📈", "💼", "🎯"]
      },
      creative: {
        open: ["dreaming in", "making", "painting with"],
        about: ["color, light and", "stories told through", "ideas turned into"],
        tag: ["art you can feel", "worlds you can wander", "frames that linger"],
        emoji: ["🎨", "🌀", "🌙"]
      },
      funny: {
        open: ["professional overthinker and", "certified snack enthusiast and", "CEO of"],
        about: ["pretending to be", "occasionally posting", "bad at"],
        tag: ["adulting", "captions, great at naps", "making plans, good at naps"],
        emoji: ["😅", "🤓", "🍕"]
      },
      edgy: {
        open: ["just", "no filter, just", "unbothered and"],
        about: ["building in", "moving through", "made of"],
        tag: ["the static", "late nights and loud dreams", "sharp edges"],
        emoji: ["🖤", "⚡", "🔥"]
      }
    };

    var bgTitle = function (s) { return s.replace(/\b\w/g, function (c) { return c.toUpperCase(); }); };

    var renderBG = function () {
      var seed = (bgInput.value || "").trim();
      var bank = BG_BANK[bgVibe];
      bgResults.innerHTML = "";
      if (!seed) {
        bgResults.innerHTML = '<p class="muted" style="font-size:14.5px;margin:0">Describe yourself in a few words, pick a tone, then generate. Try "photographer", "coffee shop" or your name.</p>';
        return;
      }
      var seedTitle = bgTitle(seed);
      var bios = [];
      var o = bank.open, a = bank.about, t = bank.tag, e = bank.emoji;
      var i;
      for (i = 0; i < o.length; i++) {
        var b = o[i] + " " + seedTitle + " " + a[i % a.length] + " " + (i % 2 === 0 ? seed : seedTitle.toLowerCase()) + ". " + t[i % t.length] + ". " + e[i % e.length];
        // keep under 150 chars
        if (b.length > 150) b = b.slice(0, 149).trim() + "…";
        bios.push(b);
      }
      bios = bios.filter(function (v, idx, arr) { return arr.indexOf(v) === idx; });
      var list = document.createElement("div");
      list.className = "bg-list";
      bios.forEach(function (bio) {
        var card = document.createElement("div");
        card.className = "bg-card";
        var p = document.createElement("p");
        p.className = "bg-text";
        p.textContent = bio;
        var bar = document.createElement("div");
        bar.className = "bg-bar";
        var len = document.createElement("span");
        len.className = "bg-len";
        len.textContent = bio.length + " / 150";
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bg-copy";
        btn.textContent = "Copy";
        bar.appendChild(len);
        bar.appendChild(btn);
        card.appendChild(p);
        card.appendChild(bar);
        card.addEventListener("click", function (e2) {
          showBioPreview(bio);
          if (e2.target === btn) {
            copyText(bio);
            btn.textContent = "Copied!";
            setTimeout(function () { btn.textContent = "Copy"; }, 1200);
            return;
          }
          copyText(bio);
          btn.textContent = "Copied!";
          setTimeout(function () { btn.textContent = "Copy"; }, 1200);
        });
        list.appendChild(card);
      });
      bgResults.appendChild(list);
      showBioPreview(bios[0]);
    };

    var setBGVibe = function (v) {
      bgVibe = v;
      Array.prototype.slice.call(bgVibes.querySelectorAll(".bg-vibe")).forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-bg-vibe") === v);
      });
      if (bgInput.value.trim()) renderBG();
    };

    bgVibes.addEventListener("click", function (e) {
      var b = e.target.closest(".bg-vibe");
      if (b) setBGVibe(b.getAttribute("data-bg-vibe"));
    });
    if (bgGen) bgGen.addEventListener("click", function () { renderBG(); });
    bgInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { renderBG(); } });
    if (bgSample) bgSample.addEventListener("click", function () { bgInput.value = "photographer"; setBGVibe("casual"); renderBG(); });
    renderBG();
  }

  /* ---------- footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

/* ---------- blog index: search + topic filter ---------- */
(function () {
  "use strict";
  var search = document.getElementById("blog-search");
  var grid = document.getElementById("blog-grid");
  if (!search || !grid) return;
  var pills = Array.prototype.slice.call(document.querySelectorAll(".bf-pill"));
  var empty = document.getElementById("blog-empty");
  var cat = "all";

  var apply = function () {
    var q = search.value.trim().toLowerCase();
    var shown = 0;
    Array.prototype.slice.call(grid.querySelectorAll(".bcard")).forEach(function (card) {
      var okCat = cat === "all" || card.getAttribute("data-cat") === cat;
      var okQ = !q || card.textContent.toLowerCase().indexOf(q) > -1;
      var show = okCat && okQ;
      card.hidden = !show;
      if (show) shown++;
    });
    if (empty) empty.hidden = shown > 0;
  };

  pills.forEach(function (p) {
    p.addEventListener("click", function () {
      pills.forEach(function (x) { x.classList.remove("is-active"); });
      p.classList.add("is-active");
      cat = p.getAttribute("data-cat") || "all";
      apply();
    });
  });
  search.addEventListener("input", apply);
})();


/* ==========================================================
   hashtag-counter：FAQ 上方的手风琴（bx-*）
   ========================================================== */
(function () {
  var root = document.getElementById("benefits-accordion");
  if (!root) return;
  var items = Array.prototype.slice.call(root.querySelectorAll(".bx-item"));

  function activate(item) {
    items.forEach(function (it) {
      var on = it === item;
      it.classList.toggle("active", on);
      var btn = it.querySelector(".bx-trigger");
      if (btn) btn.setAttribute("aria-expanded", on ? "true" : "false");
    });
  }

  root.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest(".bx-trigger") : null;
    if (!btn) return;
    var item = btn.closest(".bx-item");
    if (item && item.classList.contains("active")) return;
    activate(item);
  });
})();

(function () {
  var els = document.querySelectorAll(".bx-reveal");
  if (!els.length) return;
  if (!("IntersectionObserver" in window)) {
    document.body.classList.add("bx-motion-ready");
    Array.prototype.forEach.call(els, function (el) { el.classList.add("bx-shown"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add("bx-shown");
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

  document.body.classList.add("bx-motion-ready");
  Array.prototype.forEach.call(els, function (el) { io.observe(el); });
})();
