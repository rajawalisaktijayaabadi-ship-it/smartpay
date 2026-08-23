import { walletRepository } from '../../repositories/wallet.repository';
import { ledgerRepository } from '../../repositories/ledger.repository';
import { reconciliationRepository } from '../../repositories/reconciliation.repository';
import { ReconciliationLog, ReconciliationReport } from '../../types/wallet';
import { auditLogService } from '../audit/audit-log.service';
import { logger } from '../../utils/logger/logger';

export class WalletReconciliationService {
  /**
   * Reconciles a single wallet: compares sum of all ledger entries with materialized available balance
   */
  async reconcileWallet(walletId: string): Promise<ReconciliationLog> {
    const wallet = await walletRepository.findById(walletId);
    if (!wallet) throw new Error('Wallet not found');

    const calculatedLedgerBalance = await ledgerRepository.calculateWalletLedgerBalance(walletId);
    const materializedBalance = wallet.availableBalance;
    const difference = calculatedLedgerBalance - materializedBalance;

    const status = difference === 0 ? 'MATCH' : 'MISMATCH';

    const log = await reconciliationRepository.addLog({
      walletId: wallet.id,
      userId: wallet.userId,
      ledgerBalance: calculatedLedgerBalance,
      materializedBalance,
      difference,
      status,
      notes:
        status === 'MATCH'
          ? 'Konsistensi ledger valid: Saldo terproyeksi sama persis dengan mutasi ledger.'
          : `PERINGATAN DISKREPANSI: Selisih sebesar Rp${Math.abs(difference).toLocaleString('id-ID')}. Perlu investigasi reconciliation officer.`,
      checkedAt: new Date().toISOString(),
    });

    if (status === 'MISMATCH') {
      logger.error('RECONCILIATION MISMATCH DETECTED', {
        walletId: wallet.id,
        calculatedLedgerBalance,
        materializedBalance,
        difference,
      });

      await auditLogService.recordEvent({
        actorUserId: 'system_reconciliation',
        action: 'RECONCILIATION_MISMATCH_DETECTED',
        resource: 'wallets',
        resourceId: wallet.id,
        status: 'WARNING',
        description: `Ditemukan ketidaksesuaian saldo pada dompet ${wallet.id}. Ledger: Rp${calculatedLedgerBalance.toLocaleString('id-ID')} vs Saldo Tampil: Rp${materializedBalance.toLocaleString('id-ID')}.`,
        metadata: { difference, calculatedLedgerBalance, materializedBalance },
      });
    }

    return log;
  }

  /**
   * Runs platform-wide reconciliation across all wallets
   */
  async reconcileAllWallets(): Promise<ReconciliationReport> {
    const wallets = await walletRepository.getAllWallets();
    const details: ReconciliationLog[] = [];

    let matchedCount = 0;
    let mismatchCount = 0;
    let totalLedgerSum = 0;
    let totalMaterializedSum = 0;

    for (const w of wallets) {
      const log = await this.reconcileWallet(w.id);
      details.push(log);

      totalLedgerSum += log.ledgerBalance;
      totalMaterializedSum += log.materializedBalance;

      if (log.status === 'MATCH') matchedCount++;
      else mismatchCount++;
    }

    const report: ReconciliationReport = {
      timestamp: new Date().toISOString(),
      totalWalletsChecked: wallets.length,
      matchedCount,
      mismatchCount,
      totalLedgerSum,
      totalMaterializedSum,
      totalDiscrepancy: Math.abs(totalLedgerSum - totalMaterializedSum),
      details,
    };

    return report;
  }

  async getRecentLogs(): Promise<ReconciliationLog[]> {
    return reconciliationRepository.getLogs();
  }
}

export const walletReconciliationService = new WalletReconciliationService();
