import {
  type Search, type InsertSearch, searches,
  type User, type InsertUser, users,
  type ImageGeneration, type InsertImageGeneration, imageGenerations,
  type CodeGeneration, type InsertCodeGeneration, codeGenerations,
  type CreativeGeneration, type InsertCreativeGeneration, creativeGenerations,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createSearch(search: InsertSearch): Promise<Search>;
  getSearches(): Promise<Search[]>;
  getRecentSearches(limit?: number): Promise<Search[]>;
  deleteSearch(id: number): Promise<void>;
  deleteAllSearches(): Promise<void>;
  createImageGeneration(gen: InsertImageGeneration): Promise<ImageGeneration>;
  getImageGenerations(): Promise<ImageGeneration[]>;
  deleteImageGeneration(id: number): Promise<void>;
  deleteAllImageGenerations(): Promise<void>;
  createCodeGeneration(gen: InsertCodeGeneration): Promise<CodeGeneration>;
  getCodeGenerations(): Promise<CodeGeneration[]>;
  deleteCodeGeneration(id: number): Promise<void>;
  deleteAllCodeGenerations(): Promise<void>;
  createCreativeGeneration(gen: InsertCreativeGeneration): Promise<CreativeGeneration>;
  getCreativeGenerations(): Promise<CreativeGeneration[]>;
  deleteCreativeGeneration(id: number): Promise<void>;
  deleteAllCreativeGenerations(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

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

  async getCreativeGenerations(): Promise<CreativeGeneration[]> {
    return db.select().from(creativeGenerations).orderBy(desc(creativeGenerations.createdAt));
  }

  async deleteCreativeGeneration(id: number): Promise<void> {
    await db.delete(creativeGenerations).where(eq(creativeGenerations.id, id));
  }

  async deleteAllCreativeGenerations(): Promise<void> {
    await db.delete(creativeGenerations);
  }
}

export const storage = new DatabaseStorage();
