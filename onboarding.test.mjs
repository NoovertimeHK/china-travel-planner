import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {lookupMemberships,mergeMemberships} from "./onboarding.mjs";
import {isTravelRule,travelRules,travelSummary} from "./travel-scope.mjs";
import {runInNewContext} from "node:vm";
const data=JSON.parse(readFileSync(new URL("catalog.json",import.meta.url),"utf8"));
const lookup=value=>lookupMemberships(value,data.products,data.platformProfiles);
test("用户原话京东 Plus 及空格大小写和全角拼写均得到具体权益",()=>{
 for(const value of ["京东 Plus","京东PLUS","京东 plus 会员","我有京东 Plus","京东 ＰＬＵＳ","JD Plus"]){
  const result=lookup(value);
  assert.equal(result.length,1);assert.equal(result[0].matches.length,1,value);
  assert.equal(result[0].matches[0].id,"jdplus",value);
 }
 const profile=data.platformProfiles.jdplus;
 assert.equal(travelSummary(profile).length,0);
 assert(profile.travelNotice.includes("暂未核实"));
 assert(profile.major.some(([name])=>name.includes("退换货")),"原始资料保留供追溯");
});
test("淘宝88VIP、飞猪与携程别名均即时识别，等级不冒认",()=>{
 for(const [value,id,tier] of [["淘宝 88VIP会员","88vip",""],["88VIP会员","88vip",""],["飞猪F5会员","fliggy","F5"],["携程 钻石会员","ctrip","钻石"],["飞猪","fliggy",""],["携程","ctrip",""]]){
  const row=lookup(value)[0];assert.equal(row.matches.length,1,value);assert.equal(row.matches[0].id,id);assert.equal(row.matches[0].tier,tier);
 }
});
test("默认总览只渲染出行项目、历史机制标明、没核实的权益不冒充已拥有",()=>{
 const scope=readFileSync(new URL("travel-scope.mjs",import.meta.url),"utf8").replace(/^export /gm,"");
 const ui=readFileSync(new URL("onboarding-ui.js",import.meta.url),"utf8");
 const render=id=>runInNewContext(scope+"\n"+ui+'\nmembershipSummary(id,{preview:true})',{data,id,state:{tiers:{}},names:new Map(data.products.map(([id,,name])=>[id,name])),html:x=>String(x??""),options:()=>""});
 for(const id of ["88vip","fliggy","ctrip"]){
  const page=render(id);assert(page.includes("<li>"));assert(!/专属客服|商品专享立减|购物优惠/.test(page));
  assert(page.includes("资料来源"));
 }
 assert(render("88vip").includes("历史机制"));assert(render("fliggy").includes("2026-05"));
 assert(render("ctrip").includes("各等级次数对照"));assert(render("ctrip").includes("酒店免费早餐"));
 assert(render("jdplus").includes("暂未核实"));assert(!render("jdplus").includes("专属客服"));
 const rules=travelRules(data.rules);
 assert(!rules.some(r=>r.products.includes("jdplus")));
 assert(rules.some(r=>r.id==="ctrip-air"&&r.level==="reference"));
 assert(rules.some(r=>r.id==="taobao-link"));
 for(const rule of rules)assert(rule.types.every(t=>["rail","flight","ride","transfer","hotel"].includes(t)));
 const manual=[{id:"shopping",manual:true,types:["shopping"]},{id:"ride",manual:true,types:["ride"]}];
 assert.deepEqual(travelRules(manual).map(r=>r.id),["ride"]);assert.equal(manual.length,2,"隐藏不删除原记录");
 assert(!isTravelRule({scope:"archived",types:["flight"]}));
});
test("多会员输入保持完整名称与等级，未收录或歧义不冒认",()=>{
 const result=lookup("我有京东 Plus、88VIP，飞猪 F5；携程钻石");
 assert.deepEqual(result.map(r=>r.matches[0]?.id),["jdplus","88vip","fliggy","ctrip"]);
 assert.equal(result[2].matches[0].tier,"F5");assert.equal(result[3].matches[0].tier,"钻石");
 assert(lookup("广发")[0].matches.length>1);
 assert.equal(lookup("不存在的会员123")[0].matches.length,0);
 assert.equal(lookup("").length,0);
});
test("加入总览无需目的地，重复添加不增加一份且保留个人余量",()=>{
 const state={holdings:[],tiers:{},wallet:{"some-card":{remaining:2}},manual:[],routeText:"",legs:[]};
 const item=lookup("京东 Plus")[0].matches[0];
 const first=mergeMemberships(state,[item]),second=mergeMemberships(first,[item]);
 assert.deepEqual(second.holdings,["jdplus"]);assert.equal(second.routeText,"");assert.deepEqual(second.legs,[]);
 assert.deepEqual(second.wallet,state.wallet);assert.deepEqual(state.holdings,[]);
});
test("构建页面按录入、总览、行程排序，行程默认隐藏，有即时输入反馈",()=>{
 const page=readFileSync(new URL("index.html",import.meta.url),"utf8");
 const beforeScripts=page.slice(0,page.indexOf('<script id="rule-data"'));
 assert(beforeScripts.indexOf('id="membershipInput"')<beforeScripts.indexOf('id="majorBenefits"'));
 assert(beforeScripts.indexOf('id="majorBenefits"')<beforeScripts.indexOf('id="routeText"'));
 assert(beforeScripts.includes('id="journeyArea" hidden'));
 assert(beforeScripts.includes('id="membershipPreview"'));
 assert(!/__ONBOARDING__|__APP__/.test(page));
 const ui=readFileSync(new URL("onboarding-ui.js",import.meta.url),"utf8");
 assert(ui.includes('addEventListener("input"'));
 assert(ui.includes('addEventListener("compositionend"'));
 new Function(page.match(/<script>(.*?)<\/script>/s)[1]);
});
