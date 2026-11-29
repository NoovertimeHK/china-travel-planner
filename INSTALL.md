# 安装行程权益助手 Skill

## 运行条件

- 支持本地Agent Skills和脚本执行的Codex或Claude Code。
- Node.js 18或以上；在终端运行 `node --version` 检查。可从 https://nodejs.org/ 安装官方LTS版。
- 仓库读取权限。当前仓库私有；网页下载需要在GitHub登录，命令行下载需要已有的Git认证。

skill本身无需Python、网页后台、第三方Node包或额外API key。运行AI助手仍使用你自己的订阅或模型服务。普通聊天界面如果不能执行本机脚本，无法使用这份本地技能的账本功能。

## 方法一：下载后安装（推荐）

打开 https://github.com/NoovertimeHK/china-travel-planner ，点击 **Code → Download ZIP** 并解压。

在解压后的仓库目录打开终端，选择对应命令：

```bash
node install-skill.mjs --agent codex
```

或：

```bash
node install-skill.mjs --agent claude-code
```

成功输出包含 `ok:true` 与实际安装路径。默认路径：

| AI助手 | 默认技能目录 |
| --- | --- |
| Codex | 用户主目录的 `.agents/skills/travel-perks/` |
| Claude Code | 用户主目录的 `.claude/skills/travel-perks/` |

下一轮对话尝试 `$travel-perks`（Codex）或 `/travel-perks`（Claude Code）。没有识别时重启AI助手。桌面版若提供Skills列表，可在那里确认。

如环境要求不同的技能父目录，用 `--dest` 指定。例：先把下面路径换成你实际希望的父目录，再运行：

```text
node install-skill.mjs --agent codex --dest "技能安装父目录的绝对路径"
```

安装器会在父目录下创建 `travel-perks`，不会覆盖已有同名目录。受管理的电脑若限制写入，应使用管理员指定的技能位置。

## 方法二：通过 Skills CLI 安装

已有Git读取权限且Node.js至少22.20时，可以使用Vercel维护的Skills CLI：

```bash
npx skills add NoovertimeHK/china-travel-planner --skill travel-perks --agent codex --global
```

Claude Code：

```bash
npx skills add NoovertimeHK/china-travel-planner --skill travel-perks --agent claude-code --global
```

私有仓库无法匿名下载，未配置Git认证时使用方法一。此替代命令依赖第三方Skills CLI的当前版本；本仓库验证的是方法一的独立安装副本。

参考：[Skills CLI](https://github.com/vercel-labs/skills)、[支持的Agent与安装路径](https://github.com/vercel-labs/skills/blob/main/docs/agents.md)、[OpenAI技能说明](https://learn.chatgpt.com/docs/build-skills)、[Claude Code技能说明](https://code.claude.com/docs/en/skills)。

## 首次使用

```text
$travel-perks 我有淘宝88VIP、飞猪F5、携程钻石，请保存下来，先汇总我有哪些主要出行权益。
```

```text
明天从广州南坐高铁到贵阳，飞猪出票。帮我筛选这趟可能用得上的权益。
```

用户还没确认具体订单或服务点时，助手会列出待确认条件。它不会自动读取平台账户、领取或预订权益。更多示例在README；执行字段见 `skills/travel-perks/COMMANDS.md`。

## 保存、更新与卸载

个人记录默认在用户主目录 `.travel-perks/profile.json`，不在技能安装目录里。更换工作目录或重装技能不会自动清空这份档案。`TRAVEL_PERKS_HOME` 可指定个人档案父目录，或由助手在命令中使用 `--store` 指定单独档案。

更新前保留个人档案备份。方法一安装者先将旧技能目录改名留存，下载新版后重新运行安装器；确认可用后再自行处理旧副本。安装器不会自行覆盖。通过Skills CLI安装者可使用该CLI的更新功能。

卸载时删除对应安装目录的 `travel-perks` 技能文件夹即可；个人档案保留，需要时自行导出或删除。

网页与skill通过兼容的JSON备份迁移，不自动实时同步。请在覆盖恢复前保留原档；不要把个人档案放进GitHub仓库。
