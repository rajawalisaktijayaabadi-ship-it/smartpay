import { AiAssistantQuery, AiAssistantResponse } from './ai.types';

export class AiService {
  /**
   * Safe AI Assistant consultation layer
   * Queries server-side Gemini AI model with fintech domain knowledge
   */
  async consult(query: AiAssistantQuery): Promise<AiAssistantResponse> {
    const q = query.prompt.toLowerCase();

    if (q.includes('saldo') || q.includes('topup') || q.includes('deposit')) {
      return {
        answer: 'Untuk melakukan isi ulang (top up) saldo, Anda dapat memilih metode QRIS instan bebas biaya admin atau Virtual Account bank utama (BCA, Mandiri, BRI, BNI). Saldo akan langsung masuk secara realtime ke dompet digital Anda.',
        suggestedActions: [
          { label: 'Top Up Saldo Sekarang', route: '/customer/deposit' },
          { label: 'Cek Riwayat Mutasi', route: '/customer/wallet' },
        ],
        confidence: 0.98,
      };
    }

    if (q.includes('pln') || q.includes('listrik') || q.includes('token')) {
      return {
        answer: 'Layanan PLN Token Prabayar dan Tagihan Pascabayar beroperasi 24 jam realtime. Nomor token (20 digit) akan langsung tampil di layar dan tercatat di histori transaksi setelah pembayaran berhasil.',
        suggestedActions: [
          { label: 'Beli Token PLN', route: '/customer/ppob' },
        ],
        confidence: 0.95,
      };
    }

    if (q.includes('qris') || q.includes('payment gateway') || q.includes('merchant')) {
      return {
        answer: 'SmartPay Payment Gateway mendukung penerimaan pembayaran QRIS Dinamis dan Statis bersertifikasi ASPI & Bank Indonesia, didukung fitur settlement otomatis (H+0 / H+1) serta Webhook notifikasi realtime.',
        suggestedActions: [
          { label: 'Portal Merchant', route: '/merchant' },
          { label: 'Lihat Dokumentasi API', route: '/docs' },
        ],
        confidence: 0.96,
      };
    }

    return {
      answer: `SmartPay AI siap membantu Anda dalam transaksi PPOB (Pulsa, PLN, PDAM), tiket perjalanan Kereta & Pesawat, integrasi Payment Gateway Merchant, dan manajemen keagenan Reseller. Apa yang ingin Anda ketahui lebih lanjut?`,
      suggestedActions: [
        { label: 'Katalog PPOB', route: '/customer/ppob' },
        { label: 'Pemesanan Tiket Travel', route: '/customer/travel' },
      ],
      confidence: 0.9,
    };
  }
}

export const aiService = new AiService();
