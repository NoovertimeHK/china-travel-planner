import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {match, parseRoute, types, departureChoices} from "./matcher.mjs";
const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
const catalog=JSON.parse(read("catalog.json"));
const r=id=>catalog.rules.find(s=>s.id===id);
const rail={type:"rail",origin:"香港西九龙站",date:"2026-11-22",channel:"飞猪",seat:"一等"};
const flight={type:"flight",origin:"广州白云机场",date:"2027-01-10",channel:"去哪儿",international:"yes",booked:"no"};
test("完整载入卡与会员规则，所有出处都有 HTTPS，索引不用模板",()=>{
 assert.equal(new Set(catalog.rules.map(x=>x.id)).size,catalog.rules.length);
 for(const x of catalog.rules){
  assert.equal(new URL(x.url).protocol,"https:");
  assert(x.types.every(t=>Object.hasOwn(types,t)));
  assert(x.products.every(id=>catalog.products.some(([p])=>p===id)));
 }
 const out=read("index.html");
 assert(!/__RULES__|__ENGINE__|__APP__/.test(out));
 const embedded=JSON.parse(out.match(/<script id="rule-data" type="application\/json">(.*?)<\/script>/s)[1]);
 assert.deepEqual(embedded,catalog);
 new Function(out.match(/<script>(.*?)<\/script>/s)[1]);
});
test("西九龙出站权益只从出发站匹配，正确区分座席和公开名单",()=>{
 assert.equal(match(r("mtr-seat"),rail).key,"yes");
 assert.equal(match(r("mtr-seat"),{...rail,seat:"二等"}).key,"no");
 assert.equal(match(r("mtr-seat"),{...rail,origin:"广州南"}).key,"no");
 assert.equal(match(r("hkcomm-rail"),rail,"ready").key,"check");
 assert.equal(match(r("hkcomm-rail"),{...rail,origin:"广州南高铁站"},"ready").key,"yes");
 assert.equal(match(r("mtr-seat"),{...rail,seat:""}).key,"check");
});
test("公开规则不等于已领取；机场、订票渠道和账户状态各自筛选",()=>{
 const trip={...flight,channel:"Trip.com"};
 assert.equal(match(r("trip-air"),flight,"ready").key,"no");
 assert.equal(match(r("trip-air"),trip).key,"check");
 assert.equal(match(r("trip-air"),trip,"ready").key,"yes");
 assert.equal(match(r("trip-air"),trip,"empty").key,"no");
 assert.equal(match(r("fliggy-travel"),flight,"ready").key,"check");
 assert.equal(match(r("sc-cx"),{...flight,cathay:"no"},"ready").key,"no");
 assert.equal(match(r("sc-cx"),flight,"ready").key,"check");
 assert.equal(match(r("ccb-air"),flight,"ready").key,"no");
 assert.equal(match(r("hsbc-air"),rail),null);
});
test("去哪儿活动筛下单日，不以出行日或页面静态标签判断库存",()=>{
 const q=r("qunar-flight");
 assert.equal(match(q,flight,"","2026-12-31").key,"offer");
 assert.equal(match(q,flight,"","2027-01-01").key,"no");
 assert.equal(match(q,{...flight,booked:"yes"},"","2026-12-31").key,"no");
 assert.equal(match(q,{...flight,international:"no"},"","2026-12-31").key,"no");
 assert.equal(match(q,{...flight,channel:"携程"},"","2026-12-31").key,"check");
 assert.equal(match(q,{...flight,channel:"携程"},"","2027-01-01").key,"no");
});
test("同一工行卡能按 M 等级区分接送资格，不能假设每张卡有同样次数",()=>{
 const day={type:"transfer",origin:"广州白云机场",date:"2026-11-22"};
 assert.equal(match(r("icbc-car"),day,"ready","","").key,"check");
 assert.equal(match(r("icbc-car"),day,"ready","","M4").key,"no");
 assert.equal(match(r("icbc-car"),day,"ready","","M5").key,"yes");
 assert.equal(match(r("icbc-travel"),{...rail,date:"2026-03-01"},"ready","","M2").key,"check");
});
test("手填券的城市、渠道、有效期与账户确认要同时成立",()=>{
 const coupon={types:["ride"],manual:true,places:["广州"],channels:["滴滴"],start:"2026-11-17",end:"2026-11-25"};
 const at={type:"ride",origin:"广州",channel:"滴滴",date:"2026-11-25"};
 assert.equal(match(coupon,at).key,"check");
 assert.equal(match(coupon,at,"ready").key,"yes");
 assert.equal(match(coupon,{...at,date:"2026-11-26"},"ready").key,"no");
 assert.equal(match(coupon,{...at,origin:"深圳"},"ready").key,"no");
 assert.equal(match(coupon,{...at,channel:"高德"},"ready").key,"no");
});
test("中文行程可拆分，保留出发地、正确座席、订单渠道和无效日期待填",()=>{
 const legs=parseRoute("11月22日 香港西九龙坐高铁去广州南，优选一等座（飞猪）；2026-11-22 广州打车进城（滴滴）\n2026-11-24 广州白云机场起飞去上海（携程）\n2026-02-30 入住广州某酒店","2026");
 assert.deepEqual(legs.map(x=>[x.type,x.origin,x.date,x.channel,x.seat]),[
  ["rail","香港西九龙","2026-11-22","飞猪","优选一等"],["ride","广州","2026-11-22","滴滴",""],
  ["flight","广州白云机场","2026-11-24","携程",""],["hotel","广州某酒店","","",""]
 ]);
});
test("广州到贵阳的自然语言识别方向，城市需补问出发站；机场单独匹配",()=>{
 for(const text of ["坐高铁从广州到贵阳","我坐高铁从广州到贵阳","从广州到贵阳坐高铁","广州坐高铁去贵阳"]){
  const l=parseRoute(text)[0];assert.equal(l.type,"rail");assert.equal(l.origin,"广州");assert.equal(l.destination,"贵阳");
  assert.equal(match(r("hkcomm-rail"),{...l,date:"2026-11-23"},"ready").key,"check");
 }
 const f=parseRoute("我坐飞机从广州到贵阳")[0];
 assert.equal(f.type,"flight");assert.equal(f.origin,"广州");assert.equal(f.destination,"贵阳");
 assert.deepEqual(departureChoices("广州","flight"),["广州白云机场"]);
 assert(departureChoices("广州","rail").includes("广州南"));
 assert.equal(match(r("hkcomm-rail"),{type:"rail",origin:"广州南",date:"2026-11-23"},"ready").key,"yes");
 assert.equal(match(r("ccb-air"),{type:"rail",origin:"广州南",date:"2026-11-23"}),null);
});
