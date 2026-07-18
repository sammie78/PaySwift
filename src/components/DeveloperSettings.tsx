/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  Database,
  Key,
  Eye,
  EyeOff,
  Code,
  Terminal,
  Trash2,
  ShieldCheck,
  Play,
  HelpCircle,
  Activity,
  Globe,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Send,
  Radio,
  Info,
  Lock,
  ExternalLink,
} from "lucide-react";
import { MpesaCredentials, TransactionRecord } from "../types";

interface DeveloperSettingsProps {
  credentials: MpesaCredentials;
  setCredentials: (creds: MpesaCredentials) => void;
  transactions: TransactionRecord[];
  clearTransactions: () => void;
  appUrl: string;
}

type PortalTab = "sandbox" | "live" | "webhooks";

export default function DeveloperSettings({
  credentials,
  setCredentials,
  transactions,
  clearTransactions,
  appUrl,
}: DeveloperSettingsProps) {
  // Active developer portal tab
  const [activeTab, setActiveTab] = useState<PortalTab>("sandbox");

  // Credentials inputs
  const [consumerKey, setConsumerKey] = useState(credentials.consumerKey || "");
  const [consumerSecret, setConsumerSecret] = useState(credentials.consumerSecret || "");
  const [passkey, setPasskey] = useState(credentials.passkey || "");
  const [shortcode, setShortcode] = useState(credentials.shortcode || "174379");
  const [mpesaEnvironment, setMpesaEnvironment] = useState<'sandbox' | 'production'>(credentials.environment || "sandbox");

  // Webhook Simulator States
  const [selectedTxId, setSelectedTxId] = useState<string>("");
  const [simulatedResult, setSimulatedResult] = useState<'success' | 'failed' | 'cancelled'>('success');
  const [simulatingWebhook, setSimulatingWebhook] = useState(false);
  const [webhookResponse, setWebhookResponse] = useState<string | null>(null);

  // Visibility & Success helpers
  const [showSecret, setShowSecret] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  // Sync inputs with parental changes
  useEffect(() => {
    setConsumerKey(credentials.consumerKey || "");
    setConsumerSecret(credentials.consumerSecret || "");
    setPasskey(credentials.passkey || "");
    setShortcode(credentials.shortcode || "174379");
    setMpesaEnvironment(credentials.environment || "sandbox");
  }, [credentials]);

  // Handle keys update
  const handleMpesaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCredentials({
      ...credentials,
      consumerKey: consumerKey.trim(),
      consumerSecret: consumerSecret.trim(),
      passkey: passkey.trim(),
      shortcode: shortcode.trim(),
      environment: mpesaEnvironment,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  // Pre-select first pending transaction for webhook simulation
  const pendingTxs = transactions.filter(t => t.status === 'pending');
  useEffect(() => {
    if (pendingTxs.length > 0 && !selectedTxId) {
      setSelectedTxId(pendingTxs[0].id);
    }
  }, [transactions, selectedTxId]);

  // Send Simulated Webhook Post to /api/mpesa/callback
  const handleSimulateWebhook = async () => {
    if (!selectedTxId) return;
    const targetTx = transactions.find(t => t.id === selectedTxId);
    if (!targetTx) return;

    setSimulatingWebhook(true);
    setWebhookResponse(null);

    // Create a mockup MerchantRequestID or use the one assigned
    const merchantId = targetTx.mpesaReceipt || `sim_${Math.random().toString(36).substring(7)}`;

    let payload: any = {
      Body: {
        stkCallback: {
          MerchantRequestID: merchantId,
          CheckoutRequestID: `ws_CO_${Math.floor(100000 + Math.random() * 900000)}`,
          ResultCode: simulatedResult === 'success' ? 0 : simulatedResult === 'cancelled' ? 1032 : 1,
          ResultDesc: simulatedResult === 'success' 
            ? "The service request is processed successfully." 
            : simulatedResult === 'cancelled' 
              ? "Request cancelled by user." 
              : "The initiator has insufficient funds to complete the transaction.",
        }
      }
    };

    if (simulatedResult === 'success') {
      const generatedReceipt = `QG${Math.floor(10 + Math.random() * 89)}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${Math.floor(10 + Math.random() * 89)}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${Math.floor(100 + Math.random() * 899)}`;
      payload.Body.stkCallback.CallbackMetadata = {
        Item: [
          { Name: "Amount", Value: targetTx.amount },
          { Name: "MpesaReceiptNumber", Value: generatedReceipt },
          { Name: "Balance", Value: 0.0 },
          { Name: "TransactionDate", Value: Number(new Date().toISOString().replace(/[-T:.Z]/g, "").slice(0, 14)) },
          { Name: "PhoneNumber", Value: 254700000000 }
        ]
      };
    }

    try {
      // First ensure the server is mapping this transaction to the MerchantRequestID we are callback-ing
      // If it doesn't have mpesaReceipt, let's keep it aligned
      if (!targetTx.mpesaReceipt) {
        targetTx.mpesaReceipt = merchantId;
      }

      const res = await fetch("/api/mpesa/callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      setWebhookResponse(text);
      
      // Clear selection if processed successfully
      setTimeout(() => {
        setSelectedTxId("");
      }, 3000);
    } catch (err: any) {
      setWebhookResponse(`Simulation request failed: ${err.message}`);
    } finally {
      setSimulatingWebhook(false);
    }
  };

  // Sample Terminal curl snippets
  const curlSnippetMpesa = `curl -X POST "${appUrl}/api/stkpush" \\
  -H "Content-Type: application/json" \\
  -d '{
    "phone": "254700000000",
    "amount": 130,
    "reference": "DEMO-STK",
    "service": "Access-Pass",
    "mode": "daraja"
  }'`;

  return (
    <div className="space-y-6" id="developer-portal-container">
      {/* 1. Portal Navigation Tabs */}
      <div className="flex border-b border-[#222222] gap-1 p-1 bg-[#090909] rounded-2xl max-w-xl mx-auto">
        <button
          onClick={() => setActiveTab("sandbox")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
            activeTab === "sandbox"
              ? "bg-primary text-[#0a0a0a] shadow-lg shadow-primary/15"
              : "text-slate-400 hover:text-slate-200 hover:bg-[#121212]"
          }`}
        >
          <Database className="w-4 h-4" />
          Sandbox Env
        </button>
        <button
          onClick={() => setActiveTab("live")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
            activeTab === "live"
              ? "bg-primary text-[#0a0a0a] shadow-lg shadow-primary/15"
              : "text-slate-400 hover:text-slate-200 hover:bg-[#121212]"
          }`}
        >
          <Radio className="w-4 h-4" />
          Live Production
        </button>
        <button
          onClick={() => setActiveTab("webhooks")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
            activeTab === "webhooks"
              ? "bg-primary text-[#0a0a0a] shadow-lg shadow-primary/15"
              : "text-slate-400 hover:text-slate-200 hover:bg-[#121212]"
          }`}
        >
          <Globe className="w-4 h-4" />
          Callbacks & Webhooks
        </button>
      </div>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* TAB 1: SANDBOX ENVIRONMENT */}
        {activeTab === "sandbox" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fadeIn">
            {/* Keys Form (7 cols) */}
            <div className="md:col-span-7 bg-[#0c0c0c] border border-[#222222] rounded-2xl p-6 shadow-2xl space-y-4">
              <form onSubmit={handleMpesaSubmit} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Key className="w-5 h-5 text-primary" />
                    <h4 className="text-white font-display font-bold">Sandbox API Credentials</h4>
                  </div>
                  <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border bg-slate-500/10 text-slate-400 border-slate-500/20">
                    Safaricom Sandbox
                  </span>
                </div>

                <p className="text-slate-400 text-xs leading-relaxed">
                  Provide custom sandbox developer keys from your Safaricom Daraja Developer Account to run real API handshakes in standard sandbox environment.
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Sandbox Consumer Key</label>
                    <input
                      type="text"
                      placeholder="Sandbox Consumer Key"
                      value={consumerKey}
                      onChange={(e) => setConsumerKey(e.target.value)}
                      className="w-full bg-[#050505] border border-[#222222] focus:border-primary/80 focus:ring-1 focus:ring-primary outline-none px-3.5 py-2.5 rounded-xl text-xs text-white font-mono placeholder-slate-700 transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Sandbox Consumer Secret</label>
                    <div className="relative">
                      <input
                        type={showSecret ? "text" : "password"}
                        placeholder="Sandbox Consumer Secret"
                        value={consumerSecret}
                        onChange={(e) => setConsumerSecret(e.target.value)}
                        className="w-full bg-[#050505] border border-[#222222] focus:border-primary/80 focus:ring-1 focus:ring-primary outline-none pl-3.5 pr-10 py-2.5 rounded-xl text-xs text-white font-mono placeholder-slate-700 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecret(!showSecret)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                      >
                        {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">LNM Passkey</label>
                    <input
                      type="text"
                      placeholder="LNM Passkey (optional)"
                      value={passkey}
                      onChange={(e) => setPasskey(e.target.value)}
                      className="w-full bg-[#050505] border border-[#222222] focus:border-primary/80 focus:ring-1 focus:ring-primary outline-none px-3.5 py-2.5 rounded-xl text-xs text-white font-mono placeholder-slate-700 transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Shortcode</label>
                    <input
                      type="text"
                      placeholder="174379 (Default)"
                      value={shortcode}
                      onChange={(e) => setShortcode(e.target.value)}
                      className="w-full bg-[#050505] border border-[#222222] focus:border-primary/80 focus:ring-1 focus:ring-primary outline-none px-3.5 py-2.5 rounded-xl text-xs text-white font-mono placeholder-slate-700 transition-all"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#222222] pt-4">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    {saveSuccess ? (
                      <span className="text-emerald-400 flex items-center gap-1 font-extrabold animate-pulse">
                        <ShieldCheck className="w-3.5 h-3.5" /> Credentials Saved!
                      </span>
                    ) : (
                      "Stored in local browser"
                    )}
                  </span>
                  <button
                    type="submit"
                    className="bg-primary hover:bg-accent text-dark font-black px-4 py-2 rounded-xl text-xs transition-colors shadow-lg shadow-primary/10 cursor-pointer"
                  >
                    Save Sandbox Keys
                  </button>
                </div>
              </form>
            </div>

            {/* Quick Tips (5 cols) */}
            <div className="md:col-span-5 bg-[#0c0c0c]/40 border border-[#222222] rounded-2xl p-6 shadow-xl flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Info className="w-5 h-5 text-primary" />
                  <h4 className="text-white font-display font-bold">Sandbox Tips</h4>
                </div>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Safaricom provides a complete, isolated online sandbox to test checkouts before proceeding to launch.
                </p>
                <div className="space-y-3.5">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</span>
                    <span className="text-[11px] text-slate-300 leading-normal">Use the standard Safaricom test shortcode <code className="text-primary font-mono text-[10px] bg-[#0c0c0c] px-1 py-0.5 rounded">174379</code>.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</span>
                    <span className="text-[11px] text-slate-300 leading-normal">Ensure your simulated phone starts with <strong className="text-white font-semibold">254</strong> (Kenya Country Code).</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">3</span>
                    <span className="text-[11px] text-slate-300 leading-normal">Credentials configured here reside purely in your active local storage session for privacy.</span>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-[#222222]/60 mt-4">
                <a
                  href="https://developer.safaricom.co.ke/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:text-accent font-bold py-2 bg-primary/5 rounded-xl border border-primary/10 hover:border-primary/25 transition-all text-center"
                >
                  Safaricom Developer Portal <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE PRODUCTION PORTAL */}
        {activeTab === "live" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fadeIn">
            {/* Production Credentials Form (7 cols) */}
            <div className="md:col-span-7 bg-[#0c0c0c] border border-[#222222] rounded-2xl p-6 shadow-2xl space-y-4">
              <form onSubmit={handleMpesaSubmit} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Radio className="w-5 h-5 text-accent animate-pulse" />
                    <h4 className="text-white font-display font-bold">Go Live (Production) Gateway</h4>
                  </div>
                  <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border bg-amber-500/10 text-amber-400 border-amber-500/20">
                    Production (KES)
                  </span>
                </div>

                <p className="text-slate-400 text-xs leading-relaxed">
                  Connect PaySwift to Safaricom's real production servers. This routes real payment requests to users' handsets and debits real funds.
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Production Consumer Key</label>
                    <input
                      type="text"
                      placeholder="Production Consumer Key (from Daraja App)"
                      value={consumerKey}
                      onChange={(e) => setConsumerKey(e.target.value)}
                      className="w-full bg-[#050505] border border-[#222222] focus:border-accent/80 focus:ring-1 focus:ring-accent outline-none px-3.5 py-2.5 rounded-xl text-xs text-white font-mono placeholder-slate-700 transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Production Consumer Secret</label>
                    <div className="relative">
                      <input
                        type={showSecret ? "text" : "password"}
                        placeholder="Production Consumer Secret"
                        value={consumerSecret}
                        onChange={(e) => setConsumerSecret(e.target.value)}
                        className="w-full bg-[#050505] border border-[#222222] focus:border-accent/80 focus:ring-1 focus:ring-accent outline-none pl-3.5 pr-10 py-2.5 rounded-xl text-xs text-white font-mono placeholder-slate-700 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecret(!showSecret)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                      >
                        {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Production LNM Passkey</label>
                    <input
                      type="text"
                      placeholder="Production Passkey"
                      value={passkey}
                      onChange={(e) => setPasskey(e.target.value)}
                      className="w-full bg-[#050505] border border-[#222222] focus:border-accent/80 focus:ring-1 focus:ring-accent outline-none px-3.5 py-2.5 rounded-xl text-xs text-white font-mono placeholder-slate-700 transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Paybill / Till Shortcode</label>
                    <input
                      type="text"
                      placeholder="e.g. 400222 (Shortcode)"
                      value={shortcode}
                      onChange={(e) => setShortcode(e.target.value)}
                      className="w-full bg-[#050505] border border-[#222222] focus:border-accent/80 focus:ring-1 focus:ring-accent outline-none px-3.5 py-2.5 rounded-xl text-xs text-white font-mono placeholder-slate-700 transition-all"
                    />
                  </div>
                </div>

                <div className="bg-amber-950/20 border border-amber-900/40 p-3 rounded-xl flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-amber-300 leading-normal">
                    <strong>Warning:</strong> Production keys should be treated with utmost security. Never commit production keys to git repositories or expose them to the client browser.
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[#222222] pt-4">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Active Mode:</span>
                    <select
                      value={mpesaEnvironment}
                      onChange={(e) => setMpesaEnvironment(e.target.value as 'sandbox' | 'production')}
                      className="bg-[#111111] border border-[#222222] rounded px-2 py-0.5 text-[10px] text-white font-bold cursor-pointer"
                    >
                      <option value="sandbox">Sandbox</option>
                      <option value="production">Production (Live)</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="bg-accent hover:bg-primary text-dark font-black px-4 py-2 rounded-xl text-xs transition-colors shadow-lg shadow-accent/15 cursor-pointer"
                  >
                    Set Production Keys
                  </button>
                </div>
              </form>
            </div>

            {/* Go Live Checklist (5 cols) */}
            <div className="md:col-span-5 bg-[#0c0c0c]/40 border border-[#222222] rounded-2xl p-6 shadow-xl flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-accent" />
                  <h4 className="text-white font-display font-bold">Go-Live Checklist</h4>
                </div>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Ready to deploy to real production? Complete Safaricom's official checklist to receive live keys:
                </p>
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">✓</span>
                    <div>
                      <span className="text-[11px] text-slate-200 font-bold block">Business Paybill or Till</span>
                      <span className="text-[10px] text-slate-400 leading-normal block">Acquire an active M-Pesa business shortcode.</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">✓</span>
                    <div>
                      <span className="text-[11px] text-slate-200 font-bold block">Submit Portal Application</span>
                      <span className="text-[10px] text-slate-400 leading-normal block">Request "Go Live" in Daraja and upload business documents.</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">✓</span>
                    <div>
                      <span className="text-[11px] text-slate-200 font-bold block">HTTPS Webhooks Link</span>
                      <span className="text-[10px] text-slate-400 leading-normal block">Provide a public HTTPS SSL callback URL (Port 443 only).</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-[#222222]/60 mt-4">
                <a
                  href="https://developer.safaricom.co.ke/docs#go-live-requirements"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-1.5 text-xs text-accent hover:text-primary font-bold py-2 bg-accent/5 rounded-xl border border-accent/10 hover:border-accent/25 transition-all text-center"
                >
                  Go Live Docs Guide <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CALLBACKS & WEBHOOKS MANAGER */}
        {activeTab === "webhooks" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 animate-fadeIn">
            {/* Guide & Details (6 cols) */}
            <div className="md:col-span-6 bg-[#0c0c0c] border border-[#222222] rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-primary" />
                <h4 className="text-white font-display font-bold">Callback Handshakes (Webhooks)</h4>
              </div>
              
              <p className="text-slate-400 text-xs leading-relaxed">
                M-Pesa payment validation is asynchronous. After a user enters their PIN on their phone handset, Safaricom sends a highly secure HTTPS POST request containing transaction success, failure, or cancellation to your Callback URL.
              </p>

              <div className="bg-[#050505] border border-[#222222] p-4 rounded-xl space-y-2">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Your PaySwift Webhook Endpoint</span>
                <code className="text-xs text-primary font-mono block break-all">{appUrl}/api/mpesa/callback</code>
                <div className="flex items-center gap-2 pt-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  <span className="text-[9px] text-slate-400 font-semibold font-mono">Accepting POST Webhook Handshakes</span>
                </div>
              </div>

              <div className="space-y-3 pt-2 text-xs">
                <div className="flex items-start gap-2 text-slate-300">
                  <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong>Port Restriction:</strong> Safaricom only dispatches callbacks to standard SSL port <strong className="text-white font-semibold">443 (HTTPS)</strong>. Non-standard ports (e.g. 3000, 8080) are automatically rejected.
                  </div>
                </div>
                <div className="flex items-start gap-2 text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>Automatic Database Sync:</strong> PaySwift automatically parses metadata such as amount, date, and receipt number to mark the local ledger successful.
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Callback Webhook Simulator (6 cols) */}
            <div className="md:col-span-6 bg-[#0c0c0c] border border-[#222222] rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-2">
                <Send className="w-5 h-5 text-primary" />
                <h4 className="text-white font-display font-bold">Live Webhook Simulator</h4>
              </div>

              <p className="text-slate-400 text-xs leading-relaxed">
                Simulate a real Safaricom Daraja server callback dispatching directly to your backend endpoint to test checkout validation flows.
              </p>

              {pendingTxs.length === 0 ? (
                <div className="bg-slate-950 border border-dashed border-slate-800 rounded-xl p-6 text-center">
                  <HelpCircle className="w-8 h-8 text-slate-600 mx-auto mb-2 animate-bounce" />
                  <span className="text-xs font-bold text-slate-400 block">No Pending Transactions</span>
                  <p className="text-[10px] text-slate-600 mt-1">
                    Trigger a standard checkout using Real Daraja Sandbox mode first to populate transactions waiting for a PIN verification handshake.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Select transaction */}
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Select Pending Handshake</label>
                    <select
                      value={selectedTxId}
                      onChange={(e) => setSelectedTxId(e.target.value)}
                      className="w-full bg-[#050505] border border-[#222222] focus:border-primary/80 focus:ring-1 focus:ring-primary outline-none px-3 py-2.5 rounded-xl text-xs text-white transition-all cursor-pointer"
                    >
                      {pendingTxs.map(tx => (
                        <option key={tx.id} value={tx.id}>
                          KES {tx.amount.toFixed(2)} - {tx.reference} ({tx.service.substring(0, 15)}...)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Pick result */}
                  <div>
                    <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Simulated Safaricom Result</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setSimulatedResult('success')}
                        className={`text-[10px] font-bold py-2 rounded-xl transition-all border ${
                          simulatedResult === 'success'
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 font-extrabold"
                            : "bg-[#050505] text-slate-500 border-slate-900 hover:text-slate-300"
                        }`}
                      >
                        Success (0)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSimulatedResult('cancelled')}
                        className={`text-[10px] font-bold py-2 rounded-xl transition-all border ${
                          simulatedResult === 'cancelled'
                            ? "bg-red-500/10 text-red-400 border-red-500/30 font-extrabold"
                            : "bg-[#050505] text-slate-500 border-slate-900 hover:text-slate-300"
                        }`}
                      >
                        Cancelled (1032)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSimulatedResult('failed')}
                        className={`text-[10px] font-bold py-2 rounded-xl transition-all border ${
                          simulatedResult === 'failed'
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/30 font-extrabold"
                            : "bg-[#050505] text-slate-500 border-slate-900 hover:text-slate-300"
                        }`}
                      >
                        No Funds (1)
                      </button>
                    </div>
                  </div>

                  {/* Action dispatch button */}
                  <button
                    type="button"
                    onClick={handleSimulateWebhook}
                    disabled={simulatingWebhook || !selectedTxId}
                    className="w-full bg-primary hover:bg-accent text-dark font-black py-2.5 rounded-xl text-xs transition-all shadow-md shadow-primary/10 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    {simulatingWebhook ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Dispatching Webhook...
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" /> Dispatch Simulated Webhook
                      </>
                    )}
                  </button>

                  {/* Server response */}
                  {webhookResponse && (
                    <div className="bg-slate-950 border border-[#222222] p-3 rounded-xl animate-fadeIn space-y-1">
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Server Webhook Reply</span>
                      <pre className="text-[10px] font-mono text-emerald-400 block whitespace-pre-wrap leading-relaxed">{webhookResponse}</pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Curl Integration Playground (Common segment for rapid reference) */}
        <div className="bg-[#0c0c0c] border border-[#222222] rounded-2xl p-6 shadow-2xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Code className="w-5 h-5 text-primary" />
              <h4 className="text-white font-display font-bold">API Integration curl Playground</h4>
            </div>
            <button
              onClick={() => copyToClipboard(curlSnippetMpesa, "curl_mpesa")}
              className="text-[10px] text-slate-400 hover:text-slate-200 flex items-center gap-1 bg-[#161616] px-2.5 py-1.5 rounded-lg border border-[#222222] transition-colors cursor-pointer"
            >
              {copied === "curl_mpesa" ? "Copied curl!" : "Copy curl command"}
            </button>
          </div>

          <p className="text-slate-400 text-xs mb-4 leading-relaxed">
            Integrate the PaySwift gateway into any client application or billing daemon using standard REST. Trigger checkout push notifications:
          </p>

          <div className="space-y-1.5">
            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">REST push request endpoint</span>
            <div className="bg-[#050505] rounded-xl p-3.5 font-mono text-[10px] text-slate-300 overflow-x-auto border border-[#222222] leading-relaxed max-h-[140px] scrollbar-thin">
              <pre>{curlSnippetMpesa}</pre>
            </div>
          </div>
        </div>

        {/* 5. Live API Diagnostic Terminal */}
        <div className="bg-[#0c0c0c] border border-[#222222] rounded-2xl p-6 shadow-2xl">
          <div className="flex items-center justify-between gap-4 mb-4 border-b border-[#222222] pb-4">
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-primary animate-pulse" />
              <h4 className="text-white font-display font-bold">Live API Diagnostic Terminal</h4>
            </div>
            {transactions.length > 0 && (
              <button
                onClick={clearTransactions}
                className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1 hover:bg-red-950/20 px-2.5 py-1 rounded-lg transition-colors border border-transparent hover:border-red-900/40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear Logs
              </button>
            )}
          </div>

          {transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-10 h-10 rounded-full bg-slate-900/50 border border-slate-800/80 flex items-center justify-center text-slate-500 mb-2">
                <Terminal className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-400">Terminal Offline</span>
              <p className="text-[10px] text-slate-600 max-w-xs mt-1">
                Trigger STK push checkouts from on-screen smartphone simulator or direct API to display incoming JSON requests, callback streams, and handshake diagnostics.
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {transactions.map((tx) => (
                <div key={tx.id} className="bg-[#050505] rounded-xl p-4 border border-[#222222] space-y-2 text-[11px] font-mono animate-fadeIn">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#222222]/50 pb-2">
                    <span className="text-slate-400 font-bold">
                      [REQ] {new Date(tx.timestamp).toLocaleTimeString()} - Tx: {tx.id}
                    </span>
                    <span className={`text-[10px] uppercase font-bold tracking-wider ${
                      tx.status === "success" ? "text-emerald-400" : tx.status === "failed" ? "text-red-400" : "text-amber-400 animate-pulse"
                    }`}>
                      {tx.status}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-slate-300">
                    <div><strong>Method:</strong> <span className="uppercase">{tx.method}</span></div>
                    <div><strong>Amount:</strong> KSh {tx.amount.toFixed(2)}</div>
                    <div><strong>Reference:</strong> {tx.reference}</div>
                    <div><strong>Service:</strong> {tx.service}</div>
                    <div><strong>Line Target:</strong> {tx.phone || "N/A"}</div>
                    <div><strong>Handshake Receipt:</strong> {tx.mpesaReceipt || (tx.status === "pending" ? "AWAITING_PIN" : "N/A")}</div>
                  </div>
                  {tx.errorMessage && (
                    <div className="bg-red-950/10 border border-red-950/20 text-red-400 p-2.5 rounded-lg text-[10px] leading-relaxed mt-2">
                      <strong>Diagnostics Report:</strong> {tx.errorMessage}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
