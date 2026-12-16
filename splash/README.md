# Antigravity 2K 165Hz WebGL2 启动动画套件（V1 经典版 / V2 哈基米剑舞版）

本目录完整收录并清晰区分了 **V1 经典宇宙轨道版** 与 **V2 哈基米剑舞版（当前推荐主力）** 两套原生 Windows 2K 165Hz WebGL2 启动动画宿主。两套版本均已预编译好独立可执行文件与 WebView2 运行时 DLL，下载/克隆后即可开箱运行，也可随时修改源码重新编译。

---

## V1 vs V2 版本对比与选择建议

| 特性 | [`v1-classic/`](./v1-classic/README.md)（V1 经典版） | [`v2-hakimi-gemini/`](./v2-hakimi-gemini/README.md)（V2 哈基米剑舞版 · 推荐） |
| :--- | :--- | :--- |
| **风格定位** | 极简、克制、纯静音宇宙轨道大片 | 华丽、剧情向动漫剑舞 + Gemini 品牌高潮 + 交响配乐 |
| **可执行文件** | `AntigravitySplash.exe` | `AntigravitySplashV2.exe` |
| **标准时长** | `12.2s` | `15.0s`（日常启动自动触发双插件就绪智能收尾，约 `10.5s–11.5s` 无缝切入） |
| **核心 3D / Shader 演出** | 4K 银河 + 18.5K 星场 + 8K 夜景地球 + 轨道日出耀斑 + 黄金行星环 + 56K 开普勒星尘 + 4 节点 HUD | V1 宇宙基底 + 深空流星 + **哈基米星穹降临/拔剑蓄力** + **十字剑气斩击** + **3D 宝石折光 Gemini 四芒星** + **黄金/蓝紫棱镜/星盘三层环** + 64.5K 粒子 |
| **音轨与音效** | 无声 | 内置 `48kHz` 立体声四幕交响配乐与拔剑/真空静默/十字斩/皮卡第大调破晓音效（`M` 键随时静音，`--mute` 跳过解码） |
| **与自定义主题插件联动** | 后台以 Normal 优先级并行启动 Antigravity，动画结束后溶出交接 | 实时增量探测 Antigravity 主窗口 + `agy-powertools` + `antigravity-custom-theme` 视觉就绪日志，壁纸渲染完成后音画同步快进溶出 |
| **快速预览入口** | `预览启动动画_V1(经典版).bat` | `预览启动动画_V2(哈基米剑舞).bat` |
| **快速启动入口** | `启动Antigravity_V1(经典版).bat` | `启动Antigravity_V2(哈基米剑舞).bat` |

---

## 一键绑定与 V1 / V2 快捷方式切换

> 首次绑定前建议先执行一次 `v1-classic/scripts/install-shortcut.ps1` 自动备份原始桌面/开始菜单快捷方式到 `backup_shortcuts/`（若未绑定过，也可直接运行切换脚本）。

```powershell
# 切换桌面 / 开始菜单 Antigravity 快捷方式为 V2 哈基米剑舞版（推荐）
powershell -NoProfile -ExecutionPolicy Bypass -File .\v2-hakimi-gemini\scripts\use-v2-shortcut.ps1

# 随时切换回 V1 经典 12.2 秒版
powershell -NoProfile -ExecutionPolicy Bypass -File .\v2-hakimi-gemini\scripts\use-v1-shortcut.ps1

# 恢复原始 Antigravity 快捷方式（还原 backup_shortcuts/ 备份）
powershell -NoProfile -ExecutionPolicy Bypass -File .\v1-classic\scripts\restore-shortcut.ps1
```

## 通用快捷键与命令行参数

- **快捷键**：`ESC` / `Space` 立即跳过并淡出 · `F` 开关 165Hz 实时帧率与帧耗时波形监控 · `R` 重播 · `M` 静音/恢复（仅 V2）
- **通用参数**：`--preview`（`-p`）、`--fps`（`-f`）、`--loop`（`-l`）、`--hold`、`--duration=<秒>`、`--target="<exe路径>"`
- **V2 专属参数**：`--mute`（`-m`，跳过 WAV 预解码，按 `M` 可懒加载）、`--full`（关闭智能提前退场，完整播放 15 秒）
- **错误日志位置**：若本机缺失 WebView2 Runtime 或 WebGL2 异常，宿主会在 10 秒内通过看门狗自动退出并直接拉起 Antigravity，错误日志记录在 `%LOCALAPPDATA%\AntigravitySplash\`（V1）或 `%LOCALAPPDATA%\AntigravitySplashV2\`（V2）。
