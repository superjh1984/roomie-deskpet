export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const POSES = new Set(["crawl-1", "crawl-2", "kneel"]);

function safeInteger(value: FormDataEntryValue | null, fallback: number) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function buildPrompt({
  pose,
  personIndex,
  peopleCount,
  personHint,
}: {
  pose: string;
  personIndex: number;
  peopleCount: number;
  personHint: string;
}) {
  const poseDirection =
    pose === "kneel"
      ? `Show the person kneeling upright on both knees, facing the camera directly.
Both hands rest naturally on the thighs. The full body, both hands, both knees,
both feet, hair, and clothing must be completely visible. The expression is
playful and cooperative.`
      : pose === "crawl-1"
        ? `Show the person crawling on all fours in a human bear-crawl pose,
traveling toward screen-right. Left hand and right knee are forward.`
        : `Show the same person crawling on all fours toward screen-right in the
opposite animation phase. Right hand and left knee are forward.`;

  return `Create one clean, production-ready full-body character sprite from the
provided reference photo.

Use only person ${personIndex} of ${peopleCount}, counted from left to right in
the photo. ${personHint ? `Identification hint: ${personHint}.` : ""}

Preserve that person's recognizable face, hairstyle, body proportions, clothing,
colors, shoes, and distinguishing details. Keep the result photorealistic and
human; do not turn them into an animal, mascot, doll, or cartoon.

${poseDirection}

Output exactly one person, centered on a transparent background. No floor, no
shadow, no props, no text, no border, no duplicate limbs, and no cropped body
parts. Leave generous transparent padding around the complete figure.`;
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json(
      {
        error:
          "在线生成功能尚未配置。请在部署环境中设置 OPENAI_API_KEY。",
        code: "not_configured",
      },
      { status: 503 },
    );
  }

  let incoming: FormData;
  try {
    incoming = await request.formData();
  } catch {
    return Response.json({ error: "无法读取上传内容。" }, { status: 400 });
  }

  if (incoming.get("consent") !== "true") {
    return Response.json(
      { error: "请先确认已获得照片中所有人的授权。" },
      { status: 400 },
    );
  }

  const image = incoming.get("image");
  if (!(image instanceof File)) {
    return Response.json({ error: "请选择一张照片。" }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(image.type)) {
    return Response.json(
      { error: "仅支持 JPG、PNG 或 WebP 图片。" },
      { status: 415 },
    );
  }
  if (image.size <= 0 || image.size > MAX_UPLOAD_BYTES) {
    return Response.json(
      { error: "图片大小需在 12 MB 以内。" },
      { status: 413 },
    );
  }

  const pose = String(incoming.get("pose") ?? "");
  const peopleCount = Math.min(
    4,
    Math.max(1, safeInteger(incoming.get("peopleCount"), 1)),
  );
  const personIndex = Math.min(
    peopleCount,
    Math.max(1, safeInteger(incoming.get("personIndex"), 1)),
  );
  const personHint = String(incoming.get("personHint") ?? "")
    .trim()
    .slice(0, 120);

  if (!POSES.has(pose)) {
    return Response.json({ error: "不支持的动作类型。" }, { status: 400 });
  }

  const outbound = new FormData();
  outbound.append(
    "model",
    process.env.OPENAI_IMAGE_MODEL || "gpt-image-1.5",
  );
  outbound.append("image", image, image.name || "group-photo.png");
  outbound.append(
    "prompt",
    buildPrompt({ pose, personIndex, peopleCount, personHint }),
  );
  outbound.append("quality", "low");
  outbound.append("size", "1024x1024");
  outbound.append("background", "transparent");
  outbound.append("output_format", "png");

  let upstream: Response;
  try {
    upstream = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: outbound,
    });
  } catch {
    return Response.json(
      { error: "生成服务暂时无法连接，请稍后重试。" },
      { status: 502 },
    );
  }

  const requestId = upstream.headers.get("x-request-id");
  const payload = (await upstream.json().catch(() => null)) as {
    data?: Array<{ b64_json?: string }>;
    error?: {
      code?: string;
      message?: string;
      moderation_details?: { categories?: string[] };
    };
  } | null;

  if (!upstream.ok || !payload?.data?.[0]?.b64_json) {
    const blocked = payload?.error?.code === "moderation_blocked";
    const hint = blocked
      ? "该照片或描述未通过安全检查。请更换照片，或删除带有攻击性的描述。"
      : payload?.error?.message || "生成失败，请稍后重试。";

    console.error("Roomie DeskPet image generation failed", {
      status: upstream.status,
      requestId,
      code: payload?.error?.code,
      categories: payload?.error?.moderation_details?.categories,
    });

    return Response.json(
      { error: hint, code: payload?.error?.code, requestId },
      { status: upstream.status >= 400 ? upstream.status : 502 },
    );
  }

  return Response.json({
    image: payload.data[0].b64_json,
    mimeType: "image/png",
    pose,
    personIndex,
    requestId,
  });
}
