// Run with a local Avante checkout and its built vendored Clipfarm CLI.
// All transport is intercepted. No live credentials, uploads or network.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { POST } from "../app/api/telegram/webhook/route.server.js";
import { connectPrivateEdits } from "../lib/llm/ava-private-edit.js";

const { openPrivateVideo } = await import(pathToFileURL(resolve(process.argv[2],"scripts/lib/private-video.mjs")));
const tmp=mkdtempSync(join(tmpdir(),"private-proof-"));
const config={root:join(tmp,"inbox"),owner:101,token:"1:mock"};
Object.assign(process.env,{TELEGRAM_BOT_TOKEN:config.token,TELEGRAM_WEBHOOK_SECRET:"test",
  TELEGRAM_ALLOWED_CHAT_IDS:"101,202"});
const message={message_id:11,from:{id:101},chat:{type:"private",id:101},
  video:{file_id:"original",duration:5,mime_type:"video/mp4"},caption:"/edit trim 1-4\ncaption 2-3 Hello"};
function post(id,fields={},secret="test") {
  return POST(new Request("https://site.test/api/telegram/webhook",{method:"POST",
    headers:{"X-Telegram-Bot-Api-Secret-Token":secret},
    body:JSON.stringify({update_id:id,message:{...message,...fields}})}));
}

const originalFetch=globalThis.fetch;
let inbox, bytes, source, sends=0, loseReceipt=false;
const calls=[];
globalThis.fetch=async(url,opts)=>{
  calls.push(new URL(url).pathname.split("/").pop());
  if(url==="https://api.telegram.org/bot1:mock/getFile"){
    assert.equal(opts.body.get("file_id"),"original");
    return Response.json({ok:true,result:{file_id:"original",file_path:"videos/mock.mp4"}});
  }
  if(url==="https://api.telegram.org/file/bot1:mock/videos/mock.mp4")return new Response(source);
  assert.equal(url,"https://api.telegram.org/bot1:mock/sendVideo");
  assert.equal(opts.body.get("chat_id"),"101");
  assert.equal(opts.body.get("protect_content"),"true");
  bytes=Buffer.from(await opts.body.get("video").arrayBuffer());
  sends++;
  if(loseReceipt) throw Error("connection closed after send");
  return Response.json({ok:true,result:{message_id:22,chat:{id:101},video:{file_id:"cut"}}});
};

try {
  // Source seconds 0 and 4 are sentinels. The requested [1,4) window
  // must contain exactly lime, blue and magenta, with white text only on blue.
  const file=join(tmp,"source.mp4"), output=join(tmp,"received.mp4");
  const colors=["red","lime","blue","magenta","yellow"];
  const inputs=colors.flatMap(c=>["-f","lavfi","-i",`color=c=${c}:s=640x640:r=25:d=1`]);
  execFileSync("ffmpeg",["-v","error",...inputs,"-f","lavfi","-i","sine=duration=5",
    "-filter_complex","[0:v][1:v][2:v][3:v][4:v]concat=n=5:v=1:a=0[v]",
    "-map","[v]","-map","5:a","-c:v","libx264","-c:a","aac",file]);
  source=readFileSync(file);
  assert.equal((await post(1,{},"wrong")).status,403);
  assert.equal((await post(1)).status,503);
  connectPrivateEdits({owner:101,accept(){throw Error("disk full");}});
  assert.equal((await post(1)).status,503);
  inbox=openPrivateVideo(config);connectPrivateEdits(inbox);
  await post(2,{chat:{type:"group",id:101}});
  await post(3,{from:{id:202}});
  await post(4,{from:{id:202},chat:{type:"private",id:202}});
  await post(5,{caption:"/edit https://example.org"});
  assert.equal(inbox.state(11),undefined);
  assert.equal((await post(1)).status,204);
  assert.equal(inbox.state(11),"queued");
  await post(6,{message_id:12});
  await post(7,{message_id:13,video:null,text:"/cancel_edit",reply_to_message:{message_id:12}});
  assert.equal(inbox.state(12),"cancelled");
  assert.deepEqual(calls,[]);
  inbox.close();inbox=openPrivateVideo(config);connectPrivateEdits(inbox);
  await post(1);
  assert.equal(await inbox.runNext(),"sent");
  assert.equal(await inbox.runNext(),null);
  assert.deepEqual(calls,["getFile","mock.mp4","sendVideo"]);
  assert.equal(sends,1);
  writeFileSync(output,bytes,{mode:0o600});
  const streams=JSON.parse(execFileSync("ffprobe",["-v","error","-show_streams","-of","json",output])).streams;
  const video=streams.find(s=>s.codec_type==="video");
  assert.equal(video.codec_name,"h264");
  assert(streams.some(s=>s.codec_name==="aac"));
  assert.equal(video.width*16,video.height*9);
  assert.equal(+video.duration,3);
  execFileSync("ffmpeg",["-v","error","-xerror","-i",output,"-f","null","-"]);
  const stride=video.width*video.height*3;
  const rgb=execFileSync("ffmpeg",["-v","error","-i",output,"-pix_fmt","rgb24","-f","rawvideo","-"],
    {maxBuffer:stride*76});
  assert.equal(rgb.length,75*stride);
  const visible=[];
  for(let f=0;f<75;f++){
    const frame=rgb.subarray(f*stride,(f+1)*stride);
    assert.deepEqual([...frame.subarray(0,3)].map(v=>Number(v>128)),[[0,1,0],[0,0,1],[1,0,1]][Math.floor(f/25)]);
    let white=0;
    for(let i=0;i<stride;i+=3)if(Math.min(frame[i],frame[i+1],frame[i+2])>190)white++;
    if(white>20)visible.push(f);
  }
  assert.deepEqual(visible,Array.from({length:25},(_,i)=>i+25));
  // Lose the response after the transport has already read the whole MP4.
  loseReceipt=true;
  await post(20,{message_id:20});
  assert.equal(await inbox.runNext(),"review");
  inbox.close();inbox=openPrivateVideo(config);connectPrivateEdits(inbox);
  await post(20,{message_id:20});
  assert.equal(await inbox.runNext(),null);
  assert.equal(inbox.state(20),"review");
  assert.equal(sends,2,"one attempt per distinct upload, no resend after restart");
  console.log("PASS second upload with lost response remains in review after restart");
  console.log("PASS authenticated POST, retry after failed commit, isolation, cancellation, restart and duplicate delivery");
  console.log("PASS first protected mocked sendVideo",bytes.length,"bytes",video.width,video.height,"H.264/AAC, decoded 75 frames");
  console.log("PASS source [1,4) in order, caption [2,3) only on output frames 25–49");
} finally {
  connectPrivateEdits(null);
  globalThis.fetch=originalFetch;
  inbox?.close();
  rmSync(tmp,{recursive:true,force:true});
}
