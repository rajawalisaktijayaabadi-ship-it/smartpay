/**
 * Notification Service Foundation
 * Handles dispatching notifications across channels (in-app, email, whatsapp, webhook)
 * without hardcoding vendors.
 */

export interface SystemNotification {
  id: string;
  userId: string;
  type: 'PROFILE' | 'SECURITY' | 'KYC' | 'TRANSACTION' | 'SYSTEM';
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';
  channel: 'IN_APP' | 'EMAIL' | 'WHATSAPP' | 'SMS';
  isRead: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
}

export class NotificationService {
  private notifications: SystemNotification[] = [];
  private listeners: ((notification: SystemNotification) => void)[] = [];

  constructor() {
    // Seed initial notifications
    this.notifications.push({
      id: 'notif_welcome',
      userId: 'usr_cust_01',
      type: 'SECURITY',
      title: 'Selamat Datang di SmartPay',
      message: 'Akun Anda telah diamankan dengan standar fintech. Lengkapi KYC dan PIN transaksi Anda.',
      severity: 'INFO',
      channel: 'IN_APP',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }

  async send(params: Omit<SystemNotification, 'id' | 'isRead' | 'createdAt'>): Promise<SystemNotification> {
    const notification: SystemNotification = {
      ...params,
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    this.notifications.unshift(notification);
    this.listeners.forEach((listener) => {
      try {
        listener(notification);
      } catch (err) {
        console.error('Failed to notify listener:', err);
      }
    });

    return notification;
  }

  async getForUser(userId: string): Promise<SystemNotification[]> {
    return this.notifications.filter((n) => n.userId === userId);
  }

  async markAsRead(notificationId: string, userId: string): Promise<boolean> {
    const notif = this.notifications.find((n) => n.id === notificationId && n.userId === userId);
    if (notif) {
      notif.isRead = true;
      return true;
    }
    return false;
  }

  subscribe(listener: (notification: SystemNotification) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }
}

export const notificationService = new NotificationService();
