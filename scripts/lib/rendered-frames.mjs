// The page must send one event after each real game render. This function is
// self-contained so Playwright can serialize it directly into the browser.
export function sampleRenderedFrames(canvas,{warmup,samples,deadline,mode}){
  return new Promise((resolve,reject)=>{
    const root=canvas.closest("[data-engine]");
    const required=warmup+samples+1;
    let count=0,previous,anchor,pose,firstFrame,timer;
    const intervals=[];
    const cleanup=()=>{
      clearTimeout(timer);
      canvas.removeEventListener("kanda-rendered-frame",onFrame);
      delete canvas.dataset.measureFrames;
    };
    const fail=message=>{cleanup();reject(new Error("R482 "+message));};
    const onFrame=event=>{
      const detail=event.detail;
      if(canvas.ownerDocument.hidden || root?.dataset.ready!=="ready" ||
        root.dataset.avatar!=="ready" || root.dataset.gait!=="idle"){
        fail("inactive game while measuring");return;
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
        pose:detail.pose,mode:detail.mode,calls:detail.calls,triangles:detail.triangles});
    };
    if(!root || canvas.dataset.measureFrames!==undefined ||
      !Number.isSafeInteger(warmup) || warmup<0 || !Number.isSafeInteger(samples) ||
      samples<1 || !Number.isFinite(deadline) || deadline<=0){
      reject(new Error("R482 invalid render sample setup"));return;
    }
    canvas.addEventListener("kanda-rendered-frame",onFrame);
    timer=setTimeout(()=>fail("render deadline exceeded: "+count+"/"+required+" events"),deadline);
    canvas.dataset.measureFrames="true";
  });
}
