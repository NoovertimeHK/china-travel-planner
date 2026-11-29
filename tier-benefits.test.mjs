import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildTierBenefits,applyTierBenefits} from "./tier-benefits.mjs";
import {allowanceText,travelSummary} from "./travel-scope.mjs";
import {match} from "./matcher.mjs";
import {summarizeWallet} from "./ledger.mjs";
const data=JSON.parse(readFileSync(new URL("catalog.json",import.meta.url),"utf8")),db=buildTierBenefits();
const r=id=>data.rules.find(x=>x.id===id);
test("飞猪六级、携程七级明确列出额度，采用定稿共用次数而非预告或不限次",()=>{
 assert.deepEqual(db.fliggy.pool.allowance,{F1:0,F2:0,F3:2,F4:4,F5:10,F6:14});
 assert.equal(db.fliggy.pool.end,"2027-03-31");
 assert.equal(db.ctrip.tiers.length,7);
 assert.deepEqual(db.ctrip.benefits.find(b=>b.id==="air").allowance,{普通:0,白银:0,黄金:0,铂金:0,钻石:1,金钻:4,黑钻:12});
 assert.equal(db.ctrip.benefits.find(b=>b.id==="rail").allowance.钻石,2);
 assert.equal(db.ctrip.benefits.find(b=>b.id==="security").allowance.黑钻,"unlimited");
 assert.equal(db.ctrip.benefits.find(b=>b.id==="car-upgrade").allowance.黑钻,null);
 assert(!allowanceText(null).includes("0"));
});
test("选定等级只显示本级权益，F3不误荐高铁厅；酒店等级赠送与积分兑换分开",()=>{
 const f3=travelSummary(data.platformProfiles.fliggy,[],"F3");
 assert(f3.some(x=>x.id==="air"));assert(!f3.some(x=>["rail","transfer7","rail-vip","airport-vip"].includes(x.id)));
 const diamond=travelSummary(data.platformProfiles.ctrip,[],"钻石");
 assert(diamond.some(x=>x.id==="air"&&x.title.includes("1 次")));
 assert(diamond.some(x=>x.id==="breakfast"&&x.title.includes("4 次")));
 assert(!diamond.some(x=>x.title.includes("积分兑换")));
 assert(data.platformProfiles.ctrip.tierBenefits.otherBenefits.some(x=>x.sourceIds.includes("cpoints")));
});
test("行程按等级、出票平台和F出行活动期筛选；确认具体订单后才能报可用",()=>{
 const rail={type:"rail",origin:"广州南",date:"2026-12-01",channel:"飞猪"};
 assert.equal(match(r("fliggy-rail"),rail,"","2026-11-29","F3").key,"no");
 const result=match(r("fliggy-rail"),rail,"","2026-11-29","F5");
 assert.equal(result.key,"check");assert(result.reason.includes("共用10次"));
 assert.equal(match(r("fliggy-rail"),{...rail,channel:"12306／港铁"},"","","F5").key,"no");
 assert.equal(match(r("fliggy-rail"),{...rail,date:"2027-04-01"},"","","F5").key,"no");
 assert.equal(match(r("fliggy-rail"),rail,"ready","","F5").key,"yes");
 assert.equal(match(r("ctrip-air"),{type:"flight",origin:"广州白云机场",date:rail.date,channel:"携程"},"","","黄金").key,"no");
});
test("标准额度不会自动充当剩余；飞猪不同服务登记同一余额只合计一次",()=>{
 const rules=[r("fliggy-air"),r("fliggy-rail")],date="2026-11-29";
 assert.deepEqual(summarizeWallet(rules,{},date,data.products).totals,{});
 const entry={status:"confirmed",remaining:7,unit:"次",pool:"本人余量",checked:date,end:"2027-03-31"};
 const saved={"fliggy-air":entry,"fliggy-rail":{...entry,pool:"另起了一个名字"}};
 assert.equal(summarizeWallet(rules,saved,date,data.products).totals["platform:次"],7);
 saved["fliggy-rail"]={...entry,remaining:6};
 assert.equal(summarizeWallet(rules,saved,date,data.products).conflicts.length,1);
});
test("重复生成保持相同规则，逐项来源可追溯，不把历史数据标成当日官方核验",()=>{
 const copy=structuredClone(data);applyTierBenefits(copy);const once=JSON.stringify(copy);applyTierBenefits(copy);assert.equal(JSON.stringify(copy),once);
 assert.equal(new Set(copy.rules.map(x=>x.id)).size,copy.rules.length);
 for(const g of [db.fliggy,db.ctrip])for(const b of g.benefits)for(const s of b.sourceIds)assert(db.sources[s]?.url.startsWith("https://"));
 assert(db.ctrip.evidenceNote.includes("2024"));assert(db.fliggy.evidenceNote.includes("非11月原App"));
});
