/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { CreditCard, Edit3, Check, RefreshCw, HelpCircle, Lock } from "lucide-react";
import { PaymentDetails } from "../types";

interface PaymentSummaryProps {
  paymentDetails: PaymentDetails;
  setPaymentDetails: React.Dispatch<React.SetStateAction<PaymentDetails>>;
  isPending: boolean;
}

export default function PaymentSummary({ paymentDetails, setPaymentDetails, isPending }: PaymentSummaryProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempAmount, setTempAmount] = useState(String(paymentDetails.amount));
  const [tempService, setTempService] = useState(paymentDetails.service);
  const [tempRef, setTempRef] = useState(paymentDetails.reference);

  const handleSave = () => {
    let amt = Number(tempAmount);
    if (isNaN(amt) || amt <= 0) {
      amt = 1.00;
    }
    setPaymentDetails({
      ...paymentDetails,
      amount: Number(amt.toFixed(2)),
      service: tempService || "Premium Access",
      reference: tempRef || `ORD-${Date.now().toString().slice(-6)}`,
    });
    setIsEditing(false);
  };

  const handleRandomizeRef = () => {
    const rand = "ORD-" + Math.floor(100000 + Math.random() * 900000);
    setTempRef(rand);
  };

  return (
    <div className="flex flex-col gap-6" id="payment-summary-panel">
      <div>
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-white mb-2 leading-tight">
          Complete Your <span className="text-primary bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Payment</span>
        </h2>
        <p className="text-slate-400 text-sm leading-relaxed">
          You are about to make a secure payment using M-Pesa STK Push. Enter your active safaricom line to begin.
        </p>
      </div>

      {/* Main Payment Details Box */}
      <div className="bg-[#111111] border border-[#222222] rounded-3xl p-6 relative overflow-hidden shadow-xl shadow-black/40">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -z-10"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-accent/5 rounded-full blur-2xl -z-10"></div>

        <div className="flex items-center justify-between border-b border-[#222222] pb-4 mb-4">
          <div className="flex items-center gap-2.5 text-slate-300 font-bold text-sm">
            <CreditCard className="w-4 h-4 text-primary" />
            Payment Summary
          </div>
          {!isPending && (
            <button
              onClick={() => {
                if (isEditing) {
                  handleSave();
                } else {
                  setTempAmount(String(paymentDetails.amount));
                  setTempService(paymentDetails.service);
                  setTempRef(paymentDetails.reference);
                  setIsEditing(true);
                }
              }}
              className="text-[11px] text-primary hover:text-accent font-semibold flex items-center gap-1 bg-[#1a1a1a] border border-[#222222] hover:bg-[#222222] px-2.5 py-1 rounded-lg transition-colors"
            >
              {isEditing ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Save Changes
                </>
              ) : (
                <>
                  <Edit3 className="w-3.5 h-3.5" /> Modify Order
                </>
              )}
            </button>
          )}
        </div>

        {isEditing ? (
          /* Editable Form */
          <div className="space-y-4 text-sm animate-fadeIn">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Service / Item Name</label>
              <input
                type="text"
                value={tempService}
                onChange={(e) => setTempService(e.target.value)}
                className="w-full bg-[#0c0c0c] border border-[#222222] focus:border-primary/80 focus:ring-1 focus:ring-primary outline-none px-3 py-1.5 rounded-lg text-white font-medium"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Amount (KSh)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={tempAmount}
                  onChange={(e) => setTempAmount(e.target.value)}
                  className="w-full bg-[#0c0c0c] border border-[#222222] focus:border-primary/80 focus:ring-1 focus:ring-primary outline-none px-3 py-1.5 rounded-lg text-white font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Account Reference</label>
                <div className="relative">
                  <input
                    type="text"
                    value={tempRef}
                    onChange={(e) => setTempRef(e.target.value)}
                    className="w-full bg-[#0c0c0c] border border-[#222222] focus:border-primary/80 focus:ring-1 focus:ring-primary outline-none pl-3 pr-8 py-1.5 rounded-lg text-white font-medium"
                  />
                  <button
                    type="button"
                    onClick={handleRandomizeRef}
                    title="Generate random reference"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    <RefreshCw className="w-3.5 h-3.5 animate-hover-spin" />
                  </button>
                </div>
              </div>
            </div>
            <button
              onClick={handleSave}
              className="w-full mt-2 bg-primary hover:bg-accent text-[#0a0a0a] font-bold py-1.5 rounded-lg text-xs transition-colors shadow-lg shadow-primary/10"
            >
              Apply Changes
            </button>
          </div>
        ) : (
          /* Plain Visual Summary */
          <div className="space-y-4 text-sm font-sans">
            <div className="flex justify-between items-center py-0.5">
              <span className="text-slate-400 font-medium">Service / Product</span>
              <span className="text-slate-100 font-semibold">{paymentDetails.service}</span>
            </div>
            <div className="flex justify-between items-center py-0.5">
              <span className="text-slate-400 font-medium">Account Reference</span>
              <span className="text-slate-100 font-mono text-xs font-semibold tracking-wide bg-[#0c0c0c] border border-[#222222] px-2 py-0.5 rounded">
                {paymentDetails.reference}
              </span>
            </div>
            <div className="flex justify-between items-center py-0.5">
              <span className="text-slate-400 font-medium">Currency</span>
              <span className="text-slate-100 font-semibold">Kenyan Shilling (KES)</span>
            </div>

            <div className="border-t border-dashed border-[#222222] my-4 pt-4 flex justify-between items-end">
              <div>
                <span className="text-slate-500 font-bold text-xs uppercase tracking-wider block">Total Amount</span>
                <span className="text-[10px] text-slate-600 font-semibold block">VAT and fees included</span>
              </div>
              <span className="text-2xl font-extrabold tracking-tight text-primary font-mono leading-none">
                KSh {paymentDetails.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Trust and Safety Badges */}
      <div className="bg-[#111111]/40 border border-[#222222] p-4 rounded-xl flex items-start gap-3">
        <div className="p-2 bg-primary/10 text-primary rounded-lg shrink-0 mt-0.5">
          <Lock className="w-4 h-4" />
        </div>
        <div>
          <span className="font-semibold text-xs text-slate-200 block mb-1">Safaricom Secure Sandbox</span>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            All transaction credentials and API communications are handled securely server-side. No API keys are ever stored or exposed inside the client browser.
          </p>
        </div>
      </div>
    </div>
  );
}

