'use strict';
const http=require('http'),fs=require('fs'),p=require('path'),{Bridge}=require('../src/app/bridge.cjs');
const assert=require('node:assert/strict');const {Room}=require('../src/app/room.cjs'),ws=require('../src/app/workspace.cjs');
const root=fs.mkdtempSync(p.join(fs.realpathSync.native(require('os').tmpdir()),'zood-agent-test-'));let requests=0,steps=[],result;
const server=http.createServer(async(req,res)=>{
 try{
 const chunks=[];for await(const c of req)chunks.push(c);
 const raw=Buffer.concat(chunks);
 const body=JSON.parse((req.headers['content-encoding']==='zstd'?require('zlib').zstdDecompressSync(raw):raw).toString());
 const names=body.tools.map(x=>x.name||x.type);console.log('tools',names.slice(0,22));
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});
 const send=(type,x)=>res.write('event: '+type+'\ndata: '+JSON.stringify({type,...x})+'\n\n');
 const n=++requests;
 const cmd="Set-Content -LiteralPath 'zoodai-proof.txt' -Value 'zoodai-agent-ok'; Get-Content -LiteralPath 'zoodai-proof.txt'";
 const shell=names.includes('shell_command')?'shell_command':names.includes('exec_command')?'exec_command':'shell';
 const args=shell==='exec_command'?{cmd}:shell==='shell_command'?{command:cmd}:{command:['powershell.exe','-NoProfile','-Command',cmd]};
 const item=n===1?{type:'function_call',id:'fc_test',call_id:'call_test',name:shell,arguments:JSON.stringify(args)}:{type:'message',role:'assistant',id:'m_test',content:[{type:'output_text',text:'Completed.'}]};
 send('response.created',{response:{id:'resp_'+n,status:'in_progress'}});
 send('response.output_item.added',{output_index:0,item});
 send('response.output_item.done',{output_index:0,item});
 send('response.completed',{response:{id:'resp_'+n,status:'completed',output:[item],usage:{input_tokens:1,output_tokens:1,total_tokens:2}}});res.end()
 }catch(e){console.log('mock',e.message.slice(0,75));res.writeHead(500);res.end()}
});
server.listen(0,'127.0.0.1',async()=>{
 let rpc;
 try{
 const folder=p.join(root,'profile1');fs.mkdirSync(folder);
 fs.writeFileSync(p.join(folder,'config.toml'),'model_provider = "local_fixture"\nmodel = "gpt-5.2"\n[model_providers.local_fixture]\nname = "Local test"\nbase_url = "http://127.0.0.1:'+server.address().port+'/v1"\nwire_api = "responses"\nrequires_openai_auth = false\n');
 const r=new Room(root,1);
 await r.boot();rpc=r.rpc;
 assert(!r.state.error,r.state.error);assert(!r.state.account);
 // Local test identity only. No credentials or real login.
 r.key='test';r.file=p.join(root,'test.json');r.state.account={type:'fixture'};
 ws.bind(r,rpc.cwd);ws.access(r,{cwd:rpc.cwd,full:true});
 await r.start('Test command execution only in the temporary project.');
 for(let j=0;j<350&&r.state.busy;j++)await new Promise(ok=>setTimeout(ok,100));
 const messages=r.current.messages;
 steps=messages.filter(x=>x.role==='tool').map(x=>x.kind);
 console.log(requests,steps,messages.map(m=>[m.role,m.status,m.code]));
 assert.equal(messages.at(-1).text,'Completed.');assert.equal(messages.find(m=>m.kind==='commandExecution').code,0);
 clearTimeout(r.poll);
 assert.equal(fs.readFileSync(p.join(rpc.cwd,'zoodai-proof.txt'),'utf8').trim(),'zoodai-agent-ok');
 assert(steps.includes('commandExecution'));assert.equal(r.state.busy,false);console.log('PASS: app-server model tool call executed, file verified');
 }catch(e){console.log(e.message.slice(0,350));process.exitCode=1}finally{rpc?.close();server.closeAllConnections();server.close()}
});


