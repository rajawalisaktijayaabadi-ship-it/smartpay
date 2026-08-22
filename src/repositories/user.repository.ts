import { BaseRepository } from './base.repository';
import { User } from '../types/user';
import { UserRole } from '../constants/roles';
import { KycStatus } from '../types/user';
import { PaginationParams, PaginationMeta } from '../types/common';

export class UserRepository implements BaseRepository<User> {
  // In-memory / Supabase adapter abstraction
  private mockUsers: User[] = [
    {
      id: 'usr_admin_01',
      email: 'admin@smartpay.id',
      fullName: 'Super Administrator',
      role: UserRole.SUPER_ADMIN,
      kycStatus: KycStatus.VERIFIED,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'usr_merchant_01',
      email: 'merchant@tokoberkah.com',
      fullName: 'PT Berkah Digital Nusantara',
      role: UserRole.MERCHANT,
      kycStatus: KycStatus.VERIFIED,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'usr_reseller_01',
      email: 'reseller@indomedia.id',
      fullName: 'CV Media Jaya Pulsa',
      role: UserRole.RESELLER,
      kycStatus: KycStatus.VERIFIED,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'usr_cust_01',
      email: 'customer@gmail.com',
      fullName: 'Ahmad Fauzi Pratama',
      role: UserRole.CUSTOMER,
      kycStatus: KycStatus.VERIFIED,
      isActive: true,
      phone: '081234567890',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  async findById(id: string): Promise<User | null> {
    const user = this.mockUsers.find((u) => u.id === id);
    return user || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = this.mockUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
    return user || null;
  }

  async findMany(params?: PaginationParams): Promise<{ data: User[]; meta: PaginationMeta }> {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    let list = [...this.mockUsers];

    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter((u) => u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    }

    const total = list.length;
    const start = (page - 1) * limit;
    const data = list.slice(start, start + limit);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hasNextPage: start + limit < total,
        hasPrevPage: page > 1,
      },
    };
  }

  async create(entity: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const newUser: User = {
      ...entity,
      id: `usr_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.mockUsers.push(newUser);
    return newUser;
  }

  async update(id: string, updates: Partial<User>): Promise<User> {
    const index = this.mockUsers.findIndex((u) => u.id === id);
    if (index === -1) throw new Error('User not found');
    this.mockUsers[index] = {
      ...this.mockUsers[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return this.mockUsers[index];
  }

  async delete(id: string): Promise<boolean> {
    const len = this.mockUsers.length;
    this.mockUsers = this.mockUsers.filter((u) => u.id !== id);
    return this.mockUsers.length < len;
  }
}

export const userRepository = new UserRepository();
