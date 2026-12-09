# About Page Professional Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 `/about/` 重构为匿名、克制、有层级的高端技术履历页面。

**Architecture:** 保留 Astro 单页数据驱动结构和现有全站布局，只调整 `about.astro` 的页面结构、内容聚合方式与局部 CSS。继续使用 `BaseLayout.astro` 现有的字符串映射完成双语支持，不引入组件库或外部字体。

**Tech Stack:** Astro 5、TypeScript、原生 CSS、现有 BaseLayout 国际化机制

## Global Constraints

- 不展示公司、学校或内部项目名称。
- 不引入新 UI 框架或外部字体。
- 保持亮暗主题、中英文模式、响应式布局与键盘可访问性。
- 视觉采用暖白/深海军蓝/低饱和靛蓝，减少渐变、阴影、胶囊标签与装饰性圆角。

---

### Task 1: 重构首屏与能力信息架构

**Files:**
- Modify: `src/pages/about.astro:380-516`
- Modify: `src/layouts/BaseLayout.astro:about-page translation map`

**Interfaces:**
- Consumes: `highlights`、`skillAreas` 页面数据与 `BaseLayout` 字符串翻译机制
- Produces: `.about-hero`、`.expertise-rail`、`.capability-grid` 页面结构

- [ ] **Step 1: 建立结构检查**

运行：

```powershell
rg "about-portrait|capability-card|skill-chip" src/pages/about.astro
```

预期：当前结构仍包含装饰性 portrait、大型能力卡和大量 skill chip。

- [ ] **Step 2: 重构首屏**

将右侧 `about-portrait` 替换为三个匿名能力维度：

```astro
<aside class="expertise-rail" aria-label="专业能力坐标">
  <p class="expertise-kicker">PROFESSIONAL PROFILE</p>
  <ol>
    <li><span>01</span><strong>AI Agent 与智能系统</strong></li>
    <li><span>02</span><strong>数据平台与知识工程</strong></li>
    <li><span>03</span><strong>算法研发与工程交付</strong></li>
  </ol>
</aside>
```

- [ ] **Step 3: 收敛能力区**

将能力区展示收敛为四个能力支柱；每个支柱展示标题、摘要和不超过五个核心主题。移除项目型行、嵌套卡片与胶囊式技能矩阵，不改变底层公开能力事实。

- [ ] **Step 4: 同步中英文映射**

在 `BaseLayout.astro` 中为新增标题和摘要加入完整英文映射，并移除不再渲染的页面专用映射。

- [ ] **Step 5: 运行静态检查**

```powershell
npx astro check
```

预期：无新增 Astro/TypeScript 错误。

### Task 2: 重做方法论、经历和联系区视觉

**Files:**
- Modify: `src/pages/about.astro:518-1420`

**Interfaces:**
- Consumes: `principles`、`timeline` 和现有联系链接
- Produces: `.method-flow`、`.experience-timeline`、编辑式 `.about-cta`

- [ ] **Step 1: 将方法论改为细线流程**

保留现有三步数据，删除独立卡片背景和圆形连接器；使用顶部编号、连续细线和短文案建立顺序。移动端转换为左侧纵向轨道。

- [ ] **Step 2: 将经历区改为时间轴**

为 `.experience-list` 添加左侧轴线和节点，日期、匿名角色、标题与描述保持清晰层级；保留 `white-space: pre-line`。

- [ ] **Step 3: 简化联系区**

删除强渐变和厚重阴影，改为编辑式三栏布局；保留公众号组件和全部公开链接，并降低二维码的视觉权重。

- [ ] **Step 4: 补齐响应式、焦点态与减弱动画**

添加：

```css
@media (prefers-reduced-motion: reduce) {
  .about-hero *,
  .about-cta-links a {
    transition: none;
  }
}
```

保证 760px 以下为单列，交互控件具有清晰 `:focus-visible` 样式。

- [ ] **Step 5: 构建验证**

```powershell
npm run build
```

预期：构建成功并生成 `/about/index.html`。

- [ ] **Step 6: 页面验证**

检查 `/about/` 的桌面与移动端，确认：

- 不存在公司、学校或内部项目名称；
- 首屏、能力、方法论、经历和联系区层级清晰；
- 中英文和亮暗主题正常；
- 无横向滚动和文本截断。
