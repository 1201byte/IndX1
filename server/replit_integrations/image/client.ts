export async function generateImageB64(
  prompt: string,
  size: string = "1024x1024"
): Promise<string> {
  const [w, h] = size.split("x").map(Number);
  const width = w || 1024;
  const height = h || 1024;
  const seed = Math.floor(Math.random() * 1_000_000);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&seed=${seed}&nologo=true`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Image generation failed: ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  return buffer.toString("base64");
}
