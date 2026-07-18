/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

const PORT = 3000;

// Memory storage for transactions (cleared on restart, persistent in localStorage on client side as fallback)
interface Transaction {
  id: string;
  phone?: string;
  amount: number;
  service: string;
  reference: string;
  method: 'mpesa';
  status: 'pending' | 'success' | 'failed';
  mpesaReceipt?: string;
  timestamp: string;
  mode: 'simulator' | 'daraja';
  errorMessage?: string;
  environment?: 'sandbox' | 'production';
}

const transactions: Transaction[] = [];

// Helper to format timestamps for Safaricom Daraja (YYYYMMDDHHmmss)
function getMpesaTimestamp(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

// 1. Get Daraja API Access Token
async function getDarajaToken(consumerKey: string, consumerSecret: string, environment: string = "sandbox"): Promise<string> {
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
  const baseUrl = environment === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";
  const response = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    method: "GET",
    headers: {
      Authorization: `Basic ${auth}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Failed to generate token: ${errText}`);
  }

  const data = await response.json() as { access_token: string };
  return data.access_token;
}

// Check if Daraja or PayPal keys are configured in local environment
app.get("/api/config", (req, res) => {
  const isMpesaConfigured = !!(
    process.env.MPESA_CONSUMER_KEY &&
    process.env.MPESA_CONSUMER_SECRET &&
    process.env.MPESA_PASSKEY &&
    process.env.MPESA_SHORTCODE
  );
  const isPaypalConfigured = !!(
    process.env.PAYPAL_CLIENT_ID &&
    process.env.PAYPAL_CLIENT_SECRET
  );
  res.json({
    hasEnvConfig: isMpesaConfigured,
    hasPaypalConfig: isPaypalConfigured,
    appUrl: process.env.APP_URL || `http://localhost:${PORT}`
  });
});

// List all transactions
app.get("/api/transactions", (req, res) => {
  res.json(transactions);
});

// Get transaction status
app.get("/api/transactions/:id", (req, res) => {
  const tx = transactions.find((t) => t.id === req.params.id);
  if (!tx) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }
  res.json(tx);
});

// Initiate STK Push
app.post("/api/stkpush", async (req, res) => {
  const { phone, amount, reference, service, mode, credentials } = req.body;

  // Clean the phone number (strip whitespace, plus sign)
  let cleanPhone = String(phone).replace(/\s+/g, "").replace(/\+/g, "");
  // Ensure it starts with 254
  if (cleanPhone.startsWith("0")) {
    cleanPhone = "254" + cleanPhone.substring(1);
  } else if (!cleanPhone.startsWith("254") && cleanPhone.length === 9) {
    cleanPhone = "254" + cleanPhone;
  }

  const txId = "TX" + Math.floor(100000 + Math.random() * 900000);
  const newTx: Transaction = {
    id: txId,
    phone: cleanPhone,
    amount: Number(amount) || 1,
    service: service || "Premium Access",
    reference: reference || `ORD-${Date.now().toString().slice(-6)}`,
    method: "mpesa",
    status: "pending",
    timestamp: new Date().toISOString(),
    mode: mode || "simulator",
  };

  transactions.unshift(newTx);

  if (mode === "daraja") {
    // Determine which credentials to use (custom from frontend or environment variables)
    const consumerKey = credentials?.consumerKey || process.env.MPESA_CONSUMER_KEY;
    const consumerSecret = credentials?.consumerSecret || process.env.MPESA_CONSUMER_SECRET;
    const passkey = credentials?.passkey || process.env.MPESA_PASSKEY;
    const shortcode = credentials?.shortcode || process.env.MPESA_SHORTCODE || "174379";
    const environment = credentials?.environment || process.env.MPESA_ENVIRONMENT || "sandbox";

    newTx.environment = environment;

    if (!consumerKey || !consumerSecret || !passkey || !shortcode) {
      newTx.status = "failed";
      newTx.errorMessage = "M-Pesa credentials not configured. Please supply them in environment or sandbox settings.";
      res.status(400).json({ error: newTx.errorMessage, txId });
      return;
    }

    try {
      // 1. Get Access Token
      const accessToken = await getDarajaToken(consumerKey, consumerSecret, environment);

      // 2. Prepare STK Push body
      const timestamp = getMpesaTimestamp();
      const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
      const protocol = req.headers["x-forwarded-proto"] || req.protocol || "https";
      const host = req.get("host");
      const requestAppUrl = `${protocol}://${host}`;
      const appUrl = process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL" ? process.env.APP_URL : requestAppUrl;
      const callbackUrl = `${appUrl}/api/mpesa/callback`;

      const stkBody = {
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: Math.round(newTx.amount),
        PartyA: cleanPhone,
        PartyB: shortcode,
        PhoneNumber: cleanPhone,
        CallBackURL: callbackUrl,
        AccountReference: newTx.reference.slice(0, 12),
        TransactionDesc: newTx.service.slice(0, 20),
      };

      console.log(`Sending Lipa Na M-Pesa STK Push (${environment}):`, stkBody);

      const baseUrl = environment === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";
      const stkResponse = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(stkBody),
      });

      const stkData = await stkResponse.json() as any;

      if (!stkResponse.ok) {
        throw new Error(stkData.errorMessage || stkData.errorMessage || "STK push initiation failed");
      }

      if (stkData.ResponseCode === "0") {
        // Successfully requested
        console.log(`STK Push initiated successfully: MerchantRequestID: ${stkData.MerchantRequestID}`);
        // We link Daraja's MerchantRequestID to this transaction in memory
        newTx.mpesaReceipt = stkData.MerchantRequestID; // we can store MerchantRequestID here temporarily
        res.json({ message: "STK push requested", txId, mpesaData: stkData });
      } else {
        throw new Error(stkData.ResponseDescription || "Unknown Daraja response code");
      }
    } catch (error: any) {
      console.error(`Daraja API error:`, error);
      newTx.status = "failed";
      newTx.errorMessage = error.message || "Failed to communicate with Safaricom Daraja API.";
      res.status(500).json({ error: newTx.errorMessage, txId });
    }
  } else {
    // Simulator Mode
    res.json({ message: "STK push simulated", txId });
  }
});

// 2. Interactive Simulator PIN Entry Endpoint
app.post("/api/simulator/enter-pin", (req, res) => {
  const { txId, pin, cancel } = req.body;
  const tx = transactions.find((t) => t.id === txId);

  if (!tx) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  if (cancel) {
    tx.status = "failed";
    tx.errorMessage = "Cancelled by user on mobile handset";
    res.json({ message: "Transaction cancelled", tx });
    return;
  }

  if (!pin || pin.length < 4) {
    res.status(400).json({ error: "Invalid PIN. M-Pesa PIN must be 4 or more digits." });
    return;
  }

  // Generate a random valid M-Pesa Receipt Code (e.g. QG21TR45X1)
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let receiptCode = "";
  for (let i = 0; i < 10; i++) {
    receiptCode += characters.charAt(Math.floor(Math.random() * characters.length));
  }

  tx.status = "success";
  tx.mpesaReceipt = receiptCode;
  res.json({ message: "Simulated PIN entry successful", tx });
});

// 3. Daraja Lipa Na M-Pesa Callback URL Endpoint
app.post("/api/mpesa/callback", (req, res) => {
  console.log("Received Safaricom Daraja callback payload:", JSON.stringify(req.body));
  
  const callbackData = req.body?.Body?.stkCallback;
  if (!callbackData) {
    res.status(400).json({ error: "Invalid callback format" });
    return;
  }

  const { MerchantRequestID, CheckoutRequestID, ResultCode, ResultDesc } = callbackData;

  // Find transaction matching this MerchantRequestID (which we stored in mpesaReceipt)
  const tx = transactions.find((t) => t.mpesaReceipt === MerchantRequestID);

  if (tx) {
    if (ResultCode === 0) {
      tx.status = "success";
      // Parse MpesaReceiptNumber from CallbackMetadata
      const metadataItems = callbackData.CallbackMetadata?.Item || [];
      const receiptItem = metadataItems.find((item: any) => item.Name === "MpesaReceiptNumber");
      if (receiptItem) {
        tx.mpesaReceipt = receiptItem.Value;
      } else {
        tx.mpesaReceipt = CheckoutRequestID || "MPESA_SUCCESS";
      }
      console.log(`Transaction ${tx.id} completed successfully via callback. Receipt: ${tx.mpesaReceipt}`);
    } else {
      tx.status = "failed";
      tx.errorMessage = ResultDesc || `Transaction failed with code ${ResultCode}`;
      console.log(`Transaction ${tx.id} failed via callback. Reason: ${tx.errorMessage}`);
    }
  } else {
    console.warn(`No matching transaction found for MerchantRequestID: ${MerchantRequestID}`);
  }

  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});



async function startServer() {
  // Vite integration in development mode
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PaySwift full-stack server running on http://localhost:${PORT}`);
  });
}

startServer();
