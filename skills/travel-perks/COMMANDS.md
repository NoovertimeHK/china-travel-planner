# 命令与数据

所有动作使用本目录的 `perks.mjs`，不依赖仓库根目录。需要 Node.js 18+。将JSON写入临时文件，然后运行 `node "实际技能目录/perks.mjs" --request "请求文件路径"`。可加 `--store "个人档案路径"` 隔离测试或选择不同档案。

成功时返回 `{ok:true, action, store, version, result}`；失败返回 `ok:false` 并以非零退出。写入失败或批量输入有误不会覆盖原档案。`expectedVersion` 可用上次读取的版本号防止基于旧档案写入；不符时先重新读取。

`asOf` 是核对基准日，省略时取设备本地日期。下列日期仅作固定示例，实际使用以用户所在地当天和实际出行日为准。

## 查看与录入

只预览，不保存：

```json
{"action":"lookup","text":"京东 Plus、淘宝88VIP、飞猪 F5、携程钻石","asOf":"2026-11-29"}
```

用户明确持有时保存：

```json
{"action":"add","text":"淘宝88VIP、飞猪 F5、携程钻石"}
```

未识别或多个版本会返回候选，整批不写入；等级未支持也不写入。已有会员去重，有新等级时更新。已经确认具体产品ID时可传 `items:[{"id":"fliggy","tier":"F5"}]` 代替text，不同时混用。

```json
{"action":"overview"}
```

`result.members` 包含平台/信用卡分区、具体等级、主要权益、标准配额、适用规则ID和来源。`result.wallet` 是本人已核实余量汇总。普通购物和客服不列入出行总览；识别京东PLUS不表示该会籍赠送高铁贵宾厅。

## 行程筛选

```json
{"action":"match","route":"坐高铁从广州到贵阳","date":"2026-12-01","asOf":"2026-11-29"}
```

`departureChoices` 给出具体出发站候选。用户补充广州南和飞猪出票后再查：

```json
{"action":"match","route":"坐高铁从广州到贵阳","origin":"广州南","date":"2026-12-01","channel":"飞猪","asOf":"2026-11-29"}
```

复杂或多段行程可用 `legs`，避免猜测自然语言：

```json
{"action":"match","asOf":"2026-11-29","legs":[{"type":"flight","origin":"广州白云机场","destination":"北京","date":"2026-12-01","channel":"携程"},{"type":"rail","origin":"北京南","destination":"上海虹桥","date":"2026-12-03","channel":"飞猪"}]}
```

类型：`rail/flight/ride/transfer/hotel`。可补 `seat`（二等/一等/优选一等/特等/商务/其他）、`booked`（yes/no）、`bookDate`、`international`（yes/no）、`cathay`（yes/no）。单段可用请求顶层同名字段，多段逐段填写。

`confirmedRuleIds:["fliggy-rail"]` 仅在用户明确确认本次服务的订单、激活、场馆和资格时使用。程序仍会检查日期、渠道、等级和有效个人余量。`matches[].result.key`：

| 值 | 含义 |
| --- | --- |
| yes | 符合已填条件；实际兑换仍以原平台为准 |
| check | 候选，按reason补条件或核对资料 |
| no | 与已录条件不符或余额不足 |
| offer | 可能适用的下单活动；库存及券期另查 |

`standardAllowance` 为公开标准额度，可能是数字、shared或unlimited；`remaining` 才是有效个人余量，null表示没有可用的核对快照。共用池在多段中重复出现不代表分配了多份余额。

## 记余量与已使用

规则ID从overview返回的rules取得。只有用户已核实余额才能登记：

```json
{"action":"balance","ruleId":"fliggy-rail","remaining":7,"unit":"次","pool":"我的F出行","end":"2027-03-31","checked":"2026-11-29","asOf":"2026-11-29"}
```

同一共享池若从不同服务重复登记，只汇总一次；两份数字、单位或日期不一致时暂停汇总。核对日早于当前月份时要求刷新，避免沿用过旧的余额快照；不会自动把年额度重置成剩余额度。

实际用掉一次后：

```json
{"action":"use","ruleId":"fliggy-rail","amount":1,"date":"2026-11-29","asOf":"2026-11-29","eventId":"rail-use-20261129-a"}
```

`eventId` 表示同一事件的固定唯一编号；重试同一事件不重复扣次。相同编号换成别的内容会拒绝。未来的使用、超额扣减、早于余额核对日的使用以及冲突/过期池都拒绝；同池条目一起更新。规划行程不会扣次。

## 补录个人出行券

格式与网页批量补录相同，竖线分列：

```json
{"action":"add-benefit","asOf":"2026-11-29","text":"平台 | 测试出行平台 | 接站券 | 接送 | 1 | 张 | 2026-12-31 | 测试接站券 | 2026-11-29 | 广州 | 滴滴 | 需预约，按券面服务范围"}
```

依次是分区（信用卡/平台）、来源、券名、类别、剩余整数、单位、到期日、池名、核对日、城市、渠道、条件。后3列可留空。仅接受出行类别；不填真实账号、卡号或登录凭据。

## 网页备份衔接

`{"action":"export"}` 的 `result` 是兼容网页的 `travel-perks-profile-v2` 备份。将整个result对象保存为用户指定的UTF-8 JSON文件，不保存外层ok/action/store包装。网页可从「更多录入方式与设置 → 恢复以前导出的档案」读取。

网页导出的文件可恢复到skill：

```json
{"action":"import","path":"网页备份JSON的实际绝对路径"}
```

import替换当前个人档案；用户明确要求恢复时再执行，先export保留原档。网页与skill不自动实时同步。网页不维护skill的使用事件编号，因此经过网页重新导出后，要使用新的事件编号，不重放旧使用请求。

## 保存与排错

默认 `.travel-perks/profile.json` 位于运行用户主目录，`TRAVEL_PERKS_HOME` 可指定其父目录，`--store` 可指定单独JSON文件。读操作不创建空档案；写入使用独占锁和原子替换。锁占用返回STORE_BUSY；先等正在运行的命令完成，不能为了重试直接删除别人的运行锁。损坏JSON拒绝加载并保留原文件。

规则随技能打包，版本更新由仓库维护者发布；不会自动抓取会员账户或更新平台条款。安装更新不会重置安装目录以外的个人档案。
