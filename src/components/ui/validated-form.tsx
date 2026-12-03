"use client";

import * as React from "react";
import { notifyFormError } from "@/lib/form-errors";
import { RequiredFieldsNotice } from "./required-fields";
import { missingRequiredControls } from "@/lib/required-fields";

/** Complements schema validation for native inputs and custom select controls. */
export function ValidatedForm({ children, onSubmit, onChange, schemaValidation = false, presentation = "paper", errorToastId, ...props }: React.ComponentProps<"form"> & { schemaValidation?: boolean; presentation?: "paper" | "default"; errorToastId?: string }) {
  const [error, setError] = React.useState("");
  const notificationId = React.useId();
  return (
    <form
      {...props}
      data-paper-form-fields={presentation === "paper" || undefined}
      noValidate
      onChange={(event) => {
        setError("");
        const missing = new Set(missingRequiredControls(event.currentTarget));
        event.currentTarget.querySelectorAll<HTMLElement>("[data-required-invalid]").forEach((control) => {
          if (!missing.has(control)) {
            control.removeAttribute("aria-invalid");
            delete control.dataset.requiredInvalid;
          }
        });
        onChange?.(event);
      }}
      onSubmit={(event) => {
        if (schemaValidation) {
          onSubmit?.(event);
          return;
        }
        const missing = missingRequiredControls(event.currentTarget);
        event.currentTarget.querySelectorAll<HTMLElement>("[data-required-invalid]").forEach((control) => {
          control.removeAttribute("aria-invalid");
          delete control.dataset.requiredInvalid;
        });
        if (missing.length) {
          event.preventDefault();
          const message = "Please fill in all fields marked with an asterisk (*).";
          setError(message);
          notifyFormError([message], errorToastId ?? `form-validation-${notificationId}`);
          missing.forEach((control) => {
            control.setAttribute("aria-invalid", "true");
            control.dataset.requiredInvalid = "true";
          });
          missing[0].focus();
          return;
        }
        if (!event.currentTarget.checkValidity()) {
          event.preventDefault();
          const invalid = event.currentTarget.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(":invalid");
          const message = invalid?.validationMessage || "Please check the highlighted fields.";
          setError(message);
          notifyFormError([message], errorToastId ?? `form-validation-${notificationId}`);
          invalid?.focus();
          return;
        }
        setError("");
        onSubmit?.(event);
      }}
    >
      <div className="col-span-full space-y-1">
        <RequiredFieldsNotice />
        {error && <p data-form-validation-error className="sr-only">{error}</p>}
      </div>
      {children}
    </form>
  );
}
