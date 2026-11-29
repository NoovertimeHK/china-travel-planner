let currentSource="platform";
function renderSimpleProducts(){
 const allPlatforms=data.products.filter(([id])=>sectionOf(id,data.products)==="platform");
 const common=["88vip","fliggy","ctrip","taobao","didi","amap","qunar","meituan"];
 const tile=([id,,full])=>{
  const p=data.platformProfiles?.[id]||{title:full,badge:full.slice(0,1),hint:"查看已有权益"};
  const selected=state.holdings.includes(id);
  return '<button type="button" class="platform-tile'+(selected?' selected':'')+'" data-product="'+html(id)+'" aria-pressed="'+selected+'" aria-label="'+html(p.title)+'"><span class="brand" style="--brand-bg:'+html(p.tint||"#edf5ef")+';--brand-ink:'+html(p.color||"#24614d")+'">'+html(p.badge)+'</span><span><strong>'+html(p.title)+'</strong><small>'+html(p.hint)+'</small></span><span class="tick">'+(selected?"✓":"")+'</span></button>';
 };
 if(currentSource==="platform"){
  const q=normalize($("search").value);
  const items=allPlatforms.filter(p=>!q||normalize(p[2]).includes(q)||normalize(data.platformProfiles?.[p[0]]?.title).includes(q));
  const first=common.map(id=>items.find(p=>p[0]===id)).filter(Boolean);
  const rest=items.filter(p=>!common.includes(p[0]));
  $("products").innerHTML='<div data-section="platform" class="platforms">'+first.map(tile).join("")+'</div>'+
   (rest.length?'<details class="all-products"'+(rest.some(p=>state.holdings.includes(p[0]))?' open':'')+'><summary>更多平台（支付宝、微信、抖音等）</summary><div class="platforms">'+rest.map(tile).join("")+'</div></details>':"");
 }else{
  const q=normalize($("search").value);
  const list=data.products.filter(([id,g,n])=>sectionOf(id,data.products)==="credit"&&(!q||normalize(g+n).includes(q)||state.holdings.includes(id)));
  $("products").innerHTML='<p class="muted">按卡片完整名称选，白金卡也可能有不同版本。</p><div data-section="credit" class="holdings">'+["香港信用卡","内地信用卡","卡组织与会籍"].map(group=>{
   const products=list.filter(p=>p[1]===group);
   return '<div class="panel"><h3>'+html(group)+'</h3>'+products.map(([id,,name])=>'<label class="choice"><input type="checkbox" data-product="'+id+'"'+(state.holdings.includes(id)?' checked':'')+'><span>'+html(name)+'</span></label>').join("")+'</div>';
  }).join("")+'</div>';
 }
 $("platformTab").setAttribute("aria-pressed",String(currentSource==="platform"));
 $("creditTab").setAttribute("aria-pressed",String(currentSource==="credit"));
 const platform=state.holdings.filter(id=>sectionOf(id,data.products)==="platform").length;
 $("selectionCount").textContent=state.holdings.length?"已选 "+platform+" 个平台、"+(state.holdings.length-platform)+" 张卡或会籍":"选你已经有的，不用为了查权益新开会员";
}
function renderMajorBenefits(){
 const profiles=data.platformProfiles||{};
 $("majorBenefits").innerHTML=state.holdings.length?state.holdings.map(id=>membershipSummary(id)).join(""):'<p class="empty-state">先输入已有会员，例如“淘宝88VIP、飞猪、携程”。不用填写行程。</p>';
 $("allMajorBenefits").innerHTML=Object.keys(profiles).filter(id=>!state.holdings.includes(id)).map(id=>membershipSummary(id,{preview:true})).join("");
 refreshOnboarding();
}
function setupSimpleUI(){
 setupOnboarding();
 $("platformTab").onclick=()=>{currentSource="platform";holdings();};
 $("creditTab").onclick=()=>{currentSource="credit";holdings();};
 $("products").addEventListener("click",event=>{
  const button=event.target.closest("button[data-product]");
  if(!button)return;
  const id=button.dataset.product;
  state.holdings=state.holdings.includes(id)?state.holdings.filter(p=>p!==id):[...state.holdings,id];
  holdings();tierFields();inventory();matching();save();
  if(state.holdings.includes(id)){$("membershipInput").value=data.platformProfiles?.[id]?.title||names.get(id);renderMembershipLookup();}
 });
 $("tripDate").addEventListener("change",()=>{
  state.tripDate=$("tripDate").value;
  for(const leg of state.legs){leg.date=state.tripDate;leg.checks={};}
  legCards();save();
 });
 $("legs").addEventListener("click",event=>{
  const button=event.target.closest("button[data-station]");
  if(!button)return;
  const index=Number(button.closest("[data-leg]").dataset.leg);
  state.legs[index].origin=button.dataset.station;state.legs[index].checks={};
  legCards();save();
 });
}
