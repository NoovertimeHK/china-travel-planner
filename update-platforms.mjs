import {readFileSync,writeFileSync} from "node:fs";
import {applyTravelScope} from "./update-travel.mjs";
import {applyTierBenefits} from "./tier-benefits.mjs";
const path=new URL("catalog.json",import.meta.url), data=JSON.parse(readFileSync(path,"utf8"));
const checked="2026-11-23", group="旅行与生活会员";
const additions=[
 ["jdplus","京东 PLUS 会员"],["meituan","美团会员"],["amap","高德地图／打车"],["alipay","支付宝会员"],
 ["wechat","微信支付券包"],["unionpayapp","云闪付券包"],["douyin","抖音生活服务"],["shangou","淘宝闪购（原饿了么）"]
];
for(const [id,title]of additions)if(!data.products.some(p=>p[0]===id))data.products.push([id,group,title]);
const urls={
 jd:"https://help.jd.com/user/issue/893-4451.html",jdterms:"https://help.jd.com/user/issue/894-4289.html",
 meituan:"https://www.hkexnews.hk/listedco/listconews/sehk/2025/0526/2025052600409.pdf",
 amap:"https://terms.alicdn.com/legal-agreement/terms/privacy_policy_full/20241224113338259/20241224113338259.html",
 amapcoupon:"https://render.alipay.com/p/f/gz/gz.html",
 alipay:"https://cschannel.alipay.com/mobile/helpDetail.htm?help_id=201602058557",
 wechat:"https://pay.wechatpay.cn/doc/v3/merchant/4012064617",
 unionpay:"https://user.95516.com/pages/misc/newAgree.html",
 douyin:"https://lf3-cdn-tos.draftstatic.com/obj/ies-hotsoon-draft/lifeservice-legal/c2b5e9bd-54d4-48ac-aa30-393f0af286cf.html",
 shangou:"https://talent.ele.me/",
 taobao:"https://www.alibabagroup.com/zh-HK/document-1889827556354424832",
 fliggy:"https://pre-webunwto.s3.eu-west-1.amazonaws.com/s3fs-public/2025-10/09-19%204%20Fliggy%20%28updated%29_0.pdf?VersionId=GkPKhvop.2cakiqkq3nIBX36XFEW43N4"
};
const newRules=[
 {id:"jd-shopping",products:["jdplus"],kind:"购物优惠",types:["shopping"],name:"京东 PLUS 会员商品优惠",terms:"京东帮助中心说明，正式 PLUS 会员购买标有专享立减的实物商品可享相应会员优惠；须核对商品标签与结算价。不是出行贵宾厅权益。",action:"京东 → PLUS 频道 → 查看会员价与本期权益。",url:urls.jd},
 {id:"jd-partner",products:["jdplus"],kind:"合作权益",types:[],name:"京东 PLUS 本期权益清单",terms:"正式和试用期权益按京东当前页面；现未核实到一套对所有 PLUS 用户适用的免费机场或高铁贵宾厅条款。",action:"打开自己的 PLUS 权益页查看合作权益，有具体券再加入个人记录。",url:urls.jdterms,level:"lead"},
 {id:"meituan-hotel",products:["meituan"],kind:"酒店礼遇",types:["hotel"],name:"美团会员酒店礼遇",terms:"美团 2025 年一季度公告提及会员房型升级、早餐及延迟退房等。这里只确认存在此类机制，本期等级、房型与库存仍需核对。",action:"在美团目标酒店和房型页面查会员礼遇标签，不把所有房型视为适用。",url:urls.meituan,level:"lead"},
 {id:"meituan-coupon",products:["meituan"],kind:"餐饮购物优惠",types:["dining","shopping"],name:"美团会员神券及分类优惠",terms:"美团会员面向多业务场景；神券与等级附加礼遇需看用户当期页面、券种及具体商家。",action:"美团会员中心／红包卡券查看品类、门槛和店铺。",url:urls.meituan,level:"lead"},
 {id:"amap-ride",products:["amap"],kind:"打车券",types:["ride","transfer"],name:"高德打车优惠与出行券",terms:"高德存在等级和权益体系；实际打车券按账户内券面。官方支付宝端活动示例仅适用于支付宝端高德打车，不能据此推断高德 App 通用。",action:"打开实际叫车入口的券包；看城市、车型和可用渠道。导航数字资产会员也不能直接当作打车会员。",url:urls.amapcoupon,level:"lead"},
 {id:"alipay-points",products:["alipay"],kind:"积分兑换",types:["shopping"],name:"支付宝会员积分与可兑换权益",terms:"官方帮助中心明确积分可兑换额外转账到卡或提现免费额度。其他旅行、购物权益须以本人会员页面为准，不能推断统一贵宾厅次数。",action:"支付宝 → 我的 → 支付宝会员／卡包，查看可兑换目录和已领券。",url:urls.alipay,level:"lead"},
 {id:"wechat-coupons",products:["wechat"],kind:"支付优惠券",types:["shopping","dining"],name:"微信支付券与商家券",terms:"微信支付官方资料确认有支付券、商家券及卡包发券机制；具体券需按商户、支付银行卡与有效期判断，并非统一付费会员权益。",action:"微信卡包或付款页面查看优惠；银行赠券归原来源，勿与发卡行入口重复计数。",url:urls.wechat,level:"lead"},
 {id:"unionpayapp-coupon",products:["unionpayapp"],kind:"支付优惠券",types:["shopping","dining"],name:"云闪付商户优惠券",terms:"银联用户协议确认优惠券是商户提供的折扣或抵扣凭证；条件和使用以具体商家及券面为准。不是所有云闪付用户自带贵宾厅资格。",action:"云闪付查看本地优惠和本人券包，核对支付卡及商户。",url:urls.unionpay,level:"lead"},
 {id:"douyin-local",products:["douyin"],kind:"团购与代金券",types:["dining","hotel","shopping"],name:"抖音团购券与本地生活订单",terms:"抖音生活服务包含电子券交易。已购团购、平台优惠券、商家会员需分别记录；注意门店、预约、节假日及有效期。",action:"在抖音团购相关订单与券详情页核对适用门店和预约条件。",url:urls.douyin,level:"lead"},
 {id:"shangou-account",products:["shangou"],kind:"外卖红包",types:["dining","shopping"],name:"淘宝闪购账户红包与优惠入口",terms:"官方站点确认自 2025 年 12 月饿了么品牌更名淘宝闪购；此来源只核实品牌关系，当前会员名、红包额度和使用门槛未核实。",action:"到实际使用的淘宝闪购入口核对个人红包，原饿了么记录保留旧名供识别；不要与淘宝／88VIP 来源红包重复计数。",url:urls.shangou,level:"lead"}
];
for(const r of newRules){const i=data.rules.findIndex(x=>x.id===r.id);const value={...r,checked};if(i<0)data.rules.push(value);else data.rules[i]=value;}
const profiles={
 jdplus:{title:"京东 PLUS",badge:"京",color:"#b63339",tint:"#fff0f0",hint:"购物与生活特权",major:[["商品专享立减","看商品标签与结算价"],["本期合作权益","到 PLUS 页查看；不默认含贵宾厅"]],url:urls.jd},
 taobao:{title:"淘宝大会员",badge:"淘",color:"#bc4c15",tint:"#fff0e6",hint:"等级权益",major:[["等级购物券","看当前会员等级与领取条件"],["飞猪会籍匹配","发布示例为黑钻直通 F5，先核对绑定"]],url:urls.taobao},
 "88vip":{title:"淘宝 88VIP",badge:"88",color:"#825a20",tint:"#fff5df",hint:"付费会员权益",major:[["会员购物优惠","购物、生活等版本按本人页面"],["旅行红包","飞猪红包先领再看品类和期限"]],url:urls.taobao},
 meituan:{title:"美团",badge:"美",color:"#896815",tint:"#fff5ce",hint:"吃饭与酒店",major:[["神券及会员优惠","按券种、商家和门槛"],["酒店礼遇","部分房型早餐、升级或延迟退房"]],url:urls.meituan},
 fliggy:{title:"飞猪",badge:"飞",color:"#9a6514",tint:"#fff4cd",hint:"高铁、飞机、酒店",major:[["高铁／机场贵宾厅","先看等级、余次、里程和本站能否兑换"],["接送机与酒店礼遇","看本期 F 等级、里程和兑换页"]],url:urls.fliggy},
 ctrip:{title:"携程",badge:"程",color:"#2164a2",tint:"#eaf3ff",hint:"旅行会员权益",major:[["贵宾厅等出行权益","查看中国版账户和订单，不套国际版次数"],["酒店积分兑换","指定酒店可兑早餐、升级、延迟退房等"]],url:"https://pages.ctrip.com/commerce/rewards/pointExplain/pointExplain.html"},
 didi:{title:"滴滴",badge:"滴",color:"#b16116",tint:"#fff1e2",hint:"打车券",major:[["会员与账户优惠券","看城市、车型和门槛"],["合作会员兑换","本期兑换与绑定按个人页面"]],url:"https://www.didiglobal.com/news/newsDetail?id=1070&type=news"},
 amap:{title:"高德",badge:"高",color:"#326ab0",tint:"#eaf1ff",hint:"打车与出行",major:[["打车券与活动","分清高德 App 和小程序使用渠道"],["会员类型","导航数字权益不等于打车优惠"]],url:urls.amap},
 alipay:{title:"支付宝",badge:"支",color:"#216bb0",tint:"#e6f4ff",hint:"会员积分与券包",major:[["积分兑换","先看自己的可兑换目录"],["红包与优惠券","以账户卡包和实际支付条件为准"]],url:urls.alipay},
 wechat:{title:"微信支付",badge:"微",color:"#26734c",tint:"#e7f7ee",hint:"支付优惠券",major:[["支付券／商家券","核对商户、银行卡与有效期"],["银行赠送的券","与发卡行来源合并，避免多算"]],url:urls.wechat},
 unionpayapp:{title:"云闪付",badge:"云",color:"#a43639",tint:"#fff0f0",hint:"银行卡支付优惠",major:[["商户折扣与抵扣券","核对地区、商家和支付卡"],["银行卡关联活动","领取不等于已使用，额度按券面"]],url:urls.unionpay},
 qunar:{title:"去哪儿",badge:"去",color:"#187b87",tint:"#e7f7fa",hint:"旅行券包",major:[["账户旅行券","按订单、领取与券面核对"],["出境机票活动","公开活动可参与不代表已经领到"]],url:"https://travelnews.qunar.com/activity/outbound-flight"},
 douyin:{title:"抖音",badge:"抖",color:"#38354e",tint:"#f0eef6",hint:"团购与生活服务",major:[["已购团购／代金券","看店铺、预约与有效期"],["平台券或商家会员","各自核对，不能当作通用会员"]],url:urls.douyin},
 shangou:{title:"淘宝闪购",badge:"闪",color:"#b55019",tint:"#fff0e4",hint:"原饿了么",major:[["账户红包和活动","在实际下单入口核对"],["会员联动","同一张红包不因入口不同算两份"]],url:urls.shangou},
 trip:{title:"Trip.com",badge:"T",color:"#2a5bba",tint:"#edf2ff",hint:"国际版旅行会员",major:[["Platinum 机场厅","本人平台订单、会员激活、余次和航站楼均需符合"],["与携程中国版分开","国际版规则不自动适用于国内账户"]],url:"https://www.trip.com/customer/loyalty/?curr=SAR&locale=en-us"}
};
data.platformProfiles=Object.fromEntries(Object.entries(profiles).map(([id,p])=>[id,{...p,checked}]));
const jdDetails=[
 {title:"商品专享立减",condition:"正式 PLUS 购买带专享立减标识的实物商品时享受对应优惠，以结算价为准。",url:urls.jd},
 {title:"自营免基础运费",condition:"适用自营商品；配送区域、附加费用及具体订单规则在京东结算页核对。",url:"https://wqs.jd.com/my/vipplus_rights.shtml"},
 {title:"自营退换货运费权益",condition:"符合自营售后范围的退换货按 PLUS 规则承担返回运费；取件、寄回方式和地区限制按售后页面。",url:"https://help.jd.com/user/issue/131-496.html"},
 {title:"专属客服",condition:"可从京东客服入口查看会员专属服务；实际渠道与验证要求按页面。",url:"https://wqs.jd.com/my/vipplus_service.shtml"},
 {title:"生活服务包／合作权益（按版本）",condition:"本期可兑换的生活或合作权益按本人 PLUS 版本与账户页面；不是所有会员固定赠送相同项目。",url:"https://help.jd.com/user/issue/965-4551.html"}
];
data.platformProfiles.jdplus={...data.platformProfiles.jdplus,checked:"2026-11-25",major:jdDetails.map(x=>[x.title,x.condition]),majorDetails:jdDetails};
data.productUpdates={...(data.productUpdates||{}),jdplus:"2026-11-25"};
data.platformChecked=checked;
data.notYet=data.notYet.filter(s=>!s.startsWith("生活平台"));
data.notYet.push("生活平台入口新增核查于 2026-11-23；只确认公开机制或入口，不代表已核实所有会员版本、个人券包及贵宾厅场馆。");
applyTravelScope(data);
applyTierBenefits(data);
writeFileSync(path,JSON.stringify(data,null,2)+"\n","utf8");
