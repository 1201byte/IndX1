import { type Search, type InsertSearch, searches, type User, type InsertUser, users } from "@shared/schema";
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
}

export const storage = new DatabaseStorage();
