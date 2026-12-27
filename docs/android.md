# 云海弈境安卓版

## 安装与游玩

从 [GitHub 发布页](https://github.com/wjy244781-lab/jcc/releases/latest) 下载 `Yunhai.apk`，或将项目构建的 `dist/Yunhai.apk` 拷到手机。用文件管理器打开安装包，核对应用名「云海弈境」，按系统提示安装。安装后从桌面启动即可。游戏没有申请联网权限，也不依赖电脑端启动服务。

- 最低安装版本为 Android 8.0，应用使用系统 WebView。请使用可更新的较新版本。若出现加载失败提示，更新系统 WebView 后重试。
- 旋转屏幕可切换布局。系统返回键依次退出赏鉴或图鉴、关闭当前面板、取消选中。对局中按返回可打开设置并选择「存档并退出」。大厅按返回会切到后台。
- 切到后台会暂停战斗。再次进入时点击「继续」。进程被系统清理后，从大厅「继续对弈」可载入上次对局，战斗会从该回合开头重放。
- 安卓、离线 HTML 和本地开发服务器分别保存进度。卸载应用或清除数据会删除安卓存档。请用相同签名覆盖更新。
- 点大厅下方「3D 赏鉴」查看棋子，横向拖动旋转，上下拖动调节俯角。若设备帧率不稳定，可在设置中关闭「环境动效与战斗特效」。

![v1.2.0 的 Android 16 模拟器 3D 赏鉴](screens/android-model.webp)

## 从源码生成 APK

本项目使用 Java Activity 和 WebView，使用 Android SDK Build Tools 直接编译、对齐和签名。无需安装 Android Studio 或 Gradle。本轮使用 Linux x64、Node.js 22、JDK 21、SDK Platform 36 和 Build Tools 36.0.0。

### 首次准备

在项目根目录执行。需要 Node.js 20 或更高版本、JDK 17 或 21、curl、zip 和 unzip。下载 Android SDK 组件请遵守 [Android SDK 使用条款](https://developer.android.com/studio#Terms)。

```bash
npm ci
npm run android:setup
```

Linux x64 的 `android:setup` 从 Google 官方仓库下载 Platform 36、Build Tools 36.0.0 和 adb，验证 SHA-256 后安装到未跟踪的 `.android-sdk/`。后续可离线打包。如果已有完整的 SDK，可跳过该命令，设置 `ANDROID_HOME` 指向包含 `platforms/android-36/android.jar` 与 `build-tools/36.0.0` 的目录。

### 构建与校验

```bash
npm run apk
npm run test:apk
```

产物为 `dist/Yunhai.apk` 与 `dist/Yunhai.html`。第二条命令重新核对签名、ZIP 对齐、应用包名、入口、版本、权限和每一份游戏资源。APK 使用独立的本地资源文件，HTML 将资源内嵌在一个文件中。若已连接一台允许调试的安卓设备，也可以使用以下命令安装并启动。

```bash
.android-sdk/platform-tools/adb install -r dist/Yunhai.apk
.android-sdk/platform-tools/adb shell am start -n cn.yunhai.yijing/.GameActivity
```

### 签名与升级

默认首次生成签名后，`~/.local/share/yunhai-yijing/signing/` 中保存了 `release.p12` 和 `release.pass`。请将该目录私密备份，切勿提交或随安装包上传。换开发机时先恢复此目录再打包。丢失密钥后，在别处生成的新签名无法覆盖原应用。

也可设置 `YUNHAI_KEYSTORE` 和 `YUNHAI_STORE_PASSWORD` 指向已有密钥及其密码。可选的 `YUNHAI_KEY_ALIAS` 默认为 `yunhai`，`YUNHAI_KEY_PASSWORD` 默认使用密钥库密码。脚本只把密码传给签名子进程。应用 ID 为 `cn.yunhai.yijing`，版本号取自 package.json。安卓 versionCode 按主版本乘一百万、次版本乘一千再加补丁版本计算。

## 验证范围

v1.9.0 的 versionCode 为 1009000。APK 包含 164 份离线资源。验签、ZIP 对齐、启动页与权限检查通过。赏鉴和棋盘使用不同精度的模型。已检查 Chrome 横竖屏视口，未在 Android 真机上测量帧率或热量。

v1.8.7 的 versionCode 为 1008007。已校验 APK 签名、对齐、启动页、权限和 163 份离线资源。浏览器中已检查手机横竖屏下余牌栏的显示，以及买卖、刷新后的余量。长按 D 连刷需使用外接键盘。安卓真机上的安装、帧率和发热仍待测试。

v1.6.0 的 versionCode 为 1006000。已复核 v2 与 v3 签名、包名、版本、入口、权限、ZIP 对齐及 163 份离线资源。通过浏览器的横竖屏切换、触屏落点、装备与扣血测试。本轮未在安卓真机或模拟器中安装测试，实际帧率和覆盖安装仍待验证。

v1.5.0 已核对安卓签名、包名、版本、入口、权限、ZIP 对齐与 145 份离线资源，包含 63 组头像和全身像。浏览器已完成图片解码、窄屏切换、触屏操作和整局测试。未对本版进行安卓设备安装与性能测试。装备和强化编号已变更，安卓用户请先结束旧版对局再覆盖安装。

v1.4.0 已核对签名、对齐、包名、版本、启动页、权限及 21 份离线资源。浏览器端通过两种渲染模式的施法预览和整局检查。本次未在安卓设备上验证帧率或覆盖安装。

v1.3.0 已验证签名、对齐、权限、启动页和离线资源，并通过网页端 WebGL 与软件渲染整局测试。此次未重做安卓设备安装测试。新赛季会保留弈师档案，同时启用独立的对局和阵容存档。

v1.2.0 用 Android 16 x86_64 模拟器和系统 WebView 133 测试。关闭模拟器 Wi-Fi 与移动数据后，检查了启动、3D 赏鉴、系统返回、招募、屏幕旋转、战斗、跳过、结算、后台暂停、进程重启和覆盖安装后的续局。首次测试时软件图形模拟器出现过一次启动无响应，拆分资源、减少滤镜并分帧绘制后复测未再触发。模拟器冷启动仍需数秒。未测试实体手机，也未上架应用商店。
