// ── Export filename prompt ──────────────────────────────────────
// Generic prompt for export filename — reuses its own modal (#export-name-modal).
// ext includes the dot, e.g. '.glb'. callback receives (name) with no ext.
function promptExportName(defaultName, ext, callback){
  var enmod=document.getElementById('export-name-modal');
  var inp=document.getElementById('export-name-input');
  var extSpan=document.getElementById('export-name-ext');
  inp.value=defaultName||'sketch3d';
  extSpan.textContent=ext;
  enmod._expCallback=callback;
  enmod._expExt=ext;
  enmod.classList.add('vis');
  inp.focus();inp.select();
}

// ── PNG export ────────────────────────────────────────────────────
function expPNG(returnData) {
  var wantData = returnData === true;
  var hasVisible = false;
  if (typeof strokes !== 'undefined' && Array.isArray(strokes)) {
    for (var i = 0; i < strokes.length; i++) {
      var st = strokes[i];
      if (st && st.mesh && st.mesh.visible !== false && st.pts && st.pts.length) {
        hasVisible = true;
        break;
      }
    }
  }
  if (!hasVisible) {
    if (!wantData && typeof toast === 'function') toast('Nothing to export');
    return null;
  }

  var saved = [];
  function hideObj(obj) {
    if (!obj) return;
    saved.push({ obj: obj, vis: obj.visible });
    obj.visible = false;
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

  var url = null;
  try {
    renderer.render(scene, activeCam());
    url = renderer.domElement.toDataURL('image/png');
  } finally {
    for (var k = 0; k < saved.length; k++) saved[k].obj.visible = saved[k].vis;
    try { renderer.render(scene, activeCam()); } catch (e) {}
    markDirty();
  }

  if (!url) return null;
  if (wantData) return url.split(',')[1];
  var a = document.createElement('a');
  a.href = url;
  a.download = 'sketch3d.png';
  a.click();
  if (typeof toast === 'function') toast('PNG saved');
  return null;
}

// sceneData, loadData, loadAllPages, save/load, IDB — see js/core/persistence-manager.js
