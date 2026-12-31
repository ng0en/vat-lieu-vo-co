# Web học tập Vật liệu vô cơ (CHEM1458)

Trang tĩnh (Vite, JavaScript thuần) + Firebase Auth + Firestore. Yêu cầu gốc: `CLAUDE.md`.

## Chạy thử trên máy

    npm install
    npm run dev

Không cần Firebase, thêm vào địa chỉ: `?xemthu=khach`, `?xemthu=sv` hoặc `?xemthu=gv`. Dữ liệu xem thử nằm trong bộ nhớ, tải lại trang là mất.

Thử đăng nhập thật bằng tài khoản giả (cần Java): chạy `firebase emulators:start --only auth,firestore --project demo-vlvc`, tạo `.env.gialap.local` có `VITE_GIA_LAP=1`, `VITE_FB_PROJECT_ID=demo-vlvc`, rồi `npm run dev -- --mode gialap`.

    npm test              # đọc danh sách lớp, vai trò, niên khoá
    npm run test:rules    # quy tắc bảo mật, cần Java 21 trở lên

## Nối Firebase

1. Authentication: bật **Email/Password**. Không cần Email link.
2. Authentication > Settings > Authorized domains: thêm `ng0en.github.io` (và `localhost` khi thử trên máy).
3. Tạo Firestore, rồi deploy `firestore.rules`. Việc này **thay toàn bộ quy tắc của project**: nếu dùng chung với Phòng Thi, phải gộp trước.
4. Tạo tài khoản giảng viên trong Authentication > Users, chép UID, tạo tài liệu `giangVien/{UID}` có `role: "teacher"`.
5. Chép `.env.example` thành `.env.local` (chạy trên máy) và `.env.production` (web trên GitHub Pages) rồi điền. Các giá trị này không phải bí mật.

## Đăng nhập (khác `CLAUDE.md` mục 3)

Giảng viên chọn ở lại gói miễn phí Spark (31/12/2026). Spark chỉ gửi 5 email link đăng nhập mỗi ngày, nên web dùng **email trường + mật khẩu tự đặt + xác minh email một lần**. Hạn mức Spark: 1.000 email xác minh và 150 email đặt lại mật khẩu mỗi ngày (firebase.google.com/docs/auth/limits). Firebase Storage cần Blaze, nên bài nộp của nhóm sẽ là link Google Drive.

## Mỗi năm một niên khoá

Mỗi lớp học phần là một niên khoá, khoá chính là mã lớp học phần (ví dụ `2621CHEM145801`). Đầu học kì, giảng viên vào **Danh sách lớp** và chọn file Phòng Đào tạo; web tự tạo lớp. Dữ liệu năm cũ giữ nguyên, xem lại bằng ô chọn ở đầu trang.

    giangVien/{uid}                role
    emailSV/{email}                lop: { maLop: mssv }
    lop/{maLop}                    namHoc, hocKi, batDau, ketThuc
    lop/{maLop}/sinhVien/{mssv}    hoTen, ngaySinh, email, nhom
    lop/{maLop}/buoi/{so}          diemDanhMo, nhan (co-mat | tre)
    lop/{maLop}/buoi/{so}/ma/hienTai   ma, truoc, luc (chỉ giảng viên đọc)
    lop/{maLop}/diemDanh/{so}-{mssv}   mssv, buoi, trangThai (co-mat | tre | phep | vang), luc, ma
    lop/{maLop}/diemCong/{id}      mssv, buoi, luc: mỗi tài liệu là một lượt phát biểu
    lop/{maLop}.quyDoi             { moiLuot, toiDa } hoặc null

Mọi dữ liệu của lớp (điểm danh, nhóm, điểm, đáp án đã mở…) phải nằm dưới `lop/{maLop}`. Bài học và ngân hàng câu hỏi dùng chung. Khác với `CLAUDE.md` mục 5: thêm `giangVien` và `emailSV` để Rules kiểm được quyền.

## Điểm danh

Máy giảng viên đổi mã mỗi 30 giây; `firestore.rules` kiểm mã và hạn bằng giờ máy chủ, không cần Cloud Function. Khác `CLAUDE.md`: `diemDanh` và `diemCong` để phẳng (đọc cả lớp bằng một truy vấn), và trang tra điểm yêu cầu đăng nhập thay cho họ tên + MSSV + ngày sinh, vì bạn cùng lớp thường biết ba thông tin đó.

## Thêm bài học

Thêm `noi-dung/tuan-XX/ly-thuyet-sinh-vien.md` (XX là số buổi) là web tự nhận, không sửa code. Khối ```` ```latex ```` và `$...$` thành công thức. `Al2O3` hiện thành Al₂O₃; kí hiệu xi măng `C3S` giữ nguyên (xem `src/chi-so.js`). Build dừng lại nếu bản sinh viên có chứa đáp án.

Mỗi bài phải đủ để tự học, không bảo sinh viên tìm hình hay kiến thức ở tài liệu khác. Mẫu: tuần 1. Các thành phần dùng được trong Markdown:

- Hình: `![**Hình 1.** Chú thích](hinh/ten.svg)` đứng riêng một đoạn, file đặt trong `noi-dung/tuan-XX/hinh/` (svg, jpg, png, webp). Hình tuần 1 vẽ bằng `node cong-cu/ve-hinh-tuan-01.mjs`.
- Khung: `> [!ghi-nho]`, `> [!vi-sao]`, `> [!cach-lam]`, `> [!nham-lan]`.
- Câu tự kiểm tra: `> [!tu-kiem-tra] Câu hỏi`, dòng `>` trống, rồi `> Trả lời`. Phần trả lời là công khai, nên không dùng cho bài tập có đáp án khoá.

`ban-co-dap-an.md` phải có cùng phần lí thuyết với bản sinh viên; sửa một bản thì sửa cả bản kia.

## Không đưa lên GitHub

`.gitignore` đã chặn bản có đáp án, file chương trình (có lời giải bài bổ sung), câu hỏi mẫu (có đáp án) và mọi file Excel/CSV. Hãy giữ bản sao riêng của các file này.
