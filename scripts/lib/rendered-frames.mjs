// The page must send one event after each real game render. This function is
// self-contained so Playwright can serialize it directly into the browser.
export function sampleRenderedFrames(canvas,{warmup,samples,deadline,mode}){
  return new Promise((resolve,reject)=>{
    const selector='[data-engine="avante-room-step"]';
    const root=canvas.closest(selector);
    const required=warmup+samples+1;
    let count=0,previous,anchor,pose,firstFrame,hudMismatchCount=0,firstHudMismatch=null;
    const intervals=[];
    const firstPerson=mode==="first";
    let work;
    const cleanup=()=>{
      clearTimeout(timer);
      canvas.removeEventListener("kanda-rendered-frame",onFrame);
      delete canvas.dataset.measureFrames;
    };
    const fail=message=>{cleanup();reject(new Error("R482 "+message));};
    const hud=()=>({hidden:canvas.ownerDocument.hidden,
      connected:canvas.isConnected===true && root?.isConnected===true && canvas.closest(selector)===root,
      ready:root?.dataset.ready??null,avatar:root?.dataset.avatar??null,gait:root?.dataset.gait??null});
    const hudReady=value=>value.ready==="ready"&&value.avatar==="ready"&&value.gait==="idle";
    const hudBefore=hud();
    const onFrame=event=>{
      const detail=event.detail;
      const currentHud=hud(),source=detail?.source;
      // The draw itself has already passed the game loop's active-window
      // guard. Use the actual engine state at render time, not lagging React
      // HUD attributes. Require the HUD at both bookends and report any
      // mismatch during otherwise valid stationary rendering.
      if(currentHud.hidden!==false || currentHud.connected!==true ||
        source?.avatarVisible !== !firstPerson || source.dressingReady!==true ||
        source.contextLost!==false || source.moving!==false ||
        source.running!==false || source.rest!==null){
        fail("inactive game while measuring: "+JSON.stringify({count,hud:currentHud,source:source??null}));return;
      }
      if(!hudReady(currentHud)){
        hudMismatchCount++;
        firstHudMismatch??={serial:detail.serial,...currentHud};
      }
      if(!detail || !Number.isSafeInteger(detail.serial) || detail.serial<=0 ||
        !Number.isFinite(detail.at) || !Number.isFinite(detail.calls) || detail.calls<=0 ||
        !Number.isFinite(detail.triangles) || detail.triangles<=0 ||
        !Array.isArray(detail.pose) || detail.pose.length!==6 || !detail.pose.every(Number.isFinite)){
        fail("invalid rendered-frame event");return;
      }
      if(detail.mode!==mode){fail("camera mode changed while measuring");return;}
      if(previous && (detail.serial!==previous.serial+1 || detail.at<=previous.at)){
        fail("non-consecutive real render events: "+previous.serial+" -> "+detail.serial);return;
      }
      previous=detail;
      count++;
      if(count<=warmup)return;
      // A first-person room shot deliberately hides the rig. A missing
      // fixture or changed backing size would make its timings incomparable.
      if(firstPerson){
        const current=[canvas.width,canvas.height,detail.calls,detail.triangles];
        if(current.some((n,i)=>!Number.isSafeInteger(n)||n<=0||(work&&n!==work[i]))){
          fail("render work changed during first-person sample");return;
        }
        work=current;
      }
      const currentPose=JSON.stringify(detail.pose);
      if(anchor===undefined){
        firstFrame=detail.serial;anchor=detail.at;pose=currentPose;
        return;
      }
      if(currentPose!==pose){fail("pose changed while measuring");return;}
      intervals.push(detail.at-anchor);anchor=detail.at;
      if(count!==required)return;
      cleanup();
      resolve({intervals,frames:count,firstFrame,lastFrame:detail.serial,
        pose:detail.pose,mode:detail.mode,calls:detail.calls,triangles:detail.triangles,
        hudBefore,hudAfter:currentHud,hudMismatchCount,firstHudMismatch});
    };
    if(!root || canvas.dataset.measureFrames!==undefined ||
      !Number.isSafeInteger(warmup) || warmup<0 || !Number.isSafeInteger(samples) ||
      samples<1 || !Number.isFinite(deadline) || deadline<=0){
      reject(new Error("R482 invalid render sample setup: "+JSON.stringify(hudBefore)));return;
    }
    if(hudBefore.hidden!==false || hudBefore.connected!==true || !hudReady(hudBefore)){
      reject(new Error("R482 inactive HUD at sample start: "+JSON.stringify(hudBefore)));return;
    }
    const timer=setTimeout(()=>fail("render deadline exceeded: "+count+"/"+required+" events, "+JSON.stringify({hud:hud(),firstHudMismatch})),deadline);
    canvas.addEventListener("kanda-rendered-frame",onFrame);
    canvas.dataset.measureFrames="true";
  });
}

// Stop submitting more software WebGL work while Chromium copies the
// completed frame. Install only for a screenshot, never for pacing samples.
// tick schedules its successor before rendering, so intercept the next RAF
// request before waiting for the actual draw. Leave timers and input alone.
export async function holdForCapture(canvas) {
  const view = canvas.ownerDocument.defaultView;
  await canvas.ownerDocument.fonts.ready;
  if (canvas.dataset.measureFrames !== undefined || view.releaseKandaFrame) {
    throw new Error("capture must not overlap another frame consumer");
  }
  const request = view.requestAnimationFrame;
  const cancel = view.cancelAnimationFrame;
  const pending = new Map();
  let id = -1;
  view.requestAnimationFrame = callback => {
    pending.set(id, callback);
    return id--;
  };
  view.cancelAnimationFrame = token => {
    if (!pending.delete(token)) cancel.call(view, token);
  };
  return new Promise((resolve, reject) => {
    function cleanup() {
      clearTimeout(timer);
      canvas.removeEventListener("kanda-rendered-frame", drawn);
      delete canvas.dataset.measureFrames;
    }
    function release() {
      if (view.releaseKandaFrame !== release) return;
      cleanup();
      view.requestAnimationFrame = request;
      view.cancelAnimationFrame = cancel;
      delete view.releaseKandaFrame;
      for (const callback of pending.values()) request.call(view, callback);
    }
    function drawn({ detail }) {
      if (detail.source.contextLost || !detail.source.avatarVisible || !detail.calls) {
        release();
        reject(new Error("No visible avatar frame to capture"));
        return;
      }
      // renderer.render submitted the work but SwiftShader may still be
      // drawing it. Fence this exact frame before the WebGL buffer clears.
      // Let Chromium present it without admitting another game tick.
      try {
        const gl = canvas.getContext("webgl2");
        const start = globalThis.performance.now();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        if (gl.getError() !== gl.NO_ERROR) throw new Error("Portrait readback failed");
        const readbackMs = globalThis.performance.now() - start;
        request.call(view, () => request.call(view, () => {
          cleanup();
          resolve({ ...detail, readbackMs });
        }));
      } catch (error) {
        release();
        reject(error);
      }
    }
    const timer = setTimeout(() => {
      release();
      reject(new Error("Missing game render or presentation before portrait capture"));
    }, 10000);
    view.releaseKandaFrame = release;
    canvas.addEventListener("kanda-rendered-frame", drawn, { once: true });
    canvas.dataset.measureFrames = "true";
  });
}

// The room can render for tens of seconds on software WebGL while the rig
// decodes. Use the same ten-second step stall guard as floorPosition.
// Playwright also bounds the whole wait, even if requestAnimationFrame stops.
export function portraitStartup(root = document.querySelector('[data-engine="avante-room-step"]')) {
  // Playwright tests truthiness before awaiting a returned promise.
  const canvas = root?.querySelector("canvas");
  if (!canvas) return false;
  return track();
  async function track() {
    const view = root.ownerDocument.defaultView;
    if (canvas.dataset.measureFrames !== undefined || canvas.dataset.measureLifecycle !== undefined)
      throw new Error("portrait startup overlaps another measurement");
    // The React HUD can batch many updates while models load. Read actual
    // solver steps without counting renders, focus events or wall time as work.
    let tick = Number(root.dataset.steps), last = tick, advanced = view.performance.now();
    const observe = ({detail}) => { if (detail.phase === "step") tick = detail.steps; };
    canvas.addEventListener("kanda-lifecycle-sample", observe);
    canvas.dataset.measureFrames = canvas.dataset.measureLifecycle = "true";
    try {
      for (;;) {
        const {ready, avatar} = root.dataset, now = view.performance.now();
        if (!root.isConnected || ready === "map" || avatar === "unavailable")
          throw new Error(`portrait unavailable: ${ready}/${avatar}, connected=${root.isConnected}`);
        if (!Number.isSafeInteger(tick) || tick < last) throw new Error("portrait steps missing or reset");
        if (now - advanced > 10000) throw new Error(`portrait stalled at step ${last}: ${ready}/${avatar}`);
        if (tick > last) { last = tick; advanced = now; }
        if (ready === "ready" && avatar === "ready") return true;
        await new Promise(resolve => view.requestAnimationFrame(resolve));
      }
    } finally {
      canvas.removeEventListener("kanda-lifecycle-sample", observe);
      delete canvas.dataset.measureLifecycle;
      delete canvas.dataset.measureFrames;
    }
  }
}
