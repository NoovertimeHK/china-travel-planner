export const normalizeMembership = value => String(value||"").normalize("NFKC").toLowerCase().replace(/[\s_·.\-]/g,"");
export function lookupMemberships(text,products,profiles={}){
 const aliases={
  jdplus:["京东","京东plus","京东plus会员","jdplus","京東plus"],
  "88vip":["88vip","淘宝88vip","淘寶88vip","88vip会员","淘宝88vip会员","淘寶88vip會員"],
  taobao:["淘宝大会员","淘寶大會員","淘宝","淘寶"],
  fliggy:["飞猪","飞猪会员","飞猪f会员","fliggy"],
  ctrip:["携程","携程会员","携程中国版","ctrip"],
  qunar:["去哪儿","去哪儿会员"],meituan:["美团","美团会员"],
  didi:["滴滴","滴滴会员"],amap:["高德","高德打车","高德地图"],
  alipay:["支付宝","支付宝会员"],wechat:["微信","微信支付","微信券包"],
  unionpayapp:["云闪付"],shangou:["饿了么","淘宝闪购"],douyin:["抖音"],
  hsbc:["everymile","汇丰everymile","滙豐everymile"],
  trip:["trip.com","tripcom","trip.complatinum"]
 };
 return String(text||"").split(/[、,，;；\n]+|以及|还有/).map(x=>x.trim()).filter(Boolean).slice(0,40).map(raw=>{
  let name=raw.replace(/^(?:我有|我拥有|我已有|拥有|有|以及|我是)\s*/,"").trim(),tier="";
  const fm=name.match(/(?:[|｜]\s*)?(F[1-6])\s*(?:会员)?$/i);
  if(fm){tier=fm[1].toUpperCase();name=name.slice(0,fm.index).trim();}
  const split=name.split(/[|｜]/);
  if(split.length>1){name=split[0].trim();tier=split[1].trim()||tier;}
  if(/携程/.test(name)){
   const ct=name.match(/(黑钻|金钻|钻石|铂金|黄金|白银|普通)\s*(?:会员|贵宾)?$/);
   if(ct){tier=ct[1];name=name.slice(0,ct.index).trim();}
  }
  const key=normalizeMembership(name);
  const matches=products.map(([id,group,full])=>{
   const title=profiles[id]?.title||full;
   const terms=[id,full,title,...(aliases[id]||[])].map(normalizeMembership);
   const exact=key&&terms.includes(key);
   const partial=key.length>=2&&terms.some(t=>t.includes(key));
   return {id,title,group,tier,score:exact?2:partial?1:0};
  }).filter(x=>x.score).sort((a,b)=>b.score-a.score);
  const exact=matches.filter(x=>x.score===2);
  return {raw,name,tier,matches:exact.length?exact:matches.slice(0,6),exact:exact.length===1};
 });
}
export function mergeMemberships(state,items){
 const holdings=new Set(state.holdings),tiers={...state.tiers};
 for(const item of items){holdings.add(item.id);if(item.tier)tiers[item.id]=item.tier;}
 const legs=(state.legs||[]).map(leg=>({...leg,checks:{}}));
 return {...state,holdings:[...holdings],tiers,legs};
}
