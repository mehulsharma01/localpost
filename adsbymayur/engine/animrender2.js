// node animrender.js <framesDir> <outDir> <name:dur,...>
const {chromium}=require('playwright'); const fs=require('fs'); const path=require('path');
(async()=>{
  const [dir,out,list]=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1080,height:1920}});
  pg.on('pageerror',e=>console.log('ERR',e.message));
  let idx=0;
  for(const item of list.split(',')){
    const [name,dur]=item.split(':'); const D=parseFloat(dur); const n=Math.round(D*30);
    await pg.goto('file://'+path.join(dir,name+'.html')); await pg.evaluate(()=>document.fonts.ready);
    await pg.waitForLoadState('networkidle').catch(()=>{});
    await pg.evaluate(d=>{window.SCENE_DUR=d},D);
    await pg.addScriptTag({path:path.join(dir,'anim2.js')});
    for(let f=0;f<n;f++){ await pg.evaluate(async t=>{await window.seek(t)},f/30);
      await pg.screenshot({path:path.join(out,String(idx++).padStart(5,'0')+'.jpg'),type:'jpeg',quality:92}); }
    console.log(name,n);
  }
  await b.close();
})();
