/** Express may type `req.params.id` as `string | string[]` in some versions. */
export function paramId(params: { id?: string | string[] }): string {
  const raw = params.id;
  if (Array.isArray(raw)) {
    return raw[0] ?? "";
  }
  return raw ?? "";
}
