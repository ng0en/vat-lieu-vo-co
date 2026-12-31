// Phần tính toán của điểm danh và điểm cộng, không đụng tới giao diện hay Firestore.
export const TRANG_THAI = [
  { ma: 'co-mat', ten: 'Có mặt', kiHieu: 'C' },
  { ma: 'tre', ten: 'Đi trễ', kiHieu: 'T' },
  { ma: 'phep', ten: 'Có phép', kiHieu: 'P' },
  { ma: 'vang', ten: 'Không phép', kiHieu: 'K' },
];
export const tenTrangThai = (ma) => TRANG_THAI.find((t) => t.ma === ma)?.ten ?? 'Chưa ghi';
export const kiHieu = (ma) => TRANG_THAI.find((t) => t.ma === ma)?.kiHieu ?? '';

export const DOI_MA_GIAY = 30;
const CHU = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ I, L, O, 0, 1 vì dễ đọc nhầm

export function taoMa() {
  let ma = '';
  while (ma.length < 6) {
    const [b] = crypto.getRandomValues(new Uint8Array(1));
    if (b < 256 - (256 % CHU.length)) ma += CHU[b % CHU.length];
  }
  return ma;
}
export const chuanMa = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

// Mã QR mang đủ lớp, buổi và mã: q.2621CHEM145801.3.ABC234
export const thamSoQR = (maLop, so, ma) => `q.${maLop}.${so}.${ma}`;
export function docThamSoQR(s) {
  const m = /^q\.([A-Za-z0-9_-]+)\.(\d{1,2})\.([A-Z0-9]{6})$/.exec(s ?? '');
  return m && { maLop: m[1], so: Number(m[2]), ma: m[3] };
}

/** Map mssv -> { buoi: Map(so -> trangThai), dem: { 'co-mat': n, ... }, luot: n } */
export function tongHop(dsMssv, diemDanh, diemCong) {
  const kq = new Map(dsMssv.map((m) => [m, { buoi: new Map(), dem: {}, luot: 0 }]));
  for (const d of diemDanh) {
    const s = kq.get(d.mssv);
    if (!s) continue;
    s.buoi.set(d.buoi, d.trangThai);
    s.dem[d.trangThai] = (s.dem[d.trangThai] ?? 0) + 1;
  }
  for (const c of diemCong) if (kq.has(c.mssv)) kq.get(c.mssv).luot++;
  return kq;
}

/** Quy đổi lượt phát biểu -> điểm. Chưa cấu hình thì trả null. */
export function quyDoi(luot, cauHinh) {
  if (!cauHinh?.moiLuot) return null;
  const d = Math.round(luot * cauHinh.moiLuot * 100) / 100;
  return cauHinh.toiDa ? Math.min(d, cauHinh.toiDa) : d;
}
export const soViet = (n) => String(n).replace('.', ',');
export function docSoViet(s) {
  const t = String(s).trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}
