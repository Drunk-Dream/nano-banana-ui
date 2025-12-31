# Nano Banana UI

基于 SvelteKit 开发的 Google Gemini API 图片生成前端界面。

## 功能特性

- ✨ **灵活配置**：支持自定义 API URL（可使用中转服务）和模型选择
- 🎨 **多种选项**：支持多种宽高比（1:1、9:16、16:9、3:4、4:3）
- 🖼️ **批量生成**：一次生成 1-4 张图片
- 💾 **设置持久化**：API 配置自动保存到 localStorage
- 📥 **一键下载**：支持下载生成的图片
- 🎯 **中文界面**：完全中文化的用户界面

## 技术栈

- [SvelteKit](https://kit.svelte.dev/) - 前端框架
- [TailwindCSS](https://tailwindcss.com/) - CSS 框架
- TypeScript - 类型安全

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

应用将在 http://localhost:5173/ 启动。

### 构建生产版本

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

## 使用说明

### 1. 配置 API

在 **API 配置** 面板中填写：

- **API 地址**：Google Gemini API 的地址，默认为 `https://generativelanguage.googleapis.com/v1beta`
  - 支持使用中转服务，只需替换为中转服务的 URL
- **API 密钥**：您的 Google API Key
  - 获取方式：访问 [Google AI Studio](https://aistudio.google.com/app/apikey)
- **模型选择**：选择要使用的 Gemini 模型
  - `gemini-2.0-flash-exp-image-generation` (Nano Banana)
  - `gemini-3-pro-preview` (Nano Banana Pro)

### 2. 生成图片

在 **图片生成** 面板中：

1. 输入提示词（例如："一只可爱的猫咪在花园里玩耍"）
2. 选择宽高比
3. 选择生成数量（1-4 张）
4. 点击 **生成图片** 按钮

### 3. 下载图片

图片生成后会显示在页面底部，鼠标悬停在图片上会显示 **下载图片** 按钮。

## API 参考

本项目使用 Google Gemini API 的图片生成功能。更多信息请参考：
https://ai.google.dev/gemini-api/docs/image-generation

## 项目结构

```
nano-banana-ui/
├── src/
│   ├── lib/
│   │   ├── api.ts                    # API 调用逻辑
│   │   └── components/
│   │       ├── ConfigPanel.svelte    # 配置面板组件
│   │       ├── PromptPanel.svelte    # 提示词输入组件
│   │       └── ImageGallery.svelte   # 图片展示组件
│   ├── routes/
│   │   ├── +layout.svelte            # 布局文件
│   │   └── +page.svelte              # 主页面
│   └── app.css                       # 全局样式
├── static/                           # 静态资源
├── package.json
├── svelte.config.js
├── tailwind.config.js
├── postcss.config.js
└── vite.config.ts
```

## 注意事项

- API 密钥会保存在浏览器的 localStorage 中，请勿在公共设备上使用
- 生成图片需要消耗 API 配额，请合理使用
- 确保您的 API Key 有足够的权限访问 Gemini 图片生成 API

## 许可证

MIT License
