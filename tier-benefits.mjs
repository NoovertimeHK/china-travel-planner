// Public reference allowances are separate from a user's redeemed vouchers and remaining balance.
export function buildTierBenefits() {
 const sources={
  f2026:{title:"飞猪 F 出行定稿资料与兑换说明",date:"2026-05-11",url:"https://www.xinfinite.net/t/topic/19406",quality:"2026公开报道，非平台现行条款直读"},
  fcheck:{title:"2026-08 贵宾厅次数交叉对照",date:"2026-08-15",url:"https://post.smzdm.com/p/apq6non2/",quality:"社区交叉对照，未独立证实全部条件"},
  fpreview:{title:"飞猪早期预告截图（已被定稿次数替代）",date:"2026-05-01",url:"https://media1.xinfinite.net/original/3X/9/5/95daca492185b9e1f5b2d90d69e54fdaff53c3d2.jpeg",quality:"App预告截图；2/3/6/8不沿用"},
  fbasic:{title:"飞猪六级会员体系发布报道",date:"2024-04-19",url:"https://static.nfnews.com/content/202404/19/c8801964.html?enterColumnId=0",quality:"历史类别依据；不提供2026酒店固定次数"},
  c2026:{title:"2026年携程钻石／金钻权益对照表",date:"2026-07-02",url:"https://www.sohu.com/a/1044782442_120417866",image:"https://q0.itc.cn/images01/20260702/80052250b7e748b2ab332d74fb534a00.jpeg",quality:"已逐项查看2026公开配图，非当前账号读取"},
  chotel:{title:"国信证券会员专题：App酒店权益表8",date:"2024-11-24",url:"https://pdf.dfcfw.com/pdf/H3_AP202411241641043312_1.pdf",quality:"历史App对照；黄金／铂金等需补现行条款"},
  crail:{title:"高铁厅各等级及激活条件对照",date:"2025-04-03",url:"https://post.smzdm.com/p/az7x3730/",quality:"公开App说明转录；激活与票务条件要看兑换页"},
  cblack:{title:"2026黑钻用户行政酒廊8次使用反馈",date:"2026-11-13",url:"https://post.smzdm.com/p/apqr6k7w/",quality:"近期用户反馈，只佐证酒廊额度，不能保证库存"},
  cpoints:{title:"携程官方积分说明",date:"未标发布日；2026-11-29访问",url:"https://pages.ctrip.com/commerce/rewards/pointExplain/pointExplain.html",quality:"官方公开页；积分兑换不等于等级赠送"}
 };
 const ft=["F1","F2","F3","F4","F5","F6"],ct=["普通","白银","黄金","铂金","钻石","金钻","黑钻"];
 const by=(tiers,values)=>Object.fromEntries(tiers.map((t,i)=>[t,values[i]]));
 const fcap=by(ft,[0,0,2,4,10,14]);
 const f=(id,title,type,min,cost,condition)=>({id,title,types:[type],allowance:by(ft,ft.map((_,i)=>i>=min?"shared":0)),cost,condition,sourceIds:["f2026","fcheck"],evidence:"2026公开对照",pool:"fliggy-f-travel",period:"本期共用",periodStart:"2026-04-28",periodEnd:"2027-03-31"});
 const hotel="仅限携程显示相应权益标签的酒店与房型，需在订单页选择或兑换；受库存、日期、本人预订等条件限制。";
 const c=(id,title,type,values,condition,sourceIds=["c2026","chotel"],evidence="按来源日期对照")=>({id,title,types:[type],allowance:by(ct,values),condition,sourceIds,evidence,period:"每权益年度",periodNote:"公开表标注全年，未披露每个账号的起止日期；不擅自当作自然年，也不推断可跨年叠加。"});
 return {checked:"2026-11-29",sources,fliggy:{
  tiers:ft,sourceIds:["f2026","fcheck","fpreview","fbasic"],
  evidenceNote:"F出行使用2026-05定稿公开报道，并与08月次数资料对照；非11月原App条款直读。早期预告2/3/6/8次已剔除。",
  pool:{id:"fliggy-f-travel",title:"F出行本期共用额度",allowance:fcap,start:"2026-04-28",end:"2027-03-31",note:"下面的接送、贵宾厅等共用这些次数，每次兑换还需里程。并非每项各有同样次数；实际剩余须扣除本期已用，升降级不重送一份。"},
  benefits:[
   f("air","机场贵宾厅","flight",2,"单人900／双人2500里程","须有飞猪购买且包含会员本人的机票；出发前12小时兑换。准确航站楼、支持厅和双人扣次按兑换页。"),
   f("rail","高铁贵宾厅","rail",3,"1500里程／次","飞猪购买本人境内火车票，发车前5小时内兑换；F3不含此项标准资格。"),
   f("transfer","接送机·舒适5座","transfer",2,"50里程／公里","需飞猪本人机票；起飞前3天起可兑，最迟服务前半小时预约，公开范围8—70公里。"),
   f("transfer7","接送机·商务7座","transfer",3,"100里程／公里","F4及以上；需飞猪本人机票，预约与距离条件同接送机，附加费看订单。"),
   f("hotel-transfer","酒店接送抵扣券","hotel",3,"1500里程兑最高50元抵扣","本人入住的境内酒店日历房，实付平均每晚≥500元；入住期间用，兑换后到次日24点有效。不是免费不限额专车。"),
   f("rail-vip","高铁VIP进出站礼宾","rail",4,"3000里程／人","可服务1—4人，7天内行程可约；上午10点前服务需至少前一天预约。此项是站内迎送礼宾，不是到车站的网约车。"),
   f("airport-vip","机场要客通","flight",5,"20000里程／人","F6专享，1—3人，5天内行程可约；具体机场网络、随行人数扣次及服务内容看预约页。")
  ],
  otherBenefits:[{title:"酒店延迟退房、早餐、升房",condition:"历史类别：F2起有延迟退房，F3起有早餐／升房；2026统一固定次数未取得现行条款，不填成无限次，也不从F出行扣次。查有对应标签的房型。",sourceIds:["fbasic"]},{title:"酒店品牌会籍联动",condition:"匹配、挑战与酒店权益属于不同规则。需要先绑定具体品牌，再按目标会籍和订房渠道判断；不推断所有F5都自带酒店免费早餐。",sourceIds:["fbasic"]}]
 },ctrip:{tiers:ct,sourceIds:["c2026","chotel","crail","cblack","cpoints","fcheck"],
  evidenceNote:"钻石／金钻按2026-07公开权益表，并与08月出行次数资料对照；黄金／铂金及白银酒店数值主要来自2024—2025资料，仅作历史参考。黑钻交通有2026对照，酒廊8次有11月反馈。均非账号实时剩余。",
  benefits:[
   c("air","机场贵宾厅","flight",[0,0,0,0,1,4,12],"须通过携程预订适用机票并完成权益激活；在机票订单或会员权益页领取。只支持列入服务网络的机场／航站楼。",["c2026","fcheck"],"2026出行次数对照"),
   c("rail","高铁贵宾厅","rail",[0,0,1,1,2,6,12],"本人携程火车票、实名认证及权益激活；历史规则还要求近2个自然年有合格已离店酒店订单。先在兑换页检查是否激活和本站是否支持。",["c2026","crail","fcheck"],"2026高等级＋历史低等级对照"),
   c("security","机场快速安检","flight",[0,0,0,0,2,6,"unlimited"],"携程适用机票订单，选择有服务的出发机场及航站楼；快速安检与机场休息室分开计次。",["c2026","fcheck"],"2026出行次数对照"),
   c("breakfast","酒店免费早餐","hotel",[0,0,1,2,4,"unlimited","unlimited"],hotel+"次数、早餐份数与住宿晚数分别核对。"),
   c("upgrade","酒店房型升级","hotel",[0,0,1,2,4,"unlimited","unlimited"],hotel+"不是保证升级到套房。"),
   c("checkout","酒店延迟退房","hotel",[0,1,1,2,4,"unlimited","unlimited"],hotel+"具体延迟到几点看该房型条款。"),
   c("cancel","酒店免费取消权益","hotel",[0,1,1,2,4,"unlimited","unlimited"],hotel+"与不可取消订单的无理由／无忧退订服务分开，不承诺所有订单随时全额退款。"),
   c("lounge","酒店行政酒廊","hotel",[0,0,0,0,0,4,8],hotel+"酒廊可兑库存可能很少，次数不保证每次都订得到。",["c2026","chotel","cblack"]),
   c("car-upgrade","接送机车型升级","transfer",[0,0,0,0,2,4,null],"在携程境内接送机的适用订单选择升级车型；这是车型升级，车费仍需支付。",["c2026"],"钻石／金钻2026表；黑钻次数缺口")
  ],
  otherBenefits:[{title:"积分兑换酒店礼遇（另行付积分）",condition:"官方积分页列早餐、升级、延迟退房、免费取消及首晚房费兑换。它和上面的等级赠送分开，所需积分与库存逐单显示，不累加成免费赠送次数。",sourceIds:["cpoints"]}]
 }};
}

export function applyTierBenefits(data){
 const db=buildTierBenefits();data.tierEvidence=db.sources;
 for(const id of ["fliggy","ctrip"]){
  const p=data.platformProfiles[id],group=db[id];
  p.tierBenefits=group;p.travelChecked=db.checked;p.travelPending=[];
  p.travelNotice=group.evidenceNote;p.hint=id==="fliggy"?"按F等级看共用次数":"按等级看贵宾厅和酒店次数";
  for(const b of group.benefits){
   const ruleId=id+"-"+b.id,existing=data.rules.find(r=>r.id===ruleId);
   const eligibility=Object.fromEntries(Object.entries(b.allowance).filter(([,n])=>n!==0).map(([tier,n])=>[tier,n==="shared"?"本期共用"+group.pool.allowance[tier]+"次；另付里程":n==="unlimited"?"不限次（仍受订单与库存限制）":n==null?"次数尚缺完整条款":b.period+"标准"+n+"次"]));
   const source=db.sources[b.sourceIds[0]];
   const rule={id:ruleId,products:[id],scope:"travel",kind:b.title,name:p.title+" · "+b.title,types:b.id==="hotel-transfer"?["hotel","ride","transfer"]:b.types,tierBy:id,eligibility,referenceAllowance:b.allowance,level:"reference",referenceOnly:true,terms:b.condition+(b.cost?" 兑换成本："+b.cost+"。":"")+(group.pool?group.pool.note:b.periodNote),action:id==="fliggy"?"飞猪 → 我的 → 会员中心 → 更多权益 → F出行 → 选择对应订单及服务。":"携程 → 我的 → 会员等级／权益 → 对应项目；核对激活、订单和具体服务点后兑换。",url:source.url,sourceIds:b.sourceIds,checked:db.checked,...(id==="ctrip"||!["rail-vip","airport-vip"].includes(b.id)?{channels:[id==="fliggy"?"飞猪":"携程"]}:{}),...(group.pool?{start:group.pool.start,end:group.pool.end,sharedReferencePool:group.pool.id}:{})};
   if(existing)Object.assign(existing,rule);else data.rules.push(rule);
  }
 }
 for(const id of ["fliggy-security","fliggy-status","ctrip-hotel"]){const r=data.rules.find(x=>x.id===id);if(r)r.scope="archived";}
 data.tierChecked=db.checked;return data;
}
