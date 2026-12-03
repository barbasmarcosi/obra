const fs=require('node:fs'),path=require('node:path');
fs.mkdirSync('public/fonts',{recursive:true});
for(const name of ['manrope','space-grotesk','newsreader']){
 const from=path.join('node_modules','@fontsource-variable',name),to=path.join('public/fonts',name);
 fs.mkdirSync(to,{recursive:true});
 for(const item of ['index.css','files','LICENSE'])if(fs.existsSync(path.join(from,item)))fs.cpSync(path.join(from,item),path.join(to,item),{recursive:true});
}
for(const [pkg,filename] of [['react','react.production.min.js'],['react-dom','react-dom.production.min.js']])fs.copyFileSync('node_modules/'+pkg+'/umd/'+filename,'public/vendor/'+pkg+'.js');

fs.copyFileSync('node_modules/gsap/dist/gsap.min.js','public/vendor/gsap.min.js');

// Shared classic-script renderer: append into the CommonJS schema module too.
fs.appendFileSync('public/build/schema.js','\n'+fs.readFileSync('public/build/studio.js','utf8'));
