(() => {
  const canvas = document.getElementById("scratch"), ctx = canvas.getContext("2d");
  const status = document.getElementById("status"), title = document.getElementById("prizeTitle");
  const message = document.getElementById("prizeMessage"), again = document.getElementById("playAgain");
  let drawing=false, revealed=false, playId=null;
  const config=window.APP_CONFIG||{};
  const configured=config.SUPABASE_URL && !config.SUPABASE_URL.includes("YOUR_") && config.SUPABASE_ANON_KEY && !config.SUPABASE_ANON_KEY.includes("YOUR_");
  const browserIdKey="eagle_christmas_browser_id";
  let browserId=localStorage.getItem(browserIdKey);
  if(!browserId){browserId=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random());localStorage.setItem(browserIdKey,browserId);}
  function sizeCanvas(){
    const r=canvas.getBoundingClientRect(), dpr=window.devicePixelRatio||1;
    canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle="#c7cbd0";ctx.fillRect(0,0,r.width,r.height);
    ctx.fillStyle="#263b32";ctx.textAlign="center";ctx.font="bold 24px sans-serif";ctx.fillText("ขูดตรงนี้",r.width/2,r.height/2-5);
    ctx.font="16px sans-serif";ctx.fillText("SCRATCH TO REVEAL",r.width/2,r.height/2+28);
    ctx.globalCompositeOperation="destination-out";
  }
  async function start(){
    revealed=false;again.hidden=true;title.textContent="กำลังเตรียมบัตร...";message.textContent="กรุณารอสักครู่";
    sizeCanvas();
    if(!configured){title.textContent="ยังไม่ได้ตั้งค่าระบบ";message.textContent="ผู้จัดงานต้องเชื่อมต่อ Supabase ก่อนเปิดเล่นจริง";status.classList.add("error");status.textContent="กรุณาตั้งค่า config.js และระบบหลังบ้านก่อน";return;}
    try{
      const res=await fetch(config.SUPABASE_URL+"/functions/v1/play",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+config.SUPABASE_ANON_KEY,"apikey":config.SUPABASE_ANON_KEY},body:JSON.stringify({browser_id:browserId})});
      const data=await res.json();if(!res.ok)throw new Error(data.error||"ไม่สามารถรับบัตรได้");
      playId=data.play_id;title.textContent=data.prize_title;message.textContent=data.prize_message;
      status.classList.remove("error");status.textContent="ใช้นิ้วถูบนบัตรเพื่อเปิดข้อความ";
    }catch(e){title.textContent="ยังไม่สามารถเปิดบัตรได้";message.textContent=e.message;status.classList.add("error");status.textContent="โปรดลองอีกครั้งหรือติดต่อผู้จัดงาน";}
  }
  function point(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
  function scratch(e){if(!drawing||revealed)return;const p=point(e);ctx.beginPath();ctx.arc(p.x,p.y,22,0,Math.PI*2);ctx.fill();}
  function checkReveal(){if(revealed)return;const img=ctx.getImageData(0,0,canvas.width,canvas.height).data;let clear=0;for(let i=3;i<img.length;i+=32)if(img[i]<30)clear++;if(clear/(img.length/32)>.42){revealed=true;ctx.clearRect(0,0,canvas.width,canvas.height);status.textContent="เปิดข้อความเรียบร้อยแล้ว 🎉";again.hidden=false;}}
  canvas.addEventListener("pointerdown",e=>{drawing=true;canvas.setPointerCapture(e.pointerId);scratch(e);});
  canvas.addEventListener("pointermove",e=>{scratch(e);if(drawing)checkReveal();});
  ["pointerup","pointercancel","lostpointercapture"].forEach(n=>canvas.addEventListener(n,()=>drawing=false));
  again.addEventListener("click",start);window.addEventListener("resize",()=>{if(!revealed)sizeCanvas();});
  start();
})();