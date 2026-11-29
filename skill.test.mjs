import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,existsSync,cpSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {runRequest} from './skills/travel-perks/perks.mjs';
const date='2026-11-29';
const fixture=()=>{const dir=mkdtempSync(join(tmpdir(),'travel-perks-skill-'));const store=join(dir,'profile.json');return {dir,store,run:r=>runRequest({asOf:date,...r},{store})};};
const add=f=>f.run({action:'add',text:'淘宝88VIP、飞猪 F5、携程钻石'});
const balance=(f,extra={})=>f.run({action:'balance',ruleId:'fliggy-rail',remaining:7,unit:'次',pool:'F出行',end:'2027-03-31',checked:date,...extra});
const route={action:'match',route:'坐高铁从广州到贵阳',origin:'广州南',date:'2026-12-01',channel:'飞猪'};
const result=(r,id='fliggy-rail')=>r.result.legs[0].matches.find(m=>m.id===id);

test('只查询不建档，批量录入和再次读取能还原权益且不假造余额',()=>{
 const f=fixture();const preview=f.run({action:'lookup',text:'京东 Plus、飞猪 F5'});
 assert.equal(preview.result.members.length,2);assert.equal(existsSync(f.store),false);
 const first=add(f);assert.equal(first.result.members.length,3);assert.deepEqual(first.result.wallet.totals,{});
 const duplicate=add(f);assert.equal(duplicate.result.members.length,3);assert.equal(duplicate.version,first.version);
 const fresh=f.run({action:'overview'});assert.equal(fresh.result.members.find(m=>m.id==='fliggy').standardPool.standardAllowance,10);
 assert.equal(fresh.result.members.find(m=>m.id==='ctrip').benefits.find(b=>b.id==='rail').title.includes('2 次'),true);
});
test('未知、歧义名称与无效等级不部分保存或覆盖现有档案',()=>{
 const f=fixture();add(f);const before=readFileSync(f.store,'utf8');
 for(const r of [{action:'add',text:'飞猪 F4、从未存在的卡'},{action:'add',items:[{id:'fliggy',tier:'F9'}]},{action:'add',text:'中银'}])assert.throws(()=>f.run(r));
 assert.equal(readFileSync(f.store,'utf8'),before);
});
test('按已保存等级、出票渠道、活动期匹配，城市需选具体出发站',()=>{
 const f=fixture();add(f);
 assert.deepEqual(f.run({action:'match',route:'坐高铁从广州到贵阳',date:'2026-12-01'}).result.legs[0].departureChoices,['广州南','广州站','广州东','广州白云站']);
 assert.equal(result(f.run(route)).result.key,'check');
 assert.equal(result(f.run({...route,channel:'12306／港铁'})).result.key,'no');
 assert.equal(result(f.run({...route,date:'2027-04-01'})).result.key,'no');
 f.run({action:'add',text:'飞猪 F3'});assert.equal(result(f.run(route)).result.key,'no');
 assert(!f.run({action:'overview'}).result.members.find(m=>m.id==='fliggy').benefits.some(b=>b.id==='rail'));
});
test('共享池只统计一次，同池任何服务都能读取余额，余额不能代替订单确认',()=>{
 const f=fixture();add(f);balance(f);
 assert.equal(f.run({action:'overview'}).result.wallet.totals['platform:次'],7);
 const air=f.run({action:'match',legs:[{type:'flight',origin:'广州白云机场',date:'2026-12-01',channel:'飞猪'}]});
 assert.equal(result(air,'fliggy-air').remaining.value,7);
 assert.equal(result(air,'fliggy-air').result.key,'check');
 assert.equal(result(f.run({...route,confirmedRuleIds:['fliggy-rail']})).result.key,'yes');
 balance(f,{ruleId:'fliggy-air',pool:'另一入口',remaining:7});
 assert.equal(f.run({action:'overview'}).result.wallet.totals['platform:次'],7);
 balance(f,{ruleId:'fliggy-air',remaining:6});
 assert.equal(f.run({action:'overview'}).result.wallet.conflicts.length,1);
 assert.equal(result(f.run({...route,confirmedRuleIds:['fliggy-rail']})).result.key,'check');
});
test('旧快照、零余量、个人到期日不会被明确订单确认绕过',()=>{
 const f=fixture();add(f);balance(f,{checked:'2026-10-31'});
 assert.equal(result(f.run({...route,confirmedRuleIds:['fliggy-rail']})).result.key,'check');
 balance(f,{remaining:0});assert.equal(result(f.run({...route,confirmedRuleIds:['fliggy-rail']})).result.key,'no');
 balance(f,{end:'2026-11-30'});assert.equal(result(f.run(route)).result.key,'no');
});
test('实际使用扣共享池，重试幂等，不接受未来、超额或旧快照之前的事件',()=>{
 const f=fixture();add(f);balance(f);balance(f,{ruleId:'fliggy-air',pool:'另一入口'});
 const use={action:'use',ruleId:'fliggy-rail',amount:1,date,eventId:'test-use-1'};
 const a=f.run(use);assert.equal(a.result.overview.wallet.totals['platform:次'],6);
 const b=f.run(use);assert.equal(b.result.alreadyRecorded,true);assert.equal(b.version,a.version);
 const stored=JSON.parse(readFileSync(f.store,'utf8'));assert.equal(stored.state.wallet['fliggy-air'].remaining,6);
 for(const patch of [{amount:2},{eventId:'over',amount:99},{eventId:'future',date:'2026-12-01'},{eventId:'old',date:'2026-11-28'}])assert.throws(()=>f.run({...use,...patch}));
 assert.equal(JSON.parse(readFileSync(f.store,'utf8')).state.wallet['fliggy-rail'].remaining,6);
 const before=readFileSync(f.store,'utf8');f.run(route);assert.equal(readFileSync(f.store,'utf8'),before);
});
test('手动旅行券保留适用城市、渠道和到期日，拒绝购物条目',()=>{
 const f=fixture();f.run({action:'add-benefit',text:'平台 | 测试平台 | 接站券 | 接送 | 1 | 张 | 2026-12-31 | 测试接站券 | 2026-11-29 | 广州 | 滴滴 | 需预约'});
 assert.equal(f.run({action:'overview'}).result.wallet.totals['platform:张'],1);
 const x=f.run({action:'match',legs:[{type:'transfer',origin:'深圳',date:'2026-12-01',channel:'滴滴'}]});assert.equal(x.result.legs[0].matches[0].result.key,'no');
 assert.throws(()=>f.run({action:'add-benefit',text:'平台 | 测试 | 购物券 | 购物 | 1 | 张 | 2026-12-31 | 购物 | 2026-11-29'}));
});
test('导入导出兼容网页结构，损坏文件、锁占用和旧版本不覆盖档案',()=>{
 const f=fixture();add(f);balance(f);const backup=join(f.dir,'backup.json');writeFileSync(backup,JSON.stringify(f.run({action:'export'}).result));
 const g=fixture();g.run({action:'import',path:backup});assert.equal(g.run({action:'overview'}).result.wallet.totals['platform:次'],7);
 const before=readFileSync(g.store,'utf8');assert.throws(()=>g.run({action:'add',text:'京东 Plus',expectedVersion:0}));assert.equal(readFileSync(g.store,'utf8'),before);
 writeFileSync(g.store+'.lock','test');assert.throws(()=>g.run({action:'add',text:'京东 Plus'}),e=>e.code==='STORE_BUSY');assert.equal(readFileSync(g.store,'utf8'),before);
 const h=fixture();writeFileSync(h.store,'{broken');assert.throws(()=>h.run({action:'add',text:'飞猪 F5'}));assert.equal(readFileSync(h.store,'utf8'),'{broken');
});
test('独立安装副本无需源码仓库；安装器支持两个宿主且拒绝覆盖',()=>{
 const f=fixture();const installer=new URL('./install-skill.mjs',import.meta.url);
 for(const agent of ['codex','claude-code']){
  const dest=join(f.dir,agent);const installed=spawnSync(process.execPath,[installer.pathname.replace(/^\/(\w:)/,'$1'),'--agent',agent,'--dest',dest],{encoding:'utf8'});
  assert.equal(installed.status,0,installed.stderr);
  const folder=join(dest,'travel-perks');const req=join(f.dir,agent+'-request.json');writeFileSync(req,JSON.stringify({action:'add',text:'飞猪 F5、携程钻石',asOf:date}));
  const done=spawnSync(process.execPath,[join(folder,'perks.mjs'),'--request',req,'--store',join(f.dir,agent+'-profile.json')],{cwd:tmpdir(),encoding:'utf8'});
  assert.equal(done.status,0,done.stdout+done.stderr);assert.equal(JSON.parse(done.stdout).result.members.length,2);
  const again=spawnSync(process.execPath,[installer.pathname.replace(/^\/(\w:)/,'$1'),'--agent',agent,'--dest',dest],{encoding:'utf8'});assert.notEqual(again.status,0);assert(again.stderr.includes('未覆盖'));
 }
});
