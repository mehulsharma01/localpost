// node animrender3.js <outDir> <anim.js> <startIdx> <htmlPath:dur>...
const {chromium}=require('playwright'); const fs=require('fs');
(async()=>{
  const [out,anim,start,...items]=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1080,height:1920}});
  pg.on('pageerror',e=>console.log('ERR',e.message));
  let idx=+start;
  for(const item of items){
    const i=item.lastIndexOf(':'); const file=item.slice(0,i), D=parseFloat(item.slice(i+1)); const n=Math.round(D*30);
    await pg.goto('file://'+file); await pg.evaluate(()=>document.fonts.ready);
    await pg.waitForLoadState('networkidle').catch(()=>{});
    await pg.evaluate(d=>{window.SCENE_DUR=d},D);
    await pg.addScriptTag({path:anim});
    for(let f=0;f<n;f++){ await pg.evaluate(async t=>await window.seek(t),f/30);
      await pg.screenshot({path:out+'/'+String(idx++).padStart(5,'0')+'.jpg',type:'jpeg',quality:92}); }
    console.log(file.split('/').pop(),n,idx);
  }
  await b.close();
})();
