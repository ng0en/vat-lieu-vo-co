import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import './style.css';
import { duocVao, timTuyen, TUYEN } from './dinh-tuyen.js';
import { h } from './h.js';
import { thongBaoLoi } from './loi.js';
import { chiDanGiangVien, trangDangNhap, trangXacMinh } from './trang/dang-nhap.js';
import { trangLichHoc } from './trang/lich-hoc.js';

const env = import.meta.env;
const cauHinh = {
  apiKey: env.VITE_FB_API_KEY, authDomain: env.VITE_FB_AUTH_DOMAIN,
  projectId: env.VITE_FB_PROJECT_ID, appId: env.VITE_FB_APP_ID,
};
const dau = document.getElementById('dau-trang');
const than = document.getElementById('noi-dung');
let kho = null;
let phien = { vaiTro: 'dang-tai' };
let luotVe = 0;

const daVao = () => ['sinh-vien', 'giang-vien', 'ngoai-lop', 'chua-xac-minh'].includes(phien.vaiTro);
const hienTai = () => timTuyen(location.hash);
// #/bai-hoc/1/muc-tieu -> ['bai-hoc', '1', 'muc-tieu']; phần thứ ba là mục trong trang.
const phanDuong = () => location.hash.replace(/^#\/?/, '').split('/');
const trangHienTai = () => phanDuong().slice(0, 2).join('/');
let trangDaVe = null;
let donDep = []; // ngừng theo dõi Firestore, tắt đồng hồ của trang đang hiện

function toiMuc() {
  const muc = phanDuong()[2];
  if (muc) document.getElementById(muc)?.scrollIntoView();
  return Boolean(muc);
}

function veDau() {
  const t = hienTai();
  const menu = h('nav', { id: 'menu', 'aria-label': 'Chính' }, TUYEN
    .filter((x) => !x.an && (x.quyen !== 'giang-vien' || phien.vaiTro === 'giang-vien'))
    .map((x) => h('a', { href: `#/${x.duong}`, 'aria-current': x === t && 'page' }, x.ten)));
  const nut = h('button', {
    class: 'mo-menu', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'menu',
    onclick() { nut.setAttribute('aria-expanded', String(menu.classList.toggle('mo'))); },
  }, 'Menu');
  const chon = phien.dsLop?.length > 1 && h('select', {
    'aria-label': 'Niên khoá', onchange: (e) => kho.doiLop(e.target.value),
  }, phien.dsLop.map((l) => h('option', { value: l.maLop, selected: l === phien.lop }, `${l.namHoc.replace('-', '–')} HK${l.hocKi} · ${l.maLop}`)));
  dau.replaceChildren(h('div', { class: 'thanh' },
    h('a', { class: 'ten-web', href: '#/' }, 'Vật liệu vô cơ'), chon,
    h('span', { class: 'day' }),
    daVao()
      ? h('button', { class: 'chu', type: 'button', onclick: () => kho.dangXuat() }, 'Đăng xuất')
      : phien.vaiTro === 'khach' && h('a', { class: 'chu', href: '#/dang-nhap' }, 'Đăng nhập'),
    nut), menu);
}

async function noiDung(t, khiRoi) {
  if (!t) return [h('h1', {}, 'Không có trang này'), h('p', {}, h('a', { href: '#/' }, 'Về lịch học'))];
  if (phien.vaiTro === 'loi') {
    return [h('h1', {}, 'Chưa tải được tài khoản'), h('p', {}, thongBaoLoi(phien.loi)),
      h('button', { type: 'button', onclick: () => kho.taiLai() }, 'Thử lại')];
  }
  if (phien.vaiTro === 'dang-tai' && (t.quyen !== 'tat-ca' || t.duong === 'dang-nhap')) return [h('p', {}, 'Đang tải…')];
  if (t.duong === 'dang-nhap') {
    if (phien.vaiTro === 'khach') return trangDangNhap(kho);
    if (!['ngoai-lop', 'chua-xac-minh'].includes(phien.vaiTro)) { location.replace('#/'); return []; }
  }
  if (phien.vaiTro === 'chua-xac-minh' && (t.quyen !== 'tat-ca' || t.duong === 'dang-nhap')) return trangXacMinh(kho, phien);
  if (phien.vaiTro === 'ngoai-lop' && (t.quyen !== 'tat-ca' || t.duong === 'dang-nhap')) {
    return [h('h1', {}, 'Email này chưa có trong lớp'),
      h('p', {}, `${phien.email} không nằm trong danh sách lớp nào. Nếu bạn đang học môn này, hãy báo giảng viên thêm email. Nếu dùng nhầm email, hãy đăng xuất rồi đăng nhập lại.`),
      chiDanGiangVien(phien)];
  }
  if (!duocVao(t.quyen, phien.vaiTro)) {
    if (phien.vaiTro === 'khach') return [h('h1', {}, t.ten), h('p', {}, t.quyen === 'giang-vien' ? 'Trang này dành cho giảng viên.' : t.moTa), h('p', {}, h('a', { class: 'nut', href: '#/dang-nhap' }, 'Đăng nhập để xem'))];
    return [h('h1', {}, t.ten), h('p', {}, 'Trang này dành cho giảng viên.')];
  }
  if (t.duong === '') return trangLichHoc(phien);
  if (t.duong === 'bai-hoc') return (await import('./trang/bai-hoc.js')).trangBaiHoc(phanDuong()[1]);
  if (t.duong === 'diem-danh') return (await import('./trang/diem-danh.js')).trangDiemDanh(kho, phien, phanDuong()[1], khiRoi);
  if (t.duong === 'lop') return (await import('./trang/lop.js')).trangLop(kho, phien);
  return [h('h1', {}, t.ten), h('p', {}, t.moTa), h('p', { class: 'nhac' }, 'Phần này đang được xây dựng.')];
}

async function ve() {
  const cua = ++luotVe;
  const t = hienTai();
  veDau();
  const donMoi = [];
  let nd;
  try { nd = await noiDung(t, (f) => donMoi.push(f)); } catch (e) {
    console.error(e);
    nd = [h('h1', {}, 'Chưa mở được trang'), h('p', {}, thongBaoLoi(e)), h('button', { type: 'button', onclick: () => location.reload() }, 'Tải lại')];
  }
  if (cua !== luotVe) { donMoi.forEach((f) => f()); return; }
  donDep.forEach((f) => f());
  donDep = donMoi;
  than.replaceChildren(...nd.flat(Infinity).filter(Boolean));
  if (trangDaVe !== trangHienTai()) { trangDaVe = trangHienTai(); toiMuc(); }
  document.title = `${t?.duong ? `${than.querySelector('h1')?.textContent ?? t.ten} – ` : ''}Vật liệu vô cơ – CHEM1458`;
}

window.addEventListener('hashchange', () => {
  // Bấm mục lục: chỉ cuộn, không vẽ lại trang.
  if (trangDaVe === trangHienTai()) { if (!toiMuc()) scrollTo(0, 0); return; }
  ve(); scrollTo(0, 0); than.focus({ preventScroll: true });
});
document.getElementById('bo-qua').addEventListener('click', (e) => { e.preventDefault(); than.focus(); });

async function khoiDong() {
  ve();
  const xemThu = import.meta.env.DEV && new URLSearchParams(location.search).get('xemthu');
  if (import.meta.env.DEV && xemThu) {
    const { taoKhoXemThu } = await import('./kho-xem-thu.js');
    kho = taoKhoXemThu({ gv: 'giang-vien', sv: 'sinh-vien' }[xemThu] ?? 'khach');
  } else if (Object.values(cauHinh).every(Boolean)) {
    kho = (await import('./kho-firebase.js')).taoKho(cauHinh);
  } else {
    phien = { vaiTro: 'khach' };
    return ve();
  }

  kho.theoDoi((p) => { phien = p; ve(); });
}
khoiDong().catch((e) => { phien = { vaiTro: 'loi', loi: e }; ve(); });
