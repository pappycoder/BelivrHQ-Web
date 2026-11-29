import { describe, expect, it, vi } from "vitest";
const errorToast = vi.hoisted(() => vi.fn());
vi.mock("@/lib/toast", () => ({ toast: { error: errorToast } }));
import { formErrorMessages, notifyFormError } from "./form-errors";

describe("form error notifications", () => {
  it("collects nested/array errors once and never follows field refs", () => {
    const ref: Record<string, unknown> = {message: "Not a validation error"};
    ref.self = ref;
    expect(formErrorMessages({name: {message: "Name is required", ref}, people: [{email: {message: "Enter a valid email"}}, {name: {message: "Name is required"}}], root: {message: "Try again"}})).toEqual(["Name is required", "Enter a valid email", "Try again"]);
  });
  it("uses a bounded, dismissible three-second toast and ignores an empty error set", () => {
    errorToast.mockClear();
    notifyFormError([], "form-a");
    expect(errorToast).not.toHaveBeenCalled();
    notifyFormError(["one", "two", "three", "four", "five", "one"], "form-a");
    expect(errorToast).toHaveBeenCalledWith("Please check the form", {id: "form-a", description: "one\ntwo\nthree\nfour\n1 more field needs attention.", duration: 3000, closeButton: true});
  });
});
