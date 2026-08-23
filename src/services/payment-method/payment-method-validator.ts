import {
  PaymentMethodContext,
  PaymentValidationResult,
  PaymentMethodEntity,
  PaymentMethodStatus,
  PaymentCapability,
} from '../../types/payment-method';
import { paymentMethodRepository } from '../../repositories/payment-method.repository';

export class PaymentMethodValidator {
  /**
   * Validate a payment context against method configurations, limits, and rules
   */
  public static async validateContext(
    context: PaymentMethodContext,
    requiredCapabilities: PaymentCapability[] = [PaymentCapability.CREATE_PAYMENT]
  ): Promise<PaymentValidationResult> {
    // 1. Basic parameter sanity checks
    if (!context.amount || context.amount <= 0) {
      return {
        isValid: false,
        errorCode: 'INVALID_AMOUNT',
        errorMessage: 'Nominal pembayaran harus lebih besar dari 0',
      };
    }

    if (!context.currency) {
      return {
        isValid: false,
        errorCode: 'MISSING_CURRENCY',
        errorMessage: 'Mata uang (currency) wajib dicantumkan',
      };
    }

    // 2. Lookup payment method entity in database
    const methodEntity = await paymentMethodRepository.findByCode(context.paymentMethodCode);
    if (!methodEntity) {
      return {
        isValid: false,
        errorCode: 'PAYMENT_METHOD_NOT_FOUND',
        errorMessage: `Metode pembayaran ${context.paymentMethodCode} tidak terdaftar di sistem`,
      };
    }

    // 3. Operational status check
    if (methodEntity.status === PaymentMethodStatus.INACTIVE) {
      return {
        isValid: false,
        errorCode: 'PAYMENT_METHOD_INACTIVE',
        errorMessage: `Metode pembayaran ${methodEntity.name} sedang dinonaktifkan`,
      };
    }

    if (methodEntity.status === PaymentMethodStatus.MAINTENANCE) {
      return {
        isValid: false,
        errorCode: 'PAYMENT_METHOD_MAINTENANCE',
        errorMessage: `Metode pembayaran ${methodEntity.name} sedang dalam pemeliharaan sistem. Silakan pilih metode lain.`,
      };
    }

    // 4. Currency support check
    const supportedCurrencies = methodEntity.supportedCurrencies || ['IDR'];
    if (!supportedCurrencies.includes(context.currency.toUpperCase())) {
      return {
        isValid: false,
        errorCode: 'UNSUPPORTED_CURRENCY',
        errorMessage: `Mata uang ${context.currency} tidak didukung untuk metode ${methodEntity.name}. Mendukung: ${supportedCurrencies.join(', ')}`,
      };
    }

    // 5. Amount limit checks
    if (context.amount < methodEntity.minAmount) {
      return {
        isValid: false,
        errorCode: 'AMOUNT_BELOW_MINIMUM',
        errorMessage: `Nominal pembayaran di bawah batas minimum (Min: Rp ${methodEntity.minAmount.toLocaleString('id-ID')})`,
      };
    }

    if (context.amount > methodEntity.maxAmount) {
      return {
        isValid: false,
        errorCode: 'AMOUNT_ABOVE_MAXIMUM',
        errorMessage: `Nominal pembayaran melebihi batas maksimum (Maks: Rp ${methodEntity.maxAmount.toLocaleString('id-ID')})`,
      };
    }

    // 6. Capability verification
    for (const cap of requiredCapabilities) {
      if (!methodEntity.capabilities.includes(cap)) {
        return {
          isValid: false,
          errorCode: 'CAPABILITY_NOT_SUPPORTED',
          errorMessage: `Metode pembayaran ini tidak mendukung kapabilitas: ${cap}`,
        };
      }
    }

    // 7. Calculate fees
    const feeAmount = this.calculateFee(context.amount, methodEntity);
    const totalAmount = context.amount + (methodEntity.fees.feeBearer === 'CUSTOMER' ? feeAmount : 0);

    return {
      isValid: true,
      calculatedFee: feeAmount,
      totalAmount,
    };
  }

  /**
   * Calculate fees based on configuration
   */
  public static calculateFee(amount: number, method: PaymentMethodEntity): number {
    const { fixedFee, percentageFee, minFee, maxFee } = method.fees;
    let fee = fixedFee + Math.round(amount * percentageFee);

    if (minFee !== undefined && fee < minFee) {
      fee = minFee;
    }
    if (maxFee !== undefined && fee > maxFee) {
      fee = maxFee;
    }

    return fee;
  }
}
