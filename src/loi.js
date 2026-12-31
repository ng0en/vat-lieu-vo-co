const LOI = {
  'auth/invalid-email': 'Email không đúng dạng.',
  'auth/invalid-credential': 'Email hoặc mật khẩu không đúng.',
  'auth/wrong-password': 'Email hoặc mật khẩu không đúng.',
  'auth/user-not-found': 'Email hoặc mật khẩu không đúng.',
  'auth/user-disabled': 'Tài khoản này đã bị khoá. Hãy báo giảng viên.',
  'auth/too-many-requests': 'Thử quá nhiều lần. Đợi vài phút rồi thử lại.',
  'auth/email-already-in-use': 'Email này đã có tài khoản. Hãy đăng nhập, hoặc chọn Quên mật khẩu nếu không nhớ.',
  'auth/weak-password': 'Mật khẩu quá dễ đoán. Hãy đặt mật khẩu dài hơn.',
  'auth/password-does-not-meet-requirements': 'Mật khẩu chưa đủ mạnh. Hãy đặt mật khẩu dài hơn, có cả chữ và số.',
  'auth/quota-exceeded': 'Hôm nay hệ thống đã gửi hết số email cho phép. Hãy thử lại vào ngày mai.',
  'auth/user-token-expired': 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.',
  'auth/network-request-failed': 'Không có kết nối mạng. Kiểm tra mạng rồi thử lại.',
  'auth/operation-not-allowed': 'Cách đăng nhập này chưa được bật trong Firebase.',
  'auth/unauthorized-continue-uri': 'Địa chỉ web này chưa được thêm vào Authorized domains của Firebase.',
  'permission-denied': 'Tài khoản này không có quyền thực hiện việc đó.',
  unavailable: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
};
export const thongBaoLoi = (e) => LOI[e?.code] ?? (e?.code ? `Có lỗi (${e.code}). Thử lại sau.` : e?.message || 'Có lỗi. Thử lại sau.');
