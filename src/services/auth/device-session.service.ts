import { DeviceSession } from '../../types/auth';
import { deviceSessionRepository } from '../../repositories/device-session.repository';
import { recordSecurityEvent } from '../../auth/utils/audit';
import { SecurityEventType } from '../../types/auth';

export class DeviceSessionService {
  /**
   * Generates a device session representation from user agent & client metadata
   */
  createSessionMetadata(params: {
    userId: string;
    userAgent?: string;
    ipAddress?: string;
    isCurrent?: boolean;
  }): DeviceSession {
    const ua = params.userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : '');
    const { browser, browserVersion, os, osVersion, deviceType } = this.parseUserAgent(ua);

    const deviceName = `${browser} on ${os}`;
    const ipAddressMasked = this.maskIpAddress(params.ipAddress || '127.0.0.1');

    return {
      id: `dev_sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      userId: params.userId,
      deviceName,
      browser,
      browserVersion,
      os,
      osVersion,
      deviceType,
      ipAddressMasked,
      locationApproximate: 'Indonesia (Approximate)',
      isCurrent: params.isCurrent ?? true,
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 30).toISOString(), // 30 days
    };
  }

  async getUserDevices(userId: string): Promise<DeviceSession[]> {
    return deviceSessionRepository.findByUserId(userId);
  }

  async revokeDevice(sessionId: string, userId: string): Promise<boolean> {
    const success = await deviceSessionRepository.revoke(sessionId, userId);
    if (success) {
      recordSecurityEvent({
        eventType: SecurityEventType.DEVICE_REVOKED,
        userId,
        success: true,
        details: { revokedSessionId: sessionId },
      });
    }
    return success;
  }

  async revokeAllOtherDevices(userId: string, currentSessionId: string): Promise<number> {
    const count = await deviceSessionRepository.revokeAllExceptCurrent(userId, currentSessionId);
    recordSecurityEvent({
      eventType: SecurityEventType.LOGOUT_ALL_DEVICES,
      userId,
      success: true,
      details: { revokedCount: count },
    });
    return count;
  }

  private parseUserAgent(ua: string): {
    browser: string;
    browserVersion?: string;
    os: string;
    osVersion?: string;
    deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  } {
    let browser = 'Browser';
    let browserVersion = '';
    let os = 'Unknown OS';
    let deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown' = 'desktop';

    if (/iPhone|iPod/.test(ua)) {
      os = 'iOS';
      deviceType = 'mobile';
    } else if (/iPad/.test(ua)) {
      os = 'iPadOS';
      deviceType = 'tablet';
    } else if (/Android/.test(ua)) {
      os = 'Android';
      deviceType = /Mobile/.test(ua) ? 'mobile' : 'tablet';
    } else if (/Windows NT/.test(ua)) {
      os = 'Windows';
    } else if (/Macintosh|Mac OS X/.test(ua)) {
      os = 'macOS';
    } else if (/Linux/.test(ua)) {
      os = 'Linux';
    }

    if (/Edg\//.test(ua)) {
      browser = 'Microsoft Edge';
    } else if (/Chrome\//.test(ua)) {
      browser = 'Google Chrome';
    } else if (/Safari\//.test(ua) && !/Chrome/.test(ua)) {
      browser = 'Apple Safari';
    } else if (/Firefox\//.test(ua)) {
      browser = 'Mozilla Firefox';
    } else if (/SamsungBrowser/.test(ua)) {
      browser = 'Samsung Internet';
    }

    return {
      browser,
      browserVersion,
      os,
      deviceType,
    };
  }

  private maskIpAddress(ip: string): string {
    if (!ip) return '127.0.0.***';
    const parts = ip.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.***.***`;
    }
    return `${ip.substring(0, 4)}:****:****`;
  }
}

export const deviceSessionService = new DeviceSessionService();
