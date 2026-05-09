import type { Express, Request, Response } from "express";
import { generateImageB64 } from "./client";
import { z } from "zod";
import { storage } from "../../storage";

const imageGenSchema = z.object({
  prompt: z.string().min(1).max(1000),
  size: z.enum(["1024x1024", "1024x1536", "1536x1024", "auto"]).default("1024x1024"),
  sdPrompt: z.boolean().optional().default(false),
});

export function registerImageRoutes(app: Express): void {
  app.post("/api/generate-image", async (req: Request, res: Response) => {
    try {
      const parsed = imageGenSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "A valid prompt is required (max 1000 characters)" });
      }
      const { prompt, size, sdPrompt } = parsed.data;

      const b64 = await generateImageB64(prompt, size, sdPrompt);

      await storage.createImageGeneration({
        prompt,
        size,
        imageData: `data:image/png;base64,${b64}`,
      });

      res.json({
        b64_json: b64,
      });
    } catch (error) {
      console.error("Error generating image:", error);
      res.status(500).json({ error: "Failed to generate image" });
    }
  });
}

