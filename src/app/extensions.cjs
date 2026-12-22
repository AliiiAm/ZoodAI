'use strict';
const fs=require('fs'),p=require('path'),os=require('os'),crypto=require('crypto');
const nativeHome=p.join(os.homedir(),'.codex');
const safe=s=>typeof s==='string'&&/^[a-zA-Z0-9_-][a-zA-Z0-9_.+-]*$/.test(s);
function setup(home,installed){
 const lines=[],warnings=[];
 const file=p.join(home,'config.toml'),original=fs.readFileSync(file,'utf8');
 const config=original.replace(/\n# ZoodAI extensions begin\n[\s\S]*?# ZoodAI extensions end\n/,'');
 for(const market of installed.marketplaces||[]){
  if(!market.path||!safe(market.name))continue;
  let root=p.resolve(market.path,'../../..');
  if(!fs.existsSync(market.path))continue;
  if(market.name==='openai-bundled'){
   const dest=p.join(home,'.tmp','bundled-marketplaces',market.name);
   const stamp=dir=>{try{return fs.readFileSync(p.join(dir,'.materialization-key'),'utf8')}catch{return ''}};
   if(!stamp(root)||stamp(root)!==stamp(dest)||!fs.existsSync(p.join(dest,'.agents','plugins','marketplace.json')))fs.cpSync(root,dest,{recursive:true,filter:f=>!fs.lstatSync(f).isSymbolicLink()});
   root=dest;
  }
  if(!config.includes('[marketplaces.'+market.name+']')&&!config.includes('[marketplaces."'+market.name+'"]')){
   lines.push('[marketplaces.'+market.name+']','source_type = "local"','source = '+JSON.stringify(root));
  }
  for(const x of market.plugins||[]){
   if(!x.installed||!x.enabled||x.disabledReason||!safe(x.name)||!safe(x.localVersion)||x.id!==x.name+'@'+market.name)continue;
   if(config.includes('[plugins."'+x.id+'"]'))continue;
   try{
    const rel=p.join('plugins','cache',market.name,x.name,x.localVersion);
    const src=p.join(nativeHome,rel),dst=p.join(home,rel);
    if(!fs.existsSync(dst)){
     const tmp=p.join(home,'.tmp','zood-'+crypto.randomUUID());
     fs.mkdirSync(p.dirname(dst),{recursive:true});
     fs.cpSync(src,tmp,{recursive:true,filter:f=>!['.git','.env','auth.json','credentials.json'].includes(p.basename(f))&&!fs.lstatSync(f).isSymbolicLink()});
     fs.renameSync(tmp,dst);
    }
    lines.push('[plugins."'+x.id+'"]','enabled = true');
   }catch{warnings.push('Could not load '+x.name)}
  }
 }
 const skills=p.join(nativeHome,'skills');
 if(fs.existsSync(skills))for(const entry of fs.readdirSync(skills,{withFileTypes:true})){
  if(!entry.isDirectory()||entry.name.startsWith('.'))continue;
  const src=p.join(skills,entry.name),dst=p.join(home,'skills',entry.name);
  try{
   if(!fs.existsSync(dst)){
    fs.mkdirSync(p.dirname(dst),{recursive:true});
    fs.symlinkSync(src,dst,'junction')
   }
  }catch{warnings.push('Could not load '+entry.name)}
 }
 const next=config+'\n# ZoodAI extensions begin\n'+lines.join('\n')+'\n# ZoodAI extensions end\n';
 if(next!==original){
  const tmp=file+'.'+crypto.randomUUID();
  fs.writeFileSync(tmp,next,{flag:'wx'});
  fs.renameSync(tmp,file)
 }
 return {warnings}
}
module.exports={setup};
