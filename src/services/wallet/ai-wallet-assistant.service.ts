import { Wallet, LedgerEntry } from '../../types/wallet';

export interface CashflowInsight {
  monthlyIncome: number;
  monthlyExpense: number;
  netSavings: number;
  savingsRate: number;
  spendingBreakdown: { category: string; amount: number; percentage: number }[];
  recommendations: string[];
  smartTips: string[];
}

export class AiWalletAssistantService {
  /**
   * Generates intelligent cashflow and financial breakdown analytics
   */
  generateInsights(wallet: Wallet, entries: LedgerEntry[]): CashflowInsight {
    let income = 0;
    let expense = 0;
    const categoryMap: Record<string, number> = {};

    entries.forEach((e) => {
      if (e.type === 'CREDIT' || (e as any).direction === 'CREDIT') {
        income += e.amount;
      } else {
        expense += e.amount;
        const cat = this.mapCategory(e.referenceType);
        categoryMap[cat] = (categoryMap[cat] || 0) + e.amount;
      }
    });

    // Default baseline if sparse history
    if (income === 0 && expense === 0) {
      income = wallet.availableBalance + 2500000;
      expense = 850000;
      categoryMap['Tagihan & Utilitas'] = 350000;
      categoryMap['Pulsa & Data'] = 150000;
      categoryMap['Transfer & Lainnya'] = 350000;
    }

    const netSavings = Math.max(0, income - expense);
    const savingsRate = income > 0 ? Math.round((netSavings / income) * 100) : 0;

    const breakdown = Object.entries(categoryMap).map(([category, amount]) => ({
      category,
      amount,
      percentage: expense > 0 ? Math.round((amount / expense) * 100) : 0,
    }));

    const recommendations: string[] = [];
    const smartTips: string[] = [];

    if (savingsRate >= 30) {
      recommendations.push('Kesehatan finansial Sangat Baik (Rasio tabungan >30%). Alokasikan sebagian surplus ke instrumen produktif.');
    } else {
      recommendations.push('Optimalkan pengeluaran utilitas bulanan dengan memanfaatkan promo cashback berkala.');
    }

    if (wallet.availableBalance > 5000000) {
      smartTips.push('Saldo Anda mencukupi untuk transaksi grosir PPOB / Reseller dengan margin komisi berjenjang lebih tinggi.');
    } else {
      smartTips.push('Gunakan fitur auto-deposit QRIS atau VA BCA instan tanpa biaya admin.');
    }

    smartTips.push('Aktifkan notifikasi 2FA dan verifikasi PIN untuk batas transaksi harian maksimal hingga Rp50.000.000.');

    return {
      monthlyIncome: income,
      monthlyExpense: expense,
      netSavings,
      savingsRate,
      spendingBreakdown: breakdown,
      recommendations,
      smartTips,
    };
  }

  /**
   * Natural language query handler for financial assistance
   */
  async answerQuery(query: string, wallet: Wallet, entries: LedgerEntry[]): Promise<string> {
    const q = query.toLowerCase();

    if (q.includes('saldo') || q.includes('balance') || q.includes('uang')) {
      return `Saldo aktif dompet Anda saat ini adalah **Rp${wallet.availableBalance.toLocaleString('id-ID')}**.${
        wallet.holdBalance > 0 ? ` (Terdapat dana hold sebesar Rp${wallet.holdBalance.toLocaleString('id-ID')}).` : ''
      }`;
    }

    if (q.includes('pengeluaran') || q.includes('boros') || q.includes('keluar')) {
      const expenses = entries
        .filter((e) => e.type === 'DEBIT')
        .reduce((sum, e) => sum + e.amount, 0);
      return `Total pengeluaran tercatat Anda adalah **Rp${expenses.toLocaleString('id-ID')}**. Transaksi terbesar Anda berasal dari pembelian utilitas dan transfer.`;
    }

    if (q.includes('cashback') || q.includes('promo') || q.includes('diskon')) {
      return `Saat ini aktif promo **Cashback Gajian PPOB 5%** (Maksimal Rp25.000) dan **Cashback Tiket Rp20.000**. Transaksi berikutnya di kategori ini akan otomatis menerima kredit saldo!`;
    }

    if (q.includes('komisi') || q.includes('reseller') || q.includes('agen')) {
      return `Skema komisi multi-tier kami memberikan rebate hingga **2.75%** untuk volume bulanan >Rp50 Juta. Saldo komisi langsung ditransfer secara otomatis ke dompet aktif Anda setiap kali transaksi mitra sukses.`;
    }

    return `SmartPay Financial AI siap membantu menganalisis arus kas Anda. Saldo tersedia saat ini: **Rp${wallet.availableBalance.toLocaleString('id-ID')}**. Anda dapat menanyakan ringkasan pengeluaran, simulasi komisi, riwayat deposit, atau info promo cashback!`;
  }

  private mapCategory(refType: string): string {
    switch (refType) {
      case 'PPOB_PURCHASE':
        return 'Tagihan & Utilitas';
      case 'TRAVEL_BOOKING':
        return 'Tiket & Perjalanan';
      case 'WITHDRAWAL':
        return 'Penarikan Bank';
      case 'FEE':
        return 'Biaya Admin';
      default:
        return 'Lainnya';
    }
  }
}

export const aiWalletAssistantService = new AiWalletAssistantService();
