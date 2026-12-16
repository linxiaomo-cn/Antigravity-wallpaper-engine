# Antigravity × Gemini 启动动画 · V2 哈基米剑舞版（15s · 2K 165Hz · 推荐主力）

> 这是当前推荐主力版本 **V2（15 秒剧情演出 + 48kHz 四幕交响配乐 + 双插件就绪智能提前退场）**。原 **V1 经典静音 12.2 秒版**已完整保留在 [`v1-classic/`](../v1-classic/README.md)（或本地上级根目录），两套版本互不干扰，随时可一键切换。

## 15 秒电影级演出时间轴

- **0.0s–3.6s（深空流星与欧洲夜景日出）**：4K 银河系与 Gemini 蓝紫微光极光 + 24,000 颗黑体视差星场 + 深空流星划空，俯摇引出 8K 欧洲/地中海城市灯海与右侧轨道日出耀斑。
- **3.5s–5.4s（哈基米星穹降临与拔剑蓄力）**：星光粒子汇聚幻化出星穹猫女「哈基米」（银白猫耳猫尾、四芒星发饰、白金星穹礼装、半出鞘星穹光剑），失重发丝衣袂微风律动，剑锋爆发十字蓄力星芒。
- **5.38s–7.4s（十字拔剑 → 凝结 Gemini 四芒星 Logo）**：凌厉的蓝紫纵斩与金青横斩（十字剑气）伴随哈基米化作 1.25 万颗星尘消散、阻尼镜头微震动与空间色散冲击波；随后十字剑光沿四条凹弧收缩，蜕变凝结为 3D 宝石折光质感的 **Gemini 四芒星徽标** + 伴生微星芒 + 旋转精密星盘罗盘。
- **7.25s–15.0s（三层星轨星盘 + 4 节点 HUD 终幕）**：黄金丝带主环 + 对向扫掠的 Gemini 蓝紫棱镜辅环 + 精密角度刻度星盘环 + 5.2 万颗开普勒星尘齐发，环绕在 Gemini 徽标与 `ANTIGRAVITY / POWERED BY GEMINI` 上方，底部 `GEMINI AGENT` 紫光点亮收束淡出切入本地 Antigravity。

## 专属 48kHz 立体声四幕交响配乐与音效

配乐文件位于 `web/assets/audio/soundtrack_v2.wav`，由 [scripts/AudioComposer.cs](./scripts/AudioComposer.cs) 物理声学合成（在独立 OS 音频线程解码播放，0ms 渲染开销；静音/`--verify` 模式下自动跳过预解码，按 `M` 取消静音时按需懒加载同步）：

- **第一幕（0.0s–3.5s · 深渊孤响）**：大教堂命运青铜钟声（D3）+ 孤独厚重三角钢琴奏出 D 小调宿命动机（`D → A → Bb → A → F`）+ 低音大提琴与远景圆号叹息。
- **第二幕（3.5s–5.2s · 星穹蓄势）**：星光竖琴急瀑 + 16 分音符大中提琴断奏（Spiccato）与钟表金属脉冲 + 加速太鼓/战鼓滚奏 + 合唱与反向吸气推升至和声小调 `A7(C#)` + 4.92s 剑锋「铮」鸣。
- **绝对真空与十字斩（5.20s–5.98s）**：180ms 极速 96% 抽空死寂停顿，随后 5.38s 纵斩 + 5.76s 立体声横斩撕裂星穹并炸开双星晶簇。
- **第三幕（5.98s–13.48s · 史诗加冕）**：低铜管「BRAAAM」+ 震撼太鼓/铁砧钹声炸裂，十声部史诗合唱与八声部弓弦齐奏宿命主旋律；8.86s `ANTIGRAVITY` 点亮时升格八度高潮，11.2s–13.4s 精准响起 4 节点 HUD 竖琴共鸣。
- **第四幕（13.48s–15.55s · 破晓收束）**：战鼓骤停，D 小调瞬切**皮卡第大三度 `D Major 9`（F → F#）**天穹和弦与高音命运钟声，伴随星光竖琴渐隐切入 Antigravity。

## 双插件就绪智能收尾 & 宿主架构加固

- **智能提前退场（日常启动自动启用）**：通过桌面快捷方式或 `启动Antigravity_V2(哈基米剑舞).bat` 启动时，后台使用状态化 UTF-8 增量日志探针实时检测 Antigravity 主窗口、`agy-powertools`（接入原生输入框）与自定义主题引擎（`Attached target` 及动态壁纸 `Visual ready`）。三者全部就绪且 `ANTIGRAVITY` 标题亮相（≥ `9.85s`）后，即顺滑快进锁定 4 节点至 `100% ANTIGRAVITY READY`，随后以 `780ms` 音乐渐隐 + `620ms` 溶出直切已渲染完毕的自定义主题工作区（若加载较慢超 `12.6s` 或带 `--full`/预览模式，则完整播完 15 秒终幕）。
- **全天候稳定性加固**：
  - UI 线程超时看门狗（10s 启动超时 + `Duration + 6s` 硬上限）+ `ProcessFailed` / 导航失败 / `engine_error` / `webglcontextlost` 立即写日志并拉起 Antigravity 退出，杜绝全屏黑屏锁死。
  - 原生 `SetVirtualHostNameToFolderMapping` 零拷贝虚拟主机 + 硬件级 `ESC`/`Space` 跳过 + `AboveNormal` 优先级（不抢占 Antigravity 与 Sidecar 冷启动）+ 单 Pass 4× MSAA + GPU 上传后立即 `ImageBitmap.close()` 释放内存 + 多显示器跟随与单实例互斥锁。

## 快速使用与 V1 / V2 一键切换

- **预览 V2 哈基米剑舞版（带实时帧率监控）**：双击上级目录的 `预览启动动画_V2(哈基米剑舞).bat`
- **用 V2 动画启动本地 Antigravity**：双击上级目录的 `启动Antigravity_V2(哈基米剑舞).bat`
- **将桌面 / 开始菜单 `Antigravity` 快捷方式切换为 V2**：
  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\use-v2-shortcut.ps1
  ```
- **随时切回 V1 经典 12.2 秒版**：
  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\use-v1-shortcut.ps1
  ```
- **修改源码后重新编译 `AntigravitySplashV2.exe`**：
  ```powershell
  powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\build.ps1
  ```

### 快捷键与启动参数

- **快捷键**：`ESC` / `Space` 跳过（画面与音乐同步丝滑淡出） · `M` 静音/恢复 · `F` 开关实时帧率性能监控 · `R` 音画同步重播
- **命令行参数**：`--preview`（`-p`）、`--fps`（`-f`）、`--loop`（`-l`）、`--hold`、`--mute`（`-m`）、`--full`（禁用智能提前退场，强制完整 15 秒）、`--duration=15`、`--target="path\to\Antigravity.exe"`
