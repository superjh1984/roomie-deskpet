# 舍友桌宠 · Roomie DeskPet

把多人合影里的每个人变成会在 macOS 桌面上爬行的互动桌宠。点击人物后，他会切换到正面跪姿，并通过气泡与系统语音回应。

[在线产品预览](https://crawlmate-studio.luoji2026.chatgpt.site)（当前仅站点所有者可访问，默认运行演示模式）

![舍友桌宠案例预览](public/og.png)

## Demo

macOS 应用仍叫 **舍友爬爬乐**。下面的公开演示使用 AI 生成角色，展示桌面爬行、单击跪姿和四人集合效果。

[![舍友爬爬乐 macOS 桌宠演示](docs/demo/roomie-deskpet-demo.gif)](docs/demo/roomie-deskpet-demo.mp4)

点击动图可查看带声音的高清 MP4。公开版已移除录屏开头出现的本机用户名、下载目录和无关文件名。

### 宣传图

| 中文版 | English edition |
| --- | --- |
| ![舍友爬爬乐中文宣传图](docs/demo/roomie-deskpet-promo-zh.png) | ![Roomie DeskPet English promotional artwork](docs/demo/roomie-deskpet-promo-en.png) |

英文版使用 ImageGen 参考中文版重新生成，保留四位 AI 角色、桌面场景和手账拼贴构图，并把画面文字完整本地化为英文。

## 仓库内容

- `app/`：上传、生成、浏览器预览与素材包下载网站
- `docs/demo/`：适合 GitHub 展示的压缩录屏与动图预览
- `skills/build-group-photo-crawl-pet/`：可安装的 Codex Skill
- `skills/.../assets/template/`：Swift + AppKit 原生 macOS 桌宠引擎
- `skills/.../scripts/`：项目创建、占位素材、透明图处理与验证脚本
- `public/case-study/`：已单独授权公开展示的 AI 生成案例素材

代码与 macOS 模板保持通用。`public/case-study/` 中的合影、过程图和桌面效果为项目所有者提供并授权公开展示的 AI 生成案例，不代表真实人物，且不包含在 Apache-2.0 代码许可中。

## 网站本地运行

需要 Node.js `>=22.13.0`。

```bash
npm install
npm run dev
```

不设置 API 密钥时，网站以演示模式运行；上传、桌面交互和完整产品流程仍可体验，但不会生成或下载真人素材。

要启用真实生成，请仅在服务端环境设置：

```bash
OPENAI_API_KEY=your_server_side_key
```

可选：

```bash
OPENAI_IMAGE_MODEL=gpt-image-1.5
```

API 密钥不会发送到浏览器。上传文件只在当前生成请求中临时处理，舍友桌宠不将原图写入数据库或对象存储。图像会由配置的模型供应商按其服务条款处理。

## 安装 Skill

把 Skill 复制到个人 Codex 技能目录：

```bash
cp -R skills/build-group-photo-crawl-pet \
  "${CODEX_HOME:-$HOME/.codex}/skills/"
```

之后在 Codex 中调用：

```text
$build-group-photo-crawl-pet
```

Skill 会指导你：

1. 从已获授权的合影创建干净项目；
2. 为每个人准备两帧爬行和一帧正面跪姿；
3. 去除背景并验证透明边缘；
4. 构建和检查 Universal 2 macOS 应用；
5. 把私人素材与公开代码彻底分开。

## 从网站素材包构建 macOS 应用

网站生成的 ZIP 包含透明 PNG 和 `pet_manifest.json`，不包含原始合影。

```bash
python3 skills/build-group-photo-crawl-pet/scripts/create_project.py \
  --target ./RoomieDeskPetApp \
  --app-name "舍友爬爬乐" \
  --bundle-id com.example.roomiedeskpet
```

用 ZIP 中的 `Assets` 目录替换新项目里的
`Sources/PhotoCrawlPet/Assets`，然后执行：

```bash
./RoomieDeskPetApp/scripts/build_app.sh
./RoomieDeskPetApp/scripts/check_demo.sh
```

完整说明见 [Skill 文档](skills/build-group-photo-crawl-pet/SKILL.md)。

## 验证

```bash
npm run lint
npm test
```

Skill 可用自带占位素材完成无需私人照片的端到端构建验证。

## 隐私与安全

- 仅处理已获得所有出镜者明确授权的照片。
- 不要将真人素材用于骚扰、冒充、公开传播或商业用途。
- 默认不要把上传原图、生成 PNG、个性化 `.app`、证书或本地配置提交到公开仓库；确需公开的案例必须取得单独授权并附素材许可说明。
- 公开发布前请运行仓库级敏感信息与媒体文件审计。

更多边界见 [隐私与发布说明](skills/build-group-photo-crawl-pet/references/privacy-and-release.md)。

## 开源许可

[Apache License 2.0](LICENSE) 仅覆盖代码和通用模板；案例图片与演示录屏的独立说明分别见 [Case study asset notice](public/case-study/NOTICE.md) 和 [Demo media notice](docs/demo/NOTICE.md)。
