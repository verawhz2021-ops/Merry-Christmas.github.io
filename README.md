# 给你留了一盏灯 · Papercraft

一张可拆开、翻起和点亮的圣诞电子贺卡。这一版本保留新版折纸小镇、柔和投影和立体礼盒，配有通用节日插画、文字祝福和合成音乐与音效。

## 打开贺卡

- 直接体验时，解压后双击 `card-offline.html`。
- 浏览器预览时，在解压后的目录执行 `python -m http.server 8000 --bind 127.0.0.1`，再打开 `http://127.0.0.1:8000/`。Windows 可用 `py` 替代 `python`。

点火漆拆信，抽出卡片并翻开。点亮小镇后，可以拆开场景里的三个礼盒，也可以点击飞过的圣诞老人打开祝福礼盒。立体场景需要浏览器支持 WebGL 2。

## 修改后重新打包

安装 Python 3 与 Node.js，然后在此目录运行：

```sh
npm install
python tools/build-standalone.py
```

生成的 `card-offline.html` 内嵌了运行所需的资源。若要重新生成音乐或音效，先安装 FFmpeg，再执行 `python tools/build-we-wish-you.py` 或 `python tools/build-sound-effects.py`。

## 第三方组件

- Papercraft 的 MIT 许可在 `assets/papercraft/LICENSE`。
- Three.js 及其加载器的 MIT 许可在 `assets/vendor/LICENSE`。
- Pinyon 字体的 SIL Open Font License 在 `assets/pinyon-OFL.txt`。

本项目源码采用 MIT 许可。第三方组件及字体继续适用各自的许可证。
