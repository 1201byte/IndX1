import {
  type Search, type InsertSearch, searches,
  type ImageGeneration, type InsertImageGeneration, imageGenerations,
  type CodeGeneration, type InsertCodeGeneration, codeGenerations,
  type CreativeGeneration, type InsertCreativeGeneration, creativeGenerations,
  type IdeaGeneration, type InsertIdeaGeneration, ideaGenerations,
  type ChatConversation, type InsertChatConversation, chatConversations,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  createSearch(search: InsertSearch): Promise<Search>;
  getSearches(): Promise<Search[]>;
  getRecentSearches(limit?: number): Promise<Search[]>;
  deleteSearch(id: number): Promise<void>;
  deleteAllSearches(): Promise<void>;
  createImageGeneration(gen: InsertImageGeneration): Promise<ImageGeneration>;
  getImageGeneration(id: number): Promise<ImageGeneration | undefined>;
  getImageGenerations(): Promise<ImageGeneration[]>;
  deleteImageGeneration(id: number): Promise<void>;
  deleteAllImageGenerations(): Promise<void>;
  createCodeGeneration(gen: InsertCodeGeneration): Promise<CodeGeneration>;
  getCodeGeneration(id: number): Promise<CodeGeneration | undefined>;
  getCodeGenerations(): Promise<CodeGeneration[]>;
  deleteCodeGeneration(id: number): Promise<void>;
  deleteAllCodeGenerations(): Promise<void>;
  createCreativeGeneration(gen: InsertCreativeGeneration): Promise<CreativeGeneration>;
  getCreativeGeneration(id: number): Promise<CreativeGeneration | undefined>;
  getCreativeGenerations(): Promise<CreativeGeneration[]>;
  deleteCreativeGeneration(id: number): Promise<void>;
  deleteAllCreativeGenerations(): Promise<void>;
  createIdeaGeneration(gen: InsertIdeaGeneration): Promise<IdeaGeneration>;
  getIdeaGeneration(id: number): Promise<IdeaGeneration | undefined>;
  getIdeaGenerations(): Promise<IdeaGeneration[]>;
  deleteIdeaGeneration(id: number): Promise<void>;
  deleteAllIdeaGenerations(): Promise<void>;
  createChatConversation(conv: InsertChatConversation): Promise<ChatConversation>;
  getChatConversation(id: number): Promise<ChatConversation | undefined>;
  getChatConversations(): Promise<ChatConversation[]>;
  updateChatConversation(id: number, messages: { role: "user" | "assistant"; content: string }[]): Promise<ChatConversation>;
  deleteChatConversation(id: number): Promise<void>;
  deleteAllChatConversations(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async createSearch(search: InsertSearch): Promise<Search> {
    const [result] = await db.insert(searches).values(search).returning();
    return result;
  }

  async getSearches(): Promise<Search[]> {
    return db.select().from(searches).orderBy(desc(searches.createdAt));
  }

  async getRecentSearches(limit = 5): Promise<Search[]> {
    return db.select().from(searches).orderBy(desc(searches.createdAt)).limit(limit);
  }

  async deleteSearch(id: number): Promise<void> {
    await db.delete(searches).where(eq(searches.id, id));
  }

  async deleteAllSearches(): Promise<void> {
    await db.delete(searches);
  }

  async createImageGeneration(gen: InsertImageGeneration): Promise<ImageGeneration> {
    const [result] = await db.insert(imageGenerations).values(gen).returning();
    return result;
  }

  async getImageGeneration(id: number): Promise<ImageGeneration | undefined> {
    const [r] = await db.select().from(imageGenerations).where(eq(imageGenerations.id, id));
    return r;
  }

  async getImageGenerations(): Promise<ImageGeneration[]> {
    return db.select().from(imageGenerations).orderBy(desc(imageGenerations.createdAt));
  }

  async deleteImageGeneration(id: number): Promise<void> {
    await db.delete(imageGenerations).where(eq(imageGenerations.id, id));
  }

  async deleteAllImageGenerations(): Promise<void> {
    await db.delete(imageGenerations);
  }

  async createCodeGeneration(gen: InsertCodeGeneration): Promise<CodeGeneration> {
    const [result] = await db.insert(codeGenerations).values(gen).returning();
    return result;
  }

  async getCodeGeneration(id: number): Promise<CodeGeneration | undefined> {
    const [r] = await db.select().from(codeGenerations).where(eq(codeGenerations.id, id));
    return r;
  }

  async getCodeGenerations(): Promise<CodeGeneration[]> {
    return db.select().from(codeGenerations).orderBy(desc(codeGenerations.createdAt));
  }

  async deleteCodeGeneration(id: number): Promise<void> {
    await db.delete(codeGenerations).where(eq(codeGenerations.id, id));
  }

  async deleteAllCodeGenerations(): Promise<void> {
    await db.delete(codeGenerations);
  }
  async createCreativeGeneration(gen: InsertCreativeGeneration): Promise<CreativeGeneration> {
    const [result] = await db.insert(creativeGenerations).values(gen).returning();
    return result;
  }

  async getCreativeGeneration(id: number): Promise<CreativeGeneration | undefined> {
    const [r] = await db.select().from(creativeGenerations).where(eq(creativeGenerations.id, id));
    return r;
  }

  async getCreativeGenerations(): Promise<CreativeGeneration[]> {
    return db.select().from(creativeGenerations).orderBy(desc(creativeGenerations.createdAt));
  }

  async deleteCreativeGeneration(id: number): Promise<void> {
    await db.delete(creativeGenerations).where(eq(creativeGenerations.id, id));
  }

  async deleteAllCreativeGenerations(): Promise<void> {
    await db.delete(creativeGenerations);
  }

  async createIdeaGeneration(gen: InsertIdeaGeneration): Promise<IdeaGeneration> {
    const [result] = await db.insert(ideaGenerations).values(gen).returning();
    return result;
  }

  async getIdeaGeneration(id: number): Promise<IdeaGeneration | undefined> {
    const [r] = await db.select().from(ideaGenerations).where(eq(ideaGenerations.id, id));
    return r;
  }

  async getIdeaGenerations(): Promise<IdeaGeneration[]> {
    return db.select().from(ideaGenerations).orderBy(desc(ideaGenerations.createdAt));
  }

  async deleteIdeaGeneration(id: number): Promise<void> {
    await db.delete(ideaGenerations).where(eq(ideaGenerations.id, id));
  }

  async deleteAllIdeaGenerations(): Promise<void> {
    await db.delete(ideaGenerations);
  }

  async createChatConversation(conv: InsertChatConversation): Promise<ChatConversation> {
    const [result] = await db.insert(chatConversations).values(conv).returning();
    return result;
  }

  async getChatConversation(id: number): Promise<ChatConversation | undefined> {
    const [result] = await db.select().from(chatConversations).where(eq(chatConversations.id, id));
    return result;
  }

  async getChatConversations(): Promise<ChatConversation[]> {
    return db.select().from(chatConversations).orderBy(desc(chatConversations.createdAt));
  }

  async updateChatConversation(id: number, messages: { role: "user" | "assistant"; content: string }[]): Promise<ChatConversation> {
    const [result] = await db.update(chatConversations).set({ messages }).where(eq(chatConversations.id, id)).returning();
    return result;
  }

  async deleteChatConversation(id: number): Promise<void> {
    await db.delete(chatConversations).where(eq(chatConversations.id, id));
  }

  async deleteAllChatConversations(): Promise<void> {
    await db.delete(chatConversations);
  }
}

export const storage = new DatabaseStorage();
