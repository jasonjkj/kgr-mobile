# KGR 微信小程序迁移踩坑记录

> 项目：kgr（Expo/React Native 凯格尔训练应用）→ 小程序版（原生微信小程序）
> 迁移日期：2026-07-14
> 源项目：React 19 + Expo SDK 55 + Reanimated + expo-speech/haptics/keep-awake
> 目标项目：原生小程序 + MobX-miniprogram + CSS @keyframes + 预录音频

本文档记录迁移过程中实际遇到的所有问题、根因、解决方案，供后续同类项目参考。

---

## 一、构建与依赖问题

### 1.1 mobx-miniprogram 找不到模块

**现象**
```
MiniProgramError
module 'utils/mobx-miniprogram.js' is not defined, require args is 'mobx-miniprogram'
```

**根因**
- `npm install mobx-miniprogram` 后，包安装在 `node_modules/mobx-miniprogram/`
- 微信小程序**不直接使用 node_modules**，需要构建 `miniprogram_npm/` 目录
- 微信开发者工具的"工具 → 构建 npm"在 macOS 上偶尔卡死或不触发
- 即便构建成功，`mobx-miniprogram` 的 `package.json` `main` 字段指向 `dist/mobx.cjs.production.min.js`
- **微信小程序不支持 `.cjs` 后缀**，require 时找不到文件

**解决方案**
手动构建 `miniprogram_npm/`：

```bash
# 1. 创建目录
mkdir -p miniprogram_npm/mobx-miniprogram
mkdir -p miniprogram_npm/mobx-miniprogram-bindings

# 2. 复制 production min 文件并重命名为 index.js（去掉 .cjs 后缀）
cp node_modules/mobx-miniprogram/dist/mobx.cjs.production.min.js \
   miniprogram_npm/mobx-miniprogram/index.js

cp node_modules/mobx-miniprogram-bindings/dist/index.js \
   miniprogram_npm/mobx-miniprogram-bindings/index.js

# 3. 每个 npm 包需要 package.json 声明 main 字段
cat > miniprogram_npm/mobx-miniprogram/package.json << 'EOF'
{
  "name": "mobx-miniprogram",
  "version": "6.12.3",
  "main": "index.js"
}
EOF
```

**验证**
```bash
ls miniprogram_npm/mobx-miniprogram/
# index.js  package.json
```

**教训**
- 不要依赖微信开发者工具的"构建 npm"按钮，CI/CD 环境没这个
- 手动构建 `miniprogram_npm/` 后提交到 git，避免每次 clone 都重新构建
- `.cjs` 后缀在小程序中无效，必须改名为 `.js`

---

### 1.2 主包 JS 检查未通过

**现象**
微信开发者工具编译时报警告：
```
主包内不应存在主包未使用的 JS 文件：utils/audio.js
```

**根因**
- `utils/audio.js` 只在分包训练页用到
- 主包不能包含分包独占的代码（小程序分包隔离规则）

**解决方案**
把 `utils/audio.js` 移到分包目录：
```
utils/audio.js                       ← 删除
subpackages/training/utils/audio.js  ← 移到这里
```

同时更新训练页的引用路径（少 2 层 `../`）：
```javascript
// 修改前（错）：从训练页到 utils/audio.js
const audio = require('../../../../utils/audio');

// 修改后（对）：从训练页到分包内的 utils/audio.js
const audio = require('../../utils/audio');
```

**教训**
- 分包独占的代码必须放在分包目录下，不能放主包
- 主包的 utils/services 只能放被主包页面用到的代码
- 移动文件后必须同步更新引用路径，**数清楚相对路径的层级**

---

## 二、状态管理问题（MobX-miniprogram 时序坑）

### 2.1 createStoreBindings 后 this.data.config 为 undefined

**现象**
练习页、训练页、设置页打开后**完全空白**，所有文案变量都是空字符串，但页面骨架（容器、按钮）正常渲染。

**根因**
`mobx-miniprogram-bindings` 的 `createStoreBindings` 在 onLoad 中调用：

```javascript
onLoad() {
  this.storeBindings = createStoreBindings(this, {
    store,
    fields: ['config'],   // ← 绑定 config 字段
  });
  this.refreshUi();        // ← 立即读 this.data.config
}

refreshUi() {
  const { config } = this.data;  // ← undefined！
  const basePlan = config.plans.find(...)  // ← 报错或返回 undefined
  if (!basePlan) return;          // ← 直接 return，不调用 setData
}
```

`createStoreBindings` 的 fields 绑定**是异步初始化的**——它会订阅 MobX reaction，但首次同步发生在下一个微任务，不是同步的。所以 `this.data.config` 在 onLoad 同步阶段还是 undefined。

**对比首页（正常）**
首页也用了 `createStoreBindings({ fields: ['history'] })`，但首页 `updateCalendar()` 直接读 `store.history`（不经过 this.data），所以没踩坑：

```javascript
// 首页（对）：直接读 store，不依赖 this.data
const history = (store && store.history) || [];
```

**解决方案**
在 onLoad 中显式 `setData` 注入 config：

```javascript
onLoad() {
  this.storeBindings = createStoreBindings(this, {
    store,
    fields: ['config'],
  });
  // 显式注入，避免 fields 绑定初始化时序问题
  this.setData({ config: store.config });
  this.refreshUi();
}
```

或者更彻底的方案：**所有读 config 的地方都直接读 `store.config`**，不经过 `this.data`。

**教训**
- `mobx-miniprogram-bindings` 的 fields 绑定**不是同步的**
- onLoad 同步阶段读 `this.data.xxx`（绑定字段）会拿到 undefined
- 修复方式二选一：
  - **方案 A**：onLoad 中显式 `setData({ xxx: store.xxx })`
  - **方案 B**：所有读取直接用 `store.xxx`，不用 `this.data.xxx`（推荐，更干净）

**受影响页面**
| 页面 | 问题 | 修复方式 |
|------|------|---------|
| `pages/practice/index.js` | refreshUi 读 this.data.config | 方案 A |
| `subpackages/training/pages/training/training.js` | onLoad 读 this.data.config | 方案 B（全部改 store.config） |
| `pages/settings/index.js` | syncFromStore 读 this.data.config | 方案 A |

---

## 三、样式与布局问题

### 3.1 flex + align-items:center 导致子元素 width:100% 失效

**现象**
首页"跟练"和"修改计划"按钮**只占文字自身宽度**，没有撑满容器。

**根因**
WXSS 严格遵循 CSS 标准（不像 React Native 的 flexbox 有自己的语义）：

```css
/* 错误写法 */
.actions {
  display: flex;
  flex-direction: column;
  align-items: center;  /* ← 子元素 width:100% 失效！ */
}
.app-button .btn {
  width: 100%;  /* ← 被压缩到内容宽度 */
}
```

在 CSS flexbox 中，`align-items: center` 会让 cross-axis 方向的子元素按**内容宽度**显示，`width: 100%` 被忽略。React Native 的 flexbox 不是这样——RN 中 `width: 100%` 始终生效。

**解决方案**
去掉 `display: flex; align-items: center`，改用块级布局：

```css
/* 正确写法 */
.actions {
  padding: 0 40rpx;
  margin-top: 60rpx;
  /* 不用 flex，子元素按块级流布局 */
}

.status-text {
  text-align: center;  /* 用 text-align 居中文字 */
  margin-bottom: 40rpx;
}
```

**训练页底部按钮同样问题**
两个按钮并排时，用 `flex: 1` 让它们平分宽度：

```css
.button-container {
  display: flex;
  flex-direction: row;
  width: 88%;
  margin: 60rpx auto 0 auto;
  gap: 24rpx;
  /* 不用 justify-content: center */
}

.action-btn {
  flex: 1;  /* ← 平分宽度 */
}
```

**教训**
- **RN 和 Web/CSS 的 flexbox 行为不同**：RN 的 `alignItems: center` + `width: 100%` 会让子元素撑满；Web 不会
- 迁移时不要直接照搬 RN 的 flex 样式，要验证 CSS 实际行为
- 通用规则：**不要在 `flex + align-items:center` 容器中指望子元素 `width:100%` 撑满**

---

### 3.2 app-button 组件颜色方案错误

**现象**
按钮颜色和原项目不一致，多次返工。

**根因**
没有第一时间**仔细对照原项目 `AppButton.tsx` 源码**，凭印象写样式。

**原项目 AppButton.tsx 源码**
```javascript
button: {
  backgroundColor: colors.primary,           // #F4A7B9 粉色背景
  borderWidth: 2,
  borderColor: "rgba(224, 138, 156, 0.4)",   // 粉色半透明边框
  paddingVertical: 18,
  borderRadius: 16,
},
secondaryButton: {
  backgroundColor: "transparent",            // 透明背景
  borderWidth: 1.5,
  borderColor: colors.primary,               // 粉色边框
},
buttonText: {
  color: colors.text.light,                  // 白色文字
},
secondaryButtonText: {
  color: colors.primary,                     // 粉色文字
},
```

**最终正确实现**（rpx 换算 1px ≈ 2rpx）

```css
.btn-primary {
  background-color: #F4A7B9;
  border: 4rpx solid rgba(224, 138, 156, 0.4);
}
.btn-secondary {
  background-color: transparent;
  border: 3rpx solid #F4A7B9;
}
.btn-text {
  color: #FFFFFF;
}
.btn-text-secondary {
  color: #F4A7B9;
}
/* 共用 */
.btn {
  padding: 36rpx 0;
  border-radius: 32rpx;
}
```

**教训**
- 迁移样式时**第一步就打开原项目源码对照**，不要凭印象
- secondary 按钮是"描边按钮"（transparent + border），不是"浅色填充按钮"
- rpx 换算：1px ≈ 2rpx（基于 750rpx 设计稿宽度）

---

### 3.3 page-top-bar 返回按钮太大

**现象**
左上角返回按钮（"‹"圆形）显得过大，违和。

**根因**
- 原项目 HeaderBackButton：44x44 圆角 22 + chevron-back 图标 size 24
- 我用了 88rpx + 56rpx 文字"‹"
- 文字"‹"比矢量图标视觉上更大，88rpx 按钮在小屏幕上占比过高

**解决方案**
缩小按钮和文字：
```css
.back-btn {
  width: 72rpx;       /* 从 88rpx → 72rpx */
  height: 72rpx;
  border-radius: 36rpx;
}
.back-icon {
  font-size: 40rpx;   /* 从 56rpx → 40rpx */
}
```

**教训**
- 用字符（"‹" "›" "×"）代替图标时，字号要比图标 size 小 20-30%
- 视觉感受和像素值不是 1:1 对应的，需要在真机/模拟器上反复调整

---

## 四、路径与配置问题

### 4.1 app.json 页面路径与文件名不匹配

**现象**
点击"跟练"跳转到练习页时白屏，找不到页面。

**根因**
- 训练页和练习页的文件名是 `index.js/json/wxml/wxss`
- 但 `app.json` 中配置的是 `pages/practice/practice` 和 `pages/settings/settings`
- 微信小程序按 app.json 的路径查找文件，找不到 `practice.js` 就报错

**解决方案**
修改 `app.json`，路径与文件名对齐：
```json
{
  "pages": [
    "pages/index/index",
    "pages/record/record",
    "pages/profile/profile",
    "pages/settings/index",      ← 从 settings 改为 index
    "pages/practice/index"       ← 从 practice 改为 index
  ],
  "preloadRule": {
    "pages/practice/index": {    ← 同步修改
      "network": "all",
      "packages": ["subpackages/training"]
    }
  }
}
```

同时检查所有 `wx.navigateTo` 的 url 路径是否匹配。

**教训**
- 小程序文件命名建议**统一用 index.*** 或**统一用目录名.***
- 混用时 app.json 路径必须与实际文件名严格对齐
- 多人协作时在 AGENTS.md 里写明命名约定

---

### 4.2 分包内引用路径数错层级

**现象**
```
module 'subpackages/utils/audio.js' is not defined, require args is '../../../utils/audio'
```

**根因**
训练页在 `subpackages/training/pages/training/training.js`，audio.js 在 `subpackages/training/utils/audio.js`。

数路径层级：
```
training.js 位置: subpackages/training/pages/training/
audio.js 位置:    subpackages/training/utils/

../         → subpackages/training/pages/
../../      → subpackages/training/
../../utils/audio  → subpackages/training/utils/audio.js ✓ (2 层)

../../../utils/audio  → subpackages/utils/audio.js ✗ (3 层，多了一层)
```

我数错了一层，多写了一个 `../`。

**解决方案**
```javascript
// 错：3 层 ../
const audio = require('../../../utils/audio');

// 对：2 层 ../
const audio = require('../../utils/audio');
```

**教训**
- 数相对路径时**从文件所在目录开始数**，不是从项目根
- 推荐用绝对路径（小程序支持 `/subpackages/training/utils/audio`），避免数错
- 改文件位置后立即检查所有 require 路径

---

## 五、i18n 与数据绑定问题

### 5.1 formatMessage 占位符未替换

**现象**
训练页显示 `第1/1组：{tighten}s 收 + {relax}s 放 + {rest}s 休`，占位符没替换成实际数字。

**根因**
i18n 模板有 5 个占位符，但 `formatMessage` 只传了 2 个：

```javascript
// i18n 模板
"training.phaseInfo.active.line1": "第{current}/{total}组：{tighten}s 收 + {relax}s 放 + {rest}s 休"

// 错误调用：只传 current 和 total
line1 = formatMessage('training.phaseInfo.active.line1', {
  current: currentGroupIndex + 1,
  total: this.adjustedGroups.length,
  // tighten/relax/rest 没传！
});
```

**解决方案**
补全所有占位符参数：
```javascript
line1 = formatMessage('training.phaseInfo.active.line1', {
  current: currentGroupIndex + 1,
  total: this.adjustedGroups.length,
  tighten: g.tightenSeconds,
  relax: g.relaxSeconds,
  rest: g.restSeconds,
});
```

**教训**
- 自建 i18n 的 `formatMessage` 不会校验占位符完整性，漏传就显示原文
- 可以加个开发环境警告：模板里有 `{xxx}` 但 params 里没传时 console.warn
- 迁移时把每个 i18n key 的占位符列表列出来，对照调用方逐一核对

---

## 六、社区常见问题（参考）

以下是搜索社区资料整理的 RN → 小程序迁移常见坑，本项目未全部遇到但值得注意：

### 6.1 Image 组件适配
- RN 的 `Image` 在小程序中可能无法加载本地资源
- 远程图片需要在小程序后台配置 downloadFile 域名白名单
- 替代方案：用 `<image>` 标签 + `src` 属性

### 6.2 FlatList 性能下降
- RN FlatList 在小程序中性能可能下降
- 替代方案：用 `scroll-view` + `wx:for` + `bindscrolltolower` 实现分页

### 6.3 Animated 动画系统
- RN Animated 在小程序中部分支持
- 替代方案：CSS `@keyframes` + `animation` 属性
- 复杂手势动画：考虑用 Skyline 渲染引擎

### 6.4 StyleSheet 适配
- WXSS 不完全等于 CSS，部分属性不支持
- 单位用 `rpx`（响应式像素）而非 `px`
- `:active` 伪类不支持，用 `hover-class` 替代

### 6.5 NativeModules 不支持
- RN 的 NativeModules 在小程序中完全不可用
- 替代方案：用小程序原生 API（`wx.*`）或插件市场找对应插件

### 6.6 包体积限制
- 主包 ≤ 2MB，总分包 ≤ 20MB
- 字体文件（ttf）通常很大，需要子集化或用系统字体
- 图片资源用 CDN 或小程序云存储，不要打包进主包

---

## 七、迁移检查清单

迁移完成后逐项检查：

### 构建检查
- [ ] `miniprogram_npm/` 已构建（手动或工具构建）
- [ ] `.cjs` 后缀文件已改名为 `.js`
- [ ] 主包不包含分包独占代码
- [ ] 包体积：主包 < 2MB，分包 < 2MB

### 路径检查
- [ ] `app.json` 页面路径与实际文件名一致
- [ ] 所有 `wx.navigateTo` 的 url 路径正确
- [ ] 所有 `require` 相对路径层级正确（分包内引用尤其注意）
- [ ] `preloadRule` 中的页面路径正确

### 状态管理检查
- [ ] `createStoreBindings` 后**不立即读** `this.data.xxx`（绑定字段）
- [ ] 或者在 onLoad 中显式 `setData({ xxx: store.xxx })`
- [ ] 推荐方案：所有读取直接用 `store.xxx`，不经过 `this.data`

### 样式检查
- [ ] 没有 `flex + align-items:center` + 子元素 `width:100%` 的组合
- [ ] 按钮颜色/边框/padding 对照原项目源码精确匹配
- [ ] rpx 单位（不是 px）
- [ ] 字符图标（"‹" "›"）字号比矢量图标小 20-30%

### i18n 检查
- [ ] 每个 `formatMessage` 调用的 params 包含模板中所有占位符
- [ ] 语言文件 key 完整（无遗漏）

### 功能检查
- [ ] TabBar 三个页面正常切换
- [ ] 首页日历渲染、月份切换、打卡标记
- [ ] 练习页倒计时 3-2-1-开始
- [ ] 训练页倒计时引擎、阶段切换、音频播放、振动、屏幕常亮
- [ ] 训练完成庆祝弹窗 + 训练记录写入 + 自动升级
- [ ] 设置页模式切换、难度选择、参数编辑
- [ ] 记录页列表渲染、分页加载
- [ ] 我的页头像、菜单、清除历史
- [ ] 分享打卡 `onShareAppMessage`

---

## 八、关键决策回顾

| 决策点 | 选择 | 理由 |
|--------|------|------|
| 技术路线 | 原生小程序（非 Taro/uni-app） | 9 页面 6 组件，重写成本可控；性能最优 |
| 状态管理 | MobX-miniprogram | 响应式，最接近 React Context 体验 |
| 字体 | 系统字体（弃用原品牌字体） | 3 个 ttf 共 4.5MB 超主包限制 |
| 语音 | 预录 mp3 + innerAudioContext | 小程序无原生 TTS |
| 动画 | CSS @keyframes | 替代 Reanimated |
| 振动 | wx.vibrateShort | 替代 expo-haptics |
| 分包 | 训练会话页 + 音频独立分包 | 主包控制 < 2MB |

---

## 九、参考资料

- [微信小程序官方文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
- [mobx-miniprogram GitHub](https://github.com/wechat-miniprogram/mobx-miniprogram)
- [Alita RN 转小程序限制](https://blog.csdn.net/gitblog_00327/article/details/156702240)
- [RN 开发小程序常见问题](https://ask.csdn.net/questions/8743698)
- [mobx-miniprogram 使用教程](https://blog.csdn.net/weixin_43106777/article/details/152929202)

---

**文档维护**：迁移过程中遇到新问题，请追加到对应章节。
