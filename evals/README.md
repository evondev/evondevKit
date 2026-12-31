# Bộ đề chấm lại

Mười đề cố định. Mỗi lần ra bản mới thì chạy lại, đặt ảnh và số đo cạnh bản trước để biết sửa skill có làm
hỏng chỗ khác không, và luật nào bỏ được mà không xấu đi.

## Chạy

```bash
node evals/run.mjs --tag nhanh        # 4 đề, trước mỗi lần push
node evals/run.mjs                    # cả 10 đề, trước khi lên minor hay khi gọt skill
node evals/run.mjs --ref v0.9.0       # chạy skill ở tag cũ làm mốc
node evals/compare.mjs --list         # các lần đã chạy
node evals/compare.mjs 0.9.0-a3669b6 0.9.4-72dabbe --open
```

Chạy từ terminal của bro, không cần mở Claude Code. Mỗi đề tự làm hết:

1. Chép dự án trống (Vite + React + Tailwind v4, ở `evals/template/`), đề soi thì chép thêm trang vụng ở
   `evals/fixtures/`.
2. Bật dev server ở cổng 5199. Cổng đang bận thì dừng, không tự tắt server khác.
3. Chạy `claude -p` trong dự án đó, câu đầu là `Đọc <skill>/SKILL.md rồi …` như khi test tay. Đề nhiều lượt
   (soi rồi sửa, nhánh có cổng) thì nối tiếp cùng phiên.
4. Bật lại dev server sạch, chạy `probe.mjs` ở 375 và 1280, chụp ảnh.

Kết quả nằm ngoài repo, ở `~/dev/evon-evals/runs/<label>/<đề>/` (`--out` hoặc `$EVON_EVALS_DIR` để đổi chỗ).
Label mặc định là `<VERSION>-<sha>`, thêm `-dirty` khi skill có sửa chưa commit. Đề nào đã có `result.json`
thì lần sau bỏ qua, chạy dở bị ngắt thì chạy lại lệnh cũ là đi tiếp. `--force` để chạy lại.

## Đọc trang so

Mỗi đề có:

- **Probe xếp Hỏng**: số mục trong danh sách P của probe. Đề soi ghi `trước → sau`.
- **USD, phút, token vào**: skill nặng lên hay nhẹ đi. Gọt luật mà ảnh không xấu đi, số này giảm, là gọt đúng.
- **File skill đã đọc**: file nào thật sự được mở. File không đề nào mở là ứng viên để gộp hay bỏ.
- **Ảnh 1280 và 375** của hai bản cạnh nhau, và danh sách **Nhìn bằng mắt** của đề.
- **Hỏng mới / Hỏng đã hết**: mục probe chỉ có ở một bên.

Số probe chỉ bắt lỗi đo được. Đẹp hay không vẫn phải nhìn ảnh.

## Cần biết

- **Tốn tiền và thời gian.** Đo 31/12/2026: đề đăng nhập bằng Sonnet hết 0,97 USD, 7 phút. Đề nhiều màn,
  app điện thoại, đề nhiều lượt tốn hơn vài lần, Opus đắt hơn Sonnet. `--budget` chặn mỗi lượt (mặc định
  8 USD). So hai bản thì phải cùng model: luôn ghi `--model`.
- **Hai lần chạy cùng một skill vẫn ra khác nhau.** Một đề tệ đi một lần chưa chắc là lỗi; tệ đi ở nhiều đề,
  hay một đề tệ hai lần liền, mới đáng tin. Nghi thì chạy lại đề đó với `--only <đề> --force --label <tên khác>`.
- **Thước đo luôn là `probe.mjs` của repo hiện tại**, kể cả khi `--ref` chạy skill cũ. Probe đo thêm lỗi
  mới thì chạy lại bản mốc, không thì bản cũ đo bằng thước cũ trông như tốt hơn.
- **Phiên test bị chặn công cụ Skill** để không gọi bản `/evon:ui-ux` đã cài trong cache. Nó vẫn đọc
  `~/.claude/CLAUDE.md` của máy, nên kết quả đúng cho máy này, máy người khác có thể lệch chút.
- **Đừng sửa câu của đề cũ**: sửa là kết quả cũ hết so được. Muốn đề khác thì thêm đề mới vào
  `cases.json`. Thỉnh thoảng thêm đề từ ca thật người dùng gửi, để skill không chỉ giỏi đúng mười đề này.
- Đề `lich-nha-khoa` trả lời cổng bằng câu chung ("Ok, đi tiếp", "Chọn phương án bạn khuyên"). Skill đổi số
  cổng thì đề này có thể dừng giữa chừng: xem `turn-*.jsonl` trong thư mục đề.
