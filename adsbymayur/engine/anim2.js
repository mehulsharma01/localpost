(function(){
  const A=[]; const D=window.SCENE_DUR||1.0;
  const easeOut='cubic-bezier(.16,1,.3,1)', spring='cubic-bezier(.34,1.56,.64,1)', snap='cubic-bezier(.2,1.4,.4,1)';
  const K=Math.min(1,D/1.0);
  function an(el,kf,start,dur,ease,raw){ if(!el) return; if(!raw){start*=K;dur*=K;} const a=el.animate(kf,{duration:dur*1000,delay:start*1000,fill:'both',easing:ease||easeOut}); a.pause(); A.push(a); }
  const q=s=>document.querySelector(s), qa=s=>[...document.querySelectorAll(s)];
  const stage=document.createElement('div'); stage.style.cssText='position:absolute;inset:0;transform-origin:50% 45%';
  [...document.body.childNodes].forEach(n=>{ if(n.tagName!=='SCRIPT') stage.appendChild(n); });
  document.body.appendChild(stage);
  // no camera zoom
  const rk=q('.rk'), isCTA=!rk && !!qa('div').find(d=>d.textContent.trim()==='SHOES');
  window._waits=[];
  if(!rk && !isCTA){ // HOOK
    const blocks=[...stage.children]; const grid=blocks[0], head=blocks[2];
    an(grid,[{transform:'rotate(-4deg) scale(1.12) translateY(260px)',opacity:.55},{transform:'rotate(-4deg) scale(1.12) translateY(0)',opacity:.95}],0,.7,easeOut,true);
    an(grid,[{marginTop:'0px'},{marginTop:'-160px'}],.7,D-.7,'linear',true);
    const big=head.children[0];
    // split headline into words
    const parts=[]; big.childNodes.forEach(n=>{ if(n.nodeType===3) n.textContent.split(/(\s+)/).forEach(w=>parts.push([w,''])); else n.textContent.split(/(\s+)/).forEach(w=>parts.push([w,'lime'])); });
    big.innerHTML=parts.map(([w,c])=>/^\s+$/.test(w)?' ':w?`<span class="${c}" style="display:inline-block">${w}</span>`:'').join('');
    [...big.children].forEach((s,i)=>an(s,[{opacity:.12,transform:'translateY(70px) scale(.92)',filter:'blur(10px)'},{opacity:1,transform:'none',filter:'blur(0)'}],i*.15,.38,easeOut,true));
    an(head.children[1],[{opacity:0,transform:'translateY(40px)'},{opacity:1,transform:'none'}],1.2,.5,easeOut,true);
  } else if(rk){ // AD
    const one=rk.textContent.trim()==='1';
    an(rk,[{transform:'scale(0) rotate(-120deg)'},{transform:'scale(1) rotate(0)'}],0,.35,spring);
    an(q('.brand'),[{opacity:0,transform:'translateX(-40px)'},{opacity:1,transform:'none'}],.06,.3);
    an(q('.live'),[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],.12,.3,spring);
    an(q('.h'),[{opacity:.2,transform:'translateY(40px)',clipPath:'inset(0 0 60% 0)'},{opacity:1,transform:'none',clipPath:'inset(0 0 0 0)'}],0,.3);
    const ad=q('.ad'); an(ad,[{transform:'translateX(-50%) translateY(520px) rotate(5deg) scale(.9)',opacity:.3},{transform:'translateX(-50%) translateY(0) rotate(0) scale(1)',opacity:1}],0,.42,easeOut);
    an(q('.ad .pl'),[{opacity:1},{opacity:0}],.45,.2);
    an(q('.big'),[{opacity:0,transform:'translateY(60px)'},{opacity:1,transform:'none'}],.1,.3);
    const fill=q('.fill'); const w=fill.style.width; an(fill,[{width:'0%'},{width:w}],.25,.6,easeOut);
    an(q('.live i'),[{opacity:1},{opacity:.2},{opacity:1}],0,.8,'ease-in-out',true);
    if(one){ const fl=document.createElement('div'); fl.style.cssText='position:absolute;inset:0;background:#B6F07A;z-index:50'; document.body.appendChild(fl); an(fl,[{opacity:.85},{opacity:0}],0,.25,'linear',true); }
    const bn=q('.big b'); const v=parseInt(bn.textContent); window._count={el:bn,v,t0:.1*K,d:.5*K};
    const img=q('.ad img'); const n=img.getAttribute('src').match(/ad(\d+)/)[1];
    window._clip={el:img,base:'../clips/'+n+'/'};
  } else { // CTA
    const wrap=[...stage.children].pop(); const [t,box,line]=wrap.children;
    an(t,[{opacity:0,transform:'translateY(70px)'},{opacity:1,transform:'none'}],0,.4);
    an(box,[{opacity:0,transform:'translateY(400px) scale(.9)'},{opacity:1,transform:'none'}],.1,.5,spring);
    const sw=box.children[1]; window._type={el:sw,txt:'SHOES',t0:.45*K,d:.35*K};
    an(line,[{opacity:0,transform:'scale(.85)'},{opacity:1,transform:'none'}],.7,.35,spring);
  }
  window.seek=async function(t){
    A.forEach(a=>a.currentTime=t*1000);
    const c=window._count; if(c){ const k=Math.min(1,Math.max(0,(t-c.t0)/c.d)); c.el.textContent=Math.round(c.v*(1-Math.pow(1-k,3))); }
    const y=window._type; if(y){ const k=Math.min(1,Math.max(0,(t-y.t0)/y.d)); y.el.textContent=y.txt.slice(0,Math.round(k*y.txt.length))||'\u200b'; }
    const v=window._clip; if(v){ const f=Math.min(66,1+Math.floor(t*30)); v.el.src=v.base+String(f).padStart(3,'0')+'.jpg'; await v.el.decode().catch(()=>{}); }
  };
  document.body.dataset.anim='1';
})();
