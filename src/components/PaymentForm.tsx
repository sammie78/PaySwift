/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Smartphone, ArrowRight, Info, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { PaymentStatus, PaymentDetails } from "../types";

interface PaymentFormProps {
  paymentDetails: PaymentDetails;
  setPaymentDetails: React.Dispatch<React.SetStateAction<PaymentDetails>>;
  onInitiatePush: (phoneNumber: string) => void;
  status: PaymentStatus;
  errorMessage?: string;
  onReset: () => void;
  mpesaReceipt?: string;
}

export default function PaymentForm({
  paymentDetails,
  setPaymentDetails,
  onInitiatePush,
  status,
  errorMessage,
  onReset,
  mpesaReceipt
}: PaymentFormProps) {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneError, setPhoneError] = useState("");

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, ""); // Keep digits only
    setPhoneNumber(val);
    setPhoneError("");
  };

  const handleMpesaSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Basic Kenyan phone validation
    let cleaned = phoneNumber;
    if (cleaned.startsWith("254") && cleaned.length === 12) {
      cleaned = cleaned.substring(3);
    } else if (cleaned.startsWith("0")) {
      cleaned = cleaned.substring(1);
    }

    if (cleaned.length !== 9 || (!cleaned.startsWith("7") && !cleaned.startsWith("1"))) {
      setPhoneError("Please enter a valid Safaricom phone number (e.g. 708 374 149)");
      return;
    }

    const fullPhone = "254" + cleaned;
    setPaymentDetails((prev) => ({ ...prev, phone: fullPhone }));
    onInitiatePush(fullPhone);
  };

  // Format phone number for readability: 708 374 149
  const formatDisplayPhone = (raw: string) => {
    if (raw.length === 9) {
      return `${raw.slice(0, 3)} ${raw.slice(3, 6)} ${raw.slice(6)}`;
    }
    return raw;
  };

  const isIdle = status === PaymentStatus.IDLE;
  const isPending = status === PaymentStatus.PENDING || status === PaymentStatus.SENT || status === PaymentStatus.VERIFYING;
  const isSuccess = status === PaymentStatus.SUCCESS;
  const isFailed = status === PaymentStatus.FAILED;

  return (
    <div className="bg-[#111111] border border-[#222222] rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-2xl shadow-black/40" id="payment-gateway-form">
      {/* Background Glow */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/10 rounded-full blur-3xl -z-10"></div>

      {/* Gateway Card Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#222222] pb-6 mb-6">
        <div>
          <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
            M-Pesa STK Push
          </h3>
          <p className="text-slate-400 text-xs mt-1">
            Enter your Safaricom mobile number below to trigger the prompt on your handset.
          </p>
        </div>

        {/* Brand Indicator */}
        <div className="bg-[#0c0c0c] border border-[#222222] rounded-xl px-3.5 py-1.5 flex items-center gap-2 self-stretch sm:self-auto justify-center select-none shrink-0">
          <div className="flex flex-col text-right">
            <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-widest leading-none">Powered by</span>
            <span className="text-[14px] font-display font-extrabold text-[#38b000] tracking-tighter mt-0.5 leading-none">
              M-<span className="text-[#ff0000]">Pesa</span>
            </span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#38b000] flex items-center justify-center font-black text-[15px] text-white">
            M
          </div>
        </div>
      </div>

      {/* IDLE VIEW FOR M-PESA */}
      {isIdle && (
        <form onSubmit={handleMpesaSubmit} className="space-y-6 animate-fadeIn">
          <div>
            <label className="block text-slate-400 font-bold text-xs uppercase tracking-wider mb-2.5">
              Safaricom Mobile Number
            </label>
            <div className={`flex items-center bg-[#0c0c0c] border rounded-2xl overflow-hidden transition-all duration-300 ${phoneError ? 'border-red-500/80 focus-within:ring-1 focus-within:ring-red-500' : 'border-[#222222] focus-within:border-primary focus-within:ring-1 focus-within:ring-primary'}`}>
              <div className="bg-[#161616] border-r border-[#222222] px-4 py-3.5 flex items-center gap-1.5 shrink-0">
                <span className="text-sm font-bold text-slate-300">254</span>
                <span className="text-[10px] text-slate-500 font-bold">&#9662;</span>
              </div>
              <div className="flex-1 relative">
                <input
                  type="text"
                  maxLength={11}
                  placeholder="708 374 149"
                  value={phoneNumber}
                  onChange={handlePhoneChange}
                  className="w-full bg-transparent border-none outline-none px-4 py-3.5 text-white font-semibold font-mono text-base placeholder-slate-700 focus:ring-0"
                />
                <Smartphone className="absolute right-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
              </div>
            </div>
            {phoneError ? (
              <span className="text-red-400 text-xs font-semibold mt-2 block flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> {phoneError}
              </span>
            ) : (
              <span className="text-slate-500 text-[11px] mt-2 block font-medium">
                Enter the active Safaricom SIM card number registered in your name
              </span>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-primary hover:bg-accent text-[#0a0a0a] font-bold py-4 px-6 rounded-2xl flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-primary/25 cursor-pointer hover:scale-[1.01] hover:shadow-accent/30 active:scale-95 group font-display text-base font-black"
          >
            <Smartphone className="w-5 h-5 text-[#0a0a0a] shrink-0 font-black" />
            <span>Send STK Push</span>
            <ArrowRight className="w-4.5 h-4.5 transition-transform group-hover:translate-x-1" />
          </button>

          <div className="bg-blue-950/10 border border-blue-900/30 p-4 rounded-2xl flex items-start gap-3 text-blue-400">
            <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed font-medium">
              You will receive an instant push notification on your handset. Confirm the payment details and input your secret <strong className="text-white">M-Pesa PIN</strong> to complete this request.
            </div>
          </div>
        </form>
      )}

      {/* CHECKOUT PENDING RENDER */}
      {isPending && (
        <div className="flex flex-col items-center justify-center py-8 text-center animate-fadeIn">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary mb-4">
            <RefreshCw className={`w-8 h-8 ${status === PaymentStatus.VERIFYING ? "animate-[spin_1s_linear_infinite]" : "animate-spin"}`} />
            <div className={`absolute inset-0 rounded-full border-2 border-primary/20 ${status === PaymentStatus.VERIFYING ? "border-t-accent animate-[ping_1.5s_cubic-bezier(0,0,0.2,1)_infinite]" : "border-t-primary animate-ping"}`}></div>
          </div>
          <h4 className="text-white font-bold text-lg mb-2">
            {status === PaymentStatus.VERIFYING ? (
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent flex items-center gap-2 justify-center">
                Verifying Transaction
              </span>
            ) : (
              "STK Push Triggered"
            )}
          </h4>
          <p className="text-slate-400 text-xs max-w-sm mb-6 leading-relaxed">
            {status === PaymentStatus.VERIFYING ? (
              <span>Your PIN has been received. Safaricom's <strong className="text-white font-semibold">Daraja API</strong> is currently validating your payment credentials and balance.</span>
            ) : (
              <span>A secure prompt has been sent to <strong className="text-slate-200">254 {formatDisplayPhone(paymentDetails.phone.slice(3))}</strong>. Enter your M-Pesa PIN on your phone handset.</span>
            )}
          </p>

          <div className="bg-[#0c0c0c] border border-[#222222] rounded-2xl p-4 w-full text-left space-y-2.5 max-w-md">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">Checkout Status</span>
              {status === PaymentStatus.VERIFYING ? (
                <span className="text-primary font-bold uppercase tracking-wider flex items-center gap-1.5 bg-primary/5 border border-primary/20 px-2.5 py-1 rounded-lg animate-pulse">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                  </span>
                  Verifying PIN & Funds
                </span>
              ) : (
                <span className="text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1 animate-pulse bg-amber-500/5 border border-amber-500/20 px-2.5 py-1 rounded-lg">
                  <span className="inline-block w-2 h-2 rounded-full bg-amber-400"></span>
                  Awaiting Authorization
                </span>
              )}
            </div>
            <div className="flex justify-between items-center text-xs border-t border-[#222222] pt-2.5">
              <span className="text-slate-400 font-medium">Checkout Amount</span>
              <span className="text-white font-mono font-bold">
                KSh {paymentDetails.amount.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* CHECKOUT SUCCESS RENDER */}
      {isSuccess && (
        <div className="flex flex-col items-center justify-center py-8 text-center animate-fadeIn">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/5">
            <CheckCircle className="w-10 h-10" />
          </div>
          <h4 className="text-emerald-400 font-display text-xl font-bold mb-2">Payment Completed Successfully</h4>
          <p className="text-slate-400 text-xs max-w-md mb-6 leading-relaxed">
            The payment has been processed and credited. Safaricom has sent a confirmation SMS to your device.
          </p>

          <div className="bg-[#0c0c0c] border border-[#222222] rounded-2xl p-5 w-full text-left space-y-3.5 max-w-md">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400 font-medium">
                M-Pesa Receipt Code
              </span>
              <span className="text-emerald-400 font-mono font-extrabold text-xs tracking-wider uppercase bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded">
                {mpesaReceipt || "QE21TR45X1"}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs border-t border-[#222222] pt-3">
              <span className="text-slate-400 font-medium">Amount Paid</span>
              <span className="text-white font-mono font-bold text-sm">
                KSh {paymentDetails.amount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs border-t border-[#222222] pt-3">
              <span className="text-slate-400 font-medium">Order Reference</span>
              <span className="text-white font-mono font-medium">{paymentDetails.reference}</span>
            </div>
          </div>

          <button
            onClick={onReset}
            className="mt-6 text-xs text-primary hover:text-accent font-bold bg-[#1a1a1a] border border-[#222222] hover:bg-[#222222] px-5 py-2.5 rounded-xl transition-all shadow-md cursor-pointer"
          >
            Trigger New Payment
          </button>
        </div>
      )}

      {/* CHECKOUT FAILED RENDER */}
      {isFailed && (
        <div className="flex flex-col items-center justify-center py-8 text-center animate-fadeIn">
          <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-4 shadow-lg shadow-red-500/5">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h4 className="text-red-400 font-bold text-lg mb-2">Payment Request Failed</h4>
          <p className="text-slate-400 text-xs max-w-sm mb-6 leading-relaxed">
            {errorMessage || "The transaction request was cancelled, timed out or rejected."}
          </p>

          <button
            onClick={onReset}
            className="w-full max-w-xs bg-[#1a1a1a] hover:bg-[#222222] border border-[#222222] text-slate-200 font-bold py-3 px-6 rounded-2xl text-xs transition-all shadow-md cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Checkout Steps Indicator Progress Bar */}
      <div className="border-t border-[#222222] mt-8 pt-8">
        <div className="flex items-center justify-between max-w-sm mx-auto relative px-4" id="stepper-progress">
          {/* Progress Connecting Line */}
          <div className="absolute top-4 left-6 right-6 h-0.5 bg-[#222222] -z-10">
            <div
              className="h-full bg-primary transition-all duration-500"
              style={{
                width: isSuccess ? "100%" : isPending ? "50%" : "0%"
              }}
            ></div>
          </div>

          {/* Step 1: Initialize Payment */}
          <div className="flex flex-col items-center gap-2">
            <div className={`w-8.5 h-8.5 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 select-none ${isIdle ? 'bg-primary text-[#0a0a0a] font-black' : 'bg-primary/25 text-primary border border-primary/40'}`}>
              1
            </div>
            <span className={`text-[10px] font-bold tracking-wider uppercase ${isIdle ? 'text-primary' : 'text-slate-400'}`}>
              Configure
            </span>
          </div>

          {/* Step 2: Verify Payment */}
          <div className="flex flex-col items-center gap-2">
            <div className={`w-8.5 h-8.5 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 select-none ${isPending ? 'bg-primary text-[#0a0a0a] font-black shadow-lg shadow-primary/20' : isSuccess ? 'bg-primary/25 text-primary border border-primary/40' : 'bg-[#0c0c0c] text-slate-500 border border-[#222222]'}`}>
              {status === PaymentStatus.VERIFYING ? (
                <RefreshCw className="w-4 h-4 animate-spin text-[#0a0a0a]" />
              ) : (
                "2"
              )}
            </div>
            <span className={`text-[10px] font-bold tracking-wider uppercase transition-all duration-300 ${isPending ? 'text-primary' : 'text-slate-500'} ${status === PaymentStatus.VERIFYING ? 'animate-pulse' : ''}`}>
              {status === PaymentStatus.VERIFYING ? "Verifying..." : "Authorize"}
            </span>
          </div>

          {/* Step 3: Payment Complete */}
          <div className="flex flex-col items-center gap-2">
            <div className={`w-8.5 h-8.5 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 select-none ${isSuccess ? 'bg-primary text-[#0a0a0a] font-black shadow-lg shadow-primary/20' : 'bg-[#0c0c0c] text-slate-500 border border-[#222222]'}`}>
              3
            </div>
            <span className={`text-[10px] font-bold tracking-wider uppercase ${isSuccess ? 'text-primary' : 'text-slate-500'}`}>
              Complete
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
