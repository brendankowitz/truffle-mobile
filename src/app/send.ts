/** Hands a text to somebody, by way of the phone. The game itself sends nothing anywhere. */
type Phone = { readonly share?: Navigator['share']; readonly clipboard?: Navigator['clipboard'] };
const phone = (): Phone => navigator;

/** Whether the phone has a sheet of its own for it. */
export const sends = (): 'share' | 'copy' => (phone().share === undefined ? 'copy' : 'share');
/** What came of it. Whoever closes the sheet of the phone has only changed their mind. Where that sheet will not open the text is copied. */
export async function send(text: string): Promise<'shared' | 'left' | 'copied' | 'failed'> {
  const { share, clipboard } = phone();
  if (share !== undefined) {
    try { await share.call(navigator, { text }); return 'shared'; } catch (error) { if ((error as { readonly name?: unknown }).name === 'AbortError') return 'left'; }
  }
  try { if (clipboard === undefined) return 'failed'; await clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}
