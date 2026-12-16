# Antigravity 启动动画 · V1 经典宇宙轨道版（12.2s · 2K 165Hz）

> 这是本项目的 **V1 经典静音版（12.2 秒）**。如果你更喜欢包含 **哈基米十字拔剑动画、3D Gemini 四芒星、48kHz 四幕交响配乐，以及自定义主题/插件就绪智能提前收尾** 的完整升级版，推荐使用同级目录的 **[V2 哈基米剑舞版](../v2-hakimi-gemini/README.md)**（或阅读 [启动动画套件总览](../README.md) 了解 V1 vs V2 区别）。

为本地 Windows 版 **Antigravity** 打造的原生 `2560×1440 @ 165Hz` 电影级实时 WebGL2 启动动画宿主（零侵入、100% 离线运行、独立显卡硬件加速）。

## 视觉特性与渲染管线

- **原生 2K 165Hz 满血输出**：原生 Win64 宿主启用 `Per-Monitor DPI Aware v2` 与多显示器跟随，以精确物理像素渲染并锁定显示器刷新率（RTX 3080 Ti 实测 417 帧锁死 `165.0 FPS`，平均帧耗时 `6.06 ms`，最大 `6.3 ms`，零掉帧）。
- **多层电影级 3D 实时着色器**：
  - **4K 深空银河 + 18,500 颗黑体闪烁视差星场**（含色温分布与亮星十字衍射星芒）。
  - **写实地球昼夜交替系统**：4K 昼面/云层贴图 + **8K NASA Black Marble** 欧洲/地中海夜侧城市灯海 + 独立漂移云影 + 海洋太阳镜面炫光 + 2K 地形法线起伏。
  - **双壳瑞利 / 米氏物理大气散射 + 轨道日出耀斑**：解析几何射线-球体遮挡模拟太阳跃出地球地平线，伴随电影宽银幕水平变形光斑（Anamorphic Flare）。
  - **标志性 3D 环绕发光轨道环 + 56,000 颗开普勒星尘粒子**：香槟金 / 象牙白 / 冰青多层丝带光环与卡西尼缝隙，随时间轴以光波波前动态展开。
  - **单 Pass 16-bit HDR 管线**：将 3D 场景与日出耀斑合并至单次 `4× MSAA RGBA16F` 渲染与 Resolve + 5 级 Dual-Filter Kawase Bloom + ACES Filmic 色调映射 + 三角抖动去色带。
- **零重排 GPU 合成 4 节点 HUD**：标题缩放聚拢、进度条 `scaleX` 与彗星均由 GPU 合成器驱动，彻底消除 165Hz 主线程布局重排，实时展示本机网络 / Antigravity 核心 / Agent 配置 / 显示刷新率。
- **稳健的宿主防卡死与无缝衔接**：
  - 后台以**正常优先级（Normal）**并行拉起 `Antigravity.exe --remote-debugging-port=0`（不降级 Electron 子进程树），并通过 `DwmFlush()` 平滑淡出交接前台焦点。
  - 内置看门狗、WebView2 崩溃/加载失败兜底退出、硬件级 `ESC`/`Space` 随时跳过、`SetVirtualHostNameToFolderMapping` 零拷贝资源加载与单实例互斥锁。

## 快速使用

- **直接预览动画（带实时帧率监控）**：双击本目录或上级目录的 `预览启动动画.bat` / `预览启动动画_V1(经典版).bat`
- **带动画启动本地 Antigravity**：双击 `启动Antigravity(带动画).bat` / `启动Antigravity_V1(经典版).bat`

### 快捷键

| 按键 | 功能 |
| :--- | :--- |
| `ESC` / `Space` | 立即跳过动画并平滑淡出（启动模式下直接切入 Antigravity） |
| `F` | 开关右上角实时帧率与帧耗时波形监控面板 |
| `R` | 重新播放完整启动动画 |

### 命令行参数（`AntigravitySplash.exe`）

- `--preview`（`-p`）：纯预览模式，不拉起本地 Antigravity
- `--fps`（`-f`）：默认开启实时性能遥测面板
- `--loop`（`-l`）：循环播放模式
- `--hold`：播完停留在终帧
- `--duration=12.2`：自定义完整动画时长（秒，默认 `12.2`）
- `--target="path\to\Antigravity.exe"`：自定义目标可执行文件路径
- 其余未识别参数将自动安全加引号透传给目标程序（默认保留 `--remote-debugging-port=0`）

## 快捷方式绑定、还原与重新编译

```powershell
# 绑定桌面与开始菜单 Antigravity 快捷方式（自动备份原始 .lnk 至 backup_shortcuts/，防重复覆盖污染）
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install-shortcut.ps1

# 一键还原原始 Antigravity 快捷方式
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\restore-shortcut.ps1

# 修改 src/host/Program.cs 后重新编译 AntigravitySplash.exe（仅设置本程序独显偏好，不修改全局 WebView2 注册表）
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\build.ps1
```
