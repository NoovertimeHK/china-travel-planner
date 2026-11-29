let backendReady=false, backendVersion=0, backendDirty=false, backendBusy=false, backendTimer, backendBlocked=false;
let pendingProducts=[], pendingBenefits=[];
function queueBackend(){
 if(!backendReady){$("saveStatus").textContent="已保存到当前浏览器；本机后台尚未连接";return;}
 backendDirty=true;
 $("saveStatus").textContent="正在保存到本机后台…";
 clearTimeout(backendTimer);
 backendTimer=setTimeout(flushBackend,250);
}
async function flushBackend(){
 if(!backendReady||backendBusy||!backendDirty||backendBlocked)return;
 backendBusy=true;backendDirty=false;
 let failed=false;
 try{
  const response=await fetch("/api/state",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({state,version:backendVersion}),keepalive:true});
  const result=await response.json();
  if(!response.ok){if(response.status===409)backendBlocked=true;throw new Error(result.error||"保存失败");}
  backendVersion=result.version;
  $("saveStatus").textContent="已保存到本机后台 · "+new Date(result.updated).toLocaleTimeString("zh-CN");
  $("retrySave").hidden=true;
 }catch(error){
  failed=true;
  backendDirty=true;
  $("saveStatus").textContent="后台未保存："+error.message+"。本浏览器副本已保留，可先导出档案。";
  $("retrySave").hidden=backendBlocked;
 }finally{
  backendBusy=false;
  if(backendDirty&&!failed&&!backendBlocked)backendTimer=setTimeout(flushBackend,50);
 }
}
async function connectBackend(){
 if(!/^https?:$/.test(location.protocol))return;
 document.querySelector("main").inert=true;
 $("demo").disabled=$("clear").disabled=true;
 try{
  const response=await fetch("/api/state");
  if(!response.ok)throw new Error("未启用本机服务");
  const result=await response.json();
  backendVersion=result.version;backendReady=true;$("adminLink").hidden=false;
  if(result.state){
   if(JSON.stringify(state)!==JSON.stringify(result.state)){
    try{localStorage.setItem("travel-perks-before-backend",JSON.stringify(state));}catch{}
   }
   state={...initial(),...result.state};
   all();
   try{localStorage.setItem(localKey,JSON.stringify(state));}catch{}
   $("saveStatus").textContent="已恢复本机后台档案 · "+new Date(result.updated).toLocaleString("zh-CN");
  }else{
   queueBackend();
  }
 }catch{
  $("saveStatus").textContent="未连接本机后台，当前仅保存在浏览器；可导出备份。";
 }finally{
  document.querySelector("main").inert=false;
  $("demo").disabled=$("clear").disabled=false;
 }
}
function walletEditor(rule){
 if(rule.phase==="book"||rule.level==="lead")return "";
 const w=state.wallet[rule.id]||{};
 const field=(key,label,type,value)=>'<label><span>'+html(label)+'</span><input type="'+type+'" data-wallet="'+html(rule.id)+'" data-wallet-field="'+key+'" value="'+html(value??"")+'"'+(type==="number"?' min="0" max="999999" step="1"':"")+'></label>';
 const select=(key,label,pairs,value)=>'<label><span>'+html(label)+'</span><select data-wallet="'+html(rule.id)+'" data-wallet-field="'+key+'">'+options(pairs,value,"未填")+'</select></label>';
 return '<details class="wallet-edit"><summary>记一下还剩多少'+(w.status==="confirmed"?" · 已核对":"")+'</summary><p class="muted">照原 App 填实际余量。同一张券有多个入口时，用相同的记录名。</p><div class="fields">'+
  select("status","个人领取状态",[["confirmed","已在原平台核对"],["pending","还未确认"],["empty","未获得／没有余量"]],w.status)+
  field("remaining","实际剩余","number",w.remaining)+select("unit","单位",["次","张","点","晚"],w.unit)+
  field("pool","给这份余额起个名字","text",w.pool)+field("end","到期日","date",w.end||rule.end)+field("checked","实际核对日","date",w.checked)+
  '</div><small>按你核对时的余额保存，不自动扣次。</small></details>';
}
function renderWalletSummary(){
 const summary=summarizeWallet(active(),state.wallet,today(),data.products);
 const sectionName={credit:"信用卡",platform:"平台优惠",shared:"共用权益"};
 const totals=Object.entries(summary.totals).map(([key,n])=>{
  const [category,unit]=key.split(":");
  return '<div class="metric"><strong>'+html(n)+' '+html(unit)+'</strong><small>'+html(sectionName[category])+' · 已记余量</small></div>';
 }).join("");
 const credit=state.holdings.filter(id=>sectionOf(id,data.products)==="credit").length;
 const platform=state.holdings.length-credit;
 $("walletSummary").innerHTML=(state.holdings.length?'<p class="muted">已保存 '+platform+' 个平台、'+credit+' 张卡或会籍。实际余量可以稍后补记。</p>':"")+
 (totals?'<div class="metrics">'+totals+'</div><small>按你记录的余额统计，同一份只算一次；行程还需满足使用条件。</small>':"")+
 (summary.conflicts.length?'<p class="notice">有重复记录的余额对不上，暂时没有加进合计。展开详细权益，更新这些记录：'+html(summary.conflicts.map(x=>x.pool).join("、"))+'。</p>':"");
}
function walletMatch(rule,leg,result){
 if(!result)return null;
 const entry=state.wallet[rule.id]||{};
 if(result.key==="no")return result;
 if(entry.status==="empty"||(entry.status==="confirmed"&&entry.remaining!==""&&entry.remaining!=null&&Number(entry.remaining)===0))
  return {key:"no",reason:"本人档案标记为未领取或无剩余量。"};
 if(entry.end&&leg.date&&leg.date>entry.end)return {key:"no",reason:"出行日晚于本人记录的到期日 "+entry.end+"。"};
 const summary=summarizeWallet(active(),state.wallet,today(),data.products);
 if(summary.conflicts.some(x=>x.ids.includes(rule.id)))return {key:"check",reason:"同一额度池有冲突记录，请先统一余额，再作行程判断。"};
 return result;
}
function previewTable(rows,kind){
 return '<div class="table-wrap"><table><thead><tr><th>行</th><th>识别结果</th><th>状态</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+x.line+'</td><td>'+html(x.name)+(x.tier?' · '+html(x.tier):"")+'</td><td>'+html(x.error||(kind==="product"&&state.holdings.includes(x.id)?"已记录；有等级时更新等级":"可加入"))+'</td></tr>').join("")+'</tbody></table></div>';
}
function setupLedger(){
 $("previewProducts").onclick=()=>{
  pendingProducts=parseProducts($("bulkCredit").value,"credit",data.products).concat(parseProducts($("bulkPlatform").value,"platform",data.products));
  $("productPreview").innerHTML=previewTable(pendingProducts,"product");
  $("commitProducts").disabled=!pendingProducts.length||pendingProducts.some(x=>x.error);
  $("productImportStatus").textContent=pendingProducts.some(x=>x.error)?"请修正未识别的行，再一起加入。":pendingProducts.length+" 项等待确认。";
 };
 for(const id of ["bulkCredit","bulkPlatform"])$(id).oninput=()=>{$("commitProducts").disabled=true;};
 $("commitProducts").onclick=()=>{
  if(!pendingProducts.length||pendingProducts.some(x=>x.error))return;
  for(const p of pendingProducts){if(!state.holdings.includes(p.id))state.holdings.push(p.id);if(p.tier)state.tiers[p.id]=p.tier;}
  $("productImportStatus").textContent="本批 "+pendingProducts.length+" 项已归档，已有记录未重复添加。";
  pendingProducts=[];$("commitProducts").disabled=true;all();save();
 };
 $("previewBenefits").onclick=()=>{
  pendingBenefits=parseBenefits($("bulkBenefits").value);
  $("benefitPreview").innerHTML=previewTable(pendingBenefits,"benefit");
  $("commitBenefits").disabled=!pendingBenefits.length||pendingBenefits.some(x=>x.error);
  $("benefitImportStatus").textContent=pendingBenefits.some(x=>x.error)?"检查错误行，确认无误后再加入。":pendingBenefits.length+" 条；同来源、名称和额度池重复导入时更新现有记录。";
 };
 $("bulkBenefits").oninput=()=>{$("commitBenefits").disabled=true;};
 $("commitBenefits").onclick=()=>{
  if(!pendingBenefits.length||pendingBenefits.some(x=>x.error))return;
  for(const b of pendingBenefits){
   const id="import-"+encodeURIComponent(b.key);
   const rule={id,manual:true,section:b.section,source:b.source,name:b.name,kind:types[b.type],types:[b.type],end:b.end,terms:b.terms||"请按原券面核对门槛与车型",action:"到本人账户和具体订单核对。",...(b.city?{places:[b.city]}:{}),...(b.channel?{channels:[b.channel]}:{})};
   const old=state.manual.findIndex(r=>r.id===id);
   if(old===-1)state.manual.push(rule);else state.manual[old]=rule;
   state.wallet[id]={status:"confirmed",remaining:Number(b.remaining),unit:b.unit,end:b.end,pool:b.pool,checked:b.checked};
   for(const leg of state.legs)if(leg.checks)delete leg.checks[id];
  }
  $("benefitImportStatus").textContent=pendingBenefits.length+" 条已归档，已更新汇总。";
  pendingBenefits=[];$("commitBenefits").disabled=true;all();save();
 };
 $("inventory").addEventListener("change",event=>{
  const target=event.target,id=target.dataset.wallet,key=target.dataset.walletField;
  if(!id||!key)return;
  state.wallet[id]||={};
  state.wallet[id][key]=target.value.trim();
  for(const leg of state.legs)if(leg.checks)delete leg.checks[id];
  renderWalletSummary();matching();save();
 });
 $("exportProfile").onclick=()=>{
  const file=new Blob([JSON.stringify({schema:"travel-perks-profile-v2",exported:new Date().toISOString(),state},null,2)],{type:"application/json"});
  const url=URL.createObjectURL(file),a=document.createElement("a");a.href=url;a.download="我的权益档案-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 $("restoreProfile").onchange=async event=>{
  try{
   const file=event.target.files[0];if(!file)return;if(file.size>1_000_000)throw new Error("档案太大");
   const parsed=JSON.parse(await file.text()),next=parsed.state;
   if(parsed.schema!=="travel-perks-profile-v2"||!next||!Array.isArray(next.holdings)||!Array.isArray(next.manual)||!Array.isArray(next.legs)||!next.wallet||typeof next.wallet!=="object"||Array.isArray(next.wallet))throw new Error("不是有效的权益档案");
   if(!confirm("用这份档案替换本页的记录？规则后台的进度保持不变。"))return;
   state={...initial(),...next};all();save();$("restoreStatus").textContent="已恢复档案。";
  }catch(error){$("restoreStatus").textContent="未恢复："+error.message;}
 };
 $("retrySave").onclick=flushBackend;
}
