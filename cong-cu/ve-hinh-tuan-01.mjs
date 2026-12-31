// Vẽ hình cho bài tuần 1: node cong-cu/ve-hinh-tuan-01.mjs
// Khung vẽ rộng 360 để chữ vẫn đọc được trên điện thoại. Toạ độ giản đồ tính từ khối lượng mol.
import { mkdirSync, writeFileSync } from 'node:fs';

const RA = new URL('../noi-dung/tuan-01/hinh/', import.meta.url);
mkdirSync(RA, { recursive: true });
const MUC = '#18213a', NHAT = '#56607a', LUOI = '#d5dae6', NEN = '#eef1f7';
const MAU = { C3S: '#2a78d6', C2S: '#eb6834', C3A: '#1baf7a', C4AF: '#4a3aa7', khac: '#c3c9d6' };
const vn = (n, le = 1) => n.toFixed(le).replace('.', ',');
const T = (x, y, s, { c = 11, neo = 'start', dam, mau = MUC } = {}) => `<text x="${x}" y="${y}" font-size="${c}" text-anchor="${neo}" fill="${mau}"${dam ? ' font-weight="700"' : ''}>${s}</text>`;
const O = (x, y, w, h, mau, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${mau}"${r ? ` rx="${r}"` : ''}/>`;
const D = (d, mau = MUC, w = 1.5, them = '') => `<path d="${d}" fill="none" stroke="${mau}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${them}/>`;
const VUNG = (d, mau, mo = 1) => `<path d="${d}" fill="${mau}" fill-opacity="${mo}"/>`;
const CHAM = (x, y, mau = MUC, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${mau}" stroke="#fff" stroke-width="2"/>`;
function MUI(x1, y1, x2, y2, mau = NHAT) {
  const g = Math.atan2(y2 - y1, x2 - x1), k = (d) => `${(x2 - 6 * Math.cos(g + d)).toFixed(1)} ${(y2 - 6 * Math.sin(g + d)).toFixed(1)}`;
  return D(`M${x1} ${y1}L${x2} ${y2}M${k(0.5)}L${x2} ${y2}L${k(-0.5)}`, mau, 1.5);
}
const luu = (ten, cao, moTa, ...ruot) => writeFileSync(new URL(`${ten}.svg`, RA),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 ${cao}" role="img" aria-label="${moTa}" font-family="'Be Vietnam Pro', system-ui, sans-serif">\n${ruot.flat(9).join('\n')}\n</svg>\n`);

const M = { C: 56.08, S: 60.08, A: 101.96, F: 159.69 };
const phan = (o) => { const t = Object.entries(o).reduce((s, [k, n]) => s + n * M[k], 0); return Object.fromEntries(Object.entries(o).map(([k, n]) => [k, n * M[k] / t * 100])); };
// Mẫu dùng trong Ví dụ 1–3
const bogue = (C, S, A, F, SO3) => {
  const C3S = 4.071 * C - 7.6 * S - 6.718 * A - 1.43 * F - 2.852 * SO3;
  return { C3S, C2S: 2.867 * S - 0.7544 * C3S, C3A: 2.65 * A - 1.692 * F, C4AF: 3.043 * F };
};
const mau1 = bogue(64.5, 21.8, 5.4, 3.4, 0.6), mau2 = bogue(65.5, 20.8, 5.4, 3.4, 0.6);
const KHOANG = ['C3S', 'C2S', 'C3A', 'C4AF'];
const chuTren = { C3S: '#fff', C2S: MUC, C3A: MUC, C4AF: '#fff', khac: MUC };

/* 1. Từ nguyên liệu đến bê tông */
{
  const hop = (x, y, w, a, b, nen = NEN) => [O(x, y, w, b ? 40 : 28, nen, 6), T(x + w / 2, y + (b ? 17 : 18), a, { neo: 'middle', dam: 1 }), b && T(x + w / 2, y + 32, b, { neo: 'middle', c: 10, mau: NHAT })].filter(Boolean);
  luu('quy-trinh', 398, 'Sơ đồ từ đá vôi, đất sét, quặng sắt đến clinker, xi măng, hồ, vữa và bê tông',
    hop(4, 4, 112, 'Đá vôi', 'cho CaO'), hop(124, 4, 112, 'Đất sét, cát', 'cho SiO₂, Al₂O₃'), hop(244, 4, 112, 'Quặng sắt', 'cho Fe₂O₃'),
    MUI(60, 46, 140, 66), MUI(180, 46, 180, 66), MUI(300, 46, 220, 66),
    hop(90, 70, 180, 'Nghiền mịn, trộn đều', 'thành bột phối liệu'), MUI(180, 112, 180, 128),
    hop(90, 132, 180, 'Nung 1400–1450 °C', 'rồi làm nguội nhanh', '#f9eae5'), MUI(180, 174, 180, 190),
    hop(90, 194, 180, 'CLINKER', 'hạt cứng 10–80 mm', '#e6ebf8'), MUI(180, 236, 180, 252),
    hop(4, 256, 92, 'Thạch cao', '3–5%'), MUI(98, 276, 114, 276),
    hop(118, 256, 238, 'Nghiền mịn thành XI MĂNG', 'bột mịn màu xám', '#e6ebf8'),
    MUI(180, 298, 66, 324), MUI(230, 298, 180, 324), MUI(290, 298, 296, 324),
    hop(4, 328, 112, 'Hồ xi măng', '+ nước'), hop(124, 328, 112, 'Vữa', '+ nước + cát'), hop(244, 328, 112, 'Bê tông', '+ nước + cát + đá'),
    T(180, 388, 'Buổi này học từ phối liệu đến clinker.', { neo: 'middle', mau: NHAT }));
}

/* 2. Cùng một mẫu: tính theo oxide và theo khoáng */
{
  const ve = (y, ds) => { let x = 4; return ds.map(([ten, v, m, chu]) => { const w = v / 100 * 352, r = [O(x, y, w - 2, 34, m)]; r.push(w > 26 ? T(x + w / 2 - 1, y + 21, w > 60 ? `${ten} ${vn(v)}` : ten, { neo: 'middle', c: w > 60 ? 11 : 9, dam: 1, mau: chu }) : ''); x += w; return r; }); };
  const kh = KHOANG.map((k) => [k, mau1[k], MAU[k], chuTren[k]]);
  const conLai = 100 - KHOANG.reduce((s, k) => s + mau1[k], 0);
  luu('oxide-khoang', 166, 'Một mẫu clinker biểu diễn theo oxide và theo khoáng, đơn vị phần trăm khối lượng',
    T(4, 14, 'Phân tích hoá học cho biết oxide (%)', { dam: 1 }),
    ve(22, [['CaO', 65.5, '#6b7690', '#fff'], ['SiO₂', 21.8, '#98a2b8', MUC], ['', 5.4, '#b9c1d1', MUC], ['', 3.4, '#ccd2de', MUC], ['', 3.9, '#e2e6ee', MUC]]),
    T(356, 70, 'Al₂O₃ 5,4 · Fe₂O₃ 3,4 · khác 3,9', { neo: 'end', c: 10, mau: NHAT }),
    T(4, 98, 'Các oxide đó thật ra nằm trong khoáng (%)', { dam: 1 }),
    ve(106, [...kh, ['', conLai, MAU.khac, MUC]]),
    T(356, 154, `C3A ${vn(mau1.C3A)} · C4AF ${vn(mau1.C4AF)} · khác ${vn(conLai)}`, { neo: 'end', c: 10, mau: NHAT }));
}

/* 3. Ion trong C3S và C2S */
{
  const ion = (x, y, r, m, s, chu = '#fff') => [`<circle cx="${x}" cy="${y}" r="${r}" fill="${m}"/>`, T(x, y + 4, s, { neo: 'middle', c: 10, dam: 1, mau: chu })];
  const td = (x, y) => [VUNG(`M${x} ${y - 26}L${x + 28} ${y + 20}L${x - 28} ${y + 20}Z`, '#c9d4ee'), D(`M${x} ${y - 26}L${x + 28} ${y + 20}L${x - 28} ${y + 20}Z`, MAU.C3S), T(x, y + 11, 'SiO₄⁴⁻', { neo: 'middle', c: 10, dam: 1 })];
  luu('ion', 176, 'C3S gồm 3 ion canxi, một nhóm silicat và một ion oxit tự do; C2S gồm 2 ion canxi và một nhóm silicat',
    O(2, 2, 174, 172, NEN, 8), O(184, 2, 174, 172, NEN, 8),
    T(89, 22, 'C3S = Ca₃(SiO₄)O', { neo: 'middle', dam: 1 }), T(271, 22, 'β-C2S = Ca₂(SiO₄)', { neo: 'middle', dam: 1 }),
    td(62, 72), ion(130, 72, 19, '#a4442a', 'O²⁻'), [34, 86, 138].map((x) => ion(x, 122, 16, NHAT, 'Ca²⁺')),
    td(271, 72), [243, 299].map((x) => ion(x, 122, 16, NHAT, 'Ca²⁺')),
    T(89, 160, 'có O²⁻ riêng, tan nhanh', { neo: 'middle', c: 10.5 }), T(271, 160, 'không có O²⁻ riêng, tan chậm', { neo: 'middle', c: 10.5 }));
}

/* 4. Vi cấu trúc, hình vẽ phỏng */
{
  const luc = (x, y, r, g, k = 1) => VUNG(`M${[0, 1, 2, 3, 4, 5].map((i) => { const a = g + i * Math.PI / 3; return `${(x + r * Math.cos(a) * k).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`; }).join('L')}Z`, MAU.C3S);
  const tron = (x, y, r) => [`<circle cx="${x}" cy="${y}" r="${r}" fill="${MAU.C2S}"/>`, [-0.45, 0, 0.45].map((k) => { const n = r * Math.sqrt(1 - k * k) * 0.85; return D(`M${(x - n).toFixed(1)} ${y + k * r}L${(x + n).toFixed(1)} ${y + k * r}`, '#fff', 0.8); })];
  const ferit = [[104, 30], [160, 70], [62, 118], [212, 112], [130, 150], [262, 60], [310, 130], [205, 28], [24, 66], [338, 80], [250, 168], [30, 172]];
  luu('vi-cau-truc', 262, 'Hình vẽ phỏng mặt cắt clinker: alit có góc cạnh, belit tròn, C3A và ferit lấp khe',
    O(2, 2, 356, 190, MAU.C4AF, 8), ferit.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${13 + i % 3 * 4}" ry="8" fill="${MAU.C3A}"/>`),
    [[48, 38, 28, 0.2, 1.2], [132, 46, 25, 0.5, 0.95], [98, 98, 29, 0, 1.1], [232, 58, 27, 0.3, 1.15], [180, 118, 27, 0.1, 1.2], [36, 138, 25, 0.4, 1], [290, 92, 24, 0.6, 1.05], [324, 38, 24, 0.1, 1.05], [92, 164, 21, 0.2, 1.3], [318, 166, 20, 0.3, 1.4]].map((a) => luc(...a)),
    [[178, 34, 17], [282, 34, 14], [136, 120, 14], [234, 146, 21], [172, 168, 15], [262, 112, 13], [60, 84, 11], [332, 112, 12], [283, 148, 12]].map((a) => tron(...a)),
    [['C3S', 'Alit (C3S): góc cạnh', 4, 216], ['C2S', 'Belit (C2S): tròn, có vân', 184, 216], ['C3A', 'C3A: lấp khe', 4, 238], ['C4AF', 'Ferit C4AF: lấp khe', 184, 238]].map(([k, s, x, y]) => [O(x, y - 10, 12, 12, MAU[k], 2), T(x + 18, y, s)]),
    T(180, 258, 'Hình vẽ phỏng, không theo tỉ lệ', { neo: 'middle', c: 10, mau: NHAT }));
}

/* 5. Giản đồ CaO–SiO2, phần giàu CaO, trục % mol */
{
  const mol = (w) => { const c = w / M.C, s = (100 - w) / M.S; return c / (c + s) * 100; };
  const X = (m) => 40 + (m - 60) / 30 * 312, Y = (t) => 22 + (2250 - t) / 1250 * 300;
  const c2s = 200 / 3, eu = mol(69.5), pe = mol(71.5);
  const duong = (ds) => `M${ds.map(([m, t]) => `${X(m).toFixed(1)} ${Y(t).toFixed(1)}`).join('L')}`;
  const ngang = (a, b, t) => D(duong([[a, t], [b, t]]), MUC, 1.5);
  // Đường lỏng: đi qua các điểm đã biết, đoạn cong giữa các điểm là vẽ phỏng.
  const trai = Array.from({ length: 21 }, (_, i) => { const m = 60 + (c2s - 60) * i / 20; return [m, 2130 - 380 * ((c2s - m) / (c2s - 60)) ** 2]; });
  const phai = Array.from({ length: 11 }, (_, i) => { const u = i / 10; return [c2s + (eu - c2s) * u, 2130 - 80 * u * u]; });
  const cao = [[pe, 2070], [74.4, 2160], [75.6, 2250]];
  luu('gian-do-cao-sio2', 372, 'Giản đồ pha CaO–SiO2 phần từ 60 đến 90 phần trăm mol CaO',
    VUNG(`${duong([[c2s, 2050], [75, 2050], [75, 1250], [c2s, 1250]])}Z`, MAU.C3S, 0.14),
    [1000, 1250, 1500, 1750, 2000, 2250].map((t) => [D(duong([[60, t], [90, t]]), LUOI, 1), T(35, Y(t) + 4, t, { neo: 'end', c: 10, mau: NHAT })]),
    T(4, 12, 'Nhiệt độ (°C)', { c: 10, mau: NHAT }),
    [60, 70, 80, 90].map((m) => T(X(m), 337, m, { neo: 'middle', c: 10, mau: NHAT })), T(196, 354, '% mol CaO', { neo: 'middle', mau: NHAT }),
    D(duong([[60, 2250], [60, 1000], [90, 1000], [90, 2250]]), NHAT, 1),
    D(duong([[c2s, 1000], [c2s, 2130]]), MAU.C2S, 2.5), D(duong([[75, 1250], [75, 2070]]), MAU.C3S, 2.5),
    D(duong(trai)), D(duong(phai)), D(duong([[eu, 2050], [pe, 2070]])), D(duong(cao)),
    ngang(c2s, 75, 2050), ngang(pe, 90, 2070), ngang(c2s, 90, 1250), ngang(60, c2s, 1464),
    CHAM(X(eu), Y(2050)), CHAM(X(c2s), Y(2130), MAU.C2S),
    T(X(60.6), Y(2170), 'Lỏng', { dam: 1 }), T(X(60.5), Y(1610), 'C2S + lỏng', { c: 10 }), T(X(60.4), Y(1330), 'C3S2 + C2S', { c: 10 }),
    T(X(70.8), Y(1700), 'C2S', { neo: 'middle', dam: 1 }), T(X(70.8), Y(1640), '+ C3S', { neo: 'middle', dam: 1 }),
    T(X(82.5), Y(1700), 'C3S + CaO', { neo: 'middle', dam: 1 }), T(X(83.5), Y(2150), 'CaO + lỏng', { neo: 'middle' }),
    T(X(78.5), Y(1110), 'C2S + CaO', { neo: 'middle', dam: 1 }),
    T(X(75) + 5, Y(1400), 'C3S', { dam: 1 }), T(X(c2s) - 5, Y(1110), 'C2S', { dam: 1, neo: 'end' }),
    T(350, Y(1250) - 5, '1250 °C', { neo: 'end', c: 10 }), T(350, Y(2070) + 13, '2070 °C', { neo: 'end', c: 10 }),
    T(180, 369, 'Đoạn cong vẽ phỏng; điểm và đường ngang theo số liệu', { neo: 'middle', c: 10, mau: NHAT }));
}

/* 6–7. Giản đồ tam giác */
const tamGiac = (canh, x0, y0, tu) => ({ C = 0, S = 0, A = 0 }) => { // đỉnh trên CaO, trái SiO2, phải Al2O3; tu = %CaO ở đáy
  const t = C + S + A, k = 100 - tu, c = (C / t * 100 - tu) / k, a = A / t * 100 / k;
  return [x0 + canh * (a + c / 2), y0 - canh * Math.sqrt(3) / 2 * c];
};
const noi = (...p) => `M${p.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}`;
{
  const P = tamGiac(300, 30, 290, 0), v = { C: 60, S: 30, A: 10 };
  const dung = Object.values(v), ten = ['C', 'S', 'A'];
  const nua = (k, g) => { const o = { [k]: g }; const [a, b] = ten.filter((t) => t !== k); return noi(P({ ...o, [a]: 100 - g }), P({ ...o, [b]: 100 - g })); };
  luu('doc-tam-giac', 344, 'Cách đọc giản đồ tam giác, điểm ví dụ có 60 phần trăm CaO, 30 phần trăm SiO2, 10 phần trăm Al2O3',
    [20, 40, 60, 80].flatMap((g) => [...ten.map((k) => D(nua(k, g), LUOI, 1)), T(P({ C: g, S: 100 - g })[0] - 6, P({ C: g, S: 100 - g })[1] + 4, `${g}%`, { neo: 'end', c: 10, mau: NHAT })]), T(70, 90, 'thang CaO', { neo: 'middle', c: 10, mau: NHAT }),
    D(`${noi(P({ C: 1 }), P({ S: 1 }), P({ A: 1 }))}Z`, MUC, 1.5),
    D(nua('C', dung[0]), MAU.C3S, 2), D(nua('S', dung[1]), MAU.C2S, 2), D(nua('A', dung[2]), MAU.C3A, 2), CHAM(...P(v), MUC, 5),
    T(180, 22, '100% CaO', { neo: 'middle', dam: 1 }), T(4, 310, '100% SiO₂', { dam: 1 }), T(356, 310, '100% Al₂O₃', { neo: 'end', dam: 1 }),
    [['C3S', 'CaO 60%', 60], ['C2S', 'SiO₂ 30%', 160], ['C3A', 'Al₂O₃ 10%', 262]].map(([k, s, x]) => [D(`M${x - 22} 330h16`, MAU[k], 3), T(x, 334, s)]));
}
{
  const P = tamGiac(330, 15, 312, 50), k = { C3S: phan({ C: 3, S: 1 }), C2S: phan({ C: 2, S: 1 }), C3A: phan({ C: 3, A: 1 }) };
  const Xd = { C: 59.7, A: 32.8, S: 7.5 }, cl = { C: 65.5, S: 21.8, A: 5.4 };
  const [p1, p2, p3, px, pc] = [k.C3S, k.C2S, k.C3A, Xd, cl].map(P);
  luu('goc-cao', 372, 'Góc giàu CaO của giản đồ CaO–SiO2–Al2O3 với tam giác C3S, C2S, C3A và mẫu clinker',
    [60, 70, 80, 90].map((g) => [D(noi(P({ C: g, S: 100 - g }), P({ C: g, A: 100 - g })), LUOI, 1), T(P({ C: g, S: 100 - g })[0] - 5, P({ C: g, S: 100 - g })[1] + 4, `${g}%`, { neo: 'end', c: 10, mau: NHAT })]),
    D(`${noi(P({ C: 100 }), P({ C: 50, S: 50 }), P({ C: 50, A: 50 }))}Z`, MUC, 1.5),
    VUNG(`${noi(p1, p2, p3)}Z`, MAU.C3S, 0.16), D(`${noi(p1, p2, p3)}Z`, MAU.C3S, 1.5), D(noi(p1, px), '#a4442a', 2, 'stroke-dasharray="6 4"'),
    CHAM(...p1, MAU.C3S, 5), CHAM(...p2, MAU.C2S, 5), CHAM(...p3, MAU.C3A, 5), CHAM(...px, '#a4442a', 5), CHAM(...pc, MUC, 6),
    T(180, 18, '100% CaO', { neo: 'middle', dam: 1 }),
    T(p1[0] + 9, p1[1] - 6, 'C3S', { dam: 1 }), T(p2[0] + 6, p2[1] + 20, 'C2S', { dam: 1 }), T(p3[0] + 9, p3[1] + 2, 'C3A', { dam: 1 }), T(px[0], px[1] + 19, 'X', { dam: 1, neo: 'middle' }),
    T(15, 330, '50% CaO, 50% SiO₂', { c: 10, mau: NHAT }), T(345, 330, '50% CaO, 50% Al₂O₃', { neo: 'end', c: 10, mau: NHAT }),
    CHAM(24, 350, MUC, 6), T(36, 354, 'Mẫu clinker ở Ví dụ 1'), D('M190 350h24', '#a4442a', 2, 'stroke-dasharray="6 4"'), T(220, 354, 'Bão hoà vôi 100%'));
}

/* 8. Phản ứng theo nhiệt độ */
{
  const X = (t) => 12 + t / 1500 * 336;
  const ds = [['Bay hơi nước ẩm', 70, 110, '#8fb4e8'], ['Kaolinit mất nước cấu trúc', 400, 600, '#6d9fe2'], ['Đá vôi phân huỷ, thoát CO₂', 650, 1050, '#4c8adb'], ['Hình thành belit C2S', 650, 900, '#2a78d6'], ['Xuất hiện pha lỏng', 1300, 1450, '#2161b0'], ['C2S + CaO → alit C3S', 1300, 1450, '#184a88']];
  luu('nhiet-do-nung', 262, 'Các quá trình khi nung phối liệu theo nhiệt độ',
    [0, 300, 600, 900, 1200, 1500].map((t) => [D(`M${X(t)} 6V228`, LUOI, 1), T(X(t), 243, t, { neo: t === 0 ? 'start' : t === 1500 ? 'end' : 'middle', c: 10, mau: NHAT })]),
    ds.map(([s, a, b, m], i) => { const y = 10 + i * 36, phai = X(a) > 150; return [T(phai ? X(b) : X(a), y + 10, `${s}: ${a}–${b} °C`, { neo: phai ? 'end' : 'start' }), O(X(a), y + 15, X(b) - X(a), 12, m, 3)]; }),
    T(180, 258, 'Nhiệt độ của vật liệu (°C)', { neo: 'middle', mau: NHAT }));
}

/* 9. Hai cách làm nguội */
{
  const X = (u) => 44 + u * 306, Y = (t) => 20 + (1450 - t) / 1450 * 220;
  const d = (k) => noi(...Array.from({ length: 41 }, (_, i) => [X(i / 40), Y(30 + 1420 * Math.exp(-k * i / 40))]));
  luu('lam-nguoi', 312, 'Đường nguội nhanh và nguội chậm qua hai mốc 1250 và 500 độ C',
    [[1250, 'dưới 1250 °C: C3S có thể phân huỷ'], [500, 'dưới 500 °C: γ-C2S bền']].map(([t, s]) => [D(`M44 ${Y(t)}H350`, NHAT, 1.5, 'stroke-dasharray="6 4"'), t > 1000 ? T(350, Y(t) - 5, s, { neo: 'end', c: 10 }) : T(X(0.19), Y(t) - 5, s, { c: 10 }), T(39, Y(t) + 4, t, { neo: 'end', c: 10, mau: NHAT })]),
    T(39, Y(1450) + 1, '1450', { neo: 'end', c: 10, mau: NHAT }), D('M44 16V240H350', NHAT, 1),
    D(d(9), MAU.C3S, 2.5), D(d(1.5), MAU.C2S, 2.5),
    T(X(0.3), Y(210), 'Nguội nhanh', { dam: 1 }), T(X(0.6), Y(745), 'Nguội chậm', { dam: 1 }),
    T(197, 258, 'Thời gian', { neo: 'middle', mau: NHAT }), T(50, 12, 'Nhiệt độ (°C)', { c: 10, mau: NHAT }),
    D('M8 274h16', MAU.C3S, 3), T(30, 278, 'Nhanh: giữ C3S và β-C2S, dễ nghiền'), D('M8 292h16', MAU.C2S, 3), T(30, 296, 'Chậm: mất C3S, thêm CaO tự do, tự rã'),
    T(180, 310, 'Đường minh hoạ, không phải số đo', { neo: 'middle', c: 10, mau: NHAT }));
}

/* 10. KH và tỉ lệ C3S : C2S (chính xác theo hoá học lượng pháp) */
export const phanC3S = (kh) => { const x = 3 * kh - 2; return 228.31 * x / (228.31 * x + 172.24 * (1 - x)) * 100; };
{
  const X = (k) => 40 + (k - 2 / 3) * 3 * 308, Y = (p) => 226 - p * 2;
  const ds = Array.from({ length: 41 }, (_, i) => { const k = 2 / 3 + i / 120; return [X(k), Y(phanC3S(k))]; });
  luu('kh-c3s', 290, 'Tỉ lệ C3S trong phần silicat tăng từ 0 đến 100 phần trăm khi KH tăng từ 0,667 đến 1',
    VUNG(`${noi(...ds, [348, 26], [40, 26])}Z`, MAU.C2S, 0.22), VUNG(`${noi(...ds, [348, 226])}Z`, MAU.C3S, 0.22),
    [0, 25, 50, 75, 100].map((p) => [D(`M40 ${Y(p)}H348`, LUOI, 1), T(35, Y(p) + 4, p, { neo: 'end', c: 10, mau: NHAT })]),
    D(`M${X(0.85)} 26V226M${X(0.95)} 26V226`, NHAT, 1.5, 'stroke-dasharray="6 4"'), D(noi(...ds), MUC, 2),
    CHAM(X(0.884), Y(phanC3S(0.884)), MUC, 5),
    T(4, 12, '% khối lượng trong phần C3S + C2S', { c: 10, mau: NHAT }), T(110, 80, 'C2S', { dam: 1, c: 14 }), T(150, 200, 'C3S', { dam: 1, c: 14 }),
    [[2 / 3, '0,667'], [0.75, '0,75'], [0.85, '0,85'], [0.95, '0,95'], [1, '1']].map(([k, s]) => T(X(k), 242, s, { neo: 'middle', c: 10, mau: NHAT })), T(194, 258, 'KH', { neo: 'middle', mau: NHAT }),
    T(180, 282, `Chấm đen: mẫu Ví dụ 1, KH = 0,884, C3S chiếm ${vn(phanC3S(0.884), 0)}%`, { neo: 'middle', c: 10 }));
}

/* 11–12. Thanh ngang so sánh */
const thanhDoi = (ten, moTa, [a, b], ds, max, dv) => luu(ten, 44 + ds.length * 48, moTa,
  O(4, 6, 12, 12, '#2a78d6', 2), T(21, 16, a), O(184, 6, 12, 12, '#a9c6ee', 2), T(201, 16, b),
  ds.map(([s, u, w], i) => { const y = 34 + i * 48, R = (v) => v / max * 250; return [T(4, y + 21, s, { dam: 1 }), O(48, y, R(u), 15, '#2a78d6', 3), T(53 + R(u), y + 12, `${vn(u)}${dv}`), O(48, y + 17, R(w), 15, '#a9c6ee', 3), T(53 + R(w), y + 29, `${vn(w)}${dv}`)]; }));
{
  const q = { C3S: 120, C2S: 62, C3A: 207, C4AF: 100 }, tk = KHOANG.reduce((s, k) => s + mau1[k], 0), tq = KHOANG.reduce((s, k) => s + mau1[k] * q[k], 0);
  thanhDoi('nhiet-thuy-hoa', 'Phần khối lượng và phần nhiệt thuỷ hoá của từng khoáng', ['Phần khối lượng', 'Phần nhiệt toả ra'], KHOANG.map((k) => [k, mau1[k] / tk * 100, mau1[k] * q[k] / tq * 100]), 70, '%');
  thanhDoi('do-nhay', 'Kết quả Bogue trước và sau khi phân tích lệch 1 phần trăm', ['Phân tích gốc', 'CaO +1, SiO₂ –1'], ['C3S', 'C2S'].map((k) => [k, mau1[k], mau2[k]]), 75, '%');
}
console.log('Ví dụ 2:', mau1, 'Ví dụ 3:', mau2, 'KH→%C3S', [0.7, 0.8, 0.85, 0.9, 0.95].map((k) => [k, phanC3S(k).toFixed(1)]));
