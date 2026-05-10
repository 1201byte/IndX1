import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import OpenAI from "openai";
import { z } from "zod";
import { registerImageRoutes } from "./replit_integrations/image";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";

const searchQuerySchema = z.object({
  query: z.string().min(1).max(500),
  previousAnswer: z.string().optional(),
  followUp: z.string().optional(),
});

const codeGenSchema = z.object({
  prompt: z.string().min(1).max(2000),
  language: z.string().min(1).max(50).default("javascript"),
  previousCode: z.string().optional(),
  improvement: z.string().optional(),
});

const creativeGenSchema = z.object({
  prompt: z.string().min(1).max(2000),
  format: z.string().min(1).max(50),
  tone: z.string().min(1).max(50),
  previousContent: z.string().optional(),
  improvement: z.string().optional(),
});

const ideaGenSchema = z.object({
  prompt: z.string().min(1).max(2000),
  category: z.string().min(1).max(50),
  previousContent: z.string().optional(),
  improvement: z.string().optional(),
});

const chatSchema = z.object({
  message: z.string().min(1).max(4000),
  conversationId: z.number().optional(),
});

function getOpenAI() {
  return new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
  });
}

interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
}

async function searchWeb(query: string): Promise<WebSearchResult[]> {
  try {
    const response = await getOpenAI().chat.completions.create({
      model: "gemini-2.5-flash",
      max_completion_tokens: 4096,
      messages: [
        {
          role: "system",
          content: `You are a web research assistant. Given a search query, identify 5-8 real, authoritative web pages that contain relevant information.

You MUST respond with a JSON object in this exact format:
{"sources": [{"title": "Page Title", "url": "https://example.com/page", "snippet": "Brief description of the relevant content found on this page."}]}

Rules:
- Use REAL, well-known URLs from authoritative sites (Wikipedia, official docs, major news outlets, government sites, academic institutions)
- Each snippet should describe what specific information the page contains related to the query
- URLs must be real domains that actually exist (e.g. en.wikipedia.org, docs.python.org, nytimes.com, reuters.com, nature.com)
- Do not invent fake URLs or domains`
        },
        {
          role: "user",
          content: query,
        },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(content);

    let results: WebSearchResult[] = [];
    if (Array.isArray(parsed.sources)) {
      results = parsed.sources;
    } else if (Array.isArray(parsed.results)) {
      results = parsed.results;
    } else if (Array.isArray(parsed)) {
      results = parsed;
    } else {
      const firstArrayKey = Object.keys(parsed).find((k) => Array.isArray(parsed[k]));
      if (firstArrayKey) results = parsed[firstArrayKey];
    }

    return results
      .filter((r: any) => r && typeof r.title === "string" && typeof r.url === "string")
      .slice(0, 8)
      .map((r: any) => ({
        title: r.title,
        url: r.url,
        snippet: r.snippet || r.description || "",
      }));
  } catch (error) {
    console.error("Web search error:", error);
    return [];
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  await setupAuth(app);
  registerAuthRoutes(app);
  registerImageRoutes(app);

  app.post("/api/generate-creative", async (req, res) => {
    try {
      const parsed = creativeGenSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "A valid prompt, format, and tone are required" });
      }
      const { prompt, format, tone, previousContent, improvement } = parsed.data;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const creativeSystemPrompt = previousContent && improvement
        ? `You are a brilliant creative writer. The user has this existing ${format} content written with a ${tone} tone:

---
${previousContent}
---

They want you to revise it based on this feedback: "${improvement}"

Rules:
- Rewrite the content incorporating the feedback
- Maintain a ${tone} tone unless the feedback changes it
- Output ONLY the revised content, no explanations or commentary`
        : `You are a brilliant creative writer. Generate ${format} content with a ${tone} tone based on the user's description.

Rules:
- Write compelling, engaging, and original ${format} content
- Maintain a consistent ${tone} tone throughout
- Use vivid language, imagery, and creative techniques appropriate for ${format}
- Structure the output appropriately for the format (e.g., stanzas for poetry, paragraphs for stories)
- Output ONLY the creative content, no meta-commentary or explanations`;

      const stream = await getOpenAI().chat.completions.create({
        model: "gemini-2.5-flash",
        max_completion_tokens: 8192,
        messages: [
          {
            role: "system",
            content: creativeSystemPrompt,
          },
          {
            role: "user",
            content: previousContent && improvement ? improvement : prompt,
          },
        ],
        stream: true,
      });

      let fullContent = "";

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullContent += content;
          res.write(`data: ${JSON.stringify({ type: "content", data: content })}\n\n`);
        }
      }

      await storage.createCreativeGeneration({ prompt, format, tone, content: fullContent });

      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Creative generation error:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: "error", data: "Creative generation failed. Please try again." })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Creative generation failed" });
      }
    }
  });

  app.post("/api/generate-code", async (req, res) => {
    try {
      const parsed = codeGenSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "A valid prompt and language are required" });
      }
      const { prompt, language, previousCode, improvement } = parsed.data;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const codeSystemPrompt = previousCode && improvement
        ? `You are CodeX, an expert code generation assistant. The user has this existing ${language} code:

\`\`\`
${previousCode}
\`\`\`

They want you to improve it based on this feedback: "${improvement}"

Rules:
- Output ONLY the improved code, no markdown fences, no explanations
- Apply the feedback precisely and produce a better version
- Maintain the same language (${language}) and overall structure where appropriate
- Follow ${language} best practices`
        : `You are CodeX, an expert code generation assistant. Generate clean, production-ready ${language} code based on the user's description.

Rules:
- Output ONLY the code, no markdown fences, no explanations before or after
- Write clean, well-structured, idiomatic ${language} code
- Include brief inline comments for complex logic
- Follow ${language} best practices and conventions
- If the request is ambiguous, make reasonable assumptions and produce working code`;

      const stream = await getOpenAI().chat.completions.create({
        model: "gemini-2.5-flash",
        max_completion_tokens: 8192,
        messages: [
          {
            role: "system",
            content: codeSystemPrompt,
          },
          {
            role: "user",
            content: previousCode && improvement ? improvement : prompt,
          },
        ],
        stream: true,
      });

      let fullCode = "";

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullCode += content;
          res.write(`data: ${JSON.stringify({ type: "code", data: content })}\n\n`);
        }
      }

      await storage.createCodeGeneration({ prompt, language, code: fullCode });

      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Code generation error:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: "error", data: "Code generation failed. Please try again." })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Code generation failed" });
      }
    }
  });

  app.post("/api/search", async (req, res) => {
    try {
      const parsed = searchQuerySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "A valid search query is required" });
      }
      const { query, previousAnswer, followUp } = parsed.data;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const isFollowUp = !!(previousAnswer && followUp);
      const sources = isFollowUp ? [] : await searchWeb(query);
      res.write(`data: ${JSON.stringify({ type: "sources", data: sources })}\n\n`);

      const sourcesContext = sources.map((s, i) =>
        `[${i + 1}] ${s.title}\nURL: ${s.url}\n${s.snippet}`
      ).join("\n\n");

      const searchSystemPrompt = isFollowUp
        ? `You are IndX, an AI-powered search engine assistant. You previously answered a question about "${query}" with this response:

---
${previousAnswer}
---

The user has a follow-up comment or question: "${followUp}"

Instructions:
- Directly address the follow-up, building on your previous answer
- Use markdown formatting: headers (##), bold (**text**), bullet points where appropriate
- Be concise and focused on what the user specifically asked
- Start directly with the response, no preamble`
        : `You are IndX, an AI-powered search engine assistant. Your job is to provide comprehensive, accurate answers to user queries based on web research.

Here are the web sources found for this query:

${sourcesContext}

Instructions:
- Provide a clear, well-structured answer using the information from these sources
- Use markdown formatting: headers (##), bold (**text**), bullet points, and numbered lists where appropriate
- Be comprehensive but concise - aim for 200-400 words
- Reference information naturally without explicit citation numbers
- If the sources don't fully cover the topic, supplement with your knowledge but note this
- Start directly with the answer, don't repeat the question`;

      const stream = await getOpenAI().chat.completions.create({
        model: "gemini-2.5-flash",
        max_completion_tokens: 8192,
        messages: [
          {
            role: "system",
            content: searchSystemPrompt,
          },
          {
            role: "user",
            content: isFollowUp ? followUp! : query,
          },
        ],
        stream: true,
      });

      let fullAnswer = "";

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullAnswer += content;
          res.write(`data: ${JSON.stringify({ type: "answer", data: content })}\n\n`);
        }
      }

      await storage.createSearch({
        query,
        answer: fullAnswer,
        sources,
      });

      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Search API error:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: "error", data: "Search failed. Please try again." })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Search failed" });
      }
    }
  });

  app.get("/api/searches", async (_req, res) => {
    try {
      const results = await storage.getSearches();
      res.json(results);
    } catch (error) {
      console.error("Error fetching searches:", error);
      res.status(500).json({ error: "Failed to fetch searches" });
    }
  });

  app.get("/api/searches/recent", async (_req, res) => {
    try {
      const results = await storage.getRecentSearches(5);
      res.json(results);
    } catch (error) {
      console.error("Error fetching recent searches:", error);
      res.status(500).json({ error: "Failed to fetch recent searches" });
    }
  });

  app.delete("/api/searches/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteSearch(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting search:", error);
      res.status(500).json({ error: "Failed to delete search" });
    }
  });

  app.delete("/api/searches", async (_req, res) => {
    try {
      await storage.deleteAllSearches();
      res.status(204).send();
    } catch (error) {
      console.error("Error clearing searches:", error);
      res.status(500).json({ error: "Failed to clear searches" });
    }
  });

  app.get("/api/image-generations", async (_req, res) => {
    try {
      const results = await storage.getImageGenerations();
      res.json(results);
    } catch (error) {
      console.error("Error fetching image generations:", error);
      res.status(500).json({ error: "Failed to fetch image generations" });
    }
  });

  app.get("/api/image-generations/:id", async (req, res) => {
    try {
      const r = await storage.getImageGeneration(parseInt(req.params.id));
      if (!r) return res.status(404).json({ error: "Not found" });
      res.json(r);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch image generation" });
    }
  });

  app.delete("/api/image-generations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteImageGeneration(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting image generation:", error);
      res.status(500).json({ error: "Failed to delete image generation" });
    }
  });

  app.delete("/api/image-generations", async (_req, res) => {
    try {
      await storage.deleteAllImageGenerations();
      res.status(204).send();
    } catch (error) {
      console.error("Error clearing image generations:", error);
      res.status(500).json({ error: "Failed to clear image generations" });
    }
  });

  app.get("/api/code-generations/:id", async (req, res) => {
    try {
      const r = await storage.getCodeGeneration(parseInt(req.params.id));
      if (!r) return res.status(404).json({ error: "Not found" });
      res.json(r);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch code generation" });
    }
  });

  app.get("/api/code-generations", async (_req, res) => {
    try {
      const results = await storage.getCodeGenerations();
      res.json(results);
    } catch (error) {
      console.error("Error fetching code generations:", error);
      res.status(500).json({ error: "Failed to fetch code generations" });
    }
  });

  app.delete("/api/code-generations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCodeGeneration(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting code generation:", error);
      res.status(500).json({ error: "Failed to delete code generation" });
    }
  });

  app.delete("/api/code-generations", async (_req, res) => {
    try {
      await storage.deleteAllCodeGenerations();
      res.status(204).send();
    } catch (error) {
      console.error("Error clearing code generations:", error);
      res.status(500).json({ error: "Failed to clear code generations" });
    }
  });

  app.post("/api/ultra", async (req, res) => {
    try {
      const parsed = z.object({ query: z.string().min(1).max(500) }).safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "A valid query is required" });
      }
      const { query } = parsed.data;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const sendEvent = (section: string, type: string, data: any) => {
        res.write(`data: ${JSON.stringify({ section, type, data })}\n\n`);
      };

      const searchPromise = (async () => {
        try {
          const sources = await searchWeb(query);
          sendEvent("search", "sources", sources);

          const sourcesContext = sources.map((s, i) =>
            `[${i + 1}] ${s.title}\nURL: ${s.url}\n${s.snippet}`
          ).join("\n\n");

          const stream = await getOpenAI().chat.completions.create({
            model: "gemini-2.5-flash",
            max_completion_tokens: 4096,
            messages: [
              {
                role: "system",
                content: `You are IndX, an AI search assistant. Provide a concise, well-structured answer (150-250 words) using web sources.\n\nSources:\n${sourcesContext}\n\nUse markdown formatting. Start directly with the answer.`
              },
              { role: "user", content: query },
            ],
            stream: true,
          });

          let fullAnswer = "";
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              fullAnswer += content;
              sendEvent("search", "content", content);
            }
          }
          sendEvent("search", "done", null);

          await storage.createSearch({ query, answer: fullAnswer, sources });
        } catch (err) {
          console.error("Ultra search error:", err);
          sendEvent("search", "error", "Search failed");
        }
      })();

      const codePromise = (async () => {
        try {
          const stream = await getOpenAI().chat.completions.create({
            model: "gemini-2.5-flash",
            max_completion_tokens: 4096,
            messages: [
              {
                role: "system",
                content: `You are CodeX. Generate a concise, useful code snippet related to the user's query. Pick the most appropriate language. Output ONLY code, no markdown fences, no explanations. Keep it brief and practical (under 30 lines).`
              },
              { role: "user", content: query },
            ],
            stream: true,
          });

          let fullCode = "";
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              fullCode += content;
              sendEvent("code", "content", content);
            }
          }
          sendEvent("code", "done", null);

          await storage.createCodeGeneration({ prompt: query, language: "auto", code: fullCode });
        } catch (err) {
          console.error("Ultra code error:", err);
          sendEvent("code", "error", "Code generation failed");
        }
      })();

      const creativePromise = (async () => {
        try {
          const stream = await getOpenAI().chat.completions.create({
            model: "gemini-2.5-flash",
            max_completion_tokens: 4096,
            messages: [
              {
                role: "system",
                content: `You are a creative writer. Generate a short, engaging creative piece inspired by the user's query. Choose the best format (poem, short story snippet, metaphor, etc). Keep it brief and impactful (under 150 words). Output ONLY the creative content.`
              },
              { role: "user", content: query },
            ],
            stream: true,
          });

          let fullContent = "";
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              fullContent += content;
              sendEvent("creative", "content", content);
            }
          }
          sendEvent("creative", "done", null);

          await storage.createCreativeGeneration({ prompt: query, format: "auto", tone: "auto", content: fullContent });
        } catch (err) {
          console.error("Ultra creative error:", err);
          sendEvent("creative", "error", "Creative generation failed");
        }
      })();

      const imagePromise = (async () => {
        try {
          const { generateImageB64 } = await import("./replit_integrations/image/client");
          const b64 = await generateImageB64(query);
          const imgSrc = `data:image/png;base64,${b64}`;

          await storage.createImageGeneration({ prompt: query, size: "1024x1024", imageData: imgSrc });

          sendEvent("image", "done", imgSrc);
        } catch (err) {
          console.error("Ultra image error:", err);
          sendEvent("image", "error", "Image generation failed");
        }
      })();

      const ideasPromise = (async () => {
        try {
          const stream = await getOpenAI().chat.completions.create({
            model: "gemini-2.5-flash",
            max_completion_tokens: 4096,
            messages: [
              {
                role: "system",
                content: `You are IdeaX, a brilliant brainstorming assistant. Generate 3-5 creative, actionable ideas related to the user's query. Format each idea as: **Idea Title** — Brief explanation. Be innovative and practical. Output ONLY the ideas, no preamble.`
              },
              { role: "user", content: query },
            ],
            stream: true,
          });

          let fullContent = "";
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              fullContent += content;
              sendEvent("ideas", "content", content);
            }
          }
          sendEvent("ideas", "done", null);

          await storage.createIdeaGeneration({ prompt: query, category: "auto", content: fullContent });
        } catch (err) {
          console.error("Ultra ideas error:", err);
          sendEvent("ideas", "error", "Ideas generation failed");
        }
      })();

      const chatPromise = (async () => {
        try {
          const stream = await getOpenAI().chat.completions.create({
            model: "gemini-2.5-flash",
            max_completion_tokens: 4096,
            messages: [
              {
                role: "system",
                content: `You are XChat, a friendly AI assistant. Provide a concise, conversational answer to the user's query. Be helpful, warm, and direct. Keep it under 200 words. Use markdown formatting when helpful.`
              },
              { role: "user", content: query },
            ],
            stream: true,
          });

          let fullContent = "";
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              fullContent += content;
              sendEvent("chat", "content", content);
            }
          }
          sendEvent("chat", "done", null);

          await storage.createChatConversation({
            title: query.length > 60 ? query.slice(0, 57) + "..." : query,
            messages: [
              { role: "user", content: query },
              { role: "assistant", content: fullContent },
            ],
          });
        } catch (err) {
          console.error("Ultra chat error:", err);
          sendEvent("chat", "error", "Chat failed");
        }
      })();

      await Promise.all([searchPromise, codePromise, creativePromise, imagePromise, ideasPromise, chatPromise]);

      res.write(`data: ${JSON.stringify({ section: "all", type: "done", data: null })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Ultra API error:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ section: "all", type: "error", data: "Ultra mode failed" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Ultra mode failed" });
      }
    }
  });

  app.post("/api/generate-ideas", async (req, res) => {
    try {
      const parsed = ideaGenSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "A valid prompt and category are required" });
      }
      const { prompt, category, previousContent, improvement } = parsed.data;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const ideasSystemPrompt = previousContent && improvement
        ? `You are IdeaX, a brilliant brainstorming assistant. The user previously generated these "${category}" ideas:

---
${previousContent}
---

They want to refine or expand them with this feedback: "${improvement}"

Rules:
- Generate an improved set of 5-10 ideas based on the feedback
- For each idea, provide a clear title and a brief explanation (2-3 sentences)
- Format each idea as: **Idea Title** — Explanation
- Output ONLY the ideas, no preamble or conclusion`
        : `You are IdeaX, a brilliant brainstorming assistant specialized in generating innovative, actionable ideas. Generate ideas in the "${category}" category based on the user's description.

Rules:
- Generate 5-10 creative, well-thought-out ideas
- For each idea, provide a clear title and a brief explanation (2-3 sentences)
- Format each idea as: **Idea Title** — Explanation
- Ideas should be practical, innovative, and diverse
- Consider different angles and perspectives
- Order ideas from most impactful to most creative
- Output ONLY the ideas, no preamble or conclusion`;

      const stream = await getOpenAI().chat.completions.create({
        model: "gemini-2.5-flash",
        max_completion_tokens: 8192,
        messages: [
          {
            role: "system",
            content: ideasSystemPrompt,
          },
          {
            role: "user",
            content: previousContent && improvement ? improvement : prompt,
          },
        ],
        stream: true,
      });

      let fullContent = "";

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullContent += content;
          res.write(`data: ${JSON.stringify({ type: "content", data: content })}\n\n`);
        }
      }

      await storage.createIdeaGeneration({ prompt, category, content: fullContent });

      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Idea generation error:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: "error", data: "Idea generation failed. Please try again." })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Idea generation failed" });
      }
    }
  });

  app.get("/api/idea-generations/:id", async (req, res) => {
    try {
      const r = await storage.getIdeaGeneration(parseInt(req.params.id));
      if (!r) return res.status(404).json({ error: "Not found" });
      res.json(r);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch idea generation" });
    }
  });

  app.get("/api/idea-generations", async (_req, res) => {
    try {
      const results = await storage.getIdeaGenerations();
      res.json(results);
    } catch (error) {
      console.error("Error fetching idea generations:", error);
      res.status(500).json({ error: "Failed to fetch idea generations" });
    }
  });

  app.delete("/api/idea-generations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteIdeaGeneration(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting idea generation:", error);
      res.status(500).json({ error: "Failed to delete idea generation" });
    }
  });

  app.delete("/api/idea-generations", async (_req, res) => {
    try {
      await storage.deleteAllIdeaGenerations();
      res.status(204).send();
    } catch (error) {
      console.error("Error clearing idea generations:", error);
      res.status(500).json({ error: "Failed to clear idea generations" });
    }
  });

  app.get("/api/creative-generations/:id", async (req, res) => {
    try {
      const r = await storage.getCreativeGeneration(parseInt(req.params.id));
      if (!r) return res.status(404).json({ error: "Not found" });
      res.json(r);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch creative generation" });
    }
  });

  app.get("/api/creative-generations", async (_req, res) => {
    try {
      const results = await storage.getCreativeGenerations();
      res.json(results);
    } catch (error) {
      console.error("Error fetching creative generations:", error);
      res.status(500).json({ error: "Failed to fetch creative generations" });
    }
  });

  app.delete("/api/creative-generations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCreativeGeneration(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting creative generation:", error);
      res.status(500).json({ error: "Failed to delete creative generation" });
    }
  });

  app.delete("/api/creative-generations", async (_req, res) => {
    try {
      await storage.deleteAllCreativeGenerations();
      res.status(204).send();
    } catch (error) {
      console.error("Error clearing creative generations:", error);
      res.status(500).json({ error: "Failed to clear creative generations" });
    }
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const parsed = chatSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "A valid message is required" });
      }
      const { message, conversationId } = parsed.data;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      let conversation: any = null;
      let history: { role: "user" | "assistant"; content: string }[] = [];

      if (conversationId) {
        conversation = await storage.getChatConversation(conversationId);
        if (conversation) {
          history = conversation.messages || [];
        }
      }

      history.push({ role: "user", content: message });

      const stream = await getOpenAI().chat.completions.create({
        model: "gemini-2.5-flash",
        max_completion_tokens: 8192,
        messages: [
          {
            role: "system",
            content: `You are XChat, a friendly and knowledgeable AI assistant. You engage in natural, helpful conversations on any topic.

Rules:
- Be conversational, warm, and helpful
- Provide accurate, well-structured responses
- Use markdown formatting when helpful (headers, bold, lists, code blocks)
- Remember context from earlier in the conversation
- Be concise but thorough — aim for clarity over length
- If you don't know something, say so honestly`
          },
          ...history.map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
        ],
        stream: true,
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          fullResponse += content;
          res.write(`data: ${JSON.stringify({ type: "content", data: content })}\n\n`);
        }
      }

      history.push({ role: "assistant", content: fullResponse });

      let savedId: number;
      if (conversation) {
        const updated = await storage.updateChatConversation(conversation.id, history);
        savedId = updated.id;
      } else {
        const title = message.length > 60 ? message.slice(0, 57) + "..." : message;
        const created = await storage.createChatConversation({ title, messages: history });
        savedId = created.id;
      }

      res.write(`data: ${JSON.stringify({ type: "done", conversationId: savedId })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Chat error:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: "error", data: "Chat failed. Please try again." })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Chat failed" });
      }
    }
  });

  app.get("/api/chat-conversations", async (_req, res) => {
    try {
      const results = await storage.getChatConversations();
      res.json(results);
    } catch (error) {
      console.error("Error fetching chat conversations:", error);
      res.status(500).json({ error: "Failed to fetch chat conversations" });
    }
  });

  app.get("/api/chat-conversations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const conversation = await storage.getChatConversation(id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      res.json(conversation);
    } catch (error) {
      console.error("Error fetching chat conversation:", error);
      res.status(500).json({ error: "Failed to fetch chat conversation" });
    }
  });

  app.delete("/api/chat-conversations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteChatConversation(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting chat conversation:", error);
      res.status(500).json({ error: "Failed to delete chat conversation" });
    }
  });

  app.delete("/api/chat-conversations", async (_req, res) => {
    try {
      await storage.deleteAllChatConversations();
      res.status(204).send();
    } catch (error) {
      console.error("Error clearing chat conversations:", error);
      res.status(500).json({ error: "Failed to clear chat conversations" });
    }
  });

  return httpServer;
}
