# Wigi

习惯打卡。有两个表面：

- **iOS 原生（现在请用这个）**：`ios/` 里是 Kadō 的 SwiftUI 原工程，加上奖励币和奖池。交互就是原 app，不是网页仿的。自己用、免费账号 + SideStore 续期，见 [`ios/SIDESTORE.md`](ios/SIDESTORE.md)。
- **网页**：仓库根目录的 Next.js，方便在电脑上改需求。数据在浏览器里，和 iPhone 不同步。

原生代码基于 [Kadō](https://github.com/scastiel/kado)（MIT）。自己用可以还叫 Kadō；若以后上架请换名字。

## 网页本地运行

```bash
npm install
npm run dev
```

打开 `http://127.0.0.1:3847`。
