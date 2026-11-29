export const travelTypes = ["rail","flight","ride","transfer","hotel"];
export const isTravelRule = rule => !["daily","archived"].includes(rule.scope) && (rule.scope === "travel" || (rule.types || []).some(type => travelTypes.includes(type)));
export const travelRules = rules => rules.filter(isTravelRule).map(rule => ({...rule,types:(rule.types || []).filter(type => travelTypes.includes(type))}));
export function allowanceText(value, period="每权益年度") {
 if(value===0)return "不含此项标准配额";
 if(value==="shared")return "从本期共用额度扣次";
 if(value==="unlimited")return "不限次 · 仍需符合订单条件";
 if(value==null)return "次数未取得完整条款";
 return period+" "+value+" 次";
}
export function travelSummary(profile, rules = [], tier="") {
 if(profile?.tierBenefits){
  const g=profile.tierBenefits,known=g.tiers.includes(tier);
  const quick=profile.title==="飞猪"?{
   air:"飞猪本人机票；起飞前12小时兑换。",rail:"飞猪本人境内火车票；发车前5小时内兑换。",
   transfer:"飞猪本人机票；起飞前3天起兑换，预约行程8—70公里。",transfer7:"F4起；本人机票及指定距离、车型条件。",
   "hotel-transfer":"境内日历房，实付平均每晚≥500元；入住期间用。", "rail-vip":"站内迎送礼宾；不是到车站的网约车。", "airport-vip":"F6专享；看服务机场和预约时段。"
  }:{air:"携程适用机票，激活后看支持的航站楼。",rail:"本人携程火车票；先完成权益激活，再选服务点。",security:"携程适用机票；与贵宾厅分开计次。","car-upgrade":"境内适用接送机订单；升级车型，仍需付车费。"};
  return g.benefits.filter(b=>!known||b.allowance[tier]!==0).map(b=>({
   ...b, title:b.title+(known?" · "+allowanceText(b.allowance[tier],b.period):""),
   condition:(b.cost?b.cost+"；":"")+b.condition,
   brief:(b.cost?b.cost+"；":"")+(quick[b.id]||"仅有对应权益标签的酒店／房型；在订单页选择或兑换。"),
   status:b.evidence, sourceDate:"见逐项来源",sourceIds:b.sourceIds
  }));
 }
 if (profile && Array.isArray(profile.travelMajor)) return profile.travelMajor;
 return travelRules(rules).map(rule => ({title:rule.kind,condition:rule.name,url:rule.url,status:rule.level === "lead" ? "条件待核实" : "按条款核对",types:rule.types}));
}
