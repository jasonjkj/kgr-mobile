# 打包与发布指南

本文档说明三个发布出口的操作方式，命令均基于仓库现有配置：

- Expo 安卓 APK：EAS 云打包（本仓）
- APK 产物：GitHub Release（维护者仓库）
- 微信小程序：微信开发者工具编译与上传（小程序版独立仓库）

---

## 一、Expo 安卓 APK（EAS 云打包）

### 1. 前置条件

- 在本仓根目录执行，先安装依赖（如尚未安装）：

  ```bash
  npm install
  ```

- 登录 EAS 账号并确认身份：

  ```bash
  npx eas-cli@latest login
  npx eas-cli@latest whoami
  ```

- `eas.json` 要求 EAS CLI `>= 16.0.0`，使用 `npx eas-cli@latest` 即可满足。
- 本仓（公开镜像）不包含 EAS 项目绑定（`app.json` 无 `extra.eas.projectId`）；首次打包请先执行 `npx eas-cli@latest init` 关联你自己的 EAS 项目。
- 检查 `eas.json` 中 APK 对应的 profile：

  | profile | 用途 | 关键配置 |
  | --- | --- | --- |
  | `development` | 开发调试（development client） | `developmentClient: true`，非发布产物 |
  | `preview` | 内部测试 APK | `distribution: internal`，`android.buildType: apk` |
  | `production-apk` | 正式发布 APK | `distribution: internal`，`android.buildType: apk` |
  | `production` | 应用商店包（默认 AAB） | `autoIncrement: true`，未指定 APK |

  打 APK 用 `preview`（测试）或 `production-apk`（正式），不要用 `production`（默认产出 AAB）。

### 2. 执行云打包

```bash
# 正式发布用 APK
npx eas-cli@latest build --platform android --profile production-apk

# 内部测试用 APK
npx eas-cli@latest build --platform android --profile preview
```

说明：

- `package.json` 中没有自定义打包脚本，直接使用 `eas-cli` 命令。
- `eas.json` 中 `cli.appVersionSource` 为 `remote`，版本号/versionCode 由 EAS 远端管理；仅 `production` 开启了 `autoIncrement`，`production-apk` 不会自动递增。
- Android 签名 keystore 由 EAS 云端管理；本地不要提交 `.jks` / `.keystore` / `credentials.json` 等签名文件（`.gitignore` 已忽略 `*.jks`、`*.p8`、`*.p12`、`*.key`）。

### 3. 等待构建并下载 APK

- 提交后终端会输出构建详情链接（`https://expo.dev/...`），在网页中等待构建完成后点击 Download 下载 APK。
- 也可通过 CLI 查看构建记录：

  ```bash
  npx eas-cli@latest build:list --platform android --limit 5
  npx eas-cli@latest build:view <build-id>
  ```

- 下载后建议校验文件并记录 SHA-256（写入 Release 说明）：

  ```bash
  shasum -a 256 <apk-file>.apk
  ```

- 可选：连接安卓设备后安装验证：

  ```bash
  adb install <apk-file>.apk
  ```

---

## 二、APK 产物发布到 GitHub Release

### 1. 确认仓库可见性

- 本仓只同步源码与使用文档，不放 APK 等签名产物与内部发布说明。
- 如需发布 APK，请在你自己维护的仓库中操作；发布前先确认仓库可见性与权限（`gh` 或 GitHub 网页均可查看）：

  ```bash
  git remote -v
  gh repo view --json isPrivate,nameWithOwner
  ```

- 若 `isPrivate` 为 `false`，先确认是否确实要公开 APK 与发布说明。

### 2. 打版本号与标签

- `app.json` 的 `expo.version` 与 `package.json` 的 `version` 保持一致（当前为 `1.0.0`），发版前按需同步修改后再提交。
- 在本仓创建并推送标签（仅在明确授权推送时执行）：

  ```bash
  git tag -a v1.0.0 -m "kgr v1.0.0"
  git push origin v1.0.0
  ```

### 3. 创建 Release 并上传 APK

方式 A：GitHub CLI（推荐）

```bash
gh release create v1.0.0 <apk-file>.apk \
  --title "kgr v1.0.0" \
  --notes-file <release-notes.md>
```

方式 B：GitHub 网页

1. 打开仓库 → Releases → Draft a new release
2. 选择刚推送的 tag（如 `v1.0.0`）
3. 填写标题与发布说明
4. 将 APK 拖入附件区域后发布

### 4. 发布说明内容建议

- 版本号与发布日期
- 变更摘要（新增 / 修复 / 已知问题）
- 安装方式（允许未知来源安装 / `adb install`）
- APK 文件名与 SHA-256 校验值

### 5. 注意事项

- **发布范围**：签名产物与内部发布说明不入本仓（`kgr-mobile` 只同步源码与使用文档），请放到你自己的维护仓或 Release。
- **不泄露敏感信息**：
  - 不提交或上传签名 keystore、`credentials.json`、`.env`、EAS / GitHub Token。
  - 发布说明与截图中不出现账号、邮箱、token、`eas projectId` 等敏感值。
  - 不把 Release 附件或说明中带入本地绝对路径与私人信息。

---

## 三、微信小程序（kgr-miniprogram）编译与上传

小程序版是独立仓库（公开镜像：`kgr-miniprogram`），为原生微信小程序 + MobX。

### 1. 导入项目

1. 打开微信开发者工具，选择「导入项目」。
2. 项目目录选择本地小程序仓根目录（`project.config.json` 中 `miniprogramRoot` 为 `./`，根目录即小程序根目录）。
3. 基础库版本：`project.config.json` 配置为 `3.4.0`，使用 3.4.0 及以上。

### 2. AppID 配置

- **本地私有仓库**：小程序仓的 `project.config.json` 中的 `appid` 填真实 AppID（由项目负责人本地填写，不要写进任何文档或提交到公开仓）。
- **公开仓 / 公开镜像**（`kgr-miniprogram`）：`project.config.json` 保持 `"appid": "touristappid"`（游客模式，仅供查看与本地编译，不能预览真机调试与上传）。不要把真实 AppID 带进公开仓。
- 导入时如提示 AppID 不匹配，检查 `project.config.json` 的 `appid` 与当前登录开发者账号是否有该小程序权限。

### 3. 依赖安装与「构建 npm」

- 安装依赖（仅声明 `mobx-miniprogram`、`mobx-miniprogram-bindings`）：

  ```bash
  npm install
  ```

- **当前无需点击开发者工具的「构建 npm」**：`miniprogram_npm/`（`mobx-miniprogram`、`mobx-miniprogram-bindings`）已手动构建并提交在仓库中，`project.config.json` 的 `packNpmManually` 为 `false`。
- 仅在升级 npm 依赖时需要重建，建议按 `docs/migration-pitfalls.md` 手动复制 `node_modules/<pkg>/dist/` 产物到 `miniprogram_npm/<pkg>/index.js`（注意 `.cjs` 后缀需改为 `.js`）。开发者工具「工具 → 构建 npm」在 macOS 上可能卡住，且会保留 `.cjs` 后缀导致运行报错。

### 4. 编译、预览与真机调试

- 编译：点击工具栏「编译」或快捷键 `Cmd+B`（macOS）/ `Ctrl+B`（Windows）。
- 预览：点击工具栏「预览」，用微信扫码在真机上打开。
- 真机调试：点击工具栏「真机调试」，扫码连接调试器。
- 需使用真实 AppID 登录后，预览 / 真机调试 / 上传才可用；`touristappid` 仅可本地模拟器编译。

### 5. 上传提审

1. 确认 `project.config.json` 中 `appid` 为真实 AppID，且当前登录账号具有开发权限。
2. 点击工具栏「上传」，填写版本号与备注，上传代码包。
3. 登录微信公众平台（小程序后台）→ 版本管理 → 找到刚上传的开发版本 → 提交审核。
4. 审核通过后在「版本管理」中点击发布。
5. 提审前可自查：`app.json` 页面/分包配置正确、主包与分包体积未超限、类目与隐私协议按后台要求填写。