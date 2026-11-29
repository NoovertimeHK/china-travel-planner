import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {sectionOf,sectionForRule,summarizeWallet,parseProducts,parseBenefits} from "./ledger.mjs";
const data=JSON.parse(readFileSync(new URL("catalog.json",import.meta.url),"utf8"));
const date="2026-11-22";
const rule=(id,section="credit")=>({id,section,types:["flight"]});
const entry=(pool,remaining=3)=>({pool,remaining,unit:"次",end:"2026-12-31",checked:date,status:"confirmed"});
test("信用卡与平台独立，平台线索和跨平台会籍不充当本人余额",()=>{
 assert.equal(sectionOf("fliggy",data.products),"platform");
 assert.equal(sectionOf("hsbc",data.products),"credit");
 assert.equal(sectionForRule({manual:true},data.products),"platform");
 const result=summarizeWallet([{...rule("lead"),level:"lead"},{...rule("offer"),phase:"book"},rule("normal")],{},date,data.products);
 assert.equal(result.pools.length,0);assert.deepEqual(result.pending,["normal"]);
});
test("批量识别可去重合并，短卡名歧义须明确，跨分区不会误识别",()=>{
 const list=parseProducts("飞猪 | F5\n携程 | 钻石\n88VIP","platform",data.products);
 assert.deepEqual(list.map(x=>x.id),["fliggy","ctrip","88vip"]);
 assert.equal(list[0].tier,"F5");
 assert(parseProducts("广发","credit",data.products)[0].error.includes("多个版本"));
 assert(parseProducts("飞猪","credit",data.products)[0].error);
 assert.equal(parseProducts("EveryMile","credit",data.products)[0].id,"hsbc");
});
test("同池不同入口合并，金额不代替次数，不同单位不混加",()=>{
 const result=summarizeWallet([rule("a"),rule("b","platform"),rule("c","platform")],
  {a:entry("卡送PP"),b:entry("卡送PP"),c:{...entry("打车券",2),unit:"张"}},date,data.products);
 assert.equal(result.pools.length,2);
 assert.deepEqual(result.totals,{"shared:次":3,"platform:张":2});
});
test("同池数量、期限、单位或核对日冲突不累计，旧快照也不计入本月",()=>{
 const rs=[rule("a"),rule("b")];
 for(const changes of [{remaining:4},{end:"2027-01-01"},{unit:"张"},{checked:"2026-11-21"}]){
  const s=summarizeWallet(rs,{a:entry("共享"),b:{...entry("共享"),...changes}},date,data.products);
  assert.equal(s.conflicts.length,1);assert.deepEqual(s.totals,{});
 }
 const s=summarizeWallet([rule("a"),rule("b"),rule("c"),rule("d")],{
  a:{...entry("a"),checked:"2026-10-31"},b:{...entry("b"),end:"2026-11-21"},
  c:{...entry("c"),status:"empty"},d:entry("")},date,data.products);
 assert.deepEqual(s.pending,["a","d"]);assert.deepEqual(s.expired,["b"]);assert.deepEqual(s.unavailable,["c"]);
});
test("本人录入不覆盖条款有效期，开始期以前不计入余额",()=>{
 const result=summarizeWallet([{...rule("a"),start:"2026-12-01"}],{a:entry("a")},date,data.products);
 assert.equal(result.pools.length,0);
 const ended=summarizeWallet([{...rule("a"),end:"2026-10-31"}],{a:entry("a")},date,data.products);
 assert.deepEqual(ended.expired,["a"]);
});
test("批量具体权益保留条件、渠道和地点，非法数量或日期退回检查",()=>{
 const raw="平台 | 滴滴 | 快车券 | 打车 | 2 | 张 | 2026-12-31 | 本人快车券 | 2026-11-22 | 广州 | 滴滴 | 满40元";
 const row=parseBenefits(raw)[0];assert.equal(row.error,"");assert.equal(row.city,"广州");assert.equal(row.type,"ride");assert.equal(row.terms,"满40元");
 assert(parseBenefits(raw.replace("| 2 |","| -2 |"))[0].error);
 assert(parseBenefits(raw.replace("2026-12-31","2026-02-30"))[0].error);
 assert(parseBenefits(raw.replace("平台 |","未知 |"))[0].error);
});
test("前台与后台脚本可以解析，构建产物包含批量和分区入口",()=>{
 const output=readFileSync(new URL("index.html",import.meta.url),"utf8");
 assert(output.includes("bulkCredit"));assert(output.includes("bulkPlatform"));assert(!output.includes("__LEDGER__"));
 new Function(output.match(/<script>(.*?)<\/script>/s)[1]);
 const admin=readFileSync(new URL("admin.html",import.meta.url),"utf8");
 new Function(admin.match(/<script>(.*?)<\/script>/s)[1]);
});
test("常见平台有独立来源和主要权益，京东购物不自动变成高铁贵宾厅",()=>{
 for(const id of ["jdplus","taobao","88vip","meituan","amap","alipay","wechat","unionpayapp","douyin","shangou"]){
  assert(data.products.some(p=>p[0]===id));assert(data.platformProfiles[id].major.length);
  assert.equal(new URL(data.platformProfiles[id].url).protocol,"https:");
 }
 assert.equal(parseProducts("京东PLUS\n美团\n饿了么","platform",data.products).map(x=>x.id).join(","),"jdplus,meituan,shangou");
 assert(data.rules.filter(r=>r.products.includes("jdplus")).every(r=>!r.types.includes("rail")&&!r.types.includes("flight")));
 assert(!data.rules.some(r=>r.products.includes("amap")&&r.types.includes("rail")));
});
