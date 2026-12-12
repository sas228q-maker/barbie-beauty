/* Barbie Beauty — заявки в Telegram, мобільне меню, фільтр послуг, лайтбокс і анімації. */
(function () {
  "use strict";

  if (!location.hash) {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (window.scrollY > 0) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    window.addEventListener("load", function () {
      if (!location.hash && window.scrollY > 0) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, { once: true });
  }

  var cfg = window.SH_LEAD || {};
  var COOLDOWN = 60 * 1000;
  var LS_KEY = "bb_last_send";
  var lastSend = 0;
  try { lastSend = Number(localStorage.getItem(LS_KEY) || 0); } catch (e) {}

  // ───────────────────────── ПРОГРЕС ПРОКРУТКИ
  function updateScrollBar() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    doc.style.setProperty("--scroll-p", p.toFixed(4));
  }
  window.addEventListener("scroll", updateScrollBar, { passive: true });
  updateScrollBar();

  // ───────────────────────── МОБІЛЬНЕ МЕНЮ (з анімацією відкриття й закриття)
  var burger = document.querySelector(".burger");
  var drawer = document.getElementById("mob-drawer");
  var closeTimer = null;

  function setDrawer(open) {
    if (!burger || !drawer) return;
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      drawer.classList.remove("is-closing");
      drawer.hidden = false;
    } else if (!drawer.hidden) {
      drawer.classList.add("is-closing");
      closeTimer = setTimeout(function () {
        drawer.hidden = true;
        drawer.classList.remove("is-closing");
      }, 210);
    }
  }
  if (burger && drawer) {
    burger.addEventListener("click", function () {
      setDrawer(drawer.hidden || drawer.classList.contains("is-closing"));
    });
    drawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setDrawer(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !drawer.hidden) setDrawer(false);
    });
  }

  // ───────────────────────── ФІЛЬТР КАТЕГОРІЙ ПОСЛУГ
  var tabs = document.querySelectorAll(".svc-tab");
  var blocks = document.querySelectorAll(".svc-block");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var cat = tab.getAttribute("data-cat");
      tabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      blocks.forEach(function (blk) {
        var match = cat === "all" || blk.getAttribute("data-cat") === cat;
        blk.hidden = !match;
        if (match) {
          blk.querySelectorAll(".rv").forEach(function (el) { el.classList.add("in"); });
        }
      });
    });
  });

  // ───────────────────────── ПЕРЕМИКАЧ ФОРМИ ЗАПИСУ
  var swBtns = document.querySelectorAll(".book-mode");
  var forms = document.querySelectorAll(".book-panel form[data-form]");
  function setBookMode(mode) {
    swBtns.forEach(function (b) {
      var active = b.getAttribute("data-mode") === mode;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    forms.forEach(function (f) {
      var active = f.getAttribute("data-form") === mode;
      f.hidden = !active;
    });
  }
  swBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      setBookMode(b.getAttribute("data-mode"));
    });
  });

  document.querySelectorAll("[data-book-tab]").forEach(function (el) {
    el.addEventListener("click", function () {
      setBookMode(el.getAttribute("data-book-tab"));
    });
  });

  document.querySelectorAll("[data-master-pick]").forEach(function (el) {
    el.addEventListener("click", function () {
      var val = el.getAttribute("data-master-pick");
      setBookMode("booking");
      var mCs = document.querySelector('[data-cselect="master"]');
      if (mCs && val) {
        var inp = mCs.querySelector('input[name="master"]');
        var valEl = mCs.querySelector(".cselect-val");
        var opt = mCs.querySelector('.cselect-opt[data-val="' + val + '"]');
        if (inp) inp.value = val;
        if (valEl) valEl.textContent = val;
        mCs.querySelectorAll(".cselect-opt").forEach(function (o) {
          o.classList.toggle("is-selected", o === opt);
        });
      }
    });
  });

  // ───────────────────────── КАСТОМНІ ДРОПДАУНИ (послуга, майстер, дата, час)
  var dateCs = document.querySelector('[data-cselect="date"]');
  if (dateCs) {
    var dateList = dateCs.querySelector(".cselect-list");
    var days = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
    var now = new Date();
    for (var d = 0; d < 14; d++) {
      var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
      var iso = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
      var ddmm = String(dt.getDate()).padStart(2, "0") + "." + String(dt.getMonth() + 1).padStart(2, "0");
      var prefix = d === 0 ? "Сьогодні" : (d === 1 ? "Завтра" : days[dt.getDay()]);
      var li = document.createElement("li");
      li.className = "cselect-opt";
      li.setAttribute("role", "option");
      li.setAttribute("data-val", iso);
      li.innerHTML = "<span>" + prefix + ", " + ddmm + "</span>";
      dateList.appendChild(li);
    }
  }

  var cselects = document.querySelectorAll("[data-cselect]");
  function closeAllSelects(except) {
    cselects.forEach(function (cs) {
      if (cs === except) return;
      var btn = cs.querySelector(".cselect-btn");
      var list = cs.querySelector(".cselect-list");
      if (btn) btn.setAttribute("aria-expanded", "false");
      if (list) list.hidden = true;
    });
  }
  function setSelectValue(cs, val) {
    var input = cs.querySelector("input[type='hidden']");
    var btn = cs.querySelector(".cselect-btn");
    var valEl = cs.querySelector(".cselect-val");
    var priceEl = cs.querySelector(".cselect-price");
    var opts = cs.querySelectorAll(".cselect-opt");
    var found = null;
    opts.forEach(function (o) {
      var match = o.getAttribute("data-val") === val;
      o.classList.toggle("is-selected", match);
      if (match) found = o;
    });
    if (input) input.value = found ? val : "";
    if (found && valEl) {
      valEl.textContent = found.querySelector("span").textContent;
      if (btn) btn.classList.remove("is-placeholder");
      if (priceEl) priceEl.textContent = found.getAttribute("data-price") || "";
    }
  }
  cselects.forEach(function (cs) {
    var btn = cs.querySelector(".cselect-btn");
    var list = cs.querySelector(".cselect-list");
    if (!btn || !list) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = list.hidden;
      closeAllSelects(cs);
      list.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    cs.querySelectorAll(".cselect-opt").forEach(function (opt) {
      opt.addEventListener("click", function (e) {
        // мультивыбор (послуги): клик переключает пункт, окно не закрывается
        if (cs.hasAttribute("data-multi")) {
          e.stopPropagation();   // иначе глобальный обработчик закроет список
          opt.classList.toggle("is-selected");
          renderServiceSelection();
          return;
        }
        setSelectValue(cs, opt.getAttribute("data-val"));
        closeAllSelects(null);
      });
    });
  });
  document.addEventListener("click", function () { closeAllSelects(null); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeAllSelects(null);
  });

  // ── пакет услуг: собираем выбранное из опций + добавленные вручную
  var extraServices = [];

  function serviceCs() {
    return document.querySelector('[data-cselect="service"]');
  }

  function selectedServiceLabels() {
    var cs = serviceCs();
    var out = [];
    if (cs) {
      cs.querySelectorAll(".cselect-opt.is-selected").forEach(function (o) {
        out.push(o.getAttribute("data-val") || o.textContent.trim());
      });
    }
    extraServices.forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); });
    return out;
  }

  function renderServiceSelection() {
    var cs = serviceCs();
    if (!cs) return;
    var labels = selectedServiceLabels();
    var input = cs.querySelector("input[name='service']");
    var btn = cs.querySelector(".cselect-btn");
    var valEl = cs.querySelector(".cselect-val");
    var priceEl = cs.querySelector(".cselect-price");

    if (input) input.value = labels.join(", ");
    if (btn) btn.classList.toggle("is-placeholder", labels.length === 0);
    if (valEl) {
      valEl.textContent = labels.length === 0
        ? "Оберіть послугу"
        : (labels.length === 1 ? labels[0] : labels.length + " послуги обрано");
    }
    if (priceEl) {
      var sum = 0, hasSum = false;
      if (cs) {
        cs.querySelectorAll(".cselect-opt.is-selected").forEach(function (o) {
          var p = (o.getAttribute("data-price") || "").replace(/[^\d]/g, "");
          if (p) { sum += parseInt(p, 10); hasSum = true; }
        });
      }
      priceEl.textContent = hasSum && labels.length > 1 ? "≈ " + sum + " ₴" : "";
    }

    // чипы под селектом
    var chips = document.querySelector("[data-service-chips]");
    if (!chips) return;
    chips.innerHTML = "";
    chips.hidden = labels.length === 0;
    labels.forEach(function (label) {
      var chip = document.createElement("span");
      chip.className = "svc-chip";
      var text = document.createElement("span");
      text.textContent = label;
      var x = document.createElement("button");
      x.type = "button";
      x.setAttribute("aria-label", "Прибрати послугу " + label);
      x.textContent = "×";
      x.addEventListener("click", function () {
        removeService(label);
      });
      chip.appendChild(text);
      chip.appendChild(x);
      chips.appendChild(chip);
    });
  }

  function removeService(label) {
    var cs = serviceCs();
    if (cs) {
      cs.querySelectorAll(".cselect-opt").forEach(function (o) {
        if ((o.getAttribute("data-val") || o.textContent.trim()) === label) {
          o.classList.remove("is-selected");
        }
      });
    }
    var i = extraServices.indexOf(label);
    if (i !== -1) extraServices.splice(i, 1);
    renderServiceSelection();
  }

  // кнопка «Готово» внизу списка услуг - закрывает окно, чтобы были видны чипы
  (function initMultiDone() {
    var cs = document.querySelector('[data-cselect="service"][data-multi]');
    if (!cs) return;
    var list = cs.querySelector(".cselect-list");
    if (!list || list.querySelector(".cselect-done")) return;
    var li = document.createElement("li");
    li.className = "cselect-done";
    li.setAttribute("role", "button");
    li.setAttribute("tabindex", "0");
    li.textContent = "Готово";
    function closeIt(e) {
      if (e) e.stopPropagation();
      closeAllSelects(null);
    }
    li.addEventListener("click", closeIt);
    li.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") closeIt(e);
    });
    list.appendChild(li);
  })();

  function pickCustomService(label, price) {
    setBookMode("booking");
    var cs = document.querySelector('[data-cselect="service"]');
    if (!cs) return;
    var opts = cs.querySelectorAll(".cselect-opt");
    var matched = null;
    opts.forEach(function (o) {
      if (o.getAttribute("data-val") === label) matched = o;
    });
    if (matched) {
      // из прайса: не снимаем уже выбранное, а добавляем к пакету
      matched.classList.add("is-selected");
    } else if (extraServices.indexOf(label) === -1) {
      extraServices.push(price ? label + " (" + price + ")" : label);
    }
    renderServiceSelection();
  }

  document.querySelectorAll("[data-pick-service]").forEach(function (el) {
    el.addEventListener("click", function () {
      pickCustomService(el.getAttribute("data-pick-service"), "");
    });
  });

  document.querySelectorAll("#services .pr li").forEach(function (li) {
    li.addEventListener("click", function () {
      var nameEl = li.querySelector("span");
      var priceEl = li.querySelector("i");
      var block = li.closest(".svc-block");
      var blockTitle = block && block.querySelector(".svc-head h3") ? block.querySelector(".svc-head h3").textContent.trim() : "";
      var svcName = nameEl ? nameEl.textContent.trim() : "";
      var svcPrice = priceEl ? priceEl.textContent.trim() : "";
      var fullLabel = blockTitle ? (blockTitle + " — " + svcName) : svcName;
      pickCustomService(fullLabel, svcPrice);
      var bookEl = document.getElementById("book");
      if (bookEl) bookEl.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // ───────────────────────── ФІЛЬТР ГАЛЕРЕЇ + ЛАЙТБОКС
  var galTabs = document.querySelectorAll(".gal-tab");
  var galCards = Array.prototype.slice.call(document.querySelectorAll(".gal-card"));
  var galStrip = document.getElementById("gal-strip");

  function setGalleryFilter(cat) {
    var targetCat = cat || "all";
    var hasCat = targetCat === "all" || galCards.some(function (c) { return c.getAttribute("data-gal-cat") === targetCat; });
    if (!hasCat) targetCat = "all";
    galTabs.forEach(function (t) {
      var active = t.getAttribute("data-gal-cat") === targetCat;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
    });
    galCards.forEach(function (c) {
      var match = targetCat === "all" || c.getAttribute("data-gal-cat") === targetCat;
      c.hidden = !match;
      if (match) c.classList.add("in");
    });
    if (galStrip) galStrip.scrollTo({ left: 0, behavior: "smooth" });
  }

  galTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      setGalleryFilter(tab.getAttribute("data-gal-cat"));
    });
  });

  document.querySelectorAll("[data-gal-go]").forEach(function (el) {
    el.addEventListener("click", function () {
      setGalleryFilter(el.getAttribute("data-gal-go"));
    });
  });

  var galPrev = document.querySelector(".gal-arrow--prev");
  var galNext = document.querySelector(".gal-arrow--next");
  if (galStrip && galPrev && galNext) {
    var scrollStep = function () {
      return Math.max(260, Math.round(galStrip.clientWidth * 0.78));
    };
    galPrev.addEventListener("click", function () {
      galStrip.scrollBy({ left: -scrollStep(), behavior: "smooth" });
    });
    galNext.addEventListener("click", function () {
      galStrip.scrollBy({ left: scrollStep(), behavior: "smooth" });
    });
  }

  var lb = document.getElementById("lightbox");
  var lbImg = lb ? lb.querySelector("img") : null;
  var lbVid = lb ? lb.querySelector(".lb-video") : null;
  var lbCap = lb ? lb.querySelector("figcaption") : null;
  var lbCnt = lb ? lb.querySelector(".lb-cnt") : null;
  var lbClose = lb ? lb.querySelector(".lb-close") : null;
  var lbPrev = lb ? lb.querySelector(".lb-nav--prev") : null;
  var lbNext = lb ? lb.querySelector(".lb-nav--next") : null;
  var lbIdx = 0;

  function visibleCards() {
    return galCards.filter(function (c) { return !c.hidden; });
  }

  function showLightbox(idx) {
    var list = visibleCards();
    if (!lb || !lbImg || !list.length) return;
    lbIdx = (idx + list.length) % list.length;
    var card = list[lbIdx];
    var vSrc = card.getAttribute("data-video");
    if (vSrc && lbVid) {
      lbImg.hidden = true;
      lbImg.removeAttribute("src");
      lbVid.hidden = false;
      lbVid.src = vSrc;
      lbVid.play().catch(function () {});
    } else {
      if (lbVid) {
        lbVid.pause();
        lbVid.removeAttribute("src");
        lbVid.load();
        lbVid.hidden = true;
      }
      var img = card.querySelector("img");
      if (!img) return;
      lbImg.hidden = false;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
    }
    if (lbCap) lbCap.textContent = card.getAttribute("data-caption") || "";
    if (lbCnt) lbCnt.textContent = (lbIdx + 1) + " / " + list.length;
    lb.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lb) return;
    if (lbVid) {
      lbVid.pause();
      lbVid.removeAttribute("src");
      lbVid.load();
      lbVid.hidden = true;
    }
    lb.hidden = true;
    document.body.style.overflow = "";
  }
  if (lb && lbImg) {
    galCards.forEach(function (card) {
      card.addEventListener("click", function () {
        var list = visibleCards();
        var pos = list.indexOf(card);
        if (pos !== -1) showLightbox(pos);
      });
    });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lbPrev) lbPrev.addEventListener("click", function () { showLightbox(lbIdx - 1); });
    if (lbNext) lbNext.addEventListener("click", function () { showLightbox(lbIdx + 1); });
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showLightbox(lbIdx - 1);
      if (e.key === "ArrowRight") showLightbox(lbIdx + 1);
    });
  }

  // ───────────────────────── СЛАЙДЕР ВІДГУКІВ (стрілки на ПК і телефоні + перемикач стилю)
  var revGrid = document.getElementById("rev-grid");
  var revPrev = document.querySelector(".rev-arrow--prev");
  var revNext = document.querySelector(".rev-arrow--next");
  var gmapsUrl = "https://www.google.com/maps/place/Barbie+beauty/data=!4m7!3m6!1s0x472f9dbf8cca3af3:0x9f88e9499ed58a12!8m2!3d50.4177265!4d25.7396978!16s%2Fg%2F11y1xm83k6!19sChIJ8zrKjL-dL0cREorVnknpiJ8?authuser=0&hl=uk";
  var igUrl = "https://www.instagram.com/barbie_beauty_dubno/";
  var igSvg = '<svg class="rev-ig-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" stroke="none"/></svg>';

  if (revGrid) {
    // Додаємо зірки та посилання Google у кожну картку для режиму «Як у Google»
    var starSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3Z" fill="currentColor" stroke="none"/></svg>';
    var gSvg = '<svg class="rev-g-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" stroke="none" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"/><path fill="#34A853" stroke="none" d="M12 24c3.2 0 6-1.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" stroke="none" d="M5.2 14.2a7.2 7.2 0 0 1 0-4.4V6.7H1.2a12 12 0 0 0 0 10.6l4-3.1Z"/><path fill="#EA4335" stroke="none" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.9 11.9 0 0 0 12 0 12 12 0 0 0 1.2 6.7l4 3.1c1-2.9 3.6-5 6.8-5Z"/></svg>';
    revGrid.querySelectorAll(".rev-card").forEach(function (card) {
      var p = card.querySelector("p");
      if (p && p.scrollHeight > p.clientHeight + 4) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "rev-more";
        btn.textContent = "Читати повністю";
        btn.addEventListener("click", function () {
          var open = card.classList.toggle("is-expanded");
          btn.textContent = open ? "Згорнути" : "Читати повністю";
        });
        card.appendChild(btn);
      }
      // мета-строка зависит от источника: из Instagram не может быть ссылки на Google
      if (card.getAttribute("data-src") === "instagram") {
        var igMeta = document.createElement("div");
        igMeta.className = "rev-ig-meta";
        igMeta.innerHTML = '<span class="rev-ig-tag">Instagram</span>' +
          '<a class="rev-ig-link" href="' + igUrl + '" target="_blank" rel="noopener">' + igSvg +
          '<span>Дивитись в Instagram ↗</span></a>';
        card.appendChild(igMeta);
      } else {
        var meta = document.createElement("div");
        meta.className = "rev-g-meta";
        meta.innerHTML = '<span class="rev-g-stars">' + starSvg + starSvg + starSvg + starSvg + starSvg + '</span>' +
          '<a class="rev-g-link" href="' + gmapsUrl + '" target="_blank" rel="noopener">' + gSvg + '<span>Відгук у Google ↗</span></a>';
        card.appendChild(meta);
      }
    });

    function syncRevControls() {
      var max = revGrid.scrollWidth - revGrid.clientWidth;
      var cur = revGrid.scrollLeft;
      if (revPrev) revPrev.hidden = cur <= 4;
      if (revNext) revNext.hidden = max <= 4 || cur >= max - 4;
    }

    revGrid.addEventListener("scroll", syncRevControls, { passive: true });
    window.addEventListener("resize", syncRevControls);
    syncRevControls();

    if (revPrev) {
      revPrev.addEventListener("click", function () {
        var step = revGrid.clientWidth + 16;
        revGrid.scrollBy({ left: -step, behavior: "smooth" });
      });
    }
    if (revNext) {
      revNext.addEventListener("click", function () {
        var step = revGrid.clientWidth + 16;
        revGrid.scrollBy({ left: step, behavior: "smooth" });
      });
    }
    // ── вкладки источников отзывов (Google / Instagram)
    var revTabs = document.querySelectorAll("[data-rev-tab]");
    function applyRevTab(src) {
      revGrid.querySelectorAll(".rev-card").forEach(function (card) {
        var match = card.getAttribute("data-src") === src;
        card.hidden = !match;
        if (match) card.classList.add("in");
      });
      revTabs.forEach(function (t) {
        var on = t.getAttribute("data-rev-tab") === src;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      revGrid.scrollLeft = 0;
      syncRevControls();
    }
    revTabs.forEach(function (t) {
      t.addEventListener("click", function () {
        applyRevTab(t.getAttribute("data-rev-tab"));
      });
    });
    if (revTabs.length) applyRevTab("google");
  }

  // ───────────────────────── ВІДПРАВКА ЗАЯВОК У TELEGRAM
  function field(form, name) {
    var el = form.querySelector('[name="' + name + '"]');
    return el && el.value ? el.value.trim().slice(0, 120) : "";
  }

  function prettyDate(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    return p.length === 3 ? p[2] + "." + p[1] + "." + p[0] : iso;
  }

  function buildText(form, kind) {
    var lines = [];
    lines.push(kind === "callback" ? "ЗАЯВКА: передзвонити" : "ЗАЯВКА: запис на послугу");
    lines.push("");
    lines.push("Імʼя: " + (field(form, "name") || "-"));
    lines.push("Телефон: " + (field(form, "phone") || "-"));
    if (kind === "booking") {
      lines.push("Послуга: " + (field(form, "service") || "-"));
      lines.push("Майстер: " + (field(form, "master") || "Будь-який вільний майстер"));
      lines.push("Дата: " + (prettyDate(field(form, "date")) || "-"));
      lines.push("Час: " + (field(form, "time") || "-"));
    }
    return lines.join("\n");
  }

  function setNote(form, text, ok) {
    var n = form.querySelector(".frm-note");
    if (!n) return;
    n.textContent = text;
    n.className = "frm-note " + (ok ? "ok" : "err");
  }

  function validate(form, kind) {
    var name = field(form, "name");
    var phone = field(form, "phone");
    if (name.length < 2) { setNote(form, "Вкажіть імʼя", false); return false; }
    var digits = phone.replace(/\D/g, "");
    if (digits.length < 10) { setNote(form, "Перевірте номер телефону", false); return false; }
    if (kind === "booking") {
      if (!field(form, "service")) { setNote(form, "Оберіть послугу", false); return false; }
      if (!field(form, "date")) { setNote(form, "Вкажіть дату", false); return false; }
      if (!field(form, "time")) { setNote(form, "Вкажіть час", false); return false; }
    }
    return true;
  }

  function send(form, kind, done) {
    var text = buildText(form, kind);
    var payload = {
      kind: kind,
      name: field(form, "name"),
      phone: field(form, "phone"),
      company: field(form, "company"),
      comment: field(form, "comment"),
      service: field(form, "service"),
      services: selectedServiceLabels(),
      master: field(form, "master"),
      date: field(form, "date"),
      time: field(form, "time")
    };

    // режим Cloudflare Pages: заявку принимает серверная функция,
    // токен бота в браузер не попадает
    if (cfg.endpoint) {
      fetch(cfg.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (r) {
          return r.json().then(function (j) { return j || {}; }).catch(function () { return {}; });
        })
        .then(function (j) {
          if (j.ok) done(true);
          else done(false, j.error || "Не вдалося надіслати");
        })
        .catch(function () { done(false, "Немає звʼязку, спробуйте ще"); });
      return;
    }

    // прямой режим (GitHub Pages): токен лежит в lead-config.js
    if (!cfg.token || !cfg.chat) {
      done(false, "Не налаштовано прийом заявок");
      return;
    }
    fetch("https://api.telegram.org/bot" + cfg.token + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: cfg.chat, text: text, disable_web_page_preview: true })
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) done(true);
        else done(false, "Не вдалося надіслати");
      })
      .catch(function () { done(false, "Немає звʼязку, спробуйте ще"); });
  }

  forms.forEach(function (form) {
    var kind = form.getAttribute("data-form");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (field(form, "company")) return;

      var now = Date.now();
      if (now - lastSend < COOLDOWN) {
        setNote(form, "Заявку вже надіслано. Зачекайте хвилину", false);
        return;
      }
      if (!validate(form, kind)) return;

      var btn = form.querySelector('button[type="submit"]');
      var label = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Надсилаємо…"; }
      setNote(form, "", true);

      send(form, kind, function (ok, why) {
        if (btn) { btn.disabled = false; btn.textContent = label; }
        if (ok) {
          lastSend = Date.now();
          try { localStorage.setItem(LS_KEY, String(lastSend)); } catch (e) {}
          setNote(form, "Дякуємо! Заявку надіслано, звʼяжемось найближчим часом", true);
          form.reset();
          cselects.forEach(function (cs) {
            var kindSel = cs.getAttribute("data-cselect");
            if (kindSel === "master") {
              setSelectValue(cs, "Будь-який вільний майстер");
            } else {
              var inp = cs.querySelector("input[type='hidden']");
              var b = cs.querySelector(".cselect-btn");
              var v = cs.querySelector(".cselect-val");
              var pr = cs.querySelector(".cselect-price");
              if (inp) inp.value = "";
              if (b) b.classList.add("is-placeholder");
              if (pr) pr.textContent = "";
              if (v) v.textContent = kindSel === "service" ? "Оберіть послугу" : (kindSel === "date" ? "Оберіть дату" : "Оберіть час");
              cs.querySelectorAll(".cselect-opt").forEach(function (o) { o.classList.remove("is-selected"); });
            }
          });
        } else {
          setNote(form, why || "Помилка надсилання", false);
        }
      });
    });
  });

  // ───────────────────────── АНІМАЦІЯ ПОЯВИ
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var items = document.querySelectorAll(".rv");
  if (reduced || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -4% 0px", threshold: 0.05 });

    items.forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i % 5, 4) * 50 + "ms";
      io.observe(el);
    });
  }
})();
