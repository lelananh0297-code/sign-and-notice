# Sign and Notice Academy – Hướng Dẫn Triển Khai Chi Tiết

**Sign and Notice Academy** là nền tảng học biển báo giao thông và từ vựng tiếng Anh dành cho học sinh THCS, sử dụng **Supabase** (PostgreSQL, Auth, Storage, Realtime) làm backend online.

---

## Phần 1: Tạo dự án Supabase (Miễn phí)

1. Truy cập [https://supabase.com](https://supabase.com) và đăng nhập (có thể dùng tài khoản Google hoặc GitHub).
2. Nhấn **New Project** -> Đặt tên dự án (ví dụ: `traffic-sign-academy`) -> Đặt mật khẩu Database -> Chọn khu vực gần Việt Nam (ví dụ: `Singapore`) -> Nhấn **Create new project**.

---

## Phần 2: Cài đặt Database, Bảo mật RLS, Storage & Dữ liệu mẫu

Trong trang quản trị Supabase của bạn, vào mục **SQL Editor** (biểu tượng `>_` ở thanh bên trái) -> Nhấn **New query**, sau đó lần lượt copy & chạy (**Run**) 4 file trong thư mục `sql/` theo đúng thứ tự:

1. `sql/01_schema.sql` – Tạo các bảng `profiles`, `topics`, `traffic_signs`, `vocabulary`, `exercises`, `exercise_items`, `media_assets`.
2. `sql/02_rls_policies.sql` – Thiết lập phân quyền bảo mật Row Level Security (học sinh chỉ xem được bài đã xuất bản; chỉ tài khoản có quyền `teacher` mới được thêm/sửa/xóa).
3. `sql/03_storage_and_realtime.sql` – Tạo kho lưu trữ ảnh `traffic-signs` (hỗ trợ PNG, JPG, JPEG, WEBP) và bật **Realtime** để học sinh thấy bài mới ngay lập tức.
4. `sql/04_seed_data.sql` – Nạp sẵn 6 chủ đề, biển báo, từ vựng và 5 dạng bài tập mẫu để bạn kiểm tra ngay.

---

## Phần 3: Tạo tài khoản Giáo viên (Teacher)

Để đảm bảo bảo mật, hệ thống **không cho phép người lạ tự đăng ký làm giáo viên** trên website. Bạn tạo tài khoản giáo viên như sau:

1. Trong Supabase Dashboard -> Vào **Authentication** -> **Users** -> Nhấn **Add user** -> **Create new user**.
2. Nhập **Email** và **Password** của giáo viên -> Nhấn **Create user**.
3. Mở **SQL Editor**, chạy lệnh sau để cấp quyền `teacher` cho email vừa tạo (thay `teacher@school.edu.vn` bằng email của bạn):

```sql
UPDATE public.profiles
SET role = 'teacher'
WHERE email = 'teacher@school.edu.vn';
```

---

## Phần 4: Kết nối Website với Supabase

1. Trong Supabase Dashboard -> Vào **Project Settings** (biểu tượng bánh răng) -> **API**.
2. Copy **Project URL** (`https://xxxx.supabase.co`) và **anon public** key.
3. Mở file `js/config.js` (bằng Notepad hoặc trình soạn thảo bất kỳ) và dán 2 giá trị vào:

```javascript
window.TSA_CONFIG = {
  SUPABASE_URL: 'https://xxxx.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOi...',
  STORAGE_BUCKET: 'traffic-signs'
};
```

> **Lưu ý bảo mật:** Tuyệt đối KHÔNG sử dụng `service_role` key trong frontend. Chỉ dùng `anon public` key.

*(Ngoài ra, bạn cũng có thể dán trực tiếp URL và Anon Key ngay trong giao diện **Teacher Corner** trên trình duyệt khi mở web lần đầu.)*

---

## Phần 5: Đưa Website lên Internet (Deploy miễn phí)

Website là ứng dụng tĩnh thuần HTML/CSS/JS nên có thể deploy lên bất kỳ dịch vụ nào dưới đây trong 1 phút:

### Cách 1: Deploy lên Netlify (Dễ nhất – kéo thả)
1. Truy cập [https://app.netlify.com](https://app.netlify.com) và đăng nhập.
2. Vào **Sites** -> Kéo thả toàn bộ thư mục `traffic-sign-academy` (đã sửa `js/config.js`) vào ô **Drag and drop your site output folder here**.
3. Netlify sẽ cấp cho bạn một đường link công khai (ví dụ: `https://traffic-sign-academy.netlify.app`). Gửi link này cho học sinh học ngay!

### Cách 2: Deploy lên Vercel
1. Truy cập [https://vercel.com](https://vercel.com) -> **Add New Project**.
2. Đưa thư mục lên GitHub rồi chọn repository đó -> Nhấn **Deploy** (không cần build command).

### Cách 3: Deploy lên GitHub Pages
1. Tạo repository mới trên GitHub và upload toàn bộ các file trong thư mục này lên nhánh `main`.
2. Vào **Settings** -> **Pages** -> Chọn Source là **Deploy from a branch** -> Chọn nhánh `main` và thư mục `/ (root)` -> Nhấn **Save**.

---

## Phần 6: Sử dụng Import JSON nhanh

Trong **Teacher Corner -> Import / Export JSON**, bạn có thể tải lên hoặc dán nội dung từ 2 file mẫu có sẵn:
- `sample-data/vocabulary-import.json`
- `sample-data/exercises-import.json`
