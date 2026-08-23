import {
  PaymentMethodAdapter,
  PaymentMethodCode,
  PaymentMethodCategory,
} from '../../types/payment-method';

export class PaymentMethodRegistry {
  private static instance: PaymentMethodRegistry;
  private adapters: Map<PaymentMethodCode, PaymentMethodAdapter> = new Map();

  private constructor() {}

  public static getInstance(): PaymentMethodRegistry {
    if (!PaymentMethodRegistry.instance) {
      PaymentMethodRegistry.instance = new PaymentMethodRegistry();
    }
    return PaymentMethodRegistry.instance;
  }

  /**
   * Register a new Payment Method Adapter
   */
  public register(adapter: PaymentMethodAdapter): void {
    if (!adapter || !adapter.code) {
      throw new Error('[PaymentMethodRegistry] Invalid adapter or missing payment method code');
    }
    this.adapters.set(adapter.code, adapter);
  }

  /**
   * Unregister an adapter
   */
  public unregister(code: PaymentMethodCode): boolean {
    return this.adapters.delete(code);
  }

  /**
   * Get an adapter by PaymentMethodCode
   */
  public get(code: PaymentMethodCode): PaymentMethodAdapter | null {
    return this.adapters.get(code) || null;
  }

  /**
   * Get all registered adapters
   */
  public getAll(): PaymentMethodAdapter[] {
    return Array.from(this.adapters.values());
  }

  /**
   * Check if a payment method is registered and supported
   */
  public isSupported(code: PaymentMethodCode | string): boolean {
    return this.adapters.has(code as PaymentMethodCode);
  }

  /**
   * Get all adapters in a visual category
   */
  public getByCategory(category: PaymentMethodCategory): PaymentMethodAdapter[] {
    return this.getAll().filter((a) => a.category === category);
  }

  /**
   * Clear registry (useful for testing)
   */
  public clear(): void {
    this.adapters.clear();
  }
}

export const paymentMethodRegistry = PaymentMethodRegistry.getInstance();
