// Google Calendar Service for Worklog NewGen Web App
// Uses client-side OAuth 2.0 Implicit Flow + Google Calendar API v3 REST

import { supabase, supabaseUrl, supabaseKey } from './supabase';
import { fetchProjectTypeColors, lookupTypeColor, nearestGoogleColorId } from './project-type-colors';

const GCAL_API_BASE = 'https://www.googleapis.com/calendar/v3';
const GCAL_CLIENT_ID = '854811423030-gb2805ivlc8psvhg4lsgdike0q7t01it.apps.googleusercontent.com';
const GCAL_SCOPES = 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/userinfo.email';

export interface GCalConnection {
  connected: boolean;
  email?: string;
  calendarName?: string;
}

/**
 * The "Key: Value" block employees type at the top of a calendar event so it can be synced back to a worklog:
 *
 *   Holding: Double A
 *   Department Operator: IT
 *   Project Type: Project
 *   Project Name: ERP - Netsuite
 *   Module: Function Readiness - O2C
 *   BU: Sale - Domestic
 *   Department: Sale
 *   Action: Check & Correction
 *
 * Everything that is not part of the block (the free text around it) comes back in `remainingText`.
 */
export interface StructuredEventBlock {
  holding: string;
  departmentOperator: string;
  projectType: string;
  projectName: string;
  module: string;
  bu: string;
  department: string;
  action: string;
  remainingText: string;
  /** How many of the eight keys were found. */
  fieldCount: number;
}

type BlockField = 'holding' | 'departmentOperator' | 'projectType' | 'projectName' | 'module' | 'bu' | 'department' | 'action';

// Labels are compared as lowercase letters only, so case, spaces, hyphens and underscores do not matter.
const BLOCK_LABEL_ALIASES: Record<string, BlockField> = {
  holding: 'holding',
  departmentoperator: 'departmentOperator',
  deptoperator: 'departmentOperator',
  roleoperator: 'departmentOperator',
  operator: 'departmentOperator',
  projecttype: 'projectType',
  type: 'projectType',
  projectname: 'projectName',
  project: 'projectName',
  module: 'module',
  modulephase: 'module',
  bu: 'bu',
  businessunit: 'bu',
  department: 'department',
  dept: 'department',
  targetdepartment: 'department',
  action: 'action',
  actionname: 'action'
};

const MIN_BLOCK_FIELDS = 3;
// A label line: optional bullet, a word-ish label that starts with a letter, then a half- or full-width colon.
// Emoji-prefixed lines from the app's own format (e.g. "📦 Module: x") never match because they start with an emoji.
const BLOCK_LINE = /^[\s\-•*·]*([A-Za-z][A-Za-z _-]{0,30}?)\s*[:：]\s*(.*)$/;
const EMPTY_VALUES = new Set(['', '-', '–', '—', 'n/a', 'na', 'none', 'null', 'ไม่มี']);

function blockFieldOfLine(line: string): { field: BlockField; value: string } | null {
  const m = line.match(BLOCK_LINE);
  if (!m) return null;
  const field = BLOCK_LABEL_ALIASES[m[1].toLowerCase().replace(/[^a-z]/g, '')];
  if (!field) return null;
  const value = m[2].trim();
  return { field, value: EMPTY_VALUES.has(value.toLowerCase()) ? '' : value };
}

/**
 * Reads the Key: Value block out of an event description (plain text, HTML already converted).
 * Returns null unless at least three of the eight keys are present, so an ordinary note that merely
 * contains a line such as "Action: call back" is not mistaken for a worklog.
 */
export function parseStructuredEventBlock(text: string): StructuredEventBlock | null {
  if (!text) return null;
  const lines = text.replace(/\r/g, '').split('\n');

  let best: { fields: Partial<Record<BlockField, string>>; used: Set<number> } | null = null;
  let fields: Partial<Record<BlockField, string>> = {};
  let used = new Set<number>();
  let open = false;

  const close = () => {
    if (open && Object.keys(fields).length >= MIN_BLOCK_FIELDS && !best) best = { fields, used };
    fields = {};
    used = new Set<number>();
    open = false;
  };

  for (let i = 0; i < lines.length && !best; i++) {
    const line = lines[i];
    if (!line.trim()) {
      if (!open) continue;
      // A single blank line inside the block is fine when the next non-blank line is still one of the keys.
      let j = i + 1;
      while (j < lines.length && !lines[j].trim()) j++;
      if (j < lines.length && blockFieldOfLine(lines[j])) continue;
      close();
      continue;
    }
    const hit = blockFieldOfLine(line);
    if (hit) {
      if (!(hit.field in fields)) fields[hit.field] = hit.value;
      used.add(i);
      open = true;
    } else {
      close();
    }
  }
  if (!best) close();
  const found = best as { fields: Partial<Record<BlockField, string>>; used: Set<number> } | null;
  if (!found) return null;

  const remainingText = lines
    .filter((_, i) => !found.used.has(i))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    holding: found.fields.holding ?? '',
    departmentOperator: found.fields.departmentOperator ?? '',
    projectType: found.fields.projectType ?? '',
    projectName: found.fields.projectName ?? '',
    module: found.fields.module ?? '',
    bu: found.fields.bu ?? '',
    department: found.fields.department ?? '',
    action: found.fields.action ?? '',
    remainingText,
    fieldCount: Object.keys(found.fields).length
  };
}

class GoogleCalendarService {
  private _tokens: Record<string, { token: string; expiry: number; email?: string }> = {};

  constructor() {
    // Cache is loaded dynamically on-demand using userId
  }

  getLoggedInUserId(): string | null {
    try {
      const sessionStr = localStorage.getItem('worklog_session');
      if (sessionStr) {
        const session = JSON.parse(sessionStr);
        return session.id || null;
      }
    } catch {}
    return null;
  }

  private _loadCache(userId: string) {
    if (!userId) return;
    try {
      const token = localStorage.getItem(`gcal_access_token_${userId}`);
      const expiry = localStorage.getItem(`gcal_token_expiry_${userId}`);
      const email = localStorage.getItem(`gcal_connected_email_${userId}`);
      
      this._tokens[userId] = {
        token: token || '',
        expiry: expiry ? parseInt(expiry, 10) : 0,
        email: email || undefined
      };
    } catch {
      // Ignore localStorage errors
    }
  }

  private _saveCache(userId: string, token: string, expiry: number, email?: string) {
    if (!userId) return;
    this._tokens[userId] = { token, expiry, email };
    try {
      localStorage.setItem(`gcal_access_token_${userId}`, token);
      localStorage.setItem(`gcal_token_expiry_${userId}`, expiry.toString());
      if (email) {
        localStorage.setItem(`gcal_connected_email_${userId}`, email);
      }
    } catch {
      // Ignore localStorage errors
    }
  }

  /**
   * Generates the Google OAuth 2.0 Auth URL
   */
  getAuthUrl(): string {
    const redirectUri = window.location.origin + '/profile';
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', GCAL_CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code'); // Requesting Authorization Code
    authUrl.searchParams.set('scope', GCAL_SCOPES);
    authUrl.searchParams.set('access_type', 'offline'); // Requesting Refresh Token
    authUrl.searchParams.set('prompt', 'consent'); // Force consent screen to get refresh token
    return authUrl.toString();
  }

  /**
   * Handles exchanging code and caching the OAuth tokens
   */
  async handleCallbackCode(code: string, redirectUri: string, userId: string): Promise<GCalConnection> {
    const res = await fetch(`${supabaseUrl}/functions/v1/google-calendar-oauth`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        action: 'exchange-code',
        code,
        redirectUri,
        userId,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to exchange code: ${errText}`);
    }

    const data = await res.json();
    const duration = data.expires_in || 3600;
    const expiry = Date.now() + duration * 1000 - 60000;

    this._saveCache(userId, data.access_token, expiry, data.email);

    return {
      connected: true,
      email: data.email || undefined,
      calendarName: 'Primary'
    };
  }

  /**
   * Handles parsing and caching the OAuth access token from the URL hash fragment (Legacy)
   */
  async handleCallbackHash(hash: string, userId?: string): Promise<GCalConnection> {
    const resolvedUserId = userId || this.getLoggedInUserId();
    if (!resolvedUserId) {
      throw new Error('User not logged in');
    }
    const hashParams = new URLSearchParams(hash.substring(1));
    const accessToken = hashParams.get('access_token');
    const expiresIn = hashParams.get('expires_in');

    if (!accessToken) {
      throw new Error('No access token found in redirect URL');
    }

    const duration = expiresIn ? parseInt(expiresIn, 10) : 3600;
    const expiry = Date.now() + duration * 1000 - 60000; // 1-minute buffer

    // Fetch user email using userinfo endpoint
    const email = await this._fetchUserEmail(accessToken);
    this._saveCache(resolvedUserId, accessToken, expiry, email || undefined);

    return {
      connected: true,
      email: email || undefined,
      calendarName: 'Primary'
    };
  }

  private async _fetchUserEmail(token: string): Promise<string | null> {
    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const info = await res.json();
        return info.email || null;
      }
    } catch (e) {
      console.warn('[GCal] Failed to fetch user email:', e);
    }
    return null;
  }

  /**
   * Retrieves active Google Access Token or null if expired/not connected
   */
  getAccessToken(userId?: string): string | null {
    const resolvedUserId = userId || this.getLoggedInUserId();
    if (!resolvedUserId) return null;

    const cached = this._tokens[resolvedUserId];
    if (cached && cached.token && Date.now() < cached.expiry) {
      return cached.token;
    }
    // Try to load fresh from storage in case another tab wrote it
    this._loadCache(resolvedUserId);
    const reCached = this._tokens[resolvedUserId];
    if (reCached && reCached.token && Date.now() < reCached.expiry) {
      return reCached.token;
    }
    return null;
  }

  /**
   * Retrieves active Google Access Token asynchronously or attempts to refresh it using the Edge Function.
   */
  async getAccessTokenAsync(userId: string): Promise<string | null> {
    if (!userId) return null;

    const cached = this._tokens[userId];
    if (cached && cached.token && Date.now() < cached.expiry) {
      return cached.token;
    }
    // Try to load fresh from storage in case another tab wrote it
    this._loadCache(userId);
    const reCached = this._tokens[userId];
    if (reCached && reCached.token && Date.now() < reCached.expiry) {
      return reCached.token;
    }

    // Call Supabase Edge Function to refresh token
    try {
      const res = await fetch(`${supabaseUrl}/functions/v1/google-calendar-oauth`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({
          action: 'refresh-token',
          userId,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.access_token) {
          const duration = data.expires_in || 3600;
          const expiry = Date.now() + duration * 1000 - 60000; // 1-minute buffer

          this._saveCache(userId, data.access_token, expiry, data.email);

          return data.access_token;
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        console.warn('[GCal] Token refresh endpoint returned error:', errData.error);
        if (errData.error && errData.error.includes('No refresh token found')) {
          this.disconnect(userId);
        }
      }
    } catch (e) {
      console.warn('[GCal] Auto refresh token failed:', e);
    }

    return null;
  }

  /**
   * Revoke connection and clear credentials
   */
  disconnect(userId?: string) {
    const resolvedUserId = userId || this.getLoggedInUserId();
    if (!resolvedUserId) return;

    const token = this._tokens[resolvedUserId]?.token || localStorage.getItem(`gcal_access_token_${resolvedUserId}`);
    delete this._tokens[resolvedUserId];

    try {
      localStorage.removeItem(`gcal_access_token_${resolvedUserId}`);
      localStorage.removeItem(`gcal_token_expiry_${resolvedUserId}`);
      localStorage.removeItem(`gcal_connected_email_${resolvedUserId}`);
    } catch {}

    if (token) {
      fetch(`https://accounts.google.com/o/oauth2/revoke?token=${token}`).catch(() => {});
    }
  }

  /**
   * Tests connection by listing events
   */
  async testConnection(userId?: string): Promise<GCalConnection> {
    const resolvedUserId = userId || this.getLoggedInUserId();
    if (!resolvedUserId) return { connected: false };

    const token = this.getAccessToken(resolvedUserId);
    if (!token) {
      return { connected: false };
    }

    const now = new Date().toISOString();
    const response = await fetch(
      `${GCAL_API_BASE}/calendars/primary/events?maxResults=1&timeMin=${encodeURIComponent(now)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    if (!response.ok) {
      this.disconnect(resolvedUserId);
      return { connected: false };
    }

    const data = await response.json();
    const email = this._tokens[resolvedUserId]?.email || localStorage.getItem(`gcal_connected_email_${resolvedUserId}`) || 'Google Account';
    return {
      connected: true,
      email,
      calendarName: data.summary || 'Primary Calendar'
    };
  }

  // ==========================================
  // Calendar Event API Requests
  // ==========================================

  private async _request(userId: string, method: string, path: string, body: any = null): Promise<any> {
    const token = await this.getAccessTokenAsync(userId);
    if (!token) {
      throw new Error('Google Calendar not connected or session expired');
    }

    const options: RequestInit = {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${GCAL_API_BASE}${path}`, options);

    if (response.status === 401) {
      this.disconnect();
      throw new Error('Google Calendar authorization expired. Please reconnect.');
    }

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `Google Calendar API error: ${response.status}`);
    }

    if (response.status === 204) return null;
    return await response.json();
  }

  async createEvent(userId: string, calendarId: string, eventData: any): Promise<string> {
    const res = await this._request(userId, 'POST', `/calendars/${encodeURIComponent(calendarId)}/events`, eventData);
    return res.id;
  }

  async updateEvent(userId: string, calendarId: string, eventId: string, eventData: any): Promise<any> {
    return await this._request(userId, 'PATCH', `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`, eventData);
  }

  async deleteEvent(userId: string, calendarId: string, eventId: string): Promise<void> {
    return await this._request(userId, 'DELETE', `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`);
  }

  async listEventsForDay(userId: string, calendarId: string, dateStr: string): Promise<any[]> {
    const timeMin = `${dateStr}T00:00:00+07:00`;
    const timeMax = `${dateStr}T23:59:59+07:00`;
    try {
      const path = `/calendars/${encodeURIComponent(calendarId)}/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true`;
      const res = await this._request(userId, 'GET', path);
      return res.items || [];
    } catch (err) {
      console.warn('[GCal] listEventsForDay failed:', err);
      return [];
    }
  }

  async listEventsForRange(userId: string, calendarId: string, startDateStr: string, endDateStr: string, strict = false): Promise<any[]> {
    const timeMin = `${startDateStr}T00:00:00+07:00`;
    const timeMax = `${endDateStr}T23:59:59+07:00`;
    const allItems: any[] = [];
    let pageToken: string | null = null;

    try {
      do {
        let path = `/calendars/${encodeURIComponent(calendarId)}/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&maxResults=250`;
        if (pageToken) {
          path += `&pageToken=${encodeURIComponent(pageToken)}`;
        }
        const res = await this._request(userId, 'GET', path);
        if (res && res.items && Array.isArray(res.items)) {
          allItems.push(...res.items);
        }
        pageToken = res?.nextPageToken || null;
      } while (pageToken);

      return allItems;
    } catch (err) {
      if (strict) throw err;
      console.warn('[GCal] listEventsForRange failed:', err);
      return allItems;
    }
  }

  // ==========================================
  // Payload Builder
  // ==========================================

  /**
   * Normalizes end_time=24:00:00 → next day 00:00:00
   * Google Calendar API does NOT accept T24:00:00 — it must be T00:00:00 of the following day
   */
  private _normalizeEndDateTime(date: string, endTime: string): { date: string; time: string } {
    const t = endTime.slice(0, 8);
    if (t.startsWith('24:')) {
      const d = new Date(date + 'T00:00:00');
      d.setDate(d.getDate() + 1);
      return { date: d.toISOString().split('T')[0], time: '00:00:00' };
    }
    return { date, time: t };
  }

  buildEventPayload(entry: any, projectTitle: string, actionName: string, projectDescription?: string, typeColorHex?: string | null) {
    const isOT = entry.is_ot === true || entry.is_ot === 'true';
    const projectType = entry.project_type || 'Task';
    
    const typeLabel = isOT ? `OT / ${projectType}` : projectType;
    
    // Format Title: [Type] Action Name - Project Name / Module
    const detailsSuffix = entry.module ? ` (${entry.module})` : '';
    const summary = `[${typeLabel}] ${actionName}${detailsSuffix} - ${projectTitle}`;

    const hasProjectBackgroundInDesc = entry.description && (
      entry.description.toLowerCase().includes('project background') || 
      entry.description.toLowerCase().includes('projectbackground')
    );

    let origin = window.location.origin;
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
      origin = import.meta.env.VITE_PRODUCTION_URL || 'https://worklog-imp.pages.dev';
    }
    const shareUrl = `${origin}/worklog/share/${entry.id}`;

    const lines = [
      `🔗 Public Reference Link: ${shareUrl}`,
      '📋 Worklog Entry',
      '━━━━━━━━━━━━━━━━━━━━━━━━',
      `🎯 Project: ${projectTitle}`,
      (projectDescription && !hasProjectBackgroundInDesc) ? `📖 Project Background: ${projectDescription}` : null,
      entry.module ? `📦 Module: ${entry.module}` : null,
      entry.bu || entry.department ? `🏢 BU: ${entry.bu || 'N/A'} | Dept: ${entry.department || 'N/A'}` : null,
      `⏱ Hours: ${Number(entry.total_hours).toFixed(1)}h (${entry.start_time.slice(0, 5)} - ${entry.end_time.slice(0, 5)})`,
      `⚡ Action: ${actionName}`,
      isOT ? '🔥 Category: Overtime (OT)' : null,
      entry.description ? `📝 ${entry.description}` : '📝 No description',
      '━━━━━━━━━━━━━━━━━━━━━━━━',
      `🆔 ID: ${entry.id}`,
      `📌 Synced from Worklog NewGen Web App`
    ].filter(Boolean);

    const description = lines.join('\n');
    const timeZone = 'Asia/Bangkok';

    // Fix: end_time="24:00:00" is rejected by Google API → convert to next-day midnight
    const endNormalized = this._normalizeEndDateTime(entry.work_date, entry.end_time);

    const event: any = {
      summary,
      description,
      extendedProperties: { private: { worklog_id: String(entry.id) } },
      start: {
        dateTime: `${entry.work_date}T${entry.start_time.slice(0, 8)}`,
        timeZone
      },
      end: {
        dateTime: `${endNormalized.date}T${endNormalized.time}`,
        timeZone
      }
    };

    // Assign colorId based on event category
    // Google Calendar API Color IDs:
    // '9' = Blueberry/Blue (Project)
    // '2' = Sage/Green (Support)
    // '6' = Tangerine/Orange (OT)
    // '5' = Banana/Yellow (Fallback for other types)
    // A colour the workspace chose for this project type wins (nearest of Google's 11 event colours);
    // the "[OT / ...]" title prefix still marks overtime. Without one, the legacy mapping below applies.
    const workspaceColorId = nearestGoogleColorId(typeColorHex);
    if (workspaceColorId) {
      event.colorId = workspaceColorId;
    } else if (isOT) {
      event.colorId = '6'; // Orange
    } else if (projectType.toLowerCase() === 'project' || projectType.toLowerCase() === 'upgrade') {
      event.colorId = '9'; // Blue
    } else if (projectType.toLowerCase().includes('support')) {
      event.colorId = '2'; // Green
    } else if (projectType.toLowerCase().includes('e-learning') || projectType.toLowerCase() === 'elearning') {
      event.colorId = '4'; // Flamingo Pink
    } else {
      event.colorId = '5'; // Fallback Yellow
    }

    return event;
  }

  async isSyncEnabled(userId: string): Promise<boolean> {
    try {
      const { data } = await supabase
        .from('users')
        .select('gcal_sync_enabled')
        .eq('id', userId)
        .maybeSingle();
      return !!data?.gcal_sync_enabled;
    } catch {
      return false;
    }
  }

  async checkSessionReady(userId: string): Promise<{ ready: boolean; syncEnabled: boolean }> {
    const syncEnabled = await this.isSyncEnabled(userId);
    if (!syncEnabled) {
      return { ready: true, syncEnabled: false };
    }
    const token = await this.getAccessTokenAsync(userId);
    return { ready: !!token, syncEnabled: true };
  }

  /**
   * Helper to clean Microsoft Teams, Zoom, Webex, and Google Meet boilerplate footers
   */
  stripMeetingBoilerplate(text: string): string {
    if (!text) return '';

    const lines = text.split('\n');
    const cleanLines: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();

      // Detect Teams, Zoom, Webex, or generic meeting invite boilerplate dividers/headers.
      // Note: deliberately NOT matching a run of '━' (U+2501 heavy horizontal) here —
      // that's the character this app's own buildEventPayload() uses as a section
      // divider in every synced worklog description, so treating it as a boilerplate
      // marker was truncating the app's own description (including the trailing
      // "🆔 ID:" line) before it ever reached the ID-based duplicate-match check,
      // silently disabling that check and letting same-title entries collide.
      if (
        /^_{5,}/.test(trimmed) ||
        /^-{5,}/.test(trimmed) ||
        /^={5,}/.test(trimmed) ||
        /^Microsoft Teams(?:\s+meeting|\s+Need help\?|\s+classic)?/i.test(trimmed) ||
        /^Join Microsoft Teams Meeting/i.test(trimmed) ||
        /^Join the meeting now/i.test(trimmed) ||
        /^Join Zoom Meeting/i.test(trimmed) ||
        /^Join Webex meeting/i.test(trimmed) ||
        /^Join with Google Meet/i.test(trimmed) ||
        /^To join the video meeting/i.test(trimmed) ||
        /https:\/\/teams\.microsoft\.com\/l\/meetup-join/i.test(trimmed) ||
        /https:\/\/[a-z0-9-]+\.zoom\.us\/j\//i.test(trimmed) ||
        /https:\/\/meet\.google\.com\//i.test(trimmed) ||
        /^Meeting ID:\s*\d+/i.test(trimmed) ||
        /^Passcode:\s*[a-zA-Z0-9]+/i.test(trimmed) ||
        /^Join on your computer/i.test(trimmed) ||
        /^Or call in \(audio only\)/i.test(trimmed) ||
        /^Phone Conference ID:\s*\d+/i.test(trimmed) ||
        /^Learn More \| Meeting options/i.test(trimmed) ||
        /^Tap to join online:/i.test(trimmed)
      ) {
        // Stop capturing lines once boilerplate footer begins
        break;
      }

      // Skip standalone giant tracking/safe-link URLs (> 120 chars)
      if (/^https?:\/\/[^\s]{120,}$/i.test(trimmed)) {
        continue;
      }

      cleanLines.push(line);
    }

    return cleanLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /**
   * Helper to convert HTML description (including Microsoft Word/Outlook HTML) to clean plain text
   */
  convertHtmlToPlainText(html: string): string {
    if (!html) return '';

    let text = html;

    // 0. Pre-decode escaped HTML tags if present (e.g. &lt;img ... or &lt;p&gt;)
    if (/&lt;\/?[a-z!]/i.test(text)) {
      text = text
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/&apos;/gi, "'")
        .replace(/&amp;/gi, '&');
    }

    // 1. Strip CSS styles, scripts, head, and XML blocks first (handles unclosed/truncated tags)
    text = text.replace(/<style\b[^>]*>[\s\S]*?(?:<\/style>|$)/gi, '');
    text = text.replace(/<script\b[^>]*>[\s\S]*?(?:<\/script>|$)/gi, '');
    text = text.replace(/<head\b[^>]*>[\s\S]*?(?:<\/head>|$)/gi, '');
    text = text.replace(/<xml\b[^>]*>[\s\S]*?(?:<\/xml>|$)/gi, '');
    text = text.replace(/<!--[\s\S]*?(?:-->|$)/g, '');
    text = text.replace(/<!\[[\s\S]*?(?:\]>|$)/gi, '');

    // 2. Strip images, media, SVGs, and Office/VML tags (even if truncated without closing >)
    text = text.replace(/<(?:img|picture|svg|video|audio)\b[\s\S]*?(?:>|$)/gi, '');
    text = text.replace(/<\/?(?:v|o|w|m):[a-z0-9_-]+[\s\S]*?(?:>|$)/gi, '');

    // 3. Strip raw Data URIs, image attributes, and base64 strings
    text = text.replace(/data:[a-zA-Z0-9+.-]+\/[a-zA-Z0-9+.-]+;base64,[A-Za-z0-9+/=\s]+/gi, '');
    text = text.replace(/data-imagetype=["']?[^"'\s>]+["']?/gi, '');
    text = text.replace(/src=["']?data:[^"'>]+["']?/gi, '');
    text = text.replace(/cid:[a-zA-Z0-9._-]+/gi, '');

    // 4. Replace block level tags with newlines and format lists
    text = text.replace(/<br\s*\/?>/gi, '\n');
    text = text.replace(/<\/(p|div|tr|li|h[1-6]|table|blockquote)>/gi, '\n');
    text = text.replace(/<(p|div|tr|h[1-6]|blockquote)\b[^>]*>/gi, '\n');
    text = text.replace(/<li\b[^>]*>/gi, '\n• ');
    text = text.replace(/<hr\b[^>]*>/gi, '\n---\n');

    // 5. Strip all remaining HTML tags (both closed and unclosed tags at the end of truncated text)
    text = text.replace(/<[^>]+>/g, '');
    text = text.replace(/<[a-zA-Z/][^>]*$/g, '');

    // 6. Strip leftover long base64 chunks (60+ contiguous base64 characters)
    text = text.replace(/\b[A-Za-z0-9+/=]{60,}\b/g, '');

    // 7. Decode HTML entities (named and numeric)
    const entities: { [key: string]: string } = {
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&#39;': "'",
      '&apos;': "'",
      '&nbsp;': ' ',
      '&#160;': ' ',
      '&ndash;': '–',
      '&mdash;': '—',
      '&bull;': '•',
      '&hellip;': '…'
    };
    text = text.replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp|#160|ndash|mdash|bull|hellip);/gi, (match) => entities[match.toLowerCase()] || match);
    text = text.replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
    text = text.replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

    // 8. Strip Microsoft Teams & meeting boilerplate footers
    text = this.stripMeetingBoilerplate(text);

    // 9. Clean up excessive spacing
    return text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }

  /**
   * Checks if a Google Calendar event is a Worklog entry across various format iterations
   */
  isWorklogEvent(evt: any): boolean {
    if (!evt) return false;
    const summary = (evt.summary || '').trim();
    let desc = (evt.description || '').trim();
    if (desc.includes('<') || desc.includes('&')) {
      desc = this.convertHtmlToPlainText(desc);
    }

    // Direct app signatures in description
    if (
      desc.includes('Synced from Worklog') ||
      desc.includes('Worklog NewGen') ||
      desc.includes('📋 Worklog Entry') ||
      desc.includes('Worklog Entry') ||
      desc.includes('🆔 ID:') ||
      desc.includes('🔗 Public Reference Link:')
    ) {
      return true;
    }

    // Key metadata fields in description
    if (
      desc.includes('🎯 Project:') ||
      (desc.includes('⚡ Action:') && (desc.includes('⏱') || desc.includes('Hours:'))) ||
      (desc.includes('🏢 BU:') && desc.includes('Dept:'))
    ) {
      return true;
    }

    // The plain "Key: Value" block employees type themselves (Holding / Project Name / Module / ...)
    if (parseStructuredEventBlock(desc)) {
      return true;
    }

    // Summary prefix patterns like [Project], (Project), [Support MA], (Support MA), [Upgrade], (Upgrade), [Management], (Management), [OT / ...], (OT / ...)
    if (
      /^(\[|\()(?:\s*OT\s*\/)?\s*(?:Project|Support\s*MA|Support\s*Go-Live|Support|Upgrade|Management|Task|Other|E-Learning)(?:\s*\/[^)\]]+)?(\]|\))/i.test(summary)
    ) {
      return true;
    }

    return false;
  }

  /** True when the event description carries the employee-typed Key: Value block (see StructuredEventBlock). */
  hasStructuredBlock(evt: { description?: string | null } | null | undefined): boolean {
    if (!evt) return false;
    let desc = (evt.description || '').trim();
    if (desc.includes('<') || desc.includes('&')) {
      desc = this.convertHtmlToPlainText(desc);
    }
    return parseStructuredEventBlock(desc) !== null;
  }

  private _generateConsistentLogId(_eventId?: string): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * Parses the structured description string of a synced Google Calendar event
   * back into a valid col_worklog object format.
   */
  parseEventDescriptionToWorklog(evt: any, userId: string): any | null {
    if (!evt) return null;
    let desc = evt.description || '';
    const summary = (evt.summary || '').trim();

    // 0. Normalize HTML description to plain text
    if (desc.includes('<') || desc.includes('&')) {
      desc = this.convertHtmlToPlainText(desc);
    }

    if (!this.isWorklogEvent(evt)) {
      return null;
    }

    try {
      // The employee-typed Key: Value block, when present, is the source of truth for the classification fields
      const block = parseStructuredEventBlock(desc);

      // 1. Extract UUID or fallback so valid entries without embedded ID are NEVER dropped
      let logId: string | null = null;
      const idMatch = desc.match(/🆔\s*ID:\s*([0-9a-fA-F-]{36})/i);
      if (idMatch) {
        logId = idMatch[1];
      } else {
        const linkMatch = desc.match(/worklog\/share\/([0-9a-fA-F-]{36})/i);
        if (linkMatch) {
          logId = linkMatch[1];
        } else if (evt.extendedProperties?.private?.worklog_id) {
          logId = evt.extendedProperties.private.worklog_id;
        } else {
          logId = this._generateConsistentLogId(evt.id);
        }
      }

      // 2. Extract Project Type and OT from Summary / Description
      let parsedProjectType = 'Project';
      let isOT = desc.includes('Category: Overtime (OT)') || desc.includes('🔥') || /🔥\s*Category:\s*Overtime/i.test(desc);

      // Match [Type] or (Type) prefix from summary
      const typeMatch = summary.match(/^(\[|\()([^)]+)(\]|\))/);
      if (typeMatch) {
        let typeStr = typeMatch[2].trim();
        if (/^OT\s*[/:]/i.test(typeStr)) {
          isOT = true;
          typeStr = typeStr.replace(/^OT\s*[/:]\s*/i, '').trim();
        }
        if (typeStr) {
          parsedProjectType = typeStr;
        }
      } else if (/^OT\s*[/:]/i.test(summary)) {
        isOT = true;
      }

      if (block?.projectType) parsedProjectType = block.projectType;

      // Standardize project type names
      if (/^support\s*ma$/i.test(parsedProjectType)) parsedProjectType = 'Support MA';
      else if (/^support\s*go-?live$/i.test(parsedProjectType)) parsedProjectType = 'Support Go-Live';
      else if (/^upgrade$/i.test(parsedProjectType)) parsedProjectType = 'Upgrade';
      else if (/^management$/i.test(parsedProjectType)) parsedProjectType = 'Management';
      else if (/^project$/i.test(parsedProjectType)) parsedProjectType = 'Project';

      // 3. Extract Project Name
      let projectName = '';
      const projectMatch = desc.match(/🎯\s*Project:\s*([^\n]+)/i);
      if (projectMatch) {
        const rawProj = projectMatch[1].trim();
        projectName = rawProj.split(/<br\s*\/?>|\n/i)[0].replace(/<[^>]+>/g, '').trim() || 'Work Log';
      } else {
        // Fallback from summary
        const cleanSummary = summary.replace(/^(\[|\()[^)]+(\]|\))\s*/, '').trim();
        if (cleanSummary.includes(' - ')) {
          const parts = cleanSummary.split(' - ');
          projectName = parts[parts.length - 1].trim();
        } else if (cleanSummary) {
          projectName = cleanSummary;
        } else {
          projectName = 'Work Log';
        }
      }

      if (block?.projectName) projectName = block.projectName;

      // 4. Extract Module (📦 Module: ...)
      let moduleName: string | null = null;
      const moduleMatch = desc.match(/📦\s*Module:\s*([^\n]+)/i);
      if (moduleMatch) {
        const m = moduleMatch[1].trim();
        if (m && m !== 'None' && m !== 'N/A' && m !== '-') {
          moduleName = m;
        }
      }

      // 5. Extract BU and Dept (🏢 BU: ... | Dept: ...)
      let bu = '';
      let department = '';
      const buDeptMatch = desc.match(/🏢\s*BU:\s*([^|\n]+)(?:\s*\|\s*Dept:\s*([^\n]+))?/i);
      if (buDeptMatch) {
        bu = (buDeptMatch[1] || '').trim();
        department = (buDeptMatch[2] || '').trim();
        if (bu === 'N/A' || bu === '-') bu = '';
        if (department === 'N/A' || department === '-') department = '';
      }

      if (block) {
        if (block.module) moduleName = block.module;
        if (block.bu) bu = block.bu;
        if (block.department) department = block.department;
      }

      // 6. Extract Action Name (⚡ Action: ...)
      let actionName = 'Others';
      const actionMatch = desc.match(/⚡\s*Action:\s*([^\n]+)/i);
      if (actionMatch) {
        actionName = actionMatch[1].trim();
      } else {
        const cleanSummary = summary.replace(/^(\[|\()[^)]+(\]|\))\s*/, '').trim();
        if (cleanSummary.includes(' - ')) {
          actionName = cleanSummary.split(' - ')[0].trim();
        } else if (cleanSummary) {
          actionName = cleanSummary;
        }
      }

      if (block?.action) actionName = block.action;

      // 7. Extract Dates and Times from event object
      const startDateTime = evt.start?.dateTime || evt.start?.date;
      const endDateTime = evt.end?.dateTime || evt.end?.date;
      
      const work_date = startDateTime ? startDateTime.split('T')[0] : new Date().toISOString().split('T')[0];
      const start_time = startDateTime && startDateTime.includes('T') ? startDateTime.split('T')[1].slice(0, 8) : '08:00:00';
      const end_time = endDateTime && endDateTime.includes('T') ? endDateTime.split('T')[1].slice(0, 8) : '17:00:00';

      // 8. Extract Hours (⏱ Hours: 5.0h ...)
      let totalHours = 8.0;
      const hoursMatch = desc.match(/⏱️?\s*Hours?:\s*([0-9.]+)/i);
      if (hoursMatch) {
        totalHours = parseFloat(hoursMatch[1]);
      } else if (startDateTime && endDateTime && startDateTime.includes('T') && endDateTime.includes('T')) {
        const startMs = new Date(startDateTime).getTime();
        const endMs = new Date(endDateTime).getTime();
        const diffHours = Math.max(0, (endMs - startMs) / (1000 * 60 * 60));
        totalHours = diffHours >= 5 ? Math.max(1, diffHours - 1) : diffHours;
      } else {
        totalHours = 8.0;
      }
      totalHours = (!isNaN(totalHours) && totalHours > 0)
        ? Math.min(24.0, Math.max(0.25, Math.round(totalHours * 100) / 100))
        : 8.0;

      // Determine break_time: if difference between start & end is > totalHours, break_time was true
      let breakTime = false;
      if (startDateTime && endDateTime && startDateTime.includes('T') && endDateTime.includes('T')) {
        const startMs = new Date(startDateTime).getTime();
        const endMs = new Date(endDateTime).getTime();
        const diffHours = (endMs - startMs) / (1000 * 60 * 60);
        if (Math.abs(diffHours - (totalHours + 1)) < 0.2) {
          breakTime = true;
        }
      }

      // 9. Extract Description (supports 📝, 🪄, 📖, ✏️, 💬, or lines after Action)
      let description = '';
      const descLines = desc.split('\n');
      
      const noteLineIndex = descLines.findIndex((line: string) => 
        /^(?:📝|🪄|📖|✏️|💬|📌|📄|•|-)\s+/.test(line.trim()) &&
        !line.includes('Worklog Entry') &&
        !line.includes('Project Background') &&
        !line.includes('Synced from') &&
        !line.includes('Category:')
      );

      if (noteLineIndex !== -1) {
        const remaining = descLines.slice(noteLineIndex);
        const endDividerIndex = remaining.findIndex((line: string, i: number) => 
          i > 0 && (
            /^[━─\-_=~]{3,}/.test(line.trim()) ||
            line.includes('🆔 ID:') ||
            line.includes('📌 Synced from') ||
            line.includes('🔗 Public')
          )
        );
        const selectedLines = endDividerIndex !== -1 ? remaining.slice(0, endDividerIndex) : remaining;
        description = selectedLines.join('\n').replace(/^(?:📝|🪄|📖|✏️|💬|📌|📄|•|-)\s*/, '').trim();
      } else {
        const actionLineIndex = descLines.findIndex((line: string) => line.includes('⚡ Action:'));
        if (actionLineIndex !== -1 && actionLineIndex + 1 < descLines.length) {
          const linesAfterAction = descLines.slice(actionLineIndex + 1);
          const nextDivider = linesAfterAction.findIndex((line: string) => 
            /^[━─\-_=~]{3,}/.test(line.trim()) ||
            line.includes('🆔 ID:') ||
            line.includes('📌 Synced from') ||
            line.includes('🔗 Public') ||
            line.includes('🔥 Category:')
          );
          const candidateLines = nextDivider !== -1 ? linesAfterAction.slice(0, nextDivider) : linesAfterAction;
          const cleanNotes = candidateLines
            .filter((l: string) => !l.includes('🔥 Category:') && !l.includes('🆔 ID:'))
            .join('\n')
            .replace(/^(?:📝|🪄|📖|✏️|💬|📌|📄|•|-)\s*/, '')
            .trim();
          if (cleanNotes && cleanNotes !== 'No description') {
            description = cleanNotes;
          }
        }
      }

      if (!description && desc) {
        const rawClean = this.convertHtmlToPlainText(desc);
        if (rawClean && rawClean !== 'No description' && rawClean !== '📝 No description') {
          description = rawClean;
        }
      }

      if (description === 'No description' || description === '📝 No description') {
        description = '';
      }

      // With the Key: Value block, everything outside it is the work note (the block itself is not repeated in it)
      if (block) description = block.remainingText;

      return {
        id: logId,
        user_id: userId,
        work_date,
        start_time,
        end_time,
        break_time: breakTime,
        total_hours: totalHours,
        project_name: projectName,
        project_type: parsedProjectType,
        module: moduleName,
        bu,
        department,
        action_name: actionName,
        description,
        channel: 'Web App',
        is_ot: isOT,
        gcal_event_id: evt.id,
        // Only the Key: Value block carries these two; the emoji format never did
        ...(block?.holding ? { holding: block.holding } : {}),
        ...(block?.departmentOperator ? { department_operator: block.departmentOperator } : {})
      };
    } catch (err) {
      console.warn('[GCal Recovery] Failed to parse event:', evt.id, err);
      return null;
    }
  }

  /**
   * Scan and recover missing worklogs from Google Calendar events for the month range
   */
  async recoverWorklogsFromGCal(userId: string, calendarId: string, monthStart: string, monthEnd: string): Promise<{ total: number; recovered: number; updated: number }> {
    // 1. Fetch all events from Google Calendar for the month
    const allEvents = await this.listEventsForRange(userId, calendarId, monthStart, monthEnd);
    
    // 2. Filter and parse events created by the app
    const parsedLogs: any[] = [];
    allEvents.forEach(evt => {
      const parsed = this.parseEventDescriptionToWorklog(evt, userId);
      if (parsed) {
        parsedLogs.push(parsed);
      }
    });

    if (parsedLogs.length === 0) {
      return { total: 0, recovered: 0, updated: 0 };
    }

    // 3. Query the database to find which IDs or GCal Event IDs already exist in col_worklog
    const parsedIds = parsedLogs.map(l => l.id).filter(Boolean);
    const parsedGcalIds = parsedLogs.map(l => l.gcal_event_id).filter(Boolean);

    const existingLogsMap = new Map<string, string>(); // id -> project_type
    const existingIdSet = new Set<string>();
    const existingGcalIdSet = new Set<string>();

    if (parsedIds.length > 0) {
      const { data: logsById, error: err1 } = await supabase
        .from('col_worklog')
        .select('id, gcal_event_id, project_type')
        .in('id', parsedIds);
      
      if (err1) console.warn('[GCal Recovery] Error checking existing IDs:', err1);
      (logsById || []).forEach(l => {
        if (l.id) {
          existingIdSet.add(l.id);
          existingLogsMap.set(l.id, l.project_type || '');
        }
        if (l.gcal_event_id) {
          existingGcalIdSet.add(l.gcal_event_id);
        }
      });
    }

    if (parsedGcalIds.length > 0) {
      const { data: logsByGcal, error: err2 } = await supabase
        .from('col_worklog')
        .select('id, gcal_event_id, project_type')
        .in('gcal_event_id', parsedGcalIds);
      
      if (err2) console.warn('[GCal Recovery] Error checking existing GCal IDs:', err2);
      (logsByGcal || []).forEach(l => {
        if (l.id) {
          existingIdSet.add(l.id);
          existingLogsMap.set(l.id, l.project_type || '');
        }
        if (l.gcal_event_id) {
          existingGcalIdSet.add(l.gcal_event_id);
        }
      });
    }
    
    // 4. Filter out the ones that already exist in DB
    const missingLogs = parsedLogs.filter(l => !existingIdSet.has(l.id) && (!l.gcal_event_id || !existingGcalIdSet.has(l.gcal_event_id)));
    const logsNeedingTypeUpdate = parsedLogs.filter(l => {
      if (!existingLogsMap.has(l.id)) return false;
      const currentType = existingLogsMap.get(l.id);
      return !currentType || (currentType === 'Project' && l.project_type !== 'Project');
    });

    let updatedCount = 0;
    if (logsNeedingTypeUpdate.length > 0) {
      for (const logToUpdate of logsNeedingTypeUpdate) {
        const { error: updateErr } = await supabase
          .from('col_worklog')
          .update({ project_type: logToUpdate.project_type, module: logToUpdate.module })
          .eq('id', logToUpdate.id);
        if (!updateErr) {
          updatedCount++;
        }
      }
    }

    if (missingLogs.length === 0) {
      return { total: parsedLogs.length, recovered: 0, updated: updatedCount };
    }


    // 5. Build full records including required mapping fallbacks for holding, department_operator, etc.
    // Fetch user details first to assign default holding/role mappings
    const { data: dbUser } = await supabase
      .from('users')
      .select('emp_id, active_workspace_id, nickname, full_name')
      .eq('id', userId)
      .maybeSingle();

    const workspaceId = dbUser?.active_workspace_id || 'a59b2075-8ce6-4b95-a4df-1e8ea36a0001';
    
    // Query mapping rules
    const { data: userMapping } = await supabase
      .from('tb_map_user_role')
      .select('*')
      .eq('user_id', userId)
      .limit(1)
      .maybeSingle();

    const defaultHolding = userMapping?.holding || 'Double A';
    const defaultRole = userMapping?.department_operator || 'IMP';

    // Fetch existing projects from registry to check/add in memory
    const { data: allProjects, error: projFetchErr } = await supabase
      .from('tb_project_registry')
      .select('id, project_name');
    
    if (projFetchErr) {
      throw new Error(`Failed to fetch project registry: ${projFetchErr.message}`);
    }

    const projectsMap = new Map<string, string>(); // name -> id
    allProjects.forEach(p => projectsMap.set(p.project_name.toLowerCase(), p.id));

    // Fetch existing project structure mappings
    const { data: allMappings, error: mapFetchErr } = await supabase
      .from('tb_map_project_structure')
      .select('id, project_name, module, project_type, holding, department_operator')
      .eq('workspace_id', workspaceId);

    if (mapFetchErr) {
      throw new Error(`Failed to fetch project structure mappings: ${mapFetchErr.message}`);
    }

    const getMappingKey = (projName: string, mod: string | null, type: string, hold: string, deptOp: string) => {
      return `${projName.toLowerCase()}|${(mod || '').toLowerCase()}|${type.toLowerCase()}|${hold.toLowerCase()}|${deptOp.toLowerCase()}`;
    };

    const mappingsSet = new Set<string>();
    allMappings.forEach(m => {
      mappingsSet.add(getMappingKey(m.project_name, m.module, m.project_type || '', m.holding || '', m.department_operator || ''));
    });

    // Ensure projects and mappings exist for all missingLogs
    for (const log of missingLogs) {
      const lowerProjName = log.project_name.toLowerCase();
      let projectId = projectsMap.get(lowerProjName);

      // 1. If project doesn't exist in registry, create it!
      if (!projectId) {
        console.log(`[Auto-provision] Creating missing project in registry: ${log.project_name}`);
        const { data: newProj, error: newProjErr } = await supabase
          .from('tb_project_registry')
          .insert({
            project_name: log.project_name,
            project_type: 'other',
            status: 'active',
            workspace_id: workspaceId
          })
          .select('id')
          .maybeSingle();

        if (newProjErr) {
          console.warn(`[Auto-provision] Failed to create project ${log.project_name}:`, newProjErr);
        } else if (newProj) {
          projectId = newProj.id;
          projectsMap.set(lowerProjName, newProj.id);
        }
      }

      // Assign projectId to the log payload
      log.project_id = projectId || null;

      // 2. If project mapping doesn't exist in tb_map_project_structure, create it!
      const mappingKey = getMappingKey(
        log.project_name,
        log.module || null,
        log.project_type || 'Project',
        defaultHolding,
        defaultRole
      );

      if (!mappingsSet.has(mappingKey)) {
        console.log(`[Auto-provision] Creating missing structure mapping: ${log.project_name} -> ${log.module || 'None'}`);
        const { error: newMapErr } = await supabase
          .from('tb_map_project_structure')
          .insert({
            workspace_id: workspaceId,
            project_id: projectId || null,
            project_name: log.project_name,
            project_type: log.project_type || 'Project',
            module: log.module || null,
            holding: defaultHolding,
            department_operator: defaultRole,
            bu: log.bu || '-',
            department: log.department || '-'
          });

        if (newMapErr) {
          console.warn(`[Auto-provision] Failed to create mapping:`, newMapErr);
        } else {
          mappingsSet.add(mappingKey);
        }
      }
    }

    const inserts = missingLogs.map(log => ({
      ...log,
      holding: defaultHolding,
      department_operator: defaultRole,
      project_type: log.project_type || (log.project_name === 'TeamOps' || log.project_name === 'Policy' ? 'Management' : 'Project'),
      workspace_id: workspaceId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    // 6. Insert missing records back into database in batches of 50
    const batchSize = 50;
    for (let i = 0; i < inserts.length; i += batchSize) {
      const batch = inserts.slice(i, i + batchSize);
      const { error: insertErr } = await supabase
        .from('col_worklog')
        .insert(batch);
      
      if (insertErr) {
        throw new Error(`Failed to restore batch starting at index ${i}: ${insertErr.message}`);
      }
    }

    return {
      total: parsedLogs.length,
      recovered: inserts.length,
      updated: updatedCount
    };
  }
}

export const googleCalendar = new GoogleCalendarService();

// ==========================================
// Database Transaction Sync Trigger
// ==========================================

export async function syncWorklogToGCal(logId: string, action: 'insert' | 'update'): Promise<boolean> {
  try {
    // 1. Fetch worklog details
    const { data: log, error: logErr } = await supabase
      .from('col_worklog')
      .select('*')
      .eq('id', logId)
      .maybeSingle();

    if (logErr || !log) {
      console.warn('[GCal Sync] Worklog not found:', logErr);
      return false;
    }

    // 2. Fetch user settings
    const { data: user, error: userErr } = await supabase
      .from('users')
      .select('gcal_sync_enabled, gcal_calendar_id')
      .eq('id', log.user_id)
      .maybeSingle();

    if (userErr || !user || !user.gcal_sync_enabled) {
      // Sync is not enabled
      return false;
    }

    // 3. Verify client-side token exists and is valid
    const token = await googleCalendar.getAccessTokenAsync(log.user_id);
    if (!token) {
      // Re-throw so callers can show a toast to reconnect Google Calendar
      throw new Error('Google Calendar session expired. Please reconnect in Profile settings.');
    }

    const calendarId = user.gcal_calendar_id || 'primary';

    // 4. Fetch project description
    let projectDescription = '';
    if (log.project_name) {
      try {
        const { data: projData } = await supabase
          .from('tb_map_project_structure')
          .select('project_description')
          .eq('project_name', log.project_name)
          .eq('holding', log.holding)
          .eq('department_operator', log.department_operator)
          .limit(1)
          .maybeSingle();
        if (projData?.project_description) {
          projectDescription = projData.project_description;
        }
      } catch (err) {
        console.warn('[GCal Sync] Failed to fetch project description context:', err);
      }
    }

    // 5. Build event payload
    let typeColorHex: string | null = null;
    try {
      typeColorHex = lookupTypeColor(await fetchProjectTypeColors(log.workspace_id), log.project_type);
    } catch (err) {
      console.warn('[GCal Sync] Failed to load project type colours:', err);
    }
    const payload = googleCalendar.buildEventPayload(
      log,
      log.project_name || 'Work Log',
      log.action_name || 'Work Log Entry',
      projectDescription,
      typeColorHex
    );

    let eventId = log.gcal_event_id;
    let finalAction = action;

    // Check if event already exists on Google Calendar by matching summary or content details
    // to prevent duplicate creation on calendar
    if (!eventId || finalAction === 'insert') {
      console.log('[GCal Sync] Checking existing calendar events for date:', log.work_date);
      const existingEvents = await googleCalendar.listEventsForDay(log.user_id, calendarId, log.work_date);
      
      // Read the ID stamp from the RAW description: convertHtmlToPlainText() truncates at the first
      // meeting-boilerplate line (e.g. a pasted Meet/Teams link or a "-----" divider in the worklog's own
      // description), which would drop the trailing "🆔 ID:" line and make a stamped event look unstamped.
      const startMs = new Date(`${payload.start.dateTime}+07:00`).getTime();
      const endMs = new Date(`${payload.end.dateTime}+07:00`).getTime();
      const sameSlot = (evt: { start?: { dateTime?: string }; end?: { dateTime?: string } }) =>
        new Date(evt.start?.dateTime ?? '').getTime() === startMs &&
        new Date(evt.end?.dateTime ?? '').getTime() === endMs;

      let match = existingEvents.find((evt) => (evt.description || '').includes(log.id));

      if (!match) {
        // Fallback for legacy events that carry no ID stamp: same title/project+action AND the same
        // time slot, and not already linked to a different worklog.
        for (const evt of existingEvents) {
          const rawDesc: string = evt.description || '';
          if (/🆔\s*ID:/.test(rawDesc) || !sameSlot(evt)) continue;
          const cleanDesc = googleCalendar.convertHtmlToPlainText(rawDesc);
          const titleMatch = evt.summary === payload.summary;
          const descMatch = cleanDesc.includes(`🎯 Project: ${log.project_name}`) &&
            cleanDesc.includes(`⚡ Action: ${log.action_name}`);
          if (!titleMatch && !descMatch) continue;

          const { data: linked } = await supabase
            .from('col_worklog')
            .select('id')
            .eq('gcal_event_id', evt.id)
            .neq('id', log.id)
            .limit(1);
          if (linked && linked.length > 0) continue;

          match = evt;
          break;
        }
      }

      if (match) {
        console.log('[GCal Sync] Found matching event on Google Calendar, linking event ID:', match.id);
        eventId = match.id;
        finalAction = 'update';
        
        // Link and store the event ID in our database
        await supabase
          .from('col_worklog')
          .update({ gcal_event_id: match.id })
          .eq('id', logId)
          .eq('workspace_id', log.workspace_id);
      }
    }

    if (finalAction === 'insert' || !eventId) {
      // Create new event
      console.log('[GCal Sync] Creating event in Google Calendar...');
      const newEventId = await googleCalendar.createEvent(log.user_id, calendarId, payload);
      
      // Save event ID back to DB
      await supabase
        .from('col_worklog')
        .update({ gcal_event_id: newEventId })
        .eq('id', logId)
        .eq('workspace_id', log.workspace_id);
      
      console.log('[GCal Sync] Event created successfully:', newEventId);
    } else {
      // Update existing event
      console.log('[GCal Sync] Updating event in Google Calendar:', eventId);
      try {
        await googleCalendar.updateEvent(log.user_id, calendarId, eventId, payload);
        console.log('[GCal Sync] Event updated successfully.');
      } catch (err: any) {
        if (err.message && (err.message.includes('Not Found') || err.message.includes('404'))) {
          // Event was deleted, recreate it
          console.warn('[GCal Sync] Event not found on Google Calendar, recreating...');
          const newEventId = await googleCalendar.createEvent(log.user_id, calendarId, payload);
          await supabase
            .from('col_worklog')
            .update({ gcal_event_id: newEventId })
            .eq('id', logId)
            .eq('workspace_id', log.workspace_id);
        } else {
          throw err;
        }
      }
    }
    return true;
  } catch (err) {
    console.error('[GCal Sync] Error syncing worklog:', err);
    return false;
  }
}
