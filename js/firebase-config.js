// Firebase Realtime Database 設定檔
// ------------------------------------------------------------------
// 步驟：
// 1. 到 https://console.firebase.google.com/ 建立免費專案
// 2. 左側選單「建構 -> Realtime Database -> 建立資料庫 -> 以測試模式啟動」
// 3. 在「專案設定 -> 一般 -> 您的應用程式 -> 網頁 (</>)」複製 firebaseConfig
// 4. 將以下內容替換成你的設定，git push 後所有朋友開啟 GitHub Pages 就會自動連線！
//
// 註：如果先不填寫，也能直接在遊戲的「對戰大廳」貼上設定，或用「本機多分頁測試」立刻試玩。

export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  databaseURL: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

const STORAGE_KEY = 'valo_ar_firebase_config';

export function getFirebaseConfig() {
  // 1. Check URL ?fb=<base64> (allows host to share a ready-to-play link!)
  try {
    const params = new URLSearchParams(window.location.search);
    const fbParam = params.get('fb');
    if (fbParam) {
      const decoded = JSON.parse(atob(fbParam));
      if (decoded && decoded.databaseURL) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(decoded));
        return decoded;
      }
    }
  } catch {
    // ignore malformed param
  }

  // 2. Check hardcoded repo config first if configured
  if (DEFAULT_FIREBASE_CONFIG.databaseURL && DEFAULT_FIREBASE_CONFIG.apiKey) {
    return DEFAULT_FIREBASE_CONFIG;
  }

  // 3. Check saved in-app config in localStorage
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.databaseURL) return parsed;
    }
  } catch {
    // ignore
  }

  return null;
}

export function saveFirebaseConfig(configObj) {
  if (!configObj || !configObj.databaseURL) {
    throw new Error('設定中必須包含 databaseURL（例如 https://xxx-default-rtdb.firebaseio.com）');
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(configObj));
}

export function clearFirebaseConfig() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Parses either raw JSON or a JS snippet copied directly from Firebase Console
 * (e.g. `const firebaseConfig = { apiKey: "...", databaseURL: "..." };`)
 */
export function parseFirebaseConfigInput(rawText) {
  const txt = (rawText || '').trim();
  if (!txt) throw new Error('請貼上 Firebase 設定或 Realtime Database URL');

  // Shortcut: user pasted just a databaseURL (works with Realtime DB REST/SDK!)
  if (/^https:\/\/.+firebaseio\.com\/?$/i.test(txt) || /^https:\/\/.+firebasedatabase\.app\/?$/i.test(txt)) {
    return { databaseURL: txt.replace(/\/$/, ''), apiKey: 'demo-rtdb', projectId: 'valo-ar' };
  }

  // Try strict JSON first
  try {
    const obj = JSON.parse(txt);
    if (obj && obj.databaseURL) return obj;
  } catch {
    // Try extracting JS object keys from Firebase Console snippet
  }

  const keys = ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
  const extracted = {};
  for (const k of keys) {
    const re = new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']+)["']`);
    const m = txt.match(re);
    if (m) extracted[k] = m[1];
  }

  if (!extracted.databaseURL) {
    throw new Error('找不到 databaseURL，請確認已建立 Realtime Database 並複製完整設定');
  }
  return extracted;
}
