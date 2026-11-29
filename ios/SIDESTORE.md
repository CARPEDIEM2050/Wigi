# 把 WIGI 装到自己的 iPhone（免费 Apple 账号 + SideStore）

WIGI 是习惯打卡 app。界面和手势来自 [Kadō](https://github.com/scastiel/kado)（MIT，Sébastien Castiel），另外加了打卡币、自定义币值和奖池。

主屏幕上的名字是 **WIGI**。工程入口是 `ios/Wigi.xcodeproj`，不要和原版 Kadō 搞混。

免费账号装上的 app **大约 7 天会打不开**。SideStore 用来在手机上点一下续期，不必每周打开 Xcode 重装。这不是 Apple 官方能力，7 天限制本身消不掉。

## 你需要

- 一台 Mac，安装 [Xcode](https://developer.apple.com/xcode/)（从 App Store 装即可）
- iPhone，系统 iOS 18 或更高
- 免费 Apple 账号（就是平时登录 iPhone 的那个也可以，建议用同一个）
- [SideStore](https://sidestore.io) 和它的说明：<https://docs.sidestore.io>

免费账号同时大约只能装 **3 个** 这类 app，SideStore 自己占一个。

## 第一次

1. iPhone：**设置 → 隐私与安全性 → 开发者模式**，打开后重启。
2. 按 SideStore 文档完成安装（电脑只在这一次需要）。
3. 在 Mac 上打开 `ios/Wigi.xcodeproj`。
4. 顶部 Scheme 选 **Wigi**，目标选你的 iPhone。
5. Xcode 登录你的 Apple 账号：**Settings → Accounts**。Signing 里 Team 选 **Personal Team**（不要填别人的付费 Team）。
6. 若 Bundle ID `app.wigi.habits` 被占用，改成你自己的，例如 `com.你的名字.wigi`。
7. 插上 iPhone，点 Run。第一次会提示「不受信任的开发者」，在 iPhone 的 **设置 → 通用 → VPN 与设备管理** 里信任。

能打开之后，用 SideStore 导入同一个 app，以后续期走 SideStore，不要和 Xcode 来回各装一遍。

把 Xcode 编出来的 app 打成 ipa 的一种做法：

```bash
cd ios
# 用 Xcode 先成功 Run 到真机一次，确认签名没问题
xcodebuild -scheme Wigi -configuration Release \
  -destination 'generic/platform=iOS' \
  -allowProvisioningUpdates
```

再按 SideStore 文档把生成的 app 打成 `.ipa` 导入。具体菜单位置随 Xcode 版本会变，以 [SideStore 文档](https://docs.sidestore.io) 为准。

## 以后每周

打开 SideStore（并连上它要求的本地 VPN），在 My Apps 里点天数，或等它后台续期。不要拖过 7 天。如果 SideStore 自己过期了，需要再连一次电脑按文档恢复。

## WIGI 相对原版 Kadō 改了什么

- 关掉了 iCloud / 推送 / App Group，方便免费账号签名。小组件可能没有数据，可忽略。
- 设置 → Appearance 里的习惯配色主题和备用 App 图标全部开放，不再锁在 Supporter pack 后面。
- 新建习惯可填写「完成一次多少币」，不限 1/4/8/16。
- 多了 Rewards 页：兑换、奖池（Claimed）、账单。币不能买，也不能提现。
- 连续 1 天火花为空心，超过 1 天为实心。

数据只在这台 iPhone 上。不要用别人的证书或共享的开发者账号。
