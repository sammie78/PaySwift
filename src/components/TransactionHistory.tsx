/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Search, Smartphone, AlertCircle } from "lucide-react";
import { TransactionRecord } from "../types";

interface TransactionHistoryProps {
  transactions: TransactionRecord[];
}

export default function TransactionHistory({ transactions }: TransactionHistoryProps) {
  const [searchQuery, setSearchQuery] = useState("");

  // Filter transactions based on reference, phone, or receipt codes
  const filteredTransactions = transactions.filter((tx) => {
    const query = searchQuery.toLowerCase();
    const identifier = tx.phone || "";
    const receipt = tx.mpesaReceipt || "";
    
    return (
      tx.reference.toLowerCase().includes(query) ||
      identifier.toLowerCase().includes(query) ||
      receipt.toLowerCase().includes(query) ||
      tx.service.toLowerCase().includes(query) ||
      tx.method.toLowerCase().includes(query)
    );
  });

  const formatDisplayPhone = (raw?: string) => {
    if (!raw) return "—";
    if (raw.startsWith("254") && raw.length === 12) {
      return `+254 ${raw.slice(3, 6)} ${raw.slice(6, 9)} ${raw.slice(9)}`;
    }
    return raw;
  };

  return (
    <div className="bg-[#0c0c0c] border border-[#222222] rounded-2xl p-6 shadow-2xl" id="checkout-history-table">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[#222222] pb-6 mb-6">
        <div>
          <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
            Settled Transactions
          </h3>
          <p className="text-slate-400 text-xs mt-1">
            Real-time auditable ledger of all processed M-Pesa STK payments in this gateway session.
          </p>
        </div>

        {/* Real-time Ledger Search Field */}
        <div className="relative w-full md:w-72">
          <input
            type="text"
            placeholder="Search reference, receipt, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#050505] border border-[#222222] focus:border-primary/80 focus:ring-1 focus:ring-primary outline-none pl-9 pr-4 py-2 rounded-xl text-xs text-white placeholder-slate-600 transition-all"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="text-center py-12">
          <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-widest block mb-1">Ledger Empty</span>
          <p className="text-[11px] text-slate-500 leading-normal max-w-xs mx-auto">
            No settled transactions have been recorded in the current session. Submit an STK push payment or API request to populate the ledger.
          </p>
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="text-center py-12">
          <AlertCircle className="w-8 h-8 text-slate-600 mx-auto mb-2" />
          <p className="text-[11px] text-slate-500 leading-normal">
            No transactions match search criteria &quot;{searchQuery}&quot;.
          </p>
        </div>
      ) : (
        /* Transaction Ledger Table List */
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[750px]">
            <thead>
              <tr className="border-b border-[#222222] text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Gateway</th>
                <th className="py-3 px-4">Account Reference</th>
                <th className="py-3 px-4">Customer ID</th>
                <th className="py-3 px-4">Receipt Number</th>
                <th className="py-3 px-4">Value</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222222] text-xs text-slate-300">
              {filteredTransactions.map((tx) => {
                return (
                  <tr key={tx.id} className="hover:bg-[#111111]/40 transition-colors group">
                    {/* Timestamp */}
                    <td className="py-4 px-4 text-slate-400 font-mono text-[11px]">
                      {new Date(tx.timestamp).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>

                    {/* Gateway Method Badge */}
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded bg-[#38b000]/10 border border-[#38b000]/20 flex items-center justify-center text-[#38b000]">
                          <Smartphone className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] uppercase font-extrabold tracking-wide text-slate-400 leading-none">
                            {tx.method}
                          </span>
                          {tx.mode === "simulator" ? (
                            <span className="text-[9px] text-slate-600 font-bold uppercase mt-0.5">Simulator</span>
                          ) : (
                            <span className={`text-[9px] font-bold uppercase mt-0.5 ${tx.environment === "production" ? "text-amber-500" : "text-slate-500"}`}>
                              {tx.environment || "sandbox"}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Reference & Service details */}
                    <td className="py-4 px-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-white group-hover:text-primary transition-colors">
                          {tx.reference}
                        </span>
                        <span className="text-[10px] text-slate-500 font-semibold">{tx.service}</span>
                      </div>
                    </td>

                    {/* Customer Account Line/Email */}
                    <td className="py-4 px-4 font-mono font-medium text-slate-300 text-[11px]">
                      <span className="text-slate-300">{formatDisplayPhone(tx.phone)}</span>
                    </td>

                    {/* Receipt Code (Mpesa) */}
                    <td className="py-4 px-4">
                      {tx.mpesaReceipt ? (
                        <span className="font-mono font-bold text-emerald-400 tracking-wide uppercase bg-emerald-500/10 border border-emerald-500/15 px-2 py-0.5 rounded text-[11px]">
                          {tx.mpesaReceipt}
                        </span>
                      ) : (
                        <span className="text-slate-600 font-medium font-mono text-[11px]">AWAITING_PIN</span>
                      )}
                    </td>

                    {/* Paid Value */}
                    <td className="py-4 px-4 font-mono font-bold text-slate-100 text-[11px]">
                      <span>KSh {tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </td>

                    {/* Visual Status Tag */}
                    <td className="py-4 px-4 text-right">
                      <div className="flex justify-end">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border ${
                          tx.status === "success"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : tx.status === "failed"
                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                            : "bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse"
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            tx.status === "success"
                              ? "bg-emerald-400"
                              : tx.status === "failed"
                              ? "bg-red-400"
                              : "bg-amber-400"
                          }`}></span>
                          {tx.status}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
