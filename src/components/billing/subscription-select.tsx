"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** Use the application's glass dropdown for subscription choices. */
export function SubscriptionSelect({ label, value, onValueChange, options, disabled, className }: {
  label: string;
  value: string;
  onValueChange?: (value: string) => void;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled || !options.length}>
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue placeholder="Choose an option" />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
