# 中国旅行项目 / China Travel Planner

整理截至 2026-11-29 的三个方向：可在本机运行的行程权益助手、北疆公共交通攻略框架、首次来华落地第一天资料。仓库中的攻略仍是研究与产品草稿。

## 1. 行程权益助手

流程：**输入已有会员与信用卡 → 汇总主要出行权益 → 按行程筛选**。信用卡与网络平台分区录入，支持京东 PLUS、淘宝 88VIP、飞猪与携程等常用名称；聚焦贵宾厅、接送机、酒店和旅行券。

- 飞猪与携程按等级展示公开参考权益及次数，区分共享额度、标准额度和个人剩余。
- 本机 Python 后台保存档案与规则核查进度；用户页支持备份与恢复。
- 资料日期、适用条件与核查范围见卡片及 [使用说明](使用说明.md)。公开历史资料不等于当前账户一定享有，不把未核查资料写成保证。

### 启动

需要 Python 3。Windows 双击 `启动后台.cmd`；其他系统在此目录运行：

```sh
python server.py --open
```

默认本机地址为 <http://127.0.0.1:8765/>；端口被占用时程序会选择可用端口。规则后台为同地址的 `/admin`。关闭后台停止服务。初次运行自动创建本机 SQLite 数据库。

`index.html` 也可离线打开，离线模式使用浏览器存储；与本机后台的数据库是两个存储入口。仓库未包含已有个人数据库，换机请在原应用导出备份后自行恢复。

### 开发与检查

前端已构建；只有修改源码时才需要 Node.js 18 或以上，无第三方运行依赖。本次归档的 27 项 JavaScript 检查和 3 项 Python 后台测试通过。

```sh
npm run build
npm test
python -m unittest server_test.py
```

规则在 `catalog.json`，界面模板在 `simple-layout.html`。生成器脚本及分级权益维护模块均保留。后台只供本机验证，上传 GitHub 不等于部署多用户在线服务。

## 2. 北疆英文公共交通攻略

- [攻略框架 HTML](north-xinjiang-guide-framework.html)：保存到本机后用浏览器打开。
- [产品规格](north-xinjiang-product-spec.json)、[来源清单](north-xinjiang-framework-sources.json)。
- [市场研究 HTML](xinjiang-market-research.html)、[研究证据](xinjiang-market-evidence.json)。
- [验证方案 HTML](xinjiang-validation.html)、[验证证据](xinjiang-validation-evidence.json)、[竞品记录](xinjiang-competitors.json)。

已定范围：英语游客、夏秋旅游季；先做北疆小环线，再考虑大环线；城际优先火车、正规客运班车和景区接驳，允许少量正规拼车并列费用及替代方案，市内可打车。拟议测试价 **US$4.99**，不是已经验证的成交价。

须进一步落实具体班次、换乘、住宿门店对外籍证件的实际接待与登记、景点开放及边境通行要求。支付宝、滴滴和购票教学列入框架。Google My Maps 目前仅有参考点，链接见规格文件，尚非跑通的完整公共交通环线。

## 3. 第一次来中国：落地第一天（备选）

[英文口袋卡小样](china-first-day-pocket-card.html) 是通用来华小样。广州白云机场版保留为备选，尚未完成机场专用攻略或付费需求验证。后续任务见 [ROADMAP](ROADMAP.md)。

## 版本范围

本次仅整理旅行项目代码、公开资料研究及产品草稿；未纳入个人 SQLite 数据库、真实账户余额、聊天记录或 Carer App 参与者与交收资料。示例档案使用虚构数据。未授予开源许可，保留现有权利。
