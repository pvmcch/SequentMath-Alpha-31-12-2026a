import fs from 'node:fs';
import crypto from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
const dir=process.env.SEQUENT_V6_DATA || 'server/data/v6';
fs.mkdirSync(dir,{recursive:true,mode:0o700});
const file=dir+'/governance.json', ledger=dir+'/ledger.jsonl';
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{proposals:[],sessions:[],times:[]};
// Restart never reactivates a previous approval.
for(const p of db.proposals) if(p.kind==='ai'&&p.status==='approved') p.status='suspended';
function save(){fs.writeFileSync(file+'.tmp',JSON.stringify(db),{mode:0o600});fs.renameSync(file+'.tmp',file);}
save();
export const context=new AsyncLocalStorage();
export const capabilities=['rag','summary','assessment'];
export function record(type,data){
 const key=Buffer.from(process.env.SEQUENT_LEDGER_KEY||'','hex'); if(key.length!==32)throw Error('Configure a 32-byte hex SEQUENT_LEDGER_KEY');
 const rows=fs.existsSync(ledger)?fs.readFileSync(ledger,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
 let prev='genesis'; for(const row of rows){const {digest,...body}=row;if(body.prev!==prev||hash(body)!==digest)throw Error('Ledger integrity failure');prev=digest;}
 const iv=crypto.randomBytes(12), c=crypto.createCipheriv('aes-256-gcm',key,iv);const encrypted=Buffer.concat([c.update(JSON.stringify(data)),c.final()]);
 const body={id:crypto.randomUUID(),at:new Date().toISOString(),type,prev,iv:iv.toString('hex'),tag:c.getAuthTag().toString('hex'),payload:encrypted.toString('base64')};
 const fd=fs.openSync(ledger,'a',0o600);try{fs.writeSync(fd,JSON.stringify({...body,digest:hash(body)})+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd);}return body.id;
}
export function propose(actor,members,input){
 if(!['ai','publish','leader'].includes(input.kind))throw Error('Invalid proposal');
 if(input.kind==='ai'&&(!capabilities.includes(input.capability)||!['gemini','openai','claude','compatible'].includes(input.provider)||!input.model||!input.purpose))throw Error('Capability, provider, exact model and purpose required');
 if(input.kind==='leader'&&!members.includes(input.leader))throw Error('Invalid leader');
 const p={id:crypto.randomUUID(),kind:input.kind,capability:input.capability,provider:input.provider,model:input.model,purpose:input.purpose,leader:input.leader,content:input.content,contentHash:hash(input.content??null),actor,members:[...members],votes:{},status:'pending',expires:Date.now()+3600000,calls:0,maxCalls:10,created:Date.now()};
 const leader=db.proposals.findLast(x=>x.kind==='leader'&&x.status==='approved');if(input.kind!=='leader'&&leader)p.authority=leader.leader;
 record('proposal',p);db.proposals.push(p);save();return p;
}
export function vote(actor,id,choice,rationale=''){const p=db.proposals.find(x=>x.id===id);if(!p||p.status!=='pending'||p.expires<=Date.now()||!p.members.includes(actor)||!['yes','no','abstain'].includes(choice))throw Error('Vote not permitted');if(p.authority&&(actor!==p.authority||!rationale.trim()))throw Error('Leader rationale required');if(p.votes[actor])throw Error('Vote already recorded');record('vote',{actor,id,choice,rationale});p.votes[actor]=choice;if(choice==='no')p.status='rejected';else if(p.authority?choice==='yes':p.members.every(m=>p.votes[m]==='yes'))p.status='approved';save();return p;}
export function suspend(actor){record('suspend',{actor});for(const p of db.proposals)if(p.kind==='ai'&&['approved','pending'].includes(p.status))p.status='suspended';save();}
let active=0;
export function status(actor){const approved=db.proposals.filter(p=>p.kind==='ai'&&p.status==='approved'&&p.expires>Date.now()&&p.calls<p.maxCalls);return {approved,active,history:db.sessions.length,proposals:db.proposals, hours:db.times.reduce((s,t)=>s+(Math.min(t.end??Date.now(),t.start+4*3600000)-t.start)/3600000,0),running:db.times.some(t=>t.actor===actor&&!t.end),ledgerConfigured:/^[a-f0-9]{64}$/i.test(process.env.SEQUENT_LEDGER_KEY||'')};}
export function timer(actor,action){const t=db.times.find(t=>t.actor===actor&&!t.end);if(action==='start'&&!t)db.times.push({actor,start:Date.now()});else if(action==='stop'&&t)t.end=Date.now();else throw Error('Invalid timer transition');save();}
export async function modelCall(capability,input,system=''){
 const actor=context.getStore();const p=db.proposals.findLast(p=>p.kind==='ai'&&p.capability===capability&&p.status==='approved'&&p.expires>Date.now()&&p.calls<p.maxCalls&&p.members.includes(actor));if(!p)throw Error('AI OFF: valid governance approval required');
 const config={gemini:[`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(p.model)}:generateContent`,process.env.GEMINI_API_KEY],openai:['https://api.openai.com/v1/chat/completions',process.env.OPENAI_API_KEY],claude:['https://api.anthropic.com/v1/messages',process.env.ANTHROPIC_API_KEY],compatible:[process.env.COMPATIBLE_MODEL_URL,process.env.COMPATIBLE_MODEL_KEY]}[p.provider];
 if(!config?.[0]||!config[1])throw Error('Provider configuration required');
 const [url,key]=config;const body=p.provider==='gemini'?{contents:[{parts:[{text:input}]}],systemInstruction:{parts:[{text:system}]}}:p.provider==='claude'?{model:p.model,max_tokens:4096,system,messages:[{role:'user',content:input}]}:{model:p.model,messages:[{role:'system',content:system},{role:'user',content:input}]};
 const id=record('invocation',{actor,approval:p.id,capability,provider:p.provider,model:p.model,body});p.calls++;db.sessions.push({id,capability,actor,approval:p.id});save();active++;
 try{const headers={'Content-Type':'application/json',...(p.provider==='gemini'?{'x-goog-api-key':key}:p.provider==='claude'?{'x-api-key':key,'anthropic-version':'2023-06-01'}:{Authorization:`Bearer ${key}`})};const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});const raw=await r.text();record('response',{id,status:r.status,raw});if(!r.ok)throw Error('Provider returned '+r.status);if(p.status!=='approved'||p.expires<=Date.now())throw Error('Authorisation revoked or expired');const j=JSON.parse(raw);const text=p.provider==='gemini'?j.candidates?.[0]?.content?.parts?.map(x=>x.text||'').join(''):p.provider==='claude'?j.content?.map(x=>x.text||'').join(''):j.choices?.[0]?.message?.content;if(!text)throw Error('Empty model response');return text;}catch(e){record('error',{id,message:String(e)});throw e;}finally{active--;}
}
export function exportLedger(){return fs.existsSync(ledger)?fs.readFileSync(ledger,'utf8'):'';}
