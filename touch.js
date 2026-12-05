(()=>{if(!(matchMedia("(pointer: coarse)").matches||"ontouchstart"in window))return;document.body.classList.add("touch");const h=1.5,m=1,v=.25;let i=Math.min(devicePixelRatio||1,h);try{Object.defineProperty(window,"devicePixelRatio",{get:()=>i,configurable:!0})}catch{}let p=0,y=performance.now(),c=0;requestAnimationFrame(function e(t){p++;const n=t-y;if(n>=1e3){const s=Math.round(p*1e3/n);p=0,y=t,s<38&&i>m?(i=Math.max(m,i-v),c=0,dispatchEvent(new Event("resize"))):s>55&&i<h?++c>=5&&(i=Math.min(h,i+v),c=0,dispatchEvent(new Event("resize"))):c=0}requestAnimationFrame(e)}),document.documentElement.style.overflow="hidden",document.body.style.overflow="hidden",document.body.style.touchAction="none";const f=document.createElement("div");f.id="touch-ui",f.innerHTML=`
    <div id="tj-base"><div id="tj-knob"></div></div>
    <div id="tj-e">E</div>`,document.body.appendChild(f);const g=document.createElement("style");g.textContent=`
    #touch-ui { position: fixed; inset: 0; pointer-events: none; z-index: 900; }
    #tj-base {
      position: absolute; left: 26px; bottom: 34px; width: 118px; height: 118px;
      border-radius: 50%; background: rgba(60, 48, 38, 0.28);
      border: 2px solid rgba(255, 248, 235, 0.55); pointer-events: auto;
      touch-action: none; -webkit-user-select: none; user-select: none;
    }
    #tj-knob {
      position: absolute; left: 50%; top: 50%; width: 52px; height: 52px;
      margin: -26px 0 0 -26px; border-radius: 50%;
      background: rgba(255, 248, 235, 0.85); box-shadow: 0 2px 8px rgba(40, 28, 16, 0.35);
      transition: transform 0.08s;
    }
    #tj-e {
      position: absolute; right: 30px; bottom: 44px; width: 74px; height: 74px;
      border-radius: 50%; background: rgba(255, 248, 235, 0.9);
      border: 2px solid rgba(60, 48, 38, 0.5); color: #3c3026;
      font: 700 26px/70px -apple-system, sans-serif; text-align: center;
      pointer-events: auto; touch-action: none; -webkit-user-select: none; user-select: none;
    }
    #tj-e:active { transform: scale(0.92); background: rgba(246, 198, 74, 0.95); }`,document.head.appendChild(g);const x=(e,t)=>new KeyboardEvent(e,{bubbles:!0,cancelable:!0,...t}),E=e=>dispatchEvent(x("keydown",{code:e,key:e==="KeyE"?"e":e.slice(3).toLowerCase()})),w=e=>dispatchEvent(x("keyup",{code:e})),k=document.getElementById("tj-e");k.addEventListener("touchstart",e=>{e.preventDefault(),E("KeyE")},{passive:!1}),k.addEventListener("touchend",e=>{e.preventDefault(),w("KeyE")},{passive:!1});const a=document.getElementById("tj-base"),j=document.getElementById("tj-knob"),o=59,d=.28;let r=null;const u=new Set,M=(e,t)=>{const n=new Set;return Math.hypot(e,t)/o<d||(t<-o*d*.6&&n.add("KeyW"),t>o*d*.6&&n.add("KeyS"),e<-o*d*.6&&n.add("KeyA"),e>o*d*.6&&n.add("KeyD")),n},D=e=>{for(const t of u)e.has(t)||(w(t),u.delete(t));for(const t of e)u.has(t)||(E(t),u.add(t))};a.addEventListener("touchstart",e=>{e.preventDefault(),r===null&&(r=e.changedTouches[0].identifier)},{passive:!1}),a.addEventListener("touchmove",e=>{e.preventDefault();for(const t of e.changedTouches){if(t.identifier!==r)continue;const n=a.getBoundingClientRect();let s=t.clientX-(n.left+n.width/2),l=t.clientY-(n.top+n.height/2);const b=Math.hypot(s,l);b>o&&(s*=o/b,l*=o/b),j.style.transform=`translate(${s}px, ${l}px)`,D(M(s,l))}},{passive:!1});const K=e=>{for(const t of e.changedTouches)t.identifier===r&&(r=null,j.style.transform="",D(new Set))};a.addEventListener("touchend",K),a.addEventListener("touchcancel",K)})();
