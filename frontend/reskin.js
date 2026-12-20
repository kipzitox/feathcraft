(function () {
  var SKIN_CSS = "\n/* ── feathcraft Procreate Studio Skin for Engine UI ── */\n:root{\n  --shp-xs:6px;\n  --shp-sm:8px;\n  --shp-md:12px;\n  --shp-lg:14px;\n  --shp-xl:18px;\n  --shp-full:999px;\n\n  --elev-1:0 2px 8px rgba(0,0,0,.08);\n  --elev-2:0 6px 18px rgba(0,0,0,.12);\n  --elev-3:0 12px 30px rgba(0,0,0,.16);\n  --elev-4:0 16px 36px rgba(0,0,0,.18);\n  --elev-5:0 20px 44px rgba(0,0,0,.22);\n\n  --tr:all .15s cubic-bezier(.2,.0,.38,.9);\n\n  /* Procreate Light Interface */\n  --md-primary:#007AFF;\n  --md-on-primary:#FFFFFF;\n  --md-primary-container:rgba(0,122,255,.15);\n  --md-on-primary-container:#0051B3;\n\n  --md-secondary:#636366;\n  --md-on-secondary:#FFFFFF;\n  --md-secondary-container:rgba(120,120,128,.16);\n  --md-on-secondary-container:#1C1C1E;\n\n  --md-tertiary:#5E5CE6;\n  --md-on-tertiary:#FFFFFF;\n  --md-tertiary-container:rgba(94,92,230,.15);\n  --md-on-tertiary-container:#3634A3;\n\n  --md-error:#FF3B30;\n  --md-on-error:#FFFFFF;\n  --md-error-container:rgba(255,59,48,.14);\n  --md-on-error-container:#B31B12;\n\n  --md-background:#F2F2F7;\n  --md-on-background:#1C1C1E;\n  --md-surface:rgba(232,232,237,.88);\n  --md-on-surface:#1C1C1E;\n  --md-surface-variant:rgba(255,255,255,.64);\n  --md-on-surface-variant:#636366;\n  --md-outline:rgba(60,60,67,.28);\n  --md-outline-variant:rgba(60,60,67,.14);\n  --md-shadow:#000000;\n  --md-scrim:rgba(0,0,0,.35);\n  --md-inverse-surface:#1C1C1E;\n  --md-inverse-on-surface:#F2F2F7;\n  --md-inverse-primary:#0A84FF;\n\n  --bg:var(--md-background);\n  --ink:var(--md-on-background);\n  --mut:var(--md-on-surface-variant);\n  --pan:rgba(232,232,237,.88);\n  --bdr:var(--md-outline-variant);\n  --ink-rgb:28,28,30;\n}\n\n:root[data-theme=\"dark\"]{\n  /* Procreate Dark Studio Interface */\n  --md-primary:#0A84FF;\n  --md-on-primary:#FFFFFF;\n  --md-primary-container:rgba(10,132,255,.22);\n  --md-on-primary-container:#EAF3FF;\n\n  --md-secondary:#98989D;\n  --md-on-secondary:#1C1C1E;\n  --md-secondary-container:rgba(255,255,255,.12);\n  --md-on-secondary-container:#F5F5F7;\n\n  --md-tertiary:#5E5CE6;\n  --md-on-tertiary:#FFFFFF;\n  --md-tertiary-container:rgba(94,92,230,.22);\n  --md-on-tertiary-container:#E5E5FF;\n\n  --md-error:#FF453A;\n  --md-on-error:#FFFFFF;\n  --md-error-container:rgba(255,69,58,.20);\n  --md-on-error-container:#FFD6D4;\n\n  --md-background:#121214;\n  --md-on-background:#F5F5F7;\n  --md-surface:rgba(34,34,38,.88);\n  --md-on-surface:#F5F5F7;\n  --md-surface-variant:rgba(255,255,255,.08);\n  --md-on-surface-variant:#98989D;\n  --md-outline:rgba(255,255,255,.22);\n  --md-outline-variant:rgba(255,255,255,.11);\n  --md-shadow:#000000;\n  --md-scrim:rgba(0,0,0,.5);\n  --md-inverse-surface:#F5F5F7;\n  --md-inverse-on-surface:#1C1C1E;\n  --md-inverse-primary:#007AFF;\n\n  --bg:var(--md-background);\n  --ink:var(--md-on-background);\n  --mut:var(--md-on-surface-variant);\n  --pan:rgba(34,34,38,.88);\n  --bdr:var(--md-outline-variant);\n  --ink-rgb:245,245,247;\n}\n\nbody,button,input,select,textarea,\n.btn,.btn-sm,.btn-md,.btn-pill,.btn-sft,.cyc-btn,.cw,\n#sbar,.nsm-btn,.emb,#stxt,.card,.sc-group,.panel,.pop,.brush-pop,.tsep,.nsm-lbl,\n.nsm-title,.nsm-box,.fc-hdr,.fc-hdr-pill,.pg-thumb,.vw-thumb,\n.cyc-pop-item,.sc-title,.bprev-btn{\n  font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',system-ui,sans-serif !important;\n}\n\n#cc{background:var(--bg) !important;}\n\n.card,.sc-group,.nsm-box,.fc-hdr-pill{\n  background:var(--md-surface) !important;\n  backdrop-filter:blur(22px) saturate(160%) !important;\n  -webkit-backdrop-filter:blur(22px) saturate(160%) !important;\n  border:1px solid var(--md-outline-variant) !important;\n  border-radius:var(--shp-lg) !important;\n  box-shadow:var(--elev-1) !important;\n}\n\n.btn,.btn-sm,.btn-md,.btn-pill,.btn-sft{\n  border-radius:var(--shp-sm) !important;\n  box-shadow:none !important;\n  background:var(--md-surface-variant) !important;\n  color:var(--md-on-surface) !important;\n  border:1px solid var(--md-outline-variant) !important;\n  transition:background .15s,border-color .15s !important;\n}\n.btn:hover,.btn-sm:hover,.btn-md:hover,.btn-pill:hover,.btn-sft:hover{\n  background:var(--md-secondary-container) !important;\n}\n.btn.on,.btn-sm.on,.btn-md.on,.btn-pill.on,.btn-sft.on,.cyc-btn.on{\n  background:var(--md-primary) !important;\n  color:var(--md-on-primary) !important;\n  border-color:transparent !important;\n}\n.btn.on.mode,.btn-sm.on.mode{\n  background:var(--md-primary-container) !important;\n  color:var(--md-on-primary-container) !important;\n  border-color:var(--md-primary) !important;\n}\n.btn.on.mode::before{background:var(--md-primary) !important;}\n\n.btn.danger,.btn-sm.danger{color:var(--md-error) !important;border-color:var(--md-error) !important;}\n.btn.danger:hover{background:var(--md-error-container) !important;}\n\n#topbar,#narrow-bar,#stab,#sc-fab,#pb-fab{display:none !important;}\n\n#sbar{\n  background:var(--md-surface) !important;\n  backdrop-filter:blur(18px) !important;\n  color:var(--md-on-surface-variant) !important;\n  border:1px solid var(--md-outline-variant) !important;\n  border-radius:var(--shp-full) !important;\n  box-shadow:var(--elev-1) !important;\n  bottom:12px !important;\n  padding:5px 14px !important;\n  font-size:11px !important;\n}\n\n.cw,#ccpick,.bgpop-swatch,#bgpop-pick{\n  border-radius:var(--shp-sm) !important;\n  border:1px solid var(--md-outline-variant) !important;\n}\n.cw.on{box-shadow:0 0 0 2px var(--md-surface),0 0 0 3.5px var(--md-primary) !important;}\n\n.cyc-btn{\n  border-radius:var(--shp-sm) !important;\n  background:var(--md-surface-variant) !important;\n  color:var(--md-on-surface) !important;\n  border:1px solid var(--md-outline-variant) !important;\n  font-weight:600 !important;\n}\n.cyc-btn.on{background:var(--md-primary) !important;color:var(--md-on-primary) !important;border-color:transparent !important;}\n\n#expmenu,#layers-pop,#bgpop,.cyc-pop,.brush-pop,#sgizmo,#sgizmo-tr,#nudge-pop,#ghud{\n  background:var(--md-surface) !important;\n  backdrop-filter:blur(22px) !important;\n  color:var(--md-on-surface) !important;\n  border:1px solid var(--md-outline-variant) !important;\n  border-radius:var(--shp-md) !important;\n  box-shadow:var(--elev-2) !important;\n}\n\n#toast{\n  background:var(--md-inverse-surface) !important;\n  color:var(--md-inverse-on-surface) !important;\n  border-radius:var(--shp-full) !important;\n  box-shadow:var(--elev-2) !important;\n}\n\n#sidecol{\n  display:flex !important;\n  flex-direction:column !important;\n  top:12px !important;\n  right:12px !important;\n  bottom:12px !important;\n  left:auto !important;\n  width:214px !important;\n  max-height:none !important;\n  padding:8px !important;\n  gap:8px !important;\n  background:var(--md-surface) !important;\n  backdrop-filter:blur(24px) saturate(165%) !important;\n  -webkit-backdrop-filter:blur(24px) saturate(165%) !important;\n  border:1px solid var(--md-outline-variant) !important;\n  border-radius:16px !important;\n  box-shadow:var(--elev-2) !important;\n  z-index:200 !important;\n  overflow-y:auto !important;\n  overscroll-behavior:contain;\n  transform:none !important;\n  transition:transform .2s ease,opacity .2s ease !important;\n}\n#sidecol.collapsed{\n  transform:translateX(calc(100% + 18px)) !important;\n  opacity:0 !important;\n  pointer-events:none !important;\n}\nbody.rside #sidecol{\n  right:auto !important;\n  left:12px !important;\n}\nbody.rside #sidecol.collapsed{\n  transform:translateX(calc(-100% - 18px)) !important;\n}\n\n.sc-group{\n  margin:0 !important;\n  overflow:hidden !important;\n  border-radius:12px !important;\n  background:var(--md-surface-variant) !important;\n}\n.sc-group .sc-grab,#sgizmo-handle{\n  background:transparent !important;\n  color:var(--md-on-surface-variant) !important;\n  border-bottom:1px solid var(--md-outline-variant) !important;\n  min-height:30px;\n  display:flex;\n  align-items:center;\n  padding:6px 10px !important;\n  font-size:10px !important;\n  font-weight:700 !important;\n  letter-spacing:.04em !important;\n  text-transform:uppercase;\n}\n.sc-group .btn,.sc-group .cyc-btn,#ghud .btn{\n  min-height:32px;\n  border-radius:8px !important;\n}\n#gc{width:184px !important;height:148px !important;border-radius:8px !important;}\ninput[type=range]{accent-color:var(--md-primary);}\n#expmenu,#layers-pop,#bgpop,#bdepth-op,#rec-stop-btn{\n  position:fixed !important;\n  top:12px !important;\n  right:12px !important;\n  left:auto !important;\n  z-index:9999 !important;\n}\n@media (max-width:700px){\n  #sidecol{width:min(240px,68vw) !important;}\n}\n";

(function () {
  function injectSkin() {
    try {
      if (!document.getElementById('__tk_skin')) {
        var s = document.createElement('style');
        s.id = '__tk_skin';
        s.textContent = SKIN_CSS;
        document.head.appendChild(s);
      }
      var h = document.getElementById('__tk_hide');
      if (!h) {
        h = document.createElement('style');
        h.id = '__tk_hide';
        h.textContent = '#topbar,#narrow-bar,#bhide,#sc-hidden-toggle,#sc-hidden-bar,#pb-fab,#sc-fab,#lcl-float-group,#fps-overlay,#fps-crosshair,#fps-plane-ctrl{display:none!important;visibility:hidden!important;opacity:0!important;height:0!important;width:0!important;overflow:hidden!important;pointer-events:none!important;position:absolute!important;left:-9999px!important;top:-9999px!important;}';
        document.head.appendChild(h);
      } else {
        // Ensure __tk_hide is always the last style in head to override later-loaded CSS
        if (h.parentNode === document.head && h !== document.head.lastElementChild) {
          document.head.appendChild(h);
        }
      }
    } catch (e) {}
  }
  function whiteBg() {
    try {
      var saved = null;
      try { saved = localStorage.getItem('feathcraft_canvasBg'); } catch (e) {}
      if (saved) return;
      var ci = document.getElementById('bgpop-custom');
      if (ci && !ci.__tkInit) {
        ci.__tkInit = true;
        ci.value = '#FEF7FF';
        ci.dispatchEvent(new Event('input', { bubbles: true }));
      }
    } catch (e) {}
  }
  function on(sel) {
    try { var e = document.querySelector(sel); return !!(e && e.classList.contains('on')); } catch (e) { return false; }
  }
  function cur(sel) {
    try { var e = document.querySelector(sel); return e || null; } catch (e) { return null; }
  }
  function reportState() {
    try {
      var sw = cur('#colors .cw.on');
      var sz = cur('[data-sz].cur');
      var op = cur('[data-op].cur');
      var st = {
        grid: on('#bgrid') || on('#pb-grid'),
        axis: on('#baxis') || on('#pb-axis'),
        persp: on('#bpersp') || on('#pb-nav-persp') || on('#nav-persp'),
        surf: on('#bsurf') || on('#pb-surf'),
        depth: on('#bdepth') || on('#pb-depth'),
        surfgrid: on('#bsurfgrid') || on('#pb-surfgrid'),
        pan: on('#bpan'),
        orbit: on('#borbit'),
        stylus: on('#bstylus') || on('#pb-stylus'),
        gestswap: on('#bgestswap') || on('#pb-gestswap'),
        lcl: on('#lcl-float') || on('#glocal') || on('#pb-glocal'),
        // tool / brush / camera state for the host topbar
        tool: (cur('#sdraw.on') && 'draw') || (cur('#serase.on') && 'erase') ||
              (cur('#sselect.on') && 'select') || (cur('#bpan.on') && 'pan') ||
              (cur('#borbit.on') && 'orbit') || null,
        color: sw ? sw.dataset.c : (typeof curColor !== 'undefined' ? curColor : null),
        size: sz ? +sz.dataset.sz : (typeof brushSz !== 'undefined' ? brushSz : null),
        opacity: op ? +op.dataset.op : (typeof brushOp !== 'undefined' ? Math.round(brushOp * 100) : null),
        flat: typeof flatBrush !== 'undefined' ? !!flatBrush : on('#sflat'),
        smooth: typeof smoothingOn !== 'undefined' ? !!smoothingOn : on('#ssmooth'),
        velocity: typeof velocityTaper !== 'undefined' ? !!velocityTaper : on('#svel'),
        texture: typeof getBrushTexture === 'function' ? getBrushTexture() : null,
        eraserSize: typeof getEraserRadius === 'function' ? getEraserRadius() : null,
        eraserMode: typeof getEraserMode === 'function' ? getEraserMode() : null,
        eraserActiveLayerOnly: typeof getEraserActiveLayerOnly === 'function' ? getEraserActiveLayerOnly() : null,
        canUndo: (typeof _undoStack !== 'undefined') ? _undoStack.length > 0 : null,
        canRedo: (typeof _redoStack !== 'undefined') ? _redoStack.length > 0 : null,
        plane: (function(){ var e=cur('#plane-row [data-plane].on'); return e?e.dataset.plane:null; })(),
        surf: (typeof surfType !== 'undefined') ? surfType : null,
        activeLayer: (typeof activeLayer !== 'undefined') ? activeLayer : null,
        layerVisible: (typeof layerVisible !== 'undefined' && layerVisible) ? layerVisible.slice() : null,
        layerNames: (typeof layerNames !== 'undefined' && layerNames) ? layerNames.slice() : null,
        layerColors: (typeof layerColors !== 'undefined' && layerColors) ? layerColors.slice() : null,
        layerCount: (typeof getLayerCount === 'function') ? getLayerCount() : null,
        sideOpen: (typeof _scState !== 'undefined' && _scState) ? !!_scState.sideOpen : null,
      };
      var str = JSON.stringify(st);
      if (str === window.__tkLastState) return; // no change — skip the post
      window.__tkLastState = str;
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'evt', event: 'tkState', data: st }));
      }
      if (window.parent && window.parent !== window) {
        try { window.parent.postMessage(JSON.stringify({ type: 'evt', event: 'tkState', data: st }), '*'); } catch (e) {}
      }
    } catch (e) {}
  }
  var HIDE_IDS = ['topbar','narrow-bar','bhide','sc-hidden-toggle','sc-hidden-bar','pb-fab','sc-fab','fps-overlay','fps-crosshair','fps-plane-ctrl'];
  function enforceHide() {
    try {
      for (var i = 0; i < HIDE_IDS.length; i++) {
        var e = document.getElementById(HIDE_IDS[i]);
        if (e && e.style.display !== 'none') e.style.setProperty('display', 'none', 'important');
      }
    } catch (e) {}
  }
  function setupWatch() {
    if (window.__tkWatch) return;
    window.__tkWatch = true;
    try {
      for (var i = 0; i < HIDE_IDS.length; i++) {
        (function (id) {
          var e = document.getElementById(id);
          if (e && !e.__tkObs) {
            e.__tkObs = true;
            new MutationObserver(function () {
              var el = document.getElementById(id);
              if (el && el.style.display !== 'none') el.style.setProperty('display', 'none', 'important');
            }).observe(e, { attributes: true, attributeFilter: ['style', 'class'] });
          }
        })(HIDE_IDS[i]);
      }
      setInterval(enforceHide, 1500);
      document.addEventListener('click', function () {
        setTimeout(reportState, 60);
      });
      // Keep the host topbar in sync even when state changes without a click
      // (drawing a stroke flips canUndo, keyboard shortcuts, sliders, etc).
      setInterval(reportState, 400);
      ['input', 'change'].forEach(function (ev) {
        document.addEventListener(ev, function () { setTimeout(reportState, 60); }, true);
      });
    } catch (e) {}
  }
  function patchDownload() {
    try {
      if (window.__tkDlPatched) return;
      window.__tkDlPatched = true;
      // Keep exported blobs alive so we can read them after the engine calls
      // URL.revokeObjectURL() right after the anchor click.
      window.__tkBlobs = window.__tkBlobs || {};
      var _create = URL.createObjectURL ? URL.createObjectURL.bind(URL) : null;
      var _revoke = URL.revokeObjectURL ? URL.revokeObjectURL.bind(URL) : null;
      if (_create) URL.createObjectURL = function (b) { var u = _create(b); try { window.__tkBlobs[u] = b; } catch (e) {} return u; };
      if (_revoke) URL.revokeObjectURL = function () { /* keep blob so async capture works */ };

      function postExport(name, b64) {
        if (!b64) return;
        try {
          var __exportMsg = JSON.stringify({ type: 'evt', event: 'fileExport', data: { name: name || 'export', b64: b64 } });
        if (window.ReactNativeWebView) { try { window.ReactNativeWebView.postMessage(__exportMsg); } catch (e) {} }
        else if (window.parent && window.parent !== window) { try { window.parent.postMessage(__exportMsg, '*'); } catch (e) {} }
        } catch (e) {}
      }

      var MODEL_RE = /\.(glb|obj|usda|usdz|json|gltf|sk3d|feathcraft)$/i;
      var orig = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        try {
          var href = this.href || '';
          var dl = (this.download || '').toLowerCase();
          if (href.indexOf('data:image/png') === 0 && /\.png$/i.test(dl)) {
            postExport(dl, href.split(',')[1]);
            return;
          }
          if (MODEL_RE.test(dl)) {
            if (href.indexOf('data:') === 0) {
              postExport(dl, href.split(',')[1]);
              return;
            }
            if (href.indexOf('blob:') === 0) {
              var blob = window.__tkBlobs[href];
              if (blob) {
                var fr = new FileReader();
                fr.onload = function () { postExport(dl, ('' + fr.result).split(',')[1]); };
                fr.readAsDataURL(blob);
                return;
              }
            }
          }
        } catch (e) {}
        return orig.apply(this, arguments);
      };
    } catch (e) {}
  }
  function forceDock() {
    try {
      if (typeof _scState !== 'undefined' && _scState && _scState.detached) {
        _scState.detached = false;
        _scState.detachedHidden = false;
        var sgT = document.getElementById('sg-top');
        var sgB = document.getElementById('sg-bottom');
        var sc = document.getElementById('sidecol');
        if (sc && sgT && sgT.parentNode !== sc) sc.appendChild(sgT);
        if (sc && sgB && sgB.parentNode !== sc) sc.appendChild(sgB);
        if (sgT) { sgT.classList.remove('detached'); sgT.style.left=''; sgT.style.top=''; sgT.style.transform=''; }
        if (sgB) { sgB.classList.remove('detached'); sgB.style.left=''; sgB.style.top=''; sgB.style.transform=''; }
        document.body.classList.remove('sc-detached');
        if (typeof applySidecol === 'function') applySidecol();
        if (typeof _saveScState === 'function') _saveScState();
      }
    } catch (e) {}
  }
  function tick() { injectSkin(); enforceHide(); whiteBg(); reportState(); setupWatch(); patchDownload(); forceDock(); }
  if (document.readyState !== 'loading') tick();
  else document.addEventListener('DOMContentLoaded', tick);
  var n = 0;
  var iv = setInterval(function () { tick(); if (++n > 8) clearInterval(iv); }, 400);
  document.addEventListener('projectLoaded', function () { setTimeout(function () { whiteBg(); reportState(); enforceHide(); }, 300); });
  window.__tkWhiteBg = whiteBg;
  window.__tkReportState = reportState;
})();

})();
