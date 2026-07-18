/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Smartphone, Shield, Wifi, Battery, AlertCircle, CheckCircle, Lock, RefreshCw } from "lucide-react";
import { PaymentStatus, PaymentDetails } from "../types";

interface PhoneSimulatorProps {
  status: PaymentStatus;
  paymentDetails: PaymentDetails;
  txId: string | null;
  onEnterPin: (pin: string) => void;
  onCancel: () => void;
  mode: 'simulator' | 'daraja';
}

export default function PhoneSimulator({
  status,
  paymentDetails,
  txId,
  onEnterPin,
  onCancel,
  mode,
}: PhoneSimulatorProps) {
  const [pin, setPin] = useState("");
  const [showNotification, setShowNotification] = useState(false);
  const [time, setTime] = useState("");

  // Update clock time on mock phone
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = String(now.getMinutes()).padStart(2, "0");
      const ampm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      setTime(`${hours}:${minutes} ${ampm}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // Control notification or view state transitions
  useEffect(() => {
    if (status === PaymentStatus.PENDING || status === PaymentStatus.SENT) {
      const timer = setTimeout(() => {
        setShowNotification(true);
      }, 800);
      return () => clearTimeout(timer);
    } else {
      setShowNotification(false);
      setPin("");
    }
  }, [status]);

  const handleKeyPress = (num: string) => {
    if (pin.length < 6) {
      setPin((prev) => prev + num);
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSendPin = () => {
    if (pin.length >= 4) {
      onEnterPin(pin);
    }
  };

  const isPendingState = status === PaymentStatus.PENDING || status === PaymentStatus.SENT || status === PaymentStatus.VERIFYING;

  return (
    <div className="flex flex-col items-center gap-4" id="visual-phone-simulator">
      {/* Simulator Device Shell */}
      <div className="relative w-[285px] h-[580px] rounded-[42px] bg-[#0a0a0a] border-[9px] border-[#161616] shadow-2xl shadow-black/90 overflow-hidden ring-1 ring-[#222222]/80 select-none">
        
        {/* Phone Speaker Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-[#0a0a0a] rounded-b-2xl z-40 flex items-center justify-center">
          <div className="w-12 h-1 bg-[#222222] rounded-full mb-1"></div>
        </div>

        {/* Status Bar */}
        <div className="absolute top-6 left-0 right-0 px-6 h-6 flex items-center justify-between text-[11px] font-bold text-slate-500 z-30">
          <span className="font-mono text-[10px] tracking-tight">{time || "12:00 PM"}</span>
          <div className="flex items-center gap-1.5 text-[10px]">
            <Wifi className="w-3 h-3 text-slate-500" />
            <span className="font-bold tracking-tighter text-slate-500">
              Safaricom
            </span>
            <Battery className="w-3.5 h-3.5 fill-current text-slate-500" />
          </div>
        </div>

        {/* Screen Background Paper */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#111111] via-[#0c0c0c] to-[#0a0a0a] z-10 flex flex-col pt-12 pb-4 px-4 overflow-hidden">
          
          <div className="flex-1 flex flex-col justify-between py-6">
            {/* Phone Lock Screen Header */}
            <div className="text-center mt-6">
              <span className="text-[10px] text-slate-600 uppercase tracking-widest font-extrabold block mb-1">M-Pesa SIM Portal</span>
              <h5 className="text-white font-display text-lg font-bold">LNM Online</h5>
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mx-auto mt-2 animate-ping"></div>
            </div>

            {/* Empty Lockscreen State / Custom illustration */}
            {!isPendingState && status !== PaymentStatus.SUCCESS && status !== PaymentStatus.FAILED && (
              <div className="my-auto flex flex-col items-center text-center px-4 animate-fadeIn">
                <Smartphone className="w-14 h-14 text-slate-850 mb-3" />
                <span className="text-xs font-bold text-slate-500 mb-1">Device Offline / Standby</span>
                <p className="text-[10px] text-slate-600 leading-normal max-w-[180px]">
                  Send an STK Push from the main console to awaken the Safaricom M-Pesa client.
                </p>
              </div>
            )}

            {/* Real-time Visual Success / Failure Indicator on Phone */}
            {status === PaymentStatus.SUCCESS && (
              <div className="my-auto flex flex-col items-center text-center px-4 animate-fadeIn">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3">
                  <CheckCircle className="w-7 h-7" />
                </div>
                <span className="text-xs font-bold text-emerald-400 mb-1">KSh {paymentDetails.amount.toFixed(2)} Received</span>
                <span className="text-[10px] text-slate-500 block font-mono uppercase tracking-widest font-bold mb-3">M-PESA TRANSACTION</span>
                <div className="bg-[#161616] border border-[#222222] rounded-xl p-3 w-full text-left space-y-1 text-[9px] text-slate-400 leading-normal">
                  <div><strong>Ref:</strong> {paymentDetails.reference}</div>
                  <div><strong>Account:</strong> PaySwift Portal</div>
                  <div><strong>Service:</strong> {paymentDetails.service}</div>
                </div>
              </div>
            )}

            {status === PaymentStatus.FAILED && (
              <div className="my-auto flex flex-col items-center text-center px-4 animate-fadeIn">
                <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-3">
                  <AlertCircle className="w-7 h-7" />
                </div>
                <span className="text-xs font-bold text-red-400 mb-1">Transaction Failed</span>
                <span className="text-[10px] text-slate-500 block mb-2 leading-tight">PIN validation or prompt rejected</span>
              </div>
            )}

            {/* Simulated Notification Toast Pop-Down */}
            {showNotification && (
              <div className="absolute top-14 left-3 right-3 bg-[#111111]/95 border border-[#222222] p-3.5 rounded-2xl flex items-start gap-2.5 shadow-xl shadow-black/50 z-40 animate-slideDown">
                <div className="w-8 h-8 rounded-lg bg-[#38b000] flex items-center justify-center font-black text-sm text-white shrink-0">
                  M
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="text-[11px] font-extrabold text-[#38b000] uppercase tracking-wide">M-PESA Notification</span>
                    <span className="text-[9px] text-slate-500 font-semibold">now</span>
                  </div>
                  <p className="text-[10px] text-slate-300 font-medium leading-normal">
                    Enter M-Pesa PIN for KSh {paymentDetails.amount.toFixed(2)} to PaySwift checkout portal.
                  </p>
                </div>
              </div>
            )}

            {/* M-Pesa SIM PIN Dialog Backdrop (The SIM ToolKit Modal overlay!) */}
            {isPendingState && showNotification && (
              <div className="absolute inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="w-full bg-[#111111] border border-emerald-950/20 rounded-2xl overflow-hidden shadow-2xl animate-scaleUp flex flex-col">
                  {/* Toolkit Header */}
                  <div className="bg-[#161616] px-4 py-2.5 flex items-center gap-2 border-b border-emerald-950/10">
                    <div className="w-5 h-5 rounded bg-[#38b000] flex items-center justify-center font-bold text-[10px] text-white">
                      M
                    </div>
                    <span className="text-xs font-extrabold text-[#38b000] tracking-wide uppercase">M-PESA Toolkit</span>
                  </div>

                  {/* Toolkit Dialog Body */}
                  {mode === 'daraja' ? (
                    <div className="p-4 space-y-4">
                      <div className="text-center space-y-2">
                        <span className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest block animate-pulse">Real STK Push Sent!</span>
                        <p className="text-[11px] text-slate-200 leading-relaxed font-semibold">
                          A real M-Pesa STK Push has been dispatched to your physical phone handset.
                        </p>
                        <p className="text-[10px] text-slate-400 leading-normal">
                          Please unlock your handset and enter your M-Pesa PIN there. The system will automatically detect when the payment clears.
                        </p>
                      </div>

                      <div className="bg-[#0c0c0c] border border-[#222222] p-3.5 rounded-xl flex items-center justify-center gap-2">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></div>
                        <span className="text-[10px] text-slate-300 font-mono">Awaiting callback from Safaricom...</span>
                      </div>

                      <div className="pt-2 border-t border-[#222222]">
                        <p className="text-[9px] text-slate-500 text-center leading-normal mb-2">
                          Want to simulate PIN entry or force complete this transaction instead?
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            // Let them bypass by calling the onEnterPin with dummy PIN
                            onEnterPin("1234");
                          }}
                          className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/25 font-bold py-2 rounded-xl text-[10px] transition-all"
                        >
                          Simulate PIN Entry On-Screen (Bypass)
                        </button>
                      </div>

                      {/* Cancel Dialog Button */}
                      <button
                        type="button"
                        onClick={onCancel}
                        className="w-full text-center text-[11px] text-red-400 hover:text-red-300 font-bold py-1 transition-colors"
                      >
                        Cancel Transaction
                      </button>
                    </div>
                  ) : (
                    <div className="p-4 space-y-4">
                      {status === PaymentStatus.VERIFYING ? (
                        <div className="text-center py-6 space-y-4 animate-fadeIn">
                          <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary mx-auto">
                            <RefreshCw className="w-6 h-6 animate-spin" />
                          </div>
                          <div className="space-y-1">
                            <span className="text-[10px] text-primary font-extrabold uppercase tracking-widest block animate-pulse">Verifying PIN...</span>
                            <p className="text-[10px] text-slate-400 leading-normal">
                              Safaricom is processing your transaction secure handshake. Please wait...
                            </p>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="text-center space-y-1">
                            <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest block">Lipa Na M-Pesa Online</span>
                            <p className="text-[11px] text-slate-200 leading-relaxed font-semibold">
                              Pay KSh {paymentDetails.amount.toFixed(2)} to PaySwift. Reference: {paymentDetails.reference}.
                            </p>
                          </div>

                          {/* Secret/Hidden PIN Field */}
                          <div className="bg-[#0a0a0a] border border-[#222222] rounded-xl py-2.5 px-4 text-center">
                            <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Enter Secret PIN</div>
                            <div className="text-xl font-black font-mono tracking-[8px] text-[#10b981] min-h-[28px]">
                              {pin ? "●".repeat(pin.length) : <span className="text-slate-700 text-xs font-normal tracking-normal animate-pulse">awaiting PIN...</span>}
                            </div>
                          </div>

                          {/* Numeric Keyboard Pad */}
                          <div className="grid grid-cols-3 gap-2">
                            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => handleKeyPress(num)}
                                className="bg-[#161616] hover:bg-[#222222] text-slate-200 active:scale-95 font-bold py-2 rounded-xl text-sm border border-[#222222]/20 transition-colors"
                              >
                                {num}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={handleDelete}
                              className="bg-red-950/20 hover:bg-red-900/15 border border-red-950/30 text-red-400 font-bold py-2 rounded-xl text-xs transition-colors"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => handleKeyPress("0")}
                              className="bg-[#161616] hover:bg-[#222222] text-slate-200 font-bold py-2 rounded-xl text-sm border border-[#222222]/20 transition-colors"
                            >
                              0
                            </button>
                            <button
                              type="button"
                              onClick={handleSendPin}
                              disabled={pin.length < 4}
                              className={`font-bold py-2 rounded-xl text-xs transition-colors ${
                                pin.length >= 4
                                  ? "bg-[#38b000] hover:bg-[#2e8f00] text-[#0a0a0a] font-black"
                                  : "bg-[#1f2520] text-slate-500 cursor-not-allowed"
                              }`}
                            >
                              Send
                            </button>
                          </div>

                          {/* Cancel Dialog Button */}
                          <button
                            type="button"
                            onClick={onCancel}
                            className="w-full text-center text-[11px] text-red-400 hover:text-red-300 font-bold py-1 transition-colors"
                          >
                            Cancel STK Push
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Simulator Caption */}
      <div className="text-center max-w-[285px]">
        <div className="inline-flex items-center gap-1 bg-[#111111] border border-[#222222] px-2.5 py-1 rounded-full text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1.5">
          <Shield className="w-3.5 h-3.5 text-primary" /> Handset Emulator
        </div>
        <p className="text-[10px] text-slate-500 leading-normal">
          Simulate standard customer M-Pesa STK prompt locally by tapping numbers and hitting "Send".
        </p>
      </div>
    </div>
  );
}
