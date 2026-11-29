import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmDiscardChanges, discardConfirmationStore, withConfirmedDiscard } from "./use-unsaved-changes";

afterEach(() => discardConfirmationStore.resolve(false));

describe("shared discard confirmation", () => {
  it("allows clean navigation without opening a modal", async () => {
    await expect(confirmDiscardChanges()).resolves.toBe(true);
    expect(discardConfirmationStore.getSnapshot()).toBeNull();
  });

  it("keeps concurrent requests in one modal and resolves cancellation for all callers", async () => {
    const changed = vi.fn();
    const unsubscribe = discardConfirmationStore.subscribe(changed);
    const first = confirmDiscardChanges(true);
    const second = confirmDiscardChanges(true);
    expect(first).toBe(second);
    expect(changed).toHaveBeenCalledTimes(1);
    discardConfirmationStore.resolve(false);
    await expect(first).resolves.toBe(false);
    await expect(second).resolves.toBe(false);
    expect(changed).toHaveBeenCalledTimes(2);
    expect(discardConfirmationStore.getSnapshot()).toBeNull();
    unsubscribe();
  });

  it("returns true only after an explicit discard decision", async () => {
    const decision = confirmDiscardChanges(true);
    expect(discardConfirmationStore.getSnapshot()).not.toBeNull();
    discardConfirmationStore.resolve(true);
    await expect(decision).resolves.toBe(true);
    discardConfirmationStore.resolve(false);
    await expect(decision).resolves.toBe(true);
  });

  it("does not prompt twice for a confirmed close and restores the guard if its callback throws", async () => {
    let nested!: Promise<boolean>;
    expect(() => withConfirmedDiscard(() => {
      nested = confirmDiscardChanges(true);
      throw new Error("close failed");
    })).toThrow("close failed");
    await expect(nested).resolves.toBe(true);
    expect(discardConfirmationStore.getSnapshot()).toBeNull();
    const next = confirmDiscardChanges(true);
    expect(discardConfirmationStore.getSnapshot()).not.toBeNull();
    discardConfirmationStore.resolve(false);
    await expect(next).resolves.toBe(false);
  });
});
