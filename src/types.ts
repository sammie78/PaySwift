/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum PaymentStatus {
  IDLE = 'idle',
  PENDING = 'pending',
  SENT = 'sent',
  VERIFYING = 'verifying',
  SUCCESS = 'success',
  FAILED = 'failed',
}

export type PaymentMethod = 'mpesa';

export interface PaymentDetails {
  amount: number;
  service: string;
  reference: string;
  phone: string;
  countryCode: string;
  method: PaymentMethod;
}

export interface MpesaCredentials {
  consumerKey: string;
  consumerSecret: string;
  passkey: string;
  shortcode: string;
  initiatorName: string;
  environment: 'sandbox' | 'production';
}

export interface TransactionRecord {
  id: string;
  phone?: string;
  amount: number;
  service: string;
  reference: string;
  method: PaymentMethod;
  mpesaReceipt?: string;
  status: 'success' | 'failed' | 'pending';
  timestamp: string;
  mode: 'simulator' | 'daraja';
  errorMessage?: string;
  environment?: 'sandbox' | 'production';
}

