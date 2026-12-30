"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ANO_NOVO_SONG, playSong } from "@/lib/chiptune";
import { pixelFont } from "@/lib/pixelFont";
import { C, Pixels, Sprite, TECH_FRAMES, lerp, pixelLine, prog, techPalette, type Rect } from "./CampaignTrailer";

// Vinheta de Ano Novo (01/01/2027), no mesmo estilo 8-bit das outras: a equipe está na
// festa, passa um caminhão soltando fogos, um deles cai no poste e o poste pega fogo.
// Os técnicos apagam, sobem as escadas e repassam os fios e a fibra ("EI, SEM EMENDA!"),
// a luz volta e todo mundo comemora 2027. 12 quadros/s, ~45s.

const W = 96;
const H = 160;
const FPS = 12;

// Marcos da história (segundos). A música (ANO_NOVO_SONG) segue os mesmos tempos.
const VIRADA = 6.0;
const FOGO = 14.4; // o rojão acerta o poste
const APAGOU = 18.8;
const OBRA = 19.2;
const NO_TOPO = 23.2;
const FINAL = 35.2; // a luz volta
const PANEL_AT = 40.5;

const ARM_Y = 60; // cruzeta dos postes
const POLE_BASE = 148;
const POLE_L = 12;
const POLE_R = 80;
const LADDER_TOP = 74;
const LADDER_BASE = 152;
const GREEN = "#00E436";
const FIBER = GREEN;

// Trilho esquerdo das escadas na altura y (cada uma encostada no seu poste).
const slope = (y: number) => ((y - LADDER_TOP) * 9) / (LADDER_BASE - LADDER_TOP);
const railL = (y: number) => 16 + slope(y);
const railR = (y: number) => 72 - slope(y);

// Técnico comemorando: o mesmo boneco, de braços para cima.
const CHEER_TOP = [
  "S...HHH...S",
  "U..HHHHHL.U",
  "U.HHHHHHHHU",
  "U..SSKSK..U",
  "U..SSSSS..U",
  "UU..SSS..UU",
  ".UURUUURUU.",
  "..URRURRU..",
  "...URRRU...",
  "T..URURU...",
  "T.RRRRRRR..",
];
const CHEER_FRAMES = TECH_FRAMES.map((f) => [...CHEER_TOP, ...f.slice(CHEER_TOP.length)]);

const tech = (helmet: string, skin: string) => ({ ...techPalette(helmet), S: skin });
const PALETTES = [
  tech(C.white, C.peach),
  tech(C.yellow, "#8D5B3E"),
  tech(GREEN, C.peach),
  tech(C.red, C.brown),
  tech(C.orange, C.peach),
  tech(C.pink, "#8D5B3E"),
];

type Actor = { x: number; y: number; frame: number; cheer: boolean };

// Lugar de cada técnico: na festa, fugindo do fogo e na obra. 0 e 1 sobem nas escadas,
// 3 cuida da bobina (é quem grita "sem emenda") e 4 usa o extintor.
const CAST = [
  { festa: 25, fuga: 22, obra: railL(LADDER_BASE) + 4, y: 152 },
  { festa: 71, fuga: 45, obra: railR(LADDER_BASE) + 4, y: 152 },
  { festa: 9, fuga: 8, obra: 13, y: 156 },
  { festa: 48, fuga: 34, obra: 56, y: 157 },
  { festa: 60, fuga: 62, obra: 84, y: 156 },
  { festa: 37, fuga: 27, obra: 38, y: 155 },
];

function actor(i: number, t: number): Actor {
  const { festa, fuga, obra, y } = CAST[i];
  const jump = (speed: number, height: number) => Math.round(Math.abs(Math.sin(t * speed + i * 1.3)) * height);
  if (t < FOGO) {
    // chega correndo e dança; na virada, pula mais alto
    const p = prog(t, i * 0.15, 1.2 + i * 0.15);
    if (p < 1) return { x: lerp(festa < 48 ? -10 : 106, festa, p), y, frame: Math.floor(t * 8) % 2, cheer: false };
    const virou = t >= VIRADA;
    return {
      x: festa,
      y: y - jump(virou ? 7 : 5, virou ? 5 : 2),
      frame: 0,
      cheer: virou || (Math.floor(t * 2) + i) % 3 === 0,
    };
  }
  if (t < OBRA) {
    const p = prog(t, FOGO + 0.3, FOGO + 1.5);
    const panic = i !== 4 && t > FOGO && t < 17;
    return {
      x: lerp(festa, fuga, p) + (panic && p >= 1 ? Math.round(Math.sin(t * 12 + i)) : 0),
      y,
      frame: p < 1 || panic ? Math.floor(t * 8) % 2 : 0,
      cheer: panic,
    };
  }
  const p = prog(t, OBRA, OBRA + 1.2);
  const x = lerp(fuga, obra, p);
  if (p < 1) return { x, y, frame: Math.floor(t * 8) % 2, cheer: false };
  if (i < 2) {
    const fy = lerp(y, LADDER_TOP + 5, prog(t, OBRA + 1.4, NO_TOPO));
    const rail = i === 0 ? railL : railR;
    const speaking = i === 0 && t >= 30.6 && t < FINAL;
    return {
      x: rail(fy) + 4,
      y: fy,
      frame: t < NO_TOPO ? Math.floor(t * 4) % 2 : 0,
      cheer: t >= FINAL || (speaking && Math.floor(t * 3) % 2 === 0),
    };
  }
  if (t >= FINAL) return { x, y: y - jump(7, 5), frame: 0, cheer: true };
  return { x, y, frame: 0, cheer: i === 3 && t >= 28.2 && t < 30.6 };
}

// ---- Cenário -----------------------------------------------------------------

const BUILDINGS = [
  { x: 0, y: 93, w: 15 }, { x: 15, y: 81, w: 13 }, { x: 28, y: 99, w: 14 },
  { x: 42, y: 87, w: 12 }, { x: 54, y: 95, w: 15 }, { x: 69, y: 79, w: 12 }, { x: 81, y: 91, w: 15 },
];
const STARS = [[6, 8], [20, 18], [34, 6], [52, 14], [66, 5], [88, 10], [44, 30], [10, 40], [74, 34], [92, 46], [28, 48], [58, 46]];

function staticScene(): Rect[] {
  const r: Rect[] = [
    { x: 0, y: 0, w: W, h: 60, c: C.black },
    { x: 0, y: 60, w: W, h: 62, c: C.navy },
  ];
  for (const b of BUILDINGS) r.push({ x: b.x, y: b.y, w: b.w, h: 121 - b.y, c: C.purple }, { x: b.x, y: b.y, w: b.w, h: 1, c: C.lavender });
  r.push({ x: 0, y: 121, w: W, h: 3, c: C.lgray }); // calçada de lá
  r.push({ x: 0, y: 124, w: W, h: 20, c: C.dgray }); // rua
  for (let x = 3; x < W; x += 14) r.push({ x, y: 137, w: 7, h: 1, c: C.yellow });
  r.push({ x: 0, y: 144, w: W, h: 1, c: C.lgray }); // meio-fio
  r.push({ x: 0, y: 145, w: W, h: H - 145, c: C.lavender }); // calçada de cá
  for (let x = 0; x < W; x += 12) r.push({ x, y: 151, w: 6, h: 1, c: "#6B5F85" }, { x: x + 6, y: 157, w: 6, h: 1, c: "#6B5F85" });
  return r;
}

// Sem energia do momento em que o poste queima até a fibra e os fios voltarem.
const hasPower = (t: number) => t < FOGO + 0.5 || t >= FINAL;

function windows(t: number): Rect[] {
  const on = hasPower(t);
  const r: Rect[] = [];
  BUILDINGS.forEach((b, i) => {
    for (let y = b.y + 4, row = 0; y < 117; y += 6, row++)
      for (let x = b.x + 2, col = 0; x < b.x + b.w - 2; x += 4, col++) {
        const lit = (i * 5 + row * 3 + col * 7) % 4 !== 0;
        r.push({ x, y, w: 2, h: 3, c: on && lit ? ((i + row) % 3 ? C.yellow : C.orange) : C.navy });
      }
  });
  return r;
}

function poles(t: number): Rect[] {
  const r: Rect[] = [];
  for (const x of [POLE_L, POLE_R]) {
    r.push({ x, y: ARM_Y - 4, w: 4, h: POLE_BASE - ARM_Y + 4, c: C.lgray });
    r.push({ x: x + 3, y: ARM_Y - 4, w: 1, h: POLE_BASE - ARM_Y + 4, c: C.dgray });
    r.push({ x: x - 5, y: ARM_Y, w: 14, h: 2, c: C.brown });
    r.push({ x: x - 4, y: ARM_Y - 2, w: 2, h: 2, c: C.white }, { x: x + 6, y: ARM_Y - 2, w: 2, h: 2, c: C.white });
  }
  if (t >= FOGO + 0.8 && t < 24) {
    // topo do poste chamuscado
    r.push({ x: POLE_R, y: ARM_Y - 4, w: 4, h: 18, c: "#29211F" }, { x: POLE_R - 5, y: ARM_Y, w: 14, h: 2, c: "#29211F" });
    r.push({ x: POLE_R + 1, y: ARM_Y + 14, w: 2, h: 5, c: C.dgray });
  }
  return r;
}

// Cabo com "barriga" entre dois pontos.
function sagLine(x0: number, y0: number, x1: number, y1: number, sag: number, c: string): Rect[] {
  const out: Rect[] = [];
  for (let x = x0; x <= x1; x++) {
    const p = (x - x0) / (x1 - x0);
    out.push({ x, y: Math.round(y0 + (y1 - y0) * p + sag * 4 * p * (1 - p)), c });
  }
  return out;
}

const WIRES = [
  sagLine(POLE_L + 7, ARM_Y - 2, POLE_R - 3, ARM_Y - 2, 7, C.lgray),
  sagLine(POLE_L + 7, ARM_Y + 1, POLE_R - 3, ARM_Y + 1, 9, C.lgray),
];
const FIBER_SPAN = sagLine(POLE_L + 4, ARM_Y + 7, POLE_R, ARM_Y + 7, 9, FIBER);
const PARTY = sagLine(POLE_L + 4, 84, POLE_R, 84, 8, C.dgray);
const BULBS = [C.red, C.yellow, C.lblue, C.pink, GREEN];

function wires(t: number): Rect[] {
  const r: Rect[] = [
    ...pixelLine(0, ARM_Y + 2, POLE_L - 4, ARM_Y - 2, C.lgray),
    ...pixelLine(POLE_R + 8, ARM_Y - 2, W, ARM_Y + 1, C.lgray),
  ];
  if (t < FOGO + 0.8) r.push(...WIRES[0], ...WIRES[1]);
  else {
    if (t < 23.6) {
      // fios arrebentados, pendurados no poste da esquerda
      const s = Math.round(Math.sin(t * 3) * 2);
      r.push(...pixelLine(POLE_L + 7, ARM_Y, POLE_L + 12 + s, ARM_Y + 30, C.lgray));
    }
    WIRES.forEach((w, i) => r.push(...w.slice(0, Math.floor(w.length * prog(t, 23.6 + i * 0.6, 25.0 + i * 0.6)))));
  }
  // varal de luzes da festa
  r.push(...PARTY);
  const blink = Math.floor(t * 4);
  for (let k = 3; k < PARTY.length; k += 5) {
    const on = hasPower(t) && (Math.floor(k / 5) + blink) % 3 !== 0;
    r.push({ x: PARTY[k].x, y: PARTY[k].y + 1, w: 2, h: 2, c: on ? BULBS[Math.floor(k / 5) % BULBS.length] : "#3B3552" });
  }
  return r;
}

function ladder(rail: (y: number) => number, dy: number): Rect[] {
  const r: Rect[] = [];
  for (let y = LADDER_TOP; y <= LADDER_BASE; y++) {
    const x = Math.round(rail(y));
    r.push({ x, y: y + dy, c: C.orange }, { x: x + 7, y: y + dy, c: C.orange });
    if ((LADDER_BASE - y) % 6 === 4) r.push({ x: x + 1, y: y + dy, w: 6, h: 1, c: C.orange });
  }
  return r;
}

// Bobina no chão e o cabo inteiro (sem emenda!): bobina → escada → vão até o outro poste.
const REEL = { x: 43, y: 146 };
function fiber(t: number, climber: Actor): Rect[] {
  if (t < OBRA + 0.8) return [];
  const spin = t < 28.6 ? Math.floor(t * 6) % 2 : 0;
  const r: Rect[] = [
    { x: REEL.x, y: REEL.y, w: 9, h: 9, c: C.brown },
    { x: REEL.x + 1, y: REEL.y + 1, w: 7, h: 7, c: FIBER },
    { x: REEL.x + 3, y: REEL.y + 3, w: 3, h: 3, c: C.brown },
    { x: REEL.x + (spin ? 1 : 6), y: REEL.y + (spin ? 6 : 1), w: 2, h: 2, c: C.yellow },
  ];
  const top = t >= NO_TOPO;
  const end = top ? { x: POLE_L + 4, y: ARM_Y + 7 } : { x: climber.x + 3, y: climber.y - 6 };
  const up = pixelLine(REEL.x, REEL.y + 2, end.x, end.y, FIBER);
  const span = FIBER_SPAN.slice(0, Math.floor(FIBER_SPAN.length * prog(t, 26, 28.6)));
  const path = top ? [...up, ...span] : up;
  r.push(...path);
  if (t >= 33.8) {
    // luz correndo dentro da fibra
    const head = Math.floor((t - 33.8) * 90);
    path.forEach((p, k) => {
      if (k <= head && (((k - head) % 14) + 14) % 14 < 4) r.push({ x: p.x, y: p.y, c: C.white });
    });
  }
  return r;
}

// ---- Caminhão e fogos ----------------------------------------------------------

const TRUCK = [
  "..........................WWWWWWW...",
  "..........................WWWWWWWW..",
  "K.K.K.K.K.K.K.K.K.K.......WWBBBBWW..",
  "R.Y.L.R.Y.L.R.Y.L.R.......WWBBBBBW..",
  "R.Y.L.R.Y.L.R.Y.L.R.......WWBBBBBWW.",
  "RRRRRRRRRRRRRRRRRRRRRRRRR.WWWWWWWWW.",
  "RYYRYYRYYRYYRYYRYYRYYRYYR.WWWWWWWWWW",
  "RRRRRRRRRRRRRRRRRRRRRRRRR.WWWWWWWWWY",
  "DDDDDDDDDDDDDDDDDDDDDDDDDDDWWWWWWWWW",
  "...KKKK.......KKKK........KKKK......",
  "..KKDDKK.....KKDDKK......KKDDKK.....",
  "..KKDDKK.....KKDDKK......KKDDKK.....",
  "...KKKK.......KKKK........KKKK......",
];
const TRUCK_PALETTE = { W: C.white, B: C.lblue, R: C.red, Y: C.yellow, L: C.lblue, D: C.dgray, K: C.black };

function truckX(t: number): number {
  if (t < 6) return lerp(-38, 14, prog(t, 3.6, 6));
  if (t < 12.4) return lerp(14, 34, prog(t, 6, 12.4));
  return lerp(34, 104, prog(t, 12.4, 14.4));
}

type Shot = { at: number; x: number; y: number; c: string; c2: string; from?: number };
const up = 0.7; // subida de cada rojão
const SHOTS: Shot[] = [
  { at: 6.0, x: 30, y: 24, c: C.yellow, c2: C.white },
  { at: 6.8, x: 68, y: 18, c: C.lblue, c2: C.white },
  { at: 7.6, x: 48, y: 38, c: C.pink, c2: C.red },
  { at: 8.4, x: 18, y: 34, c: GREEN, c2: C.yellow },
  { at: 9.2, x: 78, y: 36, c: C.orange, c2: C.yellow },
  { at: 9.8, x: 42, y: 18, c: C.red, c2: C.white },
  { at: 10.6, x: 62, y: 40, c: C.yellow, c2: GREEN },
  { at: 11.2, x: 26, y: 20, c: C.lblue, c2: C.pink },
  { at: 11.8, x: 74, y: 22, c: C.pink, c2: C.white },
  // final: saem de trás dos prédios
  ...Array.from({ length: 16 }, (_, i): Shot => ({
    at: FINAL + 0.2 + i * 0.75,
    x: [22, 72, 46, 84, 12, 58, 34, 68][i % 8],
    y: [22, 34, 14, 18, 40, 44, 32, 12][i % 8],
    c: [C.yellow, C.pink, C.lblue, GREEN, C.red, C.orange, C.white, C.lavender][i % 8],
    c2: i % 2 ? C.white : C.yellow,
    from: 96,
  })),
];

function fireworks(t: number): Rect[] {
  const r: Rect[] = [];
  for (const s of SHOTS) {
    const dt = t - s.at;
    if (dt < 0 || dt > up + 1.4) continue;
    if (dt < up) {
      const p = dt / up;
      const x0 = s.from ? s.x : truckX(s.at) + 9;
      const y0 = s.from ?? 118;
      const e = 1 - (1 - p) * (1 - p);
      const x = Math.round(lerp(x0, s.x, e));
      const y = Math.round(lerp(y0, s.y, e));
      r.push({ x, y, h: 2, c: C.white }, { x, y: y + 2, h: 2, c: C.yellow }, { x, y: y + 5, c: C.orange });
      continue;
    }
    const b = dt - up;
    const reach = 17 * (1 - Math.exp(-b * 4));
    for (let k = 0; k < 32; k++) {
      if (b > 0.8 && (k + Math.floor(t * 12)) % 3 === 0) continue; // apaga cintilando
      const a = (k * Math.PI) / 8;
      const d = reach * (k < 16 ? 1 : 0.55);
      r.push({
        x: Math.round(s.x + Math.cos(a) * d),
        y: Math.round(s.y + Math.sin(a) * d + b * b * 7),
        w: b < 0.35 ? 2 : 1,
        h: b < 0.35 ? 2 : 1,
        c: k < 16 ? s.c : s.c2,
      });
    }
  }
  return r;
}

// O rojão desgovernado: sobe torto, dá uma volta e cai no poste da direita.
const STRAY: [number, number, number][] = [
  [12.4, 43, 118], [12.9, 34, 60], [13.3, 48, 26], [13.6, 64, 34], [13.8, 56, 46], [14.0, 62, 30], [14.15, 74, 28], [FOGO, POLE_R + 1, ARM_Y - 4],
];
function strayAt(t: number): [number, number] {
  let i = 0;
  while (i < STRAY.length - 2 && t >= STRAY[i + 1][0]) i++;
  const [t0, x0, y0] = STRAY[i];
  const [t1, x1, y1] = STRAY[i + 1];
  const p = prog(t, t0, t1);
  return [Math.round(lerp(x0, x1, p)), Math.round(lerp(y0, y1, p))];
}
function stray(t: number): Rect[] {
  if (t < STRAY[0][0] || t >= FOGO) return [];
  const r: Rect[] = [];
  for (let k = 9; k >= 1; k--) {
    const [x, y] = strayAt(Math.max(STRAY[0][0], t - k * 0.04));
    r.push({ x, y, c: k > 5 ? C.dgray : k % 2 ? C.orange : C.yellow });
  }
  const [x, y] = strayAt(t);
  r.push({ x: x - 1, y: y - 1, w: 3, h: 3, c: C.red }, { x, y, c: C.white });
  return r;
}

function fire(t: number): Rect[] {
  const r: Rect[] = [];
  const cx = POLE_R + 2;
  if (t >= FOGO && t < FOGO + 0.6) {
    const d = (t - FOGO) * 22;
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      r.push({ x: Math.round(cx + Math.cos(a) * d), y: Math.round(ARM_Y + Math.sin(a) * d), w: 2, h: 2, c: k % 2 ? C.yellow : C.orange });
    }
  }
  const power = prog(t, FOGO, FOGO + 1.2) * (1 - prog(t, 17.6, APAGOU));
  if (power > 0) {
    const f = Math.floor(t * 10);
    for (let x = -8; x <= 8; x++) {
      const edge = 1 - Math.abs(x) / 10;
      const h = Math.round((8 + ((x * 7 + f * 5 + 80) % 9)) * edge * power);
      if (h < 1) continue;
      r.push({ x: cx + x, y: ARM_Y + 3 - h, w: 1, h, c: C.red });
      if (h > 3) r.push({ x: cx + x, y: ARM_Y + 3 - Math.round(h * 0.65), w: 1, h: Math.round(h * 0.65), c: C.orange });
      if (h > 6) r.push({ x: cx + x, y: ARM_Y + 3 - Math.round(h * 0.35), w: 1, h: Math.round(h * 0.35), c: C.yellow });
    }
  }
  if (t >= FOGO + 0.6 && t < 22) {
    // fumaça
    for (let i = 0; i < 12; i++) {
      const life = (t * 0.7 + i / 12) % 1;
      r.push({ x: Math.round(cx + Math.sin(i * 2 + t * 2) * (2 + life * 7)), y: Math.round(ARM_Y - 10 - life * 40), w: 2, h: 2, c: i % 2 ? C.dgray : "#3B3552" });
    }
  }
  return r;
}

// Extintor de pó na mão do técnico 4.
function extinguisher(t: number, a: Actor): Rect[] {
  if (t < 16 || t >= OBRA) return [];
  const x = Math.round(a.x) + 6;
  const y = a.y - 9;
  const r: Rect[] = [
    { x, y, w: 3, h: 6, c: C.red },
    { x, y: y - 1, w: 3, h: 1, c: C.black },
    { x: x + 3, y: y - 2, w: 2, h: 1, c: C.black },
  ];
  if (t >= 16.8 && t < APAGOU) {
    for (let k = 0; k < 60; k++) {
      const p = (k / 60 + t * 1.6) % 1;
      if (p > prog(t, 16.8, 17.5)) continue;
      const spread = 1 + p * 6;
      r.push({
        x: Math.round(lerp(x + 5, POLE_R + 2, p) + Math.sin(k * 5) * spread),
        y: Math.round(lerp(y - 2, ARM_Y - 1, p) + Math.cos(k * 3) * spread * 0.7),
        w: p > 0.5 ? 2 : 1,
        h: p > 0.5 ? 2 : 1,
        c: k % 4 ? C.white : C.lgray,
      });
    }
  }
  return r;
}

function confetti(t: number): Rect[] {
  const from = t >= FINAL ? FINAL : VIRADA;
  if (t < VIRADA || (t > 13.5 && t < FINAL)) return [];
  const r: Rect[] = [];
  for (let i = 0; i < 40; i++) {
    const y = Math.floor((t - from) * (16 + (i % 4) * 5) - ((i * 29) % 90));
    if (y < 0) continue;
    r.push({ x: Math.floor((i * 23 + Math.sin(t * 2 + i) * 3 + W) % W), y: y % 150, w: 1 + (i % 2), h: 1, c: BULBS[i % BULBS.length] });
  }
  return r;
}

// ---- Falas -------------------------------------------------------------------

// Balão com a ponta para baixo, apoiado no ponto (x, y) da cena.
function Fala({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <span
      className="absolute -translate-x-1/2 -translate-y-full whitespace-nowrap border-2 border-black bg-white px-1.5 py-1 text-center text-[8px] leading-tight text-black"
      style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}
    >
      {children}
      <span className="absolute left-1/2 top-full h-1.5 w-1.5 -translate-x-1/2 bg-black" aria-hidden />
    </span>
  );
}

function Titulo({ children }: { children: ReactNode }) {
  return (
    <p className="absolute inset-x-0 top-[3%] px-2 text-center text-[9px] leading-relaxed text-yellow-300 [text-shadow:2px_2px_0_#000]">
      {children}
    </p>
  );
}

export default function AnoNovoTrailer({ withSound }: { withSound: boolean }) {
  const [t, setT] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const id = setInterval(() => {
      setT(Math.floor(((performance.now() - start) / 1000) * FPS) / FPS);
    }, 1000 / FPS);
    const stop = withSound ? playSong(ANO_NOVO_SONG) : null;
    return () => {
      clearInterval(id);
      stop?.();
    };
  }, [withSound]);

  return (
    <div className={pixelFont.className}>
      <AnoNovoFrame t={t} />
    </div>
  );
}

// Um quadro da vinheta no instante t (segundos).
export function AnoNovoFrame({ t }: { t: number }) {
  const scene = useMemo(staticScene, []);
  const cast = CAST.map((_, i) => actor(i, t));
  // quem está mais à frente (y maior) é desenhado por último
  const order = [0, 1, 5, 2, 4, 3];
  const rise = Math.round(lerp(90, 0, prog(t, OBRA + 0.2, OBRA + 1.1)));
  const stars: Rect[] = STARS.filter((_, i) => (Math.floor(t * 2) + i) % 4 !== 0).map(([x, y]) => ({ x, y, c: C.white }));
  const count = t >= 3 && t < VIRADA ? 3 - Math.floor(t - 3) : 0;
  const pulse = (k: number) => ({ transform: `scale(${1 + k * (Math.floor(t * 4) % 2)})` });
  const big = "absolute inset-x-0 text-center leading-snug text-yellow-300 [text-shadow:3px_3px_0_#FF004D]";

  return (
    <div className="relative w-full select-none overflow-hidden" style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" shapeRendering="crispEdges" aria-hidden>
        <Pixels rects={scene} />
        <Pixels rects={stars} />
        {t >= FINAL && <Pixels rects={fireworks(t)} />}
        {/* no final os fogos sobem de trás dos prédios */}
        {t >= FINAL && <Pixels rects={scene.slice(2)} />}
        <Pixels rects={windows(t)} />
        {t > 3.5 && t < FOGO && <Sprite rows={TRUCK} palette={TRUCK_PALETTE} x={truckX(t)} y={122 - (Math.floor(t * 6) % 2)} />}
        <Pixels rects={poles(t)} />
        <Pixels rects={wires(t)} />
        {t < FINAL && <Pixels rects={fireworks(t)} />}
        <Pixels rects={stray(t)} />
        <Pixels rects={fire(t)} />
        {t >= OBRA + 0.2 && <Pixels rects={[...ladder(railL, rise), ...ladder(railR, rise)]} />}
        <Pixels rects={fiber(t, cast[0])} />
        {order.map((i) => {
          const a = cast[i];
          return <Sprite key={i} rows={(a.cheer ? CHEER_FRAMES : TECH_FRAMES)[a.frame]} palette={PALETTES[i]} x={a.x - 5} y={a.y - 15} />;
        })}
        <Pixels rects={extinguisher(t, cast[4])} />
        <Pixels rects={confetti(t)} />
      </svg>

      {t < 3 && (
        <Titulo>
          FESTA DE ANO NOVO
          <br />
          DA EQUIPE!
        </Titulo>
      )}
      {count > 0 && (
        <p className={`${big} text-4xl`} style={{ top: "14%", ...pulse(0.15) }}>
          {count}
        </p>
      )}
      {t >= 1.8 && t < 3.6 && <Fala x={37} y={136}>CHEGA, GALERA!</Fala>}
      {t >= 7 && t < 9.4 && <Fala x={truckX(t) + 31} y={119}>OLHA OS FOGOS!</Fala>}
      {t >= 10 && t < 12.4 && <Fala x={79} y={133}>VIVA 2027!</Fala>}
      {t >= 12.9 && t < FOGO && <Fala x={48} y={134}>IH... AQUELE ALI...</Fala>}
      {t >= FOGO + 0.4 && t < 16.8 && (
        <Fala x={36} y={138}>
          O POSTE TÁ
          <br />
          PEGANDO FOGO!
        </Fala>
      )}
      {t >= 17 && t < OBRA && <Fala x={62} y={138}>DEIXA COMIGO!</Fala>}
      {t >= OBRA && t < 21.6 && (
        <Titulo>
          BORA, EQUIPE!
          <br />
          TODO MUNDO NA OBRA!
        </Titulo>
      )}
      {t >= 23.6 && t < 25.8 && <Fala x={68} y={58}>PUXA O FIO!</Fala>}
      {t >= 26 && t < 28.1 && <Fala x={50} y={138}>LÁ VAI FIBRA!</Fala>}
      {t >= 28.2 && t < 30.6 && (
        <Fala x={56} y={138}>
          EI!
          <br />
          SEM EMENDA!
        </Fala>
      )}
      {t >= 30.6 && t < 32.4 && <Fala x={22} y={60}>SAI DAÍ!</Fala>}
      {t >= 32.4 && t < FINAL && (
        <Fala x={22} y={60}>
          TÁ PENSANDO
          <br />
          QUE EU
          <br />
          SOU TU?!
        </Fala>
      )}
      {t >= 33.4 && t < FINAL && <Fala x={62} y={138}>KKKKKK!</Fala>}

      {t >= VIRADA && t < 9 && (
        <p className={`${big} text-lg`} style={{ top: "21%", ...pulse(0.08) }}>
          FELIZ
          <br />
          ANO NOVO!
        </p>
      )}
      {t >= FINAL && t < PANEL_AT && (
        <p className={`${big} text-2xl`} style={{ top: "14%", ...pulse(0.08) }}>
          FELIZ
          <br />
          2027!
        </p>
      )}

      {t >= PANEL_AT && (
        <div className="absolute inset-x-[6%] top-[6%] border-4 border-yellow-300 bg-[#1D2B53]/95 p-3 text-center text-[8px] leading-loose text-white shadow-[4px_4px_0_#000]">
          <p className="text-[13px] text-yellow-300">FELIZ 2027</p>
          <p className="mb-2 text-[10px] text-[#00E436]">EQUIPE!</p>
          <p>QUE O ANO SEJA IGUAL</p>
          <p>À NOSSA FIBRA:</p>
          <p className="mt-1 text-[#FFA300]">CHEIO DE LUZ</p>
          <p className="text-[#FFA300]">E SEM EMENDA!</p>
          <p className="mt-2 text-[#FF77A8]">TAMO JUNTO!</p>
        </div>
      )}
    </div>
  );
}
