// Applied last by update-platforms.mjs: daily records remain in the raw catalogue.
export function applyTravelScope(data) {
 const checked="2026-11-26", profiles=data.platformProfiles;
 const ali="https://www.alibabagroup.com/zh-HK/document-1889827556354424832";
 const fliggy=profiles.fliggy.url, ctrip=profiles.ctrip.url;
 const item=(title,condition,types,url,status="条件待核实",sourceDate="")=>({title,condition,types,url,status,sourceDate});
 for(const [id,p] of Object.entries(profiles)) {
  p.travelMajor=data.rules.filter(r=>r.products.includes(id)&&(r.types||[]).some(t=>["rail","flight","ride","transfer","hotel"].includes(t))).map(r=>item(r.kind,r.terms,r.types.filter(t=>["rail","flight","ride","transfer","hotel"].includes(t)),r.url,r.level==="lead"?"条件待核实":"按条款核对"));
  p.travelNotice="仅展示出行相关项目；是否已领取、具体等级及余额以本人账户为准。";
 }
 profiles.jdplus.travelMajor=[];
 profiles.jdplus.travelNotice="暂未核实到通用于 PLUS 会员的出行权益。账户中如有酒店、用车等具体券，可单独补录。";
 profiles.jdplus.hint="出行权益待补录";
 profiles.douyin.travelMajor=[item("酒店团购住宿券","只记录已购酒店住宿券；核对酒店、可约日期、节假日限制、预约方式及有效期。餐饮团购不进入出行总览。",["hotel"],profiles.douyin.url,"具体券待核实")];
 profiles["88vip"].travelMajor=[
  item("飞猪旅行红包","先在 88VIP 领取，再查飞猪券包的适用品类、门槛和有效期；不默认机票、酒店都能抵扣。",["flight","rail","hotel","transfer"],ali,"公开类别 · 券面待核实","2025-08-06"),
  item("飞猪会籍联动","官方历史展示有直通飞猪会员入口；当前能否领取、目标等级和绑定结果需在本人账户确认。",[],fliggy,"历史机制 · 本期待核实","2025-10")
 ];
 profiles["88vip"].travelNotice="会籍联动成功后，添加实际飞猪等级即可继续整理。88VIP 与飞猪入口不额外增加一份贵宾厅次数。";
 profiles["88vip"].hint="旅行红包、会籍联动";
 profiles.taobao.travelMajor=[
  item("飞猪会籍匹配","官方 2025 年发布例子为淘宝黑钻直通飞猪 F5；不代表每位 88VIP 或每个淘宝等级都能领。",[],ali,"历史机制 · 本期待核实","2025-08-06"),
  item("出行打车礼遇","按淘宝大会员当前等级领取，需确认发券方、城市、车型、门槛和核销入口。",["ride","transfer"],ali,"公开类别 · 券面待核实","2025-08-06")
 ];
 profiles.taobao.hint="会籍匹配、出行用车";
 profiles.fliggy.travelMajor=[
  item("高铁贵宾厅","先查当前 F 等级是否可兑换，再确认出发站、本人车票、可用时段及余次或里程。",["rail"],fliggy),
  item("机场贵宾厅","按出发机场及航站楼核对；会员等级、机票订单、兑换条件与携伴规则需查当期页面。",["flight"],fliggy),
  item("机场快速安检","查看指定机场的服务入口、开放时间及兑换要求；不等于所有机场都有，也不自动包含贵宾厅。",["flight"],fliggy),
  item("接送机","确认可兑换城市、车型、服务里程、预约时限及超程费；不是默认免费不限次。",["transfer"],fliggy),
  item("酒店接送服务","核对所订酒店、接送范围、预约方式和兑换条件，不等同于通用打车券。",["hotel","transfer"],fliggy),
  item("酒店品牌会籍匹配","按参与品牌绑定，核对会员等级、领取期限、保级或入住任务；匹配不代表所有房型都送早餐。",["hotel"],fliggy)
 ];
 for(const x of profiles.fliggy.travelMajor){x.status="历史公开类别 · 本期待核实";x.sourceDate="2025-10";}
 profiles.fliggy.travelNotice="类别参考飞猪 2025 年官方展示；现行各 F 等级、所需里程及次数尚未逐项核实。这里只列待核对项目，不作为已拥有余额。";
 profiles.fliggy.hint="贵宾厅、接送、酒店会籍";
 profiles.ctrip.travelMajor=[
  item("酒店早餐（积分兑换）","仅限标有「积分兑换」的国内酒店；确认早餐人数、日期、所需积分和库存。",["hotel"],ctrip,"公开机制 · 需兑换"),
  item("房型升级（积分兑换）","在符合条件的酒店／房型页面兑换；不是所有会员或所有订单自动升级。",["hotel"],ctrip,"公开机制 · 需兑换"),
  item("延迟退房（积分兑换）","核对酒店标签、兑换积分及允许延迟到几点，预约成功后再安排返程。",["hotel"],ctrip,"公开机制 · 需兑换"),
  item("免费取消／首晚房费（积分兑换）","官方列入指定酒店积分权益；以目标订单兑换页的范围和条件为准。",["hotel"],ctrip,"公开机制 · 需兑换")
 ];
 profiles.ctrip.travelNotice="携程中国版与 Trip.com 国际版分开。贵宾厅现行会员等级和次数未取得完整规则，另列待核实，不当作通用赠送。";
 profiles.ctrip.hint="酒店积分礼遇、出行待核项";
 profiles.ctrip.travelPending=["机场贵宾厅：需核对当前会员中心的资格、是否获券及对应航站楼。","高铁贵宾厅、快速安检、接送机：尚未核实通用会员规则，暂不纳入权益清单。"];
 for(const id of ["taobao-link"]) {const r=data.rules.find(r=>r.id===id);if(r)r.scope="travel";}
 const add=(id,product,x)=>{
  const rule={id,products:[product],kind:x.title,name:profiles[product].title+" · "+x.title,types:x.types,scope:"travel",level:"lead",terms:x.condition,action:"打开本人会员权益页，核对资格和兑换；领取后再记录实际余量。",url:x.url,checked};
  const i=data.rules.findIndex(r=>r.id===id);if(i<0)data.rules.push(rule);else data.rules[i]=rule;
 };
 add("88vip-link","88vip",profiles["88vip"].travelMajor[1]);
 // Retain existing identifiers for saved user balances, but remove vague service bundles.
 for(const id of ["fliggy-travel","fliggy-hotel"])data.rules.find(r=>r.id===id).scope="archived";
 const fliggyIds=["rail","air","security","transfer","hotel-transfer","status"];
 profiles.fliggy.travelMajor.forEach((x,i)=>add("fliggy-"+fliggyIds[i],"fliggy",x));
 const air=data.rules.find(r=>r.id==="ctrip-air");
 air.scope="archived"; // Insufficient current personal-membership terms: pending only.
 for(const id of ["88vip","taobao","fliggy","ctrip"]){profiles[id].travelChecked=checked;}
 data.travelChecked=checked;
 return data;
}
