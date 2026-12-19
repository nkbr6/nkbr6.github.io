// Christmas card for Hannah — slideshow, decorations, snow
const DECOR_STEP = 52;      // px between decorations around the photo
const SLIDE_MS = 180;
const EMOJIS = ["🎄","🎁","🍬","⭐","🔔","🎀","❄️","✨","⛄","🧦","🕯️","🍪","🌟","🦌","🎅"];
const BALL_COLORS = [["#ff9a9a","#c0392b"],["#ffe9a8","#d4af37"],["#a8e6ff","#2471a3"],["#c8f7c5","#1e8449"],["#e8c8ff","#7d3c98"]];
const BULB_COLORS = ["#ff5a5a","#ffd75a","#5aff8a","#5ac8ff","#ff5ad2"];
const SNOWFLAKES = 120;

const wrap = document.getElementById("framewrap");
const img = document.getElementById("photo");
const count = document.getElementById("count");
const bar = document.getElementById("bar");
const title = document.getElementById("title");

/* --- decorations around the photo perimeter --- */
(function(){
const box=document.getElementById("decor");
const emojis_unused=["🎄","🎁","🍬","⭐","🔔","🎀","❄️","✨","⛄","🧦","🕯️","🍪","🌟","🦌","🎅"];
const colors_unused=[["#ff9a9a","#c0392b"],["#ffe9a8","#d4af37"],["#a8e6ff","#2471a3"],["#c8f7c5","#1e8449"],["#e8c8ff","#7d3c98"]];
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
function layout(){
  box.innerHTML="";seed=7;
  const img=document.getElementById("photo");
  let w=img.offsetWidth,h=img.offsetHeight;if(!w||!h)return;
  const rotated=img.style.transform.includes("rotate");
  if(rotated){[w,h]=[h,w];}
  const ox=(wrap.offsetWidth-w)/2,oy=(wrap.offsetHeight-h)/2;
  const step=DECOR_STEP,per=2*(w+h),n=Math.floor(per/step);
  const bulbColors_unused=["#ff5a5a","#ffd75a","#5aff8a","#5ac8ff","#ff5ad2"];
  for(let i=0;i<n;i++){
    let d=i*step+step/2,x,y;
    if(d<w){x=d;y=0;}else if(d<w+h){x=w;y=d-w;}
    else if(d<2*w+h){x=2*w+h-d;y=h;}else{x=0;y=per-d;}
    const b=document.createElement("div");b.className="bulb";
    const c=BULB_COLORS[i%BULB_COLORS.length];
    b.style.background=c;b.style.boxShadow=`0 0 12px 4px ${c}`;
    b.style.animationDelay=(i%5*0.18)+"s";
    b.style.left=(ox+x-5)+"px";b.style.top=(oy+y-5)+"px";
    box.appendChild(b);
  }
  for(let i=0;i<n;i++){
    let d=i*step,x,y;
    if(d<w){x=d;y=0;}else if(d<w+h){x=w;y=d-w;}
    else if(d<2*w+h){x=2*w+h-d;y=h;}else{x=0;y=per-d;}
    const el=document.createElement("div");
    if(i%3===2){el.className="ball";const c=BALL_COLORS[Math.floor(rnd()*colors.length)];
      el.style.background=`radial-gradient(circle at 35% 30%,${c[0]},${c[1]})`;}
    else{el.className="deco";el.textContent=EMOJIS[Math.floor(rnd()*emojis.length)];
      el.style.fontSize=(1.3+rnd()*.7)+"rem";}
    el.style.left=(ox+x-16)+"px";el.style.top=(oy+y-16)+"px";
    box.appendChild(el);
  }
}
new ResizeObserver(layout).observe(wrap);document.getElementById("photo").addEventListener("load",layout);
window.__layoutDecor=layout;
})();

/* --- slideshow --- */
let photos = [];
let i = -1;
const fmt = d => new Date(d + "T12:00").toLocaleDateString("en-CA", {month: "long", day: "numeric"});




function show(){
  if(i<0){img.style.display="none";document.getElementById("framewrap").style.height="auto";document.querySelectorAll("#decor,#garland").forEach(e=>e.style.display="none");count.textContent="Our 2026, in pictures. Swipe to begin.";bar.style.width="0";return;}
  if(i>=photos.length){img.style.display="none";document.getElementById("framewrap").style.height="auto";document.querySelectorAll("#decor,#garland").forEach(e=>e.style.display="none");title.textContent="Love, Nikita";count.textContent="Merry Christmas";bar.style.width="100%";return;}
  title.textContent="Merry Christmas, Hannah";img.style.display="block";document.querySelectorAll("#decor,#garland").forEach(e=>e.style.display="block");document.getElementById("framewrap").style.height="70dvh";img.src=photos[i].src;if(photos[i].rotate){const r=document.getElementById("framewrap").getBoundingClientRect();
img.style.width=r.height+"px";img.style.height=r.width+"px";img.style.transform=`rotate(${photos[i].rotate}deg)`;}
else{img.style.width="100%";img.style.height="100%";img.style.transform="";}
  count.textContent=fmt(photos[i].date)+" · "+(i+1)+" / "+photos.length;bar.style.width=((i+1)/photos.length*100)+"%";
  if(i+1<photos.length)new Image().src=photos[i+1].src;
}
let animating = false;
function move(d) {
  if (animating) return;
  const n = Math.max(-1, Math.min(photos.length, i + d));
  if (n === i) return;
  if (i < 0 || i >= photos.length) { i = n; show(); return; }
  animating = true;
  img.style.transform = `translateX(${-100 * d}%)`;
  setTimeout(() => {
    i = n; show();
    img.style.transition = "none";
    img.style.transform = `translateX(${100 * d}%)`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      img.style.transition = "";
      img.style.transform = photos[i] && photos[i].rotate ? `rotate(${photos[i].rotate}deg)` : "";
      setTimeout(() => animating = false, SLIDE_MS);
    }));
  }, SLIDE_MS);
}

document.addEventListener("keydown", e => {
  if (e.key === "ArrowRight") move(1);
  if (e.key === "ArrowLeft") move(-1);
});
let touchX = null, swiped = false;
addEventListener("touchstart", e => touchX = e.touches[0].clientX);
addEventListener("touchend", e => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 40) { swiped = true; move(dx < 0 ? 1 : -1); }
  touchX = null;
});
addEventListener("click", e => {
  if (swiped) { swiped = false; return; }
  move(e.clientX > innerWidth / 2 ? 1 : -1);
});

fetch("photos.json").then(r => r.json()).then(data => { photos = data; show(); });

/* --- snow --- */
const c=document.getElementById("snow"),ctx=c.getContext("2d");let W,H,flakes=[];
function size(){W=c.width=innerWidth;H=c.height=innerHeight;
flakes=Array.from({length:SNOWFLAKES},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*2.5+.5,s:Math.random()*.8+.3,o:Math.random()*.6+.3}));}
size();addEventListener("resize",size);
(function snow(){ctx.clearRect(0,0,W,H);ctx.fillStyle="#fff";
for(const f of flakes){ctx.globalAlpha=f.o;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,7);ctx.fill();
f.y+=f.s;f.x+=Math.sin(f.y/40)*.3;if(f.y>H){f.y=-5;f.x=Math.random()*W;}}
requestAnimationFrame(snow);})();

