import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FACES = 'URFDLB', POWS = ['', '2', "'"];
const BASIC = [
  { cp: [3,0,1,2,4,5,6,7], co: [0,0,0,0,0,0,0,0], ep: [3,0,1,2,4,5,6,7,8,9,10,11], eo: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { cp: [4,1,2,0,7,5,6,3], co: [2,0,0,1,1,0,0,2], ep: [8,1,2,3,11,5,6,7,4,9,10,0], eo: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { cp: [1,5,2,3,0,4,6,7], co: [1,2,0,0,2,1,0,0], ep: [0,9,2,3,4,8,6,7,1,5,10,11], eo: [0,1,0,0,0,1,0,0,1,1,0,0] },
  { cp: [0,1,2,3,5,6,7,4], co: [0,0,0,0,0,0,0,0], ep: [0,1,2,3,5,6,7,4,8,9,10,11], eo: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { cp: [0,2,6,3,4,1,5,7], co: [0,1,2,0,0,2,1,0], ep: [0,1,10,3,4,5,9,7,8,2,6,11], eo: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { cp: [0,1,3,7,4,5,2,6], co: [0,0,1,2,0,0,2,1], ep: [0,1,2,11,4,5,6,10,8,9,3,7], eo: [0,0,0,1,0,0,0,1,0,0,1,1] },
];
const fl = (f: string, n: number) => 9 * FACES.indexOf(f) + n - 1;
const CF = [
  [fl('U',9),fl('R',1),fl('F',3)],[fl('U',7),fl('F',1),fl('L',3)],[fl('U',1),fl('L',1),fl('B',3)],[fl('U',3),fl('B',1),fl('R',3)],
  [fl('D',3),fl('F',9),fl('R',7)],[fl('D',1),fl('L',9),fl('F',7)],[fl('D',7),fl('B',9),fl('L',7)],[fl('D',9),fl('R',9),fl('B',7)],
];
const EF = [
  [fl('U',6),fl('R',2)],[fl('U',8),fl('F',2)],[fl('U',4),fl('L',2)],[fl('U',2),fl('B',2)],
  [fl('D',6),fl('R',8)],[fl('D',2),fl('F',8)],[fl('D',4),fl('L',8)],[fl('D',8),fl('B',8)],
  [fl('F',6),fl('R',4)],[fl('F',4),fl('L',6)],[fl('B',6),fl('L',4)],[fl('B',4),fl('R',6)],
];
const CC = ['URF','UFL','ULB','UBR','DFR','DLF','DBL','DRB'];
const EC = ['UR','UF','UL','UB','DR','DF','DL','DB','FR','FL','BL','BR'];

interface Cubie { cp: Uint8Array; co: Uint8Array; ep: Uint8Array; eo: Uint8Array; }
const idCube = (): Cubie => ({
  cp: new Uint8Array([0,1,2,3,4,5,6,7]), co: new Uint8Array(8),
  ep: new Uint8Array([0,1,2,3,4,5,6,7,8,9,10,11]), eo: new Uint8Array(12),
});
const mulInto = (a: { cp: ArrayLike<number>; co: ArrayLike<number>; ep: ArrayLike<number>; eo: ArrayLike<number> }, b: { cp: ArrayLike<number>; co: ArrayLike<number>; ep: ArrayLike<number>; eo: ArrayLike<number> }, o: Cubie) => {
  for (let i = 0; i < 8; i++) { const f = b.cp[i]; o.cp[i] = a.cp[f]; const t = a.co[f] + b.co[i]; o.co[i] = t >= 3 ? t - 3 : t; }
  for (let i = 0; i < 12; i++) { const f = b.ep[i]; o.ep[i] = a.ep[f]; o.eo[i] = a.eo[f] ^ b.eo[i]; }
};
const mul = (a: Cubie, b: { cp: ArrayLike<number>; co: ArrayLike<number>; ep: ArrayLike<number>; eo: ArrayLike<number> }): Cubie => { const o = idCube(); mulInto(a, b, o); return o; };
const inv = (a: Cubie): Cubie => {
  const o = idCube();
  for (let i = 0; i < 8; i++) { o.cp[a.cp[i]] = i; o.co[a.cp[i]] = (3 - a.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { o.ep[a.ep[i]] = i; o.eo[a.ep[i]] = a.eo[i]; }
  return o;
};
const fromFacelets = (s: string): Cubie => {
  const c = idCube();
  for (let i = 0; i < 8; i++) {
    let ori = 0; while (ori < 3 && s[CF[i][ori]] !== 'U' && s[CF[i][ori]] !== 'D') ori++;
    const u = s[CF[i][ori]], c1 = s[CF[i][(ori+1)%3]], c2 = s[CF[i][(ori+2)%3]];
    for (let j = 0; j < 8; j++) if (CC[j][0] === u && CC[j][1] === c1 && CC[j][2] === c2) { c.cp[i] = j; c.co[i] = ori; break; }
  }
  for (let i = 0; i < 12; i++) {
    const a = s[EF[i][0]], b = s[EF[i][1]];
    for (let j = 0; j < 12; j++) {
      if (EC[j][0] === a && EC[j][1] === b) { c.ep[i] = j; c.eo[i] = 0; break; }
      if (EC[j][0] === b && EC[j][1] === a) { c.ep[i] = j; c.eo[i] = 1; break; }
    }
  }
  return c;
};

const MOVES: Cubie[] = [];
for (let f = 0; f < 6; f++) { let c = idCube(); for (let p = 0; p < 3; p++) { c = mul(c, BASIC[f]); MOVES.push(c); } }
const EP_MOVES = MOVES.map(m => m.ep), CP_MOVES = MOVES.map(m => m.cp);
const SYM_URF3: Cubie = {
  cp: new Uint8Array([0,4,5,1,3,7,6,2]), co: new Uint8Array([1,2,1,2,2,1,2,1]),
  ep: new Uint8Array([1,8,5,9,3,11,7,10,0,4,6,2]), eo: new Uint8Array([1,0,1,0,1,0,1,0,1,1,1,1]),
};
const SYM_URF3_INV = inv(SYM_URF3);

const CNK = new Int32Array(65);
for (let n = 0; n <= 12; n++) { CNK[n*5] = 1; for (let k = 1; k <= 4 && k <= n; k++) CNK[n*5+k] = CNK[(n-1)*5+k-1] + CNK[(n-1)*5+k]; }
const FACT = [1,1,2,6,24,120,720,5040,40320];
const getTwist = (co: Uint8Array) => (((((co[0]*3+co[1])*3+co[2])*3+co[3])*3+co[4])*3+co[5])*3+co[6];
const setTwist = (co: Uint8Array, t: number) => { let p=0; for (let i=6;i>=0;i--){const v=t%3;co[i]=v;p+=v;t=(t/3)|0;} co[7]=(3-p%3)%3; };
const getFlip = (eo: Uint8Array) => (eo[0]<<10)|(eo[1]<<9)|(eo[2]<<8)|(eo[3]<<7)|(eo[4]<<6)|(eo[5]<<5)|(eo[6]<<4)|(eo[7]<<3)|(eo[8]<<2)|(eo[9]<<1)|eo[10];
const setFlip = (eo: Uint8Array, f: number) => { let p=0; for (let i=10;i>=0;i--){const v=f&1;eo[i]=v;p^=v;f>>=1;} eo[11]=p; };
const getSlice = (ep: Uint8Array) => { let a=0,x=0; for (let j=11;j>=0;j--) if (ep[j]>=8) { a+=CNK[(11-j)*5+x+1]; x++; } return a; };
const setSlice = (ep: Uint8Array, s: number) => { ep.fill(0); let x=4; for (let j=0;j<12;j++){const c=CNK[(11-j)*5+x]; if (s>=c){ep[j]=8;s-=c;x--;}} };
const getPerm = (arr: Uint8Array, off: number, n: number) => {
  let r = 0;
  for (let i = 0; i < n; i++) { let k = 0; const v = arr[off+i]; for (let j = i+1; j < n; j++) if (arr[off+j] < v) k++; r = r * (n - i) + k; }
  return r;
};
const setPerm = (arr: Uint8Array, off: number, n: number, idx: number, base: number) => {
  const used = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const f = FACT[n-1-i]; let k = (idx / f) | 0; idx %= f; let v = 0;
    while (used[v] || k-- > 0) v++;
    used[v] = 1; arr[off+i] = base + v;
  }
};

const N_TWIST = 2187, N_FLIP = 2048, N_SLICE = 495, N_FS = N_FLIP * N_SLICE;
const N_CP = 40320, N_UDEP = 40320, N_SP = 24;
const P2_MOVES = [0,1,2,4,7,9,10,11,13,16], P2_FACE = P2_MOVES.map(m => (m/3)|0);
const NON_G1 = [3,5,6,8,12,14,15,17];

const twistMove = new Uint16Array(N_TWIST * 18);
const flipMove = new Uint16Array(N_FLIP * 18);
const sliceMove = new Uint16Array(N_SLICE * 18);
const cpMove18 = new Uint16Array(N_CP * 18);
const cpMove10 = new Uint16Array(N_CP * 10);
const udepMove = new Uint16Array(N_UDEP * 10);
const spMove = new Uint8Array(N_SP * 10);
const twistSym = new Uint16Array(N_TWIST * 16);
const fs2sym = new Int32Array(N_FS);
let p1Prun: Uint8Array;
const cpSpPrun = new Int8Array(N_CP * N_SP);
const udepSpPrun = new Int8Array(N_UDEP * N_SP);
const cpMinPrun = new Int8Array(N_CP);

const getP1Raw = (idx: number) => (idx & 1) ? (p1Prun[idx >> 1] >> 4) : (p1Prun[idx >> 1] & 15);
const setP1Raw = (idx: number, v: number) => {
  const b = idx >> 1;
  p1Prun[b] = (idx & 1) ? ((p1Prun[b] & 0x0f) | (v << 4)) : ((p1Prun[b] & 0xf0) | v);
};

function initTables() {
  const c = idCube(), o = idCube(), tmp8 = new Uint8Array(8), tmp12 = new Uint8Array(12);
  for (let i = 0; i < N_TWIST; i++) { setTwist(c.co, i); for (let m = 0; m < 18; m++) { mulInto(c, MOVES[m], o); twistMove[i*18+m] = getTwist(o.co); } }
  for (let i = 0; i < N_FLIP; i++) { setFlip(c.eo, i); for (let m = 0; m < 18; m++) { mulInto(c, MOVES[m], o); flipMove[i*18+m] = getFlip(o.eo); } }
  for (let i = 0; i < N_SLICE; i++) { setSlice(c.ep, i); for (let m = 0; m < 18; m++) { mulInto(c, MOVES[m], o); sliceMove[i*18+m] = getSlice(o.ep); } }
  for (let i = 0; i < N_CP; i++) {
    setPerm(c.cp, 0, 8, i, 0);
    for (let m = 0; m < 18; m++) { const mv = CP_MOVES[m]; for (let j = 0; j < 8; j++) tmp8[j] = c.cp[mv[j]]; cpMove18[i*18+m] = getPerm(tmp8, 0, 8); }
    for (let k = 0; k < 10; k++) cpMove10[i*10+k] = cpMove18[i*18+P2_MOVES[k]];
  }
  for (let i = 0; i < N_UDEP; i++) {
    setPerm(c.ep, 0, 8, i, 0);
    for (let k = 0; k < 10; k++) { const mv = EP_MOVES[P2_MOVES[k]]; for (let j = 0; j < 8; j++) tmp12[j] = c.ep[mv[j]]; udepMove[i*10+k] = getPerm(tmp12, 0, 8); }
  }
  for (let i = 0; i < N_SP; i++) {
    setPerm(c.ep, 8, 4, i, 8);
    for (let k = 0; k < 10; k++) { const mv = EP_MOVES[P2_MOVES[k]]; for (let j = 8; j < 12; j++) tmp12[j] = c.ep[mv[j]]; spMove[i*10+k] = getPerm(tmp12, 8, 4); }
  }

  const cpos = [[1,1,1],[-1,1,1],[-1,1,-1],[1,1,-1],[1,-1,1],[-1,-1,1],[-1,-1,-1],[1,-1,-1]];
  const epos = [[1,1,0],[0,1,1],[-1,1,0],[0,1,-1],[1,-1,0],[0,-1,1],[-1,-1,0],[0,-1,-1],[1,0,1],[-1,0,1],[-1,0,-1],[1,0,-1]];
  const applySym = (v: number[], s: number) => {
    let [x, y, z] = v;
    if (s & 8) x = -x;
    if (s & 4) { x = -x; y = -y; }
    for (let k = 0; k < (s & 3); k++) { const nx = -z; z = x; x = nx; }
    return [x, y, z];
  };
  const findV = (arr: number[][], v: number[]) => arr.findIndex(p => p[0]===v[0] && p[1]===v[1] && p[2]===v[2]);
  const symCp: Uint8Array[] = [], symEp: Uint8Array[] = [];
  for (let s = 0; s < 16; s++) {
    const cp = new Uint8Array(8), ep = new Uint8Array(12);
    for (let i = 0; i < 8; i++) cp[findV(cpos, applySym(cpos[i], s))] = i;
    for (let i = 0; i < 12; i++) ep[findV(epos, applySym(epos[i], s))] = i;
    symCp.push(cp); symEp.push(ep);
  }
  const symInv = new Uint8Array(16);
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { const v = applySym(applySym([1,2,3], b), a); if (v[0]===1&&v[1]===2&&v[2]===3){symInv[a]=b;break;} }

  const co0 = new Uint8Array(8), co1 = new Uint8Array(8);
  for (let t = 0; t < N_TWIST; t++) {
    setTwist(co0, t);
    for (let s = 0; s < 16; s++) {
      const cp = symCp[s];
      if (s >= 8) for (let i = 0; i < 8; i++) co1[i] = (3 - co0[cp[i]]) % 3;
      else for (let i = 0; i < 8; i++) co1[i] = co0[cp[i]];
      twistSym[t*16+s] = getTwist(co1);
    }
  }
  const sliceSym = new Uint16Array(N_SLICE * 16), sliceEoXor = new Uint16Array(N_SLICE * 16);
  const ep0 = new Uint8Array(12), ep1 = new Uint8Array(12);
  for (let sl = 0; sl < N_SLICE; sl++) {
    setSlice(ep0, sl);
    for (let s = 0; s < 16; s++) {
      const sep = symEp[s], u4odd = s & 1; let xm = 0;
      for (let i = 0; i < 12; i++) { const isSl = ep0[sep[i]] >= 8 ? 1 : 0; ep1[i] = isSl ? 8 : 0; if (u4odd && i < 11) xm = (xm << 1) | ((i >= 8 ? 1 : 0) ^ isSl); }
      sliceSym[sl*16+s] = getSlice(ep1); sliceEoXor[sl*16+s] = xm;
    }
  }
  const flipSym = new Uint16Array(N_FLIP * 16);
  const eo0 = new Uint8Array(12), eo1 = new Uint8Array(12);
  for (let f = 0; f < N_FLIP; f++) {
    setFlip(eo0, f);
    for (let s = 0; s < 16; s++) { const sep = symEp[s]; for (let i = 0; i < 12; i++) eo1[i] = eo0[sep[i]]; flipSym[f*16+s] = getFlip(eo1); }
  }

  fs2sym.fill(-1);
  const rep2fs = new Int32Array(65000), classSelfSym = new Uint16Array(65000);
  let nClass = 0;
  for (let sl = 0; sl < N_SLICE; sl++) {
    for (let f = 0; f < N_FLIP; f++) {
      const idx = sl * N_FLIP + f;
      if (fs2sym[idx] !== -1) continue;
      const cid = nClass++; rep2fs[cid] = idx; let sm = 0;
      for (let s = 0; s < 16; s++) {
        const nidx = sliceSym[sl*16+s] * N_FLIP + (flipSym[f*16+s] ^ sliceEoXor[sl*16+s]);
        if (nidx === idx) sm |= (1 << s);
        if (fs2sym[nidx] === -1) fs2sym[nidx] = (cid << 4) | symInv[s];
      }
      classSelfSym[cid] = sm;
    }
  }
  const fsClassMove = new Int32Array(nClass * 18);
  for (let cid = 0; cid < nClass; cid++) {
    const fs = rep2fs[cid], f = fs & 2047, sl = fs >> 11;
    for (let m = 0; m < 18; m++) fsClassMove[cid*18+m] = fs2sym[sliceMove[sl*18+m] * N_FLIP + flipMove[f*18+m]];
  }

  p1Prun = new Uint8Array((nClass * N_TWIST + 1) >> 1);
  p1Prun.fill(0x99);
  setP1Raw(0, 0);
  let frontier = new Int32Array([0]);
  for (let d = 0; d < 8; d++) {
    const nd = d + 1, storeNext = nd < 8;
    let nextCap = storeNext ? Math.min(2000000, Math.max(1024, frontier.length * 14)) : 0;
    let next = storeNext ? new Int32Array(nextCap) : new Int32Array(0);
    let nLen = 0;
    for (let fi = 0; fi < frontier.length; fi++) {
      const idx = frontier[fi], tw = idx % N_TWIST, cid = (idx - tw) / N_TWIST;
      const cOff = cid * 18, tOff = tw * 18;
      for (let m = 0; m < 18; m++) {
        const fcm = fsClassMove[cOff + m], ncid = fcm >> 4, sym = fcm & 15;
        const ntw = twistSym[twistMove[tOff + m] * 16 + sym];
        const nidx = ncid * N_TWIST + ntw;
        if (getP1Raw(nidx) === 9) {
          setP1Raw(nidx, nd);
          if (storeNext) { if (nLen === nextCap) { const tmp = new Int32Array(nextCap*2); tmp.set(next); next = tmp; nextCap *= 2; } next[nLen++] = nidx; }
          const sm = classSelfSym[ncid];
          if (sm > 1) for (let s = 1; s < 16; s++) if ((sm >> s) & 1) {
            const sidx = ncid * N_TWIST + twistSym[ntw * 16 + s];
            if (getP1Raw(sidx) === 9) { setP1Raw(sidx, nd); if (storeNext) { if (nLen === nextCap) { const tmp = new Int32Array(nextCap*2); tmp.set(next); next = tmp; nextCap *= 2; } next[nLen++] = sidx; } }
          }
        }
      }
    }
    if (storeNext) frontier = next.subarray(0, nLen);
  }

  const bfsP2 = (prun: Int8Array, nA: number, moveA: Uint16Array) => {
    prun.fill(-1);
    const q = new Int32Array(nA * N_SP);
    let h = 0, t = 0; prun[0] = 0; q[t++] = 0;
    while (h < t) {
      const idx = q[h++], d = prun[idx] + 1, b = idx % N_SP, a = (idx - b) / N_SP;
      const ao = a * 10, bo = b * 10;
      for (let k = 0; k < 10; k++) {
        const ni = moveA[ao + k] * N_SP + spMove[bo + k];
        if (prun[ni] === -1) { prun[ni] = d; q[t++] = ni; }
      }
    }
  };
  bfsP2(cpSpPrun, N_CP, cpMove10);
  bfsP2(udepSpPrun, N_UDEP, udepMove);
  for (let i = 0; i < N_CP; i++) {
    let mn = 99;
    for (let sp = 0; sp < N_SP; sp++) if (cpSpPrun[i * N_SP + sp] < mn) mn = cpSpPrun[i * N_SP + sp];
    cpMinPrun[i] = mn;
  }
}

const INV_FACE_MAP = [[0,1,2,3,4,5],[1,2,0,4,5,3],[2,0,1,5,3,4]];
const mapMove = (m: number, axis: number) => INV_FACE_MAP[axis][(m/3)|0] * 3 + (m%3);
const invMove = (m: number) => ((m/3)|0) * 3 + (2 - (m%3));
const getP1H = (tw: number, fl: number, sl: number) => {
  const fs = fs2sym[sl * N_FLIP + fl];
  return getP1Raw((fs >> 4) * N_TWIST + twistSym[tw * 16 + (fs & 15)]);
};

const epA = new Uint8Array(12), epB = new Uint8Array(12);
const leftStack: Cubie[] = Array.from({ length: 7 }, () => idCube());
const leafCube = idCube();

function solveCube(rootCube: Cubie): number[] {
  let bestMoves: number[] = [];
  let bestLen = 22;
  const p1Moves = new Int8Array(32), p2Moves = new Int8Array(32), p3Moves = new Int8Array(8);

  function searchP2(cp: number, udep: number, sp: number, rem: number, lastFace: number, depth: number): boolean {
    const h = Math.max(cpSpPrun[cp * N_SP + sp], udepSpPrun[udep * N_SP + sp]);
    if (h > rem) return false;
    if (rem === 0) return true;
    const cpo = cp * 10, udo = udep * 10, spo = sp * 10;
    if (rem === 1) {
      for (let k = 0; k < 10; k++) {
        if (cpMove10[cpo + k] !== 0) continue;
        const f = P2_FACE[k];
        if (f === lastFace || (depth > 0 && lastFace >= 3 && f === lastFace - 3)) continue;
        if (udepMove[udo + k] === 0 && spMove[spo + k] === 0) { p2Moves[depth] = P2_MOVES[k]; return true; }
      }
      return false;
    }
    for (let k = 0; k < 10; k++) {
      const f = P2_FACE[k];
      if (f === lastFace || (depth > 0 && lastFace >= 3 && f === lastFace - 3)) continue;
      p2Moves[depth] = P2_MOVES[k];
      if (searchP2(cpMove10[cpo + k], udepMove[udo + k], spMove[spo + k], rem - 1, f, depth + 1)) return true;
    }
    return false;
  }

  function runTwoPhase(c: Cubie, t0: number, f0: number, s0: number, h0: number, axis: number, isInv: boolean, d3: number, maxP1: number, nodeBudget: number) {
    let effMaxP1 = maxP1, effBudget = nodeBudget;
    if (d3 === 5 && h0 === 7) { effMaxP1 = 8; effBudget = 400; }
    else if (d3 === 4 && h0 === 8) { effMaxP1 = 9; effBudget = 160; }
    else if (d3 === 4 && h0 === 7) { effMaxP1 = 9; effBudget = 1300; }
    else if (d3 === 3 && h0 === 9) { effMaxP1 = 9; effBudget = 50; }
    else if (d3 === 3 && h0 === 8) { effMaxP1 = 10; effBudget = 1200; }
    const capP1 = Math.min(effMaxP1, bestLen - 1 - d3);
    if (h0 > capP1) return;
    const cp0 = getPerm(c.cp, 0, 8);
    let nodes = 0;

    function recordSolution(d1: number, d2: number) {
      const raw: number[] = [];
      for (let i = 0; i < d1; i++) raw.push(p1Moves[i]);
      for (let i = 0; i < d2; i++) raw.push(p2Moves[i]);
      for (let i = 0; i < d3; i++) raw.push(p3Moves[i]);
      const out = isInv ? raw.reverse().map(m => mapMove(invMove(m), axis)) : raw.map(m => mapMove(m, axis));
      const simp: number[] = [];
      for (const m of out) {
        if (simp.length > 0 && ((simp[simp.length - 1] / 3) | 0) === ((m / 3) | 0)) {
          const p = ((simp[simp.length - 1] % 3) + 1 + (m % 3) + 1) % 4;
          simp.pop();
          if (p > 0) simp.push(((m / 3) | 0) * 3 + (p - 1));
        } else simp.push(m);
      }
      if (simp.length < bestLen) { bestLen = simp.length; bestMoves = simp; }
    }

    function checkP2Leaf(cp: number, d1: number) {
      const maxD2 = bestLen - 1 - d1 - d3;
      if (maxD2 < 0 || cpMinPrun[cp] > maxD2) return;
      let src = c.ep, dst = epA, tmp = epB;
      for (let i = 0; i < d1; i++) {
        const mv = EP_MOVES[p1Moves[i]];
        for (let j = 0; j < 12; j++) dst[j] = src[mv[j]];
        src = dst; dst = tmp; tmp = src === epA ? epB : epA;
        if (src === dst) dst = src === epA ? epB : epA;
      }
      const sp = getPerm(src, 8, 4);
      const h2a = cpSpPrun[cp * N_SP + sp];
      if (h2a > maxD2) return;
      const udep = getPerm(src, 0, 8);
      const h2 = Math.max(h2a, udepSpPrun[udep * N_SP + sp]);
      if (h2 > maxD2) return;
      for (let d2 = h2; d2 <= maxD2; d2++) {
        if (searchP2(cp, udep, sp, d2, d1 > 0 ? ((p1Moves[d1 - 1] / 3) | 0) : -1, 0)) {
          recordSolution(d1, d2);
          return;
        }
      }
    }

    function searchP1(tw: number, fl: number, sl: number, cp: number, rem: number, lastFace: number, depth: number) {
      if (nodes >= effBudget) return;
      nodes++;
      const h = getP1H(tw, fl, sl);
      if (h > rem) return;
      if (rem === 0) { checkP2Leaf(cp, depth); return; }
      if (h === 0) return;
      const to = tw * 18, fo = fl * 18, so = sl * 18, cpo = cp * 18;
      if (rem === 1) {
        for (let i = 0; i < 8; i++) {
          const m = NON_G1[i];
          if (twistMove[to + m] !== 0) continue;
          const f = (m / 3) | 0;
          if (f === lastFace || (lastFace >= 3 && f === lastFace - 3)) continue;
          if (flipMove[fo + m] !== 0 || sliceMove[so + m] !== 0) continue;
          p1Moves[depth] = m;
          checkP2Leaf(cpMove18[cpo + m], depth + 1);
          if (depth + 1 + d3 >= bestLen) return;
        }
        return;
      }
      for (let m = 0; m < 18; m++) {
        const f = (m / 3) | 0;
        if (f === lastFace || (lastFace >= 3 && f === lastFace - 3)) continue;
        p1Moves[depth] = m;
        searchP1(twistMove[to + m], flipMove[fo + m], sliceMove[so + m], cpMove18[cpo + m], rem - 1, f, depth + 1);
        if (nodes >= effBudget || depth + d3 >= bestLen - 1) return;
      }
    }

    for (let d1 = h0; d1 <= capP1 && d1 + d3 < bestLen; d1++) {
      searchP1(t0, f0, s0, cp0, d1, -1, 0);
      if (nodes >= effBudget) break;
    }
  }

  const views: { c: Cubie; axis: number; isInv: boolean }[] = [];
  let cur = rootCube;
  for (let axis = 0; axis < 3; axis++) {
    views.push({ c: cur, axis, isInv: false });
    views.push({ c: inv(cur), axis, isInv: true });
    if (axis < 2) cur = mul(mul(SYM_URF3, cur), SYM_URF3_INV);
  }

  function evalAllViews(p3: Cubie, targetD3: number, maxP1: number, maxH0: number, budget: number) {
    const aco = p3.co, aep = p3.ep, aeo = p3.eo, acp = p3.cp;
    for (let vi = 0; vi < 6; vi++) {
      const v = views[vi], b = v.c;
      if (targetD3 === 0) {
        const t0 = getTwist(b.co), f0 = getFlip(b.eo), s0 = getSlice(b.ep), h0 = getP1H(t0, f0, s0);
        if (h0 <= maxH0) runTwoPhase(b, t0, f0, s0, h0, v.axis, v.isInv, 0, maxP1, budget);
      } else {
        const bcp = b.cp, bco = b.co, bep = b.ep, beo = b.eo;
        let t0 = 0, f0 = 0, s0 = 0, x = 0;
        for (let i = 0; i < 7; i++) { const t = aco[bcp[i]] + bco[i]; t0 = t0 * 3 + (t >= 3 ? t - 3 : t); }
        for (let i = 0; i < 11; i++) f0 = (f0 << 1) | (aeo[bep[i]] ^ beo[i]);
        for (let j = 11; j >= 0; j--) if (aep[bep[j]] >= 8) { s0 += CNK[(11 - j) * 5 + x + 1]; x++; }
        const h0 = getP1H(t0, f0, s0);
        if (h0 <= maxH0 && h0 <= bestLen - 1 - targetD3) {
          for (let i = 0; i < 8; i++) { const f = bcp[i]; leafCube.cp[i] = acp[f]; const t = aco[f] + bco[i]; leafCube.co[i] = t >= 3 ? t - 3 : t; }
          for (let i = 0; i < 12; i++) { const f = bep[i]; leafCube.ep[i] = aep[f]; leafCube.eo[i] = aeo[f] ^ beo[i]; }
          runTwoPhase(leafCube, t0, f0, s0, h0, v.axis, v.isInv, targetD3, maxP1, budget);
        }
      }
      if (bestLen <= 15) return;
    }
  }

  function dfsLeft(depth: number, targetD3: number, lastFace: number, maxP1: number, maxH0: number, budget: number) {
    if (bestLen <= 15) return;
    if (depth === targetD3) {
      evalAllViews(leftStack[depth], targetD3, maxP1, maxH0, budget);
      return;
    }
    const prev = leftStack[depth], next = leftStack[depth + 1];
    if (depth === 0) {
      for (let i = 0; i < 8; i++) {
        const m = NON_G1[i]; p3Moves[0] = m;
        const mv = MOVES[m]; next.cp.set(mv.cp); next.co.set(mv.co); next.ep.set(mv.ep); next.eo.set(mv.eo);
        dfsLeft(1, targetD3, (m / 3) | 0, maxP1, maxH0, budget);
      }
    } else {
      for (let m = 0; m < 18; m++) {
        const f = (m / 3) | 0;
        if (f === lastFace || (lastFace >= 3 && f === lastFace - 3)) continue;
        p3Moves[depth] = m;
        mulInto(prev, MOVES[m], next);
        dfsLeft(depth + 1, targetD3, f, maxP1, maxH0, budget);
      }
    }
  }

  const schedule: [number, number, number, number][] = [
    [0, 13, 13, 200000],
    [1, 12, 12, 32000],
    [2, 11, 11, 7000],
    [3, 10, 9, 4000],
    [4, 9, 8, 2800],
    [5, 8, 7, 2000],
  ];
  for (const [d3, maxP1, maxH0, budget] of schedule) {
    if (bestLen <= 15) break;
    if (d3 === 5 && bestLen <= 17) break;
    dfsLeft(0, d3, -1, maxP1, maxH0, budget);
  }
  return bestMoves;
}

const moveName = (m: number) => FACES[(m / 3) | 0] + POWS[m % 3];
initTables();
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
for (const id of readdirSync(I).sort()) {
  const cube = fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  const moves = solveCube(cube);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
