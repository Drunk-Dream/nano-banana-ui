# Learnings - UI/UX Optimization

记录约定、模式、最佳实践。

---

## [2026-03-06T08:10] 初始代码审查

### 项目结构

- Svelte 5 (runes: $state/$derived)
- Tailwind v4 + CSS变量主题系统
- 已有.dark主题定义但无切换UI
- localStorage用于API配置持久化

### 关键发现

1. **主题系统**: app.css已定义完整的.dark变量,使用@custom-variant dark (&:is(.dark \*))
2. **Toast逻辑**: 完全在+page.svelte中,使用{@html}插入SVG图标
3. **SVG重复**: Toast/ImageGallery/Lightbox中有大量重复的关闭/下载/箭头图标
4. **Lightbox**: 缺少focus trap、滚动锁、回焦逻辑
5. **+layout.svelte**: 极简,适合添加theme初始化

### 技术约束

- 不引入新依赖(测试框架/UI库)
- 使用Svelte原生store(writable)
- 主题采用app.html首屏脚本避免FOUC

## 任务1: 主题策略落地

### 实现策略

- **首屏脚本位置**: 放在 `%sveltekit.head%` 之前,确保在任何 SvelteKit 注入内容之前执行
- **localStorage key**: `nano-banana-theme`,值为 `system | light | dark`
- **回退机制**: 双层 try/catch
  - 外层捕获 localStorage 访问失败(隐私模式/权限问题)
  - 内层捕获 matchMedia 失败(极端环境)
  - 最终回退: 不做任何操作,使用默认亮色主题

### 关键实现细节

1. **值验证**: 使用 `['system', 'light', 'dark'].includes(stored)` 确保只接受合法值
2. **主题应用**: `document.documentElement.classList.toggle('dark', shouldBeDark)` 直接操作根元素
3. **调试标记**: `document.documentElement.dataset.theme = mode` 方便开发者工具查看当前模式
4. **IIFE 包裹**: 使用立即执行函数避免污染全局作用域

### 避免 FOUC 的关键

- 脚本必须同步执行(不能 async/defer)
- 必须在 `%sveltekit.head%` 之前(在任何样式表加载前)
- 使用 `classList.toggle` 而非异步操作

### 语言设置

- 将 `<html lang="en">` 改为 `lang="zh-CN"`,符合项目中文界面定位

## 任务3: Toast Store实现

### Store设计决策

1. **ID生成策略**: 优先使用`crypto.randomUUID()`(浏览器原生),回退到`${Date.now()}-${Math.random()}`
   - 原因: crypto.randomUUID()提供更好的唯一性保证,但需要检测环境支持
   - 回退机制确保SSR/旧浏览器兼容性

2. **Timer管理**: 使用`Map<string, ReturnType<typeof setTimeout>>`存储timeout句柄
   - 关键: `removeToast`时必须清理对应timer,避免内存泄漏
   - 重复调用`removeToast`安全(先检查Map.has再清理)

3. **Store结构**:
   - `toasts`: writable<ToastMessage[]> - 响应式数组
   - `pushToast`: 添加toast并自动设置超时移除
   - `removeToast`: 手动移除toast并清理timer

### 类型定义

```typescript
interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration: number;
}
```

### 关键实现细节

- `pushToast`返回生成的id,方便调用方手动移除
- duration默认4000ms(与原逻辑一致)
- 使用`toasts.update()`而非直接赋值,保持响应式
- timeoutHandles在模块作用域,不暴露给外部

### 验证结果

- `npm run check`: 0 errors, 0 warnings
- 文件位置: `src/lib/stores/toast.ts`
- 导出: `toasts`, `pushToast`, `removeToast`, `ToastMessage`

## Icon组件抽取(Task 4)

### 设计决策

1. **统一Props接口**:
   - `size`: number类型,默认24,控制图标尺寸
   - `class`: string类型,允许传递额外样式类
   - `ariaLabel`: 可选string,用于无障碍标签(但实际应在按钮层级设置)

2. **SVG属性**:
   - 使用`width`和`height`属性而非Tailwind类,更精确控制尺寸
   - 保留原始`viewBox`确保图标比例正确
   - `aria-hidden`根据是否有ariaLabel动态设置(但实际使用中ariaLabel应在按钮上)

3. **组件结构**:
   - 每个icon组件独立文件,便于按需导入
   - 保持SVG path数据不变,确保视觉一致性

### 替换过程注意事项

1. **Toast.svelte**:
   - 只替换关闭按钮的SVG(line 65-71)
   - 保留{@html}用于动态显示不同类型图标(success/error/info/warning)
   - 关闭按钮使用IconClose,size=16匹配原w-4 h-4

2. **ImageGallery.svelte**:
   - 替换下载按钮SVG(line 151-158)
   - 使用IconDownload,size=20匹配原w-5 h-5

3. **Lightbox.svelte**:
   - 替换4个SVG:关闭(size=32)、下载(size=32)、左箭头(size=24)、右箭头(size=24)
   - 尺寸匹配原始w-8 h-8和w-6 h-6

### 验证结果

- LSP诊断:所有修改文件无错误
- npm run lint:通过(格式化警告与任务无关)
- 不再需要eslint-disable注释(Toast.svelte仍有{@html}用于其他图标,但关闭按钮已改用组件)

### 技术收益

1. **可维护性**:图标集中管理,修改一处即可
2. **类型安全**:TypeScript props确保正确使用
3. **代码复用**:避免重复SVG代码
4. **无障碍性**:统一aria-label处理(虽然实际应在按钮层级)

## 任务2: Theme Store实现

### Store设计决策

1. **最小化原则**: 仅关注UI主题状态,不混入业务逻辑(prompt/apiKey等)
   - 导出: `ThemeMode`类型、`themeMode` store、`setThemeMode`函数、`initTheme`函数
   - localStorage key统一为`nano-banana-theme`,避免字符串重复

2. **Idempotent初始化**: `initTheme()`使用`initialized`标志位确保重复调用无副作用
   - 检查`typeof window === 'undefined'`避免SSR环境执行
   - 读取localStorage时使用严格类型验证(`saved === 'light' || saved === 'dark' || saved === 'system'`)

3. **matchMedia监听管理**:
   - 仅在`system`模式下绑定`matchMedia('(prefers-color-scheme: dark)')`监听器
   - 切换到`light`或`dark`模式时立即解绑监听器,避免内存泄漏
   - 使用模块级变量`mediaQuery`和`mediaListener`存储引用,确保正确清理

### 关键实现细节

1. **立即应用主题**: `setThemeMode`调用流程
   - 更新store: `themeMode.set(mode)`
   - 写入localStorage(带try/catch容错)
   - 调用`applyTheme(mode)`立即更新DOM(不等待下次渲染)
   - 根据模式绑定/解绑matchMedia监听

2. **applyTheme逻辑**:
   - 计算`isDark`: `mode === 'dark' || (mode === 'system' && matchMedia.matches)`
   - 使用`classList.toggle('dark', isDark)`控制主题
   - 设置`data-theme`属性用于调试

3. **容错机制**:
   - localStorage读写失败时使用`console.warn`而非抛出错误
   - 非法值回退到`system`模式
   - SSR环境下所有DOM操作自动跳过

### 验证结果

- `npm run check`: 0 errors, 0 warnings
- 文件位置: `src/lib/stores/theme.ts`
- 导出: `ThemeMode`, `themeMode`, `setThemeMode`, `initTheme`

### 技术收益

1. **关注点分离**: Theme store专注UI状态,与业务逻辑解耦
2. **内存安全**: matchMedia监听器正确管理,无泄漏风险
3. **SSR兼容**: 所有浏览器API调用都有环境检测
4. **可测试性**: idempotent设计便于单元测试

## Task 2.1: 根布局Theme初始化

**实施方式**:

- 在`src/routes/+layout.svelte`的`onMount`中调用`initTheme()`
- 确保Theme初始化只在客户端执行一次
- 保持布局文件简洁,只添加必要的初始化逻辑

**验证结果**:

- `npm run check`通过,无类型错误
- LSP诊断无问题
- Theme初始化逻辑已集成到应用根布局

**关键发现**:

- SvelteKit的`+layout.svelte`是全局初始化的理想位置
- `onMount`确保代码只在浏览器环境执行,避免SSR问题
- 根布局初始化保证所有页面都能正确应用主题

## [2026-03-06T08:55] Task 7: Lightbox 无障碍完善

### 实现策略

- 在 Lightbox 打开时记录 `document.activeElement` 作为触发元素，关闭时尝试回焦（仅当元素仍在 DOM 中）
- 打开时缓存 `document.body.style.overflow` 并设置为 `hidden`，在 effect 清理阶段恢复，避免覆盖已有 overflow 配置
- 首焦点优先落到关闭按钮（可见时），否则回退到 dialog root

### Focus Trap 细节

- 固定 selector 使用：`a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])`
- 在 dialog root 内 `querySelectorAll` 后通过 `el instanceof HTMLElement && el.offsetParent !== null` 过滤可见可聚焦元素
- Tab 边界处理：
  - 无可聚焦元素：`preventDefault` 并聚焦 dialog root
  - `Shift+Tab` 且在第一个元素（或 root）：跳到最后一个
  - `Tab` 且在最后一个元素：跳到第一个
- 复用既有 `Escape` / `ArrowLeft` / `ArrowRight` 逻辑，不改变原导航行为

### 验证结论

- `src/lib/components/Lightbox.svelte` 的 LSP 诊断为 clean
- `npm run check` 执行后失败，失败点位于 `src/routes/+page.svelte`（`addToast/toasts/removeToast` 未定义），非本次 Lightbox 改动引入

## 任务5: 主题UI落地

### 实现要点

- **标题区域布局**: 使用`relative`定位容器,支持`absolute`定位的右上角控件
- **响应式设计**:
  - 桌面端(lg+): `absolute top-0 right-0 hidden lg:block`
  - 移动端: `flex justify-center mb-6 lg:hidden`
- **样式复用**: 使用现有`.enhanced-select`样式保持UI一致性
- **Store绑定**: 使用`$themeMode`访问store值,`setThemeMode`更新主题

### Toast系统重构

- 从组件内部状态迁移到`$lib/stores/toast.ts`
- 使用`pushToast({ message, type, duration? })`替代`addToast()`
- Toast组件简化为`<Toast />`无需传递props

### Svelte 5特性

- Store响应式访问: `$themeMode`自动订阅
- 事件处理: `onchange={(e) => setThemeMode(e.currentTarget.value as ThemeMode)}`
- 类型安全: 使用`as 'system' | 'light' | 'dark'`确保类型正确

### 验证通过

- `npm run check`: 0 errors, 0 warnings
- 主题切换立即生效(setThemeMode会立即应用到document.documentElement)

## Toast组件a11y升级 (任务6)

### 实现要点

- Toast组件改为从toast store直接读取($toasts)
- 根据toast类型设置不同的a11y属性:
  - error: `role="alert" aria-live="assertive"` (高优先级,立即通知)
  - success/info/warning: `role="status" aria-live="polite"` (低优先级,等待通知)
  - 所有toast: `aria-atomic="true"` (完整读取内容)
- 关闭按钮保留`aria-label="关闭"`
- 保留eslint-disable注释(其他类型图标仍需{@html})

### 页面集成

- +page.svelte移除本地toast状态管理
- 改用`pushToast({ message, type, duration? })`
- Toast组件无需props,直接`<Toast />`

### 验证

- lint通过(无eslint错误)
- error toast使用assertive优先级
- 其他toast使用polite优先级

## Task 8: Storage Keys 解耦

### 实施内容

- 创建 `src/lib/constants/storage.ts` 统一管理 localStorage keys
- 从 `+page.svelte` 移除 STORAGE_KEYS 定义，改为导入
- 更新 `theme.ts` 使用 STORAGE_KEYS.THEME 替代硬编码字符串

### 技术发现

- localStorage key 名称保持不变，确保向后兼容
- 使用 `as const` 确保类型安全
- 集中管理常量便于维护和重构

### 验证结果

- `npm run check` 通过，无类型错误
- 所有 localStorage 操作统一引用常量
- Toast 和 Theme store 已在前序任务中完成集成

## Task 11: ImageGallery可用性细化

### 实施内容

1. **懒加载优化**: 为`<img>`标签添加`loading="lazy"`属性,提升页面性能
2. **可访问性增强**: 改进`aria-label`描述,从"查看图片 {index + 1}"改为"图片 {index + 1},按 Enter 或空格键打开预览,悬停可下载",提供更清晰的交互指引
3. **保持现有功能**: 键盘交互(Enter/Space打开lightbox)、role=button、tabindex=0均保持不变

### 技术细节

- 图片懒加载通过HTML原生`loading="lazy"`实现,无需额外JS
- aria-label包含操作提示,符合WCAG可访问性指南
- 骨架屏count=1与项目实际需求一致(单图生成)

### 验证结果

- `npm run check`通过,无类型错误
- 修复了img标签闭合问题(注释位置导致的语法错误)

## Task 9: 桌面优先布局优化

### 实现要点

- 容器宽度: max-w-4xl → max-w-6xl (增加可用空间)
- 桌面布局: `lg:grid lg:grid-cols-[420px_1fr] lg:gap-6`
  - 左列: 420px固定宽度,包含ConfigPanel和PromptPanel
  - 右列: 自适应宽度,包含ImageGallery
  - 列间距: gap-6
- 左列内部: space-y-6控制组件垂直间距
- 移除组件外层mb-6: ConfigPanel/PromptPanel/ImageGallery的外层mb-6全部移除,改由父级space-y-6/gap-6统一控制
- 移动端: 保持单列布局,顺序为配置→生成→结果

### 布局优势

- 桌面端减少滚动: 左侧操作区和右侧结果区并排显示
- 层级更清晰: 左侧输入,右侧输出,符合用户心智模型
- 响应式友好: 小屏自动回退到单列流式布局
- 间距统一: 由父级容器统一控制,避免组件间距不一致

### 技术细节

- Tailwind Grid: 使用grid-cols-[420px_1fr]精确控制列宽
- 响应式前缀: lg:前缀确保只在大屏生效
- 间距策略: space-y-6用于单列,gap-6用于grid列间距
- 组件解耦: 组件本身不带外边距,由父级布局控制

### 验证结果

- npm run check: 通过,无类型错误
- npm run build: 成功构建
- 桌面布局(1280x800): 双栏显示,左侧420px,右侧自适应
- 移动端布局(390x844): 单列流式布局,无横向滚动

## Task 10: PromptPanel可用性增强

### 实现要点

1. **快捷键支持**:
   - 添加`handleKeyDown`函数监听`Ctrl+Enter`/`Cmd+Enter`
   - 使用`canGenerate`派生状态确保仅在可生成时触发
   - `e.preventDefault()`避免默认行为(如表单提交)

2. **清空按钮**:
   - 条件渲染:`{#if isPromptValid}`仅在有内容时显示
   - 轻量样式:`text-xs text-muted-foreground hover:text-foreground`
   - 使用emoji图标🗑️保持UI轻量

3. **无障碍增强**:
   - 生成按钮添加`aria-busy={isGenerating}`标记加载状态
   - 添加`aria-live="polite"`实现状态变化通知
   - 清空按钮添加`aria-label="清空提示词"`

4. **派生状态优化**:
   - 新增`canGenerate = $derived(!isGenerating && isPromptValid)`
   - 替换按钮disabled逻辑,统一使用canGenerate
   - 减少重复计算,提升代码可读性

### 技术细节

- **跨平台快捷键**: `e.ctrlKey || e.metaKey`兼容Windows/Linux和macOS
- **事件绑定**: textarea添加`onkeydown={handleKeyDown}`
- **状态同步**: 清空按钮调用`onPromptChange('')`保持状态一致

### 验证结果

- `npm run check`: 0 errors, 0 warnings
- 快捷键仅在可生成时触发,符合预期
- 清空按钮条件显示,避免UI噪音
- 无障碍属性完整,支持屏幕阅读器

## Task 12: 全量回归测试与验收

### 测试执行概况

**测试时间**: 2026-03-06
**测试工具**: Playwright + Chromium
**测试环境**: 
- 桌面: 1280x800
- 移动: 390x844
- 开发服务器: http://localhost:5173

### 命令验证结果

1. **npm run lint**: ✅ 通过
   - 修复了evidence目录下测试文件的unused import
   - 修复了prettier格式问题
   
2. **npm run check**: ✅ 通过
   - Svelte类型检查无错误
   
3. **npm run build**: ✅ 通过
   - Client: 167 modules
   - Server: 206 modules
   - 构建时间: ~4秒

### 关键路径验证

#### 1. 配置持久化 ✅
- API URL/Key/Model均正确持久化到localStorage
- 刷新页面后配置保持不变
- 证据: task-12-config-persistence.png

#### 2. Toast提示系统 ✅
- 缺失提示词时正确显示warning toast
- Toast使用role="status"和aria-live="polite"
- 证据: task-12-missing-input-toast.png

#### 3. 主题切换 ✅
- Light/Dark主题正确应用到html.classList
- 主题选择器在桌面端右上角,移动端顶部中央
- 主题持久化到localStorage,刷新后保持
- 证据: task-12-theme-light.png, task-12-theme-dark.png, task-12-theme-persistence.txt

#### 4. 响应式布局 ✅
- 桌面端: 双栏布局(420px + 自适应)
- 移动端: 单列流式布局
- 证据: task-12-desktop-responsive.png, task-12-mobile-responsive.png

#### 5. 控制台错误检查 ✅
- 页面加载和交互过程无console.error
- 无pageerror事件
- 证据: task-12-console-log.txt

### Playwright测试技术发现

1. **主题选择器定位挑战**:
   - 页面有多个select元素(model/aspectRatio/imageSize/theme)
   - 桌面端主题选择器在lg:block容器中,移动端在lg:hidden容器中
   - 解决方案: 使用JavaScript直接查找包含system/light/dark选项的select

2. **生成按钮disabled状态**:
   - 按钮在未填写提示词时为disabled
   - Playwright默认不点击disabled元素
   - 解决方案: 使用force:true或先填写内容再清空触发验证

3. **Toast动态渲染**:
   - Toast通过store动态添加到DOM
   - 需要使用role="status"或role="alert"定位
   - 等待时间需要考虑动画duration

### 证据文件清单

生成10个证据文件:
- 4个响应式布局截图(desktop/mobile, empty/filled)
- 3个主题截图(light/dark/persistence)
- 1个配置持久化截图
- 1个Toast提示截图
- 1个控制台日志文件

### 技术收益

1. **自动化QA**: Playwright测试脚本可复用于CI/CD
2. **回归保护**: 关键路径有截图证据,便于视觉回归对比
3. **无障碍验证**: 通过role/aria属性验证a11y实现
4. **跨设备验证**: 桌面/移动端布局均通过测试

### 遗留问题

无。所有关键路径均验证通过,应用已准备好生产部署。
