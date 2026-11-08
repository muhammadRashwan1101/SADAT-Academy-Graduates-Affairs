import crypto from 'crypto';

export interface PaymentIntentResult {
  paymentIntentId: string;
  checkoutUrl?: string;
  amount: number;
  currency: string;
  provider: string;
  status: 'pending' | 'completed' | 'failed';
}

export interface IPaymentAdapter {
  createPaymentIntent(requestId: string, amount: number, currency?: string): Promise<PaymentIntentResult>;
  verifyPaymentWebhook(payload: any, signature: string): Promise<{ verified: boolean; transactionId: string; status: 'completed' | 'failed' }>;
  simulateDirectConfirmation(paymentIntentId: string): Promise<{ success: boolean; transactionId: string; confirmedAt: Date }>;
}

/**
 * Mock / Development Adapter for Egyptian e-payment gateways (e-Finance, Fawry, Paymob).
 * Provides clean interface and simulated development handoff.
 */
export class MockPaymentAdapter implements IPaymentAdapter {
  private transactions: Map<string, { amount: number; status: 'pending' | 'completed' | 'failed'; transactionId: string }> = new Map();

  async createPaymentIntent(requestId: string, amount: number, currency = 'EGP'): Promise<PaymentIntentResult> {
    const paymentIntentId = `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    this.transactions.set(paymentIntentId, {
      amount,
      status: 'pending',
      transactionId: `TXN-${Date.now()}`,
    });

    return {
      paymentIntentId,
      checkoutUrl: `/company/checkout/${paymentIntentId}`,
      amount,
      currency,
      provider: 'Sadat E-Payment Gateway (Simulated Adapter)',
      status: 'pending',
    };
  }

  async verifyPaymentWebhook(payload: any, _signature: string): Promise<{ verified: boolean; transactionId: string; status: 'completed' | 'failed' }> {
    // In development mode, verify structure
    const txn = this.transactions.get(payload.paymentIntentId);
    if (!txn) {
      return { verified: false, transactionId: '', status: 'failed' };
    }
    txn.status = 'completed';
    return { verified: true, transactionId: txn.transactionId, status: 'completed' };
  }

  async simulateDirectConfirmation(paymentIntentId: string): Promise<{ success: boolean; transactionId: string; confirmedAt: Date }> {
    const txn = this.transactions.get(paymentIntentId);
    const transactionId = txn?.transactionId || `TXN-${Date.now()}`;
    if (txn) {
      txn.status = 'completed';
    }
    return {
      success: true,
      transactionId,
      confirmedAt: new Date(),
    };
  }
}
