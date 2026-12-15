/* What the app keeps on the phone, so it opens and works with no service:
     kv   small values by name (the sign-in, where the last load left off, a list being written)
     rec  the last data the server sent, one row per record, per person
     out  changes waiting to be sent, oldest first
     pix  pictures waiting to be sent
   Loaded by the page and by the service worker (sw.js), which sends what is waiting when the app is closed. */
(function (g) {
  'use strict';

  const NAME = 'mm-local', VERSION = 1;
  let opening = null;

  function available() { try { return !!g.indexedDB; } catch (e) { return false; } }
  function open() {
    if (opening) return opening;
    opening = new Promise((res, rej) => {
      let rq;
      try { rq = g.indexedDB.open(NAME, VERSION); } catch (e) { rej(e); return; }
      rq.onupgradeneeded = () => {
        const db = rq.result;
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
        if (!db.objectStoreNames.contains('rec')) db.createObjectStore('rec', { keyPath: 'k' });
        if (!db.objectStoreNames.contains('out')) db.createObjectStore('out', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('pix')) db.createObjectStore('pix', { keyPath: 'id' });
      };
      rq.onsuccess = () => {
        const db = rq.result;
        db.onversionchange = () => { db.close(); opening = null; };
        db.onclose = () => { opening = null; };
        res(db);
      };
      rq.onerror = () => { opening = null; rej(rq.error || new Error('The phone would not open its storage.')); };
      rq.onblocked = () => { opening = null; rej(new Error('The phone\'s storage is busy.')); };
    });
    return opening;
  }
  // One transaction. work(get) is given a function that returns a store; what it returns is the answer.
  async function tx(names, mode, work) {
    const db = await open();
    return new Promise((res, rej) => {
      let t, out;
      try { t = db.transaction(names, mode); } catch (e) { opening = null; rej(e); return; }
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error || new Error('The phone could not save.'));
      t.onabort = () => rej(t.error || new Error('The phone could not save.'));
      try { out = work(n => t.objectStore(n)); } catch (e) { try { t.abort(); } catch (x) { /* already over */ } rej(e); }
    });
  }
  function asked(rq) { return new Promise((res, rej) => { rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); }); }
  function span(uid) { return g.IDBKeyRange.bound(uid + '|', uid + '|￿'); }

  const api = {
    available: available,

    async get(key) { const box = {}; await tx(['kv'], 'readonly', s => { asked(s('kv').get(key)).then(v => { box.v = v; }); }); return box.v; },
    set(key, value) { return tx(['kv'], 'readwrite', s => { s('kv').put(value, key); }); },
    del(key) { return tx(['kv'], 'readwrite', s => { s('kv').delete(key); }); },

    // The data the server last sent for this person: rows of { k, c (which kind), v (the record) }.
    async recAll(uid) { const box = {}; await tx(['rec'], 'readonly', s => { asked(s('rec').getAll(span(uid))).then(v => { box.v = v; }); }); return box.v || []; },
    // puts: [[kind, id, record]], dels: [[kind, id]]. wipe clears this person's rows first (a full load).
    // meta says how far the rows go (the server's count of changes). It is written with them or not at all, so
    // the rows on the phone never fall behind what meta says they hold.
    recWrite(uid, puts, dels, wipe, meta) {
      return tx(['rec', 'kv'], 'readwrite', s => {
        const st = s('rec');
        if (wipe) st.delete(span(uid));
        for (const d of dels || []) st.delete(uid + '|' + d[0] + '|' + d[1]);
        for (const p of puts || []) st.put({ k: uid + '|' + p[0] + '|' + p[1], c: p[0], v: p[2] });
        if (meta) s('kv').put(meta, 'meta|' + uid);
      });
    },
    // Everything the server sent, for everyone who used this phone. Changes waiting to be sent are not touched.
    recClearAll() {
      return tx(['rec', 'kv'], 'readwrite', s => {
        s('rec').clear();
        s('kv').delete(g.IDBKeyRange.bound('meta|', 'meta|￿'));
      });
    },

    async outAll() {
      const box = {};
      await tx(['out'], 'readonly', s => { asked(s('out').getAll()).then(v => { box.v = v; }); });
      return (box.v || []).sort((a, b) => (a.seq || 0) - (b.seq || 0));
    },
    outPut(op) { return tx(['out'], 'readwrite', s => { s('out').put(op); }); },
    // A change and its picture go in together, or not at all.
    outAdd(ops, pix) {
      return tx(['out', 'pix'], 'readwrite', s => {
        for (const p of pix || []) s('pix').put(p);
        for (const o of ops) s('out').put(o);
      });
    },
    outDel(id, pixId) {
      return tx(['out', 'pix'], 'readwrite', s => { s('out').delete(id); if (pixId) s('pix').delete(pixId); });
    },
    // A picture of a delivery still being written: kept here from the moment it is taken.
    pixPut(p) { return tx(['pix'], 'readwrite', s => { s('pix').put(p); }); },
    pixDel(id) { return tx(['pix'], 'readwrite', s => { s('pix').delete(id); }); },
    async pixGet(id) { const box = {}; await tx(['pix'], 'readonly', s => { asked(s('pix').get(id)).then(v => { box.v = v; }); }); return box.v || null; },

    b64(buf) {
      const u = new Uint8Array(buf);
      let s = '';
      for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      return g.btoa(s);
    },

    // Ask the database for one thing. Throws an error with a code: unavailable (no service), auth, or what the server said.
    async rpc(cfg, fn, args) {
      const base = String(cfg.url).replace(/\/+$/, '');
      const headers = { apikey: cfg.key, 'Content-Type': 'application/json' };
      if (/^eyJ/.test(cfg.key)) headers.Authorization = 'Bearer ' + cfg.key;
      const fail = (code, info) => { const e = new Error(code); e.code = code; e.info = info || null; return e; };
      let res;
      try {
        res = await g.fetch(base + '/rest/v1/rpc/' + fn, { method: 'POST', headers: headers, body: JSON.stringify(args), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
      } catch (e) {
        throw fail('unavailable');
      }
      // Anything but a plain answer counts as no service: only the database itself may turn a change down. It does
      // that in its answer, or by refusing what was sent with its own error code. The same thing sent again would
      // be refused again, so that change is marked and the ones behind it go on.
      if (!res.ok) {
        let body = null;
        if (res.status === 400 || res.status === 409 || res.status === 422) { try { body = await res.json(); } catch (e) { body = null; } }
        if (body && typeof body.code === 'string' && typeof body.message === 'string') {
          throw fail('refused', { error: 'refused', detail: (body.code + ' ' + body.message).slice(0, 200) });
        }
        throw fail('unavailable');
      }
      let out;
      try { out = await res.json(); } catch (e) { throw fail('unavailable'); }
      if (out && typeof out === 'object' && typeof out.error === 'string') throw fail(out.error, out);
      return out;
    },

    // What one waiting change is sent as.
    async wire(op) {
      if (op.kind === 'photo') {
        const p = await api.pixGet(op.pix);
        if (!p) return null;        // its picture is gone from the phone: nothing can be sent
        return { fn: 'mm_photo_put', args: Object.assign({}, op.args, { p_b64: api.b64(p.buf) }) };
      }
      return { fn: 'mm_do', args: { p_op: op.id, p_fn: op.fn, p_args: op.args } };
    },

    /* Sends what is waiting for this person, oldest first, one at a time, pictures after everything else: a picture that
       is slow to go up on a weak signal does not hold up counts and issues, and a delivery still goes before its pictures.
       env.send(fn, args) asks the server. A change the server turns down is kept and marked, and the rest go on.
       No service, or a sign-in that ended, stops the run with everything still waiting. */
    async flush(env) {
      const locks = g.navigator && g.navigator.locks && g.navigator.locks.request ? g.navigator.locks : null;
      let sent = 0;
      // Sends one, and says how the run ended, or null while there may be more. One at a time holds the line, not the whole run:
      // what somebody is waiting for at a form goes between two pictures.
      const one = async () => {
        const ops = (await api.outAll()).filter(o => o.uid === env.uid && o.state !== 'stuck');
        if (!ops.length) return { sent: sent, left: 0 };
        const op = ops.find(o => o.kind !== 'photo') || ops[0];
        let out = null;
        try {
          const w = await api.wire(op);
          if (!w) throw Object.assign(new Error('lost'), { code: 'lost' });
          out = await env.send(w.fn, w.args);
        } catch (e) {
          const code = (e && e.code) || 'unavailable';
          if (code === 'unavailable') return { sent: sent, left: ops.length, offline: true };
          if (code === 'auth') return { sent: sent, left: ops.length, auth: true };
          op.state = 'stuck';
          op.why = code;
          op.info = (e && e.info) || null;
          await api.outPut(op);
          if (env.onStuck) env.onStuck(op);
          return null;
        }
        // A yard count the server took only part of: the materials that had moved since they were counted were
        // left alone. Those lines stay on the phone, marked, so the person sees them and counts them again.
        if (op.fn === 'mm_count' && out && Array.isArray(out.skipped) && out.skipped.length) {
          const left = out.skipped.filter(s => s && typeof s.id === 'string').slice(0, 500), ids = new Set(left.map(s => s.id));
          const lines = ((op.args && op.args.p_data && op.args.p_data.lines) || []).filter(l => l && ids.has(l.id));
          op.args = { p_data: { lines: lines } };
          op.label = [lines.length === 1 ? 'Yard count: {0} material' : 'Yard count: {0} materials', String(lines.length)];
          op.state = 'stuck';
          op.why = 'moved';
          op.info = { error: 'moved', skipped: left.map(s => ({ id: s.id, name: typeof s.name === 'string' ? s.name : '' })) };
          await api.outPut(op);
          if (env.onStuck) env.onStuck(op);
          return null;
        }
        await api.outDel(op.id, op.pix || null);
        sent++;
        if (env.onSent) env.onSent(op, out);
        return null;
      };
      for (;;) {
        const end = await (locks ? locks.request('mm-outbox', one) : one());
        if (end) return end;
      }
    }
  };

  g.MMStore = api;
})(typeof self !== 'undefined' ? self : this);
