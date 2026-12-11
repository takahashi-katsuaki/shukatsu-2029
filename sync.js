/* =========================================================
   キャリパス29 — Gmail（Googleアカウント）ログイン ＆ PC⇔iPhone クラウド同期エンジン
   ・Google Identity Services (OAuth 2.0) + Google Drive appDataFolder（本人専用クラウド）
   ・GoogleカレンダーAPI 自動登録対応
   ・iPhoneワンタップClient ID共有URL (?gclient=...) ＆ 即時同期コード (CP29:...)
   ========================================================= */
(function (global) {
  'use strict';

  const CLIENT_ID_KEY = 'careerpath29_google_client_id';
  const TOKEN_SESSION_KEY = 'careerpath29_google_token_cache';
  const CLOUD_FILE_NAME = 'careerpath29-cloud-state.json';
  const OAUTH_SCOPES = [
    'openid',
    'email',
    'profile',
    'https://www.googleapis.com/auth/drive.appdata',
    'https://www.googleapis.com/auth/calendar.events'
  ].join(' ');

  let accessToken = null;
  let tokenExpiresAt = 0;
  let cloudFileId = null;
  let syncStatus = 'idle'; // 'idle' | 'syncing' | 'synced' | 'error'
  let lastSyncError = '';
  let pushTimer = null;

  // Restore token during same browser tab session if still valid
  try {
    const cached = JSON.parse(sessionStorage.getItem(TOKEN_SESSION_KEY) || 'null');
    if (cached && cached.token && cached.expiresAt > Date.now() + 60000) {
      accessToken = cached.token;
      tokenExpiresAt = cached.expiresAt;
    }
  } catch {}

  function getClientId() {
    try {
      return (localStorage.getItem(CLIENT_ID_KEY) || '').trim();
    } catch {
      return '';
    }
  }

  function setClientId(id) {
    try {
      const clean = String(id || '').trim();
      if (clean) localStorage.setItem(CLIENT_ID_KEY, clean);
      else localStorage.removeItem(CLIENT_ID_KEY);
    } catch {}
  }

  // Auto-import ?gclient=xxxx from shareable iPhone setup link
  function consumeClientIdFromUrl() {
    try {
      const url = new URL(window.location.href);
      const gc = url.searchParams.get('gclient');
      if (gc && gc.trim().length > 10) {
        setClientId(gc.trim());
        url.searchParams.delete('gclient');
        window.history.replaceState({}, '', url.toString());
        return true;
      }
    } catch {}
    return false;
  }

  function buildIphoneConfigLink() {
    const cid = getClientId();
    const base = window.location.origin + window.location.pathname;
    if (!cid) return base;
    return `${base}?gclient=${encodeURIComponent(cid)}`;
  }

  function isTokenValid() {
    return !!(accessToken && Date.now() < tokenExpiresAt - 30000);
  }

  function getStatus() {
    return {
      connected: isTokenValid(),
      status: syncStatus,
      error: lastSyncError,
      clientId: getClientId()
    };
  }

  function saveToken(token, expiresInSec) {
    accessToken = token;
    tokenExpiresAt = Date.now() + Math.max(300, Number(expiresInSec || 3500)) * 1000;
    try {
      sessionStorage.setItem(TOKEN_SESSION_KEY, JSON.stringify({
        token: accessToken,
        expiresAt: tokenExpiresAt
      }));
    } catch {}
  }

  function signOut() {
    const oldToken = accessToken;
    accessToken = null;
    tokenExpiresAt = 0;
    cloudFileId = null;
    syncStatus = 'idle';
    lastSyncError = '';
    try { sessionStorage.removeItem(TOKEN_SESSION_KEY); } catch {}
    if (oldToken && global.google && global.google.accounts && global.google.accounts.oauth2) {
      try { global.google.accounts.oauth2.revoke(oldToken, () => {}); } catch {}
    }
  }

  function requestGoogleLogin(opts) {
    const options = opts || {};
    const clientId = (options.clientId || getClientId()).trim();
    return new Promise((resolve, reject) => {
      if (!clientId) {
        reject(new Error('CLIENT_ID_MISSING'));
        return;
      }
      if (!global.google || !global.google.accounts || !global.google.accounts.oauth2) {
        reject(new Error('GIS_NOT_LOADED'));
        return;
      }
      setClientId(clientId);
      const tokenClient = global.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: OAUTH_SCOPES,
        hint: options.hintEmail || undefined,
        callback: async (resp) => {
          if (resp.error || !resp.access_token) {
            reject(new Error(resp.error_description || resp.error || 'LOGIN_CANCELLED'));
            return;
          }
          saveToken(resp.access_token, resp.expires_in);
          try {
            const uRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${accessToken}` }
            });
            const profile = uRes.ok ? await uRes.json() : {};
            resolve({
              email: profile.email || '',
              name: profile.name || '',
              picture: profile.picture || ''
            });
          } catch {
            resolve({ email: '', name: '', picture: '' });
          }
        }
      });
      tokenClient.requestAccessToken({ prompt: options.prompt || 'select_account' });
    });
  }

  async function findCloudFile() {
    if (!isTokenValid()) throw new Error('NOT_SIGNED_IN');
    const q = encodeURIComponent(`name='${CLOUD_FILE_NAME}' and trashed=false`);
    const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)&pageSize=5`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (res.status === 401) {
      signOut();
      throw new Error('TOKEN_EXPIRED');
    }
    if (!res.ok) throw new Error(`DRIVE_LIST_ERR_${res.status}`);
    const data = await res.json();
    const files = data.files || [];
    if (files.length > 0) {
      cloudFileId = files[0].id;
      return files[0];
    }
    cloudFileId = null;
    return null;
  }

  async function downloadCloudState(fileId) {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw new Error(`DRIVE_GET_ERR_${res.status}`);
    return await res.json();
  }

  async function uploadCloudState(payloadObj) {
    if (!isTokenValid()) throw new Error('NOT_SIGNED_IN');
    const jsonStr = JSON.stringify(payloadObj);

    if (!cloudFileId) {
      const existing = await findCloudFile();
      if (existing) cloudFileId = existing.id;
    }

    if (cloudFileId) {
      const res = await fetch(
        `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(cloudFileId)}?uploadType=media`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json; charset=UTF-8'
          },
          body: jsonStr
        }
      );
      if (!res.ok) throw new Error(`DRIVE_PATCH_ERR_${res.status}`);
      return await res.json();
    }

    // Create new file inside private appDataFolder
    const boundary = 'cp29_sync_boundary_' + Date.now();
    const metadata = JSON.stringify({
      name: CLOUD_FILE_NAME,
      parents: ['appDataFolder']
    });
    const body =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${metadata}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${jsonStr}\r\n` +
      `--${boundary}--`;

    const res = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body
      }
    );
    if (!res.ok) throw new Error(`DRIVE_CREATE_ERR_${res.status}`);
    const created = await res.json();
    cloudFileId = created.id;
    return created;
  }

  function extractSyncablePayload(state) {
    return {
      schemaVersion: 4,
      updatedAt: (state.sync && state.sync.updatedAt) || new Date().toISOString(),
      profile: state.profile,
      reminderSettings: state.reminderSettings,
      gcal: {
        autoSync: !!(state.gcal && state.gcal.autoSync),
        syncedCount: (state.gcal && state.gcal.syncedCount) || 0,
        lastSyncAt: (state.gcal && state.gcal.lastSyncAt) || null
      },
      companies: state.companies,
      events: state.events,
      esList: state.esList,
      pet: state.pet
    };
  }

  async function syncBidirectional(localState, mode, callbacks) {
    const cb = callbacks || {};
    if (!isTokenValid()) return { action: 'skipped', reason: 'NOT_SIGNED_IN' };

    syncStatus = 'syncing';
    lastSyncError = '';
    if (cb.onStatusChange) cb.onStatusChange(getStatus());

    try {
      const file = await findCloudFile();
      const localTs = Date.parse((localState.sync && localState.sync.updatedAt) || 0) || 0;

      if (!file) {
        if (mode === 'pull') {
          syncStatus = 'synced';
          if (cb.onStatusChange) cb.onStatusChange(getStatus());
          return { action: 'empty_cloud' };
        }
        await uploadCloudState(extractSyncablePayload(localState));
        syncStatus = 'synced';
        if (cb.onStatusChange) cb.onStatusChange(getStatus());
        return { action: 'pushed' };
      }

      if (mode === 'push') {
        await uploadCloudState(extractSyncablePayload(localState));
        syncStatus = 'synced';
        if (cb.onStatusChange) cb.onStatusChange(getStatus());
        return { action: 'pushed' };
      }

      const remote = await downloadCloudState(file.id);
      const remoteTs = Date.parse((remote && remote.updatedAt) || 0) || 0;

      if (mode === 'pull' || remoteTs > localTs + 1000) {
        syncStatus = 'synced';
        if (cb.onStatusChange) cb.onStatusChange(getStatus());
        return { action: 'pulled', remote };
      }

      if (localTs > remoteTs + 1000) {
        await uploadCloudState(extractSyncablePayload(localState));
        syncStatus = 'synced';
        if (cb.onStatusChange) cb.onStatusChange(getStatus());
        return { action: 'pushed' };
      }

      syncStatus = 'synced';
      if (cb.onStatusChange) cb.onStatusChange(getStatus());
      return { action: 'up_to_date' };
    } catch (err) {
      syncStatus = 'error';
      lastSyncError = err && err.message ? err.message : 'SYNC_ERROR';
      if (cb.onStatusChange) cb.onStatusChange(getStatus());
      throw err;
    }
  }

  function scheduleAutoPush(getStateFn, callbacks) {
    if (!isTokenValid()) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushTimer = null;
      const st = getStateFn();
      if (!st) return;
      syncBidirectional(st, 'push', callbacks).catch(() => {});
    }, 1500);
  }

  async function pushEventToGoogleCalendar(ev, companyName) {
    if (!isTokenValid()) return { ok: false, reason: 'NOT_SIGNED_IN' };
    const startDt = new Date(ev.dateTime);
    const endDt = ev.endDateTime ? new Date(ev.endDateTime) : new Date(startDt.getTime() + 3600000);
    const body = {
      summary: `【${ev.type}】${companyName}｜${ev.title}`,
      location: ev.location || 'オンライン',
      description: `キャリパス29 自動同期\n企業: ${companyName}\nURL: ${ev.url || '-'}\nメモ: ${ev.note || '-'}`,
      start: { dateTime: startDt.toISOString(), timeZone: 'Asia/Tokyo' },
      end: { dateTime: endDt.toISOString(), timeZone: 'Asia/Tokyo' },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 1440 },
          { method: 'popup', minutes: 60 }
        ]
      }
    };
    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    return { ok: res.ok, status: res.status };
  }

  // Zero-setup Instant PC <-> iPhone Sync Code (UTF-8 Safe Base64)
  function encodeSyncCode(state) {
    const payload = extractSyncablePayload(state);
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return 'CP29:' + btoa(bin);
  }

  function decodeSyncCode(rawStr) {
    const clean = String(rawStr || '').trim();
    if (!clean) throw new Error('コードが空です');
    let b64 = clean;
    if (b64.startsWith('CP29:')) b64 = b64.slice(5);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || !Array.isArray(parsed.companies)) {
      throw new Error('キャリパス29の同期コードではありません');
    }
    return parsed;
  }

  global.CareerSync = {
    getClientId,
    setClientId,
    consumeClientIdFromUrl,
    buildIphoneConfigLink,
    isTokenValid,
    getStatus,
    requestGoogleLogin,
    signOut,
    syncBidirectional,
    scheduleAutoPush,
    pushEventToGoogleCalendar,
    encodeSyncCode,
    decodeSyncCode,
    extractSyncablePayload
  };
})(window);
