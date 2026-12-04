const fs=require('node:fs'),path=require('node:path');
fs.mkdirSync('public/fonts',{recursive:true});
for(const name of ['manrope','space-grotesk','newsreader']){
 const from=path.join('node_modules','@fontsource-variable',name),to=path.join('public/fonts',name);
 fs.mkdirSync(to,{recursive:true});
 for(const item of ['index.css','files','LICENSE'])if(fs.existsSync(path.join(from,item)))fs.cpSync(path.join(from,item),path.join(to,item),{recursive:true});
}
for(const [pkg,filename] of [['react','react.production.min.js'],['react-dom','react-dom.production.min.js']])fs.copyFileSync('node_modules/'+pkg+'/umd/'+filename,'public/vendor/'+pkg+'.js');

fs.rmSync('public/vendor/gsap.min.js',{force:true});

// Shared classic-script renderer: append into the CommonJS schema module too.
fs.appendFileSync('public/build/schema.js','\n'+fs.readFileSync('public/build/studio.js','utf8'));

// One render-blocking request for Studio 10+; preserve cascade order.
// Inline only font declarations, never font binaries. Relative archive paths are rewritten on export.
const files=['site.css','site-v2.css','site-v3.css','studio.css','studio-5.css','studio-6.css','studio-7.css','studio-8.css','studio-9.css','studio-10.css'];
const css=files.map(name=>fs.readFileSync(path.join('public',name),'utf8').replace(/@import url\(['"]?\/fonts\/([a-z-]+)\/index\.css['"]?\);/g,(_,font)=>fs.readFileSync(path.join('public/fonts',font,'index.css'),'utf8').replace(/url\(['"]?\.\/files\/([^)'"]+)['"]?\)/g,(_,file)=>"url('/fonts/"+font+"/files/"+file+"')"))).join('\n');
if(/@import/.test(css))throw Error('Unexpected Studio CSS import');
fs.writeFileSync('public/studio-100.css',css);
