"use client";

import JSZip from "jszip";
import {
  ChangeEvent,
  DragEvent,
  KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Pose = "crawl-1" | "crawl-2" | "kneel";
type Generation = {
  personIndex: number;
  pose: Pose;
  image: string;
  mimeType: string;
};

const POSES: Pose[] = ["crawl-1", "crawl-2", "kneel"];
const MAX_PEOPLE = 4;

function Icon({
  name,
  size = 18,
}: {
  name: "upload" | "spark" | "download" | "shield" | "apple" | "arrow";
  size?: number;
}) {
  const paths = {
    upload: (
      <>
        <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" />
        <path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.1 3.5A4 4 0 0 0 15.5 9L19 10l-3.5 1.1a4 4 0 0 0-2.4 2.4L12 17l-1.1-3.5a4 4 0 0 0-2.4-2.4L5 10l3.5-1a4 4 0 0 0 2.4-2.5L12 3Z" />
        <path d="m19 16 .5 1.5L21 18l-1.5.5L19 20l-.5-1.5L17 18l1.5-.5L19 16Z" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
        <path d="M5 19h14" />
      </>
    ),
    shield: (
      <>
        <path d="M12 3 5.5 6v5.2c0 4.2 2.6 7.7 6.5 9.8 3.9-2.1 6.5-5.6 6.5-9.8V6L12 3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    apple: (
      <>
        <path d="M15.3 8.2c-.9-1.1-2.2-1.2-2.8-1.2-.6 0-1.6.4-2.4.4-.8 0-1.7-.4-2.7-.4-1.4 0-2.7.8-3.4 2-1.5 2.6-.4 6.4 1.1 8.5.8 1 1.6 2.2 2.8 2.1 1.1 0 1.5-.7 2.9-.7s1.7.7 2.9.7c1.2 0 2-1.1 2.7-2.2.9-1.2 1.2-2.5 1.2-2.6 0 0-2.4-.9-2.4-3.7 0-2.3 1.9-3.4 2-3.5-.9-1.3-2.3-1.4-2.9-1.4Z" />
        <path d="M14.4 4.8c.6-.7 1-1.8.9-2.8-.9 0-2 .6-2.6 1.3-.6.6-1.1 1.7-1 2.7 1 .1 2-.5 2.7-1.2Z" />
      </>
    ),
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  };

  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      {paths[name]}
    </svg>
  );
}

function AppPreview({
  peopleCount,
  generated,
  reactionText,
}: {
  peopleCount: number;
  generated: Generation[];
  reactionText: string;
}) {
  const [kneeling, setKneeling] = useState<Set<number>>(new Set());

  function toggle(index: number) {
    setKneeling((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  return (
    <div className="desktop-shell">
      <div className="desktop-topbar">
        <span className="traffic traffic-red" />
        <span className="traffic traffic-yellow" />
        <span className="traffic traffic-green" />
        <span className="desktop-title">真实案例预览 · 点击任意人物</span>
        <span className="live-pill">
          <span /> LIVE
        </span>
      </div>
      <div className="desktop-stage">
        <div className="wall-note">
          <span>今晚谁倒垃圾？</span>
          <strong>反正不是我</strong>
        </div>
        <div className="fake-window window-a">
          <span />
          <span />
          <span />
        </div>
        <div className="fake-window window-b">
          <span />
          <span />
        </div>
        <div className="dock">
          {["C", "⌁", "♪", "◫", "⌘"].map((item) => (
            <i key={item}>{item}</i>
          ))}
        </div>
        <div className="floor-line" />
        {Array.from({ length: peopleCount }, (_, index) => {
          const personIndex = index + 1;
          const isKneeling = kneeling.has(index);
          const pose: Pose = isKneeling
            ? "kneel"
            : index % 2
              ? "crawl-2"
              : "crawl-1";
          const result = generated.find(
            (item) =>
              item.personIndex === personIndex && item.pose === pose,
          );
          const imageSource = result
            ? `data:${result.mimeType};base64,${result.image}`
            : `/case-study/sprites/person${personIndex}-${pose}.png`;

          return (
            <button
              aria-label={`点击第 ${personIndex} 个桌宠`}
              className={`generated-pet pet-${personIndex} ${isKneeling ? "is-kneeling" : ""}`}
              key={personIndex}
              onClick={() => toggle(index)}
              type="button"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={`第 ${personIndex} 个桌宠的 ${pose} 动作`}
                src={imageSource}
              />
              {isKneeling && (
                <span className="speech-pop">{reactionText || "爸"}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Studio() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [peopleCount, setPeopleCount] = useState(4);
  const [hints, setHints] = useState(["", "", "", ""]);
  const [reactionText, setReactionText] = useState("爸");
  const [consent, setConsent] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [generated, setGenerated] = useState<Generation[]>([]);
  const [phase, setPhase] = useState<
    "idle" | "generating" | "complete" | "error"
  >("idle");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const totalJobs = peopleCount * POSES.length;

  useEffect(() => {
    fetch("/api/status")
      .then((response) => response.json())
      .then((data) => setConfigured(Boolean(data.configured)))
      .catch(() => setConfigured(false));
  }, []);

  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  const statusText = useMemo(() => {
    if (phase === "generating")
      return `正在生成 ${progress}/${totalJobs} 个动作`;
    if (phase === "complete") return "素材已就绪";
    if (phase === "error") return "需要处理";
    if (configured === null) return "检查生成服务";
    return configured ? "AI 已连接" : "演示模式";
  }, [configured, phase, progress, totalJobs]);

  function acceptFile(next: File | null) {
    if (!next) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(next.type)) {
      setMessage("请选择 JPG、PNG 或 WebP 图片。");
      setPhase("error");
      return;
    }
    if (next.size > 12 * 1024 * 1024) {
      setMessage("图片不能超过 12 MB。");
      setPhase("error");
      return;
    }
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setFile(next);
    setPhotoUrl(URL.createObjectURL(next));
    setGenerated([]);
    setProgress(0);
    setPhase("idle");
    setMessage("");
  }

  function onDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    acceptFile(event.dataTransfer.files[0] ?? null);
  }

  function onInput(event: ChangeEvent<HTMLInputElement>) {
    acceptFile(event.target.files?.[0] ?? null);
  }

  function onUploadKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inputRef.current?.click();
    }
  }

  async function generateOne(personIndex: number, pose: Pose) {
    if (!file) throw new Error("请先上传一张合影。");
    const form = new FormData();
    form.append("image", file);
    form.append("pose", pose);
    form.append("personIndex", String(personIndex));
    form.append("peopleCount", String(peopleCount));
    form.append("personHint", hints[personIndex - 1] || "");
    form.append("consent", "true");

    const response = await fetch("/api/generate", {
      method: "POST",
      body: form,
    });
    const data = (await response.json()) as {
      error?: string;
      image?: string;
      mimeType?: string;
    };
    if (!response.ok || !data.image) {
      throw new Error(data.error || "生成失败，请稍后重试。");
    }
    return {
      personIndex,
      pose,
      image: data.image,
      mimeType: data.mimeType || "image/png",
    } satisfies Generation;
  }

  async function startGeneration() {
    if (!file) {
      setMessage("先放进来一张合影。");
      setPhase("error");
      inputRef.current?.click();
      return;
    }
    if (!consent) {
      setMessage("请先确认已获得照片中所有人的授权。");
      setPhase("error");
      return;
    }

    if (!configured) {
      setPhase("generating");
      setMessage("当前站点未配置生成密钥，正在载入交互演示。");
      setProgress(0);
      for (let step = 1; step <= totalJobs; step += 1) {
        await new Promise((resolve) => setTimeout(resolve, 75));
        setProgress(step);
      }
      setPhase("complete");
      setMessage(
        "这是交互演示；配置 OPENAI_API_KEY 后即可生成并下载真实透明素材。",
      );
      return;
    }

    setPhase("generating");
    setMessage("每个人生成两帧爬行和一帧正面跪姿，请不要关闭页面。");
    setProgress(0);
    setGenerated([]);

    try {
      const results: Generation[] = [];
      for (let personIndex = 1; personIndex <= peopleCount; personIndex += 1) {
        const personResults = await Promise.all(
          POSES.map((pose) => generateOne(personIndex, pose)),
        );
        results.push(...personResults);
        setGenerated([...results]);
        setProgress(results.length);
      }
      setPhase("complete");
      setMessage("真实透明素材已生成。点击预览里的人试试，然后下载 macOS 素材包。");
    } catch (error) {
      setPhase("error");
      setMessage(
        error instanceof Error ? error.message : "生成失败，请稍后重试。",
      );
    }
  }

  async function downloadPack() {
    if (generated.length !== totalJobs) return;
    const zip = new JSZip();
    const assets = zip.folder("Assets");
    const people = Array.from({ length: peopleCount }, (_, index) => {
      const number = index + 1;
      const id = `person-${String(number).padStart(2, "0")}`;
      const name = `舍友 ${number}`;
      const crawlFrames = [
        `${id}-crawl-1.png`,
        `${id}-crawl-2.png`,
      ];
      const kneelFrame = `${id}-kneel.png`;

      for (const item of generated.filter(
        (result) => result.personIndex === number,
      )) {
        assets?.file(`${id}-${item.pose}.png`, item.image, { base64: true });
      }

      return {
        id,
        displayName: name,
        crawlFrames,
        kneelFrame,
      };
    });

    assets?.file(
      "pet_manifest.json",
      JSON.stringify(
        {
          reactionText: reactionText.trim() || "爸",
          speechText: reactionText.trim() || "爸",
          people,
        },
        null,
        2,
      ),
    );
    zip.file(
      "README.md",
      `# 舍友桌宠生成素材包

本包只包含生成后的透明 PNG 与桌宠清单，不包含原始合影。

## 构建 macOS 应用

1. 安装本仓库的 \`build-group-photo-crawl-pet\` Skill。
2. 使用 Skill 创建一个新项目。
3. 用本包的 \`Assets\` 目录替换项目中的 \`Sources/PhotoCrawlPet/Assets\`。
4. 运行模板内的 \`scripts/build_app.sh\` 和 \`scripts/check_demo.sh\`。

公开发布代码时，不要提交本素材包或任何带有人物肖像的构建产物。
`,
    );

    const blob = await zip.generateAsync({ type: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "roomie-deskpet-assets.zip";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <main>
      <nav className="nav">
        <a className="brand" href="#top" aria-label="舍友桌宠首页">
          <span className="brand-mark">
            <i />
            <i />
            <i />
          </span>
          <span>
            舍友桌宠
            <small>ROOMIE DESKPET</small>
          </span>
        </a>
        <div className="nav-links">
          <a href="#case">真实案例</a>
          <a href="#studio">开始制作</a>
          <a href="#how">怎么实现</a>
          <a href="#privacy">隐私边界</a>
        </div>
        <a className="nav-cta" href="#studio">
          打开工作台 <Icon name="arrow" size={16} />
        </a>
      </nav>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">
            <span>MACOS DESKTOP PET LAB</span>
            <i>VOL. 01</i>
          </p>
          <h1>
            把那张合影，
            <span>放出来爬。</span>
          </h1>
          <p className="hero-lede">
            上传一张合影，保留每个人的脸、发型和衣服，生成会在桌面四处爬行的
            macOS 小人。点一下，他就正面跪好回应。
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#studio">
              <Icon name="spark" />
              免费做个预览
            </a>
            <span className="hero-note">
              <Icon name="shield" size={17} />
              原图不落盘 · 素材本地下载
            </span>
          </div>
        </div>
        <div className="hero-sticker" aria-hidden="true">
          <span className="sticker-label">ROOMIE-DESKPET.app</span>
          <div className="crawl-diagram">
            <i className="diagram-head" />
            <i className="diagram-body" />
            <i className="diagram-limb limb-1" />
            <i className="diagram-limb limb-2" />
            <i className="diagram-limb limb-3" />
            <i className="diagram-limb limb-4" />
          </div>
          <p>CLICK → KNEEL → “爸”</p>
          <b>可恶，但很好笑</b>
        </div>
        <div className="hero-tape" aria-hidden="true">
          四个人，三种动作，一个桌面。
        </div>
      </section>

      <section className="case-section" id="case">
        <div className="case-heading">
          <div>
            <span className="case-badge">真实案例 / CASE 001</span>
            <h2>一张合影，最后真的爬上桌面。</h2>
          </div>
          <p>
            从人物身份锁定、动作生成到透明桌宠，完整展示同一套素材的变化。
            本案例人物与素材均为 AI 生成，并经项目所有者授权公开展示。
          </p>
        </div>
        <div className="case-grid">
          <article className="case-card">
            <div className="case-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="四位 AI 生成人物在大学走廊里的合影"
                src="/case-study/group-photo.webp"
              />
            </div>
            <div className="case-meta">
              <span>01 / 合影</span>
              <p>四人合影，按左到右锁定人物身份。</p>
            </div>
          </article>
          <article className="case-card case-card-process">
            <div className="case-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="人物爬行动作在洋红背景上的生成过程"
                src="/case-study/process-sheet.webp"
              />
            </div>
            <div className="case-meta">
              <span>02 / 过程</span>
              <p>生成两帧爬行动作，再去除洋红背景。</p>
            </div>
          </article>
          <article className="case-card case-card-effect">
            <div className="case-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="四个人物在 macOS 桌面爬行，其中一人跪下说爸"
                src="/case-study/desktop-effect.webp"
              />
            </div>
            <div className="case-meta">
              <span>03 / 效果</span>
              <p>透明人物在桌面爬行；点击后正面跪姿回应。</p>
            </div>
          </article>
        </div>
        <p className="case-route" aria-label="案例流程">
          合影 <i>→</i> 动作 <i>→</i> 桌面
        </p>
      </section>

      <section className="studio-section" id="studio">
        <div className="section-heading">
          <div>
            <span className="step-index">02 / WORKBENCH</span>
            <h2>桌宠制作台</h2>
          </div>
          <p>
            一张清晰、人物无遮挡的全身合影效果最好。当前最多支持 4 人，按照片从左到右编号。
          </p>
        </div>

        <div className="workbench">
          <aside className="controls">
            <div className="control-block">
              <div className="control-title">
                <span>1</span>
                <div>
                  <strong>放入合影</strong>
                  <small>JPG / PNG / WebP · 最大 12 MB</small>
                </div>
              </div>
              <input
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={onInput}
                ref={inputRef}
                type="file"
              />
              <button
                className={`dropzone ${photoUrl ? "has-photo" : ""}`}
                onClick={() => inputRef.current?.click()}
                onDragOver={(event) => event.preventDefault()}
                onDrop={onDrop}
                onKeyDown={onUploadKeyDown}
                type="button"
              >
                {photoUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt="已上传合影预览" src={photoUrl} />
                    <span className="replace-photo">更换照片</span>
                  </>
                ) : (
                  <>
                    <span className="upload-icon">
                      <Icon name="upload" size={24} />
                    </span>
                    <strong>拖进来，或点这里选择</strong>
                    <small>推荐完整露出脸、手、脚</small>
                  </>
                )}
              </button>
            </div>

            <div className="control-block">
              <div className="control-title">
                <span>2</span>
                <div>
                  <strong>告诉我有几个人</strong>
                  <small>从照片左边往右数</small>
                </div>
              </div>
              <div className="count-row">
                {Array.from({ length: MAX_PEOPLE }, (_, index) => index + 1).map(
                  (count) => (
                    <button
                      aria-pressed={peopleCount === count}
                      className={peopleCount === count ? "active" : ""}
                      key={count}
                      onClick={() => {
                        setPeopleCount(count);
                        setGenerated([]);
                        setPhase("idle");
                      }}
                      type="button"
                    >
                      {count}
                    </button>
                  ),
                )}
              </div>
              <div className="people-hints">
                {Array.from({ length: peopleCount }, (_, index) => (
                  <label key={index}>
                    <span>人物 {index + 1}</span>
                    <input
                      maxLength={120}
                      onChange={(event) => {
                        const next = [...hints];
                        next[index] = event.target.value;
                        setHints(next);
                      }}
                      placeholder={
                        index === 0 ? "可选：白衬衫、最左边" : "可选识别特征"
                      }
                      type="text"
                      value={hints[index]}
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="control-block compact-block">
              <div className="control-title">
                <span>3</span>
                <div>
                  <strong>点击后让他说</strong>
                  <small>会显示在气泡里，并用系统语音读出</small>
                </div>
              </div>
              <label className="reaction-input">
                <input
                  maxLength={8}
                  onChange={(event) => setReactionText(event.target.value)}
                  type="text"
                  value={reactionText}
                />
                <span>{reactionText.length}/8</span>
              </label>
            </div>

            <label className="consent-row">
              <input
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                type="checkbox"
              />
              <span className="custom-check" />
              <span>
                我确认已获得照片中所有人的授权，仅用于本人私下娱乐。
              </span>
            </label>

            <button
              className="generate-button"
              disabled={phase === "generating"}
              onClick={startGeneration}
              type="button"
            >
              {phase === "generating" ? (
                <>
                  <span className="spinner" />
                  正在制作 {progress}/{totalJobs}
                </>
              ) : (
                <>
                  <Icon name="spark" />
                  {configured ? "生成桌宠素材" : "生成交互演示"}
                </>
              )}
            </button>
            <div
              className={`system-message ${phase === "error" ? "error" : ""}`}
              role="status"
            >
              <span
                className={`status-dot ${configured ? "online" : "demo"}`}
              />
              <div>
                <strong>{statusText}</strong>
                <small>
                  {message ||
                    "生成后可在右侧预览，并下载不含原始合影的素材包。"}
                </small>
              </div>
            </div>
          </aside>

          <div className="preview-column">
            <AppPreview
              generated={generated}
              peopleCount={peopleCount}
              reactionText={reactionText}
            />
            <div className="preview-footer">
              <div>
                <span className="preview-kicker">OUTPUT / 3 FRAMES EACH</span>
                <strong>两帧爬行 + 一帧正面跪姿</strong>
              </div>
              <button
                className="download-button"
                disabled={generated.length !== totalJobs}
                onClick={downloadPack}
                type="button"
              >
                <Icon name="download" />
                下载 macOS 素材包
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="how-section" id="how">
        <div className="how-intro">
          <span className="step-index">03 / UNDER THE HOOD</span>
          <h2>
            不是把照片
            <br />
            <em>横过来。</em>
          </h2>
          <p>
            每个人会被单独重绘为完整的人类爬行动作，保留面部和穿着，再装进透明的原生
            AppKit 窗口。桌面图标和其他应用窗口会成为他们绕行的障碍。
          </p>
        </div>
        <ol className="process-list">
          <li>
            <span>01</span>
            <div>
              <strong>人物分离</strong>
              <p>按从左到右的位置识别每个人，避免串脸和服装互换。</p>
            </div>
            <i>PHOTO → PEOPLE</i>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>动作重绘</strong>
              <p>生成两段交替爬行动作，加一张正面对镜头的跪姿。</p>
            </div>
            <i>PEOPLE → SPRITES</i>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>原生桌宠</strong>
              <p>Swift + AppKit 透明置顶窗口，支持拖动、点击和系统语音。</p>
            </div>
            <i>SPRITES → .APP</i>
          </li>
        </ol>
      </section>

      <section className="privacy-section" id="privacy">
        <div className="privacy-card">
          <span className="privacy-icon">
            <Icon name="shield" size={30} />
          </span>
          <div>
            <span className="step-index">04 / HOUSE RULES</span>
            <h2>合影可以玩，边界不能爬过去。</h2>
          </div>
          <ul>
            <li>必须获得照片中所有人的明确授权</li>
            <li>上传文件仅在当前生成请求中临时处理</li>
            <li>公开案例必须取得单独授权，并注明素材许可边界</li>
            <li>请勿把人物素材用于骚扰、冒充或公开传播</li>
          </ul>
        </div>
        <div className="mac-card">
          <Icon name="apple" size={34} />
          <div>
            <span>BUILD LOCALLY</span>
            <strong>最后一步，在你的 Mac 上完成。</strong>
            <p>
              网站交付透明素材与清单；开源 Skill 会在本地构建 Universal 2
              应用，因此照片、签名证书和私人产物不会进入公开服务器。
            </p>
          </div>
        </div>
      </section>

      <footer>
        <a className="brand footer-brand" href="#top">
          <span className="brand-mark">
            <i />
            <i />
            <i />
          </span>
          <span>
            舍友桌宠
            <small>ROOMIE DESKPET</small>
          </span>
        </a>
        <p>开源实验产品 · 别让朋友知道是我做的</p>
        <a href="#studio">再做一个 ↑</a>
      </footer>
    </main>
  );
}
