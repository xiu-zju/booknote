# 书页间 · 读书摘抄

纯静态网站，不需要安装任何东西，也不需要构建。

```
config.js          ← 网站名、首页名言、书目顺序
books/*.md         ← 每本书一个文件：摘抄 + 感想
assets/style.css   ← 样式（颜色、字体都在最上面）
assets/app.js      ← 页面逻辑（一般不用动）
```

## 添加一本新书

1. 在 `books/` 里新建一个文件，比如 `books/waldens.md`（文件名用英文或拼音）
2. 在 `config.js` 的 `books` 里加上 `'waldens'`（放在最前面就会排第一）

书的文件这样写：

```markdown
---
title: 瓦尔登湖
author: 梭罗
desc: 一句话描述，会显示在首页
date: 2026.12
---

（可选）第一个日期之前写的内容，会作为总体印象显示在最上面。

## 2026-12-01

> 这是摘抄，以 > 开头。
> —— 第 23 页

这是我的感想，就是普通段落。

## 2026-12-05

> 同一天可以有好几段摘抄。
>
> 引用里空一行 > 就是分段。

**加粗**会变成强调色。
```

- `## 日期`：一条记录，按你写的顺序显示
- `> 文字`：摘抄（赭色边框）
- `> —— 出处`：摘抄的出处/页码，靠右显示
- 普通段落：感想（青灰边框）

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

以后加摘抄：可以在本地改完 `git push`，也可以**直接在 GitHub 网页上点开 md 文件编辑**（手机也行），保存后一两分钟网站就更新了。

## 字体

正文用的是 Google Fonts 的「思源宋体」细体（Noto Serif SC 200/300），英文和数字用 Cormorant Garamond。
如果在国内打开字体加载慢，可以把两个 html 里的 `fonts.googleapis.com` 换成镜像 `fonts.loli.net`，把 `fonts.gstatic.com` 换成 `gstatic.loli.net`。
加载不到时会自动退回系统自带的宋体，样子也不会差太多。
