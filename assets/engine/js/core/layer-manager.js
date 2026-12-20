// ── LayerManager — dynamic layers, visibility, merge ─────────────
// Owns: activeLayer, layerVisible, layerNames, layerColors,
//   setActiveLayer, setLayerVisible, addLayer, deleteLayer,
//   getLayerCount, applyLayerVisibility, showMergeLayerRow, mergeLayer
// Dependencies (global): strokes, scene, markDirty, toast,
//   _undoStack, _redoStack, redoStack, document, THREE,
//   buildTube, buildCap

var DEFAULT_LAYER_COLORS = ['#b03020', '#1a1a2e', '#1a9940', '#8b5cf6', '#f59e0b', '#06b6d4', '#ec4899', '#84cc16'];
var activeLayer = 0;
var layerVisible = [true, true, true, true];
var layerNames = ['Capa 1', 'Capa 2', 'Capa 3', 'Fusionada'];
var layerColors = DEFAULT_LAYER_COLORS.slice(0, 4);

function getLayerCount() { return layerVisible.length; }

function _ensureLayerArrays() {
  var n = getLayerCount();
  while (layerNames.length < n) layerNames.push('Capa ' + (layerNames.length + 1));
  while (layerColors.length < n) layerColors.push(DEFAULT_LAYER_COLORS[layerColors.length % DEFAULT_LAYER_COLORS.length]);
  if (layerNames.length > n) layerNames.length = n;
  if (layerColors.length > n) layerColors.length = n;
}

function emitLayerChanged() {
  _ensureLayerArrays();
  if (window.SketchbookEventBus) {
    window.SketchbookEventBus.emit('layerChanged', {
      activeLayer: activeLayer,
      layerVisible: layerVisible.slice(),
      layerNames: layerNames.slice(),
      layerColors: layerColors.slice(),
      layerCount: getLayerCount()
    });
  }
}

function setActiveLayer(i) {
  i = Math.max(0, Math.min(getLayerCount() - 1, i | 0));
  activeLayer = i;
  for (var j = 0; j < getLayerCount(); j++) {
    var tb = document.getElementById('tb-lrow' + j);
    if (tb) tb.classList.toggle('active', j === i);
  }
  var dot = document.getElementById('pb-layer-dot');
  if (dot) dot.style.background = layerColors[i] || '#1a1a2e';
  emitLayerChanged();
}

function setLayerVisible(i, v) {
  if (i < 0 || i >= getLayerCount()) return;
  layerVisible[i] = !!v;
  var tbeye = document.getElementById('tb-leye' + i);
  if (tbeye) { tbeye.textContent = v ? '◉' : '○'; tbeye.classList.toggle('vis', !!v); }
  applyLayerVisibility();
  emitLayerChanged();
}

function ensureLayerCount(min) {
  while (getLayerCount() < min) addLayer();
}

function applyLayerVisibility() {
  var maxLayer = -1;
  strokes.forEach(function (s) { var l = s.layer != null ? s.layer : 1; if (l > maxLayer) maxLayer = l; });
  if (maxLayer >= getLayerCount()) ensureLayerCount(maxLayer + 1);
  var n = getLayerCount();
  strokes.forEach(function (s) {
    var layer = s.layer != null ? s.layer : 1;
    if (layer < 0) layer = 0;
    if (layer >= n) layer = n - 1;
    s.mesh.visible = layerVisible[layer] !== false;
  });
  markDirty();
}

function addLayer(name) {
  var idx = getLayerCount();
  var color = DEFAULT_LAYER_COLORS[idx % DEFAULT_LAYER_COLORS.length];
  var base = name;
  if (!base) {
    var n = 1;
    while (layerNames.indexOf('Capa ' + n) !== -1) n++;
    base = 'Capa ' + n;
  }
  layerVisible.push(true);
  layerNames.push(base);
  layerColors.push(color);
  emitLayerChanged();
  return idx;
}

function deleteLayer(i) {
  var n = getLayerCount();
  if (n <= 1) { if (typeof toast === 'function') toast('No se puede eliminar la última capa'); return false; }
  i = i | 0;
  if (i < 0 || i >= n) return false;

  // Remove strokes on deleted layer from scene and strokes array
  var removed = [];
  for (var si = strokes.length - 1; si >= 0; si--) {
    var s = strokes[si];
    var sl = s.layer != null ? s.layer : 1;
    if (sl === i) {
      removed.push(s);
      if (s.mesh) scene.remove(s.mesh);
      strokes.splice(si, 1);
    }
  }

  // Reindex strokes above deleted layer
  strokes.forEach(function (s) {
    var sl = s.layer != null ? s.layer : 1;
    if (sl > i) s.layer = sl - 1;
  });

  // Fix undo stack layer references (best-effort)
  if (typeof _undoStack !== 'undefined') {
    _undoStack.forEach(function (a) { _fixActionLayerRef(a, i); });
  }
  if (typeof _redoStack !== 'undefined') {
    _redoStack.forEach(function (a) { _fixActionLayerRef(a, i); });
  }

  layerVisible.splice(i, 1);
  layerNames.splice(i, 1);
  layerColors.splice(i, 1);

  if (activeLayer >= getLayerCount()) activeLayer = getLayerCount() - 1;
  else if (activeLayer > i) activeLayer = activeLayer - 1;
  if (activeLayer < 0) activeLayer = 0;

  applyLayerVisibility();
  markDirty();
  emitLayerChanged();
  if (typeof toast === 'function') toast('Capa eliminada');
  return true;
}

function _fixActionLayerRef(a, deletedIdx) {
  if (!a) return;
  function fixStroke(s) {
    if (s && s.layer != null) {
      if (s.layer === deletedIdx) s.layer = Math.max(0, deletedIdx - 1);
      else if (s.layer > deletedIdx) s.layer = s.layer - 1;
    }
  }
  if (a.stroke) fixStroke(a.stroke);
  if (a.mergedStroke) fixStroke(a.mergedStroke);
  if (Array.isArray(a.origStrokes)) a.origStrokes.forEach(fixStroke);
  if (Array.isArray(a.replacedMerged)) a.replacedMerged.forEach(fixStroke);
  if (Array.isArray(a.strokes)) a.strokes.forEach(fixStroke);
  if (a.srcLayer != null) {
    if (a.srcLayer === deletedIdx) a.srcLayer = Math.max(0, deletedIdx - 1);
    else if (a.srcLayer > deletedIdx) a.srcLayer = a.srcLayer - 1;
  }
}

function showMergeLayerRow(show) {
  var row = document.getElementById('tb-lrow3');
  if (row) row.style.display = show ? 'flex' : 'none';
}

function mergeLayer(srcLayer, targetLayer) {
  var n = getLayerCount();
  var target = (targetLayer != null) ? (targetLayer | 0) : n - 1; // default: last layer (Fusionada)
  if (srcLayer === target) { if (typeof toast === 'function') toast('Selecciona otra capa'); return; }
  var toMerge = strokes.filter(function (s) { return (s.layer != null ? s.layer : 1) === srcLayer; });
  if (!toMerge.length) { if (typeof toast === 'function') toast('Nada en la capa'); return; }

  var mergedGroup = new THREE.Group();
  toMerge.forEach(function (s) {
    s.mesh.traverse(function (c) {
      if (!c.isMesh || !c.geometry) return;
      var geo = c.geometry.clone();
      geo.applyMatrix4(s.mesh.matrix);
      var mat = c.material.clone();
      var m = new THREE.Mesh(geo, mat);
      m.renderOrder = 3;
      mergedGroup.add(m);
    });
  });
  mergedGroup.matrixAutoUpdate = false;
  mergedGroup.updateMatrix();

  var replacedMerged = strokes.filter(function (s) { return s.layer === target; });
  replacedMerged.forEach(function (s) {
    var idx = strokes.indexOf(s);
    if (idx > -1) strokes.splice(idx, 1);
    scene.remove(s.mesh);
  });

  var savedOrigIndices = [];
  toMerge.forEach(function (s) {
    var idx = strokes.indexOf(s);
    if (idx > -1) savedOrigIndices.push(idx);
    scene.remove(s.mesh);
  });
  savedOrigIndices.sort(function (a, b) { return b - a; }).forEach(function (i) { strokes.splice(i, 1); });

  scene.add(mergedGroup);
  var mergeColor = toMerge[0] ? toMerge[0].color : '#1a1a2e';
  var mergedStroke = { pts: [new THREE.Vector3()], vels: [0], color: mergeColor, sz: 1, op: 1, flat: false, layer: target, mesh: mergedGroup, _depthKey: '' };
  strokes.push(mergedStroke);

  _undoStack.push({ type: 'merge_layer', srcLayer: srcLayer, origStrokes: toMerge, savedOrigIndices: savedOrigIndices, mergedStroke: mergedStroke, replacedMerged: replacedMerged });
  _redoStack.length = 0;
  redoStack.length = 0;

  showMergeLayerRow(true);
  applyLayerVisibility();
  markDirty();
  emitLayerChanged();
  if (typeof toast === 'function') toast('Fusionado');
}

// ── Procreate-style layer operations ─────────────────────────────
function mergeLayerDown(i) {
  i = i | 0;
  if (i <= 0) { if (typeof toast === 'function') toast('No hay capa inferior'); return false; }
  mergeLayer(i, i - 1);
  return true;
}

function renameLayer(i, name) {
  i = i | 0;
  if (i < 0 || i >= getLayerCount()) return false;
  layerNames[i] = String(name == null ? '' : name).trim() || ('Capa ' + (i + 1));
  emitLayerChanged();
  return true;
}

function _swapActionLayerRef(a, x, y) {
  if (!a) return;
  function sw(s) {
    if (!s || s.layer == null) return;
    if (s.layer === x) s.layer = y; else if (s.layer === y) s.layer = x;
  }
  sw(a.stroke); sw(a.mergedStroke);
  if (Array.isArray(a.origStrokes)) a.origStrokes.forEach(sw);
  if (Array.isArray(a.replacedMerged)) a.replacedMerged.forEach(sw);
  if (Array.isArray(a.strokes)) a.strokes.forEach(sw);
  if (Array.isArray(a.items)) a.items.forEach(function (it) { sw(it.stroke); });
  if (a.srcLayer === x) a.srcLayer = y; else if (a.srcLayer === y) a.srcLayer = x;
}

function moveLayer(i, dir) {
  i = i | 0;
  var n = getLayerCount(), j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || i >= n || j < 0 || j >= n) return false;
  var t;
  t = layerVisible[i]; layerVisible[i] = layerVisible[j]; layerVisible[j] = t;
  t = layerNames[i]; layerNames[i] = layerNames[j]; layerNames[j] = t;
  t = layerColors[i]; layerColors[i] = layerColors[j]; layerColors[j] = t;
  strokes.forEach(function (s) {
    var l = s.layer != null ? s.layer : 1;
    if (l === i) s.layer = j; else if (l === j) s.layer = i;
  });
  if (typeof _undoStack !== 'undefined') _undoStack.forEach(function (a) { _swapActionLayerRef(a, i, j); });
  if (typeof _redoStack !== 'undefined') _redoStack.forEach(function (a) { _swapActionLayerRef(a, i, j); });
  if (activeLayer === i) activeLayer = j; else if (activeLayer === j) activeLayer = i;
  applyLayerVisibility();
  emitLayerChanged();
  markDirty();
  return true;
}

function clearLayer(i) {
  i = i | 0;
  if (i < 0 || i >= getLayerCount()) return false;
  var items = [];
  for (var si = strokes.length - 1; si >= 0; si--) {
    var s = strokes[si];
    if ((s.layer != null ? s.layer : 1) === i) {
      items.push({ stroke: s, index: si });
      scene.remove(s.mesh);
      strokes.splice(si, 1);
    }
  }
  if (!items.length) { if (typeof toast === 'function') toast('La capa está vacía'); return false; }
  items.sort(function (a, b) { return a.index - b.index; });
  pushUndo({ type: 'layer_clear', items: items });
  applyLayerVisibility();
  emitLayerChanged();
  markDirty();
  if (typeof toast === 'function') toast('Capa vaciada');
  return true;
}

function duplicateLayer(i) {
  i = i | 0;
  if (i < 0 || i >= getLayerCount()) return false;
  var src = strokes.filter(function (s) { return (s.layer != null ? s.layer : 1) === i; });
  var idx = addLayer((layerNames[i] || ('Capa ' + (i + 1))) + ' copia');
  layerColors[idx] = layerColors[i];
  layerVisible[idx] = layerVisible[i] !== false;
  src.forEach(function (s) {
    var g = new THREE.Group();
    s.mesh.traverse(function (c) {
      if (c.isMesh && c.geometry) {
        var mat = c.material && c.material.clone ? c.material.clone() : c.material;
        var m = new THREE.Mesh(c.geometry.clone(), mat);
        m.renderOrder = c.renderOrder;
        g.add(m);
      }
    });
    g.matrix.copy(s.mesh.matrix);
    g.matrixAutoUpdate = false;
    g.matrixWorldNeedsUpdate = true;
    scene.add(g);
    strokes.push({
      pts: s.pts.map(function (p) { return p.clone(); }),
      vels: (s.vels || []).slice(),
      color: s.color, sz: s.sz, op: s.op, flat: s.flat, tex: s.tex || 'solid',
      layer: idx, mesh: g, _depthKey: ''
    });
  });
  setActiveLayer(idx);
  applyLayerVisibility();
  emitLayerChanged();
  markDirty();
  if (typeof toast === 'function') toast('Capa duplicada');
  return true;
}

// ── Legacy engine DOM bindings (tolerant to missing elements) ──
[0, 1, 2, 3].forEach(function (i) {
  var tblb = document.getElementById('tb-lrow' + i);
  if (tblb) tblb.addEventListener('click', function (e) {
    if (e.target === document.getElementById('tb-leye' + i)) return;
    if (e.target === document.getElementById('tb-merge' + i)) return;
    setActiveLayer(i);
  });
  var tbeye = document.getElementById('tb-leye' + i);
  if (tbeye) tbeye.addEventListener('click', function (e) { e.stopPropagation(); setLayerVisible(i, !layerVisible[i]); });
  var tbmerge = document.getElementById('tb-merge' + i);
  if (tbmerge) tbmerge.addEventListener('click', function (e) { e.stopPropagation(); mergeLayer(i); });
});

(function () {
  var btn = document.getElementById('blayers');
  var pop = document.getElementById('layers-pop');
  if (!btn || !pop) return;
  function openLayersPop(trigger) {
    pop.classList.add('open');
    btn.classList.add('on');
    var br = trigger.getBoundingClientRect();
    pop.style.top = (br.bottom + 6) + 'px';
    pop.style.left = Math.max(4, Math.min(br.left, window.innerWidth - pop.offsetWidth - 4)) + 'px';
  }
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (pop.classList.contains('open')) { pop.classList.remove('open'); btn.classList.remove('on'); }
    else { openLayersPop(btn); }
  });
  var dot = document.getElementById('pb-layer-dot');
  if (dot) dot.addEventListener('click', function (e) {
    e.stopPropagation();
    if (pop.classList.contains('open')) { pop.classList.remove('open'); btn.classList.remove('on'); }
    else { openLayersPop(dot); }
  });
  document.addEventListener('click', function (e) {
    if (!pop.contains(e.target) && e.target !== btn && e.target !== dot) {
      pop.classList.remove('open');
      btn.classList.remove('on');
    }
  });
})();