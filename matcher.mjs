export const types = {rail:"高铁", flight:"航班", ride:"市内打车", transfer:"接送机／站", hotel:"住宿", shopping:"购物", dining:"餐饮"};
export const channels = ["飞猪","携程","去哪儿","Trip.com","滴滴","高德","美团","京东","淘宝","支付宝","微信支付","云闪付","抖音","淘宝闪购","12306／港铁","航司／酒店直订","其他"];
export const seats = ["二等","一等","优选一等","特等","商务","其他"];
const hubs = {
  "香港西九龙":/香港西九[龙龍]|西九[龙龍]|west kowloon/i,
  "广州南":/广[州]南|廣州南|guangzhou south/i,"深圳北":/深圳北|shenzhen north/i,
  "广州白云机场":/白[云雲]|\bCAN\b/i,"香港机场":/香港(?:国际|國際)?机[场場]|香港機場|赤鱲角|\bHKG\b/i,
  "深圳宝安机场":/宝安|寶安|\bSZX\b/i,"上海虹桥":/虹桥|虹橋|\bSHA\b/i,
  "上海浦东机场":/浦东|浦東|\bPVG\b/i
};
export const normalize = value => String(value||"").trim().toLowerCase().replace(/\s+/g,"");
export const placeKey = (value, type) => {
  const v = String(value||"").trim();
  for (const [name, pattern] of Object.entries(hubs)) {
    if (pattern.test(v) && !(type==="rail" && name.endsWith("机场"))) return name;
  }
  return v.replace(/高[铁鐵]站$|火[车車]站$/,"站").replace(/[站]$/,"") || v;
};
export const departureChoices=(value,type)=>{
 const key=String(value||"").trim();
 const stations={广州:["广州南","广州站","广州东","广州白云站"],贵阳:["贵阳北","贵阳东","贵阳站"],深圳:["深圳北","深圳站","深圳坪山"],北京:["北京南","北京西","北京站","北京北"],上海:["上海虹桥","上海站","上海南"],杭州:["杭州东","杭州西","杭州站"],香港:["香港西九龙"]};
 const airports={广州:["广州白云机场"],贵阳:["贵阳龙洞堡机场"],深圳:["深圳宝安机场"],上海:["上海虹桥机场","上海浦东机场"],北京:["北京首都机场","北京大兴机场"],香港:["香港机场"]};
 return (type==="rail"?stations:type==="flight"?airports:{})[key]||[];
};
export const match = (rule, leg, status="", referenceDate="", accountTier="") => {
  const result = (key, reason) => ({key, reason});
  const no = reason => result("no",reason), wait = reason => result("check",reason);
  if (!rule.types.includes(leg.type)) return null;
  if (status==="empty") return no("手动标记为无余次或尚未获得。");
  if (rule.phase==="book" && leg.booked==="yes") return no("这是下单前活动；这段已订。");
  if (rule.international && leg.international==="no") return no("只适用于出境（国际）机票；这段不是。");
  if (rule.cathay && leg.cathay==="no") return no("这段不由国泰营销或运营。");
  const date = rule.phase==="book" ? leg.bookDate || (leg.booked==="no" ? referenceDate : "") : leg.date;
  if (date && rule.start && date<rule.start) return no("所填日期早于此条规则适用期 " + rule.start + "。");
  if (date && rule.end && date>rule.end) return no("所填日期晚于这条规则的有效期 " + rule.end + "。新批次须另查。");
  if (rule.tierBy && accountTier && accountTier!=="其他" && !Object.hasOwn(rule.eligibility,accountTier)) return no("所填会员等级不在此条已录的适用范围。");
  if (rule.id==="icbc-travel" && ["M2","M3"].includes(accountTier) && date && date<"2026-04-01") return wait("M2／M3 的新配置 4 月 1 日后才适用，较早行程查当期条款。");
  if (rule.channels && leg.channel && !rule.channels.includes(leg.channel)) {
    if (rule.phase==="book" && leg.booked!=="yes") return wait("若尚未下单，可改去相应平台比较；目前所填渠道不匹配。");
    return no("本条要求 " + rule.channels.join("／") + " 渠道，这段填写的是 " + leg.channel + "。");
  }
  if (departureChoices(leg.origin,leg.type).length){
    if(rule.level==="ticket"&&rule.places&&!departureChoices(leg.origin,leg.type).some(p=>rule.places.includes(p)))return no("这项车票礼遇不在本次出发城市。");
    return wait("请先确认 "+leg.origin+" 的具体出发"+(leg.type==="rail"?"车站":"机场")+"，不同地点不能通用。");
  }
  if (rule.places && leg.origin && !rule.places.some(p=>normalize(placeKey(p,leg.type))===normalize(placeKey(leg.origin,leg.type)))) {
    return rule.manual || rule.level==="ticket" ? no("这段的出发地／城市与已录适用范围不符。") : wait("出发地没有命中已录场馆名单，本助手不推荐直接前往；如已更新请查官方。");
  }
  if (rule.seats && leg.seat && !rule.seats.includes(leg.seat)) return no("填入的座席不含这项车票礼遇。");
  const unknown = [];
  if (!leg.origin && rule.phase!=="book") unknown.push(leg.type==="hotel" ? "住宿地点" : "出发站或城市");
  if (!date) unknown.push(rule.phase==="book" ? "预计下单日期" : "出行日期");
  if (rule.channels && !leg.channel) unknown.push("订购或用券渠道");
  if (rule.seats && !leg.seat) unknown.push("座席");
  if (rule.international && leg.international!=="yes") unknown.push("是否属符合活动范围的出境航班");
  if (rule.cathay && leg.cathay!=="yes") unknown.push("国泰营销或承运资格");
  if (rule.phase==="book" && leg.booked!=="no") unknown.push("是否尚未下单");
  if (rule.tierBy && !Object.hasOwn(rule.eligibility,accountTier)) unknown.push("会员／卡片等级");
  if (unknown.length) return wait("待补：" + unknown.join("、") + "。");
  if (rule.phase==="book") return result("offer","按参考下单日及所填条件可去原平台查活动；领取库存和券的订单有效期另查。");
  if (rule.level==="ticket") return result("yes","出发站和座席符合已录车票规则；核对车票有效，按港铁现场指引前往。");
  if (rule.level==="lead") return wait("只有公开入口或部分规则，不能凭它确认这段能用。录入原 App 已查明的具体权益后再匹配。");
  if (status==="ready") return result("yes","你已确认这段的资格、余次与场馆／订单。跨段共用额度须另核对，现场以原平台为准。");
  if (rule.referenceOnly) return wait("该等级的公开额度对照："+rule.eligibility[accountTier]+"。核对本人的已用次数、激活状态和本次服务点后兑换；标准额度不是剩余余额。");
  return wait("公开规则可作为候选。请核对本人资格、余次、准确场馆／订单和预约后再用。");
};

export function parseRoute(value, year="2026") {
  const rows = String(value||"").split(/[；;\r\n]+/).map(x=>x.trim()).filter(Boolean).slice(0,16);
  return rows.map(line=>{
    let day = (line.match(/\b\d{4}-\d{2}-\d{2}\b/)||[])[0]||"";
    const d=line.match(/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})[日号號]/);
    if (!day && d) day=(d[1]||year)+"-"+d[2].padStart(2,"0")+"-"+d[3].padStart(2,"0");
    const validDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().slice(0,10)===x;
    const s = line.replace(/\b\d{4}-\d{2}-\d{2}\b|(?:\d{4}年)?\d{1,2}月\d{1,2}[日号號]/,"").trim();
    let type="";
    if (/接机|送机|接送|接站|送站/.test(s)) type="transfer";
    else if (/打[车車]|滴滴|网约车|網約車/.test(s)) type="ride";
    else if (/飞机|飛機|起[飞飛]|[飞飛]往|[飞飛]到|机票|機票|航班|机[场場]|機場|\b(HKG|CAN|PVG|SZX)\b/i.test(s.replace(/[（(][^）)]*[）)]/g,""))) type="flight";
    else if (/高[铁鐵]|动车|動車|西九[龙龍]|广州南|深圳北|12306/.test(s)) type="rail";
    else if (/住|酒店|hotel/i.test(s)) type="hotel";
    else if (/购物|买东西|京东|淘宝/.test(s)) type="shopping";
    else if (/吃饭|餐饮|餐厅|外卖/.test(s)) type="dining";
    const head=s.split(/→|->|坐|乘|起飞|出发|飞往|飛往|到|去|打[车車]|入住|住|\(|（/)[0].replace(/^从|^由/,"").replace(/^[，,\s]+|[，,\s]+$/g,"");
    let origin="";
    if (type) {
      if (type==="hotel") origin=s.match(/入住(.+?)(?:[（(]|$)/)?.[1]?.trim()||head;
      else if (head && !/^(打车|高铁|航班|机场|接机|送机|接站|送站)$/.test(head)) origin=placeKey(head,type);
    }
    let destination="";
    if(["rail","flight"].includes(type)){
      const clean=s.replace(/[（(][^）)]*[）)]/g,"").split(/[，,]/)[0].replace(/^(?:(?:我(?:要|想)|计划|准备|想)?(?:坐|乘坐|乘)?(?:高铁|高鐵|动车|飞机|飛機|航班))\s*/,"").trim();
      const pair=clean.match(/(?:从|由)\s*(.+?)\s*(?:到|前往|飞往|飛往|去|→|->)\s*(.+)$/)||
        clean.match(/^\s*(.+?)\s*(?:到|前往|飞往|飛往|去|→|->)\s*(.+)$/);
      if(pair){
        const strip=x=>x.trim().replace(/(?:坐|乘坐|乘)?(?:高铁|高鐵|动车|飞机|飛機|航班).*$/,"").replace(/(?:起飞|出发)$/,"").trim();
        const from=strip(pair[1]),to=strip(pair[2]);
        if(from)origin=placeKey(from,type);
        destination=to;
      }
    }
    const from = s.match(/[（(]([^）)]+)[）)]/g)?.join(" ")||"";
    const channel=channels.find(x=>from.toLowerCase().includes(x.toLowerCase()) || (x==="12306／港铁" && /12306|港铁/.test(from)))||"";
    const seat=[...seats].sort((a,b)=>b.length-a.length).find(x=>s.includes(x+"座"))||"";
    const terminal=type==="flight"?(head.match(/T\s*\d{1,2}/i)?.[0]?.toUpperCase().replace(/\s/g,"")||""):"";
    return {label:s, type, origin, destination, date:validDate(day)?day:"", channel, seat, terminal, party:"", booked:"", bookDate:"",international:"",cathay:"", checks:{}};
  });
}
