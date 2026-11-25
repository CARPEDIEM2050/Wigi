# WIGI

习惯打卡。iPhone 主屏幕上的名字是 **WIGI**。

- **iOS 原生（现在请用这个）**：`ios/Wigi.xcodeproj` 是带奖励币和奖池的工程。交互来自 Kadō，不是网页仿的。自己用、免费账号 + SideStore 续期，见 [`ios/SIDESTORE.md`](ios/SIDESTORE.md)。
- **网页**：仓库根目录的 Next.js，方便在电脑上改需求。数据在浏览器里，和 iPhone 不同步。

原生代码基于 [Kadō](https://github.com/scastiel/kado)（MIT）。

## 网页本地运行

```bash
npm install
npm run dev
```

打开 `http://127.0.0.1:3847`。
