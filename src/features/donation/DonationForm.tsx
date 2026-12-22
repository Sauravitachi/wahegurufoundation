"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Heart,
  ShieldCheck,
  Lock,
  Loader2,
  FileCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AmountSelector } from "./AmountSelector";
import { donationFormSchema, DonationFormData } from "./schema";
import { campaigns } from "@/content/campaigns";
import { siteConfig } from "@/config/site";
import { formatCurrency } from "@/lib/formatters";

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key?: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  image: string;
  order_id: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
  theme: {
    color: string;
  };
  handler: (response: RazorpayResponse) => Promise<void>;
  modal: {
    ondismiss: () => void;
  };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

interface DonationFormProps {
  initialCampaign?: string;
  initialAmount?: number;
  initialFrequency?: "one-time" | "monthly";
}

export function DonationForm({
  initialCampaign = "general-seva",
  initialAmount = 1000,
  initialFrequency = "one-time",
}: DonationFormProps) {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<DonationFormData>({
    resolver: zodResolver(donationFormSchema),
    defaultValues: {
      amount: initialAmount,
      frequency: initialFrequency,
      campaignSlug: initialCampaign,
      isAnonymous: false,
      honeypot: "",
    },
  });

  const currentAmount = useWatch({ control, name: "amount" }) ?? 1000;
  const currentFrequency = useWatch({ control, name: "frequency" }) ?? "one-time";

  const onSubmit = async (data: DonationFormData) => {
    setErrorMsg(null);
    setIsProcessing(true);

    try {
      // 1. Create order on server (provider-agnostic)
      const orderRes = await fetch("/api/donate/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.message || "Failed to initialize donation order");
      }

      // 2. Handle provider checkout
      if (orderData.provider === "razorpay" && typeof window !== "undefined") {
        // Dynamically load Razorpay checkout script if not present
        if (!window.Razorpay) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("Unable to load Razorpay payment gateway"));
            document.body.appendChild(script);
          });
        }

        const options: RazorpayOptions = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: siteConfig.name,
          description: `Seva Contribution - ${data.frequency === "monthly" ? "Monthly" : "One-Time"}`,
          image: `${siteConfig.url}/brand/symbol.svg`,
          order_id: orderData.orderId,
          prefill: {
            name: data.donorName,
            email: data.donorEmail,
            contact: data.donorPhone,
          },
          theme: {
            color: "#1F416F", // Navy-700
          },
          handler: async (response: RazorpayResponse) => {
            // Verify payment on server with cryptographic signature check
            const verifyRes = await fetch("/api/donate/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...response,
                donorName: data.donorName,
                donorEmail: data.donorEmail,
                amount: data.amount,
                donorPan: data.donorPan,
              }),
            });

            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.success) {
              router.push(
                `/donate/thank-you?orderId=${orderData.orderId}&amount=${data.amount}&name=${encodeURIComponent(
                  data.donorName
                )}&receipt=${verifyData.receiptNumber || ""}`
              );
            } else {
              setErrorMsg(verifyData.message || "Payment verification failed.");
              setIsProcessing(false);
            }
          },
          modal: {
            ondismiss: () => {
              setIsProcessing(false);
            },
          },
        };

        if (window.Razorpay) {
          const rzp = new window.Razorpay(options);
          rzp.open();
        }
      } else {
        // Mock Provider / Demo fallback execution
        await fetch("/api/donate/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: orderData.orderId,
            transactionId: `mock_tx_${orderData.orderId}`,
            donorName: data.donorName,
            donorEmail: data.donorEmail,
            amount: data.amount,
          }),
        });

        router.push(
          `/donate/thank-you?orderId=${orderData.orderId}&amount=${data.amount}&name=${encodeURIComponent(
            data.donorName
          )}&receipt=WF-80G-DEMO`
        );
      }
    } catch (err: unknown) {
      console.error("Donation submission error:", err);
      const message = err instanceof Error ? err.message : "An unexpected error occurred. Please try again.";
      setErrorMsg(message);
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8" noValidate>
      {/* Bot protection honeypot */}
      <input
        type="text"
        {...register("honeypot")}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
      />

      {/* Step 1: Amount Selection */}
      <div className="space-y-4">
        <label className="text-xs font-bold uppercase tracking-wider text-[var(--gold-600)] block">
          Step 1 • Select Contribution Amount
        </label>

        <Controller
          name="amount"
          control={control}
          render={({ field }) => (
            <AmountSelector
              value={field.value}
              frequency={currentFrequency}
              onAmountChange={(val) => setValue("amount", val, { shouldValidate: true })}
              onFrequencyChange={(freq) => setValue("frequency", freq, { shouldValidate: true })}
            />
          )}
        />
        {errors.amount && (
          <p className="text-xs text-rose-600 font-semibold">{errors.amount.message}</p>
        )}
      </div>
    </form>
  );  
}
