/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import Header from "./components/Header";
import PaymentSummary from "./components/PaymentSummary";
import PaymentForm from "./components/PaymentForm";
import PhoneSimulator from "./components/PhoneSimulator";
import DeveloperSettings from "./components/DeveloperSettings";
import TransactionHistory from "./components/TransactionHistory";
import { PaymentStatus, PaymentDetails, MpesaCredentials, TransactionRecord } from "./types";
import { Settings } from "lucide-react";

export default function App() {
  // 1. Core integration states
  const [mode, setMode] = useState<'simulator' | 'daraja'>('simulator');
  const [isDarajaConfigured, setIsDarajaConfigured] = useState(false);
  const [appUrl, setAppUrl] = useState("http://localhost:3000");

  // 2. Main checkout payment details
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails>({
    amount: 130.00, // Adjusted default to 130 KSh which is roughly $1 USD
    service: "Premium Access",
    reference: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
    phone: "",
    countryCode: "254",
    method: "mpesa",
  });

  // 3. API interaction/simulation states
  const [currentTxId, setCurrentTxId] = useState<string | null>(null);
  const [status, setStatus] = useState<PaymentStatus>(PaymentStatus.IDLE);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);
  const [mpesaReceipt, setMpesaReceipt] = useState<string | undefined>(undefined);

  // 4. Ledger states (historical transaction logs)
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);

  // 5. Safaricom Sandbox Credentials (persisted in localStorage for convenience)
  const [credentials, setCredentials] = useState<MpesaCredentials>(() => {
    const saved = localStorage.getItem("mpesa_sandbox_credentials");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return {
      consumerKey: "",
      consumerSecret: "",
      passkey: "",
      shortcode: "174379",
      initiatorName: "",
      environment: "sandbox",
    };
  });

  // Persist credentials when edited
  const handleUpdateCredentials = (newCreds: MpesaCredentials) => {
    setCredentials(newCreds);
    localStorage.setItem("mpesa_sandbox_credentials", JSON.stringify(newCreds));
  };

  // Sync / fetch backend config on startup
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch("/api/config");
        if (res.ok) {
          const data = await res.json();
          setIsDarajaConfigured(data.hasEnvConfig);
          setAppUrl(data.appUrl);
          
          // Suggest Daraja if environment keys configured
          if (data.hasEnvConfig) {
            setMode('daraja');
          }
        }
      } catch (err) {
        console.error("Failed to connect to backend api config:", err);
      }
    };
    fetchConfig();
    fetchTransactions();
  }, []);

  // Fetch complete transactional audit log
  const fetchTransactions = async () => {
    try {
      const res = await fetch("/api/transactions");
      if (res.ok) {
        const data = await res.json() as TransactionRecord[];
        setTransactions(data);
      }
    } catch (err) {
      console.error("Failed to fetch historical transactions:", err);
    }
  };

  // Initiates M-Pesa STK Push via backend API
  const handleInitiateSTK = async (phoneNumber: string) => {
    setStatus(PaymentStatus.PENDING);
    setErrorMessage(undefined);
    setMpesaReceipt(undefined);

    try {
      const payload = {
        phone: phoneNumber,
        amount: paymentDetails.amount,
        reference: paymentDetails.reference,
        service: paymentDetails.service,
        mode: mode,
        credentials: mode === "daraja" && credentials.consumerKey ? credentials : null,
      };

      const res = await fetch("/api/stkpush", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to trigger STK Push");
      }

      setCurrentTxId(data.txId);
      setStatus(PaymentStatus.SENT);
      fetchTransactions(); // Pull logs
    } catch (err: any) {
      setStatus(PaymentStatus.FAILED);
      setErrorMessage(err.message || "Something went wrong. Please check connection and credentials.");
      fetchTransactions();
    }
  };

  // Enters pin (on-screen smartphone interaction)
  const handleSimulatorEnterPin = async (pin: string) => {
    if (!currentTxId) return;
    setStatus(PaymentStatus.VERIFYING);

    try {
      const res = await fetch("/api/simulator/enter-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txId: currentTxId, pin }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Simulation failure");
      }

      setStatus(PaymentStatus.SUCCESS);
      setMpesaReceipt(data.tx?.mpesaReceipt);
      fetchTransactions();
    } catch (err: any) {
      setStatus(PaymentStatus.FAILED);
      setErrorMessage(err.message);
      fetchTransactions();
    }
  };

  // Cancels simulator workflow on mobile mockup
  const handleSimulatorCancel = async () => {
    if (!currentTxId) return;
    setStatus(PaymentStatus.VERIFYING);

    try {
      await fetch("/api/simulator/enter-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txId: currentTxId, cancel: true }),
      });
      setStatus(PaymentStatus.FAILED);
      setErrorMessage("Transaction cancelled by user on mobile handset");
      fetchTransactions();
    } catch (err) {
      setStatus(PaymentStatus.FAILED);
      fetchTransactions();
    }
  };

  // Reset payment state machine for subsequent testing
  const handleReset = () => {
    setStatus(PaymentStatus.IDLE);
    setCurrentTxId(null);
    setMpesaReceipt(undefined);
    setErrorMessage(undefined);
    setPaymentDetails((prev) => ({
      ...prev,
      reference: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
    }));
  };

  // Poll transaction status from backend (especially important for Live Daraja callbacks)
  useEffect(() => {
    let pollInterval: NodeJS.Timeout;

    if (currentTxId && (status === PaymentStatus.SENT || status === PaymentStatus.VERIFYING)) {
      pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`/api/transactions/${currentTxId}`);
          if (res.ok) {
            const tx = await res.json() as TransactionRecord;
            if (tx.status === "success") {
              setStatus(PaymentStatus.SUCCESS);
              setMpesaReceipt(tx.mpesaReceipt);
              clearInterval(pollInterval);
              fetchTransactions();
            } else if (tx.status === "failed") {
              setStatus(PaymentStatus.FAILED);
              setErrorMessage(tx.errorMessage || "Transaction rejected.");
              clearInterval(pollInterval);
              fetchTransactions();
            }
          }
        } catch (e) {
          // Silent catch
        }
      }, 2000);
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [currentTxId, status]);

  const clearTransactions = async () => {
    setTransactions([]);
  };

  const isPendingState = status === PaymentStatus.PENDING || status === PaymentStatus.SENT || status === PaymentStatus.VERIFYING;

  return (
    <div className="min-h-screen flex flex-col bg-dark text-slate-100" id="payswift-app-container">
      {/* Top Header Section */}
      <Header
        mode={mode}
        setMode={setMode}
        isDarajaConfigured={isDarajaConfigured || !!credentials.consumerKey}
      />

      {/* Main App Canvas */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-12">
        
        {/* Dynamic Warning Alert if Live Sandbox lacks env keys */}
        {mode === 'daraja' && !isDarajaConfigured && !credentials.consumerKey && (
          <div className="bg-amber-950/20 border border-amber-900/60 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-300 animate-fadeIn">
            <div className="flex items-start sm:items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0 mt-1.5 sm:mt-0 animate-ping"></span>
              <div className="text-xs font-semibold leading-relaxed">
                <strong>Sandbox Credentials Missing:</strong> Real API sandbox requires custom credentials. Configure keys in the <strong>Developer Portal</strong> below, or switch back to the <strong>On-Screen Simulator</strong> for instantaneous testing.
              </div>
            </div>
            <button
              onClick={() => setMode('simulator')}
              className="text-xs font-bold text-dark bg-amber-400 hover:bg-amber-300 px-3.5 py-1.5 rounded-lg shrink-0"
            >
              Enable Simulator
            </button>
          </div>
        )}

        {/* Primary Checkout Dashboard Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Complete payment summary (4cols) */}
          <section className="lg:col-span-5 xl:col-span-4" aria-label="Order summary">
            <PaymentSummary
              paymentDetails={paymentDetails}
              setPaymentDetails={setPaymentDetails}
              isPending={isPendingState}
            />
          </section>

          {/* Right Column: Checkout Input & Handset Simulator (8cols) */}
          <section className="lg:col-span-7 xl:col-span-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch" aria-label="Payment action">
            
            {/* Interactive Numeric/Tab Form Input */}
            <div className="md:col-span-7 flex flex-col">
              <PaymentForm
                paymentDetails={paymentDetails}
                setPaymentDetails={setPaymentDetails}
                onInitiatePush={handleInitiateSTK}
                status={status}
                errorMessage={errorMessage}
                onReset={handleReset}
                mpesaReceipt={mpesaReceipt}
              />
            </div>

            {/* Simulated Handset Overlay Mockup */}
            <div className="md:col-span-5 flex justify-center items-center">
              <PhoneSimulator
                status={status}
                paymentDetails={paymentDetails}
                txId={currentTxId}
                onEnterPin={handleSimulatorEnterPin}
                onCancel={handleSimulatorCancel}
                mode={mode}
              />
            </div>

          </section>

        </div>

        {/* Divider Grid decoration */}
        <div className="border-t border-slate-800/50 my-4"></div>

        {/* Section: Transaction ledger table logs */}
        <section aria-label="Transaction history list">
          <TransactionHistory transactions={transactions} />
        </section>

        {/* Section: Sandbox settings config and test triggers */}
        <section aria-label="Developer settings sandbox and tools">
          <div className="border-t border-slate-800/50 pt-8">
            <div className="flex items-center gap-2 mb-6">
              <div className="p-2 bg-slate-900 rounded-xl border border-slate-800/80 text-primary">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-white">Safaricom Daraja Developer Portal</h3>
                <p className="text-slate-400 text-xs mt-0.5">Configure live and sandbox credentials, test with curl commands, and simulate callback webhooks.</p>
              </div>
            </div>
            
            <DeveloperSettings
              credentials={credentials}
              setCredentials={handleUpdateCredentials}
              transactions={transactions}
              clearTransactions={clearTransactions}
              appUrl={appUrl}
            />
          </div>
        </section>

      </main>

      {/* footer section */}
      <footer className="border-t border-slate-850 bg-slate-950 py-6 text-center text-xs text-slate-500 font-medium">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>&copy; {new Date().getFullYear()} PaySwift Gateways. All Rights Reserved.</span>
          <div className="flex items-center gap-4 text-[11px]">
            <a href="https://developer.safaricom.co.ke" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">Daraja Docs</a>
            <span>&bull;</span>
            <span className="text-emerald-500 flex items-center gap-1 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              All Systems Operational
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
