"use client";
import { useState } from "react";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormSection } from "@/components/shared/form-section";
import { FormDialogContent } from "@/components/shared/form-dialog";
import { ValidatedForm } from "@/components/ui/validated-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  useGivingCategories,
  useUpdateGivingTransaction,
  type GivingTransaction,
} from "@/hooks/use-giving";
import { toast, getToastErrorMessage } from "@/lib/toast";

export function EditGivingDialog({
  transaction,
  onClose,
}: {
  transaction: GivingTransaction;
  onClose: () => void;
}) {
  const update = useUpdateGivingTransaction(transaction.transactionId);
  const categories = useGivingCategories({ limit: 100 });
  const [amount, setAmount] = useState(String(transaction.amount));
  const [date, setDate] = useState(
    (transaction.givingDate ?? transaction.createdAt).slice(0, 10),
  );
  const [category, setCategory] = useState(transaction.categoryId);
  const [notes, setNotes] = useState(transaction.notes ?? "");
  const [method, setMethod] = useState(transaction.type);
  const options = categories.data?.data ?? [];
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !update.isPending) onClose();
      }}
    >
      <FormDialogContent isPending={update.isPending}>
        <DialogHeader>
          <DialogTitle>Edit giving record</DialogTitle>
          <DialogDescription>
            Update the recorded gift details.
          </DialogDescription>
        </DialogHeader>
        <ValidatedForm
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            update.mutate(
              {
                amount: Number(amount),
                givingDate: date,
                categoryId: category,
                notes,
                ...(method !== "digital" ? { type: method } : {}),
              },
              {
                onSuccess: () => {
                  toast.success("Giving record updated.");
                  onClose();
                },
                onError: (error) =>
                  toast.error(
                    getToastErrorMessage(
                      error,
                      "Couldn't update this giving record.",
                    ),
                  ),
              },
            );
          }}
        >
          <FormSection title="Gift details">
            <fieldset disabled={update.isPending} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="gift-amount" required>
                  Amount ({transaction.currency})
                </Label>
                <Input
                  id="gift-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gift-date" required>
                  Giving date
                </Label>
                <Input
                  id="gift-date"
                  type="date"
                  required
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gift-category" required>
                  Category
                </Label>
                <select
                  id="gift-category"
                  required
                  className="w-full"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {!options.some(
                    (option) => option.categoryId === transaction.categoryId,
                  ) && (
                    <option value={transaction.categoryId}>
                      {transaction.categoryName}
                    </option>
                  )}
                  {options.map((option) => (
                    <option key={option.categoryId} value={option.categoryId}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="gift-method">Payment method</Label>
                <select
                  id="gift-method"
                  className="w-full"
                  disabled={transaction.type === "digital"}
                  value={method}
                  onChange={(event) =>
                    setMethod(event.target.value as GivingTransaction["type"])
                  }
                >
                  {transaction.type === "digital" ? (
                    <option value="digital">Online</option>
                  ) : (
                    <>
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank transfer</option>
                    </>
                  )}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="gift-notes">Notes</Label>
                <Textarea
                  id="gift-notes"
                  maxLength={2000}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </div>
            </fieldset>
          </FormSection>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={update.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={update.isPending}>
              Save changes
            </Button>
          </DialogFooter>
        </ValidatedForm>
      </FormDialogContent>
    </Dialog>
  );
}
