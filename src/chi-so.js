import { h } from './h.js';

const NGUYEN_TO = new Set(('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr '
  + 'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Th U').split(' '));
const DON_CHAT = new Set(['H2', 'N2', 'F2']);
const SO = '(?:0,\\d+|\\d{1,2})?';
const NHOM = `[A-Z][a-z]?${SO}`;
const CONG_THUC = new RegExp(`(?<![\\p{L}\\p{M}])(?:${NHOM}|[([](?:${NHOM}|\\((?:${NHOM})+\\)${SO})+[)\\]]${SO})+(?![\\p{L}\\p{M}\\d])`, 'gu');
const KI_HIEU_CO_CHI_SO = /(?<![\p{L}\d])([A-Z])_([a-z]{1,3})(?![\p{L}\d])/gu;

/**
 * Tách chữ thành các đoạn { chu, duoi }. Chỉ hạ chỉ số cho công thức hoá học thật:
 * mọi kí hiệu là nguyên tố và có oxi hoặc một nguyên tố hai chữ cái. Nhờ vậy kí hiệu
 * xi măng (C3S, C2S, C3A, C4AF) và các mã như ASTM C150 được giữ nguyên.
 */
export function tachChiSo(chu) {
  const doan = [];
  const them = (c, duoi = false) => { if (c) doan.push({ chu: c, duoi }); };
  const cho = [];
  for (const m of chu.matchAll(CONG_THUC)) {
    const kh = m[0].match(/[A-Z][a-z]?/g);
    if (!/\d/.test(m[0]) || !kh.every((k) => NGUYEN_TO.has(k))) continue;
    if (!kh.some((k) => k === 'O' || k.length === 2) && !DON_CHAT.has(m[0])) continue;
    cho.push({ i: m.index, dai: m[0].length, manh: m[0].split(/(0,\d+|\d+)/).map((c, i) => [c, i % 2 === 1]) });
  }
  for (const m of chu.matchAll(KI_HIEU_CO_CHI_SO)) cho.push({ i: m.index, dai: m[0].length, manh: [[m[1], false], [m[2], true]] });
  let vt = 0;
  for (const c of cho.sort((a, b) => a.i - b.i)) {
    if (c.i < vt) continue;
    them(chu.slice(vt, c.i));
    c.manh.forEach(([x, d]) => them(x, d));
    vt = c.i + c.dai;
  }
  them(chu.slice(vt));
  return doan;
}

/** Chữ thường -> các nút DOM có chỉ số dưới. */
export const congThuc = (chu) => tachChiSo(chu).map((d) => (d.duoi ? h('sub', {}, d.chu) : d.chu));
