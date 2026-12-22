'use strict';
const fs=require('fs'),p=require('path'),{spawn}=require('child_process'),rl=require('readline'),os=require('os');
function locate(){
 const dir=p.join(process.env.LOCALAPPDATA||os.homedir(),'OpenAI','Codex','bin');
 const choices=[...(fs.existsSync(dir)?fs.readdirSync(dir).map(a=>p.join(dir,a,'codex.exe')).filter(a=>fs.existsSync(a)).sort((a,b)=>fs.statSync(b).mtimeMs-fs.statSync(a).mtimeMs):[]),...(process.env.PATH||'').split(';').filter(p.isAbsolute).map(d=>p.join(d,'codex.exe'))];
 const exe=choices.find(a=>fs.existsSync(a));
 if(!exe)throw Error('فایل اجرایی Codex پیدا نشد. نصب Codex Desktop را بررسی کن.');
 return exe;
}
function prepare(root,i){
 const home=p.join(root,'profile'+i),cwd=p.join(root,'room'+i);
 for(const dir of [home,cwd])fs.mkdirSync(dir,{recursive:true});
 const cfg=['cli_auth_credentials_store = "file"','approval_policy = "never"','sandbox_mode = "read-only"','[features]','shell_tool = true','[mcp_servers.trio_notes]','command = '+JSON.stringify(process.execPath),'args = '+JSON.stringify([p.join(__dirname,'notes.cjs'),p.join(root,'shared.txt')]),'startup_timeout_sec = 20','[mcp_servers.trio_notes.tools.read_shared_note]','approval_mode = "approve"'].join('\n');
 const file=p.join(home,'config.toml');
 if(!fs.existsSync(file))fs.writeFileSync(file,cfg,{flag:'wx'});
 return {home,cwd};
}
class Bridge {
 constructor(root,i,onmsg,debug){
   const native=i===0;
   const {home,cwd}=native?{home:root,cwd:os.homedir()}:prepare(root,i);
   this.cwd=cwd;this.pending=new Map();this.id=0;
   const env={...process.env};
   for(const k in env)if(/^(CODEX_|OPENAI_|CHATGPT_|NODE_OPTIONS)/i.test(k))delete env[k];
   env.CODEX_HOME=home;
   this.warnings=[];
   if(!native){
    if(Bridge.catalogWarning)this.warnings.push(Bridge.catalogWarning);
    if(Bridge.installed)try{
     this.warnings.push(...require('./extensions.cjs').setup(home,Bridge.installed).warnings)
    }catch{this.warnings.push('Could not update local extensions. Check profile permissions.')}
   }
   const cp=this.child=spawn(locate(),native?['app-server','--stdio']:['app-server','--stdio','-c','features.shell_tool=true','-c','mcp_servers.trio_notes.command='+JSON.stringify(process.execPath),'-c','mcp_servers.trio_notes.args='+JSON.stringify([p.join(__dirname,'notes.cjs'),p.join(root,'shared.txt')])],{cwd,env,windowsHide:true,stdio:'pipe'});
   cp.stdin.on('error',()=>{});
   cp.stderr.on('data',chunk=>{if(debug)debug(chunk.toString().slice(0,300))});
   const down=()=>{if(this.down)return;this.down=true;for(const {fail} of this.pending.values())fail(Error('ارتباط با Codex قطع شد. دوباره تلاش کن.'));this.pending.clear();onmsg('offline',{})};
   cp.on('error',down);cp.on('exit',down);
   rl.createInterface({input:cp.stdout,crlfDelay:Infinity}).on('line',line=>{
     let m;try{m=JSON.parse(line)}catch{return}
     if(m.id!=null&&m.method){
       const result=m.method.endsWith('requestApproval')?{decision:'decline'}:m.method.includes('elicitation')?{action:'decline',content:null,_meta:null}:null;
       this.send({id:m.id,...(result?{result}:{error:{code:-32601,message:'Unsupported operation'}})});return
     }
     if(m.id!=null){
       const waiter=this.pending.get(m.id);if(!waiter)return;
       this.pending.delete(m.id);
       if(m.error)waiter.fail(Error(m.error.message));else waiter.ok(m.result);
     }else if(m.method)onmsg(m.method,m.params||{});
   });
   this.ready=this.call('initialize',{clientInfo:{name:'zoodai_desktop',title:'ZoodAI',version:require('./version.json')},capabilities:{experimentalApi:true}}).then(()=>this.send({method:'initialized'}));
 }
 send(m){if(!this.down)this.child.stdin.write(JSON.stringify(m)+'\n')}
 call(method,params,ms=30000){
   if(this.down)return Promise.reject(Error('ارتباط با Codex قطع شده است.'));
   return new Promise((resolve,reject)=>{
     const id=++this.id;
     const timer=setTimeout(()=>{this.pending.delete(id);reject(Error('مهلت پاسخ Codex تمام شد. اتصال را بررسی کن.'))},ms);
     this.pending.set(id,{ok:x=>{clearTimeout(timer);resolve(x)},fail:x=>{clearTimeout(timer);reject(x)}});
     this.send({method,id,params});
   });
 }
 async request(...args){await this.ready;return this.call(...args)}
 close(){this.child.stdin.end();setTimeout(()=>this.child.kill(),1200).unref()}
}
module.exports={Bridge};

