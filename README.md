<h1 align="center">行程权益助手</h1>

<p align="center"><strong>你已有的出行权益，出发前一眼看清。</strong></p>

<p align="center">
把会员和信用卡放在一起，整理贵宾厅、接送用车、酒店礼遇和旅行券。<br>
先看自己有什么，再看这一趟能用什么。支持网页使用，也可安装为 AI skill。
</p>

<p align="center">
  <a href="#安装-skill">安装 Skill</a> ·
  <a href="#对话示例">对话示例</a> ·
  <a href="#网页使用">网页使用</a> ·
  <a href="#功能">功能</a> ·
  <a href="使用说明.md">使用文档</a> ·
  <a href="ROADMAP.md">路线图</a> ·
  <a href="https://github.com/NoovertimeHK/china-travel-planner/issues">反馈问题</a>
</p>

## 安装 Skill

适用于支持本地技能和脚本执行的 **Codex、Claude Code**。需要 **Node.js 18+**；skill 不需要启动 Python 后台，也不需要单独申请 API key。

使用 **Node.js 22.20+** 时，可通过 Skills CLI 直接安装，无需先下载仓库：

```bash
# Codex
npx skills add NoovertimeHK/china-travel-planner --skill travel-perks --agent codex --global

# Claude Code
npx skills add NoovertimeHK/china-travel-planner --skill travel-perks --agent claude-code --global
```

也可以下载后安装（Node.js 18+）：

1. 点击 **Code → Download ZIP**，下载并解压本仓库。
2. 在解压后的目录打开终端，按你的 AI 助手执行其中一条：

```bash
# Codex
node install-skill.mjs --agent codex

# Claude Code
node install-skill.mjs --agent claude-code
```

3. 安装成功后，在下一轮对话调用 `travel-perks`。若未出现，重启 AI 助手。

Codex 使用 `$travel-perks`，Claude Code 使用 `/travel-perks`。安装器只复制本仓库附带的技能文件，遇到同名已安装技能会停止，保留已有内容。

> 仓库公开，可直接访问和下载安装，无需 GitHub 账号或令牌。更新、卸载与其他安装方式见 [安装指南](INSTALL.md)。

## 对话示例

首次录入，在 Codex 中说：

```text
$travel-perks 我有淘宝88VIP、飞猪F5、携程钻石。请保存下来，先整理我的主要出行权益。
```

然后可以继续说：

```text
明天从广州南坐高铁到贵阳，飞猪买的票。看看我有哪些权益可能用得上，在哪里兑换，还差什么条件。
```

记录本人实际核对的余额：

```text
今天在飞猪核对过，F出行实际还剩7次，到期日是2027年3月31日，帮我更新。
```

实际使用以后再记账：

```text
今天实际用了一次飞猪高铁贵宾厅，帮我记下来。
```

在 Claude Code 中把首条的 `$travel-perks` 换成 `/travel-perks`。具体日期、等级和余量请换成你自己的信息。

助手会把主要权益、个人已核实剩余、适用条件、兑换路径和来源分开说明。行程筛选不扣次；明确记录已使用时才扣减，共享池只算一份。换次对话仍读取同一份本机档案。

## 为什么做这个

会员办了不少，真正出发时却想不起来：哪张卡能进贵宾厅？哪个会员有接送机？还有几次，在哪儿预约？

行程权益助手把分散的出行权益整理成一份个人总览。输入已有的会员和卡，先了解主要权益；确定目的地后，再筛选与行程相关的项目。

## 功能

| 功能 | 怎么用 |
| --- | --- |
| 统一录入 | 输入京东 PLUS、淘宝 88VIP、飞猪、携程等名称，也可以从平台与信用卡列表点选。 |
| 即时预览 | 输入名称即可查看主要出行权益，支持一次输入多个会员及等级。 |
| 权益总览 | 把贵宾厅、接送用车、酒店礼遇和旅行券集中展示，按来源查看。 |
| 等级与次数 | 对照飞猪、携程不同等级的公开参考权益，分清独立次数与共享额度。 |
| 行程筛选 | 输入「坐高铁从广州到贵阳」等行程，补充具体出发站后筛选相关权益。 |
| 余量管理 | 手动记录已核对的余额与有效期，同一共享池合并统计。 |
| 保存与备份 | 本机后台自动保存，支持导出、恢复个人档案。 |
| 规则维护 | 独立后台记录资料来源、核查状态和备注。 |
| AI skill | 在 Codex 或 Claude Code 中通过对话录入、查询、匹配和记账。 |

## 网页使用

网页和 skill 使用同一套规则及匹配逻辑；两边的个人档案通过 JSON 导入/导出迁移。

<details>
<summary>查看网页界面</summary>
<p><img src="preview.jpg" alt="行程权益助手：先添加会员，再汇总飞猪与携程的主要出行权益" width="860"></p>
</details>

### Windows

1. 下载仓库：点击 **Code → Download ZIP**，解压文件。
2. 安装好 Python 3 后，双击 **启动后台.cmd**。
3. 浏览器会自动打开助手，后台窗口保持开启即可。

### macOS / Linux

下载并解压仓库，在项目目录运行：

```bash
python3 server.py --open
```

默认地址为 [http://127.0.0.1:8765/](http://127.0.0.1:8765/)。端口被占用时，程序会自动选择可用端口并打开对应地址。

前端已随仓库构建好，首次使用无需安装 Node.js 或第三方 Python 包。

## 从已有权益到这趟行程

**① 添加已有会员和卡**

```text
淘宝88VIP、飞猪 F5、携程钻石
```

输入后先看权益预览，点击「加入我的权益」保存。信用卡与平台会员分别管理，不知道等级也可以先添加。

**② 看完整总览**

按会员查看主要项目及公开标准额度。实际余量可稍后根据原平台账户补记，共享次数只统计一份。

**③ 再说去哪儿**

点击「权益整理好了，看看去哪儿能用」，输入：

```text
坐高铁从广州到贵阳
```

按提示选择具体出发站，再查看相关权益及需要核对的条件。修改行程后，已有权益仍保留在总览中。

## 数据与规则

个人档案保存在本机；换设备时先在「保存与设置」导出备份，再到新设备的「更多录入方式与设置」恢复档案。直接打开 `index.html` 也可使用离线前端，数据保存在当前浏览器中；与本机后台的数据库分开。

权益规则保留来源和资料日期。标准额度与个人剩余分别展示；最终能否使用，还需要满足原平台的会员等级、订单、地点和预约条件。具体资料版本见应用内的「核查范围与资料版本」。

当前版本供个人在本机使用。更多操作见 [使用文档](使用说明.md)。

skill 的个人档案默认保存在 `~/.travel-perks/profile.json`，与安装目录分开。安装技能不会读取飞猪、携程的账号或券包；个人余量由你核对后录入。网页与 skill 不自动实时同步。

## 本地开发

修改前端需要 Node.js 18 或以上。项目使用原生 JavaScript、Python 标准库和 SQLite，无需安装第三方运行依赖。

```bash
npm run build
npm test
python3 -m unittest server_test.py
```

Windows 可将上面的 `python3` 换为 `python`。现有检查覆盖名称识别、等级筛选、行程条件、共享额度和本机数据保存。

| 文件 | 用途 |
| --- | --- |
| `simple-layout.html`、`simple-ui.js` | 用户界面与交互 |
| `catalog.json` | 平台、卡种与权益规则 |
| `matcher.mjs` | 行程解析与条件匹配 |
| `ledger.mjs` | 额度池与余量汇总 |
| `onboarding.mjs`、`onboarding-ui.js` | 名称识别与会员录入 |
| `tier-benefits.mjs` | 飞猪、携程的分级权益维护 |
| `server.py`、`admin.html` | 本机保存与规则核查后台 |
| `build.mjs` | 生成可独立打开的 `index.html` |
| `skills/travel-perks/` | 可独立安装的技能、执行入口和随附规则 |
| `build-skill.mjs` | 将网页规则和运行模块同步到技能包 |
| `install-skill.mjs` | 从已下载仓库安装到 Codex / Claude Code |

修改公共规则后运行 `npm run build`，会同时更新网页与skill随附的规则。skill执行入口和请求字段见 [命令文档](skills/travel-perks/COMMANDS.md)。

## 反馈

发现名称识别、权益条件或行程匹配问题，可以 [提交 Issue](https://github.com/NoovertimeHK/china-travel-planner/issues/new)，附上平台与等级、公开条款出处和复现步骤。后续计划见 [路线图](ROADMAP.md)。
