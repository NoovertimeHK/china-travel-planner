export const sectionOf = (product, products) =>
  products.find(([id])=>id===product)?.[1]==="旅行与生活会员"?"platform":"credit";
export function sectionForRule(rule,products){
  return rule.section || (rule.manual || rule.products?.some(p=>sectionOf(p,products)==="platform")?"platform":"credit");
}
export function summarizeWallet(rules,wallet,date,products){
 const groups=new Map(), pending=[], expired=[], conflicts=[],unavailable=[];
 for(const rule of rules){
  if(rule.phase==="book"||rule.level==="lead")continue;
  const entry=wallet[rule.id]||{}, end=[entry.end,rule.end].filter(Boolean).sort()[0]||"";
  if(entry.status==="empty"){unavailable.push(rule.id);continue;}
  if(end&&end<date){expired.push(rule.id);continue;}
  if(entry.status!=="confirmed"||entry.remaining===""||entry.remaining==null||!entry.pool?.trim()||!entry.unit||!end||!entry.checked||entry.checked>date||entry.checked<date.slice(0,8)+"01"||(rule.start&&rule.start>date)){
   pending.push(rule.id);continue;
  }
  const n=Number(entry.remaining);
  if(!Number.isFinite(n)||n<0||!Number.isInteger(n)){pending.push(rule.id);continue;}
  const key=rule.sharedReferencePool?"shared:"+rule.sharedReferencePool:entry.pool.trim().toLowerCase();
  const item={...entry,remaining:n,end,id:rule.id,section:sectionForRule(rule,products)};
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(item);
 }
 const pools=[],totals={};
 for(const [pool,entries]of groups){
  const first=entries[0];
  if(entries.some(e=>e.remaining!==first.remaining||e.unit!==first.unit||e.end!==first.end||e.checked!==first.checked)){
   conflicts.push({pool,ids:entries.map(e=>e.id)});continue;
  }
  const section=entries.every(e=>e.section===first.section)?first.section:"shared";
  pools.push({pool,...first,section,ids:entries.map(e=>e.id)});
  const key=section+":"+first.unit;
  totals[key]=(totals[key]||0)+first.remaining;
 }
 return {pools,totals,pending,expired,conflicts,unavailable,entries:rules.filter(r=>r.level!=="lead"&&r.phase!=="book").length};
}
export function parseProducts(text,section,products){
 const aliases={飞猪:"fliggy",携程:"ctrip",去哪儿:"qunar",淘宝:"taobao",淘宝大会员:"taobao",滴滴:"didi","88vip":"88vip",everymile:"hsbc",trip:"trip","trip.com":"trip",京东:"jdplus",京东plus:"jdplus",美团:"meituan",高德:"amap",支付宝:"alipay",微信:"wechat",微信支付:"wechat",云闪付:"unionpayapp",抖音:"douyin",饿了么:"shangou",淘宝闪购:"shangou"};
 const rows=String(text).split(/[\r\n]+/).map(s=>s.trim()).filter(Boolean);
 return rows.map((raw,i)=>{
  const [name,tier=""]=raw.split(/[|｜\t]/).map(s=>s.trim()), key=name.toLowerCase().replace(/\s/g,"");
  const pool=products.filter(p=>sectionOf(p[0],products)===section);
  let hits=pool.filter(([id,,n])=>id===key||n.toLowerCase().replace(/\s/g,"")===key||id===aliases[key]);
  if(!hits.length && key.length>=2)hits=pool.filter(([, ,n])=>n.toLowerCase().replace(/\s/g,"").includes(key));
  return {raw,line:i+1,id:hits.length===1?hits[0][0]:"",name:hits.length===1?hits[0][2]:name,tier,error:hits.length===1?"":hits.length?"卡种有多个版本，请填写完整名称":"未匹配到此分区的产品，请先用下方选项或手动录入"};
 });
}
export function parseBenefits(text){
 const typeNames={高铁:"rail",航班:"flight",打车:"ride",接送:"transfer",住宿:"hotel",购物:"shopping",餐饮:"dining"};
 return String(text).split(/[\r\n]+/).map(s=>s.trim()).filter(Boolean).map((raw,i)=>{
  const [group,source,name,kind,remaining,unit,end,pool,checked,city="",channel="",terms=""]=raw.split(/[|｜\t]/).map(s=>s.trim());
  const type=typeNames[kind]||kind, section={"信用卡":"credit","平台":"platform"}[group];
  const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||"")&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  const errors=[];
  if(!section)errors.push("首列填写信用卡或平台");
  if(!source||!name)errors.push("缺来源或名称");
  if(!["rail","flight","ride","transfer","hotel","shopping","dining"].includes(type))errors.push("类别填高铁、航班、打车、接送、住宿、购物或餐饮");
  if(remaining===undefined||remaining===""||!/^\d+$/.test(remaining))errors.push("余量填非负整数");
  if(!["次","张","点","晚"].includes(unit))errors.push("单位填次、张、点或晚");
  if(!validDate(end)||!validDate(checked)||checked>end)errors.push("检查到期日和核对日，格式 YYYY-MM-DD");
  if(!pool)errors.push("缺额度池名称");
  const key=[section,source,name,pool].join("|");
  return {raw,line:i+1,error:errors.join("；"),key,section,source,name,type,remaining,unit,end,pool,checked,city,channel,terms};
 });
}
