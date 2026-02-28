import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const searches = pgTable("searches", {
  id: serial("id").primaryKey(),
  query: text("query").notNull(),
  answer: text("answer"),
  sources: jsonb("sources").$type<{ title: string; url: string; snippet: string }[]>(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertSearchSchema = createInsertSchema(searches).omit({
  id: true,
  createdAt: true,
});

export type Search = typeof searches.$inferSelect;
export type InsertSearch = z.infer<typeof insertSearchSchema>;

export const imageGenerations = pgTable("image_generations", {
  id: serial("id").primaryKey(),
  prompt: text("prompt").notNull(),
  size: text("size").notNull().default("1024x1024"),
  imageData: text("image_data"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertImageGenerationSchema = createInsertSchema(imageGenerations).omit({
  id: true,
  createdAt: true,
});

export type ImageGeneration = typeof imageGenerations.$inferSelect;
export type InsertImageGeneration = z.infer<typeof insertImageGenerationSchema>;

export const codeGenerations = pgTable("code_generations", {
  id: serial("id").primaryKey(),
  prompt: text("prompt").notNull(),
  language: text("language").notNull(),
  code: text("code"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertCodeGenerationSchema = createInsertSchema(codeGenerations).omit({
  id: true,
  createdAt: true,
});

export type CodeGeneration = typeof codeGenerations.$inferSelect;
export type InsertCodeGeneration = z.infer<typeof insertCodeGenerationSchema>;

export const creativeGenerations = pgTable("creative_generations", {
  id: serial("id").primaryKey(),
  prompt: text("prompt").notNull(),
  format: text("format").notNull(),
  tone: text("tone").notNull(),
  content: text("content"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertCreativeGenerationSchema = createInsertSchema(creativeGenerations).omit({
  id: true,
  createdAt: true,
});

export type CreativeGeneration = typeof creativeGenerations.$inferSelect;
export type InsertCreativeGeneration = z.infer<typeof insertCreativeGenerationSchema>;

export const ideaGenerations = pgTable("idea_generations", {
  id: serial("id").primaryKey(),
  prompt: text("prompt").notNull(),
  category: text("category").notNull(),
  content: text("content"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertIdeaGenerationSchema = createInsertSchema(ideaGenerations).omit({
  id: true,
  createdAt: true,
});

export type IdeaGeneration = typeof ideaGenerations.$inferSelect;
export type InsertIdeaGeneration = z.infer<typeof insertIdeaGenerationSchema>;

export const chatConversations = pgTable("chat_conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  messages: jsonb("messages").$type<{ role: "user" | "assistant"; content: string }[]>().notNull().default([]),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertChatConversationSchema = createInsertSchema(chatConversations).omit({
  id: true,
  createdAt: true,
});

export type ChatConversation = typeof chatConversations.$inferSelect;
export type InsertChatConversation = z.infer<typeof insertChatConversationSchema>;

export * from "./models/auth";
