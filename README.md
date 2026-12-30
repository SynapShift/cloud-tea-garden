# 云朵茶园 · Cloud Tea Garden

一个 60 秒的治愈系网页小游戏：拖动小云浇水，接住阳光，避开乌云，收集一杯好天气。

**[在线试玩 / Play online](https://cloud-tea-garden.sharp-map-7574.chatgpt.site)**

![云朵茶园首页](preview-desktop.png)

## 玩法

- 按住拖动云朵下雨，松手停雨；轮流照顾三丛茶树。
- 接阳光增加下一次收获奖励，避开乌云保住连击。
- 每局 60 秒，支持三关挑战和随心模式。
- 通关获得露珠，陪小茶苗长叶、开花，还可以给它取名字。
- 星星解锁茶杯、小装饰与茶园背景，三个分类分别选择，已拥有的物品免费切换。
- 支持中英文；进度保存在当前浏览器，不要求账号。

键盘：方向键移动、空格下雨、Esc 暂停。移动端支持按住拖动。

## 本地运行

无需安装前端依赖或构建。安装 Python 3 后，在本仓库根目录运行：

```sh
python -m http.server 5173 --bind 127.0.0.1
```

打开 <http://127.0.0.1:5173>。Windows 如未配置 `python`，可用 `py -m http.server 5173 --bind 127.0.0.1`。

## 测试

安装 Node.js 20 或更新版本，在仓库根目录运行：

```sh
npm test
```

测试覆盖关卡与成长、存档兼容、购买与免费切换、并发写入、语言完整性。无需 `npm install`。

## 部署

这是静态 HTML、CSS 和 JavaScript 游戏。将以下文件放到同一个静态网站目录即可，无需后端：

```text
index.html
style.css
game.js
cup-art.js
progression.js
save-store.js
i18n.js
```

线上试玩目前由 Sites 托管；GitHub 仓库用于独立维护源码，推送代码不会自动更新试玩站。

## 数据与限制

- 存档属于当前浏览器和网站来源，不会跨设备或跨域同步；清除站点数据会清除进度。
- 不保存进行中的对局。茶苗不会离线枯萎，不要求每天签到。
- 外部字体来自 Google Fonts，加载失败时回退到系统字体；场景与角色使用 Canvas 程序绘制。
- 当前内容为三关短篇，尚未验证长期留存；浏览器手机模拟不能替代真机手感测试。
- 本项目独立于 Garden Wardens。

## English

A cozy 60-second browser game. Drag a little cloud to water tea plants, catch sunshine, and avoid storm clouds. Clear three stages, grow a named seedling, and unlock cups, decorations, and garden backgrounds. Chinese and English are available in-game.

Run `python -m http.server 5173 --bind 127.0.0.1`, then open <http://127.0.0.1:5173>. Run `npm test` with Node.js 20+. No dependencies or build step are required. Progress stays in the current browser and origin; it does not sync between devices.
