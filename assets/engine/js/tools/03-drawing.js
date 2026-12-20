// ── State ────────────────────────────────────────────────────────
let mode='draw',flatBrush=false;
let prevDrawMode='draw'; // tracks last draw/erase/select mode for returning from nav modes
let curColor='#000000',brushSz=1,brushOp=.95;
let isDrawing=false,rawPts=[],smoothPts=[],velHistory=[],lazyPos=null;
const LAZY_ON=.18,LAZY_OFF=1.0;let smoothingOn=false,LAZY=LAZY_OFF;

// Layers
// Layers declared below in layer system section

// Strokes + undo/redo — state in core/history-manager.js, functions exposed as globals
const strokes=[];

function addStroke(s){scene.add(s.mesh);strokes.push(s);if(window.SketchbookEventBus)window.SketchbookEventBus.emit('strokeAdded',{index:strokes.length-1,count:strokes.length});redoStack.length=0;_redoStack.length=0;markDirty();}

// ── Symmetry (mirror) + ruler ────────────────────────────────────
var mirrorOn=false,rulerOn=false;

function _surfAxes(){
  var q=(typeof surfGroup!=='undefined'&&surfGroup)?surfGroup.quaternion:new THREE.Quaternion();
  return {
    x:new THREE.Vector3(1,0,0).applyQuaternion(q),
    y:new THREE.Vector3(0,1,0).applyQuaternion(q),
    z:new THREE.Vector3(0,0,1).applyQuaternion(q)
  };
}

// Reflect points across the drawing surface's local X axis (left/right mirror).
function _mirrorPts(pts){
  var axis=_surfAxes().x;
  var c=(typeof surfPos!=='undefined')?surfPos:new THREE.Vector3();
  return pts.map(function(p){
    var v=p.clone().sub(c);
    v.addScaledVector(axis,-2*v.dot(axis));
    return v.add(c);
  });
}

// Ruler: force the stroke to a straight line from start to end.
function _straightPts(pts){
  if(!pts||pts.length<2)return pts;
  var a=pts[0],b=pts[pts.length-1];
  var n=Math.max(2,Math.min(pts.length,64)),out=[];
  for(var i=0;i<n;i++)out.push(a.clone().lerp(b,i/(n-1)));
  return out;
}

function setMirror(on){mirrorOn=!!on;markDirty();return mirrorOn;}
function setRuler(on){rulerOn=!!on;markDirty();return rulerOn;}
function getMirror(){return mirrorOn;}
function getRuler(){return rulerOn;}

// ── Brush texture ───────────────────────────────────────────────
var BRUSH_TEXTURES=['solid','grain','dotted','soft'];
var brushTexture='solid';
function setBrushTexture(t){brushTexture=(BRUSH_TEXTURES.indexOf(t)>=0)?t:'solid';markDirty();return brushTexture;}
function getBrushTexture(){return brushTexture;}

// ── Preview stroke — mesh preview that matches brush size/opacity ───
var prevGroup = new THREE.Group();
prevGroup.renderOrder = 4;
prevGroup.visible = false;
scene.add(prevGroup);
var _prevLastTs = 0, _prevLastN = 0;

function _clearPrev() {
  while (prevGroup.children.length) {
    var c = prevGroup.children.pop();
    if (c.geometry) c.geometry.dispose();
  }
  prevGroup.visible = false;
  _prevLastTs = 0; _prevLastN = 0;
}

function _addPreviewStroke(list) {
  if (!list || list.length < 2) return;
  var vels = computeVels(list);
  var tube = buildTube(list, vels, curColor, brushSz, brushOp, flatBrush);
  if (tube) prevGroup.add(tube);
  if (!flatBrush) {
    prevGroup.add(buildCap(list[0], curColor, brushSz, brushOp));
    prevGroup.add(buildCap(list[list.length - 1], curColor, brushSz, brushOp));
  }
}

function updPrev(pts) {
  var n = pts.length;
  if (n < 2) { _clearPrev(); markDirty(); return; }
  var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  if (_prevLastTs && (now - _prevLastTs) < 32 && (n - _prevLastN) < 3) return;
  _prevLastTs = now; _prevLastN = n;
  _clearPrev();
  if (rulerOn) pts = _straightPts(pts);
  _addPreviewStroke(pts);
  if (mirrorOn) _addPreviewStroke(_mirrorPts(pts));
  prevGroup.visible = true;
  markDirty();
}

function finStroke(){
  _clearPrev();
  var pts=(smoothPts.length>=2?smoothPts:rawPts).slice();
  rawPts=[];smoothPts=[];velHistory=[];lazyPos=null;
  if(pts.length<1)return;
  // Single-point tap: duplicate with micro-offset so buildTube can make a dot
  if(pts.length===1){var dp=pts[0].clone();dp.x+=0.004;pts.push(dp);}
  // Trim trailing points that reverse or hook at end of stroke.
  // Smooth mode: trim shallow hooks too (dot < 0.15) since lazy smoothing can
  // leave a lagging tail. Raw mode (v14.2): trim disabled entirely (-1.1) so
  // even full reversals survive — preserves the user's original line shape.
  var _trimThresh=smoothingOn?0.15:-1.1;
  if(pts.length>3){
    var _safety=0;
    while(pts.length>3&&_safety<12){
      _safety++;
      var _n=pts.length;
      var _d1=new THREE.Vector3().subVectors(pts[_n-2],pts[_n-3]).normalize();
      var _d2=new THREE.Vector3().subVectors(pts[_n-1],pts[_n-2]).normalize();
      if(_d1.dot(_d2)<_trimThresh){pts=pts.slice(0,_n-1);}
      else{break;}
    }
  }
  if(rulerOn)pts=_straightPts(pts);
  var made=[];
  function _makeOne(list){
    const vels=computeVels(list);
    const g=new THREE.Group();
    const tube=buildTube(list,vels,curColor,brushSz,brushOp,flatBrush);if(tube)g.add(tube);
    // Always add caps for non-flat strokes (start cap = rounded nib, end cap = rounded tail)
    if(!flatBrush){
      g.add(buildCap(list[0],curColor,brushSz,brushOp));
      g.add(buildCap(list[list.length-1],curColor,brushSz,brushOp));
    }
    const s={pts:list,vels,color:curColor,sz:brushSz,op:brushOp,flat:flatBrush,tex:brushTexture,layer:activeLayer,mesh:g,_depthKey:''};
    g.matrixAutoUpdate=false;g.updateMatrix();
    scene.add(g);strokes.push(s);made.push(s);
    return s;
  }
  _makeOne(pts);
  if(mirrorOn)_makeOne(_mirrorPts(pts));
  if (window.SketchbookEventBus) window.SketchbookEventBus.emit('strokeAdded', { index: strokes.length - 1, count: strokes.length });
  // New stroke needs depth color assigned — mark it dirty so updateDepth picks it up next frame
  if(made.length===1)pushUndo({type:'stroke_add',stroke:made[0]});
  else pushUndo({type:'stroke_add_multi',strokes:made});
  markDirty();
}

// ── Eraser ───────────────────────────────────────────────────────
var eraserRadius=22,eraserMode='stroke',eraserActiveLayerOnly=true;

function setEraserRadius(v){eraserRadius=Math.max(4,Math.min(80,Math.round(+v||22)));return eraserRadius;}
function getEraserRadius(){return eraserRadius;}
function setEraserMode(m){eraserMode=(m==='partial')?'partial':'stroke';return eraserMode;}
function getEraserMode(){return eraserMode;}
function setEraserActiveLayerOnly(on){eraserActiveLayerOnly=!!on;return eraserActiveLayerOnly;}
function getEraserActiveLayerOnly(){return eraserActiveLayerOnly;}

// Rebuild one stroke from a run of points, keeping the source style.
function _strokeFromRun(run,src){
  if(!run||run.length<2)return null;
  var pts=run.map(function(p){return p.clone().applyMatrix4(src.mesh.matrix);});
  var vels=computeVels(pts);
  var g=new THREE.Group();
  var prevTex=brushTexture;
  brushTexture=src.tex||'solid';
  try{
    var tube=buildTube(pts,vels,src.color,src.sz,src.op,src.flat);
    if(tube)g.add(tube);
    if(!src.flat){
      g.add(buildCap(pts[0],src.color,src.sz,src.op));
      g.add(buildCap(pts[pts.length-1],src.color,src.sz,src.op));
    }
  }finally{brushTexture=prevTex;}
  g.matrixAutoUpdate=false;g.updateMatrix();
  return {pts:pts,vels:vels,color:src.color,sz:src.sz,op:src.op,flat:src.flat,tex:src.tex||'solid',layer:src.layer,mesh:g,_depthKey:''};
}

// Remove only the points under the eraser and split the stroke into runs.
function _eraseStrokeParts(s,index,px,py,radius){
  _refreshRect();
  var r=_cachedRect;
  var sx=px-r.left,sy=py-r.top,W=r.width,H=r.height,ac=activeCam();
  s.mesh.updateMatrixWorld(false);
  var mw=s.mesh.matrixWorld;
  var keep=[],removed=0;
  for(var j=0;j<s.pts.length;j++){
    var v=s.pts[j].clone().applyMatrix4(mw).project(ac);
    var d=Math.hypot((v.x*.5+.5)*W-sx,(-v.y*.5+.5)*H-sy);
    if(d<radius){removed++;keep.push(false);}
    else keep.push(true);
  }
  if(!removed)return false;
  var runs=[],cur=[];
  for(var k=0;k<keep.length;k++){
    if(keep[k])cur.push(s.pts[k]);
    else{if(cur.length){runs.push(cur);cur=[];}}
  }
  if(cur.length)runs.push(cur);
  var newStrokes=[];
  runs.forEach(function(run){
    var ns=_strokeFromRun(run,s);
    if(ns)newStrokes.push(ns);
  });
  strokes.splice(index,1);
  scene.remove(s.mesh);
  if(!newStrokes.length){
    pushUndo({type:'stroke_delete',stroke:s,index:index});
  } else {
    newStrokes.forEach(function(ns){scene.add(ns.mesh);strokes.push(ns);});
    pushUndo({type:'stroke_erase_parts',oldStroke:s,oldIndex:index,newStrokes:newStrokes});
  }
  markDirty();
  return true;
}

function tryErase(px,py){
  _refreshRect();
  var r=_cachedRect;
  const sx=px-r.left,sy=py-r.top,W=r.width,H=r.height,ac=activeCam();
  const THRESH=eraserRadius,tmpV=new THREE.Vector3();
  var bestI=-1,bestDist=THRESH;
  for(let i=strokes.length-1;i>=0;i--){
    const s=strokes[i];
    if(eraserActiveLayerOnly&&(s.layer!=null?s.layer:1)!==activeLayer)continue;
    s.mesh.updateMatrixWorld(false);
    var mw=s.mesh.matrixWorld;
    const step=Math.max(1,Math.floor(s.pts.length/60));
    var minDist=Infinity,nearMiss=false;
    // Coarse pass
    for(let j=0;j<s.pts.length;j+=step){
      tmpV.copy(s.pts[j]).applyMatrix4(mw);tmpV.project(ac);
      var d=Math.hypot((tmpV.x*.5+.5)*W-sx,(-tmpV.y*.5+.5)*H-sy);
      if(d<minDist)minDist=d;
      if(d<THRESH*2)nearMiss=true;
    }
    // Dense pass if coarse pass was close — scan the full point list to get true minimum
    if(nearMiss){
      for(let jj=0;jj<s.pts.length;jj++){
        tmpV.copy(s.pts[jj]).applyMatrix4(mw);tmpV.project(ac);
        var dd=Math.hypot((tmpV.x*.5+.5)*W-sx,(-tmpV.y*.5+.5)*H-sy);
        if(dd<minDist)minDist=dd;
      }
    }
    if(minDist<bestDist){bestDist=minDist;bestI=i;}
  }
  if(bestI>-1){
    const s=strokes[bestI];const i=bestI;
    if(s===_hoverStroke)setHoverStroke(null);
    if(eraserMode==='partial')return _eraseStrokeParts(s,i,px,py,eraserRadius);
    pushUndo({type:'stroke_delete',stroke:s,index:i});
    strokes.splice(i,1);scene.remove(s.mesh);
    s.mesh.traverse(c=>{if(c.geometry)c.geometry.dispose();});
    markDirty();return true;
  }
  return false;
}
