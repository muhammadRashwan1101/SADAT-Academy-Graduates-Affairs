import crypto from 'crypto';

export interface PaymentIntentResult {
  paymentIntentId: string;
  checkoutUrl?: string;
  fawryReferenceNumber?: string;
  amount: number;
  currency: string;
  provider: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  expiryDate?: string;
}

export interface IPaymentAdapter {
  createPaymentIntent(requestId: string, amount: number, currency?: string, customerEmail?: string): Promise<PaymentIntentResult>;
  verifyPaymentWebhook(payload: any, signature?: string): Promise<{ verified: boolean; transactionId: string; status: 'completed' | 'failed' | 'cancelled' }>;
  simulateDirectConfirmation(paymentIntentId: string, scenario?: 'success' | 'failure' | 'cancelled'): Promise<{ success: boolean; transactionId: string; confirmedAt: Date; failureReason?: string }>;
}

/**
 * FawryPay Sandbox & Modular Payment Adapter
 * Supports FawryPay staging/sandbox architecture as well as secure simulation.
 * Never exposes credentials to frontend code.
 */
export class FawryPaymentAdapter implements IPaymentAdapter {
  private merchantCode: string;
  private securityKey: string;
  private isSandbox: boolean;
  private transactions: Map<string, {
    amount: number;
    currency: string;
    status: 'pending' | 'completed' | 'failed' | 'cancelled';
    transactionId: string;
    fawryReferenceNumber: string;
  }> = new Map();

  constructor() {
    this.merchantCode = process.env.FAWRY_MERCHANT_CODE || 'FAWRY_SADAT_SANDBOX_101';
    this.securityKey = process.env.FAWRY_SECURITY_KEY || 'fawry_sandbox_sec_key_2026';
    this.isSandbox = process.env.FAWRY_ENV !== 'production';
  }

  /**
   * Computes Fawry SHA-256 signature
   */
  private generateSignature(data: string): string {
    return crypto.createHash('sha256').update(data + this.securityKey).digest('hex');
  }

  async createPaymentIntent(
    requestId: string,
    amount: number,
    currency = 'EGP',
    customerEmail = 'visitor@sadat.gov.eg'
  ): Promise<PaymentIntentResult> {
    const paymentIntentId = `PAY-FAWRY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const fawryReferenceNumber = `9${Math.floor(10000000 + Math.random() * 90000000)}`;

    const transactionId = `TXN-FAWRY-${Date.now()}`;
    this.transactions.set(paymentIntentId, {
      amount,
      currency,
      status: 'pending',
      transactionId,
      fawryReferenceNumber,
    });

    // Expiry in 48 hours for Fawry retail/reference code
    const expiryDate = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

    return {
      paymentIntentId,
      fawryReferenceNumber,
      checkoutUrl: `/verify/payment/${paymentIntentId}`,
      amount,
      currency,
      provider: this.isSandbox ? 'FawryPay (Sandbox Environment)' : 'FawryPay Official Gateway',
      status: 'pending',
      expiryDate,
    };
  }

  async verifyPaymentWebhook(
    payload: any,
    signature?: string
  ): Promise<{ verified: boolean; transactionId: string; status: 'completed' | 'failed' | 'cancelled' }> {
    const paymentIntentId = payload.paymentIntentId || payload.merchantRefNum;
    const txn = this.transactions.get(paymentIntentId);

    if (!txn) {
      return { verified: false, transactionId: '', status: 'failed' };
    }

    if (signature) {
      const expectedSig = this.generateSignature(`${this.merchantCode}${paymentIntentId}${payload.amount}`);
      if (signature !== expectedSig && !this.isSandbox) {
        return { verified: false, transactionId: '', status: 'failed' };
      }
    }

    const newStatus = payload.orderStatus === 'PAID' ? 'completed' : payload.orderStatus === 'CANCELLED' ? 'cancelled' : 'failed';
    txn.status = newStatus;

    return {
      verified: true,
      transactionId: txn.transactionId,
      status: newStatus,
    };
  }

  async simulateDirectConfirmation(
    paymentIntentId: string,
    scenario: 'success' | 'failure' | 'cancelled' = 'success'
  ): Promise<{ success: boolean; transactionId: string; confirmedAt: Date; failureReason?: string }> {
    const txn = this.transactions.get(paymentIntentId);
    const transactionId = txn?.transactionId || `TXN-FAWRY-${Date.now()}`;

    if (scenario === 'failure') {
      if (txn) txn.status = 'failed';
      return {
        success: false,
        transactionId,
        confirmedAt: new Date(),
        failureReason: 'رصيد الحساب غير كافٍ أو تم رفض العملية من البنك المصدر (Fawry Payment Declined).',
      };
    }

    if (scenario === 'cancelled') {
      if (txn) txn.status = 'cancelled';
      return {
        success: false,
        transactionId,
        confirmedAt: new Date(),
        failureReason: 'تم إلغاء عملية السداد بواسطة المستخدم قبل اكتمال التحويل.',
      };
    }

    if (txn) txn.status = 'completed';

    return {
      success: true,
      transactionId,
      confirmedAt: new Date(),
    };
  }
}

/**
 * Backward-compatible mock adapter alias
 */
export class MockPaymentAdapter extends FawryPaymentAdapter {}
