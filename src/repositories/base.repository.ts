import { PaginationParams, PaginationMeta } from '../types/common';

export interface BaseRepository<T> {
  findById(id: string): Promise<T | null>;
  findMany(params?: PaginationParams): Promise<{ data: T[]; meta: PaginationMeta }>;
  create(entity: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): Promise<T>;
  update(id: string, updates: Partial<T>): Promise<T>;
  delete(id: string): Promise<boolean>;
}
