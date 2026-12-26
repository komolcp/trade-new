// ตัวคำนวณ Cut Number ตามสูตร A–P (แปลงจากชีต 69-06 Trade NEW) + สูตรที่ผู้ใช้เพิ่มเอง (Q–Z)
// a = ผลงวดก่อนของขานั้นเอง (ขาบนใช้เลขบน, ขาล่างใช้เลขล่าง)
// b = ผลงวดก่อนของอีกขาหนึ่งในตลาดเดียวกัน
// hist[0] = [a,b] งวดก่อน, hist[1] = 2 งวดก่อน ... (สูงสุด 10 งวด)
(function (root) {
  const BASE = 'ABCDEFGHIJKLMNOP'.split('');
  const CUSTOM_CODES = 'QRSTUVWXYZ'.split('');
  const DESC = {
    A: 'เลขเบิ้ล 00–99',
    B: 'เลข a',
    C: 'เลข b',
    D: 'กลับเลข b',
    E: 'กลับเลข a',
    F: 'a ±1',
    G: 'b ±1',
    H: 'กลับ a ±1',
    I: 'กลับ b ±1',
    J: 'รูดหน้า หลักสิบของ a',
    K: 'รูดหน้า หลักสิบของ b',
    L: 'รูดหลัง หลักสิบของ a',
    M: 'รูดหลัง หลักสิบของ b',
    N: 'เลข a, b ย้อนหลัง 2 งวด',
    O: 'เลข a, b ย้อนหลัง 3 งวด',
    P: 'เลข a, b ย้อนหลัง 4 งวด',
  };
  // ตัวเลือกของสูตรที่เพิ่มเอง
  const SOURCES = { a: 'a', b: 'b', ra: 'กลับ a', rb: 'กลับ b' };
  const OPS = {
    num: 'ตัวเลขนั้น',
    pm: '± n (ไม่รวมตัวเอง)',
    front_t: 'รูดหน้า หลักสิบ',
    front_u: 'รูดหน้า หลักหน่วย',
    back_t: 'รูดหลัง หลักสิบ',
    back_u: 'รูดหลัง หลักหน่วย',
    door_t: '19 ประตู หลักสิบ',
    door_u: '19 ประตู หลักหน่วย',
    sum: 'เลขที่ผลรวมหลักเท่ากัน',
    pair: 'จับคู่ทุกหลักของ a และ b',
    fixed: 'ชุดเลขคงที่',
  };
  let CUSTOM = [];

  const pad = (n) => String(n).padStart(2, '0');
  const rev = (x) => x[1] + x[0];
  function pm(x, out, n = 1) {
    const v = +x;
    for (let d = 1; d <= n; d++) {
      if (v - d >= 0) out.add(pad(v - d));
      if (v + d <= 99) out.add(pad(v + d));
    }
  }
  function setCustom(list) {
    CUSTOM = (list || []).filter(c => c && CUSTOM_CODES.includes(c.code) && c.def && OPS[c.def.op]);
  }
  const letters = () => BASE.concat(CUSTOM.map(c => c.code));
  function describeDef(d) {
    if (!d) return '';
    if (d.op === 'fixed') return 'ชุดเลข ' + (d.nums || '');
    const src = SOURCES[d.src] || 'a', back = +d.back || 1;
    const when = back === 1 ? '' : ` ย้อนหลัง ${back} งวด`;
    if (d.op === 'pair') return OPS.pair + when;
    return `${OPS[d.op]}${d.op === 'pm' ? ' (' + (+d.n || 1) + ')' : ''} ของ ${src}${when}`;
  }
  function describe(k) {
    if (DESC[k]) return DESC[k];
    const c = CUSTOM.find(x => x.code === k);
    return c ? (c.name ? c.name + ' — ' : '') + describeDef(c.def) : '';
  }
  function parseFormula(f) {
    return new Set(String(f || '').toUpperCase().split(/[^A-Z]+/).filter(x => x.length === 1));
  }
  function genCustom(d, hist, S) {
    if (d.op === 'fixed') { String(d.nums || '').split(/[^0-9]+/).filter(x => x.length && x.length <= 2).forEach(x => S.add(pad(+x))); return; }
    const h = hist[(+d.back || 1) - 1];
    if (!h) return;
    const x = d.src === 'b' ? h[1] : d.src === 'ra' ? rev(h[0]) : d.src === 'rb' ? rev(h[1]) : h[0];
    const t = x[0], u = x[1];
    switch (d.op) {
      case 'num': S.add(x); break;
      case 'pm': pm(x, S, Math.min(9, Math.max(1, +d.n || 1))); break;
      case 'front_t': for (let j = 0; j < 10; j++) S.add(t + j); break;
      case 'front_u': for (let j = 0; j < 10; j++) S.add(u + j); break;
      case 'back_t': for (let j = 0; j < 10; j++) S.add(j + t); break;
      case 'back_u': for (let j = 0; j < 10; j++) S.add(j + u); break;
      case 'door_t': for (let j = 0; j < 10; j++) { S.add(t + j); S.add(j + t); } break;
      case 'door_u': for (let j = 0; j < 10; j++) { S.add(u + j); S.add(j + u); } break;
      case 'pair': { const g = [...new Set(h[0] + h[1])]; for (const p of g) for (const q of g) S.add(p + q); break; }   // หลักทั้ง 4 ของ a,b จับคู่กันทุกแบบ (รวมเบิ้ลของหลักนั้น)
      case 'sum': { const s = (+t + +u) % 10; for (let i = 0; i < 100; i++) if ((Math.floor(i / 10) + i % 10) % 10 === s) S.add(pad(i)); break; }
    }
  }
  function cutNumbers(formula, hist) {
    const L = formula instanceof Set ? formula : parseFormula(formula);
    const S = new Set();
    if (!hist || !hist[0]) return null;
    const [a, b] = hist[0];
    if (L.has('A')) for (let i = 0; i < 10; i++) S.add(`${i}${i}`);
    if (L.has('B')) S.add(a);
    if (L.has('C')) S.add(b);
    if (L.has('D')) S.add(rev(b));
    if (L.has('E')) S.add(rev(a));
    if (L.has('F')) pm(a, S);
    if (L.has('G')) pm(b, S);
    if (L.has('H')) pm(rev(a), S);
    if (L.has('I')) pm(rev(b), S);
    if (L.has('J')) for (let j = 0; j < 10; j++) S.add(a[0] + j);
    if (L.has('K')) for (let j = 0; j < 10; j++) S.add(b[0] + j);
    if (L.has('L')) for (let j = 0; j < 10; j++) S.add(j + a[0]);
    if (L.has('M')) for (let j = 0; j < 10; j++) S.add(j + b[0]);
    [['N', 1], ['O', 2], ['P', 3]].forEach(([k, i]) => {
      if (L.has(k) && hist[i]) { S.add(hist[i][0]); S.add(hist[i][1]); }
    });
    for (const c of CUSTOM) if (L.has(c.code)) genCustom(c.def, hist, S);
    return S;
  }
  // กำไรต่อ 1 บาท: ซื้อเลขที่ไม่ถูกตัด (100 - จำนวนตัด) ตัวละ 1 บาท ถูกได้ payout
  function profitUnit(cutSize, hit, payout) {
    const buy = 100 - cutSize;
    return hit ? payout - buy : -buy;
  }
  const api = { BASE, LETTERS: BASE, CUSTOM_CODES, DESC, SOURCES, OPS, HIST: 10, letters, setCustom, describe, describeDef, genCustom, parseFormula, cutNumbers, profitUnit, pad };
  Object.defineProperty(api, 'custom', { get: () => CUSTOM });
  if (typeof module !== 'undefined') module.exports = api; else root.CutEngine = api;
})(this);

// ---------- ตัวหาสูตรที่ดีที่สุด: ลองครบทุกชุดของตัวอักษรที่เลือก (16 ตัว = 65,536 สูตร) ----------
(function (root) {
  const api = typeof module !== 'undefined' ? module.exports : root.CutEngine;
  function popcnt(x) { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; }
  // draws: [{h:[[a,b],...], res:'07', test:boolean}] · letters: ตัวอักษรที่ให้ลอง (ไม่เกิน 20)
  // mode 'rest' = ซื้อเลขที่เหลือ (เดิม) · 'cut' = ซื้อเฉพาะตัวตัด
  function optimize(draws, payout, letters = api.letters(), mode = 'rest') {
    const CUT = mode === 'cut';
    const NL = Math.min(letters.length, 20), NC = 1 << NL;
    const P = { tr: new Float64Array(NC), te: new Float64Array(NC), trW: new Uint16Array(NC), teW: new Uint16Array(NC), buy: new Float64Array(NC), cur: new Uint16Array(NC), maxL: new Uint16Array(NC), maxN: new Uint8Array(NC) };
    let nTr = 0, nTe = 0;
    const M = new Uint32Array(NC * 4);
    const lm = new Uint32Array(NL * 4);
    for (const dr of draws) {
      lm.fill(0);
      for (let i = 0; i < NL; i++) {
        for (const x of api.cutNumbers(new Set([letters[i]]), dr.h)) { const n = +x; lm[i * 4 + (n >> 5)] |= (1 << (n & 31)) >>> 0; }
      }
      const r = +dr.res, rw = r >> 5, rb = (1 << (r & 31)) >>> 0;
      M[0] = M[1] = M[2] = M[3] = 0;
      dr.test ? nTe++ : nTr++;
      for (let c = 1; c < NC; c++) {
        const low = 31 - Math.clz32(c & -c), prev = (c & (c - 1)) * 4, o = c * 4, l = low * 4;
        const w0 = M[o] = M[prev] | lm[l], w1 = M[o + 1] = M[prev + 1] | lm[l + 1], w2 = M[o + 2] = M[prev + 2] | lm[l + 2], w3 = M[o + 3] = M[prev + 3] | lm[l + 3];
        const n = popcnt(w0) + popcnt(w1) + popcnt(w2) + popcnt(w3);
        const inCut = ((rw === 0 ? w0 : rw === 1 ? w1 : rw === 2 ? w2 : w3) & rb) !== 0;
        const hit = CUT ? inCut : !inCut;
        const buy = CUT ? n : 100 - n, u = hit ? payout - buy : -buy;
        if (n > P.maxN[c]) P.maxN[c] = n;
        if (dr.test) { P.te[c] += u; if (hit) P.teW[c]++; }
        else {
          P.tr[c] += u; P.buy[c] += buy;
          if (hit) { P.trW[c]++; P.cur[c] = 0; } else { const s = ++P.cur[c]; if (s > P.maxL[c]) P.maxL[c] = s; }
        }
      }
    }
    return { P, nTr, nTe, NC, mode, letters: letters.slice(0, NL) };
  }
  const comboStr = (c, letters = api.letters()) => letters.filter((_, i) => c & (1 << i)).join(',');
  // แปลงสูตรเป็นเลขชุด (ตัวอักษรที่ไม่อยู่ใน letters จะถูกข้าม → คืน -1 ถ้ามีตัวที่ลองไม่ได้)
  const strCombo = (f, letters = api.letters()) => {
    const L = api.parseFormula(f); let c = 0, miss = false;
    L.forEach(k => { const i = letters.indexOf(k); if (i < 0) miss = true; else c |= 1 << i; });
    return miss ? -1 : c;
  };
  // คู่ที่ซ้อนกันเสมอ: ตัวซ้ายอยู่ในตัวขวาทุกกรณี (B⊂J, C⊂K, D⊂M, E⊂L) เลือกคู่กันก็ได้ผลเท่าตัวขวาตัวเดียว
  const NESTED = [['B', 'J'], ['C', 'K'], ['D', 'M'], ['E', 'L']];
  function redundantMask(letters) {
    return NESTED.map(([s, b]) => [letters.indexOf(s), letters.indexOf(b)]).filter(([i, j]) => i >= 0 && j >= 0).map(([i, j]) => [1 << i, 1 << j]);
  }
  // maxBuy: โหมดเดิม = ซื้อเฉลี่ยไม่เกิน · โหมดตัวตัด = ซื้อไม่เกินทุกงวด (ตัวตัดสูงสุดในช่วงเลือก)
  function topCombos(res, k = 5, maxBuy = 0) {
    const { P, nTr, NC } = res, idx = [], red = redundantMask(res.letters);
    for (let c = 1; c < NC; c++) {
      if (maxBuy && (res.mode === 'cut' ? P.maxN[c] > maxBuy : P.buy[c] / nTr > maxBuy)) continue;
      if (red.some(([s, b]) => (c & s) && (c & b))) continue;   // ข้ามสูตรที่มีตัวอักษรซ้ำซ้อน
      idx.push(c);
    }
    const bits = (c) => { let n = 0; while (c) { c &= c - 1; n++; } return n; };
    idx.sort((x, y) => P.tr[y] - P.tr[x] || bits(x) - bits(y));
    // สูตรต่างกันแต่ตัดเลขเหมือนกันทุกงวด (ผลทุกค่าเท่ากัน) → เก็บไว้แค่สูตรที่สั้นที่สุด
    const out = [], seen = new Set();
    for (const c of idx) {
      const key = [P.tr[c], P.te[c], P.buy[c], P.trW[c], P.teW[c], P.maxL[c]].join('|');
      if (seen.has(key)) continue;
      seen.add(key); out.push(describeCombo(res, c));
      if (out.length >= k) break;
    }
    return out;
  }
  // ตัวอักษรที่ซ้ำซ้อนในสูตร เช่น "B,J" → [['B','J']]
  function nestedIn(f) { const L = api.parseFormula(f); return NESTED.filter(([s, b]) => L.has(s) && L.has(b)); }
  function describeCombo(res, c) {
    const { P, nTr, nTe } = res;
    if (c < 0) return null;
    return { combo: c, formula: comboStr(c, res.letters), train: P.tr[c], test: P.te[c], trainRate: nTr ? P.trW[c] / nTr : 0, testRate: nTe ? P.teW[c] / nTe : 0, avgBuy: nTr ? P.buy[c] / nTr : 0, maxL: P.maxL[c], maxN: P.maxN[c], nTr, nTe };
  }
  // ผลของสูตรเดียว (ใช้กับสูตรปัจจุบัน ซึ่งอาจมีตัวอักษรนอกชุดที่ให้ลอง)
  function evalFormula(draws, f, payout, mode = 'rest') {
    const L = api.parseFormula(f);
    let tr = 0, te = 0, trW = 0, teW = 0, buy = 0, nTr = 0, nTe = 0, cur = 0, maxL = 0;
    for (const dr of draws) {
      const cut = api.cutNumbers(L, dr.h), CUT = mode === 'cut', b = CUT ? cut.size : 100 - cut.size, hit = CUT ? cut.has(dr.res) : !cut.has(dr.res), u = hit ? payout - b : -b;
      if (CUT && !cut.size) continue;
      if (dr.test) { nTe++; te += u; if (hit) teW++; }
      else { nTr++; tr += u; buy += b; if (hit) { trW++; cur = 0; } else if (++cur > maxL) maxL = cur; }
    }
    return { combo: null, formula: f, train: tr, test: te, trainRate: nTr ? trW / nTr : 0, testRate: nTe ? teW / nTe : 0, avgBuy: nTr ? buy / nTr : 0, maxL, nTr, nTe };
  }
  Object.assign(api, { NESTED, nestedIn, optimize, topCombos, describeCombo, evalFormula, comboStr, strCombo });
})(this);

// ---------- วิเคราะห์ 3 ช่วงพร้อมกัน: AAA (ช่วงเลือกสูตร) · AA (ช่วงล่าสุด) · A (ช่วงกลางโดยรอบ) ----------
// draws: [{h, res, w, x?}] · w = bitmask ช่วงที่งวดนั้นอยู่ (1 = AAA, 2 = AA, 4 = A) · x = เลขที่ผู้ใช้ตัดเพิ่มเองงวดนั้น (นับรวมกับทุกสูตร)
(function (root) {
  const api = typeof module !== 'undefined' ? module.exports : root.CutEngine;
  function popcnt(x) { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; }
  const WN = ['AAA', 'AA', 'A'];
  function optimize3(draws, payout, letters = api.letters(), mode = 'rest') {
    const CUT = mode === 'cut';
    const NL = Math.min(letters.length, 20), NC = 1 << NL;
    const P = [0, 1, 2].map(() => new Float64Array(NC)), W = [0, 1, 2].map(() => new Uint16Array(NC));
    const buy = new Float64Array(NC), maxN = new Uint8Array(NC), cur = new Uint16Array(NC), maxL = new Uint16Array(NC);
    const cnt = [0, 0, 0];
    const M = new Uint32Array(NC * 4), lm = new Uint32Array(NL * 4);
    for (const dr of draws) {
      const w = dr.w | 0; if (!w) continue;
      lm.fill(0);
      for (let i = 0; i < NL; i++) for (const x of api.cutNumbers(new Set([letters[i]]), dr.h)) { const n = +x; lm[i * 4 + (n >> 5)] |= (1 << (n & 31)) >>> 0; }
      const r = +dr.res, rw = r >> 5, rb = (1 << (r & 31)) >>> 0;
      const a = w & 1, b = w & 2, c4 = w & 4;
      if (a) cnt[0]++; if (b) cnt[1]++; if (c4) cnt[2]++;
      const P0 = P[0], P1 = P[1], P2 = P[2], W0 = W[0], W1 = W[1], W2 = W[2];
      M[0] = M[1] = M[2] = M[3] = 0;
      if (dr.x) for (const k of dr.x) { const n = +k; M[n >> 5] = (M[n >> 5] | (1 << (n & 31))) >>> 0; }   // ทุกสูตรต่อยอดจาก M[0]
      for (let c = 1; c < NC; c++) {
        const low = 31 - Math.clz32(c & -c), prev = (c & (c - 1)) * 4, o = c * 4, l = low * 4;
        const w0 = M[o] = M[prev] | lm[l], w1 = M[o + 1] = M[prev + 1] | lm[l + 1], w2 = M[o + 2] = M[prev + 2] | lm[l + 2], w3 = M[o + 3] = M[prev + 3] | lm[l + 3];
        const n = popcnt(w0) + popcnt(w1) + popcnt(w2) + popcnt(w3);
        const inCut = ((rw === 0 ? w0 : rw === 1 ? w1 : rw === 2 ? w2 : w3) & rb) !== 0;
        const hit = CUT ? inCut : !inCut;
        const bb = CUT ? n : 100 - n, u = hit ? payout - bb : -bb;
        if (a) { P0[c] += u; if (hit) W0[c]++; }
        if (b) { P1[c] += u; if (hit) W1[c]++; }
        if (c4) {
          P2[c] += u; buy[c] += bb; if (n > maxN[c]) maxN[c] = n;
          if (hit) { W2[c]++; cur[c] = 0; } else { const s = ++cur[c]; if (s > maxL[c]) maxL[c] = s; }
        }
      }
    }
    return { P, W, buy, maxN, maxL, cnt, NC, mode, letters: letters.slice(0, NL) };
  }
  function describe3(res, c) {
    const { P, W, cnt } = res;
    return { combo: c, formula: api.comboStr(c, res.letters), p: P.map(x => x[c]), rate: W.map((x, i) => cnt[i] ? x[c] / cnt[i] : 0), n: cnt.slice(), avgBuy: cnt[2] ? res.buy[c] / cnt[2] : 0, maxN: res.maxN[c], maxL: res.maxL[c] };
  }
  // สูตรเด่นของแต่ละช่วง + สูตร "สม่ำเสมอ" (อันดับแย่สุดใน 3 ช่วงดีที่สุด)
  // maxBuy: โหมดปกติ = ซื้อเฉลี่ยไม่เกิน · โหมดตัวตัด = ตัวตัดไม่เกินทุกงวดในช่วง A
  function pick3(res, maxBuy = 0) {
    const { P, NC, cnt } = res, red = api.NESTED.map(([s, b]) => [res.letters.indexOf(s), res.letters.indexOf(b)]).filter(([i, j]) => i >= 0 && j >= 0).map(([i, j]) => [1 << i, 1 << j]);
    const ok = [];
    for (let c = 1; c < NC; c++) {
      if (maxBuy && (res.mode === 'cut' ? (res.maxN[c] > maxBuy || res.maxN[c] === 0) : res.buy[c] / (cnt[2] || 1) > maxBuy)) continue;
      if (red.some(([s, b]) => (c & s) && (c & b))) continue;
      ok.push(c);
    }
    if (!ok.length) return null;
    const bits = (c) => { let n = 0; while (c) { c &= c - 1; n++; } return n; };
    // สูตรที่ได้ผลเหมือนกันทุกช่วง → เก็บตัวที่สั้นที่สุด
    const seen = new Map();
    for (const c of ok) { const key = P[0][c] + '|' + P[1][c] + '|' + P[2][c] + '|' + res.buy[c]; const o = seen.get(key); if (o == null || bits(c) < bits(o)) seen.set(key, c); }
    const uniq = [...seen.values()];
    const out = {};
    const rank = [0, 1, 2].map(k => { const s = uniq.slice().sort((x, y) => P[k][y] - P[k][x] || bits(x) - bits(y)); const m = new Map(); s.forEach((c, i) => m.set(c, i)); return { best: s[0], m }; });
    WN.forEach((nm, k) => { out[nm] = describe3(res, rank[k].best); });
    let bc = uniq[0], bs = Infinity, bsum = -Infinity;
    for (const c of uniq) {
      const worst = Math.max(rank[0].m.get(c), rank[1].m.get(c), rank[2].m.get(c)), sum = P[0][c] + P[1][c] + P[2][c];
      if (worst < bs || (worst === bs && sum > bsum)) { bs = worst; bc = c; bsum = sum; }
    }
    out.CONS = describe3(res, bc);
    out.CONS.worstRank = bs + 1; out.total = uniq.length;
    return out;
  }
  function evalFormula3(draws, f, payout, mode = 'rest') {
    const L = api.parseFormula(f), p = [0, 0, 0], wn = [0, 0, 0], n = [0, 0, 0];
    let buy = 0, maxN = 0, cur = 0, maxL = 0;
    for (const dr of draws) {
      const w = dr.w | 0; if (!w) continue;
      const cut = api.cutNumbers(L, dr.h); if (dr.x) for (const k of dr.x) cut.add(k);
      const CUT = mode === 'cut', b = CUT ? cut.size : 100 - cut.size, hit = CUT ? cut.has(dr.res) : !cut.has(dr.res), u = hit ? payout - b : -b;
      for (let k = 0; k < 3; k++) if (w & (1 << k)) { n[k]++; p[k] += u; if (hit) wn[k]++; }
      if (w & 4) { buy += b; if (cut.size > maxN) maxN = cut.size; if (hit) cur = 0; else if (++cur > maxL) maxL = cur; }
    }
    return { combo: null, formula: f, p, rate: wn.map((x, i) => n[i] ? x / n[i] : 0), n, avgBuy: n[2] ? buy / n[2] : 0, maxN, maxL };
  }
  Object.assign(api, { WN, optimize3, pick3, describe3, evalFormula3 });
})(this);

// ---------- วิเคราะห์ทุกสูตรพร้อมกัน (A–P + สูตรเพิ่มเองทั้งหมด) ----------
// ข้ามเฉพาะแบบที่ให้ผลซ้ำกันแน่นอนทุกงวด: (1) ตัวอักษรที่เท่ากับหลายตัวรวมกัน เช่น U = J+L (2) คู่ที่ตัวหนึ่งครอบอีกตัว เช่น B อยู่ใน J
(function (root) {
  const api = typeof module !== 'undefined' ? module.exports : root.CutEngine;
  function popcnt(x) { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; }
  const bits = popcnt, CAP = 1 << 20;
  function optimizeAll(draws, payout, letters = api.letters(), mode = 'rest', maxBuy = 0) {
    const D = draws.filter(x => x.w), ND = D.length, NL = letters.length, CUT = mode === 'cut';
    const lm = new Uint32Array(ND * NL * 4);
    D.forEach((dr, t) => { for (let i = 0; i < NL; i++) for (const x of api.cutNumbers(new Set([letters[i]]), dr.h)) { const n = +x; lm[(t * NL + i) * 4 + (n >> 5)] |= (1 << (n & 31)) >>> 0; } });
    const G = (t, i, k) => lm[(t * NL + i) * 4 + k];
    const sub = (i, j) => { for (let t = 0; t < ND; t++) for (let k = 0; k < 4; k++) if (G(t, i, k) & ~G(t, j, k)) return false; return true; };   // i อยู่ใน j ทุกงวด
    const SUB = Array.from({ length: NL }, (_, i) => Array.from({ length: NL }, (_, j) => i !== j && sub(i, j)));
    // (1) ตัดตัวที่เท่ากับการรวมตัวอื่น
    let keep = letters.map((_, i) => i); const same = [];
    for (let z = NL - 1; z >= 0; z--) {
      const inside = keep.filter(i => i !== z && SUB[i][z]); if (!inside.length) continue;
      let eq = true; for (let t = 0; t < ND && eq; t++) for (let k = 0; k < 4; k++) { let u = 0; for (const i of inside) u |= G(t, i, k); if ((u >>> 0) !== G(t, z, k)) { eq = false; break; } }
      if (eq) { keep = keep.filter(i => i !== z); same.push([letters[z], inside.filter(i => !inside.some(j => j !== i && SUB[i][j] && !(SUB[j][i] && j > i))).map(i => letters[i])]); }
    }
    // (2) แจกแจงเฉพาะชุดที่ไม่มีคู่ครอบกัน · ถ้ามากเกินกำลังเครื่อง ตัดสูตรเพิ่มเองที่ให้ผลแย่สุดออกทีละตัว
    const gen = (K) => {
      const n = K.length, con = K.map((a, i) => { let m = 0; K.forEach((b, j) => { if (i !== j && (SUB[a][b] || SUB[b][a])) m |= 1 << j; }); return m; });
      let cap = 4096, C = new Uint32Array(cap), par = new Uint32Array(cap), lt = new Uint8Array(cap), N = 1;
      for (let i = 0; i < n; i++) { const end = N; for (let c = 0; c < end; c++) { if (C[c] & con[i]) continue; if (N >= CAP) return null;
        if (N === cap) { cap *= 2; const a = new Uint32Array(cap), b = new Uint32Array(cap), e = new Uint8Array(cap); a.set(C); b.set(par); e.set(lt); C = a; par = b; lt = e; }
        C[N] = C[c] | (1 << i); par[N] = c; lt[N] = i; N++; } }
      return { C, par, lt, N };
    };
    const skipped = []; let g = gen(keep);
    while (!g) {
      const cus = keep.filter(i => !api.BASE.includes(letters[i])); if (!cus.length) throw new Error('สูตรมากเกินไป');
      const score = (i) => { let sz = 0, hit = 0; for (let t = 0; t < ND; t++) { for (let k = 0; k < 4; k++) sz += popcnt(G(t, i, k)); const r = +D[t].res; if (G(t, i, r >> 5) & (1 << (r & 31))) hit++; } return (CUT ? 1 : -1) * (hit * 98 - sz); };
      const w = cus.sort((a, b) => score(a) - score(b))[0]; skipped.push(letters[w]); keep = keep.filter(i => i !== w); g = gen(keep);
    }
    const { C, par, lt, N } = g, LT = keep.map(i => letters[i]);
    const P = [0, 1, 2].map(() => new Float64Array(N)), W = [0, 1, 2].map(() => new Uint16Array(N)), buy = new Float64Array(N), maxN = new Uint8Array(N), cur = new Uint16Array(N), maxL = new Uint16Array(N), cnt = [0, 0, 0];
    const M0 = new Uint32Array(N), M1 = new Uint32Array(N), M2 = new Uint32Array(N), M3 = new Uint32Array(N), lw = new Uint32Array(keep.length * 4);
    const [P0, P1, P2] = P, [W0, W1, W2] = W;
    for (let t = 0; t < ND; t++) {
      const dr = D[t], w = dr.w | 0, a = w & 1, b = w & 2, c4 = w & 4, r = +dr.res, rw = r >> 5, rb = (1 << (r & 31)) >>> 0, RM = rw === 0 ? M0 : rw === 1 ? M1 : rw === 2 ? M2 : M3;
      if (a) cnt[0]++; if (b) cnt[1]++; if (c4) cnt[2]++;
      keep.forEach((i, q) => { for (let k = 0; k < 4; k++) lw[q * 4 + k] = G(t, i, k); });
      const X = [0, 0, 0, 0]; if (dr.x) for (const k of dr.x) { const n = +k; X[n >> 5] = (X[n >> 5] | (1 << (n & 31))) >>> 0; }
      M0[0] = X[0]; M1[0] = X[1]; M2[0] = X[2]; M3[0] = X[3];
      for (let c = 1; c < N; c++) {
        const q = par[c], l = lt[c] * 4;
        const n = popcnt(M0[c] = M0[q] | lw[l]) + popcnt(M1[c] = M1[q] | lw[l + 1]) + popcnt(M2[c] = M2[q] | lw[l + 2]) + popcnt(M3[c] = M3[q] | lw[l + 3]);
        const inCut = (RM[c] & rb) !== 0, hit = CUT ? inCut : !inCut, bb = CUT ? n : 100 - n, u = hit ? payout - bb : -bb;
        if (a) { P0[c] += u; if (hit) W0[c]++; }
        if (b) { P1[c] += u; if (hit) W1[c]++; }
        if (c4) { P2[c] += u; buy[c] += bb; if (n > maxN[c]) maxN[c] = n; if (hit) { W2[c]++; cur[c] = 0; } else { const s = ++cur[c]; if (s > maxL[c]) maxL[c] = s; } }
      }
    }
    // เลือกสูตรเด่น: ผลเหมือนกันทุกช่วง → เก็บตัวที่สั้นที่สุด · CONS = อันดับแย่สุดใน 3 ช่วงดีที่สุด
    const ok = []; for (let c = 1; c < N; c++) { if (maxBuy && (CUT ? (maxN[c] > maxBuy || maxN[c] === 0) : buy[c] / (cnt[2] || 1) > maxBuy)) continue; ok.push(c); }
    const info = { tried: N - 1, same, skipped, letters: LT };
    if (!ok.length) return { pick: null, info };
    const B = (c) => bits(C[c]);
    const idx = Uint32Array.from(ok).sort((x, y) => P0[y] - P0[x] || P1[y] - P1[x] || P2[y] - P2[x] || buy[x] - buy[y] || B(x) - B(y) || C[x] - C[y]);
    let m = 0; const U = new Uint32Array(idx.length);
    for (let i = 0; i < idx.length; i++) { const c = idx[i], q = i ? idx[i - 1] : 0; if (i && P0[c] === P0[q] && P1[c] === P1[q] && P2[c] === P2[q] && buy[c] === buy[q]) continue; U[m++] = c; }
    const uniq = U.slice(0, m), worst = new Uint32Array(N), out = {};
    const desc = (c) => ({ combo: C[c], formula: LT.filter((_, i) => C[c] & (1 << i)).join(','), p: P.map(x => x[c]), rate: W.map((x, i) => cnt[i] ? x[c] / cnt[i] : 0), n: cnt.slice(), avgBuy: cnt[2] ? buy[c] / cnt[2] : 0, maxN: maxN[c], maxL: maxL[c] });
    api.WN.forEach((nm, k) => { const s = uniq.slice().sort((x, y) => P[k][y] - P[k][x] || B(x) - B(y) || C[x] - C[y]); out[nm] = desc(s[0]); for (let i = 0; i < m; i++) if (i > worst[s[i]]) worst[s[i]] = i; });
    let bc = uniq[0], bs = Infinity, sum = -Infinity;
    for (const c of uniq) { const q = P0[c] + P1[c] + P2[c]; if (worst[c] < bs || (worst[c] === bs && q > sum)) { bs = worst[c]; bc = c; sum = q; } }
    out.CONS = desc(bc); out.CONS.worstRank = bs + 1; out.total = m;
    return { pick: out, info };
  }
  Object.assign(api, { optimizeAll });
})(this);
