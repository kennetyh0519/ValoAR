// Real-Time Multiplayer PvP Engine (2-6 Players)
// Supports:
//   1. Firebase Realtime Database (Cross-phone Internet PvP on GitHub Pages)
//   2. Local BroadcastChannel (Instant Multi-Tab Testing with zero setup)

import { getFirebaseConfig } from './firebase-config.js';

export const SHIRT_COLORS = [
  { id: 'red',    label: '紅色上衣', hex: '#e63946', rgb: [210, 48, 58] },
  { id: 'blue',   label: '藍色上衣', hex: '#2563eb', rgb: [45, 98, 215] },
  { id: 'green',  label: '綠色上衣', hex: '#16a34a', rgb: [36, 155, 76] },
  { id: 'yellow', label: '黃色上衣', hex: '#eab308', rgb: [220, 185, 35] },
  { id: 'purple', label: '紫色上衣', hex: '#9333ea', rgb: [135, 58, 210] },
  { id: 'white',  label: '白色/淺色', hex: '#f1f5f9', rgb: [225, 228, 232] },
  { id: 'black',  label: '黑色/深色', hex: '#1e293b', rgb: [34, 38, 46] },
];

export const MAX_PLAYERS = 6;

function genId(prefix = 'p') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export class MultiplayerManager {
  constructor() {
    this.backend = 'firebase'; // 'firebase' | 'local'
    this.connected = false;
    this.roomCode = null;
    this.myId = sessionStorage.getItem('valo_ar_pid') || genId('p');
    sessionStorage.setItem('valo_ar_pid', this.myId);

    this.room = null; // { meta, players }
    this.processedEvents = new Set();

    // Callbacks
    this.onStateChange = null;
    this.onEvent = null;
    this.onError = null;

    // Firebase handles
    this.fbApp = null;
    this.fbDb = null;
    this.fbMod = null;
    this.fbUnsubs = [];

    // Local BroadcastChannel handle
    this.bc = null;

    // Host timers
    this._phaseTimer = null;
  }

  get isHost() {
    return !!(this.room && this.room.meta && this.room.meta.hostId === this.myId);
  }

  get me() {
    return this.room && this.room.players ? this.room.players[this.myId] || null : null;
  }

  get playersList() {
    if (!this.room || !this.room.players) return [];
    return Object.values(this.room.players).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  }

  get opponents() {
    const me = this.me;
    if (!me) return [];
    const mode = this.room?.meta?.mode || 'team';
    return this.playersList.filter((p) => {
      if (p.id === this.myId) return false;
      if (mode === 'team' && p.team === me.team) return false;
      return true;
    });
  }

  get aliveOpponents() {
    return this.opponents.filter((p) => p.alive);
  }

  // ---- Firebase Initialization ----
  async _ensureFirebase() {
    const cfg = getFirebaseConfig();
    if (!cfg || !cfg.databaseURL) {
      throw new Error('尚未設定 Firebase Realtime Database！請先在下方貼上 Firebase 設定，或切換為「本機多分頁測試」。');
    }

    if (!this.fbMod) {
      const [appMod, dbMod] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js'),
      ]);
      this.fbMod = { ...appMod, ...dbMod };
    }

    const existing = this.fbMod.getApps().find((a) => a.name === 'valo-ar');
    if (existing) {
      // Recreate if databaseURL changed
      if (existing.options.databaseURL !== cfg.databaseURL) {
        await this.fbMod.deleteApp(existing);
        this.fbApp = this.fbMod.initializeApp(cfg, 'valo-ar');
      } else {
        this.fbApp = existing;
      }
    } else {
      this.fbApp = this.fbMod.initializeApp(cfg, 'valo-ar');
    }

    this.fbDb = this.fbMod.getDatabase(this.fbApp);
    return this.fbDb;
  }

  // ---- Create / Join / Leave ----
  async createRoom({ backend, name, shirtColor, mode = 'team', targetWins = 5 }) {
    await this.leaveRoom();
    this.backend = backend;
    const code = genRoomCode();
    const now = Date.now();

    const initialPlayer = {
      id: this.myId,
      name: (name || '特務').trim().slice(0, 12),
      team: 'atk',
      shirtColor: shirtColor || 'red',
      hp: 100,
      shield: 50,
      alive: true,
      kills: 0,
      deaths: 0,
      headshots: 0,
      roundWins: 0,
      weapon: 'vandal',
      joinedAt: now,
    };

    const initialRoom = {
      meta: {
        code,
        hostId: this.myId,
        mode,
        targetWins: Number(targetWins) || 5,
        phase: 'LOBBY',
        round: 1,
        countdownEndsAt: 0,
        roundBanner: '',
        roundSub: '',
        winnerLabel: '',
        scores: { atk: 0, def: 0 },
        createdAt: now,
      },
      players: { [this.myId]: initialPlayer },
    };

    this.roomCode = code;
    this.processedEvents.clear();

    if (backend === 'firebase') {
      await this._ensureFirebase();
      const { ref, set, onDisconnect } = this.fbMod;
      await set(ref(this.fbDb, `rooms/${code}`), initialRoom);
      onDisconnect(ref(this.fbDb, `rooms/${code}/players/${this.myId}`)).remove();
      this._subscribeFirebase(code);
    } else {
      this._saveLocalRoom(code, initialRoom);
      this._subscribeLocal(code);
      this._broadcastLocal({ kind: 'state', code, room: initialRoom });
    }

    this.connected = true;
    return code;
  }

  async joinRoom({ backend, code, name, shirtColor }) {
    await this.leaveRoom();
    this.backend = backend;
    const cleanCode = (code || '').trim().toUpperCase();
    if (!cleanCode || cleanCode.length < 3) {
      throw new Error('請輸入正確的 4 碼房間代碼');
    }

    this.roomCode = cleanCode;
    this.processedEvents.clear();

    if (backend === 'firebase') {
      await this._ensureFirebase();
      const { ref, get, set, onDisconnect } = this.fbMod;
      const snap = await get(ref(this.fbDb, `rooms/${cleanCode}`));
      if (!snap.exists()) {
        throw new Error(`找不到房間 ${cleanCode}，請確認房號是否正確`);
      }
      const existing = snap.val();
      const existingPlayers = Object.values(existing.players || {});
      if (existingPlayers.length >= MAX_PLAYERS && !existing.players?.[this.myId]) {
        throw new Error(`房間已滿（最多 ${MAX_PLAYERS} 人）`);
      }

      // Auto-balance team assignment
      const atkCount = existingPlayers.filter((p) => p.team === 'atk').length;
      const defCount = existingPlayers.filter((p) => p.team === 'def').length;
      const assignedTeam = defCount < atkCount ? 'def' : 'atk';

      const player = {
        id: this.myId,
        name: (name || '特務').trim().slice(0, 12),
        team: assignedTeam,
        shirtColor: shirtColor || (assignedTeam === 'def' ? 'blue' : 'red'),
        hp: 100,
        shield: 50,
        alive: existing.meta?.phase !== 'LIVE',
        kills: 0,
        deaths: 0,
        headshots: 0,
        roundWins: 0,
        weapon: 'vandal',
        joinedAt: Date.now(),
      };

      await set(ref(this.fbDb, `rooms/${cleanCode}/players/${this.myId}`), player);
      onDisconnect(ref(this.fbDb, `rooms/${cleanCode}/players/${this.myId}`)).remove();
      this._subscribeFirebase(cleanCode);
    } else {
      const existing = this._loadLocalRoom(cleanCode);
      if (!existing) {
        throw new Error(`找不到本機房間 ${cleanCode}（請先在另一個分頁建立房間）`);
      }
      const existingPlayers = Object.values(existing.players || {});
      if (existingPlayers.length >= MAX_PLAYERS && !existing.players?.[this.myId]) {
        throw new Error(`房間已滿（最多 ${MAX_PLAYERS} 人）`);
      }
      const atkCount = existingPlayers.filter((p) => p.team === 'atk').length;
      const defCount = existingPlayers.filter((p) => p.team === 'def').length;
      const assignedTeam = defCount < atkCount ? 'def' : 'atk';

      existing.players = existing.players || {};
      existing.players[this.myId] = {
        id: this.myId,
        name: (name || '特務').trim().slice(0, 12),
        team: assignedTeam,
        shirtColor: shirtColor || (assignedTeam === 'def' ? 'blue' : 'red'),
        hp: 100,
        shield: 50,
        alive: existing.meta?.phase !== 'LIVE',
        kills: 0,
        deaths: 0,
        headshots: 0,
        roundWins: 0,
        weapon: 'vandal',
        joinedAt: Date.now(),
      };
      this._saveLocalRoom(cleanCode, existing);
      this._subscribeLocal(cleanCode);
      this._broadcastLocal({ kind: 'state', code: cleanCode, room: existing });
    }

    this.connected = true;
    return cleanCode;
  }

  async leaveRoom() {
    clearTimeout(this._phaseTimer);
    this._phaseTimer = null;

    if (this.connected && this.roomCode) {
      const code = this.roomCode;
      if (this.backend === 'firebase' && this.fbDb && this.fbMod) {
        try {
          const { ref, remove } = this.fbMod;
          await remove(ref(this.fbDb, `rooms/${code}/players/${this.myId}`));
        } catch {
          // ignore
        }
      } else if (this.backend === 'local') {
        const existing = this._loadLocalRoom(code);
        if (existing && existing.players) {
          delete existing.players[this.myId];
          this._saveLocalRoom(code, existing);
          this._broadcastLocal({ kind: 'state', code, room: existing });
        }
      }
    }

    this.fbUnsubs.forEach((unsub) => {
      try { unsub(); } catch { /* ignore */ }
    });
    this.fbUnsubs = [];

    if (this.bc) {
      this.bc.close();
      this.bc = null;
    }

    this.connected = false;
    this.roomCode = null;
    this.room = null;
    this._emitState();
  }

  // ---- Player Profile Updates ----
  async updateMyProfile(patch) {
    if (!this.connected || !this.roomCode) return;
    if (this.backend === 'firebase') {
      const { ref, update } = this.fbMod;
      await update(ref(this.fbDb, `rooms/${this.roomCode}/players/${this.myId}`), patch);
    } else {
      const r = this._loadLocalRoom(this.roomCode);
      if (r && r.players && r.players[this.myId]) {
        Object.assign(r.players[this.myId], patch);
        this._saveLocalRoom(this.roomCode, r);
        this._broadcastLocal({ kind: 'state', code: this.roomCode, room: r });
      }
    }
  }

  async updateRoomMeta(patch) {
    if (!this.connected || !this.roomCode || !this.isHost) return;
    if (this.backend === 'firebase') {
      const { ref, update } = this.fbMod;
      await update(ref(this.fbDb, `rooms/${this.roomCode}/meta`), patch);
    } else {
      const r = this._loadLocalRoom(this.roomCode);
      if (r && r.meta) {
        Object.assign(r.meta, patch);
        this._saveLocalRoom(this.roomCode, r);
        this._broadcastLocal({ kind: 'state', code: this.roomCode, room: r });
      }
    }
  }

  // ---- Match & Round State Machine (Host Driven) ----
  async startMatch() {
    if (!this.isHost || !this.room) return;
    const players = this.playersList;
    if (players.length < 2) {
      throw new Error('至少需要 2 名玩家才能開始對戰！');
    }

    if (this.room.meta.mode === 'team') {
      const atk = players.filter((p) => p.team === 'atk').length;
      const def = players.filter((p) => p.team === 'def').length;
      if (atk === 0 || def === 0) {
        throw new Error('團隊對戰需要攻擊方 (ATK) 與防守方 (DEF) 各至少 1 人！');
      }
    }

    // Reset all stats and scores
    const resetPlayers = {};
    for (const p of players) {
      resetPlayers[p.id] = {
        ...p,
        hp: 100,
        shield: 50,
        alive: true,
        kills: 0,
        deaths: 0,
        headshots: 0,
        roundWins: 0,
      };
    }

    await this._writeRoomState({
      meta: {
        ...this.room.meta,
        round: 1,
        scores: { atk: 0, def: 0 },
        winnerLabel: '',
      },
      players: resetPlayers,
    });

    await this._startRoundCountdown(1);
  }

  async _startRoundCountdown(roundNum) {
    if (!this.isHost || !this.room) return;
    clearTimeout(this._phaseTimer);

    const countdownMs = 3500;
    const players = this.playersList;
    const revived = {};
    for (const p of players) {
      revived[p.id] = { ...p, hp: 100, shield: 50, alive: true };
    }

    await this._writeRoomState({
      meta: {
        ...this.room.meta,
        phase: 'COUNTDOWN',
        round: roundNum,
        countdownEndsAt: Date.now() + countdownMs,
        roundBanner: `ROUND ${roundNum}`,
        roundSub: '準備階段 // 可自由換槍與走位',
      },
      players: revived,
    });

    this._phaseTimer = setTimeout(async () => {
      if (!this.isHost || !this.room || this.room.meta.phase !== 'COUNTDOWN') return;
      await this.updateRoomMeta({
        phase: 'LIVE',
        roundBanner: '',
        roundSub: '',
      });
    }, countdownMs);
  }

  async _checkRoundEndAsHost() {
    if (!this.isHost || !this.room || this.room.meta.phase !== 'LIVE') return;

    const meta = this.room.meta;
    const players = this.playersList;
    if (players.length < 2) return;

    if (meta.mode === 'team') {
      const atkAlive = players.filter((p) => p.team === 'atk' && p.alive).length;
      const defAlive = players.filter((p) => p.team === 'def' && p.alive).length;

      if (atkAlive === 0 || defAlive === 0) {
        const winnerTeam = atkAlive > 0 ? 'atk' : 'def';
        const nextScores = {
          atk: (meta.scores?.atk || 0) + (winnerTeam === 'atk' ? 1 : 0),
          def: (meta.scores?.def || 0) + (winnerTeam === 'def' ? 1 : 0),
        };
        const isMatchOver = nextScores[winnerTeam] >= meta.targetWins;
        const teamName = winnerTeam === 'atk' ? '攻擊方 ATK' : '防守方 DEF';

        await this._concludeRound({
          nextScores,
          isMatchOver,
          banner: isMatchOver ? `VICTORY // ${teamName} 獲勝!` : `${teamName} 拿下本回合`,
          sub: isMatchOver
            ? `最終比數 ${nextScores.atk} : ${nextScores.def}`
            : nextScores.atk === meta.targetWins - 1 || nextScores.def === meta.targetWins - 1
              ? `MATCH POINT! 目前 ${nextScores.atk} : ${nextScores.def}`
              : `目前比數 ${nextScores.atk} : ${nextScores.def}`,
          winnerLabel: isMatchOver ? teamName : '',
        });
      }
    } else {
      // FFA Last Survivor
      const alive = players.filter((p) => p.alive);
      if (alive.length <= 1) {
        const survivor = alive[0] || null;
        let isMatchOver = false;
        let winnerName = '平手';

        if (survivor) {
          winnerName = survivor.name;
          const nextWins = (survivor.roundWins || 0) + 1;
          isMatchOver = nextWins >= meta.targetWins;
          await this._updatePlayerAsHost(survivor.id, { roundWins: nextWins });
        }

        await this._concludeRound({
          nextScores: meta.scores || { atk: 0, def: 0 },
          isMatchOver,
          banner: isMatchOver ? `CHAMPION // ${winnerName} 稱霸全場!` : `${winnerName} 贏得本回合`,
          sub: isMatchOver
            ? `率先取得 ${meta.targetWins} 回合勝利`
            : `即將進入下一回合（滿血復活）`,
          winnerLabel: isMatchOver ? winnerName : '',
        });
      }
    }
  }

  async _concludeRound({ nextScores, isMatchOver, banner, sub, winnerLabel }) {
    clearTimeout(this._phaseTimer);
    await this.updateRoomMeta({
      phase: isMatchOver ? 'MATCH_END' : 'ROUND_END',
      scores: nextScores,
      roundBanner: banner,
      roundSub: sub,
      winnerLabel,
    });

    if (!isMatchOver) {
      const nextRound = (this.room?.meta?.round || 1) + 1;
      this._phaseTimer = setTimeout(() => {
        if (this.isHost && this.room && this.room.meta.phase === 'ROUND_END') {
          this._startRoundCountdown(nextRound);
        }
      }, 3400);
    }
  }

  async _updatePlayerAsHost(playerId, patch) {
    if (this.backend === 'firebase') {
      const { ref, update } = this.fbMod;
      await update(ref(this.fbDb, `rooms/${this.roomCode}/players/${playerId}`), patch);
    } else {
      const r = this._loadLocalRoom(this.roomCode);
      if (r && r.players && r.players[playerId]) {
        Object.assign(r.players[playerId], patch);
        this._saveLocalRoom(this.roomCode, r);
        this._broadcastLocal({ kind: 'state', code: this.roomCode, room: r });
      }
    }
  }

  async _writeRoomState({ meta, players }) {
    if (this.backend === 'firebase') {
      const { ref, update } = this.fbMod;
      await update(ref(this.fbDb, `rooms/${this.roomCode}`), { meta, players });
    } else {
      const r = this._loadLocalRoom(this.roomCode) || {};
      r.meta = meta;
      r.players = players;
      this._saveLocalRoom(this.roomCode, r);
      this._broadcastLocal({ kind: 'state', code: this.roomCode, room: r });
    }
  }

  // ---- Combat Hit Transmission (Atomic HP deduction + Instant Event) ----
  async sendHit(targetId, zone, damage, weaponId) {
    if (!this.connected || !this.roomCode || !this.room) return null;
    if (this.room.meta?.phase !== 'LIVE') return null;

    const attacker = this.me;
    const target = this.room.players?.[targetId];
    if (!attacker || !attacker.alive || !target || !target.alive) return null;

    const applyDamage = (p) => {
      if (!p || !p.alive) return { changed: false, fatal: false, next: p };
      let remaining = damage;
      let shield = p.shield ?? 0;
      let hp = p.hp ?? 100;

      if (shield > 0) {
        const absorb = Math.min(shield, Math.ceil(remaining * 0.66));
        shield -= absorb;
        remaining -= absorb;
      }
      hp = Math.max(0, hp - remaining);
      const fatal = hp <= 0;
      return {
        changed: true,
        fatal,
        next: {
          ...p,
          hp,
          shield,
          alive: !fatal,
          deaths: (p.deaths || 0) + (fatal ? 1 : 0),
        },
      };
    };

    let fatal = false;
    let applied = false;

    if (this.backend === 'firebase') {
      const { ref, runTransaction, push } = this.fbMod;
      const targetRef = ref(this.fbDb, `rooms/${this.roomCode}/players/${targetId}`);
      const txResult = await runTransaction(targetRef, (cur) => {
        if (!cur || !cur.alive) return; // abort if already dead
        const res = applyDamage(cur);
        fatal = res.fatal;
        return res.next;
      });

      if (!txResult.committed) return null;
      applied = true;

      if (fatal) {
        const attRef = ref(this.fbDb, `rooms/${this.roomCode}/players/${this.myId}`);
        await runTransaction(attRef, (cur) => {
          if (!cur) return cur;
          return {
            ...cur,
            kills: (cur.kills || 0) + 1,
            headshots: (cur.headshots || 0) + (zone === 'head' ? 1 : 0),
          };
        });
      }

      const evt = {
        id: genId('ev'),
        type: 'hit',
        fromId: this.myId,
        fromName: attacker.name,
        toId: targetId,
        toName: target.name,
        zone,
        damage,
        weaponId,
        fatal,
        ts: Date.now(),
      };
      await push(ref(this.fbDb, `rooms/${this.roomCode}/events`), evt);
    } else {
      const r = this._loadLocalRoom(this.roomCode);
      if (!r || !r.players || !r.players[targetId]) return null;
      const res = applyDamage(r.players[targetId]);
      if (!res.changed) return null;
      applied = true;
      fatal = res.fatal;
      r.players[targetId] = res.next;

      if (fatal && r.players[this.myId]) {
        r.players[this.myId].kills = (r.players[this.myId].kills || 0) + 1;
        if (zone === 'head') {
          r.players[this.myId].headshots = (r.players[this.myId].headshots || 0) + 1;
        }
      }

      const evt = {
        id: genId('ev'),
        type: 'hit',
        fromId: this.myId,
        fromName: attacker.name,
        toId: targetId,
        toName: target.name,
        zone,
        damage,
        weaponId,
        fatal,
        ts: Date.now(),
      };

      this._saveLocalRoom(this.roomCode, r);
      this._broadcastLocal({ kind: 'state', code: this.roomCode, room: r });
      this._broadcastLocal({ kind: 'event', code: this.roomCode, event: evt });
      // Also deliver locally
      this._handleIncomingEvent(evt);
    }

    return applied ? { fatal, targetName: target.name } : null;
  }

  // ---- Subscriptions ----
  _subscribeFirebase(code) {
    const { ref, onValue, onChildAdded, query, limitToLast } = this.fbMod;

    const roomRef = ref(this.fbDb, `rooms/${code}`);
    const unsubRoom = onValue(
      roomRef,
      (snap) => {
        if (!snap.exists()) return;
        const val = snap.val();
        this.room = {
          meta: val.meta || {},
          players: val.players || {},
        };
        this._handleHostFailoverAndChecks();
        this._emitState();
      },
      (err) => {
        if (this.onError) this.onError(err.message || 'Firebase 連線中斷');
      }
    );

    const eventsQuery = query(ref(this.fbDb, `rooms/${code}/events`), limitToLast(20));
    const joinTs = Date.now() - 1500;
    const unsubEvents = onChildAdded(eventsQuery, (snap) => {
      const evt = snap.val();
      if (!evt || (evt.ts && evt.ts < joinTs)) return;
      this._handleIncomingEvent({ ...evt, id: evt.id || snap.key });
    });

    this.fbUnsubs.push(unsubRoom, unsubEvents);
  }

  _subscribeLocal(code) {
    this.bc = new BroadcastChannel('valo_ar_pvp_v1');
    this.bc.onmessage = (e) => {
      const msg = e.data;
      if (!msg || msg.code !== code) return;
      if (msg.kind === 'state' && msg.room) {
        this.room = msg.room;
        this._handleHostFailoverAndChecks();
        this._emitState();
      } else if (msg.kind === 'event' && msg.event) {
        this._handleIncomingEvent(msg.event);
      }
    };
    this.room = this._loadLocalRoom(code);
    this._emitState();
  }

  _broadcastLocal(payload) {
    if (this.bc) this.bc.postMessage(payload);
    // Also update current tab immediately for state packets
    if (payload.kind === 'state' && payload.code === this.roomCode) {
      this.room = payload.room;
      this._handleHostFailoverAndChecks();
      this._emitState();
    }
  }

  _loadLocalRoom(code) {
    try {
      const raw = localStorage.getItem(`valo_ar_local_room_${code}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  _saveLocalRoom(code, room) {
    try {
      localStorage.setItem(`valo_ar_local_room_${code}`, JSON.stringify(room));
    } catch {
      // ignore
    }
  }

  _handleHostFailoverAndChecks() {
    if (!this.room || !this.room.meta || !this.room.players) return;
    // If host left, earliest remaining player assumes host
    const list = this.playersList;
    if (list.length > 0 && !this.room.players[this.room.meta.hostId]) {
      if (list[0].id === this.myId) {
        this.room.meta.hostId = this.myId;
        this.updateRoomMeta({ hostId: this.myId });
      }
    }
    if (this.isHost && this.room.meta.phase === 'LIVE') {
      this._checkRoundEndAsHost();
    }
  }

  _handleIncomingEvent(evt) {
    if (!evt || !evt.id || this.processedEvents.has(evt.id)) return;
    this.processedEvents.add(evt.id);
    if (this.processedEvents.size > 120) {
      const first = this.processedEvents.values().next().value;
      this.processedEvents.delete(first);
    }
    if (this.onEvent) this.onEvent(evt);
  }

  _emitState() {
    if (this.onStateChange) this.onStateChange(this.room);
  }
}
