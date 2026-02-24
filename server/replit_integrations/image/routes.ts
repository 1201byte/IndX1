import type { Express, Request, Response } from "express";
import { openai } from "./client";
import { z } from "zod";
import { storage } from "../../storage";

const imageGenSchema = z.object({
  prompt: z.string().min(1).max(1000),
  size: z.enum(["1024x1024", "1024x1536", "1536x1024", "auto"]).default("1024x1024"),
});

export function registerImageRoutes(app: Express): void {
  app.post("/api/generate-image", async (req: Request, res: Response) => {
    try {
      const parsed = imageGenSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "A valid prompt is required (max 1000 characters)" });
      }
      const { prompt, size } = parsed.data;

      const response = await openai.images.generate({
        model: "gpt-image-1",
        prompt,
        n: 1,
        size,
      });

      const imageData = response.data[0];

      const b64 = imageData.b64_json || "";
      await storage.createImageGeneration({
        prompt,
        size,
        imageData: b64 ? `data:image/png;base64,${b64}` : imageData.url || null,
      });

      res.json({
        url: imageData.url,
        b64_json: imageData.b64_json,
      });
    } catch (error) {
      console.error("Error generating image:", error);
      res.status(500).json({ error: "Failed to generate image" });
    }
  });
}

