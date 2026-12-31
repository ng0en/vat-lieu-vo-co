// Đọc danh sách lớp: file .xlsx của Phòng Đào tạo, file CSV, hoặc dán từ Excel.
// Mọi nguồn đều được đưa về "bảng" (mảng các dòng, mỗi dòng là mảng ô) rồi mới phân tích.
export const SO_NHOM = 16;
export const SV_MOI_NHOM = 3;
const TOI_DA = 150; // mỗi SV tối đa 3 lệnh ghi, một batch Firestore giữ dưới 500

export const boDau = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const COT = {
  mssv: ['mssv', 'ma so sinh vien', 'ma sinh vien', 'ma sv', 'ma so sv'],
  hoTen: ['ho ten', 'ho va ten', 'ho ten sinh vien'],
  hoLot: ['ho', 'ho lot', 'ho dem', 'ho va ten dem', 'ho va ten lot'],
  ten: ['ten'],
  ngaySinh: ['ngay sinh', 'ngay thang nam sinh'],
  email: ['email', 'e mail', 'email truong', 'dia chi email'],
  nhom: ['nhom', 'so nhom'],
};
const LA_EMAIL = /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/;

const haiSo = (n) => String(n).padStart(2, '0');

function chuO(o) {
  if (o == null) return '';
  if (o instanceof Date) return `${haiSo(o.getUTCDate())}/${haiSo(o.getUTCMonth() + 1)}/${o.getUTCFullYear()}`;
  return String(o).trim().replace(/\s+/g, ' ').normalize('NFC');
}
const chuanBang = (bang) => bang.map((d) => d.map(chuO));
const timDongTenCot = (bang) =>
  bang.findIndex((d) => d.filter(Boolean).length > 1 && d.some((o) => COT.mssv.includes(boDau(o))));

function tach(vanBan, phanCach) {
  const bang = [];
  let dong = [], o = '', trongNgoac = false;
  for (let i = 0; i < vanBan.length; i++) {
    const c = vanBan[i];
    if (trongNgoac) {
      if (c === '"' && vanBan[i + 1] === '"') { o += '"'; i++; }
      else if (c === '"') trongNgoac = false;
      else o += c;
    } else if (c === '"' && o === '') trongNgoac = true;
    else if (c === phanCach) { dong.push(o); o = ''; }
    else if (c === '\n') { dong.push(o); bang.push(dong); dong = []; o = ''; }
    else if (c !== '\r') o += c;
  }
  dong.push(o); bang.push(dong);
  return bang;
}

export function bangTuVanBan(vanBan) {
  const sach = vanBan.replace(/^\uFEFF/, '');
  const cac = ['\t', ';', ','].map((pc) => tach(sach, pc));
  return cac.find((b) => timDongTenCot(chuanBang(b)) >= 0) ?? cac[0];
}

export function chuanNgay(s) {
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (!m) return null;
  const [d, t, n] = m.slice(1).map(Number);
  const ngay = new Date(Date.UTC(n, t - 1, d));
  if (ngay.getUTCDate() !== d || ngay.getUTCMonth() !== t - 1) return null;
  return `${haiSo(d)}/${haiSo(t)}/${n}`;
}

/** Thông tin lớp ở phần đầu file Phòng Đào tạo. Trường nào không thấy thì để ''. */
export function docThongTinLop(bangGoc) {
  const bang = chuanBang(bangGoc);
  const iDau = timDongTenCot(bang);
  const o = bang.slice(0, iDau < 0 ? 0 : iDau).flat().filter(Boolean);
  const sau = (nhan) => {
    const i = o.findIndex((x) => boDau(x) === nhan);
    return i < 0 || o[i + 1]?.endsWith(':') ? '' : o[i + 1] ?? '';
  };
  const tg = /Bắt đầu:\s*(\S+)\s*-\s*Kết thúc:\s*(\S+)/i.exec(o.join('\n'));
  return {
    maLop: sau('lop hoc phan'),
    namHoc: /\d{4}-\d{4}/.exec(sau('nam hoc').replace(/\s/g, ''))?.[0] ?? '',
    hocKi: /\d/.exec(sau('hoc ky') || sau('hoc ki'))?.[0] ?? '',
    batDau: (tg && chuanNgay(tg[1])) ?? '',
    ketThuc: (tg && chuanNgay(tg[2])) ?? '',
  };
}

export function kiemThongTinLop({ maLop, namHoc, hocKi }) {
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(maLop)) return 'Mã lớp học phần chỉ gồm chữ không dấu, số, dấu gạch (3–40 kí tự).';
  const m = /^(\d{4})-(\d{4})$/.exec(namHoc);
  if (!m || Number(m[2]) !== Number(m[1]) + 1) return 'Năm học phải có dạng 2026-2027.';
  if (!/^[1-3]$/.test(hocKi)) return 'Học kì phải là 1, 2 hoặc 3.';
  return null;
}

export function docDanhSach(bangGoc) {
  const loi = [], canhBao = [], sinhVien = [];
  const bang = chuanBang(bangGoc);
  const iDau = timDongTenCot(bang);
  if (iDau < 0) return { sinhVien, canhBao, loi: ['Không thấy dòng tên cột. Cần có cột Mã SV, Họ tên, Ngày sinh và email.'] };

  const tenCot = bang[iDau].map(boDau);
  const than = bang.slice(iDau + 1);
  const viTri = Object.fromEntries(Object.entries(COT).map(([k, ds]) => [k, tenCot.findIndex((t) => ds.includes(t))]));
  // File Phòng Đào tạo không có cột Email; email nằm ở cột khác (Ghi chú).
  if (viTri.email < 0) viTri.email = tenCot.findIndex((_, c) => than.some((d) => LA_EMAIL.test(d[c] ?? '')));

  const thieu = [];
  if (viTri.hoTen < 0 && (viTri.hoLot < 0 || viTri.ten < 0)) thieu.push('Họ tên');
  if (viTri.ngaySinh < 0) thieu.push('Ngày sinh');
  if (viTri.email < 0) thieu.push('Email');
  if (thieu.length) return { sinhVien, canhBao, loi: [`Thiếu cột: ${thieu.join(', ')}.`] };

  const daCo = { mssv: new Map(), email: new Map() };
  than.forEach((d, i) => {
    const lay = (k) => (viTri[k] < 0 ? '' : d[viTri[k]] ?? '');
    // Phần chữ kí cuối file: không có mã SV lẫn email.
    if (!lay('mssv') && !LA_EMAIL.test(lay('email'))) return;
    const dong = iDau + i + 2;
    const chuNhom = lay('nhom').replace(/^nhóm\s*/i, '');
    const sv = {
      mssv: lay('mssv').toUpperCase(),
      hoTen: viTri.hoTen >= 0 ? lay('hoTen') : `${lay('hoLot')} ${lay('ten')}`.trim(),
      ngaySinh: chuanNgay(lay('ngaySinh')),
      email: lay('email').toLowerCase(),
      nhom: chuNhom === '' ? null : Number(chuNhom),
    };
    const bao = (t) => loi.push(`Dòng ${dong}: ${t}`);
    if (!/^[A-Z0-9][A-Z0-9._-]*$/.test(sv.mssv)) bao(`mã SV "${sv.mssv}" không hợp lệ.`);
    if (!sv.hoTen) bao('thiếu họ tên.');
    if (!sv.ngaySinh) bao(`ngày sinh "${lay('ngaySinh')}" không đúng dạng dd/mm/yyyy.`);
    if (!LA_EMAIL.test(sv.email)) bao(sv.email ? `email "${sv.email}" không hợp lệ.` : 'thiếu email.');
    if (sv.nhom !== null && !(Number.isInteger(sv.nhom) && sv.nhom >= 1 && sv.nhom <= SO_NHOM)) bao(`nhóm "${chuNhom}" phải từ 1 đến ${SO_NHOM}.`);
    for (const k of ['mssv', 'email']) {
      if (!sv[k]) continue;
      if (daCo[k].has(sv[k])) bao(`${k === 'mssv' ? 'mã SV' : 'email'} ${sv[k]} trùng với dòng ${daCo[k].get(sv[k])}.`);
      else daCo[k].set(sv[k], dong);
    }
    sinhVien.push(sv);
  });
  if (!sinhVien.length) loi.push('Không có sinh viên nào dưới dòng tên cột.');
  if (sinhVien.length > TOI_DA) loi.push(`Danh sách có ${sinhVien.length} sinh viên, tối đa ${TOI_DA}.`);

  const chuaNhom = sinhVien.filter((s) => s.nhom === null).length;
  if (chuaNhom) canhBao.push(`${chuaNhom} sinh viên chưa có nhóm. Nhóm đã lưu trước đó (nếu có) được giữ nguyên.`);
  for (let n = 1; n <= SO_NHOM; n++) {
    const dem = sinhVien.filter((s) => s.nhom === n).length;
    if (dem && dem !== SV_MOI_NHOM) canhBao.push(`Nhóm ${n} có ${dem} sinh viên, không phải ${SV_MOI_NHOM}.`);
  }
  return { sinhVien, loi, canhBao };
}

/**
 * Các lệnh ghi khi nhập danh sách vào MỘT lớp. Không tự xoá sinh viên vắng trong bản mới;
 * chỉ gỡ email cũ khỏi lớp khi một sinh viên đổi email.
 */
export function lapLenhGhi(moi, cu) {
  const cuTheoMssv = new Map(cu.map((s) => [s.mssv, s]));
  const mssvMoi = new Set(moi.map((s) => s.mssv));
  const emailMoi = new Set(moi.map((s) => s.email));
  const xungDot = cu.find((s) => !mssvMoi.has(s.mssv) && emailMoi.has(s.email));
  if (xungDot) throw new Error(`Email ${xungDot.email} đang thuộc sinh viên ${xungDot.mssv} đã lưu. Xoá sinh viên đó trước.`);
  return {
    sinhVien: moi.map((s) => ({ ...s, nhom: s.nhom ?? cuTheoMssv.get(s.mssv)?.nhom ?? null })),
    xoaEmail: moi.map((s) => cuTheoMssv.get(s.mssv)?.email).filter((e) => e && !emailMoi.has(e)),
    vang: cu.filter((s) => !mssvMoi.has(s.mssv)),
  };
}
