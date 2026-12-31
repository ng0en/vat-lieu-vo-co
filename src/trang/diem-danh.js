import { encode } from 'uqr';
import lich from '../../du-lieu/lich-hoc.json';
import { boDau } from '../danh-sach-lop.js';
import {
  chuanMa, docSoViet, docThamSoQR, DOI_MA_GIAY, kiHieu, quyDoi, soViet, taoMa, tenTrangThai, thamSoQR, tongHop, TRANG_THAI,
} from '../diem-danh.js';
import { congThuc } from '../chi-so.js';
import { h } from '../h.js';
import { thongBaoLoi } from '../loi.js';

const theoTen = (a, b) => {
  const t = (s) => s.hoTen.split(' ').at(-1);
  return t(a).localeCompare(t(b), 'vi') || a.hoTen.localeCompare(b.hoTen, 'vi');
};
const oBao = () => h('p', { class: 'bao', role: 'alert' });

export async function trangDiemDanh(kho, phien, thamSo, khiRoi) {
  if (!phien.lop) return [h('h1', {}, 'Điểm danh'), h('p', { class: 'nhac' }, 'Chưa có lớp nào. ', h('a', { href: '#/lop' }, 'Nhập danh sách lớp'), ' trước.')];
  if (phien.vaiTro === 'sinh-vien') {
    const quet = docThamSoQR(thamSo);
    return quet ? trangQuetMa(kho, phien, quet) : trangSinhVien(kho, phien, khiRoi);
  }
  const quet = docThamSoQR(thamSo);
  const so = quet ? quet.so : Number(thamSo);
  const b = lich.buoi.find((x) => x.so === so);
  return b ? trangMotBuoi(kho, phien, b, khiRoi) : trangTongHop(kho, phien, khiRoi);
}

/* ---------- Sinh viên ---------- */

const CHO_TOI_DA = 15000;
async function guiMa(kho, phien, { maLop, so, ma }) {
  const mssv = phien.mssvTheoLop[maLop];
  if (!mssv) throw new Error('Bạn không có tên trong lớp của mã này.');
  const cu = await kho.daDiemDanh(maLop, so, mssv);
  if (cu) return `Buổi ${so} của bạn đã được ghi: ${tenTrangThai(cu.trangThai)}.`;
  let dongHo;
  const hetGio = new Promise((_, tu) => { dongHo = setTimeout(() => tu(new Error('Mạng yếu, chưa gửi được. Hãy thử lại với mã mới.')), CHO_TOI_DA); });
  try {
    const nhan = await Promise.race([kho.diemDanhBangMa(maLop, so, mssv, ma), hetGio]);
    return `Đã điểm danh buổi ${so}: ${tenTrangThai(nhan)}.`;
  } catch (e) {
    if (e?.code === 'permission-denied') throw new Error('Mã không đúng hoặc đã hết hạn. Hãy dùng mã đang hiện trên màn chiếu.');
    throw e;
  } finally { clearTimeout(dongHo); }
}

async function trangQuetMa(kho, phien, quet) {
  let tin, loi;
  try { tin = await guiMa(kho, phien, quet); } catch (e) { loi = thongBaoLoi(e); }
  return [
    h('h1', {}, tin ? 'Điểm danh xong' : 'Chưa điểm danh được'),
    h('p', { class: tin ? 'xong' : 'bao', role: tin ? 'status' : 'alert' }, tin ?? loi),
    h('p', {}, h('a', { href: '#/diem-danh' }, tin ? 'Xem điểm danh của tôi' : 'Nhập mã bằng tay')),
  ];
}

function trangSinhVien(kho, phien, khiRoi) {
  const { maLop } = phien.lop;
  const mssv = phien.mssvTheoLop[maLop];
  const dangMo = h('section', { class: 'cua-toi' });
  const ketQua = h('section', {});
  const bao = oBao();
  const loi = (e) => { bao.textContent = thongBaoLoi(e); };
  let diemDanh = [], diemCong = [], cacBuoi = new Map(), daVe = null;

  function veDangMo() {
    const mo = [...cacBuoi].filter(([so, b]) => b.diemDanhMo && !diemDanh.some((d) => d.buoi === so)).map(([so]) => so);
    if (daVe === mo.join()) return; // giữ nguyên ô đang gõ
    daVe = mo.join();
    dangMo.replaceChildren(...(mo.length ? mo.map((so) => {
      const o = h('input', { name: 'ma', required: true, class: 'o-ma', maxlength: 8, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
      const nut = h('button', { type: 'submit' }, 'Điểm danh');
      const l = oBao();
      return h('form', {
        async onsubmit(ev) {
          ev.preventDefault();
          l.textContent = ''; nut.disabled = true;
          try { await guiMa(kho, phien, { maLop, so, ma: chuanMa(o.value) }); } catch (e) { l.textContent = thongBaoLoi(e); o.select(); }
          nut.disabled = false;
        },
      }, h('label', {}, `Buổi ${so} đang điểm danh. Nhập mã trên màn chiếu`, o), nut, l);
    }) : [h('p', {}, 'Hiện không có buổi nào đang chờ bạn điểm danh.')]));
  }

  function veKetQua() {
    const t = tongHop([mssv], diemDanh, diemCong).get(mssv);
    const diem = quyDoi(t.luot, phien.lop.quyDoi);
    ketQua.replaceChildren(
      h('h2', {}, 'Điểm cộng phát biểu'),
      h('p', {}, `${t.luot} lượt`, diem === null ? '. Giảng viên chưa đặt cách quy đổi ra điểm.' : `, quy đổi được ${soViet(diem)} điểm.`),
      h('h2', {}, 'Điểm danh'),
      h('p', {}, TRANG_THAI.map((x) => `${x.ten}: ${t.dem[x.ma] ?? 0}`).join(' · ')),
      h('ol', { class: 'buoi gon' }, lich.buoi.map((b) => h('li', { class: b.loai },
        h('div', { class: 'dong' }, h('span', { class: 'so' }, String(b.so)), h('span', { class: 'nd' }, congThuc(b.noiDung)),
          h('span', { class: `tt ${t.buoi.get(b.so) ?? ''}` }, tenTrangThai(t.buoi.get(b.so))))))));
  }
  const ve = () => { veDangMo(); veKetQua(); };
  khiRoi(kho.theoDoiCacBuoi(maLop, (m) => { cacBuoi = m; veDangMo(); }, loi));
  khiRoi(kho.theoDoiDiemDanh(maLop, { mssv }, (d) => {
    // Bỏ qua bản ghi máy chủ chưa xác nhận: mã sai vẫn hiện thoáng qua ở đây trước khi bị từ chối.
    diemDanh = d.filter((x) => !x.chuaXacNhan);
    ve();
  }, loi));
  khiRoi(kho.theoDoiDiemCong(maLop, { mssv }, (d) => { diemCong = d; veKetQua(); }, loi));
  return [h('h1', {}, 'Điểm danh và điểm cộng'), bao, dangMo, ketQua];
}

/* ---------- Giảng viên: tổng hợp ---------- */

async function trangTongHop(kho, phien, khiRoi) {
  const { maLop } = phien.lop;
  const ds = (await kho.docDanhSach(maLop)).sort(theoTen);
  const bang = h('div', { class: 'cuon', tabindex: 0, role: 'region', 'aria-label': 'Bảng tổng hợp điểm danh' });
  const bao = oBao();
  const loi = (e) => { bao.textContent = thongBaoLoi(e); };
  let diemDanh = [], diemCong = [];
  function ve() {
    const th = tongHop(ds.map((s) => s.mssv), diemDanh, diemCong);
    bang.replaceChildren(h('table', { class: 'tong-hop' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Họ tên'), lich.buoi.map((b) => h('th', { title: b.noiDung }, String(b.so))),
        TRANG_THAI.map((t) => h('th', { title: t.ten }, `Σ${t.kiHieu}`)), h('th', {}, 'Lượt'), h('th', {}, 'Điểm cộng'))),
      h('tbody', {}, ds.map((s) => {
        const t = th.get(s.mssv);
        const d = quyDoi(t.luot, phien.lop.quyDoi);
        return h('tr', {}, h('th', { scope: 'row' }, s.hoTen),
          lich.buoi.map((b) => h('td', { class: `tt ${t.buoi.get(b.so) ?? ''}`, title: tenTrangThai(t.buoi.get(b.so)) }, kiHieu(t.buoi.get(b.so)))),
          TRANG_THAI.map((x) => h('td', {}, String(t.dem[x.ma] ?? 0))), h('td', {}, String(t.luot)), h('td', {}, d === null ? '–' : soViet(d)));
      }))));
  }
  ve();
  khiRoi(kho.theoDoiDiemDanh(maLop, {}, (d) => { diemDanh = d; ve(); }, loi));
  khiRoi(kho.theoDoiDiemCong(maLop, {}, (d) => { diemCong = d; ve(); }, loi));

  const q = phien.lop.quyDoi;
  const baoQD = oBao();
  return [
    h('h1', {}, 'Điểm danh'),
    h('p', {}, 'Chọn buổi để điểm danh hoặc cộng điểm phát biểu.'),
    h('nav', { class: 'luoi-buoi', 'aria-label': 'Chọn buổi' }, lich.buoi.map((b) => h('a', { class: b.loai, href: `#/diem-danh/${b.so}`, title: b.noiDung }, String(b.so)))),
    bao,
    h('h2', {}, 'Tổng hợp cả lớp'),
    h('p', { class: 'ghi' }, TRANG_THAI.map((t) => `${t.kiHieu}: ${t.ten.toLowerCase()}`).join(', ') + '. Ô trống là chưa ghi.'),
    ds.length ? bang : h('p', { class: 'nhac' }, 'Lớp chưa có sinh viên.'),
    h('h2', {}, 'Quy đổi điểm cộng'),
    h('p', {}, 'Để trống ô đầu nếu chưa muốn quy đổi. Đổi lúc nào cũng được, số lượt phát biểu không thay đổi.'),
    h('form', {
      async onsubmit(ev) {
        ev.preventDefault();
        baoQD.textContent = '';
        const f = new FormData(ev.target);
        const [moi, toi] = ['moi', 'toi'].map((k) => f.get(k).trim());
        const moiLuot = moi === '' ? null : docSoViet(moi);
        const toiDa = toi === '' ? null : docSoViet(toi);
        if ((moi !== '' && !moiLuot) || (toi !== '' && !toiDa)) { baoQD.textContent = 'Nhập số lớn hơn 0, ví dụ 0,25.'; return; }
        try { await kho.luuQuyDoi(maLop, moiLuot ? { moiLuot, toiDa } : null); } catch (e) { baoQD.textContent = thongBaoLoi(e); }
      },
    },
    h('div', { class: 'hang' },
      h('label', {}, 'Điểm mỗi lượt', h('input', { name: 'moi', inputmode: 'decimal', value: q?.moiLuot ? soViet(q.moiLuot) : '' })),
      h('label', {}, 'Tối đa', h('input', { name: 'toi', inputmode: 'decimal', value: q?.toiDa ? soViet(q.toiDa) : '' }))),
    h('button', { type: 'submit' }, 'Lưu cách quy đổi'), baoQD),
  ];
}

/* ---------- Giảng viên: một buổi ---------- */

function veQR(chu) {
  const { data, size } = encode(chu, { ecc: 'M', border: 2 });
  let d = '';
  data.forEach((hang, y) => hang.forEach((den, x) => { if (den) d += `M${x} ${y}h1v1h-1z`; }));
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Mã QR điểm danh');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  p.setAttribute('shape-rendering', 'crispEdges');
  svg.append(p);
  return svg;
}

async function trangMotBuoi(kho, phien, b, khiRoi) {
  const { maLop } = phien.lop;
  const ds = (await kho.docDanhSach(maLop)).sort(theoTen);
  const bao = oBao();
  const loi = (e) => { console.error(e); bao.textContent = thongBaoLoi(e); };
  const lam = (viec) => async (ev) => {
    const nut = ev?.currentTarget;
    bao.textContent = '';
    if (nut) nut.disabled = true;
    try { await viec(); } catch (e) { loi(e); }
    if (nut) nut.disabled = false;
  };
  let buoi = null, diemDanh = new Map(), luot = [];

  // --- Khung chiếu mã. Chỉ máy bấm "chiếu" mới đổi mã, để mở thêm trên điện thoại không làm loạn mã.
  let dangChieu = false, ma = '', dongHo, dongHoGiay, conLai = 0, roi = false;
  const oQR = h('div', { class: 'qr' });
  const oMa = h('p', { class: 'ma-lon' });
  const oGiay = h('p', { class: 'ghi' });
  const oDem = h('p', { class: 'dem' });
  const khungMa = h('div', { class: 'khung-ma' }, oQR, h('div', {}, h('p', {}, 'Quét mã, hoặc vào web rồi nhập'), oMa, oGiay, oDem,
    h('button', {
      class: 'phu', type: 'button',
      onclick: () => (document.fullscreenElement ? document.exitFullscreen() : khungMa.requestFullscreen().catch(loi)),
    }, 'Toàn màn hình')));

  async function doiMa() {
    clearTimeout(dongHo);
    if (!dangChieu || roi) return;
    const moi = taoMa();
    try {
      await kho.datMa(maLop, b.so, moi, ma);
      if (!dangChieu || roi) return;
      ma = moi;
      oQR.replaceChildren(veQR(`${location.origin}${location.pathname}#/diem-danh/${thamSoQR(maLop, b.so, ma)}`));
      oMa.textContent = `${ma.slice(0, 3)} ${ma.slice(3)}`;
      conLai = DOI_MA_GIAY;
      demGiay();
      dongHo = setTimeout(doiMa, DOI_MA_GIAY * 1000);
    } catch (e) { loi(e); dongHo = setTimeout(doiMa, 5000); }
  }
  function demGiay() {
    clearInterval(dongHoGiay);
    const ghi = () => { oGiay.textContent = `Đổi mã sau ${Math.max(conLai, 0)} giây`; };
    ghi();
    dongHoGiay = setInterval(() => { conLai--; ghi(); }, 1000);
  }
  const ngungChieu = () => { dangChieu = false; clearTimeout(dongHo); clearInterval(dongHoGiay); };
  khiRoi(() => { roi = true; ngungChieu(); });

  const dieuKhien = h('section', { class: 'cua-toi dieu-khien' });
  const chieu = async () => { dangChieu = true; await doiMa(); veDieuKhien(); };
  const mo = lam(async () => { await kho.datBuoi(maLop, b.so, { diemDanhMo: true, nhan: buoi?.nhan ?? 'co-mat' }); await chieu(); });
  const dong = lam(async () => {
    ngungChieu();
    if (document.fullscreenElement) await document.exitFullscreen();
    await kho.datBuoi(maLop, b.so, { diemDanhMo: false });
    veDieuKhien();
  });
  function veDieuKhien() {
    if (!buoi?.diemDanhMo) {
      return dieuKhien.replaceChildren(h('p', {}, 'Điểm danh đang đóng.'), h('button', { type: 'button', onclick: mo }, 'Mở điểm danh'));
    }
    dieuKhien.replaceChildren(...[
      dangChieu ? khungMa : h('p', {}, 'Điểm danh đang mở nhưng máy này không chiếu mã.'),
      dangChieu && ['localhost', '127.0.0.1'].includes(location.hostname) && h('p', { class: 'nhac' }, 'Web đang chạy trên máy này nên điện thoại chưa mở được mã QR. Khi web đã lên mạng thì quét được.'),
      h('label', {}, 'Ai điểm danh lúc này được ghi là', h('select', {
        onchange: (ev) => { const nhan = ev.target.value; lam(() => kho.datBuoi(maLop, b.so, { nhan }))(); },
      }, TRANG_THAI.slice(0, 2).map((t) => h('option', { value: t.ma, selected: t.ma === buoi.nhan }, t.ten)))),
      h('div', { class: 'nhom-nut' },
        !dangChieu && h('button', { type: 'button', onclick: lam(chieu) }, 'Chiếu mã ở máy này'),
        h('button', { class: 'phu', type: 'button', onclick: dong }, 'Đóng điểm danh')),
    ].filter(Boolean));
  }

  // --- Danh sách: mỗi sinh viên một dòng cố định, chỉ cập nhật trạng thái nút.
  const dongSV = ds.map((s) => {
    const nutTT = TRANG_THAI.map((t) => h('button', {
      type: 'button', class: `tt ${t.ma}`, 'aria-pressed': 'false',
      onclick: lam(() => kho.ghiTrangThai(maLop, b.so, [s.mssv], diemDanh.get(s.mssv) === t.ma ? null : t.ma)),
    }, t.ten));
    const soLuot = h('span', { class: 'so-luot' });
    const bot = h('button', {
      type: 'button', class: 'phu nho', 'aria-label': `Bỏ một lượt của ${s.hoTen}`,
      onclick: lam(async () => {
        const cuoi = luot.filter((l) => l.mssv === s.mssv).sort((x, y) => (y.luc?.toMillis?.() ?? 0) - (x.luc?.toMillis?.() ?? 0))[0];
        if (cuoi) await kho.xoaDiemCong(maLop, cuoi.id);
      }),
    }, 'Bỏ');
    const e = h('li', {},
      h('div', { class: 'ten-sv' }, h('strong', {}, s.hoTen), h('span', { class: 'ghi' }, `${s.mssv}${s.nhom ? ` · nhóm ${s.nhom}` : ''}`)),
      h('div', { class: 'chon-tt', role: 'group', 'aria-label': `Điểm danh ${s.hoTen}` }, nutTT),
      h('div', { class: 'cong' },
        h('button', { type: 'button', class: 'nho', 'aria-label': `Cộng một lượt cho ${s.hoTen}`, onclick: lam(() => kho.congDiem(maLop, s.mssv, b.so)) }, '+1'), soLuot, bot));
    const khoa = boDau(`${s.hoTen} ${s.mssv}`);
    return {
      e, loc: (q) => { e.hidden = !khoa.includes(q); },
      capNhat() {
        const tt = diemDanh.get(s.mssv);
        nutTT.forEach((n, i) => n.setAttribute('aria-pressed', String(TRANG_THAI[i].ma === tt)));
        const n = luot.filter((l) => l.mssv === s.mssv).length;
        soLuot.textContent = n ? `${n} lượt` : '';
        bot.hidden = !n;
      },
    };
  });
  const chuaGhi = () => ds.filter((s) => !diemDanh.has(s.mssv)).map((s) => s.mssv);
  const nutVang = h('button', {
    class: 'phu', type: 'button',
    onclick: (ev) => {
      const c = chuaGhi();
      if (confirm(`Ghi "Không phép" cho ${c.length} sinh viên chưa điểm danh buổi ${b.so}?`)) lam(() => kho.ghiTrangThai(maLop, b.so, c, 'vang'))(ev);
    },
  });
  const tom = h('p', { role: 'status' });
  function capNhat() {
    dongSV.forEach((d) => d.capNhat());
    const dem = (m) => [...diemDanh.values()].filter((x) => x === m).length;
    tom.textContent = TRANG_THAI.map((t) => `${t.ten}: ${dem(t.ma)}`).join(' · ');
    oDem.textContent = `${dem('co-mat') + dem('tre')} / ${ds.length} đã điểm danh`;
    const c = chuaGhi().length;
    nutVang.hidden = !c;
    nutVang.textContent = `Ghi không phép cho ${c} người còn lại`;
  }
  veDieuKhien(); capNhat();
  const coTrongLop = new Set(ds.map((s) => s.mssv));
  khiRoi(kho.theoDoiCacBuoi(maLop, (m) => {
    buoi = m.get(b.so) ?? null;
    if (!buoi?.diemDanhMo && dangChieu && ma) ngungChieu(); // đóng từ máy khác
    veDieuKhien();
  }, loi));
  khiRoi(kho.theoDoiDiemDanh(maLop, { buoi: b.so }, (d) => {
    diemDanh = new Map(d.filter((x) => coTrongLop.has(x.mssv)).map((x) => [x.mssv, x.trangThai]));
    capNhat();
  }, loi));
  khiRoi(kho.theoDoiDiemCong(maLop, { buoi: b.so }, (d) => { luot = d; capNhat(); }, loi));

  return [
    h('p', {}, h('a', { href: '#/diem-danh' }, 'Tất cả các buổi')),
    h('h1', {}, `Buổi ${b.so}`),
    h('p', { class: 'dan' }, congThuc(b.noiDung)),
    dieuKhien, bao,
    h('h2', {}, 'Danh sách'), tom,
    h('label', {}, 'Tìm sinh viên', h('input', { type: 'search', placeholder: 'Tên hoặc mã SV, không cần dấu', oninput: (ev) => { const q = boDau(ev.target.value); dongSV.forEach((d) => d.loc(q)); } })),
    ds.length ? h('ul', { class: 'ds-sv' }, dongSV.map((d) => d.e)) : h('p', { class: 'nhac' }, 'Lớp chưa có sinh viên.'),
    nutVang,
    h('p', { class: 'ghi' }, 'Bấm lại trạng thái đang chọn để xoá. “+1” là một lượt phát biểu trong buổi này.'),
  ];
}
