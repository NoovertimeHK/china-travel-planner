let membershipComposing=false;
function membershipSummary(id,{preview=false,tier=""}={}){
 const p=data.platformProfiles?.[id], title=p?.title||names.get(id)||id, level=tier||state.tiers[id]||"";
 const group=p?.tierBenefits,known=group?.tiers.includes(level);
 const items=travelSummary(p,data.rules.filter(r=>r.products.includes(id)),level);
 const tierPicker=group?'<label class="summary-tier"><span>'+html(title)+'等级</span><select data-summary-tier="'+html(id)+'" data-preview="'+String(preview)+'" aria-label="'+html(title)+'权益等级">'+options(group.tiers,level,"选等级，立即看次数")+'</select></label>':"";
 const pool=group?.pool;
 const quota=group?(known?(pool?'<p class="quota-highlight"><strong>本期共用 '+html(pool.allowance[level])+' 次</strong><br><small>'+html(pool.start)+' 至 '+html(pool.end)+' · 兑换还需里程</small></p><p class="section-caption">'+html(pool.note)+'</p>':'<p class="section-caption">下面是等级标准年额度；每项分别计算。实际剩余以已领、已用和账户周期为准。</p>'):'<p class="section-caption">先选等级看具体次数，也可展开各等级对照表。标准额度不代表本人剩余。</p>'):"";
 const evidenceLabel=group&&known?'<p class="evidence-label">'+(id==="ctrip"&&["普通","白银","黄金","铂金"].includes(level)?"资料状态：此等级部分额度为2024—2025历史对照，尚无本期完整官方条款。":id==="ctrip"&&level==="黑钻"?"资料状态：交通次数有2026对照；部分酒店次数沿用历史表。":"资料状态：已按2026公开资料对照；未直读原App当前条款与个人余量。")+'</p>':"";
 const notIncluded=known?group.benefits.filter(b=>b.allowance[level]===0):[];
 const excluded=notIncluded.length?'<details><summary>此等级不含的标准项目（'+notIncluded.length+'）</summary><p>'+notIncluded.map(b=>html(b.title)).join('、')+'。另购服务或额外领到的券可单独补录。</p></details>':"";
 const matrix=group?'<details><summary>各等级次数对照</summary><p class="section-caption">'+(pool?'共用额度，不是每项各有一次额度。':"年额度参考；0表示对照表未列标准赠送，不影响另购或获赠的券。")+'</p><div class="table-wrap"><table class="tier-matrix"><thead><tr><th>等级</th>'+(pool?'<th>共用次数</th>':"")+group.benefits.map(b=>'<th>'+html(b.title)+'</th>').join("")+'</tr></thead><tbody>'+group.tiers.map(t=>'<tr><th>'+html(t)+'</th>'+(pool?'<td>'+html(pool.allowance[t])+'</td>':"")+group.benefits.map(b=>'<td>'+html(b.allowance[t]==="shared"?"可兑换":b.allowance[t]==="unlimited"?"不限次":b.allowance[t]??"未取得次数")+'</td>').join("")+'</tr>').join("")+'</tbody></table></div></details>':"";
 const other=group?.otherBenefits?.length?'<details><summary>其他酒店权益与积分兑换</summary>'+group.otherBenefits.map(b=>'<p><strong>'+html(b.title)+'</strong><br>'+html(b.condition)+'</p>').join("")+'</details>':"";
 const content=items.length?'<ul>'+items.map(x=>'<li><strong>'+html(x.title)+'</strong><br><small>'+html(x.brief||x.condition)+'</small></li>').join("")+'</ul>':'<p class="notice">'+html(group&&known?"此等级在已录对照中不含上述出行标准配额；可展开其他酒店权益，另购服务或额外券可补录。":p?.travelNotice||"暂未核实到通用出行权益；如有具体旅行券，可单独补录。")+'</p>';
 const pending=p?.travelPending?.length?'<details><summary>尚待核实的出行项目</summary><ul>'+p.travelPending.map(x=>'<li>'+html(x)+'</li>').join("")+'</ul></details>':"";
 const sourceLinks=group?'<ul>'+group.sourceIds.map(sid=>{const s=data.tierEvidence[sid];return '<li><a href="'+html(s.url)+'" target="_blank" rel="noopener noreferrer">'+html(s.title)+'</a> · '+html(s.date)+'<br><small>'+html(s.quality)+'</small></li>';}).join("")+'</ul>':"";
 const details=(items.length||group?'<details><summary>使用条件与资料来源</summary>'+items.map(x=>'<p><strong>'+html(x.title)+'</strong> · '+html(x.status||"按条款核对")+'<br>'+html(x.condition)+(x.url?'<br><a href="'+html(x.url)+'" target="_blank" rel="noopener noreferrer">公开来源</a>':"")+(x.sourceIds?' · 依据：'+x.sourceIds.map(sid=>html(data.tierEvidence[sid].title)).join('；'):"")+(x.sourceDate?' · 资料发布 '+html(x.sourceDate):"")+'</p>').join("")+sourceLinks+'<p class="muted">本次整理：'+html(p?.travelChecked||p?.checked||data.checked)+'</p></details>':"")+pending;
 return '<article class="'+(preview?"membership-preview-card":"benefit-card")+'" data-summary-product="'+html(id)+'"><header><h3>'+html(title)+(level?' · '+html(level):"")+'</h3>'+
  (!preview?'<button type="button" class="remove-membership" data-remove-product="'+html(id)+'">移除</button>':"")+'</header>'+tierPicker+quota+evidenceLabel+content+excluded+matrix+other+(p?.travelNotice?'<details><summary>核查范围与资料版本</summary><p>'+html(p.travelNotice)+'</p></details>':"")+details+'</article>';
}
function membershipRows(){
 return lookupMemberships($("membershipInput").value,data.products,data.platformProfiles);
}
function renderMembershipLookup(){
 const rows=membershipRows(),box=$("membershipPreview");
 box.hidden=!rows.length;
 if(!rows.length){box.innerHTML="";$("membershipStatus").textContent="";$("addMembership").disabled=true;$("addMembership").textContent="加入我的权益";return;}
 const exact=rows.every(r=>r.matches.length===1);
 $("addMembership").disabled=!exact;
 $("addMembership").textContent=rows.length>1?"全部加入我的权益":"加入我的权益";
 box.innerHTML=rows.map(row=>{
  if(row.matches.length===1){
   const item=row.matches[0],exists=state.holdings.includes(item.id);
   return '<div><p class="lookup-label">'+(exists?"已在我的权益中":"已识别，确认加入后会保存")+'</p>'+membershipSummary(item.id,{preview:true,tier:item.tier})+'</div>';
  }
  if(row.matches.length)return '<p>“'+html(row.raw)+'”有不同版本，请选实际持有的：</p><div class="preview-options">'+row.matches.map(item=>'<button type="button" data-choose-membership="'+html(item.id)+'">'+html(item.title)+'</button>').join("")+'</div>';
  return '<p>还没有找到“'+html(row.raw)+'”。试试完整会员名称，或先添加一项未收录权益。</p><button type="button" id="openUnlisted">添加未收录权益</button>';
 }).join('<hr>');
 $("membershipStatus").textContent=exact?'已识别 '+rows.length+' 项，主要权益已在下方展开。':'请确认名称或选择具体版本；不会把未知名称当作已添加。';
}
function addMembershipItems(items){
 if(!items.length)return;
 state=mergeMemberships(state,items);
 all();save();renderMembershipLookup();
 $("membershipStatus").textContent='已加入 '+items.map(x=>data.platformProfiles?.[x.id]?.title||names.get(x.id)).join("、")+'。全部权益在下方，重复添加不会多记一份。';
}
function refreshOnboarding(){
 const any=state.holdings.length>0||state.manual.length>0;
 $("continueToJourney").disabled=!any;
 $("journeyGateHint").textContent=any?"可以继续添加，也可以用这些权益筛选一趟行程。":"先添加一个会员或一张卡，就能继续。";
 if(!any)$("journeyArea").hidden=true;
}
function setupOnboarding(){
 document.addEventListener("change",event=>{
  const select=event.target.closest("select[data-summary-tier]");if(!select)return;
  const id=select.dataset.summaryTier;
  if(select.dataset.preview==="true"){
   const rows=membershipRows();
   $("membershipInput").value=rows.map(row=>row.matches.length===1&&row.matches[0].id===id?(data.platformProfiles[id].title+" "+select.value).trim():row.raw).join("、");
   renderMembershipLookup();return;
  }
  state.tiers[id]=select.value;
  for(const leg of state.legs)leg.checks={};
  all();save();
 });
 $("addMembership").disabled=true;
 $("membershipInput").addEventListener("compositionstart",()=>{membershipComposing=true;});
 $("membershipInput").addEventListener("compositionend",()=>{membershipComposing=false;renderMembershipLookup();});
 $("membershipInput").addEventListener("input",()=>{if(!membershipComposing)renderMembershipLookup();});
 $("membershipForm").addEventListener("submit",event=>{
  event.preventDefault();if(membershipComposing)return;
  const rows=membershipRows();
  if(!rows.length||rows.some(r=>r.matches.length!==1)){renderMembershipLookup();return;}
  addMembershipItems(rows.map(r=>r.matches[0]));
 });
 $("membershipPreview").addEventListener("click",event=>{
  const button=event.target.closest("[data-choose-membership]");
  if(button){addMembershipItems([{id:button.dataset.chooseMembership}]);return;}
  if(event.target.id==="openUnlisted"){
   const form=$("manual");for(let p=form.parentElement;p;p=p.parentElement)if(p.tagName==="DETAILS")p.open=true;
   form.querySelector('[name="source"]').value=$("membershipInput").value.slice(0,40);
   form.scrollIntoView({behavior:"smooth",block:"start"});
  }
 });
 $("majorBenefits").addEventListener("click",event=>{
  const button=event.target.closest("[data-remove-product]");if(!button)return;
  state.holdings=state.holdings.filter(id=>id!==button.dataset.removeProduct);
  all();save();renderMembershipLookup();
 });
 $("continueToJourney").onclick=()=>{
  if($("continueToJourney").disabled)return;
  $("journeyArea").hidden=false;$("route-title").scrollIntoView({behavior:"smooth",block:"start"});
 };
 $("backToWallet").onclick=()=>{
  $("journeyArea").hidden=true;$("inventory-title").scrollIntoView({behavior:"smooth",block:"start"});
 };
}
