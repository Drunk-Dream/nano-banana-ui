# UI/UX 优化（nano-banana-ui）

## TL;DR

> **Summary**: 在不引入新测试框架/重型 UI 库的前提下，完成桌面优先的 UI/UX 体验提升：信息层级更清晰、暗色模式可切换且无闪烁、Lightbox/Toast 无障碍完善，并做最小化的可维护性重构（theme/toast store、重复 icon 抽取）。
> **Deliverables**:
>
> - 暗色模式（light/dark/system）切换 + 持久化 + 首屏无明显闪烁
> - Toast：语义/aria-live 完整、逻辑去页面耦合（store）
> - Lightbox：focus trap + 关闭回焦 + 背景滚动锁
> - 桌面布局优化（减少滚动、层级更清晰）+ 少量微交互（快捷键/按钮可用性）
> - 重复 SVG 图标抽取为可复用组件
>   **Effort**: Medium
>   **Parallel**: YES - 3 waves
>   **Critical Path**: 主题首屏策略 → 主题 UI → Lightbox a11y → Toast a11y/store → 布局优化 → 全量 QA

## Context

### Original Request

- 优化本项目的 UI/UX，先进行计划

### Interview Summary

- 优先级：可用性/流程、视觉一致性、架构可维护
- 暗色模式：必做
- 主要设备：桌面优先
- 验证策略：不引入测试框架；手工 QA + `npm run check` / `npm run lint`

### Repo Findings (evidence)

- 页面与状态：`src/routes/+page.svelte`（Svelte 5 runes：`$state/$derived`；localStorage；Toast 逻辑在页面内）
- 全局样式与主题令牌：`src/app.css`（Tailwind v4 + CSS 变量；存在 `.dark` 主题但无切换）
- 入口模板：`src/app.html`（适合放“首屏主题注入脚本”以减少 FOUC）
- 组件：`src/lib/components/*.svelte`（ConfigPanel、PromptPanel、ImageGallery、Lightbox、Toast、ImageSkeleton）
- 自动化：无单测/E2E/CI；有 `npm run lint`、`npm run check`、`npm run build`

### Metis Review (gaps addressed)

- 风险：UI/UX 范围易膨胀；store 重构易连锁；主题 SSR/FOUC 容易踩坑
- Guardrails：只做最小 UI store（theme/toast/lightbox）；主题采用“app.html 首屏脚本 + localStorage”避免引入 SSR hooks；不引入新依赖/测试框架
- A11y 必达标：Toast live region；Lightbox focus trap/回焦/滚动锁

## Work Objectives

### Core Objective

在保持现有技术栈与核心业务逻辑（Gemini 生成/下载）不变的情况下，系统性提升 UI/UX：更清晰的层级、更好的暗色体验、更可访问的交互、更少的页面耦合与重复。

### Deliverables

1. 主题：支持 `system | light | dark`，并在首屏尽量避免“亮→暗”闪烁；持久化到 localStorage。
2. UI 布局：桌面优先（>= lg）优化为更少滚动/更明确层级；移动端保持现有可用性。
3. Toast：改为 store 驱动；增加 `aria-live`/`aria-atomic`；避免 `{@html}` 图标字符串。
4. Lightbox：focus trap、关闭回焦、背景滚动锁定与恢复；保留 Esc/方向键。
5. Icon：抽取重复的“关闭/下载/左右箭头”等为可复用 Svelte 组件。
6. 常量：把 localStorage key 常量集中到 `src/lib/constants/storage.ts`，避免页面文件里散落。

### Definition of Done (verifiable)

- [ ] `npm run check` 通过
- [ ] `npm run lint` 通过
- [ ] `npm run build` 通过
- [ ] 主题持久化与首屏注入存在（源码可 grep 验证）：`nano-banana-theme` key + `document.documentElement.classList.toggle('dark', ...)`（或等价）
- [ ] Toast 具备 live region（源码可 grep）：包含 `aria-live` 与 `aria-atomic="true"`，并按类型使用 `role="status"/"alert"`
- [ ] Lightbox 具备 focus trap（源码可 grep）：对 `Tab`/`Shift+Tab` 有处理，且实现“关闭回焦”和“滚动锁”
- [ ] `src/app.html` 的 `<html lang>` 与中文界面一致（`zh-CN`）

### Must Have

- 暗色模式切换（含 system）+ 持久化 + 首屏尽量无闪烁
- Lightbox a11y：focus trap、回焦、滚动锁
- Toast a11y：live region；store 解耦
- 桌面布局层级优化（不改变核心功能）

### Must NOT Have (guardrails)

- 不引入新的测试框架（Vitest/Playwright/Cypress）作为依赖；Playwright 仅用于一次性 QA 自动化可执行脚本/操作
- 不引入重型 UI 组件库/设计系统（如 MUI/Chakra/shadcn 等）
- 不重写 API 调用协议、生成逻辑（`src/lib/api.ts` 仅允许“错误消息展示层面的改动”，不改请求结构）
- 不进行“全局大重构”以消灭 props drilling；只允许最小 UI store（theme/toast）
- 不引入 UI 状态管理库（如 Zustand/Redux 等）；仅用 Svelte 自带 store

## Verification Strategy

> ZERO HUMAN INTERVENTION：执行者用命令与 Playwright（无安装依赖）完成验证并产出证据。

- 静态验证：`npm run check`、`npm run lint`、`npm run build`
- 交互 QA：使用 Playwright（若环境具备）或 SvelteKit dev + 截图/录屏证据
- 证据产物：`.sisyphus/evidence/task-{N}-{slug}.*`（截图/HTML dump/日志）

## Execution Strategy

### Parallel Execution Waves

Wave 1（基础设施/低耦合）：1 主题机制、2 Theme store、2.1 Layout 初始化 Theme、3 Toast store、4 Icon 抽取

Wave 2（组件集成/关键交互）：5 主题 UI、6 Toast a11y+store、7 Lightbox a11y、8 +page 解耦

Wave 3（UX polish/布局）：9 桌面布局、10 PromptPanel 效率、11 ImageGallery 细化、12 全量回归

### Dependency Matrix (high-level)

- 1 主题首屏策略 → 2 Theme store → 2.1 Layout 初始化 Theme → 5 主题 UI
- 3 Toast store → 6 Toast 组件改造 → 8 +page 解耦
- 4 Icon 抽取 → 6 Toast 图标替换、7 Lightbox 图标替换、11 Gallery 图标替换
- 7 Lightbox a11y 可与 6 并行，但都应早于 12 全量回归

## TODOs

> Implementation + Test = ONE task；每个任务都包含可执行 QA。

- [x] 1. 明确并落地主题策略（system/light/dark + 首屏注入 + 持久化）

  **What to do**:
  - 选定主题标记方式：继续使用现有 CSS 的 `.dark` 机制（不迁移到新主题系统）。
  - 约定 localStorage key：`nano-banana-theme`，值为 `system | light | dark`。
  - 在 `src/app.html` 的 `<head>` 中注入“尽早执行”的内联脚本（放在 `%sveltekit.head%` 之前）：
    - `try/catch` 读取 localStorage 的 `nano-banana-theme`
    - 值缺失/非法 → 视为 `system`
    - 若 `system`：读取 `matchMedia('(prefers-color-scheme: dark)').matches`
    - 应用：`document.documentElement.classList.toggle('dark', shouldBeDark)`
    - 可选：`document.documentElement.dataset.theme = mode`（仅用于调试；样式仍以 `.dark` 为准）
  - 将 `src/app.html` 的 `<html lang="en">` 改为 `lang="zh-CN"`。
  - 在运行时（store/页面逻辑）实现：
    - 写入/读取 theme mode
    - 当 mode=system 时监听 `matchMedia('(prefers-color-scheme: dark)')` 变化并更新 class
    - 更新 `document.documentElement.classList` 与可选的 `data-theme`（用于调试/选择器）

  **Must NOT do**:
  - 不新增 SvelteKit hooks/cookies SSR 注入（本次用 app.html 脚本即可）。

  **Recommended Agent Profile**:
  - Category: `visual-engineering` — 涉及主题与页面首屏体验
  - Skills: [`frontend-ui-ux`] — 需要 UI 细节与一致性

  **Parallelization**: Can Parallel: YES | Wave 1 | Blocks: 2,5 | Blocked By: none

  **References**:
  - Theme tokens: `src/app.css`（存在 `.dark` 变量与 `@custom-variant dark`）
  - Template injection point: `src/app.html`

  **Acceptance Criteria**:
  - [ ] `npm run check` 通过
  - [ ] 源码中可找到：`nano-banana-theme` 与 `document.documentElement.classList.toggle('dark'`（或等价）
  - [ ] `src/app.html` 中存在早期主题脚本，且位于 `%sveltekit.head%` 之前

  **QA Scenarios**:

  ```
  Scenario: 首屏暗色不明显闪烁
    Tool: Playwright
    Steps:
      1) 在浏览器 localStorage 写入 nano-banana-theme=dark
      2) 刷新页面，立即截图（首屏）
    Expected: 页面直接以暗色变量渲染（背景/卡片明显为暗色），无“先亮后暗”明显跳变
    Evidence: .sisyphus/evidence/task-1-theme-first-paint.png

  Scenario: system 模式响应系统切换
    Tool: Playwright
    Steps:
      1) 设置 nano-banana-theme=system
      2) 在 devtools/Playwright emulation 中切换 prefers-color-scheme（dark↔light）
    Expected: 页面主题跟随变化，且不会报错
    Evidence: .sisyphus/evidence/task-1-theme-system-toggle.png
  ```

- [x] 2. 新增最小 Theme store（仅 UI 关注点）

  **What to do**:
  - 新建目录 `src/lib/stores/`（若不存在）。
  - 新建 `src/lib/stores/theme.ts`，必须使用 `svelte/store` 的 `writable` 实现（不要自造响应式）。导出：
    - `type ThemeMode = 'system' | 'light' | 'dark'`
    - `themeMode`：`writable<ThemeMode>`（默认 `system`）
    - `setThemeMode(mode: ThemeMode)`：写入 store + localStorage + 立即应用到 `document.documentElement`
    - `initTheme()`：
      - idempotent（重复调用无副作用）
      - 读取 localStorage（非法值回退 system）
      - 绑定/解绑 `matchMedia('(prefers-color-scheme: dark)')` 监听（仅 system 模式启用）
      - 调用 `applyTheme()` 更新 `.dark` class 与（可选）`data-theme`
  - 所有与主题相关的 localStorage/DOM 操作集中在该文件；组件只调用 API。

  **Must NOT do**:
  - 不把业务状态（prompt/apiKey/model 等）搬进 store。

  **Recommended Agent Profile**:
  - Category: `quick` — 小范围新增文件 + 引用
  - Skills: []

  **Parallelization**: Can Parallel: YES | Wave 1 | Blocks: 5 | Blocked By: 1

  **References**:
  - Current localStorage approach: `src/routes/+page.svelte`
  - Runtime init location（推荐）：`src/routes/+layout.svelte`（仅运行一次）

  **Acceptance Criteria**:
  - [ ] `npm run check` 通过
  - [ ] 主题相关 localStorage key 仅在 theme store 与 app.html 注入脚本中出现（避免散落）

  **QA Scenarios**:

  ```
  Scenario: 切换主题后刷新仍保持
    Tool: Playwright
    Steps:
      1) 通过 UI 切换到 dark
      2) 刷新页面
    Expected: 刷新后仍是 dark
    Evidence: .sisyphus/evidence/task-2-theme-persist.png

  Scenario: 无 localStorage 时不崩溃
    Tool: Playwright
    Steps:
      1) 在隐私/受限环境下模拟 localStorage 读取异常（try/catch 分支）
    Expected: 页面仍可渲染，主题回退到 system
    Evidence: .sisyphus/evidence/task-2-theme-fallback.png
  ```

- [x] 2.1 在根布局初始化 Theme（一次性）

  **What to do**:
  - 修改 `src/routes/+layout.svelte`：
    - `import { onMount } from 'svelte'`
    - `import { initTheme } from '$lib/stores/theme'`
    - `onMount(() => initTheme())`

  **Must NOT do**:
  - 不在多个组件里重复 initTheme（避免多次绑定监听）。

  **Recommended Agent Profile**:
  - Category: `quick`
  - Skills: []

  **Parallelization**: Can Parallel: YES | Wave 1 | Blocks: 5 | Blocked By: 2

  **References**:
  - Layout file: `src/routes/+layout.svelte`

  **Acceptance Criteria**:
  - [ ] `npm run check` 通过
  - [ ] 主题切换在所有页面元素上生效（因为 class 挂在 `documentElement`）

  **QA Scenarios**:

  ```
  Scenario: initTheme 只初始化一次
    Tool: Playwright
    Steps:
      1) 打开页面后在控制台观察（或通过断点）initTheme 不会多次绑定监听
    Expected: 无重复监听导致的多次 setThemeMode/闪烁
    Evidence: .sisyphus/evidence/task-2-1-theme-init-once.txt

  Scenario: 刷新后主题仍一致
    Tool: Playwright
    Steps:
      1) 切换主题
      2) 刷新
    Expected: 主题保持
    Evidence: .sisyphus/evidence/task-2-1-theme-init-refresh.png
  ```

- [x] 3. 新增 Toast store（替代页面层 toasts 状态）

  **What to do**:
  - 新建 `src/lib/stores/toast.ts`（同 Theme store 目录）：
    - `toasts` store（数组）
    - `pushToast({type,message,duration})` / `removeToast(id)`
    - 内部处理自动超时移除
  - 统一 toast id 生成策略（避免重复；建议 `crypto.randomUUID()` 优先，回退到 `${Date.now()}-${Math.random()}`）。
  - 将 timeout 句柄按 id 管理：remove 时必须清理对应 timer，避免内存泄漏。

  **Must NOT do**:
  - 不改变业务流程（handleGenerate 的逻辑只替换 toast 调用）。

  **Recommended Agent Profile**:
  - Category: `quick`
  - Skills: []

  **Parallelization**: Can Parallel: YES | Wave 1 | Blocks: 6,8 | Blocked By: none

  **References**:
  - Current toast logic: `src/routes/+page.svelte`（addToast/removeToast）
  - Toast component: `src/lib/components/Toast.svelte`

  **Acceptance Criteria**:
  - [ ] `npm run check` 通过
  - [ ] +page 中不再维护 `toasts` 数组状态（改为调用 store）

  **QA Scenarios**:

  ```
  Scenario: 多条 toast 顺序与自动消失
    Tool: Playwright
    Steps:
      1) 触发 info toast（点击生成但缺少 key/提示词）
      2) 快速触发第二条 warning toast
      3) 等待 duration
    Expected: toast 依次出现；到期后自动移除；手动关闭也可移除
    Evidence: .sisyphus/evidence/task-3-toasts-flow.mp4

  Scenario: toast 不影响页面交互
    Tool: Playwright
    Steps:
      1) toast 出现时继续操作输入框/按钮
    Expected: 页面可继续操作，toast 不抢焦点
    Evidence: .sisyphus/evidence/task-3-toasts-nofocus.png
  ```

- [x] 4. 抽取重复 SVG 为 Icon 组件（最小集合）

  **What to do**:
  - 新建目录 `src/lib/components/icons/`，至少新增：
    - `IconClose.svelte`
    - `IconDownload.svelte`
    - `IconChevronLeft.svelte`
    - `IconChevronRight.svelte`
  - 每个 icon 组件统一 props：`size`（默认 20/24）、`class`、`ariaLabel?`（若需要）
  - 替换 `Lightbox.svelte`、`ImageGallery.svelte`、`Toast.svelte` 中的重复内联 SVG（只替换上述集合，避免范围过大）。

  **Must NOT do**:
  - 不引入第三方 icon 库。
  - 不使用 `{@html}` 来插入 SVG 字符串。

  **Recommended Agent Profile**:
  - Category: `visual-engineering`
  - Skills: [`frontend-ui-ux`]

  **Parallelization**: Can Parallel: YES | Wave 1 | Blocks: 6,7,11 | Blocked By: none

  **References**:
  - Repeated SVG usage: `src/lib/components/Lightbox.svelte`, `src/lib/components/ImageGallery.svelte`, `src/lib/components/Toast.svelte`

  **Acceptance Criteria**:
  - [ ] `npm run lint` 通过（不再需要 eslint-disable html svg 字符串）

  **QA Scenarios**:

  ```
  Scenario: Icon 替换后 UI 未变形
    Tool: Playwright
    Steps:
      1) 打开 lightbox，观察关闭/下载/左右按钮
      2) 悬浮图片卡片，观察下载/放大按钮
    Expected: 图标尺寸与对齐一致；hover/active 不异常
    Evidence: .sisyphus/evidence/task-4-icons.png

  Scenario: 图标按钮仍可被 SR 理解
    Tool: Playwright
    Steps:
      1) 检查按钮 aria-label 是否保留
    Expected: 关键按钮仍具备 aria-label
    Evidence: .sisyphus/evidence/task-4-icons-a11y.txt
  ```

- [x] 5. 落地主题 UI（桌面优先）并接入 Theme store

  **What to do**:
  - 在 `src/routes/+page.svelte` 的标题区域加入“外观”控件：使用现有 `.enhanced-select` 风格，提供 3 个选项：跟随系统/浅色/深色。
  - 控件位置：标题区域右上（桌面），移动端可放到标题下方一行（不遮挡）。
  - 切换时调用 `setThemeMode`；UI 初始值来自 store。

  **Must NOT do**:
  - 不把主题控件塞进 ConfigPanel（避免 API 设置被挤压）。

  **Recommended Agent Profile**:
  - Category: `visual-engineering`
  - Skills: [`frontend-ui-ux`]

  **Parallelization**: Can Parallel: NO | Wave 2 | Blocks: 12 | Blocked By: 1,2

  **References**:
  - Page header: `src/routes/+page.svelte`
  - Select styling: `.enhanced-select` in `src/app.css`

  **Acceptance Criteria**:
  - [ ] 切换 theme 后 `document.documentElement` 的 `.dark` class 立即变化
  - [ ] 刷新后主题保持

  **QA Scenarios**:

  ```
  Scenario: 3 模式切换
    Tool: Playwright
    Steps:
      1) 依次选择 system/light/dark
    Expected: 背景与卡片随之变化；system 模式与系统一致
    Evidence: .sisyphus/evidence/task-5-theme-ui.png

  Scenario: 移动端布局不拥挤
    Tool: Playwright
    Steps:
      1) 以手机 viewport 打开首页
    Expected: 主题控件不遮挡标题与按钮，不溢出
    Evidence: .sisyphus/evidence/task-5-theme-ui-mobile.png
  ```

- [x] 6. Toast 组件 a11y 升级 + 接入 Toast store

  **What to do**:
  - 改造 `src/lib/components/Toast.svelte`：
    - 改为从 toast store 读取 messages（或由页面传入，但推荐 store 直连以解耦）
    - 每条 toast：
      - error → `role="alert" aria-live="assertive"`
      - success/info/warning → `role="status" aria-live="polite"`
      - 均加 `aria-atomic="true"`
    - 图标改用 icon 组件（不再 `{@html}`）
  - 保留关闭按钮，并确保按钮有 `aria-label`。

  **Must NOT do**:
  - 不让 toast 自动抢焦点。

  **Recommended Agent Profile**:
  - Category: `visual-engineering`
  - Skills: [`frontend-ui-ux`]

  **Parallelization**: Can Parallel: YES | Wave 2 | Blocks: 8,12 | Blocked By: 3,4

  **References**:
  - Existing Toast: `src/lib/components/Toast.svelte`
  - Page toast usage: `src/routes/+page.svelte`

  **Acceptance Criteria**:
  - [ ] 源码可 grep 到 `aria-atomic="true"` 与 `aria-live=`
  - [ ] `npm run lint` 通过（不再需要 eslint-disable `svelte/no-at-html-tags`）

  **QA Scenarios**:

  ```
  Scenario: 错误 toast 读屏优先级
    Tool: Playwright
    Steps:
      1) 触发 error toast（模拟 API 报错：填入错误 key 并点击生成）
    Expected: error toast 使用 role=alert / assertive
    Evidence: .sisyphus/evidence/task-6-toast-aria.txt

  Scenario: 多 toast 堆叠与关闭
    Tool: Playwright
    Steps:
      1) 连续触发多条 toast
      2) 点击关闭按钮
    Expected: 关闭仅移除目标 toast；其他不受影响
    Evidence: .sisyphus/evidence/task-6-toast-close.mp4
  ```

- [x] 7. Lightbox 无障碍完善（focus trap + 回焦 + 滚动锁）

  **What to do**:
  - 在 `src/lib/components/Lightbox.svelte`：
    - 打开时：
      - 记录触发元素（`document.activeElement`）以便关闭回焦
      - 锁定背景滚动（`document.body.style.overflow='hidden'`）并在关闭时恢复
      - 将焦点移入 dialog（优先聚焦关闭按钮；无则聚焦容器）
    - 实现 focus trap（不引入依赖；使用以下固定策略，避免执行者自行发挥）：
      - focusable selector（必须使用这一串，确保一致）：
        `a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])`
      - 在 dialog root 内 querySelectorAll 上述 selector，并过滤可见元素（推荐过滤 `el instanceof HTMLElement && el.offsetParent !== null`）
      - 处理 `Tab`：
        - 若列表为空：`preventDefault` 并 focus dialog root
        - 若 `Shift+Tab` 且当前在第一个：`preventDefault` 并 focus 最后一个
        - 若 `Tab` 且当前在最后一个：`preventDefault` 并 focus 第一个
      - 由于每次按键都重新计算 focusables，左右按钮 disabled/hidden 时不会破坏循环
    - 关闭时：恢复滚动 + 回焦到触发元素（若仍在 DOM）
  - 保留并复用现有 `Escape`、方向键导航。

  **Must NOT do**:
  - 不引入第三方 focus-trap 依赖。

  **Recommended Agent Profile**:
  - Category: `unspecified-high` — 交互细节多、易出边界 bug
  - Skills: []

  **Parallelization**: Can Parallel: YES | Wave 2 | Blocks: 12 | Blocked By: none

  **References**:
  - Lightbox: `src/lib/components/Lightbox.svelte`

  **Acceptance Criteria**:
  - [ ] 源码中存在对 `Tab` 键的处理分支（focus trap）
  - [ ] Lightbox 打开后背景页面不可滚动；关闭后恢复
  - [ ] 关闭后焦点回到打开 Lightbox 的图片卡片

  **QA Scenarios**:

  ```
  Scenario: 键盘可用与焦点循环
    Tool: Playwright
    Steps:
      1) 用 Tab 聚焦到图片卡片，按 Enter 打开 lightbox
      2) 连续按 Tab/Shift+Tab
      3) 按 Esc 关闭
    Expected:
      - Tab 不会跑到页面背景元素
      - Esc 关闭后焦点回到原卡片
    Evidence: .sisyphus/evidence/task-7-lightbox-focus.mp4

  Scenario: 禁用按钮时仍可循环
    Tool: Playwright
    Steps:
      1) 打开第 1 张图，上一张按钮 disabled
      2) Tab 循环
    Expected: 焦点不被卡死，仍在 dialog 内循环
    Evidence: .sisyphus/evidence/task-7-lightbox-disabled-loop.mp4
  ```

- [x] 8. +page 解耦：迁移 toast/theme 相关逻辑，减少页面状态噪音

  **What to do**:
  - `src/routes/+page.svelte`：
    - 移除 `toasts` state 与 add/removeToast 实现，改为调用 toast store
    - 移除与主题相关的散落逻辑（若存在），统一通过 theme store
    - 保持业务状态（apiUrl/apiKey/model/prompt/aspectRatio/imageSize/isGenerating/generatedImages/error）仍在页面内
  - 把 `STORAGE_KEYS`（API URL/KEY/MODEL）提取到 `src/lib/constants/storage.ts`（可选但推荐）

  - 决策（本计划强制执行，避免执行者判断）：
    - 新建目录 `src/lib/constants/`
    - 新建 `src/lib/constants/storage.ts`，导出：
      - `export const STORAGE_KEYS = { API_URL: 'nano-banana-api-url', API_KEY: 'nano-banana-api-key', MODEL: 'nano-banana-model', THEME: 'nano-banana-theme' } as const`
    - +page/theme store 统一引用该常量：
      - +page 继续使用 API_URL/API_KEY/MODEL
      - theme store 使用 THEME

  **Must NOT do**:
  - 不改变现有 localStorage key 名（避免破坏用户已有配置）。

  **Recommended Agent Profile**:
  - Category: `quick`
  - Skills: []

  **Parallelization**: Can Parallel: NO | Wave 2 | Blocks: 9,12 | Blocked By: 3,5,6

  **References**:
  - Page state: `src/routes/+page.svelte`

  **Acceptance Criteria**:
  - [ ] `npm run check` 通过
  - [ ] 原有配置持久化仍生效（api url/key/model）
  - [ ] `src/routes/+page.svelte` 不再自定义 STORAGE_KEYS（改为 import）

  **QA Scenarios**:

  ```
  Scenario: 旧配置无迁移成本
    Tool: Playwright
    Steps:
      1) 先在旧版本（或通过 devtools）写入 nano-banana-api-url/api-key/model
      2) 打开新页面
    Expected: 配置自动填充，生成流程不变
    Evidence: .sisyphus/evidence/task-8-storage-compat.png

  Scenario: toast 仍可提示缺失输入
    Tool: Playwright
    Steps:
      1) 不填 key 直接点生成
    Expected: 出现 warning toast
    Evidence: .sisyphus/evidence/task-8-toast-still-works.png
  ```

- [ ] 9. 桌面优先布局优化（减少滚动，层级更清晰）

  **What to do**:
  - 调整 `src/routes/+page.svelte` 主内容布局：
    - 在 `lg` 及以上：
      - 将“API 配置 + 图片生成”合并为左侧区域（垂直堆叠但可更紧凑）
      - 右侧区域用于“生成结果/空状态/错误/生成中”（ImageGallery）
    - 在小屏：保持单列顺序（配置→生成→结果）
  - 视觉一致性：统一面板间距（space-y）、标题层级与徽标样式；避免过多渐变叠加导致噪音。

  - 具体布局决策（必须按此实现，避免执行者自行设计）：
    - `max-w-4xl` → `max-w-6xl`
    - 主内容容器：`lg:grid lg:grid-cols-[420px_1fr] lg:gap-6`
    - 左列容器：`space-y-6`
    - 右列容器：单独一列，ImageGallery 占满宽
    - 为避免“组件内 mb-6 + 父级 gap”叠加：移除 `ConfigPanel/PromptPanel/ImageGallery` 外层容器上的 `mb-6`，改由父级 `space-y-6`/`gap-6` 控制间距

  **Must NOT do**:
  - 不改变组件语义/功能；仅调整布局与样式类。

  **Recommended Agent Profile**:
  - Category: `visual-engineering`
  - Skills: [`frontend-ui-ux`]

  **Parallelization**: Can Parallel: YES | Wave 3 | Blocks: 12 | Blocked By: 8

  **References**:
  - Current layout: `src/routes/+page.svelte`
  - Card styling: `.glass-card` in `src/app.css`

  **Acceptance Criteria**:
  - [ ] 桌面（>=lg）在首屏可同时看到“生成操作区”和“结果区（空状态也算）”的主要内容
  - [ ] 移动端无横向滚动、无溢出

  **QA Scenarios**:

  ```
  Scenario: 桌面双栏可用
    Tool: Playwright
    Steps:
      1) 设置 viewport 为 1280x800
      2) 截图首屏
    Expected: 左侧可操作，右侧可见结果/空态区域；整体不拥挤
    Evidence: .sisyphus/evidence/task-9-desktop-layout.png

  Scenario: 移动端仍单列
    Tool: Playwright
    Steps:
      1) viewport 390x844
      2) 截图
    Expected: 仍是单列流程，不出现并排导致挤压
    Evidence: .sisyphus/evidence/task-9-mobile-layout.png
  ```

- [ ] 10. PromptPanel 可用性增强（不加新功能，提升效率）

  **What to do**:
  - 在 `src/lib/components/PromptPanel.svelte`：
    - 增加快捷键：`Ctrl+Enter` / `Cmd+Enter` 触发生成（仅在可生成时）
    - 在 textarea 下方增加轻量操作：清空按钮（仅当有内容时显示）
    - 对生成按钮：补充 `aria-busy` 或者在按钮内加 `aria-live` 文案（不抢焦点）
  - 保持现有校验：无 prompt 时禁用。

  **Must NOT do**:
  - 不新增“图片数量/高级参数”等会牵扯 API 的功能。

  **Recommended Agent Profile**:
  - Category: `visual-engineering`
  - Skills: []

  **Parallelization**: Can Parallel: YES | Wave 3 | Blocks: 12 | Blocked By: none

  **References**:
  - PromptPanel: `src/lib/components/PromptPanel.svelte`

  **Acceptance Criteria**:
  - [ ] `Ctrl/Cmd + Enter` 在 prompt 有内容时会触发 onGenerate
  - [ ] 清空按钮仅在有内容时显示，并会清空 prompt

  **QA Scenarios**:

  ```
  Scenario: 键盘快捷生成
    Tool: Playwright
    Steps:
      1) 输入 prompt
      2) 按 Ctrl+Enter
    Expected: 进入 generating 状态（按钮出现 spinner，ImageSkeleton 出现）
    Evidence: .sisyphus/evidence/task-10-shortcut-generate.mp4

  Scenario: 清空 prompt
    Tool: Playwright
    Steps:
      1) 输入 prompt
      2) 点击清空
    Expected: textarea 为空，生成按钮 disabled
    Evidence: .sisyphus/evidence/task-10-clear.png
  ```

- [ ] 11. ImageGallery/结果区可用性细化（桌面优先）

  **What to do**:
  - 在 `src/lib/components/ImageGallery.svelte`：
    - 确保图片卡片的 `role=button` / `tabindex=0` 行为一致（已存在），补充 `aria-describedby`/更清晰 aria-label（例如包含“打开预览/下载”）
    - 图片 `img` 增加 `loading="lazy"`（生成结果通常不多，但仍是低风险优化）
    - 对“生成中”骨架屏：将 `ImageSkeleton count` 与实际期待一致（本项目当前固定 1；保持一致，避免误导）

  **Must NOT do**:
  - 不实现“下载全部/打包 zip”等新增功能。

  **Recommended Agent Profile**:
  - Category: `unspecified-low`
  - Skills: []

  **Parallelization**: Can Parallel: YES | Wave 3 | Blocks: 12 | Blocked By: none

  **References**:
  - ImageGallery: `src/lib/components/ImageGallery.svelte`

  **Acceptance Criteria**:
  - [ ] `img` 使用 lazy loading
  - [ ] 键盘可打开 lightbox（Enter/Space）仍有效

  **QA Scenarios**:

  ```
  Scenario: 键盘打开预览仍可用
    Tool: Playwright
    Steps:
      1) 生成一张图片
      2) Tab 到图片卡片，按 Enter
    Expected: lightbox 打开
    Evidence: .sisyphus/evidence/task-11-gallery-keyboard.mp4

  Scenario: 图片懒加载属性存在
    Tool: Playwright
    Steps:
      1) 打开页面并生成图片
      2) 检查 img 节点属性
    Expected: loading=lazy
    Evidence: .sisyphus/evidence/task-11-gallery-lazy.txt
  ```

- [ ] 12. 全量回归与“体验验收清单”执行（无测试框架）

  **What to do**:
  - 运行：`npm run check`、`npm run lint`、`npm run build`
  - Playwright 手工/脚本化 QA 覆盖以下关键路径：
    - 配置持久化（apiUrl/apiKey/model）
    - 缺失输入的 toast 提示
    - 正常生成：loading → 成功 toast → 结果展示 → 下载
    - Lightbox：键盘导航、focus trap、回焦、滚动锁
    - 主题：system/light/dark、刷新持久化
    - 桌面/移动响应式截图对比

  **Must NOT do**:
  - 不新增测试依赖；仅临时工具或 Playwright 现成能力。

  **Recommended Agent Profile**:
  - Category: `deep` — 回归覆盖面广
  - Skills: [`playwright`] — 用于自动化浏览/截图证据

  **Parallelization**: Can Parallel: NO | Wave 3 | Blocks: Final Wave | Blocked By: 6,7,9,10,11

  **References**:
  - Scripts: `package.json`

  **Acceptance Criteria**:
  - [ ] 三个命令均通过：check/lint/build
  - [ ] 提供至少 6 份证据文件（主题/布局/生成/Toast/Lightbox/移动端）

  **QA Scenarios**:

  ```
  Scenario: 关键路径全覆盖
    Tool: Playwright
    Steps: 按上述清单逐项执行并截图/录屏
    Expected: 无控制台错误；交互符合预期
    Evidence: .sisyphus/evidence/task-12-regression-*.{png,mp4,txt}
  ```

## Final Verification Wave (4 parallel agents, ALL must APPROVE)

- [ ] F1. Plan Compliance Audit — oracle
- [ ] F2. Code Quality Review — unspecified-high
- [ ] F3. Real Manual QA — unspecified-high (+ playwright)
- [ ] F4. Scope Fidelity Check — deep

## Commit Strategy

- 建议 2-4 个原子提交（执行者按实现节奏）：
  1. `feat(theme): add system/light/dark toggle with early init`
  2. `refactor(ui): introduce toast store and a11y live region`
  3. `fix(a11y): add lightbox focus trap and scroll lock`
  4. `style(layout): desktop-first two-column layout polish`

## Defaults Applied (记录为计划假设)

- 主题规格采用三态 `system/light/dark`（满足“跟随系统”的期望），UI 用 select 实现（复用现有样式）。
- 主题持久化采用 localStorage + `app.html` 首屏注入脚本（不引入 SSR hooks/cookies）。
- 不新增 i18n；仅允许小幅微文案优化提升清晰度。

## Success Criteria

- 暗色模式切换体验稳定（首屏无明显闪烁、刷新保持、system 跟随）
- Lightbox 与 Toast 的可访问性显著提升（键盘可用、live region、回焦、滚动锁）
- 桌面首屏信息层级更清晰、滚动更少
- 代码耦合降低（toasts/theme 不再散落在 +page），重复 SVG 显著减少
