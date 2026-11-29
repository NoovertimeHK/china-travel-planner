import {readFileSync,writeFileSync,mkdirSync,openSync,closeSync,renameSync,unlinkSync,existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {match,parseRoute,departureChoices,types} from './matcher.mjs';
import {summarizeWallet,parseBenefits,sectionOf} from './ledger.mjs';
import {lookupMemberships,mergeMemberships} from './onboarding.mjs';
import {travelRules,travelSummary,travelTypes} from './travel-scope.mjs';

const directory=dirname(fileURLToPath(import.meta.url));
const catalog=JSON.parse(readFileSync(join(directory,'catalog.json'),'utf8'));
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const localDate=()=>{const n=new Date();return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}`;};
function fail(code,message,details){const e=new Error(message);e.code=code;e.details=details;throw e;}
function need(condition,message,details){if(!condition)fail('INVALID_REQUEST',message,details);}
const empty=()=>({holdings:[],tiers:{},manual:[],wallet:{},legs:[],routeText:'',demo:false});
export const defaultStore=()=>resolve(process.env.TRAVEL_PERKS_HOME||join(homedir(),'.travel-perks'),'profile.json');
const product=id=>catalog.products.find(p=>p[0]===id);
const allRules=state=>travelRules(catalog.rules.filter(r=>r.products.some(p=>state.holdings.includes(p))).concat(state.manual));
const tierEligible=(r,state)=>!r.tierBy||!state.tiers[r.tierBy]||Object.hasOwn(r.eligibility||{},state.tiers[r.tierBy]);
function dated(value,label){need(validDate(value),`${label}必须是有效的 YYYY-MM-DD 日期`);return value;}
function supportedTier(id,tier){
 if(!tier)return;
 const declared=catalog.platformProfiles[id]?.tierBenefits?.tiers;
 const listed=declared||[...new Set(catalog.rules.filter(r=>r.tierBy===id).flatMap(r=>Object.keys(r.eligibility||{})))];
 need(!listed.length||listed.includes(tier),`不支持 ${id} 的等级 ${tier}`,{allowed:listed});
}
function validateState(s){
 need(object(s)&&Array.isArray(s.holdings)&&Array.isArray(s.manual)&&Array.isArray(s.legs)&&object(s.wallet),'档案结构无效');
 need(s.holdings.length<=500&&s.manual.length<=2000&&s.legs.length<=100,'档案条目过多');
 need(s.holdings.every(id=>typeof id==='string'&&product(id)),'档案含未收录的会员ID');
 need(s.tiers===undefined||object(s.tiers),'会员等级格式无效');
 for(const [id,tier]of Object.entries(s.tiers||{})){need(product(id)&&typeof tier==='string','会员等级ID无效');supportedTier(id,tier);}
 for(const r of s.manual)need(object(r)&&typeof r.id==='string'&&r.id.startsWith('import-')&&r.manual===true&&typeof r.name==='string'&&Array.isArray(r.types)&&r.types.every(t=>Object.hasOwn(types,t)),'个人权益条目无效');
 for(const [id,w]of Object.entries(s.wallet))need(typeof id==='string'&&object(w),'余额条目无效');
 return {...empty(),holdings:[...new Set(s.holdings)],tiers:{...s.tiers},manual:structuredClone(s.manual),wallet:structuredClone(s.wallet),legs:structuredClone(s.legs),routeText:typeof s.routeText==='string'?s.routeText:'',tripDate:typeof s.tripDate==='string'?s.tripDate:'',demo:false};
}
function readJSON(path){const content=readFileSync(path);need(content.length<=1_000_000,'JSON文件超过1MB');return JSON.parse(content.toString('utf8').replace(/^\uFEFF/,''));}
function load(path){
 if(!existsSync(path))return {schema:'travel-perks-profile-v2',version:0,state:empty(),events:[]};
 const d=readJSON(path);need(d.schema==='travel-perks-profile-v2','档案版本不受支持');
 return {schema:d.schema,version:Number.isSafeInteger(d.version)?d.version:0,state:validateState(d.state),events:Array.isArray(d.events)?d.events:[]};
}
function identify(text,items){
 if(items!==undefined){need(Array.isArray(items)&&items.length>0&&items.length<=40,'items必须是非空数组，最多40项');return items.map(i=>{need(object(i)&&product(i.id),'未识别的会员ID');supportedTier(i.id,i.tier||'');return {id:i.id,tier:i.tier||''};});}
 need(typeof text==='string'&&text.trim()&&text.length<=3000,'请填写会员名称');
 const found=lookupMemberships(text,catalog.products,catalog.platformProfiles);
 const bad=found.filter(i=>!i.exact);if(bad.length)fail('AMBIGUOUS_MEMBERSHIP','名称未识别或有多个版本，本批尚未保存',{items:bad});
 return found.map(i=>{const item={id:i.matches[0].id,tier:i.tier||''};supportedTier(item.id,item.tier);return item;});
}
function ruleInfo(r){return {id:r.id,name:r.name,kind:r.kind,types:r.types,terms:r.terms||'',action:r.action||'',source:r.url||'',compiledOn:r.checked||'',validFrom:r.start||'',validTo:r.end||'',sources:(r.sourceIds||[]).map(id=>catalog.tierEvidence?.[id]).filter(Boolean)};}
function overview(state,asOf){
 const rules=allRules(state),eligible=rules.filter(r=>tierEligible(r,state));
 const members=state.holdings.map(id=>{
  const profile=catalog.platformProfiles[id],own=rules.filter(r=>r.products?.includes(id)),tier=state.tiers[id]||'';
  const info={id,name:profile?.title||product(id)[2],section:sectionOf(id,catalog.products),tier,
   benefits:travelSummary(profile,own,tier),notice:profile?.travelNotice||'',evidenceNote:profile?.tierBenefits?.evidenceNote||'',
   rules:own.filter(r=>tierEligible(r,state)).map(ruleInfo)};
  if(profile?.tierBenefits){const g=profile.tierBenefits;info.availableTiers=g.tiers;info.standardPool=g.pool?{...g.pool,standardAllowance:g.pool.allowance[tier]??null}:null;}
  return info;
 });
 return {asOf,members,manualBenefits:travelRules(state.manual).map(ruleInfo),wallet:summarizeWallet(eligible,state.wallet,asOf,catalog.products),
  note:'标准额度不等于个人剩余；规则为有来源的资料快照，兑换须满足实际订单和服务地点条件。'};
}
function findOwned(state,id){const r=allRules(state).find(r=>r.id===id);need(r,'请先添加对应会员或具体权益',{ruleId:id});need(tierEligible(r,state),'当前会员等级不含此项已录资格');return r;}
const poolKey=(rule,entry)=>rule.sharedReferencePool?`shared:${rule.sharedReferencePool}`:String(entry.pool||'').trim().toLowerCase();
const poolFor=(summary,key,rules,state)=>summary.pools.find(p=>p.ids.some(id=>poolKey(rules.find(r=>r.id===id),state.wallet[id]||{})===key));
const mutations=new Set(['add','balance','add-benefit','use','import']);

function perform(request,doc,asOf){
 const state=doc.state;
 switch(request.action){
 case 'lookup': {const items=identify(request.text,request.items);return overview(mergeMemberships(empty(),items),asOf);}
 case 'add': {const items=identify(request.text,request.items);doc.state=mergeMemberships(state,items);return overview(doc.state,asOf);}
 case 'overview': return overview(state,asOf);
 case 'balance': {
  const r=findOwned(state,request.ruleId);need(r.phase!=='book'&&r.level!=='lead','此项只有公开线索或下单活动，不能直接记作已领取余额');
  need(Number.isSafeInteger(request.remaining)&&request.remaining>=0,'remaining填写非负整数');
  need(['次','张','点','晚'].includes(request.unit),'unit填写次、张、点或晚');
  need(typeof request.pool==='string'&&request.pool.trim()&&request.pool.length<=100,'请填写这份余额的pool名称');
  dated(request.end,'到期日');dated(request.checked,'实际核对日');need(request.checked<=asOf&&request.end>=request.checked,'实际核对日不能在未来或到期日以后');
  state.wallet[r.id]={status:'confirmed',remaining:request.remaining,unit:request.unit,pool:request.pool.trim(),end:request.end,checked:request.checked};
  for(const leg of state.legs)if(object(leg.checks))delete leg.checks[r.id];
  return overview(state,asOf);
 }
 case 'add-benefit': {
  need(typeof request.text==='string'&&request.text.length<=20000,'请填写具体权益表格');
  const rows=parseBenefits(request.text);need(rows.length>0&&!rows.some(r=>r.error),'具体权益字段有误，本批未保存',rows);
  for(const b of rows){need(travelTypes.includes(b.type),'此技能只管理出行权益');need(b.checked<=asOf,'实际核对日不能在未来');
   const id='import-'+encodeURIComponent(b.key),r={id,manual:true,section:b.section,source:b.source,name:b.name,kind:types[b.type],types:[b.type],end:b.end,terms:b.terms||'按本人券面核对',action:'到本人账户和具体订单核对。',...(b.city?{places:[b.city]}:{}),...(b.channel?{channels:[b.channel]}:{})};
   const old=state.manual.findIndex(r=>r.id===id);if(old<0)state.manual.push(r);else state.manual[old]=r;
   state.wallet[id]={status:'confirmed',remaining:Number(b.remaining),unit:b.unit,end:b.end,pool:b.pool,checked:b.checked};
  }
  return overview(state,asOf);
 }
 case 'match': {
  need(state.holdings.length||state.manual.length,'请先添加已有会员，或录入具体权益');
  let legs;
  if(request.legs!==undefined){need(Array.isArray(request.legs)&&request.legs.length>0&&request.legs.length<=16,'legs填写1至16段行程');legs=request.legs.map(l=>({...l}));}
  else {need(typeof request.route==='string'&&request.route.length<=6000,'请填写route行程');legs=parseRoute(request.route,asOf.slice(0,4));}
  need(legs.length>0,'没有识别到行程');
  const confirmed=request.confirmedRuleIds||[];need(Array.isArray(confirmed)&&confirmed.every(x=>typeof x==='string'),'confirmedRuleIds格式无效');
  const rules=allRules(state),summary=summarizeWallet(rules.filter(r=>tierEligible(r,state)),state.wallet,asOf,catalog.products);
  const results=legs.map((leg,index)=>{
   need(object(leg),'行程格式无效');
   if(legs.length===1)for(const k of ['origin','date','channel','seat','bookDate','booked','international','cathay'])if(request[k]!==undefined)leg[k]=request[k];
   need(travelTypes.includes(leg.type),'请明确高铁、航班、接送、用车或住宿方式',{index,leg});
   for(const key of ['date','bookDate'])if(leg[key])dated(leg[key],key);
   for(const key of ['origin','destination','channel','seat','date','bookDate','booked','international','cathay'])if(leg[key]!==undefined)need(typeof leg[key]==='string',`${key}必须是文本`);
   const matches=rules.map(r=>{
    const entry=state.wallet[r.id]||{};
    let result=match(r,leg,confirmed.includes(r.id)?'ready':'',asOf,state.tiers[r.tierBy]||'');
    if(!result)return null;
    const key=poolKey(r,entry),pool=poolFor(summary,key,rules,state),conflict=summary.conflicts.find(p=>p.pool===key);
    // A shared ledger entry controls all eligible services in that same pool.
    const peerEntries=rules.filter(q=>poolKey(q,state.wallet[q.id]||{})===key).map(q=>state.wallet[q.id]).filter(Boolean);
    if(result.key!=='no'){
     if(entry.status==='empty'||peerEntries.some(e=>e.status==='confirmed'&&Number(e.remaining)===0))result={key:'no',reason:'本人记录显示此项或共用池没有剩余。'};
     else if((entry.end&&leg.date&&leg.date>entry.end)||(pool?.end&&leg.date&&leg.date>pool.end))result={key:'no',reason:'出行日晚于本人记录的到期日。'};
     else if(conflict)result={key:'check',reason:'同一共用额度池记录矛盾，请先核对余额。'};
     else if(result.key==='yes'&&r.level!=='ticket'&&!pool)result={key:'check',reason:'本次订单条件已确认，但余额未填写、已过期或核对记录需更新。'};
    }
    return {...ruleInfo(r),result,remaining:pool?{value:pool.remaining,unit:pool.unit,checked:pool.checked,end:pool.end,pool:pool.pool}:null,
     standardAllowance:r.referenceAllowance?.[state.tiers[r.tierBy]]??null,eligibility:r.eligibility?.[state.tiers[r.tierBy]]||''};
   }).filter(Boolean);
   return {index,leg,departureChoices:departureChoices(leg.origin,leg.type),matches};
  });
  return {asOf,legs:results,note:'行程筛选不扣次；多段行程同时展示同一共用池，不表示为每段预留了独立次数。'};
 }
 case 'use': {
  need(typeof request.eventId==='string'&&/^[\w-]{1,100}$/.test(request.eventId),'请填写稳定且唯一的eventId；同次使用重试沿用它');
  need(Number.isSafeInteger(request.amount)&&request.amount>0,'amount填写正整数');dated(request.date,'使用日期');need(request.date<=asOf,'不能把未来计划记作已使用');
  const fingerprint=JSON.stringify([request.ruleId,request.amount,request.date]);
  const old=doc.events.find(e=>e.id===request.eventId);
  if(old){need(old.fingerprint===fingerprint,'同一eventId已用于不同事件，未扣次');return {alreadyRecorded:true,event:old,overview:overview(state,asOf)};}
  const r=findOwned(state,request.ruleId),entry=state.wallet[r.id]||{};
  const rules=allRules(state).filter(q=>tierEligible(q,state)),summary=summarizeWallet(rules,state.wallet,asOf,catalog.products);
  const key=poolKey(r,entry),pool=poolFor(summary,key,rules,state);
  need(pool,'请先核对实际余量、有效期和共享池冲突');need(request.amount<=pool.remaining,'使用数量超过已记录余量');
  need(request.date>=pool.checked&&request.date<=pool.end,'使用日不能早于余额快照核对日或晚于到期日');
  for(const id of pool.ids)state.wallet[id]={...state.wallet[id],remaining:pool.remaining-request.amount};
  const event={id:request.eventId,fingerprint,ruleId:r.id,amount:request.amount,date:request.date,pool:key};doc.events.push(event);
  return {alreadyRecorded:false,event,overview:overview(state,asOf)};
 }
 case 'export': return {schema:'travel-perks-profile-v2',exported:new Date().toISOString(),state};
 case 'import': {
  need(typeof request.path==='string','请提供网页导出JSON的path');const data=readJSON(resolve(request.path));need(data.schema==='travel-perks-profile-v2','不是网页权益备份');doc.state=validateState(data.state);doc.events=[];return overview(doc.state,asOf);
 }
 default:fail('UNKNOWN_ACTION','未知动作，请运行 --help');
 }
}

export function runRequest(request,options={}){
 need(object(request)&&typeof request.action==='string','请求应为带action的JSON对象');
 const asOf=dated(request.asOf||localDate(),'asOf'),path=resolve(options.store||defaultStore());
 const write=mutations.has(request.action);let lock;
 if(write){mkdirSync(dirname(path),{recursive:true,mode:0o700});try{lock=openSync(path+'.lock','wx',0o600);}catch(e){if(e.code==='EEXIST')fail('STORE_BUSY','另一操作正在保存；稍后重试。遗留锁需先确认没有运行中的命令。');throw e;}}
 try{
  const doc=load(path);if(request.expectedVersion!==undefined&&request.expectedVersion!==doc.version)fail('VERSION_CONFLICT','档案已更新，请重新读取后操作');
  const before=JSON.stringify(doc),result=perform(request,doc,asOf);
  if(write&&JSON.stringify(doc)!==before){doc.version++;doc.updatedAt=new Date().toISOString();
   const temporary=path+'.'+randomUUID()+'.tmp';
   const content=JSON.stringify(doc,null,2)+'\n';need(Buffer.byteLength(content,'utf8')<=1_000_000,'档案超过1MB，未覆盖原文件');
   try{writeFileSync(temporary,content,{encoding:'utf8',flag:'wx',mode:0o600});renameSync(temporary,path);}finally{if(existsSync(temporary))unlinkSync(temporary);}
  }
  return {ok:true,action:request.action,store:path,version:doc.version,result};
 }finally{if(lock!==undefined){closeSync(lock);unlinkSync(path+'.lock');}}
}

function cli(args){
 if(!args.length||args.includes('--help'))return {ok:true,skill:'travel-perks',node:'>=18',usage:'node perks.mjs --request request.json [--store profile.json]',actions:['lookup','add','overview','match','balance','add-benefit','use','export','import'],commands:'COMMANDS.md',defaultStore:defaultStore()};
 const flags={};for(let i=0;i<args.length;i+=2){need(['--request','--store'].includes(args[i])&&args[i+1]&&!Object.hasOwn(flags,args[i]),'参数格式错误，请运行 --help');flags[args[i]]=args[i+1];}
 need(flags['--request'],'请提供 --request 请求文件');return runRequest(readJSON(resolve(flags['--request'])),{store:flags['--store']});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(cli(process.argv.slice(2)),null,2));}
 catch(error){console.log(JSON.stringify({ok:false,error:error.code||'FAILED',message:error.message,...(error.details?{details:error.details}:{})},null,2));process.exitCode=1;}
}
