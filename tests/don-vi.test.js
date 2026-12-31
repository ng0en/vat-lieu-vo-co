import test from 'node:test';
import assert from 'node:assert/strict';
import { bangTuVanBan, docDanhSach, docThongTinLop, kiemThongTinLop, lapLenhGhi } from '../src/danh-sach-lop.js';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tachChiSo } from '../src/chi-so.js';
import { hienBaiHoc } from '../src/hien-thi.js';
import { chuanMa, docSoViet, docThamSoQR, quyDoi, soViet, taoMa, thamSoQR, tongHop } from '../src/diem-danh.js';
import { duocVao, timTuyen, TUYEN } from '../src/dinh-tuyen.js';
import { chonLop, sapXepLop, xacDinhVaiTro } from '../src/vai-tro.js';

// Dữ liệu giả, chỉ dùng để kiểm thử.
const PDT = [
  ['TRƯỜNG ĐẠI HỌC SƯ PHẠM TP. HCM'],
  ['Học kỳ:', null, 'Học Kỳ 2', 'Năm học:', '2026-2027'],
  ['Học phần: ', '2621CHEM1458 - Vật liệu vô cơ', 'Lớp học phần: ', '2621CHEM145801'],
  ['Thời gian học: Bắt đầu: 22/01/2027 - Kết thúc: 28/05/2027'],
  [],
  ['STT', 'Mã SV', 'Lớp SV', 'Họ lót', 'Tên', 'Ngày sinh', 'Điểm HP', 'Ghi chú'],
  ['1', '00.01', 'X', 'Thử', 'Một', '01/02/2004', null, 'mot@vd.edu.vn'],
  ['2', '00.02', 'X', 'Thử', 'Hai', new Date(Date.UTC(2004, 11, 9)), null, 'HAI@vd.edu.vn'],
  ['Số sinh viên dự học: ______', null, null, '_____'],
];

test('đọc file mẫu Phòng Đào tạo', () => {
  assert.deepEqual(docThongTinLop(PDT), { maLop: '2621CHEM145801', namHoc: '2026-2027', hocKi: '2', batDau: '22/01/2027', ketThuc: '28/05/2027' });
  const r = docDanhSach(PDT);
  assert.deepEqual(r.loi, []);
  assert.deepEqual(r.sinhVien, [
    { mssv: '00.01', hoTen: 'Thử Một', ngaySinh: '01/02/2004', email: 'mot@vd.edu.vn', nhom: null },
    { mssv: '00.02', hoTen: 'Thử Hai', ngaySinh: '09/12/2004', email: 'hai@vd.edu.vn', nhom: null },
  ]);
});

test('đọc CSV và bảng dán, có cột nhóm', () => {
  const csv = '\uFEFFMSSV,Họ tên,Ngày sinh,Email,Nhóm\r\nA1,"Thử, Ba",1/2/2004,a@vd.vn,3\r\n';
  assert.equal(docDanhSach(bangTuVanBan(csv)).sinhVien[0].hoTen, 'Thử, Ba');
  assert.equal(docDanhSach(bangTuVanBan(csv.replace('"Thử, Ba"', 'Thử').replaceAll(',', '\t'))).sinhVien[0].nhom, 3);
});

test('báo lỗi ngày sai, trùng, nhóm sai, thiếu email', () => {
  const r = docDanhSach(bangTuVanBan('MSSV;Họ tên;Ngày sinh;Email;Nhóm\nA1;X;31/02/2004;a@v.vn;1\nA1;Y;01/01/2004;a@v.vn;17\nA2;Z;01/01/2004;;1'));
  assert.equal(r.loi.length, 5);
  assert.match(docDanhSach([['gì đó']]).loi[0], /Không thấy dòng tên cột/);
});

test('kiểm thông tin lớp', () => {
  assert.equal(kiemThongTinLop({ maLop: '2621CHEM145801', namHoc: '2026-2027', hocKi: '2' }), null);
  assert.ok(kiemThongTinLop({ maLop: 'a/b', namHoc: '2026-2027', hocKi: '2' }));
  assert.ok(kiemThongTinLop({ maLop: 'abc', namHoc: '2026-2028', hocKi: '2' }));
});

test('nhập lại: giữ nhóm cũ, gỡ email cũ, không xoá người vắng', () => {
  const cu = [{ mssv: 'A', email: 'cu@v.vn', nhom: 4 }, { mssv: 'B', email: 'b@v.vn', nhom: 5 }];
  const r = lapLenhGhi([{ mssv: 'A', email: 'moi@v.vn', nhom: null }], cu);
  assert.equal(r.sinhVien[0].nhom, 4);
  assert.deepEqual(r.xoaEmail, ['cu@v.vn']);
  assert.deepEqual(r.vang.map((s) => s.mssv), ['B']);
  assert.throws(() => lapLenhGhi([{ mssv: 'C', email: 'b@v.vn', nhom: null }], cu), /Xoá sinh viên đó trước/);
});

test('vai trò', () => {
  const nd = { email: 'a@v.vn', emailVerified: true };
  assert.equal(xacDinhVaiTro(null, null, null), 'khach');
  assert.equal(xacDinhVaiTro(nd, { role: 'teacher' }, null), 'giang-vien');
  assert.equal(xacDinhVaiTro(nd, { role: 'khac' }, null), 'ngoai-lop');
  assert.equal(xacDinhVaiTro(nd, null, { lop: { L1: 'A' } }), 'sinh-vien');
  assert.equal(xacDinhVaiTro(nd, null, { lop: {} }), 'ngoai-lop');
  assert.equal(xacDinhVaiTro({ ...nd, emailVerified: false }, null, { lop: { L1: 'A' } }), 'chua-xac-minh');
  assert.equal(xacDinhVaiTro({ ...nd, emailVerified: false }, { role: 'teacher' }, null), 'giang-vien');
});

test('niên khoá: lớp mới nhất đứng đầu, nhớ lựa chọn cũ nếu còn', () => {
  const ds = sapXepLop([{ maLop: 'a', namHoc: '2026-2027', hocKi: '2' }, { maLop: 'c', namHoc: '2027-2028', hocKi: '1' }, { maLop: 'b', namHoc: '2026-2027', hocKi: '1' }]);
  assert.deepEqual(ds.map((l) => l.maLop), ['c', 'a', 'b']);
  assert.equal(chonLop(ds, 'b').maLop, 'b');
  assert.equal(chonLop(ds, 'khong-co').maLop, 'c');
  assert.equal(chonLop([], 'b'), null);
});

test('điều hướng theo quyền', () => {
  assert.equal(timTuyen('').ten, 'Lịch học');
  assert.equal(timTuyen('#/bai-hoc/1').duong, 'bai-hoc');
  assert.equal(timTuyen('#/khong-co'), null);
  const lop = TUYEN.find((t) => t.duong === 'lop').quyen;
  assert.deepEqual(['khach', 'ngoai-lop', 'sinh-vien', 'giang-vien'].map((v) => duocVao(lop, v)), [false, false, false, true]);
  assert.deepEqual(['khach', 'ngoai-lop', 'sinh-vien', 'giang-vien'].map((v) => duocVao('lop', v)), [false, false, true, true]);
});

test('chỉ số dưới: hạ cho công thức hoá học, giữ kí hiệu xi măng', () => {
  const xem = (s) => tachChiSo(s).map((d) => (d.duoi ? `_${d.chu}_` : d.chu)).join('');
  const cap = {
    'Al2O3': 'Al_2_O_3_', 'CaSO4·2H2O': 'CaSO_4_·2H_2_O', 'Ca(OH)2 và Mg(OH)2': 'Ca(OH)_2_ và Mg(OH)_2_', '3CaO·SiO2 = Ca3SiO5': '3CaO·SiO_2_ = Ca_3_SiO_5_',
    'Zn0,25Ni0,75Fe2O4': 'Zn_0,25_Ni_0,75_Fe_2_O_4_', 'khí N2': 'khí N_2_', 'C_td': 'C_td_', '0,7 SO3': '0,7 SO_3_', 'Na12[(AlO2)12(SiO2)12]·27H2O': 'Na_12_[(AlO_2_)_12_(SiO_2_)_12_]·27H_2_O',
  };
  for (const [a, b] of Object.entries(cap)) assert.equal(xem(a), b);
  for (const s of ['C3S, C2S, C3A, C4AF', 'C6AF2 và C3S2', 'ASTM C150', 'L1450', 'LC3', 'S̄', 'CLO 1', '65,5% CaO']) assert.equal(xem(s), s);
});

test('Markdown: HTML thô bị vô hiệu, công thức trong dòng', () => {
  const r = hienBaiHoc('# T\n\n<script>x</script> giá $KH = 0{,}9$\n');
  assert.equal(r.tieuDe, 'T');
  assert.ok(!r.html.includes('<script>') && r.html.includes('class="katex"'));
});

test('Markdown: khung ghi nhớ, tự kiểm tra, hình', () => {
  const r = hienBaiHoc('> [!ghi-nho] Al2O3 **x**\n\n> [!tu-kiem-tra] Hỏi?\n>\n> Trả lời\n\n> thường\n\n![Hình SiO2](hinh/a.svg)\n', { hinh: () => ({ svg: '<svg></svg>' }) }).html;
  assert.match(r, /<aside class="khung ghi-nho">[^]*Al<sub>2<\/sub>O<sub>3<\/sub> <strong>x<\/strong>[^]*<\/aside>/);
  assert.match(r, /<details class="khung tu-kiem-tra">\s*<summary>.*Hỏi\?<\/summary>\s*<p>Trả lời<\/p>\s*<\/details>/);
  assert.match(r, /<blockquote>\s*<p>thường/);
  assert.match(r, /<figure><svg><\/svg><figcaption>Hình SiO<sub>2<\/sub><\/figcaption><\/figure>/);
  assert.throws(() => hienBaiHoc('![a](b.svg)', { nghiemNgat: true }), /Thiếu hình/);
});

for (const f of globSync('noi-dung/tuan-*/ly-thuyet-sinh-vien.md')) {
  test(`${f} hiển thị đúng, không có đáp án`, () => {
    const nguon = readFileSync(f, 'utf8');
    assert.doesNotMatch(nguon.normalize('NFC'), /đáp án bài|bản có đáp án/i);
    // Công thức sai cú pháp hoặc thiếu hình sẽ ném lỗi.
    const hinh = (d) => (existsSync(join(dirname(f), d)) ? { svg: readFileSync(join(dirname(f), d), 'utf8') } : null);
    const r = hienBaiHoc(nguon, { nghiemNgat: true, hinh });
    assert.equal(r.html.split('<figure>').length, nguon.split(/^!\[/m).length);
    assert.equal(r.html.split('class="cong-thuc"').length, nguon.split('```latex').length);
    assert.equal(r.mucLuc.length, nguon.match(/^#{2,3} /gm).length);
    const chu = r.html.replace(/<[^>]+>/g, '');
    assert.doesNotMatch(chu, /\*\*|```|\| ---|<\?claude/);
  });
}

test('điểm danh: mã, QR, tổng hợp, quy đổi', () => {
  for (let i = 0; i < 200; i++) assert.match(taoMa(), /^[A-HJKMNP-Z2-9]{6}$/);
  assert.deepEqual(docThamSoQR(thamSoQR('2621CHEM145801', 12, 'ABC234')), { maLop: '2621CHEM145801', so: 12, ma: 'ABC234' });
  assert.equal(docThamSoQR('3'), null);
  assert.equal(chuanMa(' abc-234 '), 'ABC234');
  const t = tongHop(['A', 'B'], [{ mssv: 'A', buoi: 1, trangThai: 'tre' }, { mssv: 'X', buoi: 1, trangThai: 'vang' }], [{ mssv: 'B' }, { mssv: 'B' }, { mssv: 'X' }]);
  assert.deepEqual([t.get('A').dem, t.get('A').buoi.get(1), t.get('B').luot, t.has('X')], [{ tre: 1 }, 'tre', 2, false]);
  assert.equal(quyDoi(3, null), null);
  assert.equal(quyDoi(3, { moiLuot: 0.1, toiDa: null }), 0.3);
  assert.equal(quyDoi(9, { moiLuot: 0.25, toiDa: 1 }), 1);
  assert.deepEqual([docSoViet('0,25'), docSoViet('x'), docSoViet('-1'), soViet(0.25)], [0.25, null, null, '0,25']);
});
