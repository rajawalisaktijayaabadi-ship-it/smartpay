import {
  CredentialType,
  Environment,
  ProviderCredentialEntity,
} from '../../types/provider-gateway';
import { SensitiveDataRedactor } from './sensitive-data-redactor.service';

/**
 * Enterprise Provider Credential Service
 * Handles server-only secure storage, AES-equivalent encryption abstraction,
 * rotation, revocation, and automated expiration monitoring.
 * Plaintext secrets NEVER leak to frontend or browser components.
 */

// Simulated internal secure vault
const CREDENTIAL_STORE = new Map<string, ProviderCredentialEntity>();
// Internal server-side encryption map (Simulates KMS / Vault)
const ENCRYPTED_KEYSTORE = new Map<string, string>();

export class ProviderCredentialService {
  /**
   * Internal mock cipher (In production maps to AWS KMS / Google Cloud KMS / HashiCorp Vault)
   */
  private static encrypt(plaintext: string): string {
    const b64 = btoa(unescape(encodeURIComponent(plaintext)));
    return `enc_v1:${b64}`;
  }

  private static decrypt(ciphertext: string): string {
    if (!ciphertext.startsWith('enc_v1:')) {
      return ciphertext;
    }
    const b64 = ciphertext.replace('enc_v1:', '');
    return decodeURIComponent(escape(atob(b64)));
  }

  /**
   * Generates a safe masked representation
   */
  public static maskValue(raw: string): string {
    return SensitiveDataRedactor.maskSecret(raw);
  }

  /**
   * Seed default credentials for standard mock providers
   */
  public static initializeDefaultCredentials(): void {
    if (CREDENTIAL_STORE.size > 0) return;

    const defaults: Array<{
      id: string;
      providerId: string;
      env: Environment;
      type: CredentialType;
      keyName: string;
      secret: string;
      expiresAt?: string;
    }> = [
      // Midtrans Sandbox
      {
        id: 'cred_midtrans_sb_server_key',
        providerId: 'prov_midtrans',
        env: Environment.SANDBOX,
        type: CredentialType.API_SECRET,
        keyName: 'SERVER_KEY',
        secret: 'SB-Mid-server-9f8e7d6c5b4a3xYz1029',
        expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'cred_midtrans_sb_client_key',
        providerId: 'prov_midtrans',
        env: Environment.SANDBOX,
        type: CredentialType.API_KEY,
        keyName: 'CLIENT_KEY',
        secret: 'SB-Mid-client-AbCdEf1234567890',
        expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'cred_midtrans_sb_merchant_id',
        providerId: 'prov_midtrans',
        env: Environment.SANDBOX,
        type: CredentialType.MERCHANT_ID,
        keyName: 'MERCHANT_ID',
        secret: 'G123456789',
      },
      // Xendit Sandbox
      {
        id: 'cred_xendit_sb_secret_key',
        providerId: 'prov_xendit',
        env: Environment.SANDBOX,
        type: CredentialType.API_SECRET,
        keyName: 'SECRET_API_KEY',
        secret: 'xnd_development_9182736450abcdefABCDEF',
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'cred_xendit_sb_callback_token',
        providerId: 'prov_xendit',
        env: Environment.SANDBOX,
        type: CredentialType.SIGNING_KEY,
        keyName: 'WEBHOOK_VERIFICATION_TOKEN',
        secret: 'xnd_webhook_tok_998877665544332211',
      },
      // TriPay Sandbox
      {
        id: 'cred_tripay_sb_api_key',
        providerId: 'prov_tripay',
        env: Environment.SANDBOX,
        type: CredentialType.API_KEY,
        keyName: 'API_KEY',
        secret: 'DEV-TRIPAY-API-KEY-99887766',
      },
      {
        id: 'cred_tripay_sb_private_key',
        providerId: 'prov_tripay',
        env: Environment.SANDBOX,
        type: CredentialType.PRIVATE_KEY,
        keyName: 'PRIVATE_KEY',
        secret: 'DEV-TRIPAY-PRIVKEY-1122334455',
      },
      {
        id: 'cred_tripay_sb_merchant_code',
        providerId: 'prov_tripay',
        env: Environment.SANDBOX,
        type: CredentialType.MERCHANT_ID,
        keyName: 'MERCHANT_CODE',
        secret: 'T12345',
      },
      // IAK PPOB Sandbox
      {
        id: 'cred_iak_sb_user',
        providerId: 'prov_iak_ppob',
        env: Environment.SANDBOX,
        type: CredentialType.USERNAME,
        keyName: 'USERNAME',
        secret: '081298765432',
      },
      {
        id: 'cred_iak_sb_key',
        providerId: 'prov_iak_ppob',
        env: Environment.SANDBOX,
        type: CredentialType.API_SECRET,
        keyName: 'DEVELOPMENT_API_KEY',
        secret: 'iak_dev_key_8833771199',
        expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      },
      // Digiflazz PPOB Sandbox
      {
        id: 'cred_digiflazz_sb_user',
        providerId: 'prov_digiflazz_ppob',
        env: Environment.SANDBOX,
        type: CredentialType.USERNAME,
        keyName: 'USERNAME',
        secret: 'digi_merchant_app',
      },
      {
        id: 'cred_digiflazz_sb_key',
        providerId: 'prov_digiflazz_ppob',
        env: Environment.SANDBOX,
        type: CredentialType.API_SECRET,
        keyName: 'DEVELOPMENT_KEY',
        secret: 'dev-df-sec-9922001144',
      },
      // VIP Payment Sandbox
      {
        id: 'cred_vip_sb_api_id',
        providerId: 'prov_vip_payment',
        env: Environment.SANDBOX,
        type: CredentialType.CLIENT_ID,
        keyName: 'API_ID',
        secret: 'VIP-CLIENT-9911',
      },
      {
        id: 'cred_vip_sb_api_key',
        providerId: 'prov_vip_payment',
        env: Environment.SANDBOX,
        type: CredentialType.API_KEY,
        keyName: 'API_KEY',
        secret: 'VIP-SECRET-KEY-998877AABB',
      },
    ];

    defaults.forEach((def) => {
      this.setCredential(
        def.providerId,
        def.env,
        def.type,
        def.keyName,
        def.secret,
        def.expiresAt,
        def.id
      );
    });
  }

  /**
   * Sets or updates a credential
   */
  public static setCredential(
    providerId: string,
    environment: Environment,
    credentialType: CredentialType,
    keyName: string,
    rawValue: string,
    expiresAt?: string,
    customId?: string
  ): ProviderCredentialEntity {
    const id = customId || `cred_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const encrypted = this.encrypt(rawValue);
    const masked = this.maskValue(rawValue);

    ENCRYPTED_KEYSTORE.set(id, rawValue);

    const credential: ProviderCredentialEntity = {
      id,
      provider_id: providerId,
      environment,
      credential_type: credentialType,
      key_name: keyName,
      encrypted_value: encrypted,
      masked_value: masked,
      status: 'ACTIVE',
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    CREDENTIAL_STORE.set(id, credential);
    return credential;
  }

  /**
   * Server-side only: Resolves the plaintext secret for backend execution
   */
  public static getPlaintextCredential(
    providerId: string,
    environment: Environment,
    keyNameOrType: string
  ): string | null {
    this.initializeDefaultCredentials();

    for (const [id, cred] of CREDENTIAL_STORE.entries()) {
      if (
        cred.provider_id === providerId &&
        cred.environment === environment &&
        cred.status === 'ACTIVE' &&
        (cred.key_name === keyNameOrType || cred.credential_type === keyNameOrType)
      ) {
        // Return decrypted
        const cachedRaw = ENCRYPTED_KEYSTORE.get(id);
        if (cachedRaw) return cachedRaw;
        return this.decrypt(cred.encrypted_value);
      }
    }

    return null;
  }

  /**
   * Returns list of credentials for CMS (SANITIZED - ONLY MASKED VALUES)
   */
  public static getMaskedCredentials(
    providerId?: string,
    environment?: Environment
  ): ProviderCredentialEntity[] {
    this.initializeDefaultCredentials();

    const list: ProviderCredentialEntity[] = [];
    for (const cred of CREDENTIAL_STORE.values()) {
      if (providerId && cred.provider_id !== providerId) continue;
      if (environment && cred.environment !== environment) continue;

      // Safe clone without internal unmasked cipher
      list.push({
        ...cred,
        encrypted_value: '[SECURE_VAULT_ENCRYPTED]', // Never send raw encrypted string to browser
      });
    }

    return list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  /**
   * Rotates a credential safely
   */
  public static rotateCredential(
    credentialId: string,
    newRawValue: string,
    newExpiresAt?: string
  ): { oldCredential: ProviderCredentialEntity; newCredential: ProviderCredentialEntity } {
    const existing = CREDENTIAL_STORE.get(credentialId);
    if (!existing) {
      throw new Error(`Credential with ID ${credentialId} not found`);
    }

    // Mark existing as rotated
    existing.status = 'ROTATED';
    existing.last_rotated_at = new Date().toISOString();
    existing.updated_at = new Date().toISOString();
    CREDENTIAL_STORE.set(credentialId, existing);

    // Create new active credential
    const newCred = this.setCredential(
      existing.provider_id,
      existing.environment,
      existing.credential_type,
      existing.key_name,
      newRawValue,
      newExpiresAt
    );

    return { oldCredential: existing, newCredential: newCred };
  }

  /**
   * Revokes a credential
   */
  public static revokeCredential(credentialId: string): ProviderCredentialEntity {
    const existing = CREDENTIAL_STORE.get(credentialId);
    if (!existing) {
      throw new Error(`Credential with ID ${credentialId} not found`);
    }

    existing.status = 'REVOKED';
    existing.updated_at = new Date().toISOString();
    CREDENTIAL_STORE.set(credentialId, existing);
    ENCRYPTED_KEYSTORE.delete(credentialId);

    return {
      ...existing,
      encrypted_value: '[SECURE_VAULT_ENCRYPTED]',
    };
  }

  /**
   * Validates if a credential is active and not expired
   */
  public static validateCredential(
    providerId: string,
    environment: Environment,
    keyNameOrType: string
  ): { isValid: boolean; reason?: string } {
    this.initializeDefaultCredentials();

    const cred = Array.from(CREDENTIAL_STORE.values()).find(
      (c) =>
        c.provider_id === providerId &&
        c.environment === environment &&
        (c.key_name === keyNameOrType || c.credential_type === keyNameOrType)
    );

    if (!cred) {
      return { isValid: false, reason: `Credential '${keyNameOrType}' not found` };
    }

    if (cred.status !== 'ACTIVE') {
      return { isValid: false, reason: `Credential is in ${cred.status} state` };
    }

    if (cred.expires_at) {
      const expires = new Date(cred.expires_at).getTime();
      if (expires <= Date.now()) {
        return { isValid: false, reason: `Credential has expired at ${cred.expires_at}` };
      }
    }

    return { isValid: true };
  }

  /**
   * Checks for credentials expiring within threshold days (e.g. 7, 3, 1 day)
   */
  public static checkExpiringCredentials(daysThreshold = 7): Array<{
    credential: ProviderCredentialEntity;
    daysRemaining: number;
    urgency: 'CRITICAL' | 'WARNING' | 'INFO';
  }> {
    this.initializeDefaultCredentials();
    const now = Date.now();
    const thresholdMs = daysThreshold * 24 * 60 * 60 * 1000;
    const expiring: Array<{
      credential: ProviderCredentialEntity;
      daysRemaining: number;
      urgency: 'CRITICAL' | 'WARNING' | 'INFO';
    }> = [];

    for (const cred of CREDENTIAL_STORE.values()) {
      if (cred.status !== 'ACTIVE' || !cred.expires_at) continue;

      const expiryMs = new Date(cred.expires_at).getTime();
      const diffMs = expiryMs - now;

      if (diffMs > 0 && diffMs <= thresholdMs) {
        const daysRemaining = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
        let urgency: 'CRITICAL' | 'WARNING' | 'INFO' = 'INFO';
        if (daysRemaining <= 1) urgency = 'CRITICAL';
        else if (daysRemaining <= 3) urgency = 'WARNING';

        expiring.push({
          credential: { ...cred, encrypted_value: '[SECURE_VAULT_ENCRYPTED]' },
          daysRemaining,
          urgency,
        });
      }
    }

    return expiring;
  }
}
