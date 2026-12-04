/** Read a bearer capability only from the explicit invitation/reset link. */
export function readPasswordSetupLink(search: string, hash: string) {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ""));
  return {
    token:
      fragment.get("token_hash") ||
      query.get("token_hash") ||
      query.get("token") ||
      "",
    invitation: query.get("setup") === "invitation",
  };
}
