const data = JSON.parse(document.getElementById("rule-data").textContent);
const names = new Map(data.products.map(([id,,name])=>[id,name]));
const $ = id => document.getElementById(id);
const html = value => String(value??"").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const options = (pairs, selected="", placeholder="未填") => '<option value="">'+html(placeholder)+'</option>'+pairs.map(v=> {
  const [k,caption]=Array.isArray(v)?v:[v,v];
  return '<option value="'+html(k)+'"'+(k===selected?' selected':'')+'>'+html(caption)+'</option>';
}).join("");
const localKey="travel-perks-v1";
const initial=()=>({holdings:[], tiers:{}, manual:[], wallet:{}, legs:[], routeText:"",tripDate:"", demo:false});
let state=initial();
try {
 const saved=JSON.parse(localStorage.getItem(localKey));
 if (saved && Array.isArray(saved.holdings) && Array.isArray(saved.legs) && Array.isArray(saved.manual)) state={...state,...saved};
} catch { /* Some browsers disable storage for local files. */ }
function save(){
 try {localStorage.setItem(localKey,JSON.stringify(state));}
 catch {$("storageNote").textContent="这是本地页面。当前浏览器不允许保存；关闭页面后本次所填内容会消失。";}
 queueBackend();
}
const labels={yes:"符合已填条件",check:"再确认一下",offer:"可以去领",no:"这段不能用"};
const tiers={icbc:["M2","M3","M4","M5","M6","M7 / M7+","其他"], fliggy:["F1","F2","F3","F4","F5","F6","其他"], ctrip:["普通","白银","黄金","铂金","钻石","金钻","黑钻","其他"], qunar:[], taobao:["黑钻","其他等级"],jdplus:["正式 PLUS","试用 PLUS","普通账户"]};
const today=()=>{
 if (state.demo) return "2026-11-22";
 const now=new Date(), pad=n=>String(n).padStart(2,"0");
 return now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());
};
const active=()=>travelRules(data.rules.filter(r=>r.products.some(p=>state.holdings.includes(p))).concat(state.manual));
const productLabel=r=>r.manual?r.source:r.products.length?r.products.map(id=>names.get(id)).join(" ／ "):"港铁车票座席";
const kindText=r=>r.level==="reference"?"等级额度公开对照":r.level==="lead"?"公开线索":r.phase==="book"?"公开活动":r.manual?"本人手动记录":"公开条款";
function markupRule(r,result=null,controls=""){
 const period=r.start||r.end?"<small>"+(r.phase==="book"?"活动窗口":"已录适用期")+"："+html(r.start||"以平台为准")+" → "+html(r.end||"以最新条款为准")+"</small>":"";
 return '<article class="rule"><div class="pill '+html(result?.key||"")+'">'+html(result?labels[result.key]:kindText(r))+'</div><h3>'+html(r.name)+'</h3><small>'+html(productLabel(r))+'</small>'+
   (result?'<p>'+html(result.reason)+'</p>':'')+
   '<details><summary>怎么用 · 条件与来源</summary><p>'+html(r.terms)+'</p>'+period+
   (r.tierBy&&Object.hasOwn(r.eligibility,state.tiers[r.tierBy])?'<p>所选等级 '+html(state.tiers[r.tierBy])+'：'+html(r.eligibility[state.tiers[r.tierBy]])+'；实际剩余以账户为准。</p>':"")+
   '<p><strong>下一步：</strong>'+html(r.action)+'</p>'+
   (r.places&&!r.manual?'<details><summary>已录场馆地点（'+r.places.length+'）</summary><p>'+html(r.places.join("、"))+'</p></details>':"")+
   '<p class="muted">资料整理：'+html(r.checked||data.checked)+'</p><div class="actions">'+(r.url?'<a target="_blank" rel="noopener noreferrer" href="'+html(r.url)+'">资料来源</a>':'<small>以本人原券面为准</small>')+controls+'</div></details></article>';
}
function holdings(){
 renderSimpleProducts();
}
function tierFields(){
 $("tiers").innerHTML=Object.entries(tiers).filter(([id])=>state.holdings.includes(id)).map(([id,level])=>{
   const field=level.length?'<select data-tier="'+id+'">'+options(level,state.tiers[id],"未确认")+'</select>':'<input type="text" maxlength="20" data-tier="'+id+'" value="'+html(state.tiers[id]||"")+'" placeholder="照 App 所示填写">';
   const title=data.platformProfiles?.[id]?.title||names.get(id);
   return '<label><span>'+html(title)+'等级（不知道可先跳过）</span>'+field+'</label>';
 }).join("");
}
function inventory(){
 const rs=active();
 const verified=rs.filter(x=>!x.manual&&!x.phase&&!["lead","reference"].includes(x.level)).length;
 $("inventoryMeta").textContent=state.holdings.length+" 项持有产品 · "+verified+" 条出行公开条款 · "+rs.filter(x=>x.level==="reference").length+" 条等级额度对照 · "+rs.filter(x=>x.level==="lead").length+" 条需查线索 · "+travelRules(state.manual).length+" 条出行手动记录。标准额度与实际剩余分开记录。";
 const layer=(rs,title,expand)=>rs.length?'<details class="space"'+(expand?' open':'')+'><summary>'+html(title)+' · '+rs.length+'</summary>'+rs.map(r=>{
   const remove=r.manual?'<button class="danger" data-remove-manual="'+html(r.id)+'">移除此券</button>':"";
   return markupRule(r,null,remove)+walletEditor(r);
 }).join("")+'</details>':"";
 const accounts=Object.entries(state.tiers).filter(([k,v])=>state.holdings.includes(k)&&v).map(([k,v])=>names.get(k)+" "+v);
 const connected=state.holdings.includes("taobao") && state.holdings.includes("fliggy")?'<p class="notice">淘宝配对的飞猪会籍只录入一次。飞猪会员和账户实际领取的飞猪红包可以分别核对。</p>':"";
 const networks=state.holdings.some(x=>["pp","dp","up","hkcomm","amexplat","hang","ccb","citihk"].includes(x))?'<p class="notice">银行卡和合作网络可能显示同一凭证。这里展示入口，不把条目相加成总次数。</p>':"";
 const section=(key,title)=>{
  const rows=rs.filter(r=>sectionForRule(r,data.products)===key);
  return '<div data-inventory-section="'+key+'"><h3 class="split-heading">'+title+'</h3>'+
    (rows.length?layer(rows.filter(x=>x.manual||(!x.phase&&x.level!=="lead")),"个人余量与公开资料",true)+
    layer(rows.filter(x=>x.level==="lead"),"需要补齐的规则或会员线索",false)+
    layer(rows.filter(x=>x.phase==="book"),"公开活动（不是本人已领）",false):'<p class="muted">这一部分尚未录入。</p>')+'</div>';
 };
 $("inventory").innerHTML=(accounts.length?'<p class="muted">已记录等级：'+html(accounts.join(" · "))+'（现行规则不全时，等级只作档案）</p>':"")+connected+networks+
   section("credit","信用卡权益清单")+section("platform","网络平台权益清单");
 renderWalletSummary();
 renderMajorBenefits();
}
const yesNo=[["yes","是"],["no","否"]];
const selectField=(key,title,values,chosen,placeholder)=>'<label><span>'+html(title)+'</span><select data-field="'+key+'">'+options(values,chosen,placeholder)+'</select></label>';
const inputField=(key,title,value,type="text",placeholder="")=>'<label><span>'+html(title)+'</span><input data-field="'+key+'" type="'+type+'" value="'+html(value)+'" maxlength="60" placeholder="'+html(placeholder)+'"></label>';
const blankLeg=()=>({type:"",origin:"",date:"",channel:"",label:"",seat:"",terminal:"",party:"",booked:"",international:"",cathay:"",bookDate:"",checks:{}});
function legCards(){
 $("legs").innerHTML=state.legs.map((l,i)=>{
   const extra=l.type==="rail"?selectField("seat","座席",seats,l.seat):l.type==="flight"?
    inputField("terminal","出发航站楼（可选）",l.terminal,"text","如 T2")+selectField("booked","已经订票？",yesNo,l.booked)+inputField("bookDate","预计下单日（可选）",l.bookDate,"date")+
    selectField("international","符合出境活动航线？",yesNo,l.international)+selectField("cathay","国泰营销或运营？",yesNo,l.cathay):"";
   const choices=departureChoices(l.origin,l.type);
   const title=l.origin?(l.origin+(l.destination?" → "+l.destination:"")+" · "+(types[l.type]||"行程")):l.label||"这段行程";
   return '<div class="leg" data-leg="'+i+'"><div class="actions"><h3>'+html(title)+'</h3><button class="danger" data-remove-leg>移除</button></div>'+
    (choices.length?'<p class="notice">'+html(l.origin)+'有不同的'+(l.type==="rail"?"车站":"机场")+'。从哪里出发？</p><div class="station-choices">'+choices.map(p=>'<button data-station="'+html(p)+'">'+html(p)+'</button>').join("")+'</div>':"")+
    '<details><summary>修改这段行程</summary><div class="fields">'+
    selectField("type","行程类型",Object.entries(types),l.type,"请选择")+inputField("origin",l.type==="hotel"?"住宿城市／酒店":l.type==="ride"||l.type==="transfer"?"用车城市或站点":"出发站／机场",l.origin,"text","例如：广州南")+
    inputField("date","乘坐／入住日",l.date,"date")+selectField("channel","订购或核销平台",channels,l.channel)+extra+
    (l.type==="rail"||l.type==="flight"?selectField("party","有同行者一起用？",yesNo,l.party):"")+'</div></details><div data-results></div></div>';
 }).join("")||'<p class="empty-state">填好行程、选上会员后，就会出现在这里。</p>';
 matching();
}
function matching(){
 const rs=active().concat(data.rules.filter(r=>r.level==="ticket"));
 for(const [i,leg] of state.legs.entries()){
   const el=$("legs").querySelector('[data-leg="'+i+'"] [data-results]');
   if (!el) continue;
   if(departureChoices(leg.origin,leg.type).length){el.innerHTML='<p class="muted">确认出发地点后，再帮你查这段有哪些权益。</p>';continue;}
   const wasOpen=el.querySelector("details.excluded")?.open;
   const applicable=rs.map(r=>[r,walletMatch(r,leg,match(r,leg,leg.checks?.[r.id]||"",today(),state.tiers[r.tierBy]||""))]).filter(([,m])=>m);
   const render=([r,m])=>{
     const form=(m.key!=="no"||leg.checks?.[r.id]==="empty") && !r.phase && (!r.level||r.manual||r.level==="reference")?
        '<label><span>此段原平台确认</span><select data-check="'+html(r.id)+'">'+options([["ready","这段已确认资格、余次及场馆／订单"],["empty","无余次／未获得"]],leg.checks?.[r.id],"尚未确认")+'</select></label>':"";
     const quick=(m.key!=="no"&&r.action)?'<p class="muted">打开哪里：'+html(r.action)+'</p>':"";
     const display=r.id==="fliggy-travel"?{...r,name:leg.type==="rail"?"飞猪 · 高铁贵宾厅":leg.type==="flight"?"飞猪 · 机场贵宾厅":"飞猪 · 接送机"}:r;
     const message=r.id==="fliggy-travel"&&m.key==="check"&&m.reason.startsWith("只有公开入口")?
       {...m,reason:"先在飞猪查看 "+leg.origin+" 是否可兑换，再核对会员资格、剩余次数和所需里程。"}:m;
     return markupRule(display,message,form||"").replace('<details><summary>怎么用',quick+'<details><summary>怎么用');
   };
   const good=applicable.filter(([,m])=>m.key!=="no").sort((a,b)=>["yes","offer","check"].indexOf(a[1].key)-["yes","offer","check"].indexOf(b[1].key));
   const out=applicable.filter(([,m])=>m.key==="no");
   const flags=[];
   if (leg.type==="flight") flags.push(leg.terminal?"出发航站楼 "+leg.terminal+"，请在原平台核对可用厅。":"坐飞机还要看出发航站楼。知道后可在“修改这段行程”里补上。");
   if (leg.party==="yes") flags.push("有同行者：确认是否可携伴、扣几次，或是否另外收费；本人可用不代表全组可用。");
   el.innerHTML=(flags.length?'<p class="notice">'+html(flags.join(" "))+'</p>':"")+
     (good.length?good.map(render).join(""):'<p class="list-empty">'+(leg.type?(state.holdings.length?"在你选的会员和卡中，还没有查到这段已确认的权益。可以补选其他已有会员，或在详细清单里加上自己的券。":"先选一下你有的会员或卡，再看这段能用什么。"):"还没看懂这段行程，可以展开修改一下。")+'</p>')+
     (out.length?'<details class="excluded"'+(wasOpen?' open':'')+'><summary>'+out.length+' 条不适用及原因</summary>'+out.map(render).join("")+'</details>':"")+
     (leg.type==="flight" && leg.booked==="no" && !leg.bookDate?'<small>未填预计下单日，活动按 '+html(today())+' 初筛；乘坐日另行判断。</small>':"");
 }
}
function all(){
 holdings(); tierFields(); inventory(); legCards(); $("routeText").value=state.routeText;
 $("tripDate").value=state.tripDate||today();
}
$("manualType").innerHTML=options(Object.entries(types).filter(([id])=>travelTypes.includes(id)),"","请选择");
$("manualChannel").innerHTML=options(channels,"","不限／以券面为准");
$("scope").textContent="等级额度对照整理："+data.tierChecked+"；出行范围整理："+data.travelChecked+"；原信用卡规则："+data.checked+"。默认只展示出行权益。完整目录保留旧资料供追溯，不代表本期已核实。"+data.scope;
$("gaps").innerHTML=data.notYet.map(s=>'<li>'+html(s)+'</li>').join("");
$("catalog").innerHTML=data.rules.map(r=>markupRule(r)).join("");
$("search").addEventListener("input",holdings);
$("products").addEventListener("change",e=>{
 const id=e.target.dataset.product;if(!id)return;
 if (e.target.checked) state.holdings=[...new Set([...state.holdings,id])];
 else state.holdings=state.holdings.filter(x=>x!==id);
 holdings();tierFields();inventory();matching();save();
});
$("tiers").addEventListener("change",e=>{
 const id=e.target.dataset.tier;if(!id)return;
 state.tiers[id]=e.target.value.trim();
 for(const leg of state.legs)for(const rule of data.rules)if(rule.tierBy===id&&leg.checks)delete leg.checks[rule.id];
 inventory();matching();save();
});
$("manual").addEventListener("submit",e=>{
 e.preventDefault(); const f=new FormData(e.target);
 const get=k=>String(f.get(k)||"").trim();
 const source=get("source"), name=get("name"), type=get("type"), p=get("place"), channel=get("channel"), start=get("start"), end=get("end");
 if(!source||!name||!Object.hasOwn(types,type)) return;
 if(start&&end&&end<start){$("manualMessage").textContent="到期日不能早于开始日。";return;}
 const id="manual-"+Date.now()+"-"+state.manual.length;
 state.manual.push({id,manual:true,section:get("section"),source,name,kind:types[type],types:[type],places:p?[p]:undefined,channels:channel?[channel]:undefined,start,end,
   terms:(get("terms")||"仍须核对此券的门槛与券面。")+(p?" 适用地："+p+"。":"")+(channel?" 核销平台："+channel+"。":""),
   action:"按券面核对已领取、余量、门槛、适用订单并在原平台结算。"});
 e.target.reset();$("manualMessage").textContent="已加入权益总览。"; inventory();matching();save();
});
$("inventory").addEventListener("click",e=>{
 const id=e.target.dataset.removeManual;if(!id)return;
 state.manual=state.manual.filter(r=>r.id!==id);
 delete state.wallet[id];
 state.legs.forEach(l=>{if(l.checks)delete l.checks[id];});
 inventory();matching();save();
});
$("routeText").addEventListener("input",e=>{ state.routeText=e.target.value;save(); });
$("parse").addEventListener("click",()=>{
 if (!state.routeText.trim()) {$("routeMessage").textContent="先填一段行程。";return;}
 state.legs=parseRoute(state.routeText,today().slice(0,4));
 state.tripDate=$("tripDate").value;
 for(const leg of state.legs)if(!leg.date)leg.date=state.tripDate;
 $("routeMessage").textContent="已找到 "+state.legs.length+" 段行程，往下看。";
 legCards();save();
 $("result-title").scrollIntoView({behavior:"smooth",block:"start"});
});
$("add").addEventListener("click",()=>{
 state.legs.push(blankLeg());legCards();save();
 $("legs").lastElementChild.querySelector("select")?.focus();
});
$("legs").addEventListener("change",e=>{
 const target=e.target,box=target.closest("[data-leg]");if(!box)return;
 const leg=state.legs[Number(box.dataset.leg)], key=target.dataset.field, id=target.dataset.check;
 if (key) {
    leg[key]=target.value.trim();
    leg.checks={};
    if(key==="type"){for(const k of ["seat","terminal","party","booked","bookDate","international","cathay"])leg[k]="";legCards();}
    else matching();
 } else if(id) {
   leg.checks ||= {};
   leg.checks[id]=target.value;matching();
   $("legs").querySelector('[data-leg="'+box.dataset.leg+'"] [data-check="'+id+'"]')?.focus();
 }
 save();
});
$("legs").addEventListener("click",e=>{
 if (!Object.hasOwn(e.target.dataset,"removeLeg"))return;
 state.legs.splice(Number(e.target.closest("[data-leg]").dataset.leg),1);legCards();save();
});
$("demo").addEventListener("click",()=>{
 if ((state.legs.length||state.holdings.length||state.manual.length||state.routeText) && !window.confirm("用演示替换当前本地内容？"))return;
 state={...initial(),demo:true, holdings:["hsbc","hkcomm","ccb","fliggy","ctrip","qunar","taobao","88vip","didi"], tiers:{fliggy:"F5",taobao:"黑钻"}};
 state.routeText="2026-11-22 香港西九龙坐高铁去广州南，一等座（飞猪）\n2026-11-22 广州打车进城（滴滴）\n2026-11-23 广州南坐高铁去深圳北，二等座（12306）\n2026-11-24 广州白云机场起飞去上海（携程）";
 state.legs=parseRoute(state.routeText,"2026"); 
 state.legs[3].international="no"; state.legs[3].booked="yes";
 state.manual=[{id:"demo-ride",manual:true,source:"滴滴 · 示例券",name:"广州快车 10 元券（虚构）",kind:"打车券",types:["ride"],places:["广州"],channels:["滴滴"],end:"2026-11-25",terms:"演示用券，适用地广州、滴滴快车满 40 元使用；并非当前真实券。",action:"在滴滴同车型结算页核对。"}];
 $("search").value="";$("routeMessage").textContent="示例只演示匹配；内含一条虚构券。";all();save();
});
$("clear").addEventListener("click",()=>{
 if ((state.legs.length||state.holdings.length||state.manual.length||state.routeText) && !window.confirm("清空本页保存的选择、券与路线？"))return;
 state=initial();$("search").value="";$("routeMessage").textContent="";$("manualMessage").textContent="";save();all();
});
setupLedger();
setupSimpleUI();
all();
connectBackend();
