# 书页间

```
config.js          ← 网站名、首页名言、书目顺序
books/*.md         ← 每本书一个文件：摘抄 + 感想
assets/style.css   ← 样式（颜色、字体都在最上面）
assets/app.js      ← 页面逻辑（一般不用动）
```

## 随手记（手机、电脑都能用）

打开网站的 `/write.html`，选书、写摘抄和感想、点保存，一两分钟后网站更新，不用 pull / push。

- iPhone：先用 Safari 打开，分享 → 添加到主屏幕，**再从主屏幕图标打开**填 token（图标和 Safari 的存储是分开的）
- token 在 GitHub → Settings → Developer settings → Fine-grained tokens 新建：只选 `booknote` 仓库，Contents 设为 Read and write
- token 只存在当前设备的浏览器里；设备丢了就去 GitHub 删掉它
- 没保存成功的内容会留在当前设备上，可以再点一次保存
- 仓库改名或换账号时，改 `assets/write.js` 开头的 `REPO`

在电脑上改代码之前，先 `git pull` 一次。

## 手动添加一本新书

1. 在 `books/` 里新建一个文件，比如 `books/waldens.md`（文件名用英文或拼音）
2. 在 `config.js` 的 `books` 里加上 `'waldens'`（加在最后，首页上就排在最下面）

书的文件：

```markdown
---
title: 瓦尔登湖
author: 梭罗
desc: 一句话描述，会显示在首页
date: 2026.12
---

## 2026-12-01

直接写的文字就是摘抄，可以是很长的一整段。
—— 第 23 页

> 以 > 开头的是我的感想。

## 2026-12-05

同一天可以有好几段摘抄，空一行就是新的一个框。

这是第二个框。
直接换行，就是在同一个框里分段。

> **加粗**和__下划线__会跟所在框的颜色一致。
```

- `## 日期`：一条记录，按你写的顺序显示
- 直接写的文字：摘抄（陶土橙边框）
- `—— 出处`：摘抄的出处或页码，写在摘抄的下一行
- `> 文字`：感想（雾蓝边框）；中文输入法打出的 `》` 也可以
- **空一行** = 新的一个框，**直接换行** = 同一个框里分段
- `**文字**`：加粗，`__文字__`：下划线，颜色跟所在的框一致

## 修改首页名言

打开 `config.js`，改 `quotes` 列表即可。名言每 12 秒自动换一句，也可以点「换一句」。

## 本地预览

浏览器直接双击打开 html 读不到 `.md` 文件，需要起一个本地服务器：

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

然后打开 http://127.0.0.1:8765

## 部署到 GitHub Pages（推荐）

1. 在 GitHub 新建一个仓库（例如 `booknote`）
2. 把这个文件夹推上去：
   ```bash
   git remote add origin https://github.com/<你的用户名>/booknote.git
   git push -u origin main
   ```
3. 仓库 → Settings → Pages → Source 选 **Deploy from a branch**，分支选 `main`，目录 `/ (root)`，保存
4. 约一分钟后访问 `https://<你的用户名>.github.io/booknote/`


## 字体与配色

- 中文：Noto Serif SC（思源宋体）细体，名言用 200，正文 300
- 英文、数字与日期：Cormorant Garamond
- 优先从镜像 `fonts.googleapis.cn` 加载，打不开时自动换成 Google Fonts；设置在 `assets/fonts.js`
- 摘录 = 陶土橙边框，感想 = 雾蓝边框；颜色都在 `assets/style.css` 最上面，浅色/深色各一组

## 改了 assets 里的文件之后

把三个 html 里 js 和 css 后面的 `?v=` 数字一起加一，这样手机和电脑会马上用上新版，不会拿缓存里的旧文件。只写摘抄不用管它。
