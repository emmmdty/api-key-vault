# API Key Vault

![CI](https://github.com/emmmdty/api-key-vault/actions/workflows/ci.yml/badge.svg)

[简体中文](README.md) | [English](README.en.md)

一个轻便、干净的 **Windows 本地 API Key 保险库**。所有记录都加密保存在你自己的电脑里，平时不联网、不上传、不需要账号。解锁保险库时会自动检查一次密钥连接；除此之外，只有主动点击“检查连接 / 检查全部密钥”时，才会用当前 Key 向对应服务商的官方接口发送只读请求。最终产物是单个带版本号的 `APIKeyVault-<版本号>.exe`，双击即用，不需要安装 Python。

![主界面](docs/screenshot-main.png)

![登录界面](docs/screenshot-auth.png)

## 开始使用

1. 在 [Releases](https://github.com/emmmdty/api-key-vault/releases) 下载最新版 `APIKeyVault-<版本号>.exe`，双击运行。从源码构建时运行 `build_exe.bat`，启动生成的 `dist\APIKeyVault-<版本号>.exe`（同目录的 `dist\APIKeyVault.exe` 是同内容副本，方便本地启动）。
2. 第一次打开时设置一个主密码，然后添加你的第一条 API Key。
3. 以后每次打开，输入主密码解锁即可。

系统要求：Windows 10 / 11（64 位），以及 **Microsoft Edge WebView2 Runtime**。Windows 11 默认自带；Windows 10 一般也有；如果程序提示缺少 WebView2，可从 [微软官网](https://developer.microsoft.com/microsoft-edge/webview2/) 安装 Evergreen Runtime。

> 这是自己给自己用的工具，EXE 没有购买代码签名证书。首次运行时 Windows SmartScreen 可能提示“未知发布者”，点击“更多信息 → 仍要运行”即可。发给朋友时也会看到这个提示，这是正常的。

## 数据在哪里

默认位置：

```
%APPDATA%\ApiKeyVault\vault.bin
```

在资源管理器地址栏输入 `%APPDATA%\ApiKeyVault` 就能直接打开。旁边还有自动备份 `vault.bin.bak`（每次保存前的上一版）。

你不需要记路径，程序内有三个入口：

- 主界面右上角 `⋯ → 存储与备份…`
- 主界面左下角 `存储与备份`
- 登录界面卡片底部 `存储位置`

“存储与备份”里可以看到完整路径、复制路径、打开文件夹、导出备份、删除本地数据。

### 删除数据

在“存储与备份”中点击 **删除本地数据**，输入“删除”两个字确认：

- 删除 `vault.bin`
- 删除 `vault.bin.bak`
- 清除内存中的密钥和剪贴板
- 回到“创建保险库”界面

删除后无法恢复，请提前备份。**删除 EXE 本身不会删除数据**；如果要彻底清理，请先在程序里删除数据，或者手动删除 `%APPDATA%\ApiKeyVault` 文件夹。

## 分享给别人

分享时**只需要发送 `APIKeyVault-<版本号>.exe` 这一个文件**。

- 程序不会把 `vault.bin` 打进 EXE；每个人第一次打开都是全新的空保险库。
- 每个人设置自己的主密码，数据保存在各自电脑的 `%APPDATA%\ApiKeyVault`。
- 同一个保险库同时只允许一个实例运行，避免两个窗口互相覆盖。
- 接收方不需要 Python，只需要 Windows 和 WebView2 Runtime。

## 功能

- 纸白与松绿的桌面界面：全窗口布局、统一图标与轻量动效，不使用重渐变和装饰性动效
- 搜索名称、服务、用户名、网址、标签和备注
- 标签筛选
- 新增、编辑、删除记录
- **内置常见大模型服务商与套餐模板**：区分 Token Plan / Coding Plan 等套餐 Key 和按量付费，覆盖 OpenCode Go、MiniMax M Plan、智谱 GLM Coding Plan、Kimi Code、通义千问 Token Plan、百度千帆 Token Plan、火山方舟 Coding Plan、腾讯云 Token Plan、讯飞 Astron、阶跃 Step Plan、OpenAI、Anthropic、Gemini 等国内外平台
- **自定义服务商**：服务商下拉框里有「＋ 新建自定义服务商」，可手动填写名称、服务、密钥页面和 Base URL；勾选「保存为模板」后，下次可以直接从下拉框选择（模板只存在本机，不包含密钥）
- 模板会按所选套餐自动填写名称、服务、密钥页面、**OpenAI / Anthropic 两个 Base URL**、套餐备注和基础标签（**国内/国外** + **订阅/按量**）；其余标签由你自己命名（例如 工作、客户A、测试）。MiniMax / 智谱 / Kimi / 通义 / 阶跃等同时区分国内站与国际站
- **两个 Base URL 分开保存**：详情页分别显示 OpenAI 兼容和 Anthropic 兼容地址，各自可复制
- **密钥页面一键打开**：编辑时点网址右侧的外链按钮，详情页点网址即可用系统浏览器打开
- **新增时可保存并检查**：编辑窗口底部有「保存并检查」，会先保存记录，再验证 Key 和接口地址；检查失败或网络异常也不会丢失已填写的内容
- **连接检查**：单条记录可检查 Key 是否有效；OpenCode Go、DeepSeek、Kimi、MiniMax、智谱 Coding Plan、阶跃 StepFun、OpenRouter 等还能查询余额或套餐额度
- **详情页显示上次检查**：显示最近一次检查的状态和额度/余额；额度块标出「额度更新于」的查询时间，对返回重置时间的窗口（OpenCode Go 5 小时 / 周 / 月、Kimi Code、MiniMax M Plan、GLM Coding Plan、OpenRouter 预算）同时显示「重置于 … · 还剩 …」并每 30 秒刷新倒计时，到点后提示重新检查。页脚的「更新」会随编辑和检查刷新
- **默认窗口居中**：启动时按主屏工作区（避开任务栏）居中打开
- **列表宽度可拖拽**：左侧密钥列表和详情之间可拖动调宽，双击复位，宽度记在本机
- **解锁时自动检查**：每次打开保险库都会在后台检查一次所有 API Key。全部正常时不弹提示，只在列表左侧显示绿点；出现失效、余额不足、限流或网络异常时才弹出提示。
- **一键检查 / 一键移除失效 Key**：批量检查所有记录，只把服务商明确返回 401 / 403 的 Key 标记为失效；余额不足或限流不会误删
- **隐私模式 / 隐私别名**：一键只显示别名，隐藏服务商、密钥预览、账号、密钥页面、API 地址、标签和备注；别名可手动设置，所有内容仍保存在加密保险库中
- **批量导入**：从文本一次导入多条 API Key
- **密钥只显示首尾**，中间固定掩码；点击掩码或复制按钮复制完整值
- 列表行悬停时也有快捷复制按钮
- **复制后 30 秒自动清除剪贴板**（如果期间没有复制别的内容）
- **空闲 5 分钟自动锁定**，也可以 `Ctrl+L` 手动锁定
- 修改主密码时整个保险库使用新密码重新加密
- 保存时自动保留上一版 `vault.bin.bak`
- 数据位置可见，可打开文件夹、复制路径、另存备份、彻底删除

> 界面不会显示完整密钥。完整值仍以密文形式保存在保险库中，通过“复制”进入剪贴板；编辑记录时也不会回填旧密钥，避免密钥出现在输入框或屏幕上。

> **服务商模板**按 2026-12 的官方文档整理，覆盖 MiniMax M Plan（国内 / 国际）、GLM Coding Plan（国内 / 国际）、Kimi Code（国内 / 国际）、通义 Token Plan、百度 Token Plan、火山方舟 Coding Plan、腾讯云 Token Plan、讯飞 Astron Coding Plan、阶跃 Step Plan（国内 / 国际）等。模板只保存名称、密钥页面、API Base URL 和套餐备注，不写死价格和额度；各家的套餐名称、价格和域名会调整，下单或接入前请以官网为准。

### 连接检查支持情况

单条记录详情页有 **检查连接** 按钮，右上角有 **检查全部密钥**。解锁保险库时会自动进行一次后台检查。检查只使用当前记录的 Key，向服务商官方接口发送只读请求；全部正常时不会弹出提示，只在列表左侧显示绿点。

| 能力 | 支持的服务商 |
| --- | --- |
| 验证 Key 是否有效 | OpenAI、Anthropic、Gemini、xAI、Mistral、Cohere、Groq、OpenRouter、Together、DeepSeek、Kimi、MiniMax、智谱 GLM、通义千问、百度千帆、火山方舟、腾讯云、讯飞星辰、阶跃星辰、硅基流动、商汤、百川、Azure OpenAI 等 |
| 查询余额 / 套餐额度 | OpenCode Go（5 小时 / 周 / 月窗口）、DeepSeek（余额）、Kimi 开放平台（余额）、Kimi Code（5 小时 / 周窗口）、MiniMax M Plan（5 小时 / 周窗口）、MiniMax 按量（余额）、智谱 Coding Plan（5 小时 / 周窗口）、阶跃星辰（账户余额）、OpenRouter（Key 额度 / 已用） |
| 额度重置时间 | OpenCode Go（`rolling` / `weekly` / `monthly` 各自的重置时间，其中 `monthly` 的重置时间就是月订阅周期的重置/到期时间）、Kimi Code、MiniMax M Plan、智谱 Coding Plan、OpenRouter（预算重置时间）；纯余额接口没有重置时间 |
| 无免费鉴权接口 | Perplexity 需要发一次最小请求才能验证，默认不自动检查 |

> 订阅本身更长的付费周期（例如 OpenCode Go 的 3 / 6 / 12 个月总期限）没有公开的 Key 查询接口，只能以月额度重置时间作为本期到期参考；实际续费/到期日以服务商控制台 Billing 为准。

> 阿里云百炼 Token Plan、百度 Token Plan、腾讯 Token Plan 等套餐额度目前没有仅凭 `sk-sp-` Key 就能读取的公开接口（阿里云需要 AccessKey 签名），因此这些平台目前只能验证 Key 是否有效，不能查询剩余额度。余额不足、限流和网络错误不会被当作“失效 Key”，避免误删。

### 只管理带 Key 的记录

本工具不管理 ChatGPT、Claude、Gemini 等按账号登录的订阅，也不会要求登录或导入 OAuth Token。所有记录都按 API Key 管理；按量付费 Key 和 Token Plan / Coding Plan 等套餐 Key 可以正常保存和检查。

![批量导入](docs/screenshot-import.png)

### 快捷键

| 快捷键 | 功能 |
| --- | --- |
| `Ctrl+N` | 新增记录 |
| `Ctrl+I` | 批量导入 |
| `Ctrl+F` | 搜索 |
| `Ctrl+E` | 编辑当前记录 |
| `Ctrl+C` | 列表/详情聚焦时复制所选密钥 |
| `Ctrl+L` | 立即锁定 |
| `↑` / `↓` | 切换记录 |
| `Ctrl+Enter` | 在编辑窗口中保存 |
| `Esc` | 关闭弹窗 / 清空搜索 |

## 批量导入格式

打开右上角 **导入**（或 `Ctrl+I`），把多行文本粘贴进去。每一行是：

```
名称 + 分隔符 + API Key
```

例如：

```
OpenAI: sk-proj-xxxxxxxx
GitHub - ghp_xxxxxxxx
Anthropic。sk-ant-xxxxxxxx
Cloudflare|cf_xxxxxxxx
SomeName	key-xxxxxxxx
```

支持的分隔符：冒号（`:` / `：`）、破折号（`-` / `—` / `–`）、句号（`.` / `。`）、竖线（`|`）、制表符、分号、等号。以 `#` 开头的行会被忽略；一次最多导入 500 条。

粘贴后会先在本地解析并显示预览，密钥以首尾掩码显示。无法识别的行会标出行号并跳过，不影响其它行导入。

## 备份与恢复

**推荐方式**：`存储与备份 → 导出备份`，选择一个位置保存加密的备份文件。

也可以直接复制 `vault.bin`。恢复时：

1. 关闭程序。
2. 把备份文件放回 `%APPDATA%\ApiKeyVault\vault.bin`。
3. 用创建该备份时的主密码解锁。

自动备份 `vault.bin.bak` 是上一次保存前的版本；如果主文件损坏，可以尝试把 `.bak` 改名为 `vault.bin`。主密码无法找回，没有后门。

## 安全设计

- **AES-256-GCM** 认证加密，整个记录列表一次性加密。
- 主密码通过 **scrypt**（N=32768, r=8, p=1，随机盐）派生 256 位密钥；主密码本身不落盘。
- 每次保存使用新的随机 nonce；写入采用临时文件 + 原子替换，并保留上一版备份。
- 解锁后的密钥和记录只存在内存中；锁定或关闭窗口时丢弃。
- 界面只显示密钥首尾，完整值不会显示；编辑时也不会回填，避免肩窥和误保存。
- **隐私模式**：只显示别名，隐藏服务商、密钥预览、账号、密钥页面、API 地址、标签和备注；隐私模式是显示层保护，别名和所有字段仍然保存在加密的 `vault.bin` 里。
- 隐私模式不能改变 Key 本身的格式。如果对方已经拿到完整 Key，仍可能根据 `sk-ant-`、`sk-proj-`、`gsk_` 等前缀猜测平台，这是服务商签发格式决定的；应用能控制的是不主动显示名称、网址和用途。
- 复制后 30 秒自动清理剪贴板；密码输入框默认遮罩。
- 应用没有遥测，也不会在后台同步数据。只有解锁保险库时自动检查一次密钥连接，或你主动点击“检查连接 / 检查全部密钥”时，后端才会用当前 Key 向该服务商的官方接口发送只读请求；检查不会上传保险库文件，也不会把 Key 写入日志。
- 自定义服务商模板保存在本机 localStorage，只包含名称、服务和 Base URL，不包含 Key；真正的记录仍然保存在加密的 `vault.bin` 中。
- 没有云端同步、没有账号、没有遥测。

### 这个方案防不住什么

它保护的是“文件被拷走 / 电脑丢失后被离线翻看”的场景。它不能防御已经控制你当前 Windows 会话的恶意软件、键盘记录器或截屏工具，也不能替代系统登录密码、BitLocker 或 Windows Hello。

## 从源码运行 / 自己构建

需要 Python 3.10+：

```bat
setup.bat        :: 创建 .venv、安装依赖、运行加密自检
run.bat          :: 从源码启动
build_exe.bat    :: 用 PyInstaller 打包 dist\APIKeyVault-<版本号>.exe（同时保留 dist\APIKeyVault.exe）
```

版本号来自 `vault_core.py` 的 `APP_VERSION`，`version_info.txt` 和 `webui/app.js` 里的默认值要保持一致。推送 `v<版本号>` 标签后，GitHub Actions 会运行自检和回归测试、构建 EXE，并自动创建 Release 上传 `APIKeyVault-<版本号>.exe`；标签名和 `APP_VERSION` 不一致时 CI 会失败。

开发目录结构：

```
vault_core.py      加密、数据模型、本地存储（无 GUI，可直接自检）
vault_web.py       WebView 桌面入口 + 前端 API + Windows 剪贴板
webui/             index.html / styles.css / app.js
tests/             额度解析 / 标签规则 / 居中计算 / 前端额度块回归测试
.github/workflows/ci.yml  GitHub Actions：自检、测试、构建带版本号 EXE、tag 自动发布 Release
assets/app.ico     应用图标
requirements.txt   运行时依赖
requirements-dev.txt  构建依赖
version_info.txt   EXE 文件属性
README.md          中文说明
README.en.md       英文说明
```

核心自检与测试（不启动界面）：

```bat
.venv\Scripts\python.exe vault_core.py
.venv\Scripts\python.exe -m unittest discover -s tests -v
node tests\test_quota_ui.js
```

如果想使用自定义数据位置（例如放在 U 盘），可以：

```bat
APIKeyVault-<版本号>.exe --vault D:\Backup\my-vault.bin
```

不建议把 `vault.bin` 和 EXE 放在同一个文件夹里分享；默认的 `%APPDATA%` 位置更适合“程序归程序、数据归数据”。

## 常见问题

**忘记主密码怎么办？**
无法恢复。打开登录页的“存储位置”，可以删除本地保险库重新开始。密码提示只是提示，不参与解密。

**怎么查看完整的 API Key？**
设计上不提供全文显示。点击详情里的掩码，或点“复制”按钮，会复制完整值到剪贴板；30 秒后自动清除。这样即使有人从旁边看屏幕，也看不到完整密钥。

**怎么替换或清除已有的 API Key？**
打开“编辑”，把新密钥粘贴到密钥框保存即可替换。留空会保持原密钥不变；勾选“清除现有密钥”可以删除它。

**第一次打开为什么要等几秒？**
单文件 EXE 启动时需要解压内置的运行库并初始化 WebView2，通常会看到几秒钟的启动画面。这是正常的，不是卡死。

**把 EXE 移到别的文件夹，数据还在吗？**
在。数据固定保存在 `%APPDATA%\ApiKeyVault`，与 EXE 的位置无关。换电脑时需要把 `vault.bin` 一起带走。

**双击后没有窗口 / 白屏？**
先确认 WebView2 Runtime 已安装。也可以从源码运行 `.venv\Scripts\python.exe vault_web.py` 查看错误信息。程序出错时会在 `%APPDATA%\ApiKeyVault\vault_error.log` 写日志。

**会不会同步到云？**
不会。程序没有云端账号，默认不主动联网。只有解锁保险库时的自动检查，或点击“检查连接 / 检查全部密钥”时，才会向对应服务商发送只读请求；点击网址时交给系统默认浏览器打开。`vault.bin` 本身是加密的，网盘同步是你自己的选择。

**可以多人共用一个保险库吗？**
设计目标是单人使用。同一个 EXE + 同一个 `vault.bin` 可以分享主密码后一起用，但不建议同时打开多个实例；程序已经限制了同一数据文件的单实例运行。

**为什么 EXE 这么大？**
单文件 EXE 内包含 Python 运行时、WebView2 绑定和加密库，约 17 MB。没有额外的安装器或后台服务。
