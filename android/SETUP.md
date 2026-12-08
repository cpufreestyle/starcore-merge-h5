# 合成星核 — Android 打包配置指南

## 架构

```
H5 游戏 (JavaScript)  ←→  AndroidBridge (JavascriptInterface)  ←→  Android Native
                                                                    ├── Dirichlet (TapADN) 广告 SDK
```

## 已配置信息

| 配置项 | 值 | 来源 |
|--------|-----|------|
| 广告平台 | Dirichlet (TapADN) | ssp.dirichlet.cn |
| 媒体 ID | 1104682 | Dirichlet 后台创建 |
| 媒体名称 | 合成星核 | — |
| 媒体密钥 | （已从仓库移除）请在本地注入 `MainActivity.MEDIA_KEY` | Dirichlet 后台查看 |
| 推广位 ID | 1059505 | 激励视频-竖屏 |
| 推广位属性 | 测试 | 资质审核通过后切换为正式 |

## 运行模式

| 模式 | 触发条件 | 广告 | 充值 |
|------|----------|------|------|
| H5 | 在浏览器/TapTap WebView 内运行 | 5秒模拟广告 | 模拟支付（需服务端支持真实支付） |

### 自动检测
`shop.js` 通过 `window.AndroidBridge.isNative()` 检测运行环境，自动切换模式。

## SDK 依赖

### Dirichlet Ad SDK 4.2.8.0

1. 从 https://ssp.dirichlet.cn/docs/dirichlet-sdk/sdk-guide/ 下载 `dirichlet_ad_4.2.8.0.aar`
2. 放入 `android/app/src/main/libs/` 目录
3. build.gradle 已配置 flatDir 仓库

### 还需配置的 ID

### 签名密钥（不入库）⚠️

`android/app/release-key.keystore` 与 `android/app/keystore.properties` **已从仓库移除**，两者一旦入库即视为泄露：
签名密钥一旦公开，任何人都能签出冒充本应用的 APK。首次构建请在本地生成（并确保 `keystore.properties`、`*.keystore` 始终被 gitignore）：

```bash
keytool -genkeypair -v -keystore android/app/release-key.keystore \
  -alias starcore -keyalg RSA -keysize 2048 -validity 10000
cat > android/app/keystore.properties <<'EOF'
storePassword=<你自己的口令>
keyPassword=<你自己的口令>
keyAlias=starcore
storeFile=release-key.keystore
EOF
```

> 若此前用仓库中泄露的密钥签过 APK，那些 APK 应视为已被冒签，不再分发。

### 支付功能已移除

原 H5 充值（微信/支付宝）与 `server/` 支付服务端已整体移除：本作无版号、无支付资质，
`API_BASE` 为空时源码只会弹出**假的**「支付成功」，对外页面摆假支付界面既有合规风险也容易被误认为真能充值。
`js/shop.js` 中的 `PAY_ENABLED = false` 即为此开关；`server/` 目录不再随仓库分发。

### ⚠️ 构建前必须同步内嵌资源

`android/app/src/main/assets/web/` 是根目录 web 源码的**拷贝**，不会自动更新。
构建 APK 前务必执行：

```bash
node scripts/sync-android-assets.mjs       # 同步
node scripts/sync-android-assets.mjs --check  # 只检查是否有差异
```

> 历史教训：该副本曾长期落后，在根目录已移除支付能力之后仍带着 `COIN_PACKS`
> 与 `simulatePayment()` 假支付弹窗，且被 git 跟踪在公开仓库里。

## JS Bridge 接口

H5 通过 `window.AndroidBridge` 调用以下方法：

| 方法 | 参数 | 返回 | 说明 |
|------|------|------|------|
| `isNative()` | 无 | `boolean` | 检测是否在原生壳内 |
| `showRewardAd()` | 无 | void | 展示 Dirichlet 激励视频 |
| `getAdResult()` | 无 | `""\|"completed"\|"skipped"\|"failed"` | 获取广告结果 |
| `resetAdResult()` | 无 | void | 重置广告结果 |
| `getDeviceId()` | 无 | `string` | 获取设备 ID |
| `showToast(msg)` | 消息文本 | void | 显示原生 Toast |

## 打包步骤

### 前提条件
- Android Studio (或 Gradle 命令行)
- JDK 11+
- Android SDK 34
- 下载 `dirichlet_ad_4.2.8.0.aar` 放入 `app/src/main/libs/`

### 方法一：Android Studio
1. 打开 Android Studio
2. Open → 选择 `taptap-game/android/` 目录
4. Build → Generate Signed Bundle/APK → Build APK

### 方法二：Gradle 命令行
```bash
cd taptap-game/android
./gradlew assembleRelease
# APK 输出: app/build/outputs/apk/release/app-release.apk
```

## TapTap 上传

打包出 APK 后：
1. 登录 TapTap 开发者后台
2. 创建新版本 → 上传 APK 文件
3. APK 版本会替代当前的 H5 包体
4. 填写更新日志：v2.0 — 新增原生广告和支付功能

## 文件结构

```
taptap-game/
├── android/                    # Android 壳项目
│   ├── app/
│   │   ├── proguard-rules.pro   # 混淆规则
│   │   └── src/main/
│   │       ├── AndroidManifest.xml
│   │       ├── libs/
│   │       │   └── dirichlet_ad_4.2.8.0.aar  # 需下载放入
│   │       ├── assets/web/      # H5 游戏文件（打包时自动加载）
│   │       ├── java/com/starcore/merge/
│   │       │   ├── MainActivity.java      # 主 Activity + JS Bridge
│   │       └── res/
│   │           ├── values/styles.xml
│   │           └── xml/
│   │               ├── file_paths.xml
│   │               └── network_security_config.xml
│   ├── build.gradle             # 项目配置
│   ├── settings.gradle
│   └── gradle.properties
├── js/
│   ├── game.js                  # 游戏核心逻辑
│   ├── shop.js                  # 付费系统 v3（原生桥接 + H5 fallback）
│   └── audio.js
├── css/style.css
├── index.html
└── store/                       # TapTap 素材资源
```

## 后续步骤

1. **下载 AAR 文件**：从 Dirichlet 文档页面下载 `dirichlet_ad_4.2.8.0.aar`
3. **打包 APK**：使用 Android Studio 或 Gradle 构建
4. **测试广告**：在测试设备上验证激励视频广告加载和展示
5. **上传 TapTap**：将 APK 上传到 TapTap 开发者后台
6. **Dirichlet 验收**：通过测试工具添加测试设备，完成验收
7. **切换正式**：资质审核通过后，将媒体和推广位属性切换为正式
