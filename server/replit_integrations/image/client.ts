import OpenAI from "openai";

const gemini = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

const SD_SYSTEM_PROMPT = `You are a Stable Diffusion prompt engineer. Convert the user's plain-English image description into a single-line, comma-separated Stable Diffusion command-style prompt.

Rules:
- Output ONE single line of comma-separated tags. No prose, no explanations, no quotes, no markdown.
- Lead with the main subject and action, then add descriptive tags in this order: subject, subject details, environment/setting, lighting, composition/camera, art style, quality modifiers.
- Use concise tag fragments (1-4 words each), not full sentences.
- Always include quality modifiers near the end such as: "highly detailed, sharp focus, intricate details, professional, 8k, masterpiece, best quality".
- Add appropriate style tags based on the subject (e.g. "cinematic lighting, depth of field, bokeh" for scenes; "studio lighting, product shot" for objects; "trending on artstation, concept art" for fantasy/sci-fi).
- Add camera/lens tags when realistic (e.g. "wide angle, 35mm, hdr").
- Keep it under 60 tags total.
- Do NOT add negative prompts.
- Do NOT use parentheses with weights like (word:1.2).

Example:
User: "a cat sleeping on a couch"
Output: a fluffy ginger cat sleeping, curled up, peaceful expression, soft fur, cozy living room couch, warm sunlight through window, golden hour, soft shadows, shallow depth of field, photorealistic, cinematic lighting, highly detailed, sharp focus, professional photography, 8k, masterpiece, best quality`;

async function enhancePrompt(userPrompt: string): Promise<string> {
  try {
    const response = await gemini.chat.completions.create({
      model: "gemini-2.5-flash",
      max_completion_tokens: 600,
      messages: [
        { role: "system", content: SD_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
    });
    const enhanced = response.choices[0]?.message?.content?.trim();
    if (enhanced && enhanced.length > 10) {
      return enhanced.replace(/^["']|["']$/g, "").replace(/\n/g, ", ");
    }
  } catch (err) {
    console.error("Prompt enhancement failed, using original:", err);
  }
  return userPrompt;
}

export async function generateImageB64(
  prompt: string,
  size: string = "1024x1024",
  sdPrompt: boolean = false
): Promise<string> {
  const enhancedPrompt = sdPrompt ? await enhancePrompt(prompt) : prompt;
  const [w, h] = size.split("x").map(Number);
  const width = w || 1024;
  const height = h || 1024;
  const seed = Math.floor(Math.random() * 1_000_000);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}?width=${width}&height=${height}&seed=${seed}&nologo=true`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Image generation failed: ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  return buffer.toString("base64");
}
