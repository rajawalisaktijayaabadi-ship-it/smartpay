-- ============================================================================
-- 0022_financial_functions_and_atomic_triggers.sql
-- Atomic Financial Ledger Functions & Double-Entry Balance Operations
-- ============================================================================

-- Function: credit_wallet()
-- Atomically credits a wallet balance and records ledger transaction journal
CREATE OR REPLACE FUNCTION public.credit_wallet(
  p_wallet_id UUID,
  p_amount NUMERIC(18, 4),
  p_ref_type TEXT,
  p_ref_id TEXT,
  p_description TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_wallet RECORD;
  v_old_balance NUMERIC(18, 4);
  v_new_balance NUMERIC(18, 4);
  v_trx_id UUID;
  v_account_id UUID;
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Credit amount must be greater than zero';
  END IF;

  -- Lock wallet row for update
  SELECT * INTO v_wallet
  FROM public.wallets
  WHERE id = p_wallet_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet with ID % not found', p_wallet_id;
  END IF;

  IF v_wallet.status != 'active' THEN
    RAISE EXCEPTION 'Wallet is not active (status: %)', v_wallet.status;
  END IF;

  v_old_balance := v_wallet.available_balance;
  v_new_balance := v_old_balance + p_amount;

  -- Update wallet snapshot
  UPDATE public.wallets
  SET available_balance = v_new_balance,
      updated_at = NOW()
  WHERE id = p_wallet_id;

  -- Ensure ledger account exists
  SELECT id INTO v_account_id
  FROM public.ledger_accounts
  WHERE wallet_id = p_wallet_id
  LIMIT 1;

  IF v_account_id IS NULL THEN
    INSERT INTO public.ledger_accounts (wallet_id, account_code, account_type, name, currency)
    VALUES (p_wallet_id, 'WLT-' || SUBSTRING(p_wallet_id::text FROM 1 FOR 8), 'LIABILITY', 'User Wallet Deposit', v_wallet.currency)
    RETURNING id INTO v_account_id;
  END IF;

  -- Insert Ledger Transaction Header
  INSERT INTO public.ledger_transactions (
    transaction_number, reference_type, reference_id, description, status
  ) VALUES (
    public.generate_business_number('LTX'), p_ref_type, p_ref_id, p_description, 'posted'
  ) RETURNING id INTO v_trx_id;

  -- Insert Credit Ledger Entry
  INSERT INTO public.ledger_entries (
    ledger_transaction_id, ledger_account_id, entry_type, amount, currency, balance_before, balance_after
  ) VALUES (
    v_trx_id, v_account_id, 'credit', p_amount, v_wallet.currency, v_old_balance, v_new_balance
  );

  RETURN jsonb_build_object(
    'status', 'success',
    'wallet_id', p_wallet_id,
    'amount', p_amount,
    'balance_before', v_old_balance,
    'balance_after', v_new_balance,
    'ledger_transaction_id', v_trx_id
  );
END;
$$;

-- Function: debit_wallet()
-- Atomically debits a wallet balance with strict non-negative check and ledger journal
CREATE OR REPLACE FUNCTION public.debit_wallet(
  p_wallet_id UUID,
  p_amount NUMERIC(18, 4),
  p_ref_type TEXT,
  p_ref_id TEXT,
  p_description TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_wallet RECORD;
  v_old_balance NUMERIC(18, 4);
  v_new_balance NUMERIC(18, 4);
  v_trx_id UUID;
  v_account_id UUID;
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Debit amount must be greater than zero';
  END IF;

  -- Lock wallet row for update
  SELECT * INTO v_wallet
  FROM public.wallets
  WHERE id = p_wallet_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Wallet with ID % not found', p_wallet_id;
  END IF;

  IF v_wallet.status != 'active' THEN
    RAISE EXCEPTION 'Wallet is not active (status: %)', v_wallet.status;
  END IF;

  IF v_wallet.available_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance. Available: %, Requested: %', v_wallet.available_balance, p_amount;
  END IF;

  v_old_balance := v_wallet.available_balance;
  v_new_balance := v_old_balance - p_amount;

  -- Update wallet snapshot
  UPDATE public.wallets
  SET available_balance = v_new_balance,
      updated_at = NOW()
  WHERE id = p_wallet_id;

  -- Ensure ledger account exists
  SELECT id INTO v_account_id
  FROM public.ledger_accounts
  WHERE wallet_id = p_wallet_id
  LIMIT 1;

  IF v_account_id IS NULL THEN
    INSERT INTO public.ledger_accounts (wallet_id, account_code, account_type, name, currency)
    VALUES (p_wallet_id, 'WLT-' || SUBSTRING(p_wallet_id::text FROM 1 FOR 8), 'LIABILITY', 'User Wallet Deposit', v_wallet.currency)
    RETURNING id INTO v_account_id;
  END IF;

  -- Insert Ledger Transaction Header
  INSERT INTO public.ledger_transactions (
    transaction_number, reference_type, reference_id, description, status
  ) VALUES (
    public.generate_business_number('LTX'), p_ref_type, p_ref_id, p_description, 'posted'
  ) RETURNING id INTO v_trx_id;

  -- Insert Debit Ledger Entry
  INSERT INTO public.ledger_entries (
    ledger_transaction_id, ledger_account_id, entry_type, amount, currency, balance_before, balance_after
  ) VALUES (
    v_trx_id, v_account_id, 'debit', p_amount, v_wallet.currency, v_old_balance, v_new_balance
  );

  RETURN jsonb_build_object(
    'status', 'success',
    'wallet_id', p_wallet_id,
    'amount', p_amount,
    'balance_before', v_old_balance,
    'balance_after', v_new_balance,
    'ledger_transaction_id', v_trx_id
  );
END;
$$;
