export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({
    configured: Boolean(process.env.OPENAI_API_KEY),
    model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1.5",
    retention: "ephemeral",
  });
}
