"use client";

import React, { useState } from "react";
import { Landmark, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/formatters";
import { getImpactText } from "./schema";

const PRESET_AMOUNTS = [500, 1000, 2500, 5000];

interface AmountSelectorProps {
  value: number;
  frequency: "one-time" | "monthly";
  onAmountChange: (amount: number) => void;
  onFrequencyChange: (frequency: "one-time" | "monthly") => void;
}

export function AmountSelector({
  value,
  frequency,
  onAmountChange,
  onFrequencyChange,
}: AmountSelectorProps) {
  const [customInput, setCustomInput] = useState(
    PRESET_AMOUNTS.includes(value) ? "" : value.toString()
  );
  const isCustom = !PRESET_AMOUNTS.includes(value);

  const handlePresetClick = (amount: number) => {
    setCustomInput("");
    onAmountChange(amount);
  };

  const handleCustomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/[^0-9]/g, "");
    setCustomInput(rawVal);
    const parsed = parseInt(rawVal, 10);
    if (!isNaN(parsed) && parsed > 0) {
      onAmountChange(parsed);
    }
  };

  const impactMessage = getImpactText(value);

  return (
    <div className="space-y-5">
      {/* Preset Amount Grid */}
      {/* <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {PRESET_AMOUNTS.map((amt) => {
          const isSelected = value === amt && !isCustom;
          return (
            <button
              key={amt}
              type="button"
              onClick={() => handlePresetClick(amt)}
              className={`py-3.5 px-3 rounded-2xl text-base font-serif font-bold transition-all border ${
                isSelected
                  ? "bg-[var(--navy-700)] text-white border-[var(--navy-700)] shadow-md ring-2 ring-[var(--gold-500)]"
                  : "bg-white text-[var(--navy-900)] border-[var(--border)] hover:border-[var(--gold-500)] hover:bg-[var(--surface)]"
              }`}
            >
              {formatCurrency(amt)}
            </button>
          );
        })}
      </div> */}

      {/* Custom Amount Input */}
      {/* <div className="relative">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 font-serif font-bold text-lg text-[var(--navy-900)]">
          ₹
        </div>
        <Input
          type="text"
          inputMode="numeric"
          placeholder="Enter custom contribution amount in INR"
          value={customInput}
          onChange={handleCustomChange}
          className="pl-9 h-13 text-base font-medium rounded-xl border-[var(--border)] bg-white"
        />
      </div> */}

      <div className="rounded-2xl border border-[var(--gold-300)]/70 bg-[var(--gold-100)]/60 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--gold-300)] bg-white/80 text-[var(--gold-600)]">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--navy-900)] sm:text-base">
              Bank transfer
            </h3>
            <p className="text-xs text-[var(--navy-800)] sm:text-sm">
              Make your contribution directly to our account.
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--gold-300)]/50 bg-white/75 px-3 py-2.5 sm:col-span-2">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
              Account number
            </dt>
            <dd className="mt-0.5 break-all font-mono text-sm font-semibold tracking-wide text-[var(--navy-900)]">
              9169002100002035
            </dd>
          </div>
          <div className="rounded-xl border border-[var(--gold-300)]/50 bg-white/75 px-3 py-2.5">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
              IFSC code
            </dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold tracking-wide text-[var(--navy-900)]">
              PUNB0916900
            </dd>
          </div>
          <div className="rounded-xl border border-[var(--gold-300)]/50 bg-white/75 px-3 py-2.5">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
              Account holder
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-[var(--navy-900)]">
              Waheguru Foundation
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex items-start gap-2.5 border-t border-[var(--gold-300)]/60 pt-3">
          <Sparkles
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold-600)]"
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-[var(--navy-800)] sm:text-sm">
            {impactMessage}
          </p>
        </div>
      </div>
    </div>
  );
}
