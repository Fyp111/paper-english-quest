(()=>{if(!(matchMedia("(pointer: coarse)").matches||"ontouchstart"in window))return;document.body.classList.add("touch");try{const e=Math.min(devicePixelRatio||1,1.5);Object.defineProperty(window,"devicePixelRatio",{value:e,configurable:!0})}catch{}document.documentElement.style.overflow="hidden",document.body.style.overflow="hidden",document.body.style.touchAction="none";const u=document.createElement("div");u.id="touch-ui",u.innerHTML=`
    <div id="tj-base"><div id="tj-knob"></div></div>
    <div id="tj-e">E</div>`,document.body.appendChild(u);const h=document.createElement("style");h.textContent=`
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
    #tj-e:active { transform: scale(0.92); background: rgba(246, 198, 74, 0.95); }`,document.head.appendChild(h);const p=(e,t)=>new KeyboardEvent(e,{bubbles:!0,cancelable:!0,...t}),f=e=>dispatchEvent(p("keydown",{code:e,key:e==="KeyE"?"e":e.slice(3).toLowerCase()})),b=e=>dispatchEvent(p("keyup",{code:e})),v=document.getElementById("tj-e");v.addEventListener("touchstart",e=>{e.preventDefault(),f("KeyE")},{passive:!1}),v.addEventListener("touchend",e=>{e.preventDefault(),b("KeyE")},{passive:!1});const i=document.getElementById("tj-base"),y=document.getElementById("tj-knob"),o=59,s=.28;let d=null;const a=new Set,x=(e,t)=>{const n=new Set;return Math.hypot(e,t)/o<s||(t<-o*s*.6&&n.add("KeyW"),t>o*s*.6&&n.add("KeyS"),e<-o*s*.6&&n.add("KeyA"),e>o*s*.6&&n.add("KeyD")),n},m=e=>{for(const t of a)e.has(t)||(b(t),a.delete(t));for(const t of e)a.has(t)||(f(t),a.add(t))};i.addEventListener("touchstart",e=>{e.preventDefault(),d===null&&(d=e.changedTouches[0].identifier)},{passive:!1}),i.addEventListener("touchmove",e=>{e.preventDefault();for(const t of e.changedTouches){if(t.identifier!==d)continue;const n=i.getBoundingClientRect();let c=t.clientX-(n.left+n.width/2),r=t.clientY-(n.top+n.height/2);const l=Math.hypot(c,r);l>o&&(c*=o/l,r*=o/l),y.style.transform=`translate(${c}px, ${r}px)`,m(x(c,r))}},{passive:!1});const g=e=>{for(const t of e.changedTouches)t.identifier===d&&(d=null,y.style.transform="",m(new Set))};i.addEventListener("touchend",g),i.addEventListener("touchcancel",g)})();
