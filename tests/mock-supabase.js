// In-memory stand-in for the Supabase campaign functions in supabase/schema.sql.
// It follows the same rules (secret per character, GM code checked on every GM call)
// so the app's sync code can be tested without a real server.
const crypto = require('crypto');
const h = (t) =>
  crypto
    .createHash('sha256')
    .update(String(t || ''))
    .digest('hex');
const rand = (n) => {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let r = '';
  for (let i = 0; i < n; i++) r += a[crypto.randomInt(a.length)];
  return r;
};

function createMockServer() {
  const db = { campaigns: new Map(), characters: new Map(), gifts: [] };
  let giftId = 0;
  const fail = (msg) => {
    const e = new Error(msg);
    e.status = 400;
    throw e;
  };
  const gmOk = (code, gm) => {
    const c = db.campaigns.get(String(code).trim().toUpperCase());
    return !!c && c.gm_hash === h(String(gm).trim().toUpperCase());
  };
  // the joining secret, or one issued to another device by open_character
  const owns = (ex, secret) =>
    !!ex && (ex.secret_hash === h(secret) || (ex.device_hashes || []).includes(h(secret)));
  const fns = {
    create_campaign({ p_name }) {
      let code;
      do code = rand(4) + '-' + rand(4);
      while (db.campaigns.has(code));
      const gm = 'GM-' + rand(4) + '-' + rand(4) + '-' + rand(4);
      const name = (String(p_name || '').trim() || 'Campaign').slice(0, 60);
      db.campaigns.set(code, { code, name, gm_hash: h(gm) });
      return { code, gm_code: gm, name };
    },
    campaign_info({ p_code }) {
      const c = db.campaigns.get(String(p_code).trim().toUpperCase());
      if (!c) return null;
      const players = [...db.characters.values()]
        .filter((x) => x.campaign_code === c.code)
        .map((x) => ({
          name: x.name,
          level: x.data.level != null ? String(x.data.level) : null,
          origin: x.data.origin,
        }));
      return { code: c.code, name: c.name, players };
    },
    save_character({ p_code, p_id, p_secret, p_name, p_data }) {
      if (String(p_secret || '').length < 16) fail('bad secret');
      const code = String(p_code).trim().toUpperCase();
      if (!db.campaigns.has(code)) fail('unknown campaign');
      const ex = db.characters.get(p_id);
      if (ex && !owns(ex, p_secret)) fail('not your character');
      db.characters.set(p_id, {
        ...(ex || { secret_hash: h(p_secret), device_hashes: [], save: null }),
        id: p_id,
        campaign_code: code,
        name: String(p_name || '').slice(0, 60),
        data: p_data || {},
        updated_at: new Date().toISOString(),
      });
      return { ok: true };
    },
    save_character_v2(args) {
      fns.save_character(args);
      db.characters.get(args.p_id).save = args.p_save;
      return { ok: true };
    },
    campaign_characters({ p_code }) {
      const code = String(p_code).trim().toUpperCase();
      return [...db.characters.values()]
        .filter((x) => x.campaign_code === code)
        .map((x) => ({
          id: x.id,
          name: x.name,
          level: x.data.level != null ? String(x.data.level) : null,
          origin: x.data.origin,
          updated_at: x.updated_at,
          can_open: !!x.save,
        }));
    },
    open_character({ p_code, p_id }) {
      const ex = db.characters.get(p_id);
      if (!ex || ex.campaign_code !== String(p_code).trim().toUpperCase())
        fail('That character isn’t in this campaign any more.');
      if (!ex.save) fail('This character hasn’t been saved with the newer version yet.');
      const secret = crypto.randomBytes(18).toString('hex');
      ex.device_hashes = [...(ex.device_hashes || []).slice(-8), h(secret)];
      return { save: ex.save, secret };
    },
    leave_campaign({ p_id, p_secret }) {
      const ex = db.characters.get(p_id);
      if (owns(ex, p_secret)) {
        db.characters.delete(p_id);
        return true;
      }
      return false;
    },
    claim_gifts({ p_id, p_secret }) {
      const ex = db.characters.get(p_id);
      if (!owns(ex, p_secret)) return [];
      const open = db.gifts.filter((g) => g.character_id === p_id && !g.claimed);
      open.forEach((g) => (g.claimed = true));
      return open.map((g) => ({ id: g.id, payload: g.payload, label: g.label }));
    },
    gm_check({ p_code, p_gm }) {
      return gmOk(p_code, p_gm);
    },
    gm_roster({ p_code, p_gm }) {
      if (!gmOk(p_code, p_gm)) fail('wrong GM code');
      const code = String(p_code).trim().toUpperCase();
      return [...db.characters.values()]
        .filter((x) => x.campaign_code === code)
        .map((x) => ({
          id: x.id,
          name: x.name,
          data: x.data,
          updated_at: x.updated_at,
          pending: db.gifts.filter((g) => g.character_id === x.id && !g.claimed).length,
        }));
    },
    gm_send({ p_code, p_gm, p_char, p_payload, p_label }) {
      if (!gmOk(p_code, p_gm)) fail('wrong GM code');
      const ch = db.characters.get(p_char);
      if (!ch || ch.campaign_code !== String(p_code).trim().toUpperCase()) fail('not in campaign');
      db.gifts.push({
        id: ++giftId,
        character_id: p_char,
        payload: p_payload,
        label: String(p_label || '').slice(0, 200),
        claimed: false,
      });
      return true;
    },
    gm_remove({ p_code, p_gm, p_char }) {
      if (!gmOk(p_code, p_gm)) fail('wrong GM code');
      db.characters.delete(p_char);
      return true;
    },
    gm_change_code({ p_code, p_gm, p_new }) {
      const old = String(p_code).trim().toUpperCase();
      if (!gmOk(old, p_gm)) fail('wrong GM code');
      let code = String(p_new || '')
        .trim()
        .toUpperCase();
      if (!code)
        do code = rand(4) + '-' + rand(4);
        while (db.campaigns.has(code));
      else if (!/^[A-Z0-9][A-Z0-9-]{3,19}$/.test(code)) fail('Codes are 4–20 letters, numbers and dashes.');
      else if (code === old) fail('That’s already the code. Pick a different one.');
      else if (db.campaigns.has(code)) fail('That code is taken. Try another.');
      const c = db.campaigns.get(old);
      db.campaigns.delete(old);
      db.campaigns.set(code, { ...c, code });
      for (const ch of db.characters.values())
        if (ch.campaign_code === old) {
          ch.campaign_code = code;
          ch.secret_hash = h(crypto.randomBytes(18).toString('hex'));
          ch.device_hashes = [];
        }
      return { code };
    },
  };
  return {
    db,
    calls: [],
    async handle(route) {
      const req = route.request();
      const headers = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': 'POST, OPTIONS',
        'content-type': 'application/json',
      };
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      const m = req.url().match(/\/rest\/v1\/rpc\/([a-z0-9_]+)/);
      const fn = m && fns[m[1]];
      if (!fn)
        return route.fulfill({ status: 404, headers, body: JSON.stringify({ message: 'no such function' }) });
      if (!req.headers()['apikey'])
        return route.fulfill({ status: 401, headers, body: JSON.stringify({ message: 'missing apikey' }) });
      this.calls.push(m[1]);
      try {
        const out = fn(JSON.parse(req.postData() || '{}'));
        return route.fulfill({ status: 200, headers, body: JSON.stringify(out) });
      } catch (e) {
        return route.fulfill({
          status: e.status || 500,
          headers,
          body: JSON.stringify({ message: e.message }),
        });
      }
    },
  };
}
module.exports = { createMockServer };
