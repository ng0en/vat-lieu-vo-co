// Cần Firestore Emulator (Java): npm run test:rules
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds as duoc, assertFails as cam } from '@firebase/rules-unit-testing';
import {
  addDoc, collection, deleteDoc, deleteField, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch,
} from 'firebase/firestore';

let mt;
const ds = (uid, email, email_verified = true) => mt.authenticatedContext(uid, { email, email_verified }).firestore();

before(async () => {
  mt = await initializeTestEnvironment({ projectId: 'demo-vlvc', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  await mt.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, 'giangVien/gv'), { role: 'teacher' });
    await setDoc(doc(db, 'giangVien/tro'), { role: 'khac' });
    for (const L of ['L2026', 'L2027']) await setDoc(doc(db, `lop/${L}`), { namHoc: L });
    await setDoc(doc(db, 'emailSV/a@v.vn'), { lop: { L2026: 'A' } });
    await setDoc(doc(db, 'emailSV/b@v.vn'), { lop: { L2026: 'B', L2027: 'B' } });
    for (const p of ['L2026/sinhVien/A', 'L2026/sinhVien/B', 'L2027/sinhVien/B']) await setDoc(doc(db, `lop/${p}`), { hoTen: 'x' });
  });
});
after(() => mt?.cleanup());

test('khách không đọc được gì', async () => {
  const db = mt.unauthenticatedContext().firestore();
  for (const p of ['lop/L2026', 'emailSV/a@v.vn', 'lop/L2026/sinhVien/A']) await cam(getDoc(doc(db, p)));
});
test('sinh viên chỉ đọc hồ sơ của mình', async () => {
  const db = ds('a', 'a@v.vn');
  await duoc(getDoc(doc(db, 'lop/L2026')));
  await duoc(getDoc(doc(db, 'lop/L2026/sinhVien/A')));
  await cam(getDoc(doc(db, 'lop/L2026/sinhVien/B')));
  await cam(getDocs(collection(db, 'lop/L2026/sinhVien')));
  await cam(getDoc(doc(db, 'emailSV/b@v.vn')));
});
test('niên khoá tách biệt', async () => {
  await cam(getDoc(doc(ds('a', 'a@v.vn'), 'lop/L2027')));
  await duoc(getDoc(doc(ds('b', 'b@v.vn'), 'lop/L2027/sinhVien/B')));
  await cam(getDocs(collection(ds('b', 'b@v.vn'), 'lop')));
});
test('email chưa xác minh hoặc ngoài lớp bị chặn', async () => {
  await cam(getDoc(doc(ds('g', 'a@v.vn', false), 'lop/L2026')));
  await cam(getDoc(doc(ds('g', 'la@v.vn'), 'lop/L2026')));
});
test('sinh viên không ghi được, không tự phong giảng viên', async () => {
  const db = ds('a', 'a@v.vn');
  await cam(setDoc(doc(db, 'giangVien/a'), { role: 'teacher' }));
  await cam(setDoc(doc(db, 'emailSV/a@v.vn'), { lop: { L2026: 'B' } }));
  await cam(setDoc(doc(db, 'lop/L2026/sinhVien/A'), { nhom: 1 }));
  await cam(getDoc(doc(ds('tro', 'tro@v.vn'), 'lop/L2026')));
});
test('giảng viên quản lí được mọi lớp nhưng không sửa cờ giảng viên', async () => {
  const db = ds('gv', 'gv@v.vn', false);
  await duoc(getDocs(collection(db, 'lop')));
  await duoc(setDoc(doc(db, 'lop/L2027/sinhVien/C'), { hoTen: 'x' }));
  await duoc(deleteDoc(doc(db, 'lop/L2027/sinhVien/C')));
  await cam(setDoc(doc(db, 'giangVien/khac'), { role: 'teacher' }));
});
test('nhập danh sách: thêm niên khoá không mất niên khoá cũ, gỡ email là mất quyền', async () => {
  const gv = ds('gv', 'gv@v.vn', false);
  const cho = (e) => ds(`u-${e}`, e);
  for (const L of ['2621CHEM145801', '2721CHEM145801']) {
    const b = writeBatch(gv);
    b.set(doc(gv, 'lop', L), { namHoc: L }, { merge: true });
    b.set(doc(gv, 'lop', L, 'sinhVien', '00.01'), { hoTen: 'x' }, { merge: true });
    b.set(doc(gv, 'emailSV', 'c@v.vn'), { lop: { [L]: '00.01' } }, { merge: true });
    await duoc(b.commit());
  }
  assert.deepEqual((await getDoc(doc(gv, 'emailSV/c@v.vn'))).data().lop, { '2621CHEM145801': '00.01', '2721CHEM145801': '00.01' });
  await duoc(getDoc(doc(cho('c@v.vn'), 'lop/2621CHEM145801/sinhVien/00.01')));
  await duoc(setDoc(doc(gv, 'emailSV', 'c@v.vn'), { lop: { '2621CHEM145801': deleteField() } }, { merge: true }));
  await cam(getDoc(doc(cho('c@v.vn'), 'lop/2621CHEM145801')));
  await duoc(getDoc(doc(cho('c@v.vn'), 'lop/2721CHEM145801/sinhVien/00.01')));
});

const L = 'lop/L2026';
const phieu = (them) => ({ mssv: 'A', buoi: 1, trangThai: 'co-mat', luc: serverTimestamp(), ma: 'MOI234', ...them });
const datMa = (tuoiGiay = 0) => mt.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), `${L}/buoi/1/ma/hienTai`), {
  ma: 'MOI234', truoc: 'CU2345', luc: Timestamp.fromMillis(Date.now() - tuoiGiay * 1000),
}));
const moBuoi = (v) => mt.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), `${L}/buoi/1`), v));
const xoaPhieu = () => mt.withSecurityRulesDisabled((c) => deleteDoc(doc(c.firestore(), `${L}/diemDanh/1-A`)));

test('điểm danh: chỉ mã còn hạn, đúng buổi đang mở, đúng người, một lần', async () => {
  const db = ds('a', 'a@v.vn');
  const ghi = (them, id = '1-A') => setDoc(doc(db, `${L}/diemDanh/${id}`), phieu(them));
  await cam(ghi());                                   // chưa có buổi nào mở
  await moBuoi({ diemDanhMo: false, nhan: 'co-mat' }); await datMa();
  await cam(ghi());                                   // buổi đã đóng
  await moBuoi({ diemDanhMo: true, nhan: 'co-mat' });
  await cam(ghi({ ma: 'SAI234' }));
  await cam(ghi({ mssv: 'B' }, '1-B'));               // điểm danh hộ
  await cam(ghi({}, '2-A'));                          // id lệch buổi
  await cam(ghi({ buoi: 2 }, '2-A'));                 // buổi khác không mở
  await cam(ghi({ trangThai: 'phep' }));
  await cam(ghi({ luc: Timestamp.now() }));
  await cam(ghi({ them: 1 }));
  await datMa(55); await cam(ghi());                  // mã hết hạn
  await datMa(20); await cam(ghi({ ma: 'CU2345' }));  // mã cũ quá 15 giây
  await datMa(5); await duoc(ghi({ ma: 'CU2345' }));  // vừa đổi mã, còn nhận mã cũ
  await cam(ghi());                                   // lần hai là sửa
  await cam(deleteDoc(doc(db, `${L}/diemDanh/1-A`)));
  await xoaPhieu(); await datMa(30); await duoc(ghi());
  await xoaPhieu(); await moBuoi({ diemDanhMo: true, nhan: 'tre' }); await datMa();
  await cam(ghi());                                   // đang tính trễ thì không tự ghi có mặt
  await duoc(ghi({ trangThai: 'tre' }));
});

test('sinh viên không đọc được mã, không tự mở buổi', async () => {
  const db = ds('a', 'a@v.vn');
  await duoc(getDocs(collection(db, `${L}/buoi`)));
  await cam(getDoc(doc(db, `${L}/buoi/1/ma/hienTai`)));
  await cam(setDoc(doc(db, `${L}/buoi/1/ma/hienTai`), { ma: 'X' }));
  await cam(updateDoc(doc(db, `${L}/buoi/1`), { diemDanhMo: true }));
  await cam(getDocs(collection(ds('a', 'a@v.vn'), 'lop/L2027/buoi')));
});

test('điểm danh và điểm cộng: chỉ xem của mình, chỉ giảng viên ghi', async () => {
  const gv = ds('gv', 'gv@v.vn', false);
  await duoc(setDoc(doc(gv, `${L}/diemDanh/1-B`), { mssv: 'B', buoi: 1, trangThai: 'vang' }));
  for (const m of ['A', 'B']) await duoc(addDoc(collection(gv, `${L}/diemCong`), { mssv: m, buoi: 1, luc: serverTimestamp() }));
  await duoc(getDocs(collection(gv, `${L}/diemCong`)));
  const db = ds('a', 'a@v.vn');
  for (const c of ['diemDanh', 'diemCong']) {
    const cua = (m) => getDocs(query(collection(db, `${L}/${c}`), where('mssv', '==', m)));
    assert.equal((await duoc(cua('A'))).size, 1);
    await cam(cua('B'));
    await cam(getDocs(collection(db, `${L}/${c}`)));
  }
  await cam(addDoc(collection(db, `${L}/diemCong`), { mssv: 'A', buoi: 1, luc: serverTimestamp() }));
  await cam(updateDoc(doc(db, L), { quyDoi: { moiLuot: 10 } }));
});
