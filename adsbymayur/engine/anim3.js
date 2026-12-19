(function(){
  const A=[]; const D=window.SCENE_DUR||1.0;
  const easeOut='cubic-bezier(.16,1,.3,1)', spring='cubic-bezier(.34,1.56,.64,1)';
  const K=Math.min(1,D/1.6); function an(el,kf,start,dur,ease){ if(!el) return; if(document.querySelector('.live')){start*=K;dur*=K;} const a=el.animate(kf,{duration:dur*1000,delay:start*1000,fill:'both',easing:ease||easeOut}); a.pause(); A.push(a); }
  const q=s=>document.querySelector(s), qa=s=>[...document.querySelectorAll(s)];
  const clips=[]; window._counts=[];
  const kids=[...document.body.children].filter(e=>!e.classList.contains('sky')&&!e.classList.contains('bg')&&!e.classList.contains('vig')&&e.tagName!=='SCRIPT');
  const cards=qa('.card');
  if(q('.live')){ // PAIR
    const [head,row]=kids;
    an(head.querySelector('.live'),[{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'none'}],0,.3,spring);
    const h=head.children[0].children[1]; an(h,[{opacity:.15,transform:'translateY(40px)',clipPath:'inset(0 0 60% 0)'},{opacity:1,transform:'none',clipPath:'inset(0 0 0 0)'}],0,.35);
    an(head.querySelector('.num'),[{opacity:0,transform:'translateX(60px)'},{opacity:1,transform:'none'}],.05,.4);
    [...row.children].forEach((col,i)=>{
      const tag=col.children[0], card=col.querySelector('.card');
      an(tag,[{opacity:0,transform:'translateY(-30px) scale(.8)'},{opacity:1,transform:'none'}],.15+i*.12,.35,spring);
      an(card,[{opacity:.3,transform:`translateY(${420+i*120}px) rotate(${i?4:-4}deg)`},{opacity:1,transform:'none'}],i*.12,.5);
      [...col.children].slice(2).forEach((e,j)=>an(e,[{opacity:0,transform:'translateY(30px)'},{opacity:1,transform:'none'}],.3+i*.12+j*.05,.3));
      const b=col.querySelector('.dl b'); 
    });
  } else if(cards.length>=12){ // HOOK wall
    cards.forEach((c,i)=>an(c.parentNode,[{opacity:.45,transform:'translateY(90px) scale(.9)'},{opacity:1,transform:'none'}],(i%4)*.05+Math.floor(i/4)*.1,.5));
    const box=kids[2], pill=kids[3];
    an(box,[{opacity:.5,transform:'scale(.8)'},{opacity:1,transform:'none'}],.15,.45,spring);
    if(pill) an(pill,[{opacity:0,transform:'translateY(40px)'},{opacity:1,transform:'none'}],.9,.4);
  } else { // CTA (sky)
    kids.forEach((e,i)=>{
      const last=i===kids.length-1;
      an(e,last?[{opacity:0,transform:'translateY(260px) scale(.9)'},{opacity:1,transform:'none'}]:[{opacity:0,transform:'translateY(80px)'},{opacity:1,transform:'none'}],i*.15,last?.6:.5,last?spring:easeOut);
    });
  }
  // play video cards
  qa('.card img').forEach(img=>{ const ui=img.parentNode.querySelector('.pp i'); if(!ui) return;
    const m=img.getAttribute('src').match(/ad_?(\w+)\.jpg/); if(m) clips.push({el:img,base:'../clips/'+m[1]+'/',max:105,bar:img.parentNode.querySelector('.pb b')}); });
  window.seek=async function(t){
    A.forEach(a=>a.currentTime=t*1000);
    window._counts.forEach(c=>{ const k=Math.min(1,Math.max(0,(t-c.t0)/c.d)); c.el.textContent=Math.round(c.v*(1-Math.pow(1-k,3))); });
    for(const v of clips){ const f=Math.min(v.max,1+Math.floor(t*30)); v.el.src=v.base+String(f).padStart(3,'0')+'.jpg'; if(v.bar) v.bar.style.width=(15+80*Math.min(1,t/3.5))+'%'; await v.el.decode().catch(()=>{}); }
  };
})();
