"use client";

import { Switch } from "@headlessui/react";
import clsx from "clsx";

/**
 * Gold glass toggle for consent/preferences rows. Shared by the profile
 * page privacy tab and the onboarding consent wizard.
 */
export default function ConsentSwitch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (enabled: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-xs text-white/70">
        {label}
        {description && (
          <span className="mt-0.5 block text-[10px] leading-relaxed text-white/40">{description}</span>
        )}
      </span>
      <Switch
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className={clsx(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus:outline-none focus:ring-2 focus:ring-[#FFCA40]/80 focus:ring-offset-2 focus:ring-offset-gray-900",
          checked ? "bg-[#FFCA40]" : "bg-gray-600",
          disabled && "opacity-70",
        )}
      >
        <span className="sr-only">{label}</span>
        <span
          className={clsx(
            "inline-block h-4 w-4 transform rounded-full bg-white transition",
            checked ? "translate-x-6" : "translate-x-1",
          )}
        />
      </Switch>
    </div>
  );
}
