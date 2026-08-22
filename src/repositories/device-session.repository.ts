import { DeviceSession } from '../types/auth';

export class DeviceSessionRepository {
  private sessions: DeviceSession[] = [
    {
      id: 'dev_sess_current',
      userId: 'usr_cust_01',
      deviceName: 'Chrome on Windows 11',
      browser: 'Google Chrome',
      browserVersion: '124.0.0',
      os: 'Windows 11',
      deviceType: 'desktop',
      ipAddressMasked: '182.253.***.***',
      locationApproximate: 'Jakarta, Indonesia',
      isCurrent: true,
      createdAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
      lastActiveAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 7).toISOString(),
    },
    {
      id: 'dev_sess_mobile_01',
      userId: 'usr_cust_01',
      deviceName: 'Safari on iPhone 15 Pro',
      browser: 'Mobile Safari',
      browserVersion: '17.4',
      os: 'iOS 17',
      deviceType: 'mobile',
      ipAddressMasked: '114.125.***.***',
      locationApproximate: 'Bandung, Indonesia',
      isCurrent: false,
      createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 3).toISOString(),
      lastActiveAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
      expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 4).toISOString(),
    },
    {
      id: 'dev_sess_tablet_01',
      userId: 'usr_cust_01',
      deviceName: 'Samsung Internet on Galaxy Tab S9',
      browser: 'Samsung Internet',
      browserVersion: '24.0',
      os: 'Android 14',
      deviceType: 'tablet',
      ipAddressMasked: '36.88.***.***',
      locationApproximate: 'Surabaya, Indonesia',
      isCurrent: false,
      createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 10).toISOString(),
      lastActiveAt: new Date(Date.now() - 3600 * 1000 * 24 * 2).toISOString(),
      expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 3).toISOString(),
    },
  ];

  async findByUserId(userId: string): Promise<DeviceSession[]> {
    return this.sessions.filter((s) => s.userId === userId);
  }

  async findById(id: string): Promise<DeviceSession | null> {
    return this.sessions.find((s) => s.id === id) || null;
  }

  async create(session: DeviceSession): Promise<DeviceSession> {
    this.sessions.unshift(session);
    return session;
  }

  async updateLastActive(id: string): Promise<void> {
    const session = this.sessions.find((s) => s.id === id);
    if (session) {
      session.lastActiveAt = new Date().toISOString();
    }
  }

  async revoke(id: string, userId: string): Promise<boolean> {
    const initialLen = this.sessions.length;
    this.sessions = this.sessions.filter((s) => !(s.id === id && s.userId === userId));
    return this.sessions.length < initialLen;
  }

  async revokeAllExceptCurrent(userId: string, currentSessionId: string): Promise<number> {
    const countBefore = this.sessions.length;
    this.sessions = this.sessions.filter((s) => s.userId !== userId || s.id === currentSessionId);
    return countBefore - this.sessions.length;
  }

  async revokeAll(userId: string): Promise<number> {
    const countBefore = this.sessions.length;
    this.sessions = this.sessions.filter((s) => s.userId !== userId);
    return countBefore - this.sessions.length;
  }
}

export const deviceSessionRepository = new DeviceSessionRepository();
