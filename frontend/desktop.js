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
      clearConfirm: "Toca de nuevo para confirmar", saved: "Guardado",
      theme: "Tema", light: "Claro", dark: "Oscuro",
      rightHand: "Interfaz para diestros", on: "Activado", off: "Desactivado",
      language: "Idioma", spanish: "Español", english: "English",
      aboutText: "feathcraft · Editor 3D\nMotor de modelado y bocetado 3D profesional.",
      info: "Información",
      strokesCleared: "Lienzo limpiado",
      confirmClearStrokes: "¿Confirmar? Toca de nuevo",
    },
    en: {
      all: "All", recent: "Recent", favorites: "Favorites", trash: "Trash",
      empty: "No projects here.", emptyTrash: "Trash is empty.",
      newProject: "New project", import: "Import", search: "Search projects…",
      settings: "Settings", about: "About feathcraft", clearAll: "Clear all",
      clearConfirm: "Tap again to confirm", saved: "Saved",
      theme: "Theme", light: "Light", dark: "Dark",
      rightHand: "Right-hand interface", on: "On", off: "Off",
      language: "Language", spanish: "Español", english: "English",
      aboutText: "feathcraft · 3D Editor\nProfessional 3D modeling and sketch engine.",
      info: "Info",
      strokesCleared: "Canvas cleared",
      confirmClearStrokes: "Confirm? Tap again",
    },
  };
  function currentLang() { return getSetting("language", "es"); }
  function t(key) {
    var l = currentLang();
    return (I18N[l] && I18N[l][key]) || (I18N.es && I18N.es[key]) || key;
  }
  function setText(id, txt) {
    var el = document.getElementById(id);
    if (el) el.textContent = txt;
  }
  function applyLang() {
    var en = currentLang() === "en";
    // filter tabs
    document.querySelectorAll("#filterTabs .tab").forEach(function (tab) {
      var f = tab.dataset.filter;
      var map = { all: "all", recent: "recent", favorites: "favorites", trash: "trash" };
      if (map[f]) tab.textContent = t(f === "recent" ? "recent" : f);
    });
    // gallery & editor labels
    setText("galleryTitle", en ? "Gallery" : "Galería");
    setText("backBtnLabel", en ? "Gallery" : "Galería");
    setText("galleryDonateLbl", en ? "Donate" : "Donar");
    var gdBtn = document.getElementById("galleryDonateBtn");
    if (gdBtn) gdBtn.title = en ? "Support on Ko-fi" : "Apoyar en Ko-fi";
    setText("galleryImportBtn", en ? "Open file" : "Abrir archivo");
    setText("galleryBackupBtn", en ? "Backup" : "Respaldar");
    var gn = document.getElementById("galleryNewBtn");
    if (gn) { var sp = gn.querySelector("span"); if (sp) sp.textContent = en ? "New" : "Nuevo"; }
    setText("saveBtn", en ? "Save" : "Guardar");
    setText("actionsPopTitle", en ? "Actions" : "Acciones");
    setText("actTabPrefs", en ? "Prefs" : "Prefs");
    setText("actTabCanvas", en ? "Canvas" : "Lienzo");
    setText("actTabShare", en ? "Share" : "Compartir");
    setText("actSaveLabel", en ? "Save to gallery" : "Guardar en galería");
    setText("actSaveSk3dLabel", en ? "Save file" : "Guardar archivo");
    setText("actSaveJsonLabel", en ? "Save as JSON" : "Guardar como JSON");
    setText("actOpenFileLabel", en ? "Open file…" : "Abrir archivo…");
    setText("exportPngLabel", en ? "Export image" : "Exportar imagen");
    setText("exportGlbLabel", en ? "Export 3D model" : "Exportar modelo 3D");
    setText("exportObjLabel", en ? "Export mesh" : "Exportar malla");
    setText("exportUsdLabel", en ? "Export Apple scene" : "Exportar escena Apple");
    setText("filePopTitle", en ? "File & Save" : "Archivo y Guardado");
    setText("fileSecSave", en ? "Project" : "Proyecto");
    setText("fileSecExport", en ? "Export" : "Exportar");
    setText("fmSaveLbl", en ? "Save to gallery" : "Guardar en galería");
    setText("fmSaveSk3dLbl", en ? "Save file" : "Guardar archivo");
    setText("fmSaveJsonLbl", en ? "Save as JSON" : "Guardar como JSON");
    setText("fmOpenFileLbl", en ? "Open file…" : "Abrir archivo…");
    setText("fmExportPngLbl", en ? "Export image" : "Exportar imagen");
    setText("fmExportGlbLbl", en ? "Export 3D model" : "Exportar modelo 3D");
    setText("fmExportObjLbl", en ? "Export mesh" : "Exportar malla");
    setText("fmExportUsdLbl", en ? "Export Apple scene" : "Exportar escena Apple");
    setText("prefLightLabel", en ? "Light interface" : "Interfaz clara");
    setText("prefRightHandLabel", en ? "Right-hand interface" : "Interfaz para diestros");
    setText("actPerspLabel", en ? "Orthographic view" : "Vista ortogonal");
    setText("actAxisLabel", en ? "Show axes" : "Mostrar ejes");
    setText("actPanelsLabel", en ? "Engine panels" : "Paneles del motor");
    setText("viewPopTitle", en ? "Camera & Axes" : "Cámara y Ejes");
    setText("viewPerspLabel", en ? "Orthographic view" : "Vista ortogonal");
    setText("viewAxisLabel", en ? "Show axes" : "Mostrar ejes");
    setText("viewPanelsLabel", en ? "Side panels" : "Paneles laterales");
    setText("prefLangLabel", t("language"));
    setText("prefResetViewLabel", en ? "Reset camera" : "Restablecer cámara");

    // Settings popover labels
    var sBtn = document.getElementById("editorSettingsBtn");
    if (sBtn) sBtn.title = t("settings");
    setText("settingsPopTitle", t("settings"));
    setText("setSecUi", en ? "Interface" : "Interfaz");
    setText("setLightLbl", en ? "Light interface" : "Interfaz clara");
    setText("setRightHandLbl", en ? "Right-hand interface" : "Interfaz para diestros");
    setText("setPanelsLbl", en ? "3D side panels" : "Paneles laterales 3D");
    setText("setLangLbl", t("language"));
    setText("setSecScene", en ? "Canvas & 3D Guides" : "Lienzo y Guías 3D");
    setText("setBgLbl", en ? "Canvas background" : "Fondo del lienzo");
    setText("setSurfLbl", en ? "Drawing surface" : "Superficie de dibujo");
    setText("setGridLbl", en ? "World grid" : "Cuadrícula del mundo");
    setText("setAxisLbl", en ? "XYZ axes" : "Ejes XYZ");
    setText("setPerspLbl", en ? "Orthographic view" : "Vista ortogonal");
    setText("setDepthLbl", en ? "Depth cues" : "Guías de profundidad");
    setText("setDepthOpLbl", en ? "Plane opacity" : "Opacidad del plano");
    setText("setSurfGridLbl", en ? "Surface grid" : "Rejilla de superficie");
    setText("setSecInput", en ? "Input & Gestures" : "Entrada y Gestos");
    setText("setStylusLbl", en ? "Stylus-only draw" : "Modo solo lápiz (Stylus)");
    setText("setGestLbl", en ? "2-finger gesture" : "Gesto de 2 dedos");
    setText("setGestOrbit", en ? "Orbit" : "Órbita");
    setText("setGestPan", en ? "Pan" : "Paneo");
    setText("setSecBrush", en ? "Brush & Export" : "Pincel y Exportación");
    setText("setFlatLbl", en ? "Flat brush" : "Pincel plano");
    setText("setSmoothLbl", en ? "Stroke smoothing" : "Suavizado de trazo");
    setText("setVelLbl", en ? "Velocity taper" : "Grosor por velocidad");
    setText("setScaleLbl", en ? "Export scale" : "Escala de exportación");
    setText("setSecFiles", en ? "Save & Files" : "Guardado y Archivos");
    setText("setSaveLbl", en ? "Save to gallery" : "Guardar en galería");
    setText("setSaveSk3dLbl", en ? "Save file" : "Guardar archivo");
    setText("setSaveJsonLbl", en ? "Save as JSON" : "Guardar como JSON");
    setText("setOpenFileLbl", en ? "Open file…" : "Abrir archivo…");
    setText("setSecSceneActions", en ? "Scene" : "Escena");
    setText("setResetViewLbl", en ? "Reset camera" : "Restablecer cámara");
    setText("setSecSupport", en ? "Support" : "Apoyo");
    setText("setDonateLbl", en ? "Donate on Ko-fi" : "Donar en Ko-fi");
    var clrBtn = document.getElementById("setClearBtn");
    if (!clrBtn || !clrBtn.dataset.confirming) {
      setText("setClearLbl", en ? "Clear canvas strokes" : "Limpiar trazos del lienzo");
    }

    ["prefLangEs", "setLangEs"].forEach(function (id) {
      var b = document.getElementById(id); if (b) b.classList.toggle("active", !en);
    });
    ["prefLangEn", "setLangEn"].forEach(function (id) {
      var b = document.getElementById(id); if (b) b.classList.toggle("active", en);
    });
    // search placeholder
    var si = document.getElementById("searchInput");
    if (si) si.placeholder = t("search");
    // new project buttons
    var nf = document.getElementById("newFab");
    if (nf) nf.title = t("newProject");
    var enBtn = document.getElementById("emptyNew");
    if (enBtn) enBtn.textContent = t("newProject");
    var ei = document.getElementById("emptyImport");
    if (ei) ei.textContent = t("import");
  }

  // ---------- theme & Procreate layout prefs ----------
  function currentTheme() { return getSetting("theme", "light"); }
  function applyTheme(mode) {
    try {
      if (mode === "dark") {
        document.documentElement.setAttribute("data-theme", "dark");
        if (frame.contentDocument && frame.contentDocument.documentElement)
          frame.contentDocument.documentElement.setAttribute("data-theme", "dark");
      } else {
        document.documentElement.removeAttribute("data-theme");
        if (frame.contentDocument && frame.contentDocument.documentElement)
          frame.contentDocument.documentElement.removeAttribute("data-theme");
      }
    } catch (e) {}
    ["prefLightSwitch", "setLightSwitch"].forEach(function (id) {
      var sw = document.getElementById(id);
      if (sw) sw.checked = mode !== "dark";
    });
    setSetting("theme", mode);
    try { localStorage.setItem("sk3d_theme", mode); } catch (e) {}
  }

  function isRightHand() { return getSetting("rightHand", "true") !== "false"; }
  function applyRightHand(on) {
    var body = document.getElementById("editorBody");
    if (body) body.classList.toggle("right-hand", !!on);
    ["prefRightHandSwitch", "setRightHandSwitch"].forEach(function (id) {
      var sw = document.getElementById(id);
      if (sw) sw.checked = !!on;
    });
    try {
      var d = engDoc();
      if (d && d.body) d.body.classList.toggle("rside", !!on);
    } catch (e) {}
    setSetting("rightHand", on ? "true" : "false");
  }

  // Tauri v2 always injects window.__TAURI_INTERNALS__ (no npm package needed).
  // @tauri-apps/api (window.__TAURI__) is only present if bundled, so prefer
  // the low-level internals and wrap them to the { invoke } shape we use.
  var __TAURI_INTERNALS__ = (typeof window !== "undefined") ? window.__TAURI_INTERNALS__ : null;
  var TAURI = null;
  var TAURI_RAW_INVOKE = null;
  if (__TAURI_INTERNALS__ && typeof __TAURI_INTERNALS__.invoke === "function") {
    TAURI = { invoke: function (cmd, args) { return __TAURI_INTERNALS__.invoke(cmd, args || {}); } };
    // Full invoke (with headers/raw body) needed by the fs plugin write_file.
    TAURI_RAW_INVOKE = function (cmd, args, options) { return __TAURI_INTERNALS__.invoke(cmd, args || {}, options); };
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
  var filter = "all";
  var query = "";
  var sort = "date"; // or 'name'
  var currentId = null;
  var pendingCmds = {}; // id -> {resolve, reject, timer}
  var cmdSeq = 1;
  var engineReady = false;
  var isLoadingProject = false;
  var pendingSavePromise = Promise.resolve();
  var autosaveTimer = null;
  var activeTool = "draw"; // "draw" | "erase"

  // ---------- storage (Tauri FS or IndexedDB + legacy migration) ----------
  var IDB_NAME = "feathcraft_db";
  var IDB_STORE = "projects";
  var _projDbPromise = null;
  var _storageQueue = Promise.resolve();

  function enqueueStorage(task) {
    var next = _storageQueue.catch(function () {}).then(task);
    _storageQueue = next.catch(function () {});
    return next;
  }

  function openProjectDb() {
    if (_projDbPromise) return _projDbPromise;
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    _projDbPromise = new Promise(function (resolve) {
      try {
        var req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: "id" });
          }
        };
        req.onsuccess = function (e) { resolve(e.target.result); };
        req.onerror = function () { resolve(null); };
      } catch (err) { resolve(null); }
    });
    return _projDbPromise;
  }

  function idbGetAllProjects() {
    return openProjectDb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, "readonly");
          var req = tx.objectStore(IDB_STORE).getAll();
          req.onsuccess = function (e) { resolve(e.target.result || []); };
          req.onerror = function () { resolve(null); };
        } catch (err) { resolve(null); }
      });
    });
  }

  function idbGetProject(id) {
    return openProjectDb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, "readonly");
          var req = tx.objectStore(IDB_STORE).get(id);
          req.onsuccess = function (e) { resolve(e.target.result || null); };
          req.onerror = function () { resolve(null); };
        } catch (err) { resolve(null); }
      });
    });
  }

  function idbPutProject(rec) {
    return enqueueStorage(function () {
      return openProjectDb().then(function (db) {
        if (!db) return false;
        return new Promise(function (resolve, reject) {
          try {
            var tx = db.transaction(IDB_STORE, "readwrite");
            tx.objectStore(IDB_STORE).put(rec);
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function (e) { reject((e && e.target && e.target.error) || new Error("IDB put failed")); };
            tx.onabort = function (e) { reject((e && e.target && e.target.error) || new Error("IDB put aborted")); };
          } catch (err) { reject(err); }
        });
      });
    });
  }

  function idbSyncProjects(list) {
    return enqueueStorage(function () {
      return openProjectDb().then(function (db) {
        if (!db) return false;
        return new Promise(function (resolve, reject) {
          try {
            var tx = db.transaction(IDB_STORE, "readwrite");
            var store = tx.objectStore(IDB_STORE);
            store.clear();
            list.forEach(function (p) { store.put(_projectPayload(p)); });
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function (e) { reject((e && e.target && e.target.error) || new Error("IDB sync failed")); };
            tx.onabort = function (e) { reject((e && e.target && e.target.error) || new Error("IDB sync aborted")); };
          } catch (err) { reject(err); }
        });
      });
    });
  }

  function saveLocalMirror(list) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      try { localStorage.removeItem(STORE_KEY); } catch (e2) {}
      return false;
    }
  }

  function hasMeaningfulScene(data) {
    if (!data || typeof data !== "object") return false;
    if (Array.isArray(data.strokes) && data.strokes.length > 0) return true;
    if (Array.isArray(data.pages) && data.pages.some(function (pg) { return pg && Array.isArray(pg.strokes) && pg.strokes.length > 0; })) return true;
    return false;
  }

  function readLegacySketch3dAuto() {
    try {
      if (localStorage.getItem("feathcraft_migrated_sk3d") === "1") return Promise.resolve(null);
    } catch (e) { return Promise.resolve(null); }

    return new Promise(function (resolve) {
      if (typeof indexedDB === "undefined") {
        try {
          var rawLs = localStorage.getItem("sk3d_auto");
          resolve(rawLs ? JSON.parse(rawLs) : null);
        } catch (e) { resolve(null); }
        return;
      }
      try {
        var req = indexedDB.open("sketch3d", 1);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains("autosave")) db.createObjectStore("autosave");
        };
        req.onsuccess = function (e) {
          var db = e.target.result;
          try {
            if (!db.objectStoreNames.contains("autosave")) {
              db.close();
              resolve(null);
              return;
            }
            var tx = db.transaction("autosave", "readonly");
            var getReq = tx.objectStore("autosave").get("sk3d_auto");
            getReq.onsuccess = function (ev) {
              var raw = ev.target.result;
              try { db.close(); } catch (cErr) {}
              if (!raw) {
                try { raw = localStorage.getItem("sk3d_auto"); } catch (lsErr) {}
              }
              try { resolve(raw ? JSON.parse(raw) : null); } catch (pErr) { resolve(null); }
            };
            getReq.onerror = function () {
              try { db.close(); } catch (cErr) {}
              resolve(null);
            };
          } catch (txErr) {
            try { db.close(); } catch (cErr) {}
            resolve(null);
          }
        };
        req.onerror = function () {
          try {
            var rawLs2 = localStorage.getItem("sk3d_auto");
            resolve(rawLs2 ? JSON.parse(rawLs2) : null);
          } catch (e2) { resolve(null); }
        };
      } catch (err) { resolve(null); }
    });
  }

  function loadProjects() {
    if (TAURI) {
      return TAURI.invoke("list_projects").then(function (metas) {
        var list = (metas || []).map(function (m) {
          return { id: m.id, name: m.name, updatedAt: m.updatedAt, favorite: m.favorite, trashed: m.trashed, data: null, thumb: m.thumb || null };
        });
        knownProjectIds = new Set(list.map(function (p) { return p.id; }));
        return list;
      }).catch(function (e) { console.error("list_projects", e); return []; });
    }
    return Promise.all([idbGetAllProjects(), readLegacySketch3dAuto()]).then(function (results) {
      var idbList = results[0];
      var legacyAuto = results[1];
      var lsList = [];
      try {
        var raw = localStorage.getItem(STORE_KEY);
        lsList = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(lsList)) lsList = [];
      } catch (e) { lsList = []; }

      var merged = Array.isArray(idbList) ? idbList.slice() : [];
      var seen = {};
      merged.forEach(function (p) { if (p && p.id) seen[p.id] = true; });
      var needsSync = false;

      lsList.forEach(function (p) {
        if (p && p.id && !seen[p.id]) {
          seen[p.id] = true;
          merged.push(p);
          needsSync = true;
        }
      });

      if (hasMeaningfulScene(legacyAuto)) {
        merged.unshift({
          id: uid(),
          name: currentLang() === "en" ? "Recovered sketch" : "Boceto recuperado",
          updatedAt: legacyAuto.updatedAt || Date.now(),
          data: legacyAuto,
          thumb: legacyAuto.thumb || null,
          favorite: false,
          trashed: false
        });
        needsSync = true;
      }
      try { localStorage.setItem("feathcraft_migrated_sk3d", "1"); } catch (e) {}

      knownProjectIds = new Set(merged.map(function (p) { return p.id; }));
      if (needsSync || (!idbList && lsList.length)) {
        idbSyncProjects(merged).then(function (ok) {
          if (ok) { try { localStorage.removeItem(STORE_KEY); } catch (e) {} }
        }).catch(function () {});
      }
      return merged;
    });
  }

  function _projectPayload(p) {
    var thumb = p.thumb || (p.data && p.data.thumb) || null;
    return {
      id: p.id, name: p.name, updatedAt: p.updatedAt,
      data: p.data == null ? null : p.data,
      thumb: thumb,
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
    var rec = _projectPayload(p);
    return idbPutProject(rec).then(function (ok) {
      if (!ok) {
        if (!saveLocalMirror(projects)) throw new Error("Storage quota exceeded");
      }
    });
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
    return idbSyncProjects(projects).then(function (ok) {
      if (!ok) {
        if (!saveLocalMirror(projects)) throw new Error("Storage quota exceeded");
      }
    });
  }

  function resolveProjectData(p) {
    if (!p) return Promise.resolve({});
    if (currentId === p.id && engineReady) {
      var sdk = frame.contentWindow && frame.contentWindow.SketchbookSDK;
      if (sdk && typeof sdk.saveProject === "function") {
        return Promise.resolve(sdk.saveProject()).then(function (res) {
          var live = res && res.data ? res.data : (res && res.result && res.result.data ? res.result.data : null);
          if (live && typeof live === "object") {
            p.data = live;
            return live;
          }
          return p.data || {};
        }).catch(function () { return p.data || {}; });
      }
    }
    if (p.data != null && typeof p.data === "object") return Promise.resolve(p.data);
    if (TAURI) {
      return TAURI.invoke("read_project", { id: p.id }).then(function (full) {
        if (full && full.data != null) {
          p.data = full.data;
          if (!p.thumb && full.data.thumb) p.thumb = full.data.thumb;
        }
        return p.data || {};
      }).catch(function () { return {}; });
    }
    return idbGetProject(p.id).then(function (rec) {
      if (rec && rec.data != null) {
        p.data = rec.data;
        if (!p.thumb && (rec.thumb || (rec.data && rec.data.thumb))) p.thumb = rec.thumb || rec.data.thumb;
      }
      return p.data || {};
    });
  }

  function uid() { return "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  loadProjects().then(function (list) {
    projects = list || [];
    render();
    // Pre-warm the 3D engine quietly in the background so opening/creating is instant
    setTimeout(function () {
      if (engineBootState === "idle") ensureEngineBooted().catch(function () {});
    }, 150);
  });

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
      var rawThumb = p.thumb || (p.data && p.data.thumb) || "";
      var safeThumb = /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(rawThumb) ? rawThumb : "";
      var thumbHtml = safeThumb
        ? '<img class="card-thumb-img" src="' + safeThumb + '" alt="" loading="lazy" />'
        : '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>';
      card.innerHTML =
        '<div class="card-thumb">' + thumbHtml + "</div>" +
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
    var en = currentLang() === "en";
    var items = [];
    if (p.trashed) {
      items.push({ label: en ? "Restore" : "Restaurar", onClick: function () { p.trashed = false; saveProjects(); render(); } });
      items.push({ label: en ? "Delete permanently" : "Eliminar permanentemente", danger: true, onClick: function () {
        projects = projects.filter(function (x) { return x.id !== id; }); saveProjects(); render();
      } });
    } else {
      items.push({ label: en ? "Open" : "Abrir", onClick: function () { openProject(id); } });
      items.push({ label: en ? "Download file (.sk3d)" : "Descargar archivo (.sk3d)", onClick: function () { downloadProjectAsFile(id, ".sk3d"); } });
      items.push({ label: en ? "Export JSON (.json)" : "Exportar JSON (.json)", onClick: function () { downloadProjectAsFile(id, ".json"); } });
      items.push({ label: en ? "Duplicate" : "Duplicar", onClick: function () { duplicateProject(id); } });
      items.push({ label: en ? "Rename" : "Renombrar", onClick: function () { renameProject(id); } });
      items.push({ label: p.favorite ? (en ? "Remove favorite" : "Quitar de favoritos") : (en ? "Favorite" : "Favorito"), onClick: function () {
        p.favorite = !p.favorite; saveProjects(); render();
      } });
      items.push({ label: en ? "Move to trash" : "Mover a papelera", danger: true, onClick: function () {
        p.trashed = true; saveProjects(); render();
      } });
    }
    openSheet(p.name, items);
  }

  function promptProjectName(title, initial, confirmLabel, onConfirm, placeholder) {
    sheetTitle.textContent = title;
    sheetBody.innerHTML = "";
    var input = document.createElement("input");
    input.className = "sheet-input";
    input.value = initial || "";
    input.placeholder = placeholder || "Nombre del proyecto";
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

  // ---------- editor / engine bridge (warm engine + strict token isolation) ----------
  var engineBootState = "idle"; // "idle" | "booting" | "ready"
  var engineBootPromise = null;
  var engineLoadToken = 0;
  var bridgeReadyCallbacks = [];

  function flushBridgeWaiters() {
    var cbs = bridgeReadyCallbacks.splice(0);
    for (var i = 0; i < cbs.length; i++) {
      try { cbs[i](); } catch (e) {}
    }
  }

  function cloneSceneData(data) {
    if (!data || typeof data !== "object") return {};
    try { return JSON.parse(JSON.stringify(data)); } catch (e) { return {}; }
  }

  function resetEngineToBlank() {
    try {
      var w = frame.contentWindow;
      if (w && w.SketchbookSDK && typeof w.SketchbookSDK.loadProject === "function") {
        w.SketchbookSDK.loadProject({});
      } else if (w && typeof w.clearAll === "function") {
        w.clearAll();
      }
    } catch (e) {}
  }

  function ensureEngineBooted() {
    try {
      if (
        engineBootState === "ready" &&
        frame.contentWindow &&
        frame.contentWindow.SketchbookSDK &&
        typeof frame.contentWindow.SketchbookSDK.loadProject === "function"
      ) {
        return Promise.resolve();
      }
    } catch (e) {}

    if (engineBootState === "booting" && engineBootPromise) {
      return engineBootPromise;
    }

    engineBootState = "booting";
    engineBootPromise = new Promise(function (resolve, reject) {
      var iv = null;
      var resolved = false;

      function finishOk() {
        if (resolved) return;
        resolved = true;
        if (iv) { clearInterval(iv); iv = null; }
        engineBootState = "ready";
        try {
          injectHide();
          injectReskin();
          applyTheme(currentTheme());
          applyRightHand(isRightHand());
          var fw = frame.contentWindow;
          if (fw && !fw.__feathcraftSaveBound) {
            fw.__feathcraftSaveBound = true;
            fw.addEventListener("keydown", function (ev) {
              if ((ev.ctrlKey || ev.metaKey) && String(ev.key || "").toLowerCase() === "s") {
                ev.preventDefault();
                if (currentId) saveCurrent(false, { waitForReady: true, waitMs: 8000 });
              }
            });
          }
        } catch (e) {}
        flushBridgeWaiters();
        resolve();
      }

      function checkSdk() {
        try {
          return !!(
            frame.contentWindow &&
            frame.contentWindow.SketchbookSDK &&
            typeof frame.contentWindow.SketchbookSDK.loadProject === "function"
          );
        } catch (e) { return false; }
      }

      bridgeReadyCallbacks.push(function () {
        if (!resolved && checkSdk()) finishOk();
      });

      frame.onload = function () {
        injectHide();
        injectReskin();
        applyTheme(currentTheme());
        applyRightHand(isRightHand());
        if (checkSdk()) { finishOk(); return; }
        var tries = 0;
        if (iv) clearInterval(iv);
        iv = setInterval(function () {
          tries++;
          if (checkSdk()) { finishOk(); return; }
          if (tries > 600) { // ~15s
            clearInterval(iv);
            iv = null;
            engineBootState = "idle";
            engineBootPromise = null;
            reject(new Error("Motor no disponible"));
          }
        }, 25);
      };

      // managed=1 tells the engine the host shell owns project persistence,
      // so it must not show its own restore modal or autosave into sk3d_auto.
      frame.src = "/engine/?managed=1";
    });

    return engineBootPromise;
  }

  function showEditor() {
    document.getElementById("desktop").classList.add("hidden");
    document.getElementById("editor").classList.remove("hidden");
    try {
      var w = frame.contentWindow;
      if (w && typeof w._syncRenderer === "function") w._syncRenderer();
      if (w && typeof w.updateLayoutMode === "function") w.updateLayoutMode();
      if (w && typeof w.markDirty === "function") w.markDirty();
    } catch (e) {}
  }

  function showDesktop() {
    clearTimeout(autosaveTimer);
    engineLoadToken++;
    engineReady = false;
    currentId = null;
    isLoadingProject = false;
    closePopovers(null);
    document.getElementById("editor").classList.add("hidden");
    document.getElementById("desktop").classList.remove("hidden");
    // Clear the canvas immediately while keeping the WebGL engine warm for instant next open
    resetEngineToBlank();
    render();
  }

  function openProject(id) {
    var p = projects.find(function (x) { return x.id === id; });
    if (!p) return;
    clearTimeout(autosaveTimer);
    pendingSavePromise.catch(function () {}).then(function () {
      var proj = projects.find(function (x) { return x.id === id; });
      if (!proj) return;
      currentId = id;
      document.getElementById("editorTitle").textContent = proj.name;
      showEditor();
      if (proj.data != null && typeof proj.data === "object") {
        startEngine(proj.data);
        return;
      }
      resolveProjectData(proj).then(function (sceneData) {
        if (currentId !== id) return;
        startEngine(sceneData || {});
      }).catch(function () {
        if (currentId === id) startEngine({});
      });
    });
  }

  function createProjectWithName(name) {
    clearTimeout(autosaveTimer);
    pendingSavePromise.catch(function () {}).then(function () {
      var p = { id: uid(), name: name || "Sin título", updatedAt: Date.now(), data: {}, favorite: false, trashed: false };
      projects.unshift(p);
      currentId = p.id;
      document.getElementById("editorTitle").textContent = p.name;
      showEditor();
      startEngine({});
      saveProjectRecord(p).catch(function (e) { console.error("save new project", e); });
      render();
    });
  }

  function newProject() {
    promptProjectName("Nuevo proyecto", "", "Crear", function (name) {
      createProjectWithName(name);
    });
  }

  function startEngine(sceneData) {
    var myToken = ++engineLoadToken;
    var payload = cloneSceneData(sceneData);
    engineReady = false;
    isLoadingProject = true;

    // Only show loading spinner if the engine is not yet warm
    if (engineBootState !== "ready") {
      document.getElementById("engineLoading").classList.remove("hidden");
    } else {
      hideSpinner();
    }

    ensureEngineBooted().then(function () {
      if (myToken !== engineLoadToken) return;

      injectHide();
      injectReskin();
      applyTheme(currentTheme());
      applyRightHand(isRightHand());
      setWhiteBg();
      applySavedEnginePrefs();

      var w = frame.contentWindow;
      if (w && typeof w._syncRenderer === "function") w._syncRenderer();
      if (w && typeof w.updateLayoutMode === "function") w.updateLayoutMode();

      var sdk = w && w.SketchbookSDK;
      var loadP = (sdk && typeof sdk.loadProject === "function")
        ? Promise.resolve(sdk.loadProject(payload))
        : Promise.resolve();

      return loadP.then(function () {
        if (myToken !== engineLoadToken) return;
        isLoadingProject = false;
        engineReady = true;
        hideSpinner();
        refreshHistoryState();
        syncPanelsBtn();
        syncCameraButtons();
        syncBrushButtons();
        syncLayerUI();
        syncSettingsPop();
        if (w && typeof w.markDirty === "function") w.markDirty();
      });
    }).catch(function (err) {
      if (myToken !== engineLoadToken) return;
      console.error("startEngine/loadProject failed", err);
      isLoadingProject = false;
      engineReady = true;
      hideSpinner();
      toast("Motor no disponible");
    });
  }

  function hideSpinner() {
    document.getElementById("engineLoading").classList.add("hidden");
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
      if (doc.__tkHideWatching) return;
      doc.__tkHideWatching = true;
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
      var savedBg = getSetting("canvasBg", "");
      var w = engWin();
      if (savedBg && w && typeof w.setBgColor === "function") {
        var key = savedBg === "#f7f5f9" ? "white" : (savedBg === "#1a1a2e" ? "black" : null);
        w.setBgColor(savedBg, key);
        return;
      }
      var doc = frame.contentDocument;
      var ci = doc && doc.getElementById("bgpop-custom");
      if (ci) { ci.value = savedBg || "#ffffff"; ci.dispatchEvent(new Event("input", { bubbles: true })); }
    } catch (e) {}
  }

  function applySavedEnginePrefs() {
    try {
      var w = engWin();
      if (!w) return;
      var savedStylus = getSetting("stylusOnly", "");
      if (savedStylus === "true" || savedStylus === "false") {
        var wantStylus = savedStylus === "true";
        if (typeof w.stylusOnly !== "undefined" && !!w.stylusOnly !== wantStylus) {
          if (!engClick("#bstylus")) {
            w.stylusOnly = wantStylus;
            if (typeof w.updateStylusLabel === "function") w.updateStylusLabel();
          }
        }
      }
      var savedGest = getSetting("twoFingerMode", "");
      if (savedGest === "orbit" || savedGest === "pan") {
        if (typeof w.twoFingerMode !== "undefined" && w.twoFingerMode !== savedGest) {
          if (!engClick("#bgestswap")) {
            w.twoFingerMode = savedGest;
            if (typeof w.updateGestLabel === "function") w.updateGestLabel();
          }
        }
      }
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
    if (msg.type === "ready") {
      flushBridgeWaiters();
      refreshHistoryState();
    } else if (msg.type === "res" && msg.id && pendingCmds[msg.id]) {
      var p = pendingCmds[msg.id];
      clearTimeout(p.timer);
      delete pendingCmds[msg.id];
      if (msg.ok) p.resolve(msg.result);
      else p.reject(new Error(msg.error || "command failed"));
    } else if (msg.type === "evt") {
      handleEngineEvent(msg.event, msg.data);
    }
  });

  function scheduleAutosave() {
    if (!currentId || !engineReady || isLoadingProject) return;
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(function () {
      if (currentId && engineReady && !isLoadingProject) saveCurrent(true);
    }, 1200);
  }

  function mimeForFilename(fname) {
    var ext = (String(fname || "").split(".").pop() || "").toLowerCase();
    var map = {
      png: "image/png",
      glb: "model/gltf-binary",
      gltf: "model/gltf+json",
      obj: "text/plain",
      usda: "model/vnd.usda",
      usd: "model/vnd.usda",
      usdz: "model/vnd.usdz+zip",
      json: "application/json",
      sk3d: "application/json",
      feathcraft: "application/json",
      webm: "video/webm",
    };
    return map[ext] || "application/octet-stream";
  }

  function downloadBlob(fname, blob) {
    if (!blob) return;
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2500);
  }

  // Events forwarded by the engine's rn-transport (EventBus → postMessage).
  function handleEngineEvent(name, data) {
    switch (name) {
      case "projectLoaded":
        refreshHistoryState();
        syncPanelsBtn();
        syncCameraButtons();
        syncBrushButtons();
        syncLayerUI();
        syncSettingsPop();
        applyAssistSettings();
        applyEraserSettings();
        updateSgValues();
        if (data && data.external && currentId && engineReady && !isLoadingProject) {
          saveCurrent(true);
        }
        break;
      case "historyChanged":
        updateHistoryState(data);
        scheduleAutosave();
        break;
      case "strokeAdded":
      case "strokeRemoved":
      case "strokeTransformed":
        scheduleAutosave();
        break;
      case "layerChanged":
        syncLayerUI(data);
        scheduleAutosave();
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
        var fname = fd.name || "export";
        if (!fd.b64) break;
        if (TAURI) {
          saveExportFile(fname, fd.b64).catch(function (e) { console.error("fileExport", e); toast("Error al exportar"); });
        } else {
          try {
            downloadBlob(fname, b64ToBlob(fd.b64, mimeForFilename(fname)));
            toast((currentLang() === "en" ? "Saved: " : "Guardado: ") + fname);
          } catch (e) {
            console.error("fileExport browser", e);
            toast("Error al exportar");
          }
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
    if (tool === "draw" || tool === "erase") {
      if (activeTool !== tool) { activeTool = tool; syncSideBar(); }
    }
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
    var on = engOn("#bpersp.on") || engOn("#nav-persp.on") || engOn("#pb-nav-persp.on");
    if (persp) {
      // engine: #bpersp / #nav-persp carry .on while orthographic view is active
      persp.classList.toggle("is-on", on);
      persp.setAttribute("aria-pressed", on ? "true" : "false");
    }
    var pSw = document.getElementById("actPerspSwitch");
    if (pSw) pSw.checked = !!on;
    var spSw = document.getElementById("setPerspSwitch");
    if (spSw) spSw.checked = !!on;

    var axis = document.getElementById("axisBtn");
    var aon = engOn("#baxis.on") || engOn("#pb-axis.on");
    if (axis) {
      axis.classList.toggle("is-on", aon);
      axis.setAttribute("aria-pressed", aon ? "true" : "false");
    }
    var aSw = document.getElementById("actAxisSwitch");
    if (aSw) aSw.checked = !!aon;
    var saSw = document.getElementById("setAxisSwitch");
    if (saSw) saSw.checked = !!aon;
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
    var szLbl2 = document.getElementById("brushSizeLbl"); if (szLbl2) szLbl2.textContent = sizeVal;
    var opLbl2 = document.getElementById("brushOpacityLbl"); if (opLbl2) opLbl2.textContent = opVal;
    var szRng2 = document.getElementById("brushSizeRange"); if (szRng2 && document.activeElement !== szRng2) szRng2.value = sizeVal;
    var opRng2 = document.getElementById("brushOpacityRange"); if (opRng2 && document.activeElement !== opRng2) opRng2.value = opVal;
    markActive(".sz-chip", "data-sz", sizeVal);
    markActive(".op-chip", "data-op", opVal);
    syncSideBar();
    syncSettingsPop();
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
    if (st.eraserSize != null || st.eraserMode != null) {
      var erLbl = document.getElementById("eraserSizeLbl");
      if (erLbl && st.eraserSize != null) erLbl.textContent = st.eraserSize;
      var erRng = document.getElementById("eraserSizeRange");
      if (erRng && st.eraserSize != null && document.activeElement !== erRng) erRng.value = st.eraserSize;
      var erSC = document.getElementById("eraseStrokeChip");
      if (erSC) erSC.classList.toggle("active", st.eraserMode !== "partial");
      var erPC = document.getElementById("erasePartialChip");
      if (erPC) erPC.classList.toggle("active", st.eraserMode === "partial");
      var erAL = document.getElementById("eraseActiveLayerChip");
      if (erAL && st.eraserActiveLayerOnly != null) erAL.classList.toggle("active", !!st.eraserActiveLayerOnly);
      syncSideBar();
    }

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
    var pSw = document.getElementById("actPerspSwitch");
    if (pSw && st.persp !== undefined && st.persp !== null) pSw.checked = !!st.persp;
    var spSw = document.getElementById("setPerspSwitch");
    if (spSw && st.persp !== undefined && st.persp !== null) spSw.checked = !!st.persp;
    var axis = document.getElementById("axisBtn");
    if (axis && st.axis !== undefined && st.axis !== null) {
      axis.classList.toggle("is-on", !!st.axis);
      axis.setAttribute("aria-pressed", st.axis ? "true" : "false");
    }
    var aSw = document.getElementById("actAxisSwitch");
    if (aSw && st.axis !== undefined && st.axis !== null) aSw.checked = !!st.axis;
    var saSw = document.getElementById("setAxisSwitch");
    if (saSw && st.axis !== undefined && st.axis !== null) saSw.checked = !!st.axis;

    // brush state → popover controls + trigger labels
    if (st.color) {
      var dot = document.getElementById("brushColorDot");
      if (dot) dot.style.background = st.color;
      syncColorPicker(st.color);
    }
    if (st.size !== null && st.size !== undefined) {
      var szLbl = document.getElementById("brushSizeLbl"); if (szLbl) szLbl.textContent = st.size;
      var szRng = document.getElementById("brushSizeRange"); if (szRng && document.activeElement !== szRng) szRng.value = st.size;
      markActive(".sz-chip", "data-sz", st.size);
    }
    if (st.opacity !== null && st.opacity !== undefined) {
      var opLbl = document.getElementById("brushOpacityLbl"); if (opLbl) opLbl.textContent = st.opacity;
      var opRng = document.getElementById("brushOpacityRange"); if (opRng && document.activeElement !== opRng) opRng.value = st.opacity;
      markActive(".op-chip", "data-op", st.opacity);
    }
    syncSideBar();
    if (st.flat !== undefined && st.flat !== null) {
      setChipState("flatChip", !!st.flat);
      var fSw = document.getElementById("setFlatSwitch"); if (fSw) fSw.checked = !!st.flat;
    }
    if (st.smooth !== undefined && st.smooth !== null) {
      setChipState("smoothChip", !!st.smooth);
      var smSw = document.getElementById("setSmoothSwitch"); if (smSw) smSw.checked = !!st.smooth;
    }
    if (st.velocity !== undefined && st.velocity !== null) {
      setChipState("velChip", !!st.velocity);
      var vSw = document.getElementById("setVelSwitch"); if (vSw) vSw.checked = !!st.velocity;
    }
    if (st.texture) syncTextureChips(st.texture);
    if (st.plane) markActive("#planeChips .chip", "data-plane", st.plane);
    if (st.surf) markActive("#surfChips .chip", "data-surf", st.surf);
    if (st.activeLayer !== undefined && st.activeLayer !== null || st.layerVisible) {
      syncLayerUI({ activeLayer: st.activeLayer, layerVisible: st.layerVisible, layerNames: st.layerNames, layerColors: st.layerColors, layerCount: st.layerCount });
    }
    if (st.sideOpen !== undefined && st.sideOpen !== null) {
      var pbtn = document.getElementById("panelsBtn");
      if (pbtn) { pbtn.classList.toggle("is-on", !!st.sideOpen); pbtn.setAttribute("aria-pressed", st.sideOpen ? "true" : "false"); }
      var panSw = document.getElementById("actPanelsSwitch");
      if (panSw) panSw.checked = !!st.sideOpen;
      var sPanSw = document.getElementById("setPanelsSwitch");
      if (sPanSw) sPanSw.checked = !!st.sideOpen;
    }
    var sp = document.getElementById("settingsPop");
    if (sp && !sp.classList.contains("hidden")) syncSettingsPop();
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
      document.querySelectorAll("#colorPop .swatch").forEach(function (s) {
        s.classList.toggle("active", (s.dataset.c || "").toLowerCase() === String(color).toLowerCase());
      });
      var inp = document.getElementById("brushColorInput");
      if (inp && document.activeElement !== inp) inp.value = color;
      // Follow colors set from the engine UI / presets, without re-rendering
      // the wheel when nothing actually changed.
      if (color && typeof wheelH !== "undefined" && typeof setWheelFromHex === "function") {
        var cur = hsvToHex(wheelH, wheelS, wheelV);
        if (String(cur).toLowerCase() !== String(color).toLowerCase()) setWheelFromHex(color);
      }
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
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var wasActive = btn.classList.contains("active");
      document.querySelectorAll(".tool-btn").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var tool = btn.dataset.tool || "draw";
      activeTool = tool;
      var sdk = frame.contentWindow && frame.contentWindow.SketchbookSDK;
      if (sdk && typeof sdk.setTool === "function") { try { sdk.setTool(tool); } catch (err) {} }
      // Second tap opens the tool's own panel (Procreate behaviour). Only the
      // brush and the eraser own panels; other tools (select, pan, orbit...)
      // must never open the brush panel.
      if (wasActive) {
        if (tool === "erase") { togglePopover("eraserBtn", "eraserPop"); syncEraserUI(); }
        else if (tool === "draw") { togglePopover("drawBtn", "brushPop"); syncBrushButtons(); }
        else { closePopovers(null); }
      } else {
        closePopovers(null);
      }
      syncSideBar();
    });
  });

  // ---------- history state (Deshacer / Rehacer) ----------
  // The engine EventBus forwards {type:'evt', event:'historyChanged',
  // data:{canUndo,canRedo}} through rn-transport; we also poll the Bridge
  // directly (same-origin iframe) as a fallback so the buttons are never
  // left in a stale state.
  function updateHistoryState(st) {
    if (!st) return;
    ["undoBtn", "eraseUndoBtn"].forEach(function (id) {
      var u = document.getElementById(id);
      if (u) { u.disabled = !st.canUndo; u.classList.toggle("is-disabled", !st.canUndo); }
    });
    ["redoBtn", "eraseRedoBtn"].forEach(function (id) {
      var r = document.getElementById(id);
      if (r) { r.disabled = !st.canRedo; r.classList.toggle("is-disabled", !st.canRedo); }
    });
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

  function b64ToBytes(data) {
    var payload = String(data || "").split(",").pop();
    var bin = atob(payload);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  // Save an export through the native save dialog (SAF on Android) so the file
  // lands somewhere the user can see it: Downloads, Pictures (gallery), etc.
  // Falls back to the app data dir only if the dialog/write is unavailable.
  function saveExportFile(fname, b64) {
    var name = String(fname || "export");
    var ext = (name.split(".").pop() || "").toLowerCase();
    if (TAURI_RAW_INVOKE) {
      return TAURI_RAW_INVOKE("plugin:dialog|save", {
        options: {
          title: "Guardar " + name,
          defaultPath: name,
          filters: ext ? [{ name: ext.toUpperCase(), extensions: [ext] }] : []
        }
      }).then(function (path) {
        if (!path) { toast("Cancelado"); return null; }
        return TAURI_RAW_INVOKE("plugin:fs|write_file", b64ToBytes(b64), {
          headers: {
            path: encodeURIComponent(path),
            options: encodeURIComponent(JSON.stringify({ create: true }))
          }
        }).then(function () {
          toast("Guardado: " + String(path).split(/[\\/]/).pop());
          return path;
        });
      }).catch(function (e) {
        console.error("save dialog", e);
        if (TAURI) {
          return TAURI.invoke("save_export", { name: name, b64: b64 }).then(function (path) {
            toast("Guardado en datos de la app: " + String(path || "").split(/[\\/]/).pop());
            return path;
          }).catch(function (err) { console.error("save_export", err); toast("Error al guardar"); return null; });
        }
        toast("Error al guardar");
        return null;
      });
    }
    if (TAURI) {
      return TAURI.invoke("save_export", { name: name, b64: b64 }).then(function (path) {
        toast("Guardado: " + String(path || "").split(/[\\/]/).pop());
        return path;
      }).catch(function (e) { console.error("save_export", e); toast("Error al guardar"); return null; });
    }
    return Promise.resolve(null);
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
        saveExportFile(fname, data).catch(function (e) { console.error("doExport", e); toast("Error al guardar"); });
      } else {
        // Fallback navegador (dev): descarga directa
        try {
          var url = URL.createObjectURL(b64ToBlob(data, r && r.mime));
          var a = document.createElement("a"); a.href = url; a.download = fname;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2500);
          toast("Exportado " + label);
        } catch (e) { console.error("export dl", e); toast("Error al exportar"); }
      }
    }).catch(function (e) { console.error("export", fmt, e); toast("Error al exportar"); });
  }

  document.getElementById("exportPngBtn").addEventListener("click", function () { closePopovers(null); doExport("png", "PNG"); });
  document.getElementById("exportGlbBtn").addEventListener("click", function () { closePopovers(null); doExport("glb", "GLB"); });
  document.getElementById("exportObjBtn").addEventListener("click", function () { closePopovers(null); doExport("obj", "OBJ"); });
  document.getElementById("exportUsdBtn").addEventListener("click", function () { closePopovers(null); doExport("usdz", "USDZ"); });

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
    { pop: "actionsPop", btn: "actionsBtn" },
    { pop: "filePop", btn: "fileMenuBtn" },
    { pop: "colorPop", btn: "brushBtn" },
    { pop: "brushPop", btn: "drawBtn" },
    { pop: "eraserPop", btn: "eraserBtn" },
    { pop: "viewPop", btn: "viewBtn" },
    { pop: "layersPop", btn: "layersBtn" },
    { pop: "settingsPop", btn: "editorSettingsBtn" }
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

  var actionsBtn = document.getElementById("actionsBtn");
  if (actionsBtn) actionsBtn.addEventListener("click", function (e) {
    e.stopPropagation(); togglePopover("actionsBtn", "actionsPop");
  });
  var fileMenuBtn = document.getElementById("fileMenuBtn");
  if (fileMenuBtn) fileMenuBtn.addEventListener("click", function (e) {
    e.stopPropagation(); togglePopover("fileMenuBtn", "filePop");
  });
  document.getElementById("brushBtn").addEventListener("click", function (e) {
    e.stopPropagation(); togglePopover("brushBtn", "colorPop");
  });
  document.getElementById("viewBtn").addEventListener("click", function (e) {
    e.stopPropagation(); togglePopover("viewBtn", "viewPop");
  });
  var layersBtn = document.getElementById("layersBtn");
  if (layersBtn) layersBtn.addEventListener("click", function (e) {
    e.stopPropagation(); togglePopover("layersBtn", "layersPop");
    if (!document.getElementById("layersPop").classList.contains("hidden")) syncLayerUI();
  });
  var editorSettingsBtn = document.getElementById("editorSettingsBtn");
  if (editorSettingsBtn) editorSettingsBtn.addEventListener("click", function (e) {
    e.stopPropagation(); togglePopover("editorSettingsBtn", "settingsPop");
    if (!document.getElementById("settingsPop").classList.contains("hidden")) syncSettingsPop();
  });

  // File & Save popover actions + Settings save/file actions
  [
    ["fmSaveBtn", function () { saveCurrent(false, { waitForReady: true, waitMs: 8000 }); }],
    ["fmSaveSk3dBtn", function () { if (currentId) downloadProjectAsFile(currentId, ".sk3d"); }],
    ["fmSaveJsonBtn", function () { if (currentId) downloadProjectAsFile(currentId, ".json"); }],
    ["fmOpenFileBtn", function () { var inp = document.getElementById("importInput"); if (inp) inp.click(); }],
    ["fmExportPngBtn", function () { doExport("png", "PNG"); }],
    ["fmExportGlbBtn", function () { doExport("glb", "GLB"); }],
    ["fmExportObjBtn", function () { doExport("obj", "OBJ"); }],
    ["fmExportUsdBtn", function () { doExport("usdz", "USDZ"); }],
    ["setSaveBtn", function () { saveCurrent(false, { waitForReady: true, waitMs: 8000 }); }],
    ["setSaveSk3dBtn", function () { if (currentId) downloadProjectAsFile(currentId, ".sk3d"); }],
    ["setSaveJsonBtn", function () { if (currentId) downloadProjectAsFile(currentId, ".json"); }],
    ["setOpenFileBtn", function () { var inp = document.getElementById("importInput"); if (inp) inp.click(); }],
    ["setDonateBtn", function () {}]
  ].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (el) el.addEventListener("click", function () {
      closePopovers(null);
      pair[1]();
    });
  });

  // Procreate Actions popover tabs & preference switches
  document.querySelectorAll(".pc-act-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      var target = tab.dataset.actTab;
      document.querySelectorAll(".pc-act-tab").forEach(function (t) {
        var on = t.dataset.actTab === target;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      document.querySelectorAll(".pc-act-panel").forEach(function (panel) {
        panel.classList.toggle("hidden", panel.dataset.actPanel !== target);
      });
    });
  });

  var prefLightSwitch = document.getElementById("prefLightSwitch");
  if (prefLightSwitch) prefLightSwitch.addEventListener("change", function () {
    applyTheme(prefLightSwitch.checked ? "light" : "dark");
  });
  var prefRightHandSwitch = document.getElementById("prefRightHandSwitch");
  if (prefRightHandSwitch) prefRightHandSwitch.addEventListener("change", function () {
    applyRightHand(prefRightHandSwitch.checked);
  });
  var actPerspSwitch = document.getElementById("actPerspSwitch");
  if (actPerspSwitch) actPerspSwitch.addEventListener("change", function () {
    var p = document.getElementById("perspBtn");
    if (p) p.click();
  });
  var actAxisSwitch = document.getElementById("actAxisSwitch");
  if (actAxisSwitch) actAxisSwitch.addEventListener("change", function () {
    var a = document.getElementById("axisBtn");
    if (a) a.click();
  });
  var actPanelsSwitch = document.getElementById("actPanelsSwitch");
  if (actPanelsSwitch) actPanelsSwitch.addEventListener("change", function () {
    var pan = document.getElementById("panelsBtn");
    if (pan) pan.click();
  });
  [document.getElementById("prefLangEs"), document.getElementById("prefLangEn")].forEach(function (btn) {
    if (!btn) return;
    btn.addEventListener("click", function () {
      setSetting("language", btn.dataset.lang);
      applyLang();
      toast(t("saved"));
    });
  });
  var prefResetViewBtn = document.getElementById("prefResetViewBtn");
  if (prefResetViewBtn) prefResetViewBtn.addEventListener("click", function () {
    var w = engWin();
    try { if (w && typeof w.resetView === "function") w.resetView(); } catch (e) {}
    closePopovers(null);
  });
  var actSaveBtn = document.getElementById("actSaveBtn");
  if (actSaveBtn) actSaveBtn.addEventListener("click", function () {
    saveCurrent(false, { waitForReady: true, waitMs: 8000 });
    closePopovers(null);
  });
  var actSaveSk3dBtn = document.getElementById("actSaveSk3dBtn");
  if (actSaveSk3dBtn) actSaveSk3dBtn.addEventListener("click", function () {
    closePopovers(null);
    if (currentId) downloadProjectAsFile(currentId, ".sk3d");
  });
  var actSaveJsonBtn = document.getElementById("actSaveJsonBtn");
  if (actSaveJsonBtn) actSaveJsonBtn.addEventListener("click", function () {
    closePopovers(null);
    if (currentId) downloadProjectAsFile(currentId, ".json");
  });
  var actOpenFileBtn = document.getElementById("actOpenFileBtn");
  if (actOpenFileBtn) actOpenFileBtn.addEventListener("click", function () {
    closePopovers(null);
    var inp = document.getElementById("importInput");
    if (inp) inp.click();
  });
  var procreateModBtn = document.getElementById("procreateModBtn");
  if (procreateModBtn) procreateModBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (activeTool === "erase") { togglePopover("eraserBtn", "eraserPop"); syncEraserUI(); }
    else { togglePopover("drawBtn", "brushPop"); syncBrushButtons(); }
  });

  // ---------- Full Ajustes popover sync & controls ----------
  function syncSettingsPop() {
    try {
      var w = engWin();
      var d = engDoc();

      var lSw = document.getElementById("setLightSwitch");
      if (lSw) lSw.checked = currentTheme() !== "dark";
      var rhSw = document.getElementById("setRightHandSwitch");
      if (rhSw) rhSw.checked = isRightHand();
      var panOpen = true;
      if (w && w._scState) panOpen = !!w._scState.sideOpen;
      var sPan = document.getElementById("setPanelsSwitch");
      if (sPan) sPan.checked = panOpen;

      var en = currentLang() === "en";
      var sEs = document.getElementById("setLangEs"); if (sEs) sEs.classList.toggle("active", !en);
      var sEn = document.getElementById("setLangEn"); if (sEn) sEn.classList.toggle("active", en);

      // Canvas background swatches
      var bgHex = "#f7f5f9";
      if (w && w.BG_COL && typeof w.BG_COL.getHexString === "function") {
        bgHex = "#" + w.BG_COL.getHexString().toLowerCase();
      }
      var bgKey = w && w._curBgKey ? w._curBgKey : (bgHex === "#f7f5f9" ? "white" : (bgHex === "#1a1a2e" ? "black" : "custom"));
      var wDot = document.getElementById("setBgWhite");
      var bDot = document.getElementById("setBgDark");
      var cInp = document.getElementById("setBgCustom");
      var cDot = cInp ? cInp.closest(".pc-bg-custom") : null;
      if (wDot) wDot.classList.toggle("active", bgKey === "white" || bgHex === "#f7f5f9" || bgHex === "#ffffff");
      if (bDot) bDot.classList.toggle("active", bgKey === "black" || bgHex === "#1a1a2e");
      if (cDot) cDot.classList.toggle("active", !(bgKey === "white" || bgKey === "black" || bgHex === "#f7f5f9" || bgHex === "#ffffff" || bgHex === "#1a1a2e"));
      if (cInp && document.activeElement !== cInp && /^#[0-9a-f]{6}$/i.test(bgHex)) cInp.value = bgHex;

      // Scene & 3D guides
      var surfSw = document.getElementById("setSurfSwitch");
      if (surfSw) surfSw.checked = engOn("#bsurf.on") || !!(w && w.surfGroup && w.surfGroup.visible);
      var gridSw = document.getElementById("setGridSwitch");
      if (gridSw) gridSw.checked = engOn("#bgrid.on") || !!(w && w.gridH && w.gridH.visible);
      var axisSw = document.getElementById("setAxisSwitch");
      if (axisSw) axisSw.checked = engOn("#baxis.on") || engOn("#pb-axis.on");
      var perspSw = document.getElementById("setPerspSwitch");
      if (perspSw) perspSw.checked = engOn("#bpersp.on") || engOn("#nav-persp.on") || engOn("#pb-nav-persp.on");
      var depthSw = document.getElementById("setDepthSwitch");
      if (depthSw) depthSw.checked = engOn("#bdepth.on") || !!(w && w.depthCuesOn);

      var depEl = d && d.getElementById("bdepth-op");
      if (depEl) setText("setDepthOpVal", (depEl.textContent || "50%").trim());
      var sgEl = d && d.getElementById("bsurfgrid");
      if (sgEl) setText("setSurfGridVal", (sgEl.textContent || "DOT").trim());

      // Input & gestures
      var stySw = document.getElementById("setStylusSwitch");
      if (stySw) stySw.checked = (w && typeof w.stylusOnly !== "undefined") ? !!w.stylusOnly : engOn("#bstylus.on");
      var gMode = (w && w.twoFingerMode) ? w.twoFingerMode : "orbit";
      var gOrb = document.getElementById("setGestOrbit"); if (gOrb) gOrb.classList.toggle("active", gMode !== "pan");
      var gPan = document.getElementById("setGestPan"); if (gPan) gPan.classList.toggle("active", gMode === "pan");

      // Brush & export
      var flSw = document.getElementById("setFlatSwitch");
      if (flSw) flSw.checked = (w && typeof w.flatBrush !== "undefined") ? !!w.flatBrush : engOn("#sflat.on");
      var smSw = document.getElementById("setSmoothSwitch");
      if (smSw) smSw.checked = (w && typeof w.smoothingOn !== "undefined") ? !!w.smoothingOn : engOn("#ssmooth.on");
      var vlSw = document.getElementById("setVelSwitch");
      if (vlSw) vlSw.checked = (w && typeof w.velocityTaper !== "undefined") ? !!w.velocityTaper : engOn("#svel.on");
      var scEl = d && d.getElementById("bscale");
      if (scEl) setText("setScaleVal", (scEl.textContent || "OFF").trim());
    } catch (e) {}
  }

  function bindClick(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("click", fn);
  }
  function bindChange(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("change", function () { fn(el); });
  }

  bindChange("setLightSwitch", function (el) { applyTheme(el.checked ? "light" : "dark"); });
  bindChange("setRightHandSwitch", function (el) { applyRightHand(el.checked); });
  bindChange("setPanelsSwitch", function () {
    var pan = document.getElementById("panelsBtn");
    if (pan) pan.click();
    setTimeout(syncSettingsPop, 40);
  });
  [document.getElementById("setLangEs"), document.getElementById("setLangEn")].forEach(function (btn) {
    if (!btn) return;
    btn.addEventListener("click", function () {
      setSetting("language", btn.dataset.lang);
      applyLang();
      syncSettingsPop();
      toast(t("saved"));
    });
  });

  bindClick("setBgWhite", function () {
    var w = engWin();
    try {
      if (w && typeof w.setBgColor === "function") w.setBgColor("#f7f5f9", "white");
      else engClick("#bgpop-white");
    } catch (e) {}
    setSetting("canvasBg", "#f7f5f9");
    syncSettingsPop();
  });
  bindClick("setBgDark", function () {
    var w = engWin();
    try {
      if (w && typeof w.setBgColor === "function") w.setBgColor("#1a1a2e", "black");
      else engClick("#bgpop-black");
    } catch (e) {}
    setSetting("canvasBg", "#1a1a2e");
    syncSettingsPop();
  });
  var setBgCustom = document.getElementById("setBgCustom");
  if (setBgCustom) {
    setBgCustom.addEventListener("input", function () {
      var val = setBgCustom.value;
      var w = engWin();
      try {
        if (w && typeof w.setBgColor === "function") w.setBgColor(val, null);
        else {
          var ci = engDoc() && engDoc().getElementById("bgpop-custom");
          if (ci) { ci.value = val; ci.dispatchEvent(new Event("input", { bubbles: true })); }
        }
      } catch (e) {}
      setSetting("canvasBg", val);
      syncSettingsPop();
    });
  }

  bindChange("setSurfSwitch", function () { engClick("#bsurf"); setTimeout(syncSettingsPop, 50); });
  bindChange("setGridSwitch", function () { engClick("#bgrid"); setTimeout(syncSettingsPop, 50); });
  bindChange("setAxisSwitch", function () {
    var a = document.getElementById("axisBtn");
    if (a) a.click();
    setTimeout(syncSettingsPop, 50);
  });
  bindChange("setPerspSwitch", function () {
    var p = document.getElementById("perspBtn");
    if (p) p.click();
    setTimeout(syncSettingsPop, 50);
  });
  bindChange("setDepthSwitch", function () { engClick("#bdepth"); setTimeout(syncSettingsPop, 50); });
  bindClick("setDepthOpBtn", function () { engClick("#bdepth-op"); setTimeout(syncSettingsPop, 50); });
  bindClick("setSurfGridBtn", function () { engClick("#bsurfgrid"); setTimeout(syncSettingsPop, 50); });

  bindChange("setStylusSwitch", function (el) {
    var w = engWin();
    if (!engClick("#bstylus")) {
      try {
        if (w && typeof w.stylusOnly !== "undefined") {
          w.stylusOnly = !!el.checked;
          if (typeof w.updateStylusLabel === "function") w.updateStylusLabel();
        }
      } catch (e) {}
    }
    setSetting("stylusOnly", el.checked ? "true" : "false");
    setTimeout(syncSettingsPop, 50);
  });

  [["setGestOrbit", "orbit"], ["setGestPan", "pan"]].forEach(function (pair) {
    bindClick(pair[0], function () {
      var w = engWin();
      var target = pair[1];
      try {
        var curMode = (w && w.twoFingerMode) ? w.twoFingerMode : "orbit";
        if (curMode !== target) {
          if (!engClick("#bgestswap") && w) {
            w.twoFingerMode = target;
            if (typeof w.updateGestLabel === "function") w.updateGestLabel();
          }
        }
      } catch (e) {}
      setSetting("twoFingerMode", target);
      setTimeout(syncSettingsPop, 50);
    });
  });

  [["setFlatSwitch", "#sflat", "flatBrush"], ["setSmoothSwitch", "#ssmooth", "smoothingOn"], ["setVelSwitch", "#svel", "velocityTaper"]].forEach(function (item) {
    bindChange(item[0], function (el) {
      if (!engClick(item[1])) {
        var w = engWin();
        try { if (w && typeof w[item[2]] !== "undefined") w[item[2]] = !!el.checked; } catch (e) {}
      }
      setTimeout(function () { syncBrushButtons(); syncSettingsPop(); }, 60);
    });
  });

  bindClick("setScaleBtn", function () {
    engClick("#bscale");
    setTimeout(syncSettingsPop, 50);
  });

  bindClick("setResetViewBtn", function () {
    var w = engWin();
    try { if (w && typeof w.resetView === "function") w.resetView(); } catch (e) {}
    closePopovers(null);
  });

  var setClearTimer = null;
  bindClick("setClearBtn", function () {
    var btn = document.getElementById("setClearBtn");
    if (!btn) return;
    if (!btn.dataset.confirming) {
      btn.dataset.confirming = "1";
      setText("setClearLbl", t("confirmClearStrokes"));
      setText("setClearHint", "!");
      clearTimeout(setClearTimer);
      setClearTimer = setTimeout(function () {
        delete btn.dataset.confirming;
        setText("setClearHint", "×");
        applyLang();
      }, 3200);
      return;
    }
    clearTimeout(setClearTimer);
    delete btn.dataset.confirming;
    setText("setClearHint", "×");
    applyLang();
    var w = engWin();
    try {
      if (w && typeof w.clearAll === "function") w.clearAll();
      if (w && typeof w.markDirty === "function") w.markDirty();
    } catch (e) {}
    refreshHistoryState();
    closePopovers(null);
    toast(t("strokesCleared"));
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
    btn.classList.toggle("is-on", open);
    btn.setAttribute("aria-pressed", open ? "true" : "false");
    var panSw = document.getElementById("actPanelsSwitch");
    if (panSw) panSw.checked = !!open;
    var sPanSw = document.getElementById("setPanelsSwitch");
    if (sPanSw) sPanSw.checked = !!open;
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
  function setEngineColor(c) {
    if (!c) return;
    var d = engDoc();
    try {
      var sw = d && d.querySelector('#colors .cw[data-c="' + c + '"]');
      if (sw) { sw.click(); }
      else {
        var inp = d && d.getElementById("cpick");
        if (inp) { inp.value = c; inp.dispatchEvent(new Event("input", { bubbles: true })); }
        else {
          var sdk = engWin() && engWin().SketchbookSDK;
          if (sdk && typeof sdk.setColor === "function") sdk.setColor(c);
        }
      }
    } catch (e) {}
    var dot = document.getElementById("brushColorDot");
    if (dot) dot.style.background = c;
    syncColorPicker(c);
    var prev = document.getElementById("colorPreview");
    if (prev) prev.style.background = c;
  }

  document.querySelectorAll("#colorPop .swatch[data-c]").forEach(function (s) {
    s.addEventListener("click", function () {
      setEngineColor(s.dataset.c);
      setWheelFromHex(s.dataset.c);
      pushRecentColor(s.dataset.c);
    });
  });
  var brushColorInput = document.getElementById("brushColorInput");
  if (brushColorInput) {
    brushColorInput.addEventListener("input", function () {
      setEngineColor(brushColorInput.value);
      setWheelFromHex(brushColorInput.value);
    });
    brushColorInput.addEventListener("change", function () { pushRecentColor(brushColorInput.value); });
  }

  // --- Color wheel (HSV ring) ---
  var wheelH = 0, wheelS = 0, wheelV = 1;
  var wheelBase = document.createElement("canvas");
  wheelBase.width = 200; wheelBase.height = 200;
  function hsvToRgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    var c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
  }
  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map(function (n) {
      var h = Math.max(0, Math.min(255, n | 0)).toString(16);
      return h.length === 1 ? "0" + h : h;
    }).join("");
  }
  function hsvToHex(h, s, v) { var c = hsvToRgb(h, s, v); return rgbToHex(c.r, c.g, c.b); }
  function hexToHsv(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return null;
    var n = parseInt(m[1], 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
    if (d) {
      if (mx === r) h = 60 * (((g - b) / d) % 6);
      else if (mx === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    return { h: h, s: mx ? d / mx : 0, v: mx };
  }
  function renderWheelBase() {
    var ctx = wheelBase.getContext("2d");
    var sz = wheelBase.width, cx = sz / 2, cy = sz / 2, rad = sz / 2 - 1;
    var img = ctx.createImageData(sz, sz);
    for (var y = 0; y < sz; y++) {
      for (var x = 0; x < sz; x++) {
        var dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy);
        var i = (y * sz + x) * 4;
        if (d > rad) { img.data[i + 3] = 0; continue; }
        // The ring is always drawn at full brightness; the value slider
        // controls the brightness of the picked color separately.
        var c = hsvToRgb(Math.atan2(dy, dx) * 180 / Math.PI, d / rad, 1);
        img.data[i] = c.r; img.data[i + 1] = c.g; img.data[i + 2] = c.b; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  function paintWheel() {
    var cv = document.getElementById("colorWheel");
    if (!cv) return;
    var ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(wheelBase, 0, 0);
    var cx = cv.width / 2, cy = cv.height / 2, rad = cv.width / 2 - 1;
    var mx = cx + Math.cos(wheelH * Math.PI / 180) * wheelS * rad;
    var my = cy + Math.sin(wheelH * Math.PI / 180) * wheelS * rad;
    ctx.beginPath(); ctx.arc(mx, my, 6, 0, Math.PI * 2); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(mx, my, 7.5, 0, Math.PI * 2); ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.lineWidth = 1; ctx.stroke();
  }
  function applyWheelColor(commit) {
    var hex = hsvToHex(wheelH, wheelS, wheelV);
    setEngineColor(hex);
    var hexInput = document.getElementById("colorHexInput");
    if (hexInput) hexInput.value = hex;
    if (commit) pushRecentColor(hex);
  }
  function setWheelFromHex(hex) {
    var hsv = hexToHsv(hex);
    if (!hsv) return;
    wheelH = hsv.h; wheelS = hsv.s; wheelV = hsv.v;
    var vr = document.getElementById("colorValueRange"); if (vr) vr.value = Math.round(wheelV * 100);
    var vl = document.getElementById("colorValueLbl"); if (vl) vl.textContent = Math.round(wheelV * 100);
    paintWheel();
  }
  var colorWheel = document.getElementById("colorWheel");
  if (colorWheel) {
    var wheelDragging = false;
    function wheelPoint(e) {
      var rect = colorWheel.getBoundingClientRect();
      var x = (e.clientX - rect.left) * colorWheel.width / rect.width;
      var y = (e.clientY - rect.top) * colorWheel.height / rect.height;
      var cx = colorWheel.width / 2, cy = colorWheel.height / 2;
      var dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy), rad = colorWheel.width / 2 - 1;
      wheelH = Math.atan2(dy, dx) * 180 / Math.PI;
      wheelS = Math.min(1, d / rad);
      // Picking on the wheel while brightness is 0 would keep the brush
      // invisible; bring it back to a usable value.
      if (wheelV < 0.08) {
        wheelV = 1;
        var vr = document.getElementById("colorValueRange"); if (vr) vr.value = 100;
        var vl = document.getElementById("colorValueLbl"); if (vl) vl.textContent = 100;
      }
      paintWheel();
      applyWheelColor(false);
    }
    colorWheel.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      wheelDragging = true;
      try { colorWheel.setPointerCapture(e.pointerId); } catch (err) {}
      wheelPoint(e);
    });
    colorWheel.addEventListener("pointermove", function (e) { if (wheelDragging) wheelPoint(e); });
    ["pointerup", "pointercancel"].forEach(function (ev) {
      colorWheel.addEventListener(ev, function () {
        if (!wheelDragging) return;
        wheelDragging = false;
        applyWheelColor(true);
      });
    });
  }
  var colorValueRange = document.getElementById("colorValueRange");
  if (colorValueRange) {
    colorValueRange.addEventListener("input", function () {
      wheelV = Math.max(0, Math.min(1, (+colorValueRange.value || 0) / 100));
      var vl = document.getElementById("colorValueLbl"); if (vl) vl.textContent = Math.round(wheelV * 100);
      paintWheel(); applyWheelColor(false);
    });
    colorValueRange.addEventListener("change", function () { pushRecentColor(hsvToHex(wheelH, wheelS, wheelV)); });
  }
  var colorHexInput = document.getElementById("colorHexInput");
  if (colorHexInput) {
    var commitHex = function () {
      var hsv = hexToHsv(colorHexInput.value);
      if (!hsv) { colorHexInput.value = hsvToHex(wheelH, wheelS, wheelV); return; }
      setWheelFromHex(colorHexInput.value);
      setEngineColor(hsvToHex(hsv.h, hsv.s, hsv.v));
      pushRecentColor(colorHexInput.value);
    };
    colorHexInput.addEventListener("change", commitHex);
    colorHexInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); commitHex(); } });
  }

  // --- Recent colors ---
  var recentColors = [];
  try { var _rc = JSON.parse(getSetting("recentColors", "[]")); if (Array.isArray(_rc)) recentColors = _rc; } catch (e) {}
  function renderRecentColors() {
    var host = document.getElementById("recentColors");
    if (!host) return;
    host.innerHTML = "";
    recentColors.forEach(function (c) {
      var b = document.createElement("button");
      b.className = "swatch recent-swatch";
      b.style.background = c;
      b.title = c;
      b.addEventListener("click", function () { setEngineColor(c); setWheelFromHex(c); });
      host.appendChild(b);
    });
  }
  function pushRecentColor(c) {
    c = String(c || "").toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(c)) return;
    recentColors = [c].concat(recentColors.filter(function (x) { return x !== c; })).slice(0, 8);
    setSetting("recentColors", JSON.stringify(recentColors));
    renderRecentColors();
  }
  renderRecentColors();
  renderWheelBase();
  paintWheel();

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
    syncSideBar();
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
    syncSideBar();
  }

  var brushSizeRangeEl = document.getElementById("brushSizeRange");
  if (brushSizeRangeEl) brushSizeRangeEl.addEventListener("input", function () { setBrushSize(brushSizeRangeEl.value); });
  var brushOpacityRangeEl = document.getElementById("brushOpacityRange");
  if (brushOpacityRangeEl) brushOpacityRangeEl.addEventListener("input", function () { setBrushOpacity(brushOpacityRangeEl.value); });

  // The left Procreate bar is shared by the active tool: it edits the brush
  // normally, and the eraser size while the eraser is selected.
  var sideBrushSizeEl = document.getElementById("sideBrushSize");
  if (sideBrushSizeEl) sideBrushSizeEl.addEventListener("input", function () {
    if (activeTool === "erase") setEraserSize(sideBrushSizeEl.value);
    else setBrushSize(sideBrushSizeEl.value);
  });
  var sideBrushOpacityEl = document.getElementById("sideBrushOpacity");
  if (sideBrushOpacityEl) sideBrushOpacityEl.addEventListener("input", function () {
    if (activeTool !== "erase") setBrushOpacity(sideBrushOpacityEl.value);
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

  // --- Brush: mirror / ruler ---
  function syncAssistChips() {
    var w = engWin();
    var m = false, r = false;
    try { m = w && typeof w.getMirror === "function" ? !!w.getMirror() : false; } catch (e) {}
    try { r = w && typeof w.getRuler === "function" ? !!w.getRuler() : false; } catch (e) {}
    var mc = document.getElementById("mirrorChip"); if (mc) mc.classList.toggle("active", m);
    var rc = document.getElementById("rulerChip"); if (rc) rc.classList.toggle("active", r);
  }
  function applyAssistSettings() {
    var w = engWin();
    try {
      if (w && typeof w.setMirror === "function") w.setMirror(getSetting("mirror", "false") === "true");
      if (w && typeof w.setRuler === "function") w.setRuler(getSetting("ruler", "false") === "true");
    } catch (e) {}
    syncAssistChips();
  }
  var mirrorChip = document.getElementById("mirrorChip");
  if (mirrorChip) mirrorChip.addEventListener("click", function () {
    var w = engWin();
    var on = true;
    try { if (w && typeof w.getMirror === "function") on = !w.getMirror(); if (w && typeof w.setMirror === "function") w.setMirror(on); } catch (e) {}
    setSetting("mirror", on ? "true" : "false");
    syncAssistChips();
  });
  var rulerChip = document.getElementById("rulerChip");
  if (rulerChip) rulerChip.addEventListener("click", function () {
    var w = engWin();
    var on = true;
    try { if (w && typeof w.getRuler === "function") on = !w.getRuler(); if (w && typeof w.setRuler === "function") w.setRuler(on); } catch (e) {}
    setSetting("ruler", on ? "true" : "false");
    syncAssistChips();
  });

  // --- Brush presets (more brushes + editor) ---
  var DEFAULT_BRUSH_PRESETS = [
    { id: "pencil", name: "Lápiz", size: 2, opacity: 90, flat: false, smooth: true, velocity: true, texture: "grain" },
    { id: "charcoal", name: "Carboncillo", size: 5, opacity: 70, flat: false, smooth: false, velocity: true, texture: "grain" },
    { id: "ink", name: "Tinta", size: 3, opacity: 100, flat: false, smooth: false, velocity: true, texture: "solid" },
    { id: "marker", name: "Marcador", size: 8, opacity: 80, flat: true, smooth: false, velocity: false, texture: "solid" },
    { id: "airbrush", name: "Aerógrafo", size: 12, opacity: 35, flat: false, smooth: true, velocity: false, texture: "soft" },
    { id: "detail", name: "Detalle", size: 1, opacity: 100, flat: false, smooth: false, velocity: true, texture: "solid" },
    { id: "ribbon", name: "Cinta", size: 6, opacity: 70, flat: true, smooth: true, velocity: true, texture: "solid" },
    { id: "dotted", name: "Punteado", size: 4, opacity: 85, flat: false, smooth: true, velocity: false, texture: "dotted" },
    { id: "chalk", name: "Tiza", size: 4, opacity: 60, flat: true, smooth: false, velocity: true, texture: "grain" },
    { id: "mist", name: "Neblina", size: 14, opacity: 25, flat: false, smooth: true, velocity: false, texture: "soft" }
  ];
  function loadBrushPresets() {
    var raw = getSetting("brushPresets", "");
    var saved = null;
    if (raw) {
      try {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) saved = arr;
      } catch (e) {}
    }
    if (!saved) return DEFAULT_BRUSH_PRESETS.map(function (p) { return Object.assign({}, p); });
    // Migration: older saves had no texture and fewer brushes.
    var byId = {};
    DEFAULT_BRUSH_PRESETS.forEach(function (p) { byId[p.id] = p; });
    saved.forEach(function (p) {
      if (!p.texture) p.texture = (byId[p.id] && byId[p.id].texture) || "solid";
    });
    if (+getSetting("brushPresetsVersion", "1") < 2) {
      var have = {};
      saved.forEach(function (p) { have[p.id] = true; });
      DEFAULT_BRUSH_PRESETS.forEach(function (p) { if (!have[p.id]) saved.push(Object.assign({}, p)); });
      setSetting("brushPresetsVersion", "2");
      setSetting("brushPresets", JSON.stringify(saved));
    }
    return saved;
  }
  var brushPresets = loadBrushPresets();
  var activePresetId = null;
  function persistBrushPresets() { setSetting("brushPresets", JSON.stringify(brushPresets)); }

  function renderBrushPresets() {
    var list = document.getElementById("brushPresetList");
    if (!list) return;
    list.innerHTML = "";
    brushPresets.forEach(function (preset) {
      var row = document.createElement("button");
      row.type = "button";
      row.className = "brush-preset" + (preset.id === activePresetId ? " active" : "");
      var dot = document.createElement("span"); dot.className = "bp-dot";
      var nm = document.createElement("span"); nm.className = "bp-name"; nm.textContent = preset.name;
      var meta = document.createElement("span"); meta.className = "bp-meta"; meta.textContent = preset.size + " · " + preset.opacity + "%";
      var del = document.createElement("button");
      del.type = "button"; del.className = "bp-del"; del.textContent = "×"; del.title = "Eliminar pincel";
      del.addEventListener("click", function (ev) {
        ev.stopPropagation();
        brushPresets = brushPresets.filter(function (x) { return x.id !== preset.id; });
        persistBrushPresets(); renderBrushPresets();
      });
      row.appendChild(dot); row.appendChild(nm); row.appendChild(meta); row.appendChild(del);
      row.addEventListener("click", function () { applyBrushPreset(preset); });
      list.appendChild(row);
    });
  }

  function syncTextureChips(tex) {
    document.querySelectorAll("#brushTextureChips .chip").forEach(function (c) {
      c.classList.toggle("active", c.dataset.tex === (tex || "solid"));
    });
  }

  function applyBrushPreset(preset) {
    if (!preset) return;
    setBrushSize(preset.size);
    setBrushOpacity(preset.opacity);
    var w = engWin();
    try {
      if (w && typeof w.flatBrush !== "undefined") w.flatBrush = !!preset.flat;
      if (w && typeof w.smoothingOn !== "undefined") w.smoothingOn = !!preset.smooth;
      if (w && typeof w.velocityTaper !== "undefined") w.velocityTaper = !!preset.velocity;
      if (w && typeof w.setBrushTexture === "function") w.setBrushTexture(preset.texture || "solid");
      if (w && typeof w.__tkReportState === "function") w.__tkReportState();
    } catch (e) {}
    syncTextureChips(preset.texture || "solid");
    activePresetId = preset.id;
    renderBrushPresets();
    setTimeout(syncBrushButtons, 60);
  }
  renderBrushPresets();

  document.querySelectorAll("#brushTextureChips .chip").forEach(function (c) {
    c.addEventListener("click", function () {
      var w = engWin();
      try { if (w && typeof w.setBrushTexture === "function") w.setBrushTexture(c.dataset.tex); } catch (e) {}
      syncTextureChips(c.dataset.tex);
    });
  });

  var saveBrushPresetBtn = document.getElementById("saveBrushPresetBtn");
  if (saveBrushPresetBtn) saveBrushPresetBtn.addEventListener("click", function () {
    var w = engWin();
    var size = +((document.getElementById("brushSizeLbl") || {}).textContent || 1) || 1;
    var op = +((document.getElementById("brushOpacityLbl") || {}).textContent || 95) || 95;
    var flat = false, smooth = false, velocity = false, texture = "solid";
    try {
      flat = !!(w && w.flatBrush); smooth = !!(w && w.smoothingOn); velocity = !!(w && w.velocityTaper);
      if (w && typeof w.getBrushTexture === "function") texture = w.getBrushTexture();
    } catch (e) {}
    promptProjectName("Nombre del pincel", "Pincel " + (brushPresets.length + 1), "Guardar", function (name) {
      brushPresets.push({ id: "b_" + Date.now().toString(36), name: name, size: size, opacity: op, flat: flat, smooth: smooth, velocity: velocity, texture: texture });
      persistBrushPresets();
      renderBrushPresets();
      toast("Pincel guardado");
    }, "Nombre del pincel");
  });

  // --- Eraser panel ---
  function eraserRadiusFromEngine() {
    var w = engWin();
    try { if (w && typeof w.getEraserRadius === "function") return w.getEraserRadius(); } catch (e) {}
    return 22;
  }
  function setEraserSize(v) {
    v = Math.max(5, Math.min(60, Math.round(+v || 22)));
    var w = engWin();
    try { if (w && typeof w.setEraserRadius === "function") w.setEraserRadius(v); } catch (e) {}
    setSetting("eraserSize", String(v));
    syncEraserUI();
  }
  // Keep the left Procreate bar in sync with whichever tool is active.
  function syncSideBar() {
    var erase = activeTool === "erase";
    var sizeEl = document.getElementById("sideBrushSize");
    var sizeLbl = document.getElementById("sideBrushSizeLbl");
    var opEl = document.getElementById("sideBrushOpacity");
    var opLbl = document.getElementById("sideBrushOpacityLbl");
    var opCtl = document.getElementById("sideOpacityControl");
    if (erase) {
      var er = eraserRadiusFromEngine();
      if (sizeEl) { sizeEl.min = "5"; sizeEl.max = "60"; if (document.activeElement !== sizeEl) sizeEl.value = er; }
      if (sizeLbl) sizeLbl.textContent = er;
      setSliderPct("sideBrushSize", er, 5, 60);
      if (opEl) opEl.disabled = true;
      if (opCtl) opCtl.classList.add("is-disabled");
      if (opLbl) opLbl.textContent = "–";
    } else {
      var sz = 1, op = 95;
      try {
        var d = engDoc();
        var st = d && d.querySelector("[data-sz].cur");
        var ot = d && d.querySelector("[data-op].cur");
        sz = st ? +st.dataset.sz : +((document.getElementById("brushSizeLbl") || {}).textContent || 1);
        op = ot ? +ot.dataset.op : +((document.getElementById("brushOpacityLbl") || {}).textContent || 95);
      } catch (e) {}
      if (sizeEl) { sizeEl.min = "1"; sizeEl.max = "20"; if (document.activeElement !== sizeEl) sizeEl.value = sz; }
      if (sizeLbl) sizeLbl.textContent = sz;
      setSliderPct("sideBrushSize", sz, 1, 20);
      if (opEl) { opEl.disabled = false; if (document.activeElement !== opEl) opEl.value = op; }
      if (opCtl) opCtl.classList.remove("is-disabled");
      if (opLbl) opLbl.textContent = op;
      setSliderPct("sideBrushOpacity", op, 10, 100);
    }
  }
  function syncEraserUI() {
    var w = engWin();
    var size = 22, mode = "stroke", activeOnly = true;
    try {
      if (w && typeof w.getEraserRadius === "function") size = w.getEraserRadius();
      if (w && typeof w.getEraserMode === "function") mode = w.getEraserMode();
      if (w && typeof w.getEraserActiveLayerOnly === "function") activeOnly = w.getEraserActiveLayerOnly();
    } catch (e) {}
    var lbl = document.getElementById("eraserSizeLbl"); if (lbl) lbl.textContent = size;
    var rng = document.getElementById("eraserSizeRange"); if (rng && document.activeElement !== rng) rng.value = size;
    var sc = document.getElementById("eraseStrokeChip"); if (sc) sc.classList.toggle("active", mode !== "partial");
    var pc = document.getElementById("erasePartialChip"); if (pc) pc.classList.toggle("active", mode === "partial");
    var al = document.getElementById("eraseActiveLayerChip"); if (al) al.classList.toggle("active", !!activeOnly);
    syncSideBar();
  }
  function applyEraserSettings() {
    var w = engWin();
    try {
      if (w && typeof w.setEraserRadius === "function") w.setEraserRadius(+getSetting("eraserSize", "22") || 22);
      if (w && typeof w.setEraserMode === "function") w.setEraserMode(getSetting("eraserMode", "stroke"));
      if (w && typeof w.setEraserActiveLayerOnly === "function") w.setEraserActiveLayerOnly(getSetting("eraserActiveLayerOnly", "true") === "true");
    } catch (e) {}
    syncEraserUI();
  }
  var eraserSizeRange = document.getElementById("eraserSizeRange");
  if (eraserSizeRange) eraserSizeRange.addEventListener("input", function () {
    setEraserSize(eraserSizeRange.value);
  });
  [["eraseStrokeChip", "stroke"], ["erasePartialChip", "partial"]].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (!el) return;
    el.addEventListener("click", function () {
      var w = engWin();
      try { if (w && typeof w.setEraserMode === "function") w.setEraserMode(pair[1]); } catch (e) {}
      setSetting("eraserMode", pair[1]);
      syncEraserUI();
    });
  });
  var eraseActiveLayerChip = document.getElementById("eraseActiveLayerChip");
  if (eraseActiveLayerChip) eraseActiveLayerChip.addEventListener("click", function () {
    var w = engWin();
    var on = true;
    try {
      if (w && typeof w.getEraserActiveLayerOnly === "function") on = !w.getEraserActiveLayerOnly();
      if (w && typeof w.setEraserActiveLayerOnly === "function") w.setEraserActiveLayerOnly(on);
    } catch (e) {}
    setSetting("eraserActiveLayerOnly", on ? "true" : "false");
    syncEraserUI();
  });
  ["eraseUndoBtn", "eraseRedoBtn"].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("click", function () {
      var w = engWin();
      try {
        if (w && typeof w[id === "eraseUndoBtn" ? "undo" : "redo"] === "function") w[id === "eraseUndoBtn" ? "undo" : "redo"]();
      } catch (e) {}
      refreshHistoryState();
    });
  });
  var eraseLayerBtn = document.getElementById("eraseLayerBtn");
  if (eraseLayerBtn) eraseLayerBtn.addEventListener("click", function () {
    layerCall("clearLayer", activeLayerIdx());
    afterLayerAction();
  });

  // --- Layers: Procreate-style actions ---
  function activeLayerIdx() {
    var w = engWin();
    try { if (w && typeof w.activeLayer !== "undefined") return w.activeLayer | 0; } catch (e) {}
    return 0;
  }
  function layerCall(fn) {
    var w = engWin();
    var args = Array.prototype.slice.call(arguments, 1);
    try { if (w && typeof w[fn] === "function") return w[fn].apply(w, args); } catch (e) { console.error(fn, e); }
    return null;
  }
  function afterLayerAction() {
    syncLayerUI();
    var w = engWin();
    try { if (w && typeof w.__tkReportState === "function") w.__tkReportState(); } catch (e) {}
  }
  var renameLayerBtn = document.getElementById("renameLayerBtn");
  if (renameLayerBtn) renameLayerBtn.addEventListener("click", function () {
    var w = engWin();
    var i = activeLayerIdx();
    var cur = "";
    try { cur = (w && w.layerNames && w.layerNames[i]) || ""; } catch (e) {}
    promptProjectName("Renombrar capa", cur, "Guardar", function (name) {
      layerCall("renameLayer", i, name);
      afterLayerAction();
    }, "Nombre de la capa");
  });
  [["dupLayerBtn", "duplicateLayer"], ["upLayerBtn", "moveLayer"], ["downLayerBtn", "moveLayer"], ["clearLayerBtn", "clearLayer"], ["mergeLayerBtn", "mergeLayerDown"]].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (!el) return;
    el.addEventListener("click", function () {
      var i = activeLayerIdx();
      if (pair[1] === "moveLayer") layerCall("moveLayer", i, pair[0] === "upLayerBtn" ? -1 : 1);
      else layerCall(pair[1], i);
      afterLayerAction();
    });
  });

  // --- 3D control: move / rotate the drawing base ---
  var sgMode = "move";
  var sgModeBtn = document.getElementById("sgModeBtn");
  var sgStage = document.getElementById("sgStage");
  var sgValues = document.getElementById("sgValues");
  function sgFmt(v) { return (Math.round((+v || 0) * 100) / 100).toFixed(2); }
  function updateSgValues() {
    if (!sgValues) return;
    var w = engWin();
    var t = null;
    try { if (w && typeof w.getSurfTransform === "function") t = w.getSurfTransform(); } catch (e) {}
    if (!t) { sgValues.textContent = "0 · 0 · 0"; return; }
    sgValues.textContent = sgMode === "move"
      ? sgFmt(t.x) + " · " + sgFmt(t.y) + " · " + sgFmt(t.z)
      : sgFmt(t.rx) + " · " + sgFmt(t.ry) + " · " + sgFmt(t.rz);
  }
  if (sgModeBtn) sgModeBtn.addEventListener("click", function () {
    sgMode = sgMode === "move" ? "rotate" : "move";
    sgModeBtn.textContent = sgMode === "move" ? "Mover" : "Rotar";
    updateSgValues();
  });
  var sgResetBtn = document.getElementById("sgResetBtn");
  if (sgResetBtn) sgResetBtn.addEventListener("click", function () {
    var w = engWin();
    try { if (w && typeof w.resetSurfTransform === "function") w.resetSurfTransform(); } catch (e) {}
    updateSgValues();
  });
  if (sgStage) {
    var sgDrag = null;
    sgStage.querySelectorAll(".sg-axis").forEach(function (axisEl) {
      axisEl.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        sgDrag = { axis: axisEl.dataset.axis, x: e.clientX, y: e.clientY };
        try { axisEl.setPointerCapture(e.pointerId); } catch (err) {}
      });
      axisEl.addEventListener("pointermove", function (e) {
        if (!sgDrag || sgDrag.axis !== axisEl.dataset.axis) return;
        var dx = e.clientX - sgDrag.x, dy = e.clientY - sgDrag.y;
        if (!dx && !dy) return;
        sgDrag.x = e.clientX; sgDrag.y = e.clientY;
        var delta = (dx - dy) * 0.02;
        var w = engWin();
        try {
          if (w) {
            if (sgMode === "move" && typeof w.nudgeSurf === "function") {
              w.nudgeSurf(sgDrag.axis === "x" ? delta : 0, sgDrag.axis === "y" ? delta : 0, sgDrag.axis === "z" ? delta : 0);
            } else if (sgMode === "rotate" && typeof w.rotateSurf === "function") {
              w.rotateSurf(sgDrag.axis === "x" ? delta : 0, sgDrag.axis === "y" ? delta : 0, sgDrag.axis === "z" ? delta : 0);
            }
          }
        } catch (err) {}
        updateSgValues();
      });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
        axisEl.addEventListener(ev, function () { sgDrag = null; });
      });
    });
  }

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

  // Saves are serialized: autosave, manual save and "back" can overlap, and
  // out-of-order writes to the same project file could lose the newest strokes.
  var _saveQueue = Promise.resolve();

  function saveCurrent(silent, opts) {
    var targetId = currentId;
    var targetToken = engineLoadToken;
    if (!targetId) return Promise.resolve();
    // Thumbnails are expensive (extra scene render), so only capture them on
    // an explicit save or when the caller asks for it.
    var wantThumb = !silent || !!(opts && opts.captureThumb);

    function task() {
      var wait = (opts && opts.waitForReady) ? waitForEngineReady(opts.waitMs || 8000) : Promise.resolve(engineReady);
      return wait.then(function (ready) {
        if (!ready || targetToken !== engineLoadToken) {
          if (!ready && !silent) toast("El motor aún está cargando");
          return;
        }
        var w = frame.contentWindow;
        var sdk = w && w.SketchbookSDK;
        var thumb = null;
        if (wantThumb) {
          try { if (w && typeof w.captureSceneThumb === "function") thumb = w.captureSceneThumb(); } catch (e) {}
        }
        var saveFn = sdk && typeof sdk.saveProject === "function"
          ? sdk.saveProject()
          : (sdk && typeof sdk.saveProjectAs === "function" ? sdk.saveProjectAs(currentName()) : null);
        if (saveFn && typeof saveFn.then === "function") {
          return saveFn.then(function (res) {
            if (targetToken !== engineLoadToken) return;
            var p = projects.find(function (x) { return x.id === targetId; });
            var data = res && res.data ? res.data : (res && res.result && res.result.data ? res.result.data : null);
            var hasScene = data && typeof data === "object" && (Array.isArray(data.pages) || Array.isArray(data.strokes) || data.version != null);
            if (p && hasScene) {
              if (thumb) {
                data.thumb = thumb;
                p.thumb = thumb;
              } else if (!hasMeaningfulScene(data)) {
                delete data.thumb;
                p.thumb = null;
              } else if (p.thumb && !data.thumb) {
                data.thumb = p.thumb;
              }
              p.data = data;
              p.updatedAt = Date.now();
              return saveProjectRecord(p).then(function () {
                if (!silent) toast(t("saved"));
              });
            }
            if (!silent) toast("Error al guardar");
            console.warn("saveCurrent: invalid scene data", data);
          });
        }
        if (!silent) toast("Error al guardar");
      });
    }

    var pSave = _saveQueue.then(task, task).catch(function (e) {
      console.error("saveCurrent", e);
      if (!silent) toast("Error al guardar");
    });
    _saveQueue = pSave;
    pendingSavePromise = _saveQueue;
    return pSave;
  }

  function sanitizeFilename(name) {
    var clean = String(name || "feathcraft").replace(/[\/\\:*?"<>|]+/g, "_").trim();
    return clean || "feathcraft";
  }

  function textToB64(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }

  function exportFilePayload(fname, jsonObj) {
    var jsonStr = JSON.stringify(jsonObj, null, 2);
    if (TAURI) {
      return saveExportFile(fname, textToB64(jsonStr)).catch(function (e) {
        console.error("exportFilePayload", e);
        toast("Error al exportar");
      });
    }
    downloadBlob(fname, new Blob([jsonStr], { type: "application/json" }));
    toast((currentLang() === "en" ? "Saved: " : "Guardado: ") + fname);
    return Promise.resolve();
  }

  function downloadProjectAsFile(id, ext) {
    var p = projects.find(function (x) { return x.id === id; });
    if (!p) return Promise.resolve();
    return resolveProjectData(p).then(function (scene) {
      var out = cloneSceneData(scene);
      out.feathcraft = 1;
      out.format = "feathcraft-project";
      out.name = p.name;
      out.updatedAt = p.updatedAt || Date.now();
      if (p.thumb && !out.thumb) out.thumb = p.thumb;
      var suffix = ext === ".json" ? ".json" : ".sk3d";
      return exportFilePayload(sanitizeFilename(p.name) + suffix, out);
    });
  }

  function duplicateProject(id) {
    var p = projects.find(function (x) { return x.id === id; });
    if (!p) return Promise.resolve();
    return resolveProjectData(p).then(function (scene) {
      var copySuffix = currentLang() === "en" ? " (copy)" : " (copia)";
      var copy = {
        id: uid(),
        name: p.name + copySuffix,
        updatedAt: Date.now(),
        data: cloneSceneData(scene),
        thumb: p.thumb || (scene && scene.thumb) || null,
        favorite: false,
        trashed: false
      };
      projects.unshift(copy);
      return saveProjectRecord(copy).then(function () {
        render();
        toast(currentLang() === "en" ? "Duplicated" : "Duplicado");
      });
    });
  }

  function downloadBackupBundle() {
    var list = projects.filter(function (p) { return !p.trashed; });
    if (!list.length) {
      toast(t("empty"));
      return Promise.resolve();
    }
    return Promise.all(list.map(function (p) {
      return resolveProjectData(p).then(function (scene) {
        return {
          id: p.id,
          name: p.name,
          updatedAt: p.updatedAt,
          favorite: !!p.favorite,
          thumb: p.thumb || (scene && scene.thumb) || null,
          data: cloneSceneData(scene)
        };
      });
    })).then(function (resolved) {
      var dateTag = new Date().toISOString().slice(0, 10);
      var fname = "feathcraft-backup-" + dateTag + ".feathcraft";
      return exportFilePayload(fname, {
        format: "feathcraft-backup",
        version: 1,
        exportedAt: Date.now(),
        projects: resolved
      });
    });
  }

  function normalizeImportedScene(raw) {
    if (!raw) return null;
    if (Array.isArray(raw)) {
      if (raw.length && raw[0] && Array.isArray(raw[0].pts)) {
        return { version: 4.3, curPage: 0, pages: [{ strokes: raw, views: [] }], strokes: raw };
      }
      return null;
    }
    if (typeof raw !== "object") return null;
    var candidate = raw;
    if (raw.data && typeof raw.data === "object" && !Array.isArray(raw.data) &&
        (Array.isArray(raw.data.pages) || Array.isArray(raw.data.strokes) || raw.data.version != null || raw.data.surf || raw.data.cam)) {
      candidate = raw.data;
    }
    if (Array.isArray(candidate.pages) || Array.isArray(candidate.strokes) || candidate.version != null || candidate.surf || candidate.cam || candidate.layers) {
      return candidate;
    }
    return null;
  }

  function parseImportedFile(rawText, filename) {
    var cleanText = String(rawText || "").replace(/^\uFEFF/, "").trim();
    if (!cleanText) return null;
    var parsed = JSON.parse(cleanText);
    var baseName = String(filename || "").replace(/\.(sk3d|feathcraft|json)$/i, "").trim() || "Proyecto importado";

    // 1. Multi-project backup bundle: { format: 'feathcraft-backup', projects: [...] } or array of project records
    if (parsed && !Array.isArray(parsed) && parsed.format === "feathcraft-backup" && Array.isArray(parsed.projects)) {
      var items = [];
      parsed.projects.forEach(function (item) {
        if (!item || typeof item !== "object") return;
        var sc = normalizeImportedScene(item.data || item);
        if (sc) {
          items.push({
            name: (typeof item.name === "string" && item.name.trim()) ? item.name.trim() : baseName,
            favorite: !!item.favorite,
            thumb: item.thumb || sc.thumb || null,
            data: sc
          });
        }
      });
      return items.length ? { kind: "backup", items: items } : null;
    }

    if (Array.isArray(parsed)) {
      if (parsed.length && parsed[0] && Array.isArray(parsed[0].pts)) {
        var wrapped = normalizeImportedScene(parsed);
        return wrapped ? { kind: "single", name: baseName, favorite: false, thumb: null, data: wrapped } : null;
      }
      var arrItems = [];
      parsed.forEach(function (item) {
        if (!item || typeof item !== "object") return;
        var sc = normalizeImportedScene(item.data || item);
        if (sc) {
          arrItems.push({
            name: (typeof item.name === "string" && item.name.trim()) ? item.name.trim() : baseName,
            favorite: !!item.favorite,
            thumb: item.thumb || sc.thumb || null,
            data: sc
          });
        }
      });
      return arrItems.length ? { kind: "backup", items: arrItems } : null;
    }

    // 2. Single project (Tauri wrapped { id, name, data }, feathcraft-project, or Sketch3D scene)
    var scene = normalizeImportedScene(parsed);
    if (!scene) return null;
    var resolvedName = (parsed && typeof parsed.name === "string" && parsed.name.trim()) ? parsed.name.trim() : baseName;
    var resolvedThumb = (parsed && parsed.thumb) || scene.thumb || null;
    return {
      kind: "single",
      name: resolvedName,
      favorite: !!(parsed && parsed.favorite),
      thumb: resolvedThumb,
      data: scene
    };
  }

  function importFileObject(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var res = parseImportedFile(reader.result, file.name);
        if (!res) {
          toast(currentLang() === "en"
            ? "Unsupported file. Use .sk3d, .json or a feathcraft backup"
            : "Archivo no compatible. Usa .sk3d, .json o respaldo de feathcraft");
          return;
        }
        clearTimeout(autosaveTimer);
        pendingSavePromise.catch(function () {}).then(function () {
          if (res.kind === "backup") {
            var created = res.items.map(function (it) {
              return {
                id: uid(),
                name: it.name,
                updatedAt: Date.now(),
                data: it.data,
                thumb: it.thumb || null,
                favorite: !!it.favorite,
                trashed: false
              };
            });
            for (var i = created.length - 1; i >= 0; i--) projects.unshift(created[i]);
            saveProjects().catch(function (err) { console.error("save backup import", err); });
            if (currentId) showDesktop();
            else render();
            toast((created.length) + (currentLang() === "en" ? " projects imported" : " proyectos importados"));
            return;
          }
          var p = {
            id: uid(),
            name: res.name,
            updatedAt: Date.now(),
            data: res.data,
            thumb: res.thumb || null,
            favorite: !!res.favorite,
            trashed: false
          };
          projects.unshift(p);
          currentId = p.id;
          document.getElementById("editorTitle").textContent = p.name;
          showEditor();
          startEngine(res.data);
          saveProjectRecord(p).catch(function (err) { console.error("save imported project", err); });
          render();
          toast(currentLang() === "en" ? "File opened" : "Archivo abierto");
        });
      } catch (err) {
        console.error("import", err);
        toast(currentLang() === "en"
          ? "Invalid file. Use .sk3d or .json"
          : "Archivo inválido. Usa .sk3d o .json");
      }
    };
    reader.readAsText(file);
  }

  // Autosave is event-driven (scheduleAutosave on stroke/history/layer events);
  // a 30s interval on top of it only re-serialized the same scene.

  function flushCurrentSave() {
    if (!currentId || !engineReady || isLoadingProject) return;
    var editor = document.getElementById("editor");
    if (editor && !editor.classList.contains("hidden")) saveCurrent(true);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flushCurrentSave();
  });
  window.addEventListener("pagehide", flushCurrentSave);
  window.addEventListener("beforeunload", flushCurrentSave);

  // Global Cmd/Ctrl+S shortcut inside the editor
  window.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && String(e.key || "").toLowerCase() === "s") {
      if (currentId) {
        e.preventDefault();
        saveCurrent(false, { waitForReady: true, waitMs: 8000 });
      }
    }
  });

  var isLeavingEditor = false;
  document.getElementById("backBtn").addEventListener("click", function () {
    if (isLeavingEditor) return;
    var leavingId = currentId;
    clearTimeout(autosaveTimer);
    if (leavingId) {
      isLeavingEditor = true;
      // Wait for the engine if it is still loading, and refresh the library
      // thumbnail while leaving. Never tear down the iframe mid-save.
      saveCurrent(true, { waitForReady: true, waitMs: 8000, captureThumb: true }).catch(function () {}).then(function () {
        isLeavingEditor = false;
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
  var galleryNewBtn = document.getElementById("galleryNewBtn");
  if (galleryNewBtn) galleryNewBtn.addEventListener("click", newProject);
  var galleryImportBtn = document.getElementById("galleryImportBtn");
  if (galleryImportBtn) galleryImportBtn.addEventListener("click", function () { document.getElementById("importInput").click(); });
  var galleryBackupBtn = document.getElementById("galleryBackupBtn");
  if (galleryBackupBtn) galleryBackupBtn.addEventListener("click", function () { downloadBackupBundle(); });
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
    if (file) importFileObject(file);
    e.target.value = "";
  });

  // Drag & drop .sk3d / .json / .feathcraft onto Gallery
  var desktopEl = document.getElementById("desktop");
  if (desktopEl) {
    desktopEl.addEventListener("dragover", function (e) {
      if (desktopEl.classList.contains("hidden")) return;
      e.preventDefault();
      desktopEl.classList.add("drop-active");
    });
    desktopEl.addEventListener("dragleave", function (e) {
      if (e.target === desktopEl || !desktopEl.contains(e.relatedTarget)) {
        desktopEl.classList.remove("drop-active");
      }
    });
    desktopEl.addEventListener("drop", function (e) {
      if (desktopEl.classList.contains("hidden")) return;
      e.preventDefault();
      desktopEl.classList.remove("drop-active");
      var files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length) importFileObject(files[0]);
    });
  }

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
    // Right-hand interface
    var rhSec = document.createElement("div");
    rhSec.className = "sheet-section";
    var rhLbl = document.createElement("div");
    rhLbl.className = "sheet-section-label";
    rhLbl.textContent = t("rightHand");
    rhSec.appendChild(rhLbl);
    var rhRow = document.createElement("div");
    rhRow.className = "sheet-row";
    [true, false].forEach(function (val) {
      var btn = document.createElement("button");
      btn.className = "sheet-btn" + (isRightHand() === val ? " active" : "");
      btn.textContent = val ? t("on") : t("off");
      btn.addEventListener("click", function () {
        applyRightHand(val);
        renderSettings();
        toast(t("saved"));
      });
      rhRow.appendChild(btn);
    });
    rhSec.appendChild(rhRow);
    body.appendChild(rhSec);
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
    // Backup & Import
    var bkSec = document.createElement("div");
    bkSec.className = "sheet-section";
    var bkLbl = document.createElement("div");
    bkLbl.className = "sheet-section-label";
    bkLbl.textContent = currentLang() === "en" ? "Library & Files" : "Biblioteca y Archivos";
    bkSec.appendChild(bkLbl);
    var bkRow = document.createElement("div");
    bkRow.className = "sheet-row";
    var bkExp = document.createElement("button");
    bkExp.className = "sheet-btn";
    bkExp.textContent = currentLang() === "en" ? "Export backup" : "Exportar respaldo";
    bkExp.addEventListener("click", function () {
      closeSheet();
      downloadBackupBundle();
    });
    var bkImp = document.createElement("button");
    bkImp.className = "sheet-btn";
    bkImp.textContent = currentLang() === "en" ? "Open file…" : "Abrir archivo…";
    bkImp.addEventListener("click", function () {
      closeSheet();
      var inp = document.getElementById("importInput");
      if (inp) inp.click();
    });
    bkRow.appendChild(bkExp);
    bkRow.appendChild(bkImp);
    bkSec.appendChild(bkRow);
    body.appendChild(bkSec);

    // About & Support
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
    var kofiLink = document.createElement("a");
    kofiLink.className = "sheet-donate-btn";
    kofiLink.href = "https://ko-fi.com/kipzitox";
    kofiLink.target = "_blank";
    kofiLink.rel = "noopener noreferrer";
    kofiLink.innerHTML =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/>' +
        '<path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/>' +
        '<path d="M9.5 11.8c0-.9.8-1.6 1.7-1.6.5 0 .9.2 1.3.6.4-.4.8-.6 1.3-.6.9 0 1.7.7 1.7 1.6 0 1.4-1.7 2.5-3 3.5-1.3-1-3-2.1-3-3.5z" fill="currentColor" stroke="none"/>' +
      "</svg>" +
      "<span>" + (currentLang() === "en" ? "Support feathcraft on Ko-fi" : "Apoyar en Ko-fi") + "</span>";
    abSec.appendChild(kofiLink);
    body.appendChild(abSec);
    // Clear all (2-step inline confirmation)
    var clBtn = document.createElement("button");
    clBtn.className = "sheet-btn danger";
    clBtn.textContent = t("clearAll");
    var clTimer = null;
    clBtn.addEventListener("click", function () {
      if (!clBtn.dataset.confirming) {
        clBtn.dataset.confirming = "1";
        clBtn.textContent = t("clearConfirm");
        clearTimeout(clTimer);
        clTimer = setTimeout(function () {
          delete clBtn.dataset.confirming;
          clBtn.textContent = t("clearAll");
        }, 3200);
        return;
      }
      clearTimeout(clTimer);
      projects = [];
      saveProjects();
      render();
      closeSheet();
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
    // re-apply persisted theme/language/layout once settings are in
    applyTheme(currentTheme());
    applyRightHand(isRightHand());
    applyLang();
    render();
  });
})();
