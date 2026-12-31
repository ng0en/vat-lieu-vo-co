import { h } from '../h.js';
import { thongBaoLoi } from '../loi.js';

const MIEN = (import.meta.env.VITE_MIEN_EMAIL ?? '').trim().toLowerCase();

const o = (nhan, thuocTinh) => h('label', {}, nhan, h('input', { required: true, ...thuocTinh }));
const layEmail = (f) => f.get('email').trim().toLowerCase();

/** Biểu mẫu có trạng thái chờ và chỗ báo lỗi. */
function bieuMau(cacO, nutBam, viec) {
  const bao = h('p', { class: 'bao', role: 'alert' });
  const nut = h('button', { type: 'submit' }, nutBam);
  return h('form', {
    async onsubmit(ev) {
      ev.preventDefault();
      bao.textContent = '';
      nut.disabled = true;
      try { await viec(new FormData(ev.target)); } catch (e) { bao.textContent = thongBaoLoi(e); }
      nut.disabled = false;
    },
  }, cacO, nut, bao);
}

export function trangDangNhap(kho) {
  if (!kho) {
    return [h('h1', {}, 'Đăng nhập'), h('p', { class: 'nhac' }, 'Đăng nhập chưa mở vì web chưa được nối với Firebase. Lịch học vẫn xem được bình thường.')];
  }
  const khung = h('div', {});
  const nutPhu = (chu, f) => h('button', { class: 'phu', type: 'button', onclick: f }, chu);
  const oEmail = (them) => o('Email', { name: 'email', type: 'email', autocomplete: 'username', ...them });

  function dangNhap() {
    khung.replaceChildren(
      h('h1', {}, 'Đăng nhập'),
      bieuMau([oEmail(), o('Mật khẩu', { name: 'mk', type: 'password', autocomplete: 'current-password' })],
        'Đăng nhập', (f) => kho.dangNhap(layEmail(f), f.get('mk'))),
      h('h2', {}, 'Lần đầu vào web?'),
      h('p', {}, 'Sinh viên tạo tài khoản bằng email trường, chỉ cần làm một lần.'),
      h('div', { class: 'nhom-nut' }, nutPhu('Tạo tài khoản', taoTaiKhoan), nutPhu('Quên mật khẩu', quenMatKhau)));
  }

  function taoTaiKhoan() {
    khung.replaceChildren(
      h('h1', {}, 'Tạo tài khoản'),
      h('p', {}, 'Dùng email trường có trong danh sách lớp. Hãy đặt mật khẩu mới, đừng dùng lại mật khẩu của hộp thư.'),
      bieuMau([
        oEmail({ placeholder: MIEN && `masv@${MIEN}` }),
        o('Mật khẩu (ít nhất 8 kí tự)', { name: 'mk', type: 'password', autocomplete: 'new-password', minlength: 8 }),
        o('Nhập lại mật khẩu', { name: 'mk2', type: 'password', autocomplete: 'new-password' }),
      ], 'Tạo tài khoản', async (f) => {
        const email = layEmail(f);
        if (MIEN && !email.endsWith(`@${MIEN}`)) throw new Error(`Hãy dùng email trường, có đuôi @${MIEN}.`);
        if (f.get('mk') !== f.get('mk2')) throw new Error('Hai lần nhập mật khẩu chưa giống nhau.');
        await kho.taoTaiKhoan(email, f.get('mk'));
      }),
      nutPhu('Đã có tài khoản', dangNhap));
  }

  function quenMatKhau() {
    khung.replaceChildren(
      h('h1', {}, 'Đặt lại mật khẩu'),
      bieuMau(oEmail(), 'Gửi link đặt lại', async (f) => {
        const email = layEmail(f);
        await kho.datLaiMatKhau(email);
        khung.replaceChildren(
          h('h1', {}, 'Đặt lại mật khẩu'),
          h('p', { class: 'xong', role: 'status' }, `Nếu ${email} đã có tài khoản, link đặt lại mật khẩu đang được gửi tới đó.`),
          h('p', {}, 'Không thấy email thì xem mục thư rác.'),
          nutPhu('Về đăng nhập', dangNhap));
      }),
      nutPhu('Về đăng nhập', dangNhap));
  }

  dangNhap();
  return [khung];
}

/** Giảng viên đăng nhập đúng nhưng Firestore chưa có cờ: chỉ rõ cần tạo tài liệu nào. */
export const chiDanGiangVien = (phien) => h('details', { class: 'gv' },
  h('summary', {}, 'Tôi là giảng viên'),
  h('p', {}, 'Đăng nhập đã thành công, nhưng tài khoản này chưa có cờ giảng viên. Trong Firestore, kiểm tra đủ ba điều sau rồi tải lại trang:'),
  h('ul', {},
    h('li', {}, 'Collection tên ', h('code', {}, 'giangVien'), ' (chữ V viết hoa).'),
    h('li', {}, 'Document ID đúng bằng ', h('code', {}, phien.uid ?? ''), '.'),
    h('li', {}, 'Trường ', h('code', {}, 'role'), ' kiểu string, giá trị ', h('code', {}, 'teacher'), '.')));

export function trangXacMinh(kho, phien) {
  const bao = h('p', { class: 'bao', role: 'alert' });
  const tin = h('p', { role: 'status' });
  const nut = (chu, lop, viec) => h('button', {
    type: 'button', class: lop,
    async onclick(ev) {
      bao.textContent = ''; tin.textContent = '';
      ev.target.disabled = true;
      try { await viec(); } catch (e) { bao.textContent = thongBaoLoi(e); }
      ev.target.disabled = false;
    },
  }, chu);
  return [
    h('h1', {}, 'Xác minh email'),
    h('p', {}, `Mở hộp thư ${phien.email}, bấm link xác minh rồi quay lại đây. Bước này chỉ làm một lần. Không thấy email thì xem mục thư rác hoặc gửi lại.`),
    h('div', { class: 'nhom-nut' },
      nut('Tôi đã xác minh', null, async () => {
        if (!(await kho.kiemXacMinh())) bao.textContent = 'Email chưa được xác minh. Hãy bấm link trong email trước.';
      }),
      nut('Gửi lại email', 'phu', async () => { await kho.guiXacMinh(); tin.textContent = 'Đã gửi lại email xác minh.'; })),
    tin, bao, chiDanGiangVien(phien),
  ];
}
