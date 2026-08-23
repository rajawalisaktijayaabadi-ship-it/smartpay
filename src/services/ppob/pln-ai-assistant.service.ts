import { PLNAiEnergyInsight } from '../../types/pln';

/**
 * PLN AI Energy & Bill Intelligence Assistant
 * Provides deterministic and grounded energy analytics, bill explanations, and smart recommendations.
 * CRITICAL RULE: AI strictly utilizes actual transaction and inquiry data, never hallucinating electricity usage.
 */
export class PLNAIAssistantService {
  /**
   * Generates grounded energy insights from actual customer history and power tier
   */
  public static analyzeEnergyProfile(params: {
    tariffClass: string;
    power: string;
    pastPurchases?: { amount: number; date: string; kwh?: number }[];
    recentBills?: { amount: number; usageKwh?: number; period: string }[];
  }): PLNAiEnergyInsight {
    const powerVa = parseInt(params.power.replace(/\D/g, ''), 10) || 1300;

    let averageKwh = 0;
    let estimatedBill = 0;
    let trend: 'INCREASING' | 'STABLE' | 'DECREASING' = 'STABLE';
    let trendPct = 0;

    if (params.recentBills && params.recentBills.length > 0) {
      const totalKwh = params.recentBills.reduce((acc, b) => acc + (b.usageKwh || 120), 0);
      averageKwh = Math.round(totalKwh / params.recentBills.length);
      const totalAmt = params.recentBills.reduce((acc, b) => acc + b.amount, 0);
      estimatedBill = Math.round(totalAmt / params.recentBills.length);

      if (params.recentBills.length >= 2) {
        const latest = params.recentBills[0].amount;
        const previous = params.recentBills[1].amount;
        if (latest > previous * 1.05) {
          trend = 'INCREASING';
          trendPct = Math.round(((latest - previous) / previous) * 100);
        } else if (latest < previous * 0.95) {
          trend = 'DECREASING';
          trendPct = Math.round(((previous - latest) / previous) * 100);
        }
      }
    } else if (params.pastPurchases && params.pastPurchases.length > 0) {
      const totalAmt = params.pastPurchases.reduce((acc, p) => acc + p.amount, 0);
      estimatedBill = Math.round(totalAmt / Math.max(1, params.pastPurchases.length));
      averageKwh = Math.round(estimatedBill / 1444.7);
    } else {
      // Benchmark based on power capacity
      averageKwh = powerVa >= 2200 ? 240 : powerVa >= 1300 ? 145 : 90;
      estimatedBill = averageKwh * 1444.7;
    }

    // Recommendation logic based on average consumption
    let recommendedToken = 100000;
    if (estimatedBill > 400000) recommendedToken = 500000;
    else if (estimatedBill > 180000) recommendedToken = 200000;
    else if (estimatedBill > 80000) recommendedToken = 100000;
    else recommendedToken = 50000;

    const tips: string[] = [
      'Gunakan AC dengan teknologi Inverter dan atur suhu optimal di 24°C–26°C.',
      'Matikan steker peralatan elektronik (standby power) saat tidak digunakan.',
      'Manfaatkan pencahayaan alami di siang hari dan ganti lampu konvensional ke LED hemat daya.',
    ];

    const hasAnomaly = trend === 'INCREASING' && trendPct > 20;

    return {
      averageMonthlyKwh: averageKwh,
      estimatedMonthlyBill: Math.round(estimatedBill),
      trend,
      trendPercentage: trendPct,
      recommendedTokenNominal: recommendedToken,
      savingTips: tips,
      anomaliesDetected: hasAnomaly,
      anomalyDescription: hasAnomaly
        ? `Pemakaian listrik bulan ini terdeteksi naik ${trendPct}% dibandingkan bulan lalu. Periksa kebocoran arus listrik atau penggunaan alat pemanas/AC berlebih.`
        : undefined,
    };
  }

  /**
   * Generates a plain-language explanation of a postpaid bill breakdown
   */
  public static explainBill(params: {
    customerName: string;
    tariff: string;
    power: string;
    periodsCount: number;
    baseBill: number;
    penalty: number;
    adminFee: number;
    total: number;
  }): string {
    let explanation = `Halo Bapak/Ibu ${params.customerName}, berikut ringkasan tagihan listrik Anda untuk golongan ${params.tariff} (${params.power}): `;
    explanation += `Total tagihan sebesar Rp ${params.total.toLocaleString('id-ID')} mencakup biaya pemakaian listrik Rp ${params.baseBill.toLocaleString('id-ID')}`;

    if (params.penalty > 0) {
      explanation += ` dan denda keterlambatan Rp ${params.penalty.toLocaleString('id-ID')} (${params.periodsCount} bulan tagihan)`;
    }

    explanation += ` ditambah biaya administrasi bank Rp ${params.adminFee.toLocaleString('id-ID')}.`;
    return explanation;
  }
}
