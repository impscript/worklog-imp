export type AiHubTab =
  | 'home'
  | 'dashboard'
  | 'presets'
  | 'request'
  | 'status'
  | 'usage'
  | 'history'
  | 'evaluations'
  | 'accounts'
  | 'reports'
  | 'governance';

export const AI_HUB_TABS: AiHubTab[] = [
  'home', 'dashboard', 'presets', 'request', 'status', 'usage', 'history', 'evaluations', 'accounts', 'reports', 'governance',
];

/** Tabs only an admin may open; a typed URL (?tab=accounts) must not bypass this. */
export const ADMIN_ONLY_TABS: AiHubTab[] = ['evaluations', 'accounts'];
