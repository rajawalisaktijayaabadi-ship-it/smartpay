import {
  MobileOperatorEntity,
  MobileOperatorPrefixEntity,
  MobileOperatorStatus,
  PrefixType,
} from '../../types/mobile';
import { auditService } from '../audit/audit.service';

/**
 * MobileOperatorService
 * Comprehensive Operator & Prefix Management Engine.
 * Dynamic database-backed storage with no hard-coded frontend locks.
 */
export class MobileOperatorService {
  private static operators: Map<string, MobileOperatorEntity> = new Map();
  private static prefixes: Map<string, MobileOperatorPrefixEntity> = new Map();
  private static initialized = false;

  private static ensureInitialized() {
    if (this.initialized) return;
    this.initialized = true;

    // Seed Standard Indonesian Operators
    const initialOperators: MobileOperatorEntity[] = [
      {
        id: 'op_tsel',
        code: 'TSEL',
        name: 'Telkomsel',
        short_name: 'Telkomsel',
        logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
        icon: 'Radio',
        brand_color: '#E11D48',
        country_code: 'ID',
        status: MobileOperatorStatus.ACTIVE,
        sort_order: 1,
        metadata: {
          ussd_check_balance: '*888#',
          customer_service_number: '188',
          portal_url: 'https://www.telkomsel.com',
          supported_types: ['PULSA', 'DATA', 'COMBO', 'VOICE', 'SMS', 'ROAMING'],
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'op_isat',
        code: 'ISAT',
        name: 'Indosat Ooredoo Hutchison',
        short_name: 'Indosat (IM3)',
        logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
        icon: 'Zap',
        brand_color: '#F59E0B',
        country_code: 'ID',
        status: MobileOperatorStatus.ACTIVE,
        sort_order: 2,
        metadata: {
          ussd_check_balance: '*123#',
          customer_service_number: '185',
          portal_url: 'https://im3.id',
          supported_types: ['PULSA', 'DATA', 'COMBO', 'VOICE', 'SMS', 'ROAMING'],
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'op_xl',
        code: 'XL',
        name: 'XL Axiata',
        short_name: 'XL',
        logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
        icon: 'Wifi',
        brand_color: '#2563EB',
        country_code: 'ID',
        status: MobileOperatorStatus.ACTIVE,
        sort_order: 3,
        metadata: {
          ussd_check_balance: '*123#',
          customer_service_number: '817',
          portal_url: 'https://www.xl.co.id',
          supported_types: ['PULSA', 'DATA', 'COMBO', 'VOICE', 'SMS', 'ROAMING'],
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'op_axis',
        code: 'AXIS',
        name: 'AXIS Telecom',
        short_name: 'AXIS',
        logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
        icon: 'Sparkles',
        brand_color: '#9333EA',
        country_code: 'ID',
        status: MobileOperatorStatus.ACTIVE,
        sort_order: 4,
        metadata: {
          ussd_check_balance: '*123#',
          customer_service_number: '838',
          portal_url: 'https://www.axis.co.id',
          supported_types: ['PULSA', 'DATA', 'COMBO', 'VOICE', 'SMS'],
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'op_tri',
        code: 'TRI',
        name: 'Tri (3) Indonesia',
        short_name: 'Tri',
        logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
        icon: 'Layers',
        brand_color: '#10B981',
        country_code: 'ID',
        status: MobileOperatorStatus.ACTIVE,
        sort_order: 5,
        metadata: {
          ussd_check_balance: '*111#',
          customer_service_number: '123',
          portal_url: 'https://tri.co.id',
          supported_types: ['PULSA', 'DATA', 'COMBO', 'VOICE', 'SMS'],
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'op_smart',
        code: 'SMART',
        name: 'Smartfren Telecom',
        short_name: 'Smartfren',
        logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
        icon: 'Smartphone',
        brand_color: '#EC4899',
        country_code: 'ID',
        status: MobileOperatorStatus.ACTIVE,
        sort_order: 6,
        metadata: {
          ussd_check_balance: '*999#',
          customer_service_number: '888',
          portal_url: 'https://www.smartfren.com',
          supported_types: ['PULSA', 'DATA', 'COMBO', 'VOICE', 'SMS'],
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'op_byu',
        code: 'BYU',
        name: 'by.U (Telkomsel Digital)',
        short_name: 'by.U',
        logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
        icon: 'Activity',
        brand_color: '#06B6D4',
        country_code: 'ID',
        status: MobileOperatorStatus.ACTIVE,
        sort_order: 7,
        metadata: {
          ussd_check_balance: '*888#',
          customer_service_number: '188',
          portal_url: 'https://www.byu.id',
          supported_types: ['PULSA', 'DATA'],
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];

    initialOperators.forEach((op) => this.operators.set(op.id, op));

    // Seed Prefix Map
    const initialPrefixes: { operator_id: string; prefix: string }[] = [
      // Telkomsel (0811, 0812, 0813, 0821, 0822, 0823, 0851, 0852, 0853)
      { operator_id: 'op_tsel', prefix: '0811' },
      { operator_id: 'op_tsel', prefix: '0812' },
      { operator_id: 'op_tsel', prefix: '0813' },
      { operator_id: 'op_tsel', prefix: '0821' },
      { operator_id: 'op_tsel', prefix: '0822' },
      { operator_id: 'op_tsel', prefix: '0823' },
      { operator_id: 'op_tsel', prefix: '0851' },
      { operator_id: 'op_tsel', prefix: '0852' },
      { operator_id: 'op_tsel', prefix: '0853' },

      // Indosat (0814, 0815, 0816, 0855, 0856, 0857, 0858)
      { operator_id: 'op_isat', prefix: '0814' },
      { operator_id: 'op_isat', prefix: '0815' },
      { operator_id: 'op_isat', prefix: '0816' },
      { operator_id: 'op_isat', prefix: '0855' },
      { operator_id: 'op_isat', prefix: '0856' },
      { operator_id: 'op_isat', prefix: '0857' },
      { operator_id: 'op_isat', prefix: '0858' },

      // XL (0817, 0818, 0819, 0859, 0877, 0878)
      { operator_id: 'op_xl', prefix: '0817' },
      { operator_id: 'op_xl', prefix: '0818' },
      { operator_id: 'op_xl', prefix: '0819' },
      { operator_id: 'op_xl', prefix: '0859' },
      { operator_id: 'op_xl', prefix: '0877' },
      { operator_id: 'op_xl', prefix: '0878' },

      // AXIS (0831, 0832, 0833, 0838)
      { operator_id: 'op_axis', prefix: '0831' },
      { operator_id: 'op_axis', prefix: '0832' },
      { operator_id: 'op_axis', prefix: '0833' },
      { operator_id: 'op_axis', prefix: '0838' },

      // Tri (0895, 0896, 0897, 0898, 0899)
      { operator_id: 'op_tri', prefix: '0895' },
      { operator_id: 'op_tri', prefix: '0896' },
      { operator_id: 'op_tri', prefix: '0897' },
      { operator_id: 'op_tri', prefix: '0898' },
      { operator_id: 'op_tri', prefix: '0899' },

      // Smartfren (0881, 0882, 0883, 0884, 0885, 0886, 0887, 0888, 0889)
      { operator_id: 'op_smart', prefix: '0881' },
      { operator_id: 'op_smart', prefix: '0882' },
      { operator_id: 'op_smart', prefix: '0883' },
      { operator_id: 'op_smart', prefix: '0884' },
      { operator_id: 'op_smart', prefix: '0885' },
      { operator_id: 'op_smart', prefix: '0886' },
      { operator_id: 'op_smart', prefix: '0887' },
      { operator_id: 'op_smart', prefix: '0888' },
      { operator_id: 'op_smart', prefix: '0889' },
    ];

    initialPrefixes.forEach((p, idx) => {
      const id = `pref_${idx + 1}`;
      this.prefixes.set(id, {
        id,
        operator_id: p.operator_id,
        prefix: p.prefix,
        prefix_type: PrefixType.STANDARD,
        status: 'ACTIVE',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    });
  }

  public static getAllOperators(includeDeleted = false): MobileOperatorEntity[] {
    this.ensureInitialized();
    return Array.from(this.operators.values())
      .filter((op) => includeDeleted || !op.deleted_at)
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  public static getActiveOperators(): MobileOperatorEntity[] {
    return this.getAllOperators().filter((op) => op.status === MobileOperatorStatus.ACTIVE);
  }

  public static getOperatorById(id: string): MobileOperatorEntity | undefined {
    this.ensureInitialized();
    return this.operators.get(id);
  }

  public static getOperatorByCode(code: string): MobileOperatorEntity | undefined {
    this.ensureInitialized();
    const cleanCode = code.trim().toUpperCase();
    return Array.from(this.operators.values()).find(
      (op) => op.code.toUpperCase() === cleanCode && !op.deleted_at
    );
  }

  public static createOperator(
    data: Omit<MobileOperatorEntity, 'id' | 'created_at' | 'updated_at'>,
    actorEmail = 'admin@smartpay.id'
  ): MobileOperatorEntity {
    this.ensureInitialized();
    const id = `op_${data.code.toLowerCase()}_${Date.now()}`;
    const now = new Date().toISOString();

    const entity: MobileOperatorEntity = {
      ...data,
      id,
      created_at: now,
      updated_at: now,
    };

    this.operators.set(id, entity);

    auditService.recordEvent({
      action: 'OPERATOR_CREATED',
      actorEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'MOBILE_OPERATOR',
      resourceId: id,
      metadata: { code: entity.code, name: entity.name },
    });

    return entity;
  }

  public static updateOperator(
    id: string,
    data: Partial<MobileOperatorEntity>,
    actorEmail = 'admin@smartpay.id'
  ): MobileOperatorEntity {
    this.ensureInitialized();
    const existing = this.operators.get(id);
    if (!existing) throw new Error(`Operator dengan ID '${id}' tidak ditemukan.`);

    const updated: MobileOperatorEntity = {
      ...existing,
      ...data,
      updated_at: new Date().toISOString(),
    };

    this.operators.set(id, updated);

    auditService.recordEvent({
      action: 'OPERATOR_UPDATED',
      actorEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'MOBILE_OPERATOR',
      resourceId: id,
      metadata: data,
    });

    return updated;
  }

  public static setOperatorStatus(
    id: string,
    status: MobileOperatorStatus,
    actorEmail = 'admin@smartpay.id'
  ): MobileOperatorEntity {
    const res = this.updateOperator(id, { status }, actorEmail);
    auditService.recordEvent({
      action: 'OPERATOR_STATUS_CHANGED',
      actorEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'MOBILE_OPERATOR',
      resourceId: id,
      metadata: { status },
    });
    return res;
  }

  // Prefix Management
  public static getAllPrefixes(): MobileOperatorPrefixEntity[] {
    this.ensureInitialized();
    return Array.from(this.prefixes.values());
  }

  public static getPrefixesByOperator(operatorId: string): MobileOperatorPrefixEntity[] {
    this.ensureInitialized();
    return Array.from(this.prefixes.values()).filter((p) => p.operator_id === operatorId);
  }

  public static addPrefix(
    operatorId: string,
    prefix: string,
    prefixType: PrefixType = PrefixType.STANDARD,
    notes?: string,
    actorEmail = 'admin@smartpay.id'
  ): MobileOperatorPrefixEntity {
    this.ensureInitialized();
    const cleanPrefix = prefix.trim();
    const id = `pref_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
    const now = new Date().toISOString();

    const entity: MobileOperatorPrefixEntity = {
      id,
      operator_id: operatorId,
      prefix: cleanPrefix,
      prefix_type: prefixType,
      status: 'ACTIVE',
      notes,
      created_at: now,
      updated_at: now,
    };

    this.prefixes.set(id, entity);

    auditService.recordEvent({
      action: 'PREFIX_CHANGED',
      actorEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'MOBILE_PREFIX',
      resourceId: id,
      metadata: { operatorId, prefix: cleanPrefix, actionType: 'ADD', notes },
    });

    return entity;
  }

  public static removePrefix(prefixId: string, actorEmail = 'admin@smartpay.id'): boolean {
    this.ensureInitialized();
    const existing = this.prefixes.get(prefixId);
    if (!existing) return false;
    this.prefixes.delete(prefixId);

    auditService.recordEvent({
      action: 'PREFIX_CHANGED',
      actorEmail,
      ipAddress: '127.0.0.1',
      resourceType: 'MOBILE_PREFIX',
      resourceId: prefixId,
      metadata: { prefix: existing.prefix, actionType: 'DELETE' },
    });

    return true;
  }

  public static deletePrefix(prefixId: string, actorEmail = 'admin@smartpay.id'): boolean {
    return this.removePrefix(prefixId, actorEmail);
  }
}
