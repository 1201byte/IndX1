interface ParsedSDPrompt {
  positive: string;
  negative: string;
}

function parseSDPrompt(input: string): ParsedSDPrompt {
  let text = input;

  const negativeParts: string[] = [];
  text = text.replace(/\[([^\[\]]+)\]/g, (_, inner) => {
    negativeParts.push(inner.trim());
    return "";
  });

  text = text.replace(/\bBREAK\b/g, ",");

  text = text.replace(/\(([^()]+?):([\d.]+)\)/g, (_, word, weight) => {
    const w = parseFloat(weight);
    if (w >= 1.3) return `(${word.trim()})`;
    if (w <= 0.7) {
      negativeParts.push(word.trim());
      return "";
    }
    return word.trim();
  });

  text = text.replace(/\(([^()]+?):([\d.]+)\)/g, (_, word) => word.trim());

  text = text.replace(/\(\(\(([^()]+)\)\)\)/g, "($1)");
  text = text.replace(/\(\(([^()]+)\)\)/g, "($1)");

  text = text.replace(/[{}]/g, "");

  text = text
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .join(", ");

  return {
    positive: text,
    negative: negativeParts.join(", "),
  };
}

export async function generateImageB64(
  prompt: string,
  size: string = "1024x1024",
  sdPrompt: boolean = false
): Promise<string> {
  const [w, h] = size.split("x").map(Number);
  const width = w || 1024;
  const height = h || 1024;
  const seed = Math.floor(Math.random() * 1_000_000);

  let positive = prompt;
  let negative = "";

  if (sdPrompt) {
    const parsed = parseSDPrompt(prompt);
    positive = parsed.positive;
    negative = parsed.negative;
  }

  const params = new URLSearchParams({
    width: String(width),
    height: String(height),
    seed: String(seed),
    nologo: "true",
    model: "flux",
    enhance: "true",
  });
  if (negative) params.set("negative_prompt", negative);

  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(positive)}?${params.toString()}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Image generation failed: ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  return buffer.toString("base64");
}
