# 🍼 Mẹ & Bé Studio

Ứng dụng web giúp bạn làm video review sản phẩm cho **kênh Facebook ngách Mẹ & Bé**, gắn **link affiliate Shopee** — trọn quy trình từ ý tưởng đến video hoàn chỉnh:

**1. Sản phẩm → 2. Ý tưởng → 3. Kịch bản → 4. Storyboard → 5. Xuất video**

## Tính năng

- 📦 **Quản lý sản phẩm**: tên, giá, link affiliate Shopee, điểm nổi bật, nỗi đau khách hàng, ảnh sản phẩm (tự nén).
- 💡 **Sinh ý tưởng video**: 6 góc tiếp cận (trải nghiệm thực tế, giải quyết nỗi đau, đập hộp, top tính năng, "đừng mua nếu chưa biết", một ngày của mẹ và bé...).
- 📝 **Viết kịch bản chi tiết**: chia phân cảnh với lời thoại, chữ trên màn hình, gợi ý quay/dựng, thời lượng — chỉnh sửa trực tiếp.
- ✍️ **Caption Facebook** tự động kèm link Shopee + hashtag ngách.
- 🎬 **Storyboard**: mỗi cảnh chọn ảnh, hiệu ứng chuyển động (zoom/lướt), phụ đề, thời lượng; kéo thứ tự, thêm/xoá cảnh.
- 🎞 **Xuất video dọc 9:16 (1080×1920)** ngay trên trình duyệt: hiệu ứng Ken Burns, tiêu đề + phụ đề, nhạc nền tuỳ chọn, thanh tiến độ.
- ⬇️ Tải kèm **file lời thoại (.txt)** để thu âm hoặc đổ TTS, nghe thử bằng giọng máy.
- 🤖 **2 chế độ sinh nội dung**:
  - **Thư viện mẫu** (mặc định, miễn phí, không cần mạng AI) — mẫu tiếng Việt viết riêng cho ngách mẹ & bé.
  - **AI (Claude)** — vào ⚙️ Cài đặt, dán API key của Anthropic để nội dung được viết riêng theo sản phẩm của bạn.
- 💾 Mọi dữ liệu lưu ngay trên trình duyệt (localStorage), hỗ trợ nhiều dự án.

## Cách chạy

Đây là web tĩnh, không cần cài đặt gì:

**Cách 1 — mở trực tiếp qua server tĩnh** (khuyên dùng, vì app dùng ES modules):

```bash
# Python
python3 -m http.server 8080
# hoặc Node
npx serve .
```

Rồi mở http://localhost:8080

**Cách 2 — GitHub Pages**: bật GitHub Pages cho repo này (Settings → Pages → chọn nhánh), truy cập từ mọi thiết bị.

## Quy trình dùng nhanh

1. **Sản phẩm**: điền thông tin + dán link affiliate Shopee + tải 3–8 ảnh sản phẩm.
2. **Ý tưởng**: bấm ✨ sinh ý tưởng, chọn 1 cái ưng nhất.
3. **Kịch bản**: bấm ✨ viết kịch bản, đọc lại và sửa cho hợp giọng của bạn. Copy caption Facebook.
4. **Storyboard**: bấm "Tạo storyboard từ kịch bản", gán ảnh cho từng cảnh, chỉnh hiệu ứng.
5. **Xuất video**: chọn nhạc nền (nếu muốn) → Xem trước → 🎬 Xuất video → đăng lên Facebook kèm caption + link Shopee ở bình luận.

> 💡 Video xuất ra dạng WebM hoặc MP4 tuỳ trình duyệt (Chrome/Edge mới xuất được MP4). Nếu Facebook cần MP4, kéo file vào CapCut và xuất lại là xong. Muốn có giọng đọc, dùng file `loi-thoai.txt` để thu âm hoặc đổ TTS (CapCut có sẵn giọng đọc tiếng Việt).

## Dùng AI (tuỳ chọn)

1. Lấy API key tại https://platform.claude.com
2. Trong app, bấm ⚙️ → dán key → Lưu. Key chỉ lưu trên trình duyệt của bạn, gọi thẳng tới API của Anthropic.
3. Model khuyên dùng: **Claude Opus 5** (chất lượng nhất) hoặc Sonnet 5 / Haiku 4.5 (rẻ hơn).

## Công nghệ

HTML/CSS/JavaScript thuần (ES modules) — không framework, không build step. Video dựng bằng Canvas + MediaRecorder, nhạc nền qua Web Audio API. Nội dung AI qua Claude Messages API (structured outputs).
