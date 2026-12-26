# 凯格尔节拍器（kgr）

> 面向盆底肌训练习惯的 Expo（React Native）多端应用：按计划走「收紧 → 放松 → 组间休息」，自动计时、语音与振动提示并记录打卡。
> Kegel training metronome built with Expo / React Native. 同一项目的微信小程序版见 [kgr-miniprogram](https://github.com/jasonjkj/kgr-miniprogram)。

---

## 适合谁 / 不适合谁

**适合**：想按固定节奏做盆底肌训练、需要月历打卡记录的人；想参考 Expo Router + 状态机 + 本地持久化实现小工具的开发者。  
**不适合**：寻找医疗诊断、治疗方案或个体化康复处方的人；需要账号体系、云同步、社交或定时提醒的场景（本仓库不包含）。

---

## 它解决什么

1. **训练节拍不靠默数**：收紧、放松、组间休息按方案自动推进，配合语音、振动与动画提示。
2. **难度循序渐进**：内置 Lv1–Lv10 十档默认计划，另有久坐恢复、产后巩固、休闲模式与可编辑的自定义方案（最多 4 组）。
3. **打卡看得见**：训练完成后写入本地记录，首页月历标出已打卡日期，记录页汇总今日 / 本周次数。
4. **本地优先、中英双语**：数据只存设备本地（AsyncStorage），无账号、无后端、无网络请求；界面可切换简体中文 / 英文。

---

## 页面与功能清单

| 页面 | 做什么 | 状态 |
|---|---|---|
| 首页 `app/(tabs)/index.tsx` | 月历打卡视图、今日状态、进入「跟练 / 修改计划」 | Stable |
| 记录 `app/(tabs)/record.tsx` | 训练明细列表（日期、方案、时长）与今日 / 本周统计 | Stable |
| 我的 `app/(tabs)/profile.tsx` | 头像、语言切换、关于 / 了解凯格尔 / 意见反馈 / 清除历史 | Stable |
| 修改计划 `app/settings.tsx` | 默认方案与难度切换、自动升级开关、自定义方案参数编辑 | Stable |
| 练习准备 `app/practice.tsx` | 训练前提示、本次计划摘要、3-2-1 倒计时 | Stable |
| 训练会话 `app/training.tsx` | 三阶段倒计时、动画圆、语音 / 振动 / 屏幕常亮、暂停 / 退出、完成记录 | Stable |

> **状态说明**：Stable = 主流程可运行、页面与状态机已接通；Experimental = 仍在打磨、接口可能变动（本仓库当前无 Experimental 页面）。

---

## 一次最小走通

1. 安装依赖并启动开发服务器（见「安装」）。
2. 在 Expo Go 或模拟器打开应用，首页显示当月日历。
3. 点「跟练」进入练习准备页，点「开始，Go」走完 3-2-1 倒计时。
4. 训练会话按「收紧 → 放松 → 组间休息」自动推进，中途可暂停或退出。
5. 完成后回到首页，对应日期变为已打卡；「记录」页出现本次训练明细。

---

## 安装

环境要求：Node.js 20+ 与 npm；手机端可安装 [Expo Go](https://expo.dev/go)，或使用 Android / iOS 模拟器。

### macOS / Linux

```bash
git clone https://github.com/jasonjkj/kgr-mobile.git
cd kgr-mobile
npm install
```

### Windows（PowerShell / CMD）

```powershell
git clone https://github.com/jasonjkj/kgr-mobile.git
cd kgr-mobile
npm install
```

安装可重复执行；随后任选一种启动方式：

```bash
npx expo start
```

终端出现二维码后，Android 用 Expo Go 扫码、iOS 用相机扫码，或按 `a` / `i` 打开模拟器。

Web 预览（可选）：

```bash
npx expo start --web
```

---

## 验证安装

在仓库根目录执行（已实测）：

```bash
node -e "JSON.parse(require('fs').readFileSync('app.json','utf8')); console.log('app.json OK')"
# 期望输出：app.json OK

node -e "const p=require('./package.json'); console.log(p.name, p.dependencies.expo)"
# 期望输出：kgr ~55.0.0
```

---

## 术语表

| 词 | 意思 |
|---|---|
| kgr | 项目代号（Kegel 训练节拍器） |
| 收紧 / 放松 | 一次收缩与一次舒张，合起来算一次重复 |
| 组间休息 | 一组重复完成后的休息阶段 |
| 方案 | 若干组「收紧秒数 / 放松秒数 / 休息秒数 / 次数」的集合 |
| 打卡 | 完成一次训练后在本地写入一条训练记录 |
| 自动升级难度 | 完成默认计划后自动切到下一级的开关 |

---

## 能力边界 / 它不是什么

- 纯本地应用：不联网、无账号、无云端同步；训练数据保存在设备 AsyncStorage 中，卸载应用即丢失。
- 不提供医疗诊断、治疗建议或个体化康复方案；感到疲劳或不适请立刻停止并咨询专业人员。
- 不包含定时提醒推送、社交分享、数据导出 / 导入。
- **不是**：医疗器械或受监管的健康服务，也不保证对每个人都适用。

---

## 目录结构与读序

```text
app/                 # Expo Router 页面：(tabs) 三个 Tab + practice / training / settings
components/          # 通用组件（按钮、顶栏、标题等）
lib/                 # 状态与业务：app-store（AsyncStorage 持久化）、training-config、training-session、theme
assets/              # 字体、图标、动画资源、中英文文案（assets/lang）
app.json / eas.json  # Expo 应用配置与 EAS 构建 profile
```

读序：`README.md` → `lib/training-config.ts`（计划数据）→ `lib/training-session.ts`（阶段状态机）→ `app/training.tsx`（训练会话）→ `app/(tabs)/index.tsx`（首页打卡）。

---

## 可选集成与致谢

- 基于 [Expo](https://expo.dev)、[React Native](https://reactnative.dev)、[Expo Router](https://docs.expo.dev/router/introduction/)、[React Intl](https://formatjs.github.io/)、[Reanimated](https://docs.swmansion.com/react-native-reanimated/) 等开源项目。
- 同一项目的微信小程序版本：[kgr-miniprogram](https://github.com/jasonjkj/kgr-miniprogram)。

---

## License

[MIT](./LICENSE) © 2026 jasonjkj

> 字体资源：`assets/fonts/NotoSansSC-*.ttf` 为 Noto Sans SC（Light / Regular / Bold），采用 SIL Open Font License 1.1 开源协议，许可全文见 `assets/fonts/OFL.txt`。