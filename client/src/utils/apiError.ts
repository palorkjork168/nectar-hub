/** The most specific message the API sent, or the fallback. */
export function getApiError(err: any, fallback: string): string {
  return err?.response?.data?.errors?.[0]?.message || err?.response?.data?.message || fallback;
}
