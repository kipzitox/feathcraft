// ── PersistenceManager — save/load, IndexedDB autosave ──────────
// Owns: sceneData, loadData, loadAllPages, saveFile, loadFile,
//   idbSave, idbLoad, _idb, autosave interval
// Dependencies (global): strokes, pages, curPage, clearAll,
//   applyLayerVisibility, showMergeLayerRow, buildTube, buildCap,
//   computeVels, scene, surf*, buildSurf, toast, renderer, activeCam,
//   markDirty, refreshPageStrip, refreshViewStrip, THREE

function _serializeStroke(s) {
  return {
    pts: s.pts.map(function (p) { return { x: p.x, y: p.y, z: p.z }; }),
    color: s.color, sz: s.sz, op: s.op, flat: s.flat,
    tex: s.tex || 'solid',
    layer: s.layer != null ? s.layer : 1,
    mx: s.mesh.matrix.elements.slice()
  };
}

function sceneData() {
  // Current page strokes live in pages[curPage]; the old top-level `strokes`
  // copy doubled the payload of every save. Legacy files are still readable
  // through the `data.strokes` fallbacks in loadData/loadAllPages.
  var allPages = pages.map(function (pg, i) {
    var pgViews = pg.views || [];
    if (i === curPage) {
      return { strokes: strokes.map(_serializeStroke), views: pgViews };
    }
    return { strokes: (pg.strokes || []), views: pgViews };
  });
  return {
    version: 4.3, curPage: curPage, pages: allPages,
    surf: {
      type: (surfType === 'loft' || surfType === 'none') ? 'plane' : surfType,
      plane: curPlane, px: surfPos.x, py: surfPos.y, pz: surfPos.z,
      rx: surfEuler.x, ry: surfEuler.y, rz: surfEuler.z,
      sc: surfScale, sax: surfScaleAxes.x, say: surfScaleAxes.y, saz: surfScaleAxes.z
    },
    cam: {
      theta: cam.theta, phi: cam.phi, radius: cam.radius,
      tx: cam.target.x, ty: cam.target.y, tz: cam.target.z,
      ortho: !!useOrtho, orthoZoom: orthoZoom
    },
    layers: {
      active: typeof activeLayer !== 'undefined' ? activeLayer : 0,
      visible: typeof layerVisible !== 'undefined' ? layerVisible.slice() : [true, true, true, true],
      names: typeof layerNames !== 'undefined' ? layerNames.slice() : ['Capa 1', 'Capa 2', 'Capa 3', 'Fusionada'],
      colors: typeof layerColors !== 'undefined' ? layerColors.slice() : ['#b03020', '#1a1a2e', '#1a9940', '#8b5cf6']
    }
  };
}

function _applySurfFromData(surf) {
  if (surf) {
    surfType = surf.type || 'plane';
    curPlane = surf.plane || 'xz';
    surfPos.set(surf.px || 0, surf.py || 0, surf.pz || 0);
    surfEuler.set(surf.rx || 0, surf.ry || 0, surf.rz || 0);
    surfScale = surf.sc || 2.0;
    surfScaleAxes.set(surf.sax || 1, surf.say || 1, surf.saz || 1);
  } else {
    surfType = 'plane';
    curPlane = 'xz';
    surfPos.set(0, 0, 0);
    surfEuler.set(0, 0, 0);
    surfScale = 2.0;
    surfScaleAxes.set(1, 1, 1);
  }
  if (typeof surfGroup !== 'undefined' && surfGroup) surfGroup.visible = true;
  buildSurf();
  if (typeof syncSurf === 'function') syncSurf();
  document.querySelectorAll('[data-surf]').forEach(function (b) { b.classList.toggle('on', b.dataset.surf === surfType); });
  document.querySelectorAll('[data-plane]').forEach(function (b) { b.classList.toggle('on', b.dataset.plane === curPlane); });
  var _pl = { 'xz': 'Front', 'xy': 'Top', 'yz': 'Side' };
  ['pb-cyc-plane', 'pb-cyc-plane2', 'sb-cyc-plane'].forEach(function (id) {
    var b = document.getElementById(id); if (b) b.textContent = _pl[curPlane] || curPlane;
  });
  var _sf = { 'plane': 'Pln', 'cube': 'Cub', 'cylinder': 'Cyl', 'sphere': 'Sph', 'cone': 'Con', 'loft': 'Lft', 'none': 'Off' };
  ['pb-cyc-surf', 'pb-cyc-surf2', 'sb-cyc-surf'].forEach(function (id) {
    var b = document.getElementById(id); if (b) b.textContent = _sf[surfType] || 'Pln';
  });
  var bsurf = document.getElementById('bsurf'); if (bsurf) bsurf.classList.add('on');
  var pbsurf = document.getElementById('pb-surf'); if (pbsurf) pbsurf.classList.add('on');
}

function loadData(data) {
  data = data || {};
  clearAll();
  if (data.surf) _applySurfFromData(data.surf);
  if (data.strokes && data.strokes.length) {
    var prevTex = (typeof brushTexture !== 'undefined') ? brushTexture : 'solid';
    data.strokes.forEach(function (s) {
      if (!s || !Array.isArray(s.pts) || !s.pts.length) return;
      var pts = s.pts.map(function (p) { return new THREE.Vector3(p.x, p.y, p.z); });
      var vels = computeVels(pts), g = new THREE.Group();
      if (typeof brushTexture !== 'undefined') brushTexture = s.tex || 'solid';
      var tube = buildTube(pts, vels, s.color, s.sz, s.op, s.flat || false);
      if (tube) g.add(tube);
      if (!(s.flat || false)) { g.add(buildCap(pts[0], s.color, s.sz, s.op)); g.add(buildCap(pts[pts.length - 1], s.color, s.sz, s.op)); }
      if (s.mx) { g.matrix.fromArray(s.mx); g.matrix.decompose(g.position, g.quaternion, g.scale); g.matrixAutoUpdate = false; }
      scene.add(g);
      strokes.push({ pts: pts, vels: vels, color: s.color, sz: s.sz, op: s.op, flat: s.flat || false, tex: s.tex || 'solid', layer: s.layer != null ? s.layer : 1, mesh: g, _depthKey: '' });
    });
    if (typeof brushTexture !== 'undefined') brushTexture = prevTex;
  }
  applyLayerVisibility();
  showMergeLayerRow(typeof getLayerCount === 'function' ? getLayerCount() > 1 && strokes.some(function (s) { return s.layer === getLayerCount() - 1; }) : strokes.some(function (s) { return s.layer === 3; }));
}

function loadAllPages(data) {
  data = data || {};

  // Cancel any active transitions or modes from a previous project
  if (typeof _fpsMode !== 'undefined' && _fpsMode && window._exitFps) window._exitFps();
  if (typeof _vwLerp !== 'undefined' && _vwLerp) { cancelAnimationFrame(_vwLerp); _vwLerp = null; }
  if (typeof _orthoLerp !== 'undefined' && _orthoLerp) { cancelAnimationFrame(_orthoLerp); _orthoLerp = null; }
  if (window._loftGeo) { window._loftGeo.dispose(); window._loftGeo = null; }
  window._loftCen = null;

  clearAll();

  // Reset or restore layers cleanly
  if (data.layers && Array.isArray(data.layers.visible) && data.layers.visible.length) {
    layerVisible.length = 0;
    data.layers.visible.forEach(function (v) { layerVisible.push(v !== false); });
    layerNames.length = 0;
    (data.layers.names || []).forEach(function (n) { layerNames.push(n); });
    layerColors.length = 0;
    (data.layers.colors || []).forEach(function (c) { layerColors.push(c); });
    if (typeof _ensureLayerArrays === 'function') _ensureLayerArrays();
    activeLayer = Math.max(0, Math.min(layerVisible.length - 1, (data.layers.active | 0)));
  } else if (typeof layerVisible !== 'undefined') {
    layerVisible.length = 0;
    [true, true, true, true].forEach(function (v) { layerVisible.push(v); });
    layerNames.length = 0;
    ['Capa 1', 'Capa 2', 'Capa 3', 'Fusionada'].forEach(function (n) { layerNames.push(n); });
    layerColors.length = 0;
    if (typeof DEFAULT_LAYER_COLORS !== 'undefined') {
      DEFAULT_LAYER_COLORS.slice(0, 4).forEach(function (c) { layerColors.push(c); });
    }
    activeLayer = 0;
  }

  // Always reset surface to project's surf (or default plane for a new drawing)
  _applySurfFromData(data.surf || null);

  // Always reset camera to project's cam (or default view for a new drawing)
  if (data.cam) {
    cam.theta = data.cam.theta != null ? data.cam.theta : -Math.PI / 2;
    cam.phi = data.cam.phi != null ? data.cam.phi : Math.PI / 2;
    cam.radius = data.cam.radius != null ? data.cam.radius : 10;
    cam.target.set(data.cam.tx || 0, data.cam.ty || 0, data.cam.tz || 0);
    useOrtho = !!data.cam.ortho;
    orthoZoom = data.cam.orthoZoom || 8;
  } else {
    cam.theta = -Math.PI / 2;
    cam.phi = Math.PI / 2;
    cam.radius = 10;
    cam.target.set(0, 0, 0);
    useOrtho = false;
    orthoZoom = 8;
  }
  if (typeof syncOrtho === 'function') syncOrtho();
  if (typeof updCam === 'function') updCam();
  var pTxt = useOrtho ? 'ORTHO' : 'PERSP';
  ['bpersp', 'nav-persp', 'pb-nav-persp'].forEach(function (id) {
    var b = document.getElementById(id);
    if (b) { b.textContent = pTxt; b.classList.toggle('on', useOrtho); }
  });

  // Reset pages cleanly
  pages.length = 0;
  curPage = 0;
  if (data.pages && data.pages.length) {
    data.pages.forEach(function (pg) { pages.push({ strokes: pg.strokes || [], thumb: null, views: pg.views || [] }); });
    curPage = Math.min(data.curPage || 0, pages.length - 1);
    var pg = pages[curPage];
    if (pg && pg.strokes && pg.strokes.length) {
      loadData(Object.assign({}, data, { surf: null, strokes: pg.strokes }));
    } else {
      applyLayerVisibility();
      showMergeLayerRow(false);
    }
  } else if (data.strokes && data.strokes.length) {
    loadData(Object.assign({}, data, { surf: null }));
    pages.push({
      strokes: data.strokes,
      thumb: null,
      views: []
    });
  } else {
    pages.push({ strokes: [], thumb: null, views: [] });
    applyLayerVisibility();
    showMergeLayerRow(false);
  }

  if (typeof setActiveLayer === 'function') setActiveLayer(activeLayer);
  if (typeof emitLayerChanged === 'function') emitLayerChanged();
  if (typeof setMode === 'function') setMode('draw');
  refreshPageStrip();
  refreshViewStrip();
  if (typeof emitHistory === 'function') emitHistory();
  markDirty();
}

function captureSceneThumb() {
  var saved = [];
  function hideObj(obj) {
    if (!obj) return;
    saved.push({ obj: obj, vis: obj.visible });
    obj.visible = false;
  }
  var prevFog = (typeof scene !== 'undefined' && scene) ? scene.fog : null;
  try {
    if (typeof renderer === 'undefined' || !renderer || !renderer.domElement) return null;
    if (typeof strokes === 'undefined' || !strokes.length) {
      var anyOtherPage = typeof pages !== 'undefined' && Array.isArray(pages) && pages.some(function (pg) {
        return pg && pg.strokes && pg.strokes.length > 0;
      });
      if (!anyOtherPage) return null;
    }
    hideObj(typeof gridH !== 'undefined' ? gridH : null);
    hideObj(typeof axisGroup !== 'undefined' ? axisGroup : null);
    hideObj(typeof surfGroup !== 'undefined' ? surfGroup : null);
    hideObj(typeof scaleBarGroup !== 'undefined' ? scaleBarGroup : null);
    hideObj(typeof _sbMesh !== 'undefined' ? _sbMesh : null);
    hideObj(typeof prevGroup !== 'undefined' ? prevGroup : null);
    hideObj(typeof _hoverHighlight !== 'undefined' ? _hoverHighlight : null);
    hideObj(typeof _fpsPlaneGroup !== 'undefined' ? _fpsPlaneGroup : null);
    if (typeof selHighlights !== 'undefined' && Array.isArray(selHighlights)) {
      for (var h = 0; h < selHighlights.length; h++) hideObj(selHighlights[h]);
    }
    if (scene) scene.fog = null;
    renderer.render(scene, activeCam());
    var src = renderer.domElement;
    var tw = 160, th = 112;
    var tmp = document.createElement('canvas');
    tmp.width = tw; tmp.height = th;
    var tc = tmp.getContext('2d');
    if (!tc) return null;
    tc.fillStyle = (typeof BG_COL !== 'undefined' && BG_COL && BG_COL.getStyle) ? BG_COL.getStyle() : '#f7f5f9';
    tc.fillRect(0, 0, tw, th);
    var sw = src.width || tw, sh = src.height || th;
    var sAsp = sw / sh, tAsp = tw / th;
    var dx = 0, dy = 0, dw = tw, dh = th;
    if (sAsp > tAsp) {
      dh = Math.round(tw / sAsp);
      dy = Math.round((th - dh) / 2);
    } else {
      dw = Math.round(th * sAsp);
      dx = Math.round((tw - dw) / 2);
    }
    tc.drawImage(src, 0, 0, sw, sh, dx, dy, dw, dh);
    return tmp.toDataURL('image/jpeg', 0.65);
  } catch (e) {
    return null;
  } finally {
    if (typeof scene !== 'undefined' && scene) scene.fog = prevFog;
    for (var k = 0; k < saved.length; k++) saved[k].obj.visible = saved[k].vis;
    try { renderer.render(scene, activeCam()); } catch (e) {}
  }
}
window.captureSceneThumb = captureSceneThumb;

function normalizeSceneData(raw) {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    if (raw.length && raw[0] && Array.isArray(raw[0].pts)) {
      return { version: 4.3, curPage: 0, pages: [{ strokes: raw, views: [] }], strokes: raw };
    }
    return null;
  }
  if (typeof raw !== 'object') return null;
  var candidate = raw;
  if (raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data) &&
      (Array.isArray(raw.data.pages) || Array.isArray(raw.data.strokes) || raw.data.version != null || raw.data.surf || raw.data.cam)) {
    candidate = raw.data;
  }
  if (Array.isArray(candidate.pages) || Array.isArray(candidate.strokes) || candidate.version != null || candidate.surf || candidate.cam || candidate.layers) {
    return candidate;
  }
  return null;
}
window.normalizeSceneData = normalizeSceneData;

function _doSaveFile(name, ext) {
  var thumb = captureSceneThumb();
  var data = sceneData();
  if (thumb) data.thumb = thumb;
  data.feathcraft = 1;
  data.name = name || 'sketch3d';
  data.updatedAt = Date.now();
  var fileExt = (ext === 'sk3d' || ext === '.sk3d') ? '.sk3d' : '.json';
  var b = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  var u = URL.createObjectURL(b);
  var a = document.createElement('a'); a.href = u; a.download = (name || 'sketch3d') + fileExt; a.click();
  setTimeout(function () { try { URL.revokeObjectURL(u); } catch (e) {} }, 1500);
  toast('Saved');
  return data;
}

function saveFileWithName(defaultName, onComplete) {
  var snmod = document.getElementById('save-name-modal');
  var inp = document.getElementById('save-name-input');
  inp.value = defaultName || 'sketch3d';
  snmod._onComplete = onComplete || null;
  snmod.classList.add('vis');
  inp.focus(); inp.select();
}

function saveFile() { saveFileWithName('sketch3d', null); }
function loadFile() { document.getElementById('filein').click(); }

document.getElementById('filein').addEventListener('change', function () {
  var f = this.files[0]; if (!f) return;
  var r = new FileReader();
  r.onload = function (ev) {
    try {
      var parsed = JSON.parse(String(ev.target.result || '').replace(/^\uFEFF/, ''));
      var normalized = normalizeSceneData(parsed);
      if (!normalized) { toast('Invalid file'); return; }
      loadAllPages(normalized);
      if (window.SketchbookEventBus && typeof window.SketchbookEventBus.emit === 'function') {
        window.SketchbookEventBus.emit('projectLoaded', {
          data: normalized,
          external: true,
          name: (parsed && typeof parsed.name === 'string' && parsed.name) || f.name.replace(/\.(sk3d|feathcraft|json)$/i, '')
        });
      }
      toast('Loaded');
    } catch (e) { toast('Invalid file'); }
  };
  r.readAsText(f); this.value = '';
});

// ── IndexedDB auto-save ────────────────────────────────────────
var _idb = null;
var _idbReadyCallbacks = [];
function _onIdbReady(cb) { if (_idb) { cb(_idb); } else { _idbReadyCallbacks.push(cb); } }

(function () {
  try {
    var req = indexedDB.open('sketch3d', 1);
    req.onupgradeneeded = function (e) {
      var db = e.target.result;
      if (!db.objectStoreNames.contains('autosave')) db.createObjectStore('autosave');
    };
    req.onsuccess = function (e) {
      _idb = e.target.result;
      try {
        var old = localStorage.getItem('sk3d_auto');
        if (old) {
          var tx = _idb.transaction('autosave', 'readwrite');
          tx.objectStore('autosave').put(old, 'sk3d_auto');
          localStorage.removeItem('sk3d_auto');
        }
      } catch (e2) {}
      var cbs = _idbReadyCallbacks.splice(0);
      for (var i = 0; i < cbs.length; i++) { try { cbs[i](_idb); } catch (e3) {} }
    };
    req.onerror = function () { _idb = null; };
  } catch (e) { _idb = null; }
})();

function _isHostManaged() {
  return !!(window.__HOST_MANAGED__ || (window.parent !== window) || /[?&]managed=1/.test(location.search));
}

function idbSave(dataStr) {
  // In host-managed mode (feathcraft shell) the shell owns per-project
  // persistence. Writing the shared sk3d_auto key would leak drawings across
  // projects and trigger the engine's restore modal on next open.
  if (_isHostManaged()) return;
  if (_idb) {
    try {
      var tx = _idb.transaction('autosave', 'readwrite');
      tx.objectStore('autosave').put(dataStr, 'sk3d_auto');
      return;
    } catch (e) {}
  }
  try { localStorage.setItem('sk3d_auto', dataStr); } catch (e) {}
}

function idbLoad(cb) {
  if (_idb) {
    try {
      var tx = _idb.transaction('autosave', 'readonly');
      var req = tx.objectStore('autosave').get('sk3d_auto');
      req.onsuccess = function (e) { cb(e.target.result || null); };
      req.onerror = function () { cb(null); };
      return;
    } catch (e) {}
  }
  try { cb(localStorage.getItem('sk3d_auto')); } catch (e) { cb(null); }
}

(function () {
  if (_isHostManaged()) {
    // Host shell handles saves; expose a no-op so callers don't break.
    window._flushAutosave = function () {};
    return;
  }
  setInterval(function () { try { idbSave(JSON.stringify(sceneData())); } catch (e) {} }, 30000);
  var _lastSaveAt = 0;
  function _flushSave() {
    try {
      var now = Date.now(); if (now - _lastSaveAt < 500) return;
      _lastSaveAt = now;
      var str = JSON.stringify(sceneData());
      try { localStorage.setItem('sk3d_auto', str); } catch (e) {}
      try { idbSave(str); } catch (e) {}
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') _flushSave();
  });
  window.addEventListener('pagehide', _flushSave);
  window.addEventListener('beforeunload', _flushSave);
  window._flushAutosave = _flushSave;
})();
