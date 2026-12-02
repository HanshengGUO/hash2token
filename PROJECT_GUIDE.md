# Hash2Token (H2T) 项目全解与二次开发手册

> **适用对象**：项目组成员及后续维护开发者  
> **项目路径**：WSL Ubuntu `/home/guo_h/hash2token`（Windows 侧对应 `\\wsl.localhost\Ubuntu-26.04\home\guo_h\hash2token`）  
> **关联文档**：Phase 1 白皮书与中文讲解文档位于 Windows 目录 `C:\Users\guo_h\Documents\Hash2Token\`

---

## 1. 我们在做什么？（业务定位与核心逻辑）

**Hash2Token (H2T)** 是一个部署在 **Base（Ethereum L2）** 上的**统一算力与开源大模型 Token 交易所（Unified Trade-or-Deliver Compute & Open-Model Token Exchange）**。

### 1.1 解决什么痛点？
目前 AI 算力和大模型推理市场存在严重割裂：
1. **价格极度离散**：同一款开源模型在不同 API 供应商处的价格可相差数倍至数十倍（以阿里巴巴 Qwen3.8-27B 为例，不同渠道输入价差达 28.3×、输出价差达 3.56×）；同规格物理 GPU（A100/H100/H200）在各大云厂商间的价格同样离散 3–4 倍以上。
2. **Web2 聚合网关抽成高**：传统 API 聚合平台叠加信用卡支付渠道费（约 5.5%）且采用静态加价，缺乏真实市场价格发现。
3. **算力持有者收益不稳定**：中小机房/闲置 GPU 裸租价格内卷（如 A100 裸租约 `$1.26/hr`），缺乏像比特币挖矿那样一键接入、自动切高收益任务的标准化变现管道。

### 1.2 核心产品架构（1 个共享订单簿 + 3 条交互通道）
- **通道 1：Unified Trade-or-Deliver CLOB（统一交易/交割中央限价订单簿）**
  - 交易标的是标准化 ERC-20 算力/Token 凭证，接入 5 款 2026 下半年最新主流开源模型（`QWEN3.8-1M` Alibaba Qwen3.8 27B、`DS-V4.1-1M` DeepSeek V4.1 Flash、`GLM-5.3-1M` Z.ai GLM 5.3、`KIMI-K3.1-1M` MoonshotAI Kimi K3.1 Pro、`MINIMAX-M3.1-1M` MiniMax M3.1 Flash）与 3 类物理 GPU（`H200-HR`、`H100-HR`、`A100-HR`），定价与价差区间直接锚定 2026 年 11 月 OpenRouter 实时多供应商行情，支持 **Spot（现货）** 及 **30D / 90D 远期**。
  - **关键机制**：买家可以在同一本订单簿上选择 **Hold receipt（买入凭证持有，未来随时二次转卖回 USDC，不消耗任何 GPU）**，也可以随时 **Redeem（销毁凭证换取 1:1 物理 API 推理额度或 GPU 容器租约）**。交易需求与真实消费需求共享流动性深度。
- **通道 2：Direct Auto-Taker API & HTTP `x402`（零订单簿直购快车道）**
  - 面向不想碰订单簿的开发者与自主 AI Agent。用 1 行 OpenAI 兼容 API 或 Base `x402` 协议发起调用，后台在 `<50ms` 内自动扫走 CLOB 最优卖单并完成核销路由，手续费仅 `0.40%`（`$H2T` 质押者 `0.15%`）。
- **通道 3：Institutional OTC / RFQ Block Desk（机构大宗询价台）**
  - 面向大模型实验室与企业大客户，直接向 **Managed GPU Vaults** 询价成交零滑点大宗单，支持 **Base Denim B20 KYC Pool** 与 **ZK Hidden 隐匿大单**。
- **供给侧：New-Era Useful Mining（新时代有用挖矿）+ Managed GPU Vault**
  - 让全球合规物理 GPU 节点通过 1 行 Docker 命令质押 USDC 接入网络，从“无意义 PoW 哈希挖矿”转向“生产性 AI 推理挖矿（`Hashprice → Tokenrate`）”。Vault 自动在裸 GPU-Hr、开源模型 Token 挖矿和 OTC 大宗单之间切换，最大化单卡 USDC 现金流。

### 1.3 严格的产品边界（后续增改务必遵守）
- **只做「物理 GPU + 主流开源权重模型」**：不做违反 ToS 的闭源订阅账号反代（如 Claude/OpenAI 订阅转卖）或云厂商免费额度套利。
- **定位是全开源模型通用交易所**：界面中默认高亮 `QWEN3.8-1M` 仅是**代表性示例**（因 27B FP8 约 27GB 显存可单卡部署且价差典型），项目本身覆盖 DeepSeek V4.1 Flash、GLM 5.3、Kimi K3.1 Pro、MiniMax M3.1 Flash 等主流开源模型及 A100/H100/H200 物理算力。
- **为什么选 Base**：基于 Base Denim 升级（原生 200ms 规范出块、`BaseTime` 毫秒时间戳、B20 合规策略注册表）、`x402` AI Agent 支付标准与原生 Circle USDC。

---

## 2. 技术栈与项目目录总览

### 2.1 技术栈
| 类别 | 选型与版本 | 用途说明 |
|---|---|---|
| 框架 | Next.js `16.4.6` (App Router + Turbopack) | 前端架构与静态预渲染 |
| UI 运行时 | React `19.3.0` + TypeScript `5` | 组件与类型系统 |
| 样式 | Tailwind CSS `4.3.3` + `@tailwindcss/turbopack` | CSS 变量驱动的深/浅双主题 |
| 组件库 | shadcn/ui 风格（基于 Radix UI Primitives） | Dialog / Tabs / Slider / Switch / Button 等 |
| 主题切换 | `next-themes` `0.4.6` | Light / Dark 主题持久化与无闪烁切换 |
| 图表 | Recharts `3.11.3` | 价格基准对比折线图、矿工收益柱状图 |
| 图标 | `lucide-react` `1.84.0` | 金融终端图标体系 |

### 2.2 文件结构与职责表
```text
hash2token/
├── next.config.ts                  # Next.js 16 配置（启用 cacheComponents & Tailwind Turbopack）
├── package.json                    # 依赖与 npm scripts
├── PROJECT_GUIDE.md                # 本文档：完整产品说明与二次开发指南
├── README.md                       # 项目入口简介与快速启动命令
└── src/
    ├── app/
    │   ├── globals.css             # 深/浅双主题 CSS 变量（:root / .dark）、数字等宽工具类
    │   ├── layout.tsx              # 根布局：Geist 字体、ThemeProvider、ExchangeProvider
    │   └── page.tsx                # 主页面外壳：TopNav + 4 大 Tab 视图 + Footer + 全局弹窗/Toast
    ├── lib/
    │   ├── markets.ts              # 【核心配置层】8 大市场元数据（5 开源模型 + 3 物理 GPU）、盘口、价格历史、矿工模型、
    │   │                           #   TENORS / TENOR_LABEL / getTickSize 展示辅助
    │   └── utils.ts                # 工具函数：cn()、formatUsd / formatSignedUsd / formatSignedPct / formatPrice /
    │                               #   formatCompact / formatCount / formatUtcTime、niceTicks()、MINUS（U+2212）、Tx Hash 生成
    ├── context/
    │   └── exchange-context.tsx    # 【全局状态引擎】区块心跳、盘口漂移、钱包余额、持仓、挂单、
    │                               # 共享成交流、结算审计表、矿工节点以及全部 7 个核心业务 Action
    └── components/
        ├── theme-provider.tsx      # next-themes 包装组件
        ├── layout/
        │   └── top-nav.tsx         # 顶部导航栏：Logo、Base Denim 实时区块、Tab、60s 演示引导、余额、主题开关
        ├── exchange/               # 【模块一】Unified Trade-or-Deliver CLOB
        │   ├── exchange-view.tsx   # 市场选择器、期限切换、顶部指标条、3 栏主布局 + 下方持仓/挂单区
        │   ├── price-chart.tsx     # H2T 清算价 vs Official vs OpenRouter 对比曲线
        │   ├── orderbook.tsx       # 买卖盘深度（含 Cloud Spot 封顶层）+ Live Shared Orderflow 实时成交带
        │   └── order-ticket.tsx    # 下单面板（Buy/Sell、Market/Limit、Hold vs Deliver Now、$H2T 折扣开关）
        ├── fast-lanes/             # 【模块二】零门槛直购与大宗快车道
        │   ├── fast-lanes-view.tsx # Auto-Taker 与 OTC/RFQ 两个子标签容器
        │   ├── auto-taker-panel.tsx# Prompt 实时流式演示、x402 开关、月度账单对比、SDK/x402 代码块
        │   └── otc-desk-panel.tsx  # 机构 RFQ 大宗询价台（资产、期限、体量滑块、B20 KYC、ZK Hidden）
        ├── mining/                 # 【模块三】Useful Mining & Managed GPU Vault
        │   └── mining-view.tsx     # A100/H100/H200 参数调节、收益对比图、Vault 分配条、一键 Docker 部署
        ├── portfolio/              # 【模块四】凭证钱包与链上审计
        │   ├── portfolio-view.tsx  # 资金概览、ERC-20 凭证列表（转卖/交割）、活跃矿机、Base Denim 审计表
        │   └── delivery-modal.tsx  # 物理交割弹窗（销毁凭证 -> 签发 API Key/SSH -> 流式验证输出）
        ├── demo/
        │   └── toast-stack.tsx     # 右上角全局结算通知堆叠（附 Base Denim Tx Hash）
        └── ui/                     # shadcn/ui 风格基础原语（全部按 5.4 设计规范定制）
            ├── button.tsx          # 7 种变体 + icon-sm；focus-visible 由 globals.css 统一蓝色描边
            ├── input.tsx           # Input + InputGroup（支持右侧单位后缀 suffix 与内嵌 action，如 "USDC / 1M tok"、Max 按钮）
            ├── select.tsx          # Radix Select 自定义下拉（分组标签、右侧 meta 价格、动效弹层，用于 OTC/挖矿模型选择）
            ├── segmented.tsx       # 通用分段控件（Buy/Sell、Market/Limit、Tenor、GPU 规格，aria-pressed 语义）
            ├── tabs.tsx            # 下划线式 Tabs（基线为 inset 阴影，可横向滚动不裁切下划线；选中不加重字重，零抖动）
            ├── dialog.tsx          # 弹窗（fade/scale 动效、DialogFooter、sm 以下自适应）
            ├── slider.tsx / switch.tsx
            ├── panel.tsx           # 版式原语：Frame 页面外框、PageHeader、PanelHeader、Stat KPI、StatusDot 状态点
            ├── code-block.tsx      # 深色终端代码块（轻量语法高亮、标题栏、CopyButton、useCopy Hook、闪烁光标）
            └── card.tsx / badge.tsx# 兼容保留（badge 当前未使用）
```

---

## 3. 核心数据模型与状态引擎（改代码前先看这里）

当前 MVP 是一个**全前端高保真交互模拟器**：所有交易撮合、余额扣减、凭证铸造/销毁、矿机收益累加与 Base Denim 区块推进都实时联动，且完全由两个核心文件驱动：

### 3.1 市场与经济模型配置：`src/lib/markets.ts`
- **`MARKETS: MarketSpec[]`**：定义了全部 8 个可交易合约（5 个 2026 下半年开源模型 Token 合约 + 3 个物理 GPU-Hr 合约），涵盖真实 OpenRouter 供应商价差区间与发布规格：
  - `QWEN3.8-1M`（Alibaba Qwen3.8 27B）：H2T 清算 `$1.10/1M` out vs Official `$2.55` vs OpenRouter 均价 `$2.07`（24 供应商区间 `$1.05-$3.20/1M`）
  - `DS-V4.1-1M`（DeepSeek V4.1 Flash，552B CED MoE / 16B active）：H2T `$0.46/1M` out vs Tier-1 `$1.20` vs OpenRouter `$0.71`（28 供应商区间 `$0.34-$1.80/1M`）
  - `GLM-5.3-1M`（Z.ai GLM 5.3）：H2T `$1.65/1M` out vs Official `$4.40` vs OpenRouter `$2.88`（36 供应商区间 `$1.32-$6.60/1M`）
  - `KIMI-K3.1-1M`（MoonshotAI Kimi K3.1 Pro）：H2T `$5.80/1M` out vs Official `$10.00` vs OpenRouter `$9.86`（24 供应商区间 `$6.20-$23.00/1M`）
  - `MINIMAX-M3.1-1M`（MiniMax M3.1 Flash，428B MoE / 23B active）：H2T `$0.34/1M` out vs List `$0.60` vs OpenRouter `$0.56`（11 供应商区间 `$0.30-$1.20/1M`）
  - 物理 GPU 合约：`H200-HR`（`$2.85`）、`H100-HR`（`$2.18`）、`A100-HR`（`$1.18`）
  - 每个合约包含现货价 `spotPrice`、输入价 `inputTokenPrice`、官方基准价 `officialPrice`、OpenRouter 均价/云中位价 `openRouterPrice`、云现货封顶价 `cloudBackstopCeiling`、期限系数 `tenorMultipliers`、SLA 标准与演示问答。
- **`buildOrderBook(market, tenor, drift, extraMinerAskSize)`**：基于中间价和实时微小漂移 `drift` 构造 7 档买单 + 7 档卖单（含顶部 `CLOUD_BACKSTOP` 无限流动性兜底层）。当用户在矿工页部署新矿机后，`extraMinerAskSize` 会实时增大对应市场的卖盘深度。
- **`GPU_MINING_PROFILES` & `computeMiningEconomics()`**：精确封装了单卡矿工单位经济模型，支持切换 `A100` / `H100` / `H200` 与不同开源基准模型（默认 `Qwen3.8 27B`：`0.55 kW × $0.08/kWh + $0.076 colo = $0.12/hr` 总成本，`500 tok/s` 3:1 输入输出比，50%-75% 利用率对应 **`$1.26-$1.89/hr`** 营收）。

### 3.2 全局状态与业务动作：`src/context/exchange-context.tsx`
通过 `useExchange()` Hook 向全站提供统一状态与操作：

| 状态 / 方法 | 说明 |
|---|---|
| `activeTab` / `setActiveTab` | 当前主页面：`"exchange" \| "fast-lanes" \| "mining" \| "portfolio"` |
| `selectedMarketId` / `selectedTenor` | 当前选中的合约（如 `QWEN3.8-1M`）和期限（`SPOT` / `30D` / `90D`） |
| `baseBlock` / `baseTimeMs` | 模拟 Base Denim 区块号心跳（每 1.2s 推进 6 个 200ms 区块） |
| `usdcBalance` | 演示钱包 Base USDC 余额（初始 `$25,000`） |
| `h2tStaker` / `takerFeeRate` | `$H2T` 质押折扣开关（关：`0.40%`，开：`0.15%`） |
| `holdings: ReceiptHolding[]` | 当前持有的 ERC-20 算力/Token 凭证（主键为 `${marketId}:${tenor}`） |
| `openOrders: OpenLimitOrder[]` | 未成交的 0% Maker 限价挂单 |
| `recentTape: TapeEvent[]` | 共享订单流实时成交记录（汇总 `CLOB`、`AUTO-TAKER`、`REDEEM`、`OTC`） |
| `settlementLog: SettlementRecord[]` | Base Denim 200ms 结算与 Proof-of-Sampling 审计流水 |
| `deployedNodes: DeployedMinerNode[]` | 已部署的模拟矿机列表（每秒按预计时薪累加 `earnedUsdc`） |
| `placeClobOrder(...)` | 下 CLOB 市价/限价单；支持 `HOLD`（铸造凭证）或 `INSTANT_DELIVERY`（直接核销） |
| `resellHolding(key, qty?)` | 将已有凭证按当前买一价二次转卖回 CLOB，返还 Base USDC |
| `redeemHolding(key, qty)` | 销毁指定数量凭证，记录审计日志并触发交割凭证生成 |
| `executeAutoTakerCall(...)` | 执行一次免订单簿 Auto-Taker / `x402` 扫单推理并写入共享成交带与审计表 |
| `executeOtcBlock(...)` | 执行大宗 OTC/RFQ 块成交，铸造凭证并记录 B20 KYC / ZK Hidden 标记 |
| `deployMinerNode(...)` | 扣除 `$500 USDC/GPU` 保证金，上线新矿机节点并扩充盘口卖盘深度 |

---

## 4. 四大页面模块与交互联动说明

1. **`CLOB Exchange`（`src/components/exchange/*`）**
   - 顶部可切换 8 大合约与 `Spot / 30D fwd / 90D fwd`，下方 3 栏布局分别为：价格对比图 + 持仓/挂单区、盘口深度 + 共享订单流、下单面板。
   - 点击盘口任意一档价格，会自动把该价格填入右侧 `OrderTicket`（通过 `ticketPrefillPrice` 联动）。
   - 下方持仓列表的 `Resell` 与 `Redeem` 按钮直接连通转卖逻辑和交割弹窗。
2. **`Direct API & OTC`（`src/components/fast-lanes/*`）**
   - 左/右双模式切换：**Direct Auto-Taker API & x402 Agents**（含流式打字机输出、月度成本条形对比、1 行代码复制）与 **Institutional OTC / RFQ Block Desk**（支持滑块选块大小、KYC/ZK 开关、实时计算相对扫盘省下的滑点）。
   - 每次调用都会同步反映到 `CLOB` 的实时成交带和 `Portfolio` 的审计日志中，体现“三通道共享统一结算层”。
3. **`Useful Mining`（`src/components/mining/mining-view.tsx`）**
   - 修改 GPU 型号、卡数、电价、利用率或开启 Managed Vault 时，单卡时薪、集群月净现金流、对比 Vast.ai/RunPod 溢价百分比、横向柱状图及 Docker 命令均实时联动更新。
   - 点击 `Deploy` 部署节点后，节点立即出现在 `Portfolio` 的 `Active GPU Miner Nodes` 中并实时产生 USDC 收益。
4. **`Portfolio` & `DeliveryModal`（`src/components/portfolio/*`）**
   - 集中展示流动 USDC、凭证市值与未实现盈亏、矿机实时累计收益、当前全部凭证、活跃矿机以及完整的 Base Denim 审计日志。
   - 任何页面点击 `Redeem / Deliver` 都会通过 `openDeliveryModal(holdingKey)` 拉起全局 `DeliveryModal`，完成数量选择、凭证销毁、API Key / SSH 分配与流式推理校验。

---

## 5. 常见增改指南（Cookbook）

### 5.1 新增一个开源模型或 GPU 合约
只需编辑 **`src/lib/markets.ts`** 中的 `MARKETS` 数组，按 `MarketSpec` 结构追加一个对象即可：
- `category: "token"` 会自动归类到顶部 `OPEN MODELS` 按钮组并出现在 Auto-Taker 下拉列表中；
- `category: "gpu"` 会自动归类到 `PHYSICAL GPUS` 按钮组；
- 盘口、价格曲线、OTC 询价台和凭证钱包都会自动适配，无需改 UI 代码。

### 5.2 修改协议费率、初始余额或矿机保证金
编辑 **`src/context/exchange-context.tsx`**：
- 初始 USDC 余额：搜索 `useState<number>(25000)`；
- 初始持仓与示例矿机：搜索 `INITIAL_HOLDINGS` / `INITIAL_NODES` / `INITIAL_SETTLEMENTS`；
- Taker 手续费：搜索 `const takerFeeRate = h2tStaker ? 0.0015 : 0.004;`；
- 矿机单卡质押保证金：在 `deployMinerNode` 内搜索 `const stakeUsdc = params.gpuCount * 500;`。

### 5.3 调整矿机单卡经济模型或新增 GPU 规格
编辑 **`src/lib/markets.ts`**：
- 在 `GPU_MINING_PROFILES` 中调整功耗 `powerKw`、托管成本 `coloPerHr`、吞吐 `qwenOutputTokSec` 或基准裸租价；
- 若要调整输入/输出 Token 比例（当前为 3:1）或 Vault 收益加成（当前 `+8%`），修改 `computeMiningEconomics()` 即可。

### 5.4 修改深/浅两套主题配色与视觉设计规范
编辑 **`src/app/globals.css`**：
- **浅色主题（默认）**：暖石画廊底色 `#F8F8F6`、纯白功能面板 `#FFFFFF`、分割线 `#E5E5DF`、深墨正文 `#111318`、Base Blue 主色 `#0052FF`、链接色 `--link: #0052FF`；
- **深色主题**：深黑曜石底色 `#0A0B0E`、哑光深面 `#111318`、分割线 `#23262F`、高对比白字 `#F4F5F7`、Base Blue 主色 `#2B6BFF`、链接色 `--link: #7AA7FF`；
- **语义色全部过 WCAG AA（13px 文本 4.5:1）**：成功 `#0A7F52 / #1FBF80`、危险 `#C8284B / #F0506F`、警示 `#9A5A06 / #E8A33D`（浅/深）；
- **视觉令牌**：`--segment`（分段控件选中面）、`--terminal`（深色代码终端 `#0D1016`，双主题统一）、`--shadow-frame`（浅色下微弱浮起）、`--shadow-popover`（弹层阴影）；
- **视觉克制原则**：用 `Frame` 外框 + `1px` 分割线组织工作区（不嵌套卡片套卡片）；数值统一 `.num`（`tabular-nums`）；`Geist Mono`（`.font-mono-code`）只用于代码、Docker 命令、API Key 与链上哈希；
- **版式与文案纪律**：
  - 页面最小字号 13px（含图表刻度与代码），标题层级 15 / 16 / 17 / 22 / 24px；
  - 负数一律用排版减号 `MINUS`（U+2212），盈亏用 `formatSignedUsd / formatSignedPct` 显式带 ±；
  - SLA 用 ≤ / ≥ 符号（`markets.ts` 中已统一）；正文避免破折号与 Title Case，统一句首大写；
  - 下划线导航/Tabs 选中态**不改变字重**（防止宽度抖动）；按钮与输入框 `transition` 只声明明确属性（禁 `transition-all`）；
  - 弹窗/通知/光标动效由 `--animate-*` 令牌驱动，并在 `prefers-reduced-motion` 下全局降为瞬时。

### 5.5 新增一个顶层导航 Tab
按 3 步修改即可：
1. `src/context/exchange-context.tsx`：扩展 `export type AppTab = ...`；
2. `src/components/layout/top-nav.tsx`：在 `NAV_ITEMS` 数组添加导航项（建议保持简短英文，防止 1440px 顶部导航换行）；
3. `src/app/page.tsx`：在 `<main>` 内增加 `{activeTab === "your-tab" && <YourView />}`。

### 5.6 后续从前端模拟接入真实链上/推理后端（演进路径）
当前业务逻辑高度集中在 `src/context/exchange-context.tsx`，后续升级真实后端时无需重写页面组件，只需按模块替换：
1. **钱包与 Base 结算**：引入 `wagmi` + `viem` + `@coinbase/onchainkit`，替换 `usdcBalance` 与 `generateBaseTxHash()`，将 `placeClobOrder` / `redeemHolding` / `executeOtcBlock` 接到 Base Sepolia 合约。
2. **真实推理流式输出**：新增 Next.js API Route `src/app/api/infer/route.ts` 代理真实 vLLM / OpenRouter 开源模型端点，并在 `auto-taker-panel.tsx` 与 `delivery-modal.tsx` 中将定时器打字机替换为 `fetch` SSE 流读取。
3. **实时盘口行情**：将 `exchange-context.tsx` 中的 `setInterval` 盘口模拟替换为 WebSocket 订阅（如自有撮合引擎推送）。

---

## 6. 开发、构建与排坑注意事项

### 6.1 常用命令（在 WSL Ubuntu 中执行）
```bash
cd ~/hash2token

# 启动本地开发服务器（热更新，默认 http://localhost:3000）
npm run dev

# 类型检查
npx tsc --noEmit

# 生产构建 & 本地运行生产版本
npm run build
npm run start

# 代码规范检查
npm run lint
```

### 6.2 已知工程注意事项（踩坑速查）
1. **Next.js 16.4 `cacheComponents: true` 预渲染约束**：
   - `next.config.ts` 开启了 `cacheComponents: true`。在客户端组件首次同步渲染（例如 `useState(...)` 初始值）里**禁止直接调用 `Date.now()` 或 `Math.random()`**，否则 `npm run build` 预渲染阶段会报静态渲染非确定性错误。
   - 当前代码中 `INITIAL_BASE_TIME_MS` 等初始值均为固定常量，动态时间戳/随机值只放在 `useEffect` 或用户点击事件回调中。新增状态时请遵守这一规则。
2. **数字输入框的 HTML5 `step` 校验陷阱**：
   - 价格、数量等 `type="number"` 输入必须 `step="any"`（当前 `InputGroup` 用法）。若写 `step="0.005" min="0.01"`，盘口预填价格（漂移后如 `$1.064`）会触发 `stepMismatch`，导致表单**静默拒绝提交**且无任何报错。QA 已覆盖此回归。
3. **自动化视觉/交互 QA 方法（本项目验证有效）**：
   - Windows 侧用 PowerShell `System.Net.WebSockets.ClientWebSocket` 直连 headless Chrome（`--headless=new --remote-debugging-port=9224`）执行 CDP：`Page.captureScreenshot` 截图、`Runtime.evaluate` 跑页面审计（<13px 字号、横向溢出、破折号、控制台错误）、派发 `pointerdown/mousedown/pointerup/click` 事件驱动 Radix 组件；
   - 服务端在 WSL 用 `npx next start -p 3102 -H 127.0.0.1` 常驻；停服用 `fuser -k 3102/tcp`（**不要 `pkill -f`**，会误杀自己的 shell）。
4. **WSL `fnm` 环境下 Turbopack 缓存失效问题**：
   - 如果更换终端会话后运行 `npm run build` 遇到 `TurbopackInternalError: spawning node pooled process - No such file or directory`，原因是 `fnm` 临时 multishell 路径过期被 `.next` 缓存记住了。清理缓存重建即可：
   ```bash
   rm -rf .next && npm run build
   ```
3. **项目存放在 WSL 文件系统的原因**：
   - Windows `C:` 盘剩余空间较紧张，且 WSL 原生 Linux 文件系统（`/home/guo_h/hash2token`）编译 Next.js / Turbopack 的文件 I/O 速度远快于 `/mnt/c/`。建议继续在 WSL 内开发与运行。

---

## 7. 路演现场 60–90 秒推荐演示动线

上台演示或录屏时，按以下 4 步点击即可在 90 秒内完整讲清 Hash2Token 的全部创新点（页面右上角 **`Walkthrough`** 按钮中也内置了同样引导）：

1. **CLOB 下单与转卖/交割（25 秒）**：留在 `CLOB Exchange`，展示 `QWEN3.8-1M` 比 Official 便宜 57%（`$1.10` vs `$2.55`）→ 保持 **Hold receipt** 点击 `Buy 20 QWEN3.8-1M` → 指出持仓凭证立即增加且未消耗 GPU → 点击 `Redeem` 销毁 5 份凭证，现场展示流式推理输出与 `Logits verified, TEE SHA-256 OK`。
2. **零门槛 Direct Auto-Taker & OTC（25 秒）**：切换到 `Direct API & OTC` → 点击 `Send x402 Auto-Taker Call`，演示开发者/Agent 不碰订单簿、`<50ms` 扫盘并用 Base USDC 结算的省钱对比 → 切到 `Institutional OTC / RFQ Block Desk`，展示 `B20 KYC` 与 `ZK Hidden` 一键大宗成交。
3. **Useful Mining 供给飞轮（20 秒）**：切换到 `Useful Mining`，拖动电价与利用率滑块展示单卡 A100 `$0.12/hr` 成本对应 `$1.26–$1.89/hr` 营收（远高于裸租）→ 点击 `Deploy 1× A100 Node Now` 将模拟矿机接入实时盘口。
4. **统一链上结算审计 & 双主题收尾（15 秒）**：切换到 `Portfolio`，展示刚才所有操作在 Base Denim `~190ms` 区块中的完整审计记录以及新部署矿机的实时 USDC 收益跳动；顺手点一下右上角太阳/月亮图标展示深浅双主题的高级终端质感。
