/** Gmail address a seat holder will use to sign in to Claude. */
const GMAIL_RE = /^[a-z0-9](?:[a-z0-9._+-]*[a-z0-9])?@(?:gmail|googlemail)\.com$/i;

export function normalizeGmail(value?: string | null): string {
  return (value || '').trim().toLowerCase();
}

export function isGmail(value?: string | null): boolean {
  return GMAIL_RE.test(normalizeGmail(value));
}

/** Pre-fill only when the account email already is a Gmail address; otherwise leave it for the person to type. */
export function gmailOrEmpty(value?: string | null): string {
  return isGmail(value) ? normalizeGmail(value) : '';
}
