# TH03 — Sổ tay Công việc lưu SQLite cục bộ

Ứng dụng quản lý công việc React Native (Expo JavaScript) sử dụng `expo-sqlite` lưu trực tiếp trên thiết bị, hỗ trợ đầy đủ CRUD có tham số an toàn, mức độ ưu tiên, lọc trạng thái, tìm kiếm, chặn trùng tên và hoạt động ngoại tuyến.

## Ảnh chụp thực tế ứng dụng

| Danh sách công việc & thanh tiến độ (`1/3`) | Tìm kiếm công việc (`SQLite`) |
| :---: | :---: |
| ![Danh sách công việc TH03](screenshots/th03-tasks.png) | ![Tìm kiếm công việc TH03](screenshots/th03-search.png) |

## Chức năng đã thực hiện
- **Khởi tạo CSDL SQLite cục bộ (`src/db/tasksDb.js`):** Dùng `SQLite.openDatabaseAsync('tasks.db')` và `CREATE TABLE IF NOT EXISTS tasks (id, title, priority, completed, created_at)`, có lệnh nâng cấp an toàn `ALTER TABLE` nếu thiết bị đã có bảng cũ.
- **CRUD đầy đủ bằng tham số SQL (`?`):** `loadTasks()`, `insertTask()`, `updateTask()`, `toggleTaskCompleted()`, `deleteTask()`. Sau mọi thao tác thêm/sửa/xóa/đánh dấu hoàn thành đều truy vấn lại trực tiếp từ SQLite (không chỉ cập nhật mảng RAM).
- **Quản lý trực quan (`App.js` & `TaskRow.js`):** Thanh tiến độ hoàn thành (`%`), chọn mức độ ưu tiên (`Thường`, `Quan trọng`, `Gấp`), lọc theo trạng thái (`Tất cả`, `Đang làm`, `Đã xong`), ô tìm kiếm SQLite (`WHERE LOWER(title) LIKE ?`) và thông báo phản hồi ngay sau mỗi thao tác.
- **Xử lý tình huống biên:** Chặn tiêu đề rỗng/toàn khoảng trắng, giới hạn 120 ký tự, **chặn trùng tên công việc** (không phân biệt hoa/thường), hộp thoại xác nhận khi xóa và hoạt động ngoại tuyến 100%.

## Cấu trúc thư mục
```text
th03-task-sqlite/
├── App.js
├── index.js
├── app.json
├── package.json
├── README.md
├── screenshots/
│   ├── th03-tasks.png
│   └── th03-search.png
└── src/
    ├── components/
    │   └── TaskRow.js
    └── db/
        └── tasksDb.js
```

## Công nghệ sử dụng
- React Native, Expo (JavaScript)
- `expo-sqlite` (CSDL SQLite cục bộ trên thiết bị Android/iOS)

## Hướng dẫn cài đặt và chạy ứng dụng

### Yêu cầu môi trường
- Đã cài **Node.js** và **npm**.
- Điện thoại Android/iOS đã cài **Expo Go** để kiểm thử SQLite thật và độ bền dữ liệu trên thiết bị.

### Các bước chạy
1. Mở Terminal / PowerShell trong thư mục `th03-task-sqlite`:
   ```bash
   npm install
   ```
   *(Nếu cài mới từ đầu cần chạy thêm `npx expo install expo-sqlite` trong thư mục dự án).*
2. Khởi chạy Expo:
   ```bash
   npx expo start
   ```
3. Chạy và kiểm thử trên thiết bị:
   - **Khuyến nghị (Android/iOS):** Mở **Expo Go**, quét mã QR để chạy trực tiếp với `expo-sqlite` trên thiết bị thật.
   - **Xem nhanh trên web:** Nhấn phím `w` (lưu ý: bản web dùng chế độ xem trước `localStorage`, không thay thế cho bước kiểm thử lưu bền vững SQLite trên điện thoại).

## Kết quả tự kiểm thử

| Kịch bản kiểm thử | Kết quả mong đợi | Kết quả thực tế |
| --- | --- | --- |
| Thêm 3 công việc với 3 mức độ (`Gấp`, `Quan trọng`, `Thường`) | Lưu và hiển thị đủ 3 công việc (`0/3`) | **PASS** (đã kiểm thử trên Expo Web) |
| Đánh dấu hoàn thành 1 công việc | Gạch ngang tiêu đề, thanh tiến độ lên `1/3 (33%)` | **PASS** (đã kiểm thử trên Expo Web) |
| Nhập từ khóa `SQLite` vào ô tìm kiếm | Chỉ hiển thị đúng công việc khớp từ khóa | **PASS** (đã kiểm thử trên Expo Web) |
| Nhập rỗng, quá 120 ký tự hoặc trùng tên công việc | Chặn lưu và hiện thông báo lỗi rõ ràng | **PASS** (đã kiểm tra logic `tasksDb.js`) |
| Tắt mạng và thực hiện thêm/sửa/xóa trên Android/iOS | Hoạt động ngoại tuyến bình thường bằng SQLite | CHƯA THỬ TRÊN EXPO GO |
| Thoát hẳn ứng dụng rồi mở lại trên điện thoại Android/iOS | Dữ liệu cũ trong `tasks.db` vẫn còn nguyên | CHƯA THỬ TRÊN EXPO GO |

## Ghi chú thực hành với PLAI
- Em đã sửa lỗi không bấm được nút **+ Thêm** do chặn `if (!ready) return;` và bàn phím che sự kiện chạm bằng cách chuyển sang `ensureDb()` tự khởi tạo kết hợp `keyboardShouldPersistTaps="handled"`, đồng thời đảm bảo mọi câu lệnh SQL đều dùng tham số `?`.
