/* feathcraft — Desktop shell (vanilla JS) that drives the engine via the
   Sketchbook Bridge protocol (same as the React Native app).
   Parent window posts {type:'cmd', id, name, payload} to the engine iframe;
   the engine's rn-transport forwards responses/events back to window.parent. */

(function () {
  "use strict";

  var STORE_KEY = "feathcraft_projects";
  var frame = document.getElementById("engineFrame");

  // ---------- i18n (ES/EN) ----------
  var I18N = {
    es: {
      all: "Todos", recent: "Recientes", favorites: "Favoritos", trash: "Papelera",
      empty: "No hay proyectos aquí.", emptyTrash: "La papelera está vacía.",
      newProject: "Nuevo proyecto", import: "Importar", search: "Buscar proyectos…",
      settings: "Ajustes", about: "Acerca de feathcraft", clearAll: "Limpiar todo",
      clearConfirm: "¿Borrar todos los proyectos?", saved: "Guardado",
      theme: "Tema", light: "Claro", dark: "Oscuro",
      language: "Idioma", spanish: "Español", english: "English",
      aboutText: "feathcraft · Editor 3D\nMotor de modelado y bocetado 3D profesional.",
      info: "Información",
    },
    en: {
      all: "All", recent: "Recent", favorites: "Favorites", trash: "Trash",
      empty: "No projects here.", emptyTrash: "Trash is empty.",
      newProject: "New project", import: "Import", search: "Search projects…",
      settings: "Settings", about: "About feathcraft", clearAll: "Clear all",
      clearConfirm: "Delete all projects?", saved: "Saved",
      theme: "Theme", light: "Light", dark: "Dark",
      language: "Language", spanish: "Español", english: "English",
      aboutText: "feathcraft · 3D Editor\nProfessional 3D modeling and sketch engine.",
      info: "Info",
    },
  };
  function currentLang() { return getSetting("language", "es"); }
  function t(key) {
    var l = currentLang();
    return (I18N[l] && I18N[l][key]) || (I18N.es && I18N.es[key]) || key;
  }
  function applyLang() {
    // filter tabs
    document.querySelectorAll("#filterTabs .tab").forEach(function (tab) {
      var f = tab.dataset.filter;
      var map = { all: "all", recent: "recent", favorites: "favorites", trash: "trash" };
      if (map[f]) tab.textContent = t(f === "recent" ? "recent" : f);
    });
    // empty state text
    var emptyText = document.getElementById("emptyText");
    if (emptyText) {
      // best-effort: keep current filter's message
    }
    // search placeholder
    var si = document.getElementById("searchInput");
    if (si) si.placeholder = t("search");
    // new project buttons
    var nf = document.getElementById("newFab");
    if (nf) nf.title = t("newProject");
    var en = document.getElementById("emptyNew");
    if (en) en.textContent = t("newProject");
    var ei = document.getElementById("emptyImport");
    if (ei) ei.textContent = t("import");
  }

  // ---------- theme ----------
  function currentTheme() { return getSetting("theme", "light"); }
  function applyTheme(mode) {
    try {
      if (mode === "dark") {
        if (frame.contentDocument && frame.contentDocument.documentElement)
          frame.contentDocument.documentElement.setAttribute("data-theme", "dark");
      } else {
        if (frame.contentDocument && frame.contentDocument.documentElement)
          frame.contentDocument.documentElement.removeAttribute("data-theme");
      }
    } catch (e) {}
    setSetting("theme", mode);
    try { localStorage.setItem("sk3d_theme", mode); } catch (e) {}
  }

  // Tauri v2 always injects window.__TAURI_INTERNALS__ (no npm package needed).
  // @tauri-apps/api (window.__TAURI__) is only present if bundled, so prefer
  // the low-level internals and wrap them to the { invoke } shape we use.
  var __TAURI_INTERNALS__ = (typeof window !== "undefined") ? window.__TAURI_INTERNALS__ : null;
  var TAURI = null;
  if (__TAURI_INTERNALS__ && typeof __TAURI_INTERNALS__.invoke === "function") {
    TAURI = { invoke: function (cmd, args) { return __TAURI_INTERNALS__.invoke(cmd, args || {}); } };
  } else if (typeof window !== "undefined" && window.__TAURI__ && window.__TAURI__.core) {
    TAURI = window.__TAURI__.core;
  }
  var knownProjectIds = new Set();

  // ---------- settings (Rust-backed, localStorage fallback) ----------
  // Primary store: {app_data}/settings.json written by the Rust commands
  // load_settings / save_settings (atomic temp+rename). localStorage is only
  // used as a synchronous cache/fallback so the shell still works in a plain
  // browser where TAURI is undefined.
  var settingsCache = {};
  var settingsLoaded = false;

  function setSetting(key, value) {
    settingsCache[key] = value;
    settingsLoaded = true;
    try { localStorage.setItem("feathcraft_" + key, String(value)); } catch (e) {}
    if (TAURI) {
      var patch = {};
      patch[key] = value;
      TAURI.invoke("save_settings", { patch: patch }).catch(function (e) {
        console.error("save_settings", e);
      });
    }
  }

  function getSetting(key, fallback) {
    if (Object.prototype.hasOwnProperty.call(settingsCache, key)) return settingsCache[key];
    try {
      var v = localStorage.getItem("feathcraft_" + key);
      if (v !== null) return v;
    } catch (e) {}
    return fallback;
  }

  function loadSettings() {
    if (!TAURI) { settingsLoaded = true; return Promise.resolve(); }
    return TAURI.invoke("load_settings").then(function (s) {
      if (s && typeof s === "object") {
        Object.keys(s).forEach(function (k) { settingsCache[k] = s[k]; });
      }
      settingsLoaded = true;
    }).catch(function (e) { console.error("load_settings", e); settingsLoaded = true; });
  }

  // ---------- state ----------
  var projects = [];
  loadProjects().then(function (list) { projects = list || []; render(); });
  var filter = "all";
  var query = "";
  var sort = "date"; // or 'name'
  var currentId = null;
  var pendingCmds = {}; // id -> {resolve, reject, timer}
  var cmdSeq = 1;
  var engineReady = false;

  // ---------- storage ----------
  function loadProjects() {
    if (TAURI) {
      return TAURI.invoke("list_projects").then(function (metas) {
        // metas are ProjectMeta (no scene data); fetch full project lazily on open
        var list = (metas || []).map(function (m) {
          return { id: m.id, name: m.name, updatedAt: m.updatedAt, favorite: m.favorite, trashed: m.trashed, data: null };
        });
        knownProjectIds = new Set(list.map(function (p) { return p.id; }));
        return list;
      }).catch(function (e) { console.error("list_projects", e); return []; });
    }
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      knownProjectIds = new Set(list.map(function (p) { return p.id; }));
      return Promise.resolve(list);
    } catch (e) { return Promise.resolve([]); }
  }
  function _projectPayload(p) {
    return {
      id: p.id, name: p.name, updatedAt: p.updatedAt,
      data: p.data == null ? null : p.data,
      favorite: !!p.favorite, trashed: !!p.trashed,
    };
  }

  function saveProjectRecord(p) {
    if (!p) return Promise.resolve();
    if (TAURI) {
      return TAURI.invoke("write_project", { project: _projectPayload(p) }).catch(function (e) {
        console.error("write_project", e);
        throw e;
      });
    }
    try { localStorage.setItem(STORE_KEY, JSON.stringify(projects)); } catch (e) {}
    return Promise.resolve();
  }

  function saveProjects() {
    if (TAURI) {
      var currentIds = new Set(projects.map(function (p) { return p.id; }));
      var writes = projects.map(function (p) {
        return TAURI.invoke("write_project", { project: _projectPayload(p) }).catch(function (e) {
          console.error("write_project", e);
        });
      });
      knownProjectIds.forEach(function (id) {
        if (!currentIds.has(id)) {
          writes.push(TAURI.invoke("delete_project", { id: id }).catch(function (e) { console.error("delete_project", e); }));
        }
      });
      knownProjectIds = currentIds;
      return Promise.all(writes).then(function () {});
    }
    try { localStorage.setItem(STORE_KEY, JSON.stringify(projects)); } catch (e) {}
    return Promise.resolve();
  }
  function uid() { return "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  // ---------- toast ----------
  var toastEl = document.getElementById("toast");
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.add("hidden"); }, 2200);
  }

  // ---------- library rendering ----------
  var grid = document.getElementById("projectGrid");
  var emptyState = document.getElementById("emptyState");
  var emptyText = document.getElementById("emptyText");

  function visibleProjects() {
    var list = projects.slice();
    if (filter === "favorites") list = list.filter(function (p) { return p.favorite && !p.trashed; });
    else if (filter === "trash") list = list.filter(function (p) { return p.trashed; });
    else list = list.filter(function (p) { return !p.trashed; }); // all/recent/shared
    if (query.trim()) {
      var q = query.toLowerCase();
      list = list.filter(function (p) { return p.name.toLowerCase().indexOf(q) >= 0; });
    }
    list.sort(function (a, b) {
      if (sort === "name") return a.name.localeCompare(b.name);
      return a.updatedAt < b.updatedAt ? 1 : -1;
    });
    return list;
  }

  function fmtDate(iso) {
    try { return new Date(iso).toLocaleDateString(); } catch (e) { return ""; }
  }
  function fmtTime(iso) {
    try { return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; }
  }

  function render() {
    var list = visibleProjects();
    grid.innerHTML = "";
    if (!list.length) {
      grid.classList.add("hidden");
      emptyState.classList.remove("hidden");
      emptyText.textContent = filter === "trash" ? t("emptyTrash") : t("empty");
      return;
    }
    grid.classList.remove("hidden");
    emptyState.classList.add("hidden");

    list.forEach(function (p) {
      var card = document.createElement("div");
      card.className = "card";
      card.innerHTML =
        '<div class="card-thumb">' +
          '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>' +
        "</div>" +
        '<div class="card-body">' +
          '<div class="card-name">' + escapeHtml(p.name) + "</div>" +
          '<div class="card-meta">' + fmtDate(p.updatedAt) + " · " + fmtTime(p.updatedAt) + "</div>" +
        "</div>" +
        (p.favorite ? '<div class="card-fav"><svg viewBox="0 0 24 24" width="14" height="14" fill="#FBBF24" stroke="#FBBF24" stroke-width="2"><path d="M12 2 15 9l7 .5-5.5 4.5L18 21l-6-4-6 4 2-7L3 9.5 10 9z"/></svg></div>' : "") +
        '<button class="card-options" title="Opciones">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>' +
        "</button>";

      card.addEventListener("click", function () { openProject(p.id); });
      card.querySelector(".card-options").addEventListener("click", function (e) {
        e.stopPropagation();
        showOptions(p.id);
      });
      grid.appendChild(card);
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ---------- options sheet ----------
  var sheetBackdrop = document.getElementById("sheetBackdrop");
  var sheetTitle = document.getElementById("sheetTitle");
  var sheetBody = document.getElementById("sheetBody");

  function openSheet(title, items) {
    sheetTitle.textContent = title;
    sheetBody.innerHTML = "";
    items.forEach(function (it) {
      var el = document.createElement("div");
      el.className = "sheet-item" + (it.danger ? " danger" : "");
      el.innerHTML = '<span>' + it.label + "</span>";
      el.addEventListener("click", function () {
        closeSheet();
        it.onClick();
      });
      sheetBody.appendChild(el);
    });
    sheetBackdrop.classList.remove("hidden");
  }
  function closeSheet() { sheetBackdrop.classList.add("hidden"); }
  sheetBackdrop.addEventListener("click", function (e) { if (e.target === sheetBackdrop) closeSheet(); });

  function showOptions(id) {
    var p = projects.find(function (x) { return x.id === id; });
    if (!p) return;
    var items = [];
    if (p.trashed) {
      items.push({ label: "Restaurar", onClick: function () { p.trashed = false; saveProjects(); render(); } });
      items.push({ label: "Eliminar permanentemente", danger: true, onClick: function () {
        projects = projects.filter(function (x) { return x.id !== id; }); saveProjects(); render();
      } });
    } else {
      items.push({ label: "Abrir", onClick: function () { openProject(id); } });
      items.push({ label: "Renombrar", onClick: function () { renameProject(id); } });
      items.push({ label: p.favorite ? "Quitar de favoritos" : "Favorito", onClick: function () {
        p.favorite = !p.favorite; saveProjects(); render();
      } });
      items.push({ label: "Mover a papelera", danger: true, onClick: function () {
        p.trashed = true; saveProjects(); render();
      } });
    }
    openSheet(p.name, items);
  }

  function promptProjectName(title, initial, confirmLabel, onConfirm) {
    sheetTitle.textContent = title;
    sheetBody.innerHTML = "";
    var input = document.createElement("input");
    input.className = "sheet-input";
    input.value = initial || "";
    input.placeholder = "Nombre del proyecto";
    input.maxLength = 80;
    sheetBody.appendChild(input);
    var row = document.createElement("div");
    row.style.display = "flex";
    row.style.gap = "8px";
    row.style.justifyContent = "flex-end";
    row.style.marginTop = "12px";
    var cancel = document.createElement("button");
    cancel.className = "btn btn-ghost";
    cancel.textContent = "Cancelar";
    var btn = document.createElement("button");
    btn.className = "btn btn-primary";
    btn.textContent = confirmLabel || "Guardar";
    row.appendChild(cancel);
    row.appendChild(btn);
    sheetBody.appendChild(row);

    function submit() {
      var name = input.value.trim() || "Sin título";
      closeSheet();
      onConfirm(name);
    }
    cancel.addEventListener("click", closeSheet);
    btn.addEventListener("click", submit);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); submit(); }
      if (e.key === "Escape") { e.preventDefault(); closeSheet(); }
    });
    sheetBackdrop.classList.remove("hidden");
    setTimeout(function () { input.focus(); input.select(); }, 30);
  }

  function renameProject(id) {
    var p = projects.find(function (x) { return x.id === id; });
    if (!p) return;
    promptProjectName("Renombrar proyecto", p.name, "Guardar", function (name) {
      p.name = name;
      p.updatedAt = Date.now();
      if (currentId === p.id) {
        var titleEl = document.getElementById("editorTitle");
        if (titleEl) titleEl.textContent = p.name;
      }
      saveProjectRecord(p).catch(function () {}).then(function () { render(); });
    });
  }

  // ---------- editor / engine bridge ----------
  function showEditor() {
    document.getElementById("desktop").classList.add("hidden");
    document.getElementById("editor").classList.remove("hidden");
  }
  function showDesktop() {
    document.getElementById("editor").classList.add("hidden");
    document.getElementById("desktop").classList.remove("hidden");
    frame.src = "about:blank"; // free engine resources
    engineReady = false;
    currentId = null;
    render();
  }

  function openProject(id, data) {
    var p = projects.find(function (x) { return x.id === id; });
    if (!p) return;
    currentId = id;
    document.getElementById("editorTitle").textContent = p.name;
    showEditor();
    var sceneData = p.data;
    if (TAURI && sceneData == null) {
      TAURI.invoke("read_project", { id: id }).then(function (full) {
        if (full && full.data != null) { p.data = full.data; sceneData = full.data; }
        startEngine(sceneData || {});
      }).catch(function (e) { console.error("read_project", e); startEngine({}); });
    } else {
      startEngine(sceneData || {});
    }
  }

  function createProjectWithName(name) {
    var p = { id: uid(), name: name || "Sin título", updatedAt: Date.now(), data: {}, favorite: false, trashed: false };
    projects.unshift(p);
    currentId = p.id;
    document.getElementById("editorTitle").textContent = p.name;
    showEditor();
    startEngine({});
    saveProjectRecord(p).catch(function (e) { console.error("save new project", e); });
    render();
  }

  function newProject() {
    promptProjectName("Nuevo proyecto", "", "Crear", function (name) {
      createProjectWithName(name);
    });
  }

  function startEngine(sceneData) {
    engineReady = false;
    document.getElementById("engineLoading").classList.remove("hidden");
    // managed=1 tells the engine the host shell owns project persistence,
    // so it must not show its own restore modal or autosave into the shared
    // sk3d_auto key (which would leak drawings across projects).
    frame.src = "/engine/?managed=1";
    frame.onload = function () {
      injectHide();
      injectReskin();
      applyTheme(currentTheme());
      whenBridgeReady(function () {
        injectHide();
        injectReskin();
        applyTheme(currentTheme());
        setWhiteBg();
        var sdk = frame.contentWindow && frame.contentWindow.SketchbookSDK;
        if (sdk && typeof sdk.loadProject === "function") {
          sdk.loadProject(sceneData || {}).then(function () {
            engineReady = true;
            hideSpinner();
          }).catch(function (err) {
            console.error("loadProject failed", err);
            engineReady = true;
            hideSpinner();
          });
        } else {
          engineReady = true;
          hideSpinner();
        }
        // safety net: never leave the spinner stuck
        setTimeout(hideSpinner, 5000);
      });
    };
  }

  function hideSpinner() {
    document.getElementById("engineLoading").classList.add("hidden");
  }

  // Poll the engine's Bridge directly from the parent (same-origin iframe).
  function whenBridgeReady(cb) {
    var n = 0;
    var iv = setInterval(function () {
      n++;
      var ok = false;
      try {
        ok = frame.contentWindow && frame.contentWindow.SketchbookSDK &&
             typeof frame.contentWindow.SketchbookSDK.loadProject === "function";
      } catch (e) {}
      if (ok) { clearInterval(iv); cb(); }
      else if (n > 150) { clearInterval(iv); toast("Motor no disponible"); }
    }, 100);
  }

  function injectHide() {
    try {
      var doc = frame.contentDocument;
      if (!doc) return;
      if (!doc.getElementById("tk-web-hide")) {
        var s = doc.createElement("style");
        s.id = "tk-web-hide";
        s.textContent =
          "#topbar,#narrow-bar,#bhide,#sc-hidden-toggle,#sc-hidden-bar,#pb-fab,#sc-fab,#lcl-float-group,#fps-overlay{display:none!important;visibility:hidden!important;}";
        (doc.head || doc.documentElement).appendChild(s);
      }
      // keep re-injecting briefly in case engine rebuilds the bars
      var n = 0;
      var iv = setInterval(function () {
        if (!doc.getElementById("tk-web-hide")) {
          var s2 = doc.createElement("style");
          s2.id = "tk-web-hide";
          s2.textContent = "#topbar,#narrow-bar,#bhide,#sc-hidden-toggle,#sc-hidden-bar,#pb-fab,#sc-fab,#lcl-float-group,#fps-overlay{display:none!important;visibility:hidden!important;}";
          (doc.head || doc.documentElement).appendChild(s2);
        }
        if (++n > 12) clearInterval(iv);
      }, 400);
    } catch (e) { /* cross-origin guard */ }
  }
  function injectReskin() {
    try {
      var doc = frame.contentDocument;
      if (!doc || doc.getElementById("__tk_reskin_loaded")) return;
      var marker = doc.createElement("meta");
      marker.id = "__tk_reskin_loaded";
      (doc.head || doc.documentElement).appendChild(marker);
      var sc = doc.createElement("script");
      sc.src = "/reskin.js";
      (doc.head || doc.documentElement).appendChild(sc);
    } catch (e) { /* cross-origin guard */ }
  }

  function setWhiteBg() {
    try {
      var doc = frame.contentDocument;
      var ci = doc && doc.getElementById("bgpop-custom");
      if (ci) { ci.value = "#ffffff"; ci.dispatchEvent(new Event("input", { bubbles: true })); }
    } catch (e) {}
  }

  // post a command to the engine and return a promise resolved by its response
  function postCommand(name, payload) {
    return new Promise(function (resolve, reject) {
      var id = "c" + (cmdSeq++);
      pendingCmds[id] = { resolve: resolve, reject: reject };
      var timer = setTimeout(function () {
        delete pendingCmds[id];
        reject(new Error("timeout: " + name));
      }, 15000);
      pendingCmds[id].timer = timer;
      try {
        frame.contentWindow.postMessage({ type: "cmd", id: id, name: name, payload: payload || {} }, "*");
      } catch (e) { delete pendingCmds[id]; reject(e); }
    });
  }

  // messages from the engine iframe (rn-transport forwards to window.parent)
  window.addEventListener("message", function (e) {
    if (e.source && e.source !== frame.contentWindow) return;
    var msg = e.data;
    if (typeof msg === "string") { try { msg = JSON.parse(msg); } catch (err) { return; } }
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "ready") { refreshHistoryState(); }
    else if (msg.type === "res" && msg.id && pendingCmds[msg.id]) {
      var p = pendingCmds[msg.id];
      clearTimeout(p.timer);
      delete pendingCmds[msg.id];
      if (msg.ok) p.resolve(msg.result);
      else p.reject(new Error(msg.error || "command failed"));
    } else if (msg.type === "evt") {
      handleEngineEvent(msg.event, msg.data);
    }
  });

  // Events forwarded by the engine's rn-transport (EventBus → postMessage).
  function handleEngineEvent(name, data) {
    switch (name) {
      case "projectLoaded":
        engineReady = true;
        document.getElementById("engineLoading").classList.add("hidden");
        refreshHistoryState();
        syncPanelsBtn();
        break;
      case "historyChanged":
        updateHistoryState(data);
        break;
      case "layerChanged":
        syncLayerUI(data);
        break;
      case "toolChanged":
        syncToolButtons(data && data.tool);
        break;
      case "cameraChanged":
        syncCameraButtons();
        break;
      case "colorChanged":
      case "brushChanged":
        syncBrushButtons();
        break;
      case "tkState":
        // full engine state snapshot from reskin.js (polls every 400ms)
        applyEngineState(data);
        break;
      case "fileExport": {
        var fd = data || {};
        if (TAURI) {
          TAURI.invoke("save_export", { name: fd.name || "export", b64: fd.b64 }).then(function (path) {
            toast("Guardado: " + (path || ""));
            if (path) { TAURI.invoke("plugin:opener|open", { path: path }).catch(function () {}); }
          }).catch(function (e) { console.error("save_export", e); toast("Error al exportar"); });
        }
        break;
      }
    }
  }

  // ---------- topbar ⇄ engine state sync ----------
  function syncToolButtons(tool) {
    if (!tool) return;
    document.querySelectorAll(".tool-btn").forEach(function (b) {
      b.classList.toggle("active", b.dataset.tool === tool);
    });
  }

  function engDoc() {
    try { return frame.contentDocument; } catch (e) { return null; }
  }
  function engOn(sel) {
    var d = engDoc();
    try { var e = d && d.querySelector(sel); return !!(e && (e.classList.contains("on") || e.classList.contains("active"))); }
    catch (e) { return false; }
  }

  function syncCameraButtons() {
    var persp = document.getElementById("perspBtn");
    if (persp) {
      // engine: #bpersp / #nav-persp carry .on while perspective is active
      var on = engOn("#bpersp.on") || engOn("#nav-persp.on") || engOn("#pb-nav-persp.on");
      persp.classList.toggle("is-on", on);
      persp.setAttribute("aria-pressed", on ? "true" : "false");
    }
    var axis = document.getElementById("axisBtn");
    if (axis) {
      var aon = engOn("#baxis.on") || engOn("#pb-axis.on");
      axis.classList.toggle("is-on", aon);
      axis.setAttribute("aria-pressed", aon ? "true" : "false");
    }
  }

  function syncBrushButtons() {
    var d = engDoc();
    if (!d) return;
    // current color = swatch marked .on in the engine's #colors card
    var sw = d.querySelector("#colors .cw.on");
    var dot = document.getElementById("brushColorDot");
    if (dot && sw) dot.style.background = sw.dataset.c || "#000";
    // current size / opacity = preset marked .cur
    var sz = d.querySelector("[data-sz].cur");
    var op = d.querySelector("[data-op].cur");
    var sizeVal = sz ? sz.dataset.sz : (readEngVar("brushSz", "1"));
    var opVal = op ? op.dataset.op : String(Math.round((readEngVar("brushOp", 0.95) * 100)));
    ["brushSizeLbl", "sideBrushSizeLbl"].forEach(function (id) { var el = document.getElementById(id); if (el) el.textContent = sizeVal; });
    ["brushOpacityLbl", "sideBrushOpacityLbl"].forEach(function (id) { var el = document.getElementById(id); if (el) el.textContent = opVal; });
    ["brushSizeRange", "sideBrushSize"].forEach(function (id) { var el = document.getElementById(id); if (el && document.activeElement !== el) el.value = sizeVal; });
    ["brushOpacityRange", "sideBrushOpacity"].forEach(function (id) { var el = document.getElementById(id); if (el && document.activeElement !== el) el.value = opVal; });
    setSliderPct("sideBrushSize", +sizeVal, 1, 20);
    setSliderPct("sideBrushOpacity", +opVal, 10, 100);
    markActive(".sz-chip", "data-sz", sizeVal);
    markActive(".op-chip", "data-op", opVal);
  }

  // read a top-level engine variable (they live on the iframe's global)
  function readEngVar(name, fallback) {
    try {
      var w = frame.contentWindow;
      if (w && typeof w[name] !== "undefined") return w[name];
    } catch (e) {}
    return fallback;
  }

  // Apply a full engine state snapshot (from reskin.js tkState) to the topbar.
  function applyEngineState(st) {
    if (!st) return;
    if (st.tool) syncToolButtons(st.tool);

    // undo / redo availability
    if (st.canUndo !== null && st.canUndo !== undefined) {
      updateHistoryState({ canUndo: !!st.canUndo, canRedo: !!st.canRedo });
    }

    // camera toggles
    var persp = document.getElementById("perspBtn");
    if (persp && st.persp !== undefined && st.persp !== null) {
      persp.classList.toggle("is-on", !!st.persp);
      persp.setAttribute("aria-pressed", st.persp ? "true" : "false");
    }
    var axis = document.getElementById("axisBtn");
    if (axis && st.axis !== undefined && st.axis !== null) {
      axis.classList.toggle("is-on", !!st.axis);
      axis.setAttribute("aria-pressed", st.axis ? "true" : "false");
    }

    // brush state → popover controls + trigger labels
    if (st.color) {
      var dot = document.getElementById("brushColorDot");
      if (dot) dot.style.background = st.color;
      syncColorPicker(st.color);
    }
    if (st.size !== null && st.size !== undefined) {
      ["brushSizeLbl", "sideBrushSizeLbl"].forEach(function (id) { var el = document.getElementById(id); if (el) el.textContent = st.size; });
      ["brushSizeRange", "sideBrushSize"].forEach(function (id) { var el = document.getElementById(id); if (el && document.activeElement !== el) el.value = st.size; });
      setSliderPct("sideBrushSize", +st.size, 1, 20);
      markActive(".sz-chip", "data-sz", st.size);
    }
    if (st.opacity !== null && st.opacity !== undefined) {
      ["brushOpacityLbl", "sideBrushOpacityLbl"].forEach(function (id) { var el = document.getElementById(id); if (el) el.textContent = st.opacity; });
      ["brushOpacityRange", "sideBrushOpacity"].forEach(function (id) { var el = document.getElementById(id); if (el && document.activeElement !== el) el.value = st.opacity; });
      setSliderPct("sideBrushOpacity", +st.opacity, 10, 100);
      markActive(".op-chip", "data-op", st.opacity);
    }
    if (st.flat !== undefined && st.flat !== null) setChipState("flatChip", !!st.flat);
    if (st.smooth !== undefined && st.smooth !== null) setChipState("smoothChip", !!st.smooth);
    if (st.velocity !== undefined && st.velocity !== null) setChipState("velChip", !!st.velocity);
    if (st.plane) markActive("#planeChips .chip", "data-plane", st.plane);
    if (st.surf) markActive("#surfChips .chip", "data-surf", st.surf);
    if (st.activeLayer !== undefined && st.activeLayer !== null || st.layerVisible) {
      syncLayerUI({ activeLayer: st.activeLayer, layerVisible: st.layerVisible, layerNames: st.layerNames, layerColors: st.layerColors, layerCount: st.layerCount });
    }
    if (st.sideOpen !== undefined && st.sideOpen !== null) {
      var pbtn = document.getElementById("panelsBtn");
      if (pbtn) { pbtn.classList.toggle("active", !!st.sideOpen); pbtn.setAttribute("aria-pressed", st.sideOpen ? "true" : "false"); }
    }
  }

  function syncLayerUI(data) {
    try {
      var w = engWin();
      var active = data && data.activeLayer !== undefined ? data.activeLayer : (w ? w.activeLayer : undefined);
      var vis = data && data.layerVisible ? data.layerVisible : (w ? w.layerVisible : undefined);
      var names = data && data.layerNames ? data.layerNames : (w ? w.layerNames : null);
      var colors = data && data.layerColors ? data.layerColors : (w ? w.layerColors : null);
      var count = data && data.layerCount ? data.layerCount : (vis ? vis.length : (names ? names.length : 0));
      if (!count && w && typeof w.getLayerCount === "function") count = w.getLayerCount();
      if (!count) count = 4;
      if (active === undefined || active === null) active = 0;
      if (!vis) vis = [];
      if (!names) names = [];
      if (!colors) colors = [];

      var list = document.getElementById("layerList");
      if (!list) return;

      // rebuild if count changed
      var existing = list.querySelectorAll(".layer-row").length;
      if (existing !== count) {
        list.innerHTML = "";
        for (var i = 0; i < count; i++) {
          var row = document.createElement("button");
          row.className = "layer-row";
          row.dataset.layer = String(i);
          var dot = document.createElement("span");
          dot.className = "layer-dot";
          var nm = document.createElement("span");
          nm.className = "layer-name";
          var eye = document.createElement("span");
          eye.className = "layer-vis";
          eye.title = "Mostrar/ocultar";
          row.appendChild(dot);
          row.appendChild(nm);
          row.appendChild(eye);
          list.appendChild(row);
        }
      }

      list.querySelectorAll(".layer-row").forEach(function (row) {
        var i = parseInt(row.dataset.layer, 10);
        row.classList.toggle("active", i === active);
        var isVis = vis[i] !== false;
        row.classList.toggle("layer-hidden", !isVis);
        var dot = row.querySelector(".layer-dot");
        if (dot) dot.style.background = colors[i] || ["#b03020","#1a1a2e","#1a9940","#8b5cf6"][i % 4];
        var nm = row.querySelector(".layer-name");
        if (nm) nm.textContent = names[i] || ("Capa " + (i + 1));
        var eye = row.querySelector(".layer-vis");
        if (eye) eye.textContent = isVis ? "◉" : "○";
      });
    } catch (e) {}
  }

  function markActive(sel, attr, value) {
    try {
      document.querySelectorAll(sel).forEach(function (el) {
        el.classList.toggle("active", String(el.getAttribute(attr)) === String(value));
      });
    } catch (e) {}
  }
  function setChipState(id, on) {
    var el = document.getElementById(id);
    if (el) el.classList.toggle("active", !!on);
  }
  function syncColorPicker(color) {
    try {
      document.querySelectorAll("#brushPop .swatch").forEach(function (s) {
        s.classList.toggle("active", (s.dataset.c || "").toLowerCase() === String(color).toLowerCase());
      });
      var inp = document.getElementById("brushColorInput");
      if (inp && document.activeElement !== inp) inp.value = color;
    } catch (e) {}
  }

  // ---------- toolbar handlers ----------
  function sendKey(key) {
    try {
      var ev = new KeyboardEvent("keydown", { key: key, code: "Key" + key.toUpperCase(), bubbles: true, cancelable: true });
      if (frame.contentWindow) frame.contentWindow.dispatchEvent(ev);
      if (frame.contentDocument) frame.contentDocument.dispatchEvent(ev);
    } catch (e) {}
  }

  document.querySelectorAll(".tool-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".tool-btn").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var sdk = frame.contentWindow && frame.contentWindow.SketchbookSDK;
      if (sdk && typeof sdk.setTool === "function") { try { sdk.setTool(btn.dataset.tool); } catch (e) {} }
    });
  });

  // ---------- history state (Deshacer / Rehacer) ----------
  // The engine EventBus forwards {type:'evt', event:'historyChanged',
  // data:{canUndo,canRedo}} through rn-transport; we also poll the Bridge
  // directly (same-origin iframe) as a fallback so the buttons are never
  // left in a stale state.
  function updateHistoryState(st) {
    if (!st) return;
    var u = document.getElementById("undoBtn");
    var r = document.getElementById("redoBtn");
    if (u) { u.disabled = !st.canUndo; u.classList.toggle("is-disabled", !st.canUndo); }
    if (r) { r.disabled = !st.canRedo; r.classList.toggle("is-disabled", !st.canRedo); }
  }

  function refreshHistoryState() {
    try {
      var w = frame.contentWindow;
      // Source of truth: engine globals (_undoStack/_redoStack). The
      // SketchbookBridge CommandRegistry is a separate history system and
      // does not track native engine actions (draw/erase/transform).
      if (w && typeof w._undoStack !== "undefined") {
        updateHistoryState({
          canUndo: (w._undoStack && w._undoStack.length > 0) || false,
          canRedo: (w._redoStack && w._redoStack.length > 0) || false
        });
        return;
      }
      var bridge = w && w.SketchbookBridge;
      if (bridge && typeof bridge.canUndo === "function") {
        updateHistoryState({ canUndo: !!bridge.canUndo(), canRedo: !!bridge.canRedo() });
      }
    } catch (e) { /* cross-origin guard */ }
  }

  function runHistory(action) {
    var w = frame.contentWindow;
    if (!w) { toast("Motor no disponible"); return; }
    var label = action === "undo" ? "deshacer" : "rehacer";
    try {
      // Use engine globals directly - they track all native actions.
      if (typeof w[action] === "function") {
        w[action]();
        refreshHistoryState();
        return;
      }
      var bridge = w.SketchbookBridge;
      if (bridge && typeof bridge[action] === "function") {
        var p = bridge[action]();
        Promise.resolve(p).then(function (res) {
          refreshHistoryState();
          if (res === false) toast(action === "undo" ? "Nada que deshacer" : "Nada que rehacer");
        }).catch(function (e) {
          console.error(action, e);
          toast("No se pudo " + label);
          refreshHistoryState();
        });
        return;
      }
    } catch (e) {
      console.error(action, e);
      toast("No se pudo " + label);
    }
    refreshHistoryState();
  }

  document.getElementById("undoBtn").addEventListener("click", function () { runHistory("undo"); });
  document.getElementById("redoBtn").addEventListener("click", function () { runHistory("redo"); });
  document.getElementById("perspBtn").addEventListener("click", function () {
    try {
      if (frame.contentWindow && typeof frame.contentWindow.togglePersp === "function") {
        frame.contentWindow.togglePersp();
      } else {
        sendKey("v");
      }
    } catch (e) { sendKey("v"); }
  });
  document.getElementById("axisBtn").addEventListener("click", function () {
    try {
      if (frame.contentWindow && typeof frame.contentWindow.toggleAxis === "function") {
        var cur = false;
        try { cur = !!(frame.contentDocument && frame.contentDocument.getElementById("baxis") && frame.contentDocument.getElementById("baxis").classList.contains("on")); } catch (e) {}
        frame.contentWindow.toggleAxis(!cur);
      } else {
        sendKey("a");
      }
    } catch (e) { sendKey("a"); }
  });

  document.getElementById("saveBtn").addEventListener("click", function () { saveCurrent(false, { waitForReady: true, waitMs: 8000 }); });

  function getEngineBridge() {
    var w = frame.contentWindow;
    if (w && w.SketchbookBridge && typeof w.SketchbookBridge.execute === "function") return w.SketchbookBridge;
    var sdk = w && w.SketchbookSDK;
    if (sdk && typeof sdk.getBridge === "function") {
      var b = sdk.getBridge();
      if (b && typeof b.execute === "function") return b;
    }
    return null;
  }

  function b64ToBlob(data, mime) {
    var bin = atob(data);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime || "application/octet-stream" });
  }

  function doExport(fmt, label) {
    var bridge = getEngineBridge();
    if (!bridge) { toast("Motor no disponible"); return; }
    var name = currentName();
    toast("Exportando " + label + "...");
    bridge.execute("export", { format: fmt, name: name }).then(function (res) {
      var r = res && res.result ? res.result : res;
      var data = r && r.data;
      if (!data) { toast("Nada que exportar"); return; }
      var ext = (r && r.ext) || fmt;
      var fname = (name || "sketch") + "." + ext;
      if (TAURI) {
        TAURI.invoke("save_export", { name: fname, b64: data }).then(function (path) {
          toast("Exportado: " + String(path).split(/[\\/]/).pop());
        }).catch(function (e) { console.error("save_export", e); toast("Error al guardar"); });
      } else {
        // Fallback navegador (dev): descarga directa
        try {
          var url = URL.createObjectURL(b64ToBlob(data, r && r.mime));
          var a = document.createElement("a"); a.href = url; a.download = fname; a.click();
          URL.revokeObjectURL(url);
          toast("Exportado " + label);
        } catch (e) { console.error("export dl", e); toast("Error al exportar"); }
      }
    }).catch(function (e) { console.error("export", fmt, e); toast("Error al exportar"); });
  }

  document.getElementById("exportPngBtn").addEventListener("click", function () { doExport("png", "PNG"); });
  document.getElementById("exportGlbBtn").addEventListener("click", function () { doExport("glb", "GLB"); });
  document.getElementById("exportObjBtn").addEventListener("click", function () { doExport("obj", "OBJ"); });
  document.getElementById("exportUsdBtn").addEventListener("click", function () { doExport("usdz", "USDZ"); });

  // ---------- MD3 popovers: brush + view (migrated from floating panels) ----------
  function engWin() { try { return frame.contentWindow; } catch (e) { return null; } }

  // Click a button inside the engine (same-origin iframe) — the most reliable
  // way to drive engine UI because it reuses the engine's own handlers.
  function engClick(sel) {
    var d = engDoc();
    try {
      var el = d && d.querySelector(sel);
      if (el) { el.click(); return true; }
    } catch (e) {}
    return false;
  }

  var POPOVERS = [
    { pop: "brushPop", btn: "brushBtn" },
    { pop: "viewPop", btn: "viewBtn" },
    { pop: "layersPop", btn: "layersBtn" }
  ];

  function closePopovers(except) {
    POPOVERS.forEach(function (entry) {
      if (entry.pop === except) return;
      var p = document.getElementById(entry.pop);
      var b = document.getElementById(entry.btn);
      if (p && !p.classList.contains("hidden")) {
        p.classList.add("hidden");
        if (b) b.setAttribute("aria-expanded", "false");
      }
    });
  }

  function togglePopover(btnId, popId) {
    var p = document.getElementById(popId);
    var b = document.getElementById(btnId);
    if (!p) return;
    var willOpen = p.classList.contains("hidden");
    closePopovers(willOpen ? popId : null);
    p.classList.toggle("hidden", !willOpen);
    if (b) b.setAttribute("aria-expanded", willOpen ? "true" : "false");
    if (willOpen) syncBrushButtons(); // refresh labels when opening
  }

  document.getElementById("brushBtn").addEventListener("click", function (e) {
    e.stopPropagation(); togglePopover("brushBtn", "brushPop");
  });
  document.getElementById("viewBtn").addEventListener("click", function (e) {
    e.stopPropagation(); togglePopover("viewBtn", "viewPop");
  });
  var layersBtn = document.getElementById("layersBtn");
  if (layersBtn) layersBtn.addEventListener("click", function (e) {
    e.stopPropagation(); togglePopover("layersBtn", "layersPop");
    if (!document.getElementById("layersPop").classList.contains("hidden")) syncLayerUI();
  });

  var layerList = document.getElementById("layerList");
  if (layerList) {
    layerList.addEventListener("click", function (e) {
      var visBtn = e.target.closest ? e.target.closest(".layer-vis") : null;
      var row = e.target.closest ? e.target.closest(".layer-row") : null;
      if (!row) return;
      var idx = parseInt(row.dataset.layer, 10);
      if (isNaN(idx)) return;
      var w = engWin();
      if (visBtn) {
        e.stopPropagation();
        try {
          var curVis = w && w.layerVisible ? w.layerVisible[idx] !== false : true;
          if (w && typeof w.setLayerVisible === "function") w.setLayerVisible(idx, !curVis);
          else if (w && w.layerVisible) { w.layerVisible[idx] = !curVis; if (typeof w.applyLayerVisibility === "function") w.applyLayerVisibility(); }
        } catch (err) { console.error("layer vis", err); }
        syncLayerUI();
        try { if (w && w.__tkReportState) w.__tkReportState(); } catch (err) {}
        return;
      }
      try {
        if (w && typeof w.setActiveLayer === "function") w.setActiveLayer(idx);
        else if (w) w.activeLayer = idx;
      } catch (err) { console.error("layer select", err); }
      syncLayerUI();
      try { if (w && w.__tkReportState) w.__tkReportState(); } catch (err) {}
    });
  }
  var addLayerBtn = document.getElementById("addLayerBtn");
  if (addLayerBtn) addLayerBtn.addEventListener("click", function () {
    var w = engWin();
    try {
      if (w && typeof w.addLayer === "function") {
        var idx = w.addLayer();
        if (typeof w.setActiveLayer === "function") w.setActiveLayer(idx);
      }
    } catch (e) { console.error("addLayer", e); }
    syncLayerUI();
    try { if (w && w.__tkReportState) w.__tkReportState(); } catch (e) {}
  });
  var delLayerBtn = document.getElementById("delLayerBtn");
  if (delLayerBtn) delLayerBtn.addEventListener("click", function () {
    var w = engWin();
    try {
      var idx = w && typeof w.activeLayer !== "undefined" ? w.activeLayer : 0;
      var count = w && typeof w.getLayerCount === "function" ? w.getLayerCount() : (w && w.layerVisible ? w.layerVisible.length : 0);
      if (count <= 1) { toast("No se puede eliminar la última capa"); return; }
      if (w && typeof w.deleteLayer === "function") w.deleteLayer(idx);
    } catch (e) { console.error("deleteLayer", e); }
    syncLayerUI();
    try { if (w && w.__tkReportState) w.__tkReportState(); } catch (e) {}
  });
  var panelsBtn = document.getElementById("panelsBtn");
  function syncPanelsBtn() {
    var btn = document.getElementById("panelsBtn");
    if (!btn) return;
    var w = engWin();
    var open = true;
    try { if (w && w._scState) open = !!w._scState.sideOpen; } catch (e) {}
    btn.classList.toggle("active", open);
    btn.setAttribute("aria-pressed", open ? "true" : "false");
  }
  if (panelsBtn) panelsBtn.addEventListener("click", function () {
    var w = engWin();
    try {
      if (w && w._scState) {
        w._scState.sideOpen = !w._scState.sideOpen;
        if (typeof w.applySidecol === "function") w.applySidecol();
        if (typeof w._saveScState === "function") w._saveScState();
      }
    } catch (e) {}
    syncPanelsBtn();
  });

  document.addEventListener("click", function (e) {
    if (!e.target.closest || (!e.target.closest(".pop-anchor"))) closePopovers(null);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePopovers(null); });

  // --- Brush: color ---
  document.querySelectorAll("#brushPop .swatch[data-c]").forEach(function (s) {
    s.addEventListener("click", function () {
      var c = s.dataset.c;
      var d = engDoc();
      try {
        var sw = d && d.querySelector('#colors .cw[data-c="' + c + '"]');
        if (sw) { sw.click(); }
        else {
          var sdk = engWin() && engWin().SketchbookSDK;
          if (sdk && typeof sdk.setColor === "function") sdk.setColor(c);
        }
      } catch (e) {}
      syncColorPicker(c);
      var dot = document.getElementById("brushColorDot");
      if (dot) dot.style.background = c;
    });
  });
  var brushColorInput = document.getElementById("brushColorInput");
  if (brushColorInput) {
    brushColorInput.addEventListener("input", function () {
      var c = brushColorInput.value;
      var d = engDoc();
      try {
        var inp = d && d.getElementById("cpick");
        if (inp) { inp.value = c; inp.dispatchEvent(new Event("input", { bubbles: true })); }
        else {
          var sdk = engWin() && engWin().SketchbookSDK;
          if (sdk && typeof sdk.setColor === "function") sdk.setColor(c);
        }
      } catch (e) {}
      var dot = document.getElementById("brushColorDot");
      if (dot) dot.style.background = c;
      syncColorPicker(null);
    });
  }

  // --- Brush: size / opacity (drive the engine's own globals so its
  // floating panel previews stay in sync too) ---
  function setSliderPct(id, val, min, max) {
    var el = document.getElementById(id);
    if (el) el.style.setProperty("--pct", (((val - min) / (max - min)) * 100) + "%");
  }
  function setBrushSize(v) {
    v = Math.max(1, Math.min(20, Math.round(+v || 1)));
    var w = engWin();
    try {
      if (w && typeof w._applySize === "function") w._applySize(v);
      else if (w && typeof w.brushSz !== "undefined") w.brushSz = v;
    } catch (e) {}
    ["brushSizeLbl", "sideBrushSizeLbl"].forEach(function (id) { var el = document.getElementById(id); if (el) el.textContent = v; });
    ["brushSizeRange", "sideBrushSize"].forEach(function (id) { var el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v; });
    setSliderPct("sideBrushSize", v, 1, 20);
    markActive(".sz-chip", "data-sz", v);
    try { if (w && w.__tkReportState) w.__tkReportState(); } catch (e) {}
  }
  function setBrushOpacity(v) {
    v = Math.max(10, Math.min(100, Math.round(+v || 95)));
    var w = engWin();
    try {
      if (w && typeof w._applyOpacity === "function") w._applyOpacity(v);
      else if (w && typeof w.brushOp !== "undefined") w.brushOp = v / 100;
    } catch (e) {}
    ["brushOpacityLbl", "sideBrushOpacityLbl"].forEach(function (id) { var el = document.getElementById(id); if (el) el.textContent = v; });
    ["brushOpacityRange", "sideBrushOpacity"].forEach(function (id) { var el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v; });
    setSliderPct("sideBrushOpacity", v, 10, 100);
    markActive(".op-chip", "data-op", v);
    try { if (w && w.__tkReportState) w.__tkReportState(); } catch (e) {}
  }

  [["brushSizeRange", setBrushSize], ["sideBrushSize", setBrushSize]].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (el) el.addEventListener("input", function () { pair[1](el.value); });
  });
  [["brushOpacityRange", setBrushOpacity], ["sideBrushOpacity", setBrushOpacity]].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (el) el.addEventListener("input", function () { pair[1](el.value); });
  });
  document.querySelectorAll(".sz-chip").forEach(function (c) {
    c.addEventListener("click", function () { setBrushSize(c.dataset.sz); });
  });
  document.querySelectorAll(".op-chip").forEach(function (c) {
    c.addEventListener("click", function () { setBrushOpacity(c.dataset.op); });
  });

  // --- Brush: modes (flat / smooth / velocity) — click the engine's own
  // toggles so its floating panel buttons stay visually in sync ---
  [["flatChip", "#sflat"], ["smoothChip", "#ssmooth"], ["velChip", "#svel"]].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (!el) return;
    el.addEventListener("click", function () {
      if (!engClick(pair[1])) {
        // fallback: flip the engine global directly
        var w = engWin();
        try {
          if (pair[0] === "flatChip" && w && typeof w.flatBrush !== "undefined") w.flatBrush = !w.flatBrush;
          if (pair[0] === "smoothChip" && w && typeof w.smoothingOn !== "undefined") w.smoothingOn = !w.smoothingOn;
          if (pair[0] === "velChip" && w && typeof w.velocityTaper !== "undefined") w.velocityTaper = !w.velocityTaper;
        } catch (e) {}
      }
      setTimeout(syncBrushButtons, 60);
    });
  });

  // --- View: camera presets ---
  var viewAllBtn = document.getElementById("viewAllBtn");
  if (viewAllBtn) viewAllBtn.addEventListener("click", function () {
    var w = engWin();
    try { if (w && typeof w.resetView === "function") w.resetView(); } catch (e) {}
    closePopovers(null);
  });
  var viewFrontBtn = document.getElementById("viewFrontBtn");
  if (viewFrontBtn) viewFrontBtn.addEventListener("click", function () {
    var w = engWin();
    try { if (w && typeof w.alignCameraToFace === "function") w.alignCameraToFace(); } catch (e) {}
    closePopovers(null);
  });
  var viewResetBtn = document.getElementById("viewResetBtn");
  if (viewResetBtn) viewResetBtn.addEventListener("click", function () {
    if (!engClick("#nav-reset")) {
      var w = engWin();
      try { if (w && typeof w.resetView === "function") w.resetView(); } catch (e) {}
    }
    closePopovers(null);
  });
  var viewPlaneBtn = document.getElementById("viewPlaneBtn");
  if (viewPlaneBtn) viewPlaneBtn.addEventListener("click", function () {
    // cycle the drawing plane through Front → Top → Side
    var order = ["xz", "xy", "yz"];
    var d = engDoc();
    var cur = "xz";
    try {
      var active = d && d.querySelector("#plane-row [data-plane].on");
      if (active) cur = active.dataset.plane;
    } catch (e) {}
    var next = order[(order.indexOf(cur) + 1) % order.length];
    if (!engClick('#plane-row [data-plane="' + next + '"]')) {
      var w = engWin();
      try { if (w && w._applySurfType) w.curPlane = next; } catch (e) {}
    }
    markActive("#planeChips .chip", "data-plane", next);
    setTimeout(syncBrushButtons, 60);
  });

  // --- Gizmo controls (from the engine's CONTROL panel) ---
  [["gizResetBtn", "#greset"], ["gizSnapBtn", "#gsnap"], ["gizFaceBtn", "#gface"],
   ["gizLocalBtn", "#glocal"], ["gizAxsBtn", "#gc-axmode"]].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (!el) return;
    el.addEventListener("click", function () {
      if (!engClick(pair[1])) toast("Gizmo no disponible");
      else if (pair[0] === "gizSnapBtn" || pair[0] === "gizLocalBtn" || pair[0] === "gizAxsBtn") {
        setTimeout(function () {
          var on = engOn(pair[1]);
          el.classList.toggle("active", on);
        }, 60);
      }
    });
  });

  // --- Drawing plane + surface presets ---
  document.querySelectorAll("#planeChips .chip[data-plane]").forEach(function (c) {
    c.addEventListener("click", function () {
      if (engClick('#plane-row [data-plane="' + c.dataset.plane + '"]')) {
        markActive("#planeChips .chip", "data-plane", c.dataset.plane);
      } else toast("Plano no disponible");
    });
  });
  document.querySelectorAll("#surfChips .chip[data-surf]").forEach(function (c) {
    c.addEventListener("click", function () {
      var w = engWin();
      var ok = false;
      try {
        if (w && typeof w._applySurfType === "function") { w._applySurfType(c.dataset.surf); ok = true; }
      } catch (e) {}
      if (!ok && !engClick('[data-surf="' + c.dataset.surf + '"]')) { toast("Superficie no disponible"); return; }
      markActive("#surfChips .chip", "data-surf", c.dataset.surf);
    });
  });

  function currentName() {
    var p = projects.find(function (x) { return x.id === currentId; });
    return p ? p.name : "feathcraft";
  }

  function waitForEngineReady(timeoutMs) {
    if (engineReady) return Promise.resolve(true);
    return new Promise(function (resolve) {
      var start = Date.now();
      var iv = setInterval(function () {
        if (engineReady) { clearInterval(iv); resolve(true); return; }
        if (Date.now() - start > (timeoutMs || 8000)) { clearInterval(iv); resolve(false); }
      }, 100);
    });
  }

  function saveCurrent(silent, opts) {
    if (!currentId) return Promise.resolve();
    var wait = (opts && opts.waitForReady) ? waitForEngineReady(opts.waitMs || 8000) : Promise.resolve(engineReady);
    return wait.then(function (ready) {
      if (!ready) {
        if (!silent) toast("El motor aún está cargando");
        return;
      }
      var sdk = frame.contentWindow && frame.contentWindow.SketchbookSDK;
      var saveFn = sdk && typeof sdk.saveProject === "function"
        ? sdk.saveProject()
        : (sdk && typeof sdk.saveProjectAs === "function" ? sdk.saveProjectAs(currentName()) : null);
      if (saveFn && typeof saveFn.then === "function") {
        return saveFn.then(function (res) {
          var p = projects.find(function (x) { return x.id === currentId; });
          var data = res && res.data ? res.data : (res && res.result && res.result.data ? res.result.data : null);
          var hasScene = data && typeof data === "object" && (Array.isArray(data.pages) || Array.isArray(data.strokes) || data.version);
          if (p && hasScene) {
            p.data = data;
            p.updatedAt = Date.now();
            return saveProjectRecord(p).then(function () {
              if (!silent) toast("Guardado");
            });
          }
          if (!silent) toast("Error al guardar");
          console.warn("saveCurrent: invalid scene data", data);
        });
      }
      if (!silent) toast("Error al guardar");
    }).catch(function (e) {
      console.error("saveCurrent", e);
      if (!silent) toast("Error al guardar");
    });
  }

  // Per-project autosave (managed mode disables the engine's shared sk3d_auto).
  setInterval(function () {
    if (!currentId) return;
    var editor = document.getElementById("editor");
    if (editor && !editor.classList.contains("hidden")) saveCurrent(true);
  }, 30000);

  function flushCurrentSave() {
    if (!currentId) return;
    var editor = document.getElementById("editor");
    if (editor && !editor.classList.contains("hidden")) saveCurrent(true);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flushCurrentSave();
  });
  window.addEventListener("pagehide", flushCurrentSave);
  window.addEventListener("beforeunload", flushCurrentSave);

  document.getElementById("backBtn").addEventListener("click", function () {
    var leavingId = currentId;
    if (leavingId) {
      // Save before tearing down the engine iframe.
      saveCurrent(true).catch(function () {}).then(function () {
        if (currentId === leavingId) showDesktop();
      });
    } else {
      showDesktop();
    }
  });

  var editorTitleEl = document.getElementById("editorTitle");
  if (editorTitleEl) {
    editorTitleEl.addEventListener("click", function () {
      if (currentId) renameProject(currentId);
    });
    editorTitleEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (currentId) renameProject(currentId); }
    });
  }

  // ---------- library events ----------
  document.getElementById("newFab").addEventListener("click", newProject);
  document.getElementById("emptyNew").addEventListener("click", newProject);
  document.getElementById("emptyImport").addEventListener("click", function () { document.getElementById("importInput").click(); });

  document.getElementById("searchInput").addEventListener("input", function (e) { query = e.target.value; render(); });
  document.getElementById("sortBtn").addEventListener("click", function () {
    sort = sort === "date" ? "name" : "date"; render();
  });
  document.querySelectorAll("#filterTabs .tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll("#filterTabs .tab").forEach(function (t) { t.classList.remove("active"); });
      tab.classList.add("active");
      filter = tab.dataset.filter;
      render();
    });
  });

    document.getElementById("importInput").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var name = file.name.replace(/\.(sk3d|json)$/i, "") || "Proyecto importado";
        var p = { id: uid(), name: name, updatedAt: Date.now(), data: data, favorite: false, trashed: false };
        projects.unshift(p);
        currentId = p.id;
        document.getElementById("editorTitle").textContent = p.name;
        showEditor();
        startEngine(data);
        saveProjectRecord(p).catch(function (err) { console.error("save imported project", err); });
        render();
      } catch (err) { console.error("import", err); toast("Archivo inválido"); }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  function renderSettings() {
    var body = document.getElementById("sheetBody");
    var title = document.getElementById("sheetTitle");
    if (title) title.textContent = t("settings");
    if (!body) return;
    body.innerHTML = "";
    // Theme
    var thSec = document.createElement("div");
    thSec.className = "sheet-section";
    var thLbl = document.createElement("div");
    thLbl.className = "sheet-section-label";
    thLbl.textContent = t("theme");
    thSec.appendChild(thLbl);
    var thRow = document.createElement("div");
    thRow.className = "sheet-row";
    ["light", "dark"].forEach(function (m) {
      var btn = document.createElement("button");
      btn.className = "sheet-btn" + (currentTheme() === m ? " active" : "");
      btn.textContent = m === "light" ? t("light") : t("dark");
      btn.addEventListener("click", function () {
        applyTheme(m);
        renderSettings();
        toast(t("saved"));
      });
      thRow.appendChild(btn);
    });
    thSec.appendChild(thRow);
    body.appendChild(thSec);
    // Language
    var lgSec = document.createElement("div");
    lgSec.className = "sheet-section";
    var lgLbl = document.createElement("div");
    lgLbl.className = "sheet-section-label";
    lgLbl.textContent = t("language");
    lgSec.appendChild(lgLbl);
    var lgRow = document.createElement("div");
    lgRow.className = "sheet-row";
    ["es", "en"].forEach(function (l) {
      var btn = document.createElement("button");
      btn.className = "sheet-btn" + (currentLang() === l ? " active" : "");
      btn.textContent = l === "es" ? t("spanish") : t("english");
      btn.addEventListener("click", function () {
        setSetting("language", l);
        applyLang();
        renderSettings();
        toast(t("saved"));
      });
      lgRow.appendChild(btn);
    });
    lgSec.appendChild(lgRow);
    body.appendChild(lgSec);
    // About
    var abSec = document.createElement("div");
    abSec.className = "sheet-section";
    var abLbl = document.createElement("div");
    abLbl.className = "sheet-section-label";
    abLbl.textContent = t("about");
    abSec.appendChild(abLbl);
    var abTxt = document.createElement("div");
    abTxt.className = "sheet-info";
    abTxt.textContent = t("aboutText");
    abSec.appendChild(abTxt);
    body.appendChild(abSec);
    // Clear all
    var clBtn = document.createElement("button");
    clBtn.className = "sheet-btn danger";
    clBtn.textContent = t("clearAll");
    clBtn.addEventListener("click", function () {
      if (confirm(t("clearConfirm"))) { projects = []; saveProjects(); render(); closeSheet(); }
    });
    body.appendChild(clBtn);
  }
  document.getElementById("settingsBtn").addEventListener("click", function () {
    document.getElementById("sheetTitle").textContent = t("settings");
    document.getElementById("sheetBody").innerHTML = "";
    renderSettings();
    document.getElementById("sheetBackdrop").classList.remove("hidden");
  });

  // ---------- init ----------
  loadSettings().then(function () {
    // re-apply persisted theme/language once Rust settings are in
    applyTheme(currentTheme());
    applyLang();
    render();
  });
})();
