# Hình khối và bố cục — luật F

Nguồn duy nhất cho mọi luật về khối, lưới, khoảng cách. Con số cụ thể ở
`budgets.md`. Luật về màn hẹp ở `responsive.md`.

---

## Khối

**F1. Bo góc gán theo vai trò và CHIỀU CAO, không gán theo cảm hứng.**

Bốn bậc, hết:

| Bậc | Giá trị | Cho |
| --- | --- | --- |
| Tròn | `rounded-full` | Avatar, chip, badge, thứ tròn |
| Lớn | `rounded-2xl` 16px | Card, khung dropdown, modal |
| Giữa | `rounded-xl` 12px | **Mặc định.** Mọi phần tử **cao từ 40px trở lên**: nút, ô nhập, link sidebar, dòng danh sách có hover, mục menu cao 40px |
| Nhỏ | `rounded-lg` 8px | **Chỉ** phần tử **cao dưới 40px** (36px trở xuống): nút nhỏ `h-9`, mục menu gọn, icon button `h-7`/`h-8`, ô vuông nhỏ |

**Luật chiều cao: từ 40px trở lên thì tối thiểu 12px.** Nhìn chiều cao phần tử
trước rồi mới chọn bậc, đừng chọn theo tên loại ("mục menu thì 8px"). Mục menu
cao 40px mà bo 8px thì góc trông cứng, lạc tông với nút và ô nhập 12px đứng gần
(chủ dự án chốt). Dưới 40px thì 12px bắt đầu tròn quá so với chiều
cao, nên hạ về 8px.

Dùng `rounded-md`, `rounded` hay số tuỳ chế là đẻ bậc thứ năm. *Ngoại lệ có tên:
ô checkbox, 20px bo `rounded-md`, 16px bo `rounded` (`components/choice-controls.md`):
ô vuông nhỏ hơn 24px mà bo 8px thì thành gần tròn, lẫn với radio.* Chỉ bo thứ **có nền hoặc có
viền**; link chữ giữa dòng thì không bo.

Bo lồng nhau giảm dần theo độ sâu — xem `M19`.

**F2. Lồng khối tối đa hai tầng.** Card lồng card lồng card là dấu hiệu chưa
quyết định cái gì chứa cái gì.

**F3. Không mỗi mục một card.**

Nhiều mục cùng loại thì gom vào **một khối**, chia bằng đường kẻ. Bốn card trắng
giống hệt nhau xếp lưới thì mắt đọc ra bốn khối ngang hàng, không đọc ra một
danh sách.

Dòng tiêu đề của danh sách (icon + nhãn, số liệu bên phải) và dòng hành động cuối
("Xem tất cả") nằm **TRONG** khung, không nằm ngoài.

*Ngoại lệ: thẻ kanban*, vì nó là vật kéo thả được.

**F4. Không bọc bảng vào card.** Bảng đã tự có khung bằng đường kẻ rồi: chính bảng là một khung trắng viền mảnh, không lồng thêm card có padding bên ngoài.

**F5. Không chia đều ba cột chỉ vì có ba mục.** Bố cục theo mức quan trọng.
Widget quan trọng nhất chiếm nhiều cột hơn.

**F6. Phần tử nổi bật trong một nhóm chỉ cần một dấu hiệu.** Card đã có badge và
đã cao hơn hai card kia thì đừng thêm viền nữa. Ba dấu hiệu cho một việc là thừa
hai, và cái thừa luôn là cái rẻ tiền nhất.

**F7. Không hero chiếm nguyên màn hình.** Trong app thì vào là thấy việc — không
banner, không dòng chào mừng chiếm chỗ.

---

## Thẳng hàng

**F8. Card cùng lưới thẳng hàng theo từng tầng, không chỉ thẳng chân.**

Mô tả dài ngắn khác nhau thì khối giá, đường kẻ ngang, danh sách và nút đều lệch.
Cho khối mô tả một `min-h` cố định. **Đường kẻ ngang của ba card không thẳng là
thứ mắt bắt được ngay.**

**F9. Thẳng chân bằng `mt-auto` cho nút hành động.** Số dòng nội dung lệch nhau
là chuyện thường, nút vẫn phải cùng độ cao.

**F10. Widget bị kéo cao hơn nội dung thì nội dung giãn theo.**

Card `row-span-2` thì cho nội dung nở bằng `flex-1` kèm `min-h`. Đừng đóng cứng
chiều cao rồi `mt-auto` đẩy xuống đáy — phần trên thành khoảng trống chết.

`mt-auto` chỉ dành cho **nút**, không dành cho khối nội dung.

*Cách kiểm:* widget nào có khoảng trống chết quá một phần ba chiều cao là nội
dung chưa giãn.

---

## Khoảng thở

**F11. Khoảng thở trong thẻ rộng hơn bro tưởng.** Padding trong thẻ ~20–24px ở
desktop, dòng danh sách ~12–16px chiều dọc, khoảng giữa các thẻ đều nhau. Con số
chính xác ở `budgets.md`.

**F12. Thẻ nhỏ vẫn là thẻ.** Thẻ kanban, thẻ trong lưới nhiều cột, thẻ trong
panel hẹp đều bám thang chung. Đừng tự hạ xuống một bậc cho gọn — gọn quá thành
chật. Bậc nhỏ nhất chỉ dành cho chip, nhãn và ô điều khiển nhỏ.

**F13. Phần tử có nền hover phải có padding đủ bốn phía.**

Chỉ đặt `py` mà quên `px` thì lúc thường không thấy gì, nhưng vừa hover là nền
hiện ra ôm sát chữ, chữ dính lề trái phải, nhìn như lỗi.

Muốn chữ vẫn thẳng lề với các khối khác mà nền hover vẫn tràn rộng ra thì dùng
đúng kỹ thuật này:

```html
<!-- Sai: hover xong chữ dính hai mép -->
<li class="py-3 hover:bg-item-hover">…</li>

<!-- Đúng: nền tràn ra ngoài lề, chữ vẫn thẳng hàng. Card không padding ngang, mỗi khối
     tự mang px: tiêu đề px-5, khối danh sách px-2 (= 5 − 3) để chữ dòng px-3 thẳng tiêu đề -->
<section class="rounded-2xl bg-surface py-5">
  <h2 class="px-5">…</h2>
  <ul class="px-2">
    <li class="rounded-xl px-3 py-3 hover:bg-item-hover">…</li>
  </ul>
</section>
```

Không kéo danh sách ra bằng `-mx-3` (`N11`). Bản padding từng khối và bản `-mx-*` trùng từng
pixel (chữ tiêu đề, ô tick, nền dòng). Ô trong bảng cùng cách: ô chứa nút bớt padding đúng bằng `px` của nút (`td` `px-2` khi
nút `px-2`, các ô khác `px-4`), không kéo nút ra.

**F14. Không spacing tuỳ hứng, không bo góc tuỳ hứng.** Lấy từ `budgets.md`.

Bẫy đi kèm: thanh tiến độ, chip và badge bo bằng **nửa chiều cao** thì đừng ghi
một con số tình cờ đúng bằng nửa chiều cao lúc đó — dùng `rounded-full`. Đổi
chiều cao là bo sai ngay, mà không ai nhớ để sửa kèm.

---

## Icon

**F15. Icon nét mảnh, một màu xám, và cả màn chỉ dùng một bộ.** Không SVG inline
tự vẽ, không emoji. Lấy ở đâu thì tuỳ dự án có gì:

| Dự án | Lấy icon ở đâu |
| --- | --- |
| Có npm | `lucide-react` (mặc định), hoặc bộ icon họ đã cài sẵn — đừng thêm bộ thứ hai |
| Không có npm, HTML thuần | Lucide qua CDN, hoặc dán SVG của Lucide vào. Vẫn là Lucide, chỉ khác cách nạp |
| Họ đã có bộ icon riêng | Dùng bộ của họ. Trộn hai bộ icon vào một màn lộ ngay |

Luật ở đây là **nét mảnh, một màu, đồng bộ** — không phải tên thư viện.

**F16. Ngoại lệ: logo thương hiệu bên thứ ba.** Nút đăng nhập bằng Google, Apple,
GitHub phải có đúng logo của họ, giữ nguyên màu gốc, dán SVG thẳng vào. Lucide
không có, và đây là dấu hiệu nhận diện mang chức năng.

**F17. Cùng một nhóm thì cùng một icon, trừ khi từng mục thật sự khác nghĩa.**

Ô icon cạnh từng mục thì mỗi mục **được phép một icon khác nhau**, miễn cùng bộ,
cùng độ dày nét, cùng màu, cùng kiểu hộp. Nhưng ba icon **giống hệt nhau** cho ba
mục thì ô icon mất sạch ý nghĩa — thà bỏ hẳn.

**F18. Nút chỉ có icon phải có `aria-label`, và phải cao bằng nút chữ đứng cạnh.**

---

## Hiệu ứng

**F19. Không glassmorphism.** `backdrop-blur` chỉ khi phía sau **thật sự** có ảnh
— ví dụ người dùng đặt được ảnh nền nên độ trong của vỏ đổi theo. Không có ảnh
nền thì không blur.

*Gu flat — phong cách khác đã chọn theo `P1` thì xem `P2` trong `references/styles.md`.*

**F20. Không viền phát sáng, không `ring-4`, không shadow màu neon.**

*Gu flat — phong cách khác đã chọn theo `P1` thì xem `P2` trong `references/styles.md`.*

**F21. Không `border-dashed`.** Hai ngoại lệ: khung kéo thả tệp, và ô rỗng trong
board hay lịch.

**F22. Không animate hình khối.** Không `scale-105` khi hover, không nhấc lên
(`hover:-translate-y-*`), không đổ bóng thêm. Ngoài chuyện gu: card nằm trong khung cuộn
(`overflow-x-auto` cắt luôn cả chiều dọc), trong card cha `overflow-hidden`, hay sát mép trên của vùng
cuộn chính thì nhấc 2px là **mất một khúc viền trên**. Rê vào thì
đổi viền hoặc nền (`hover:border-strong`, `hover:bg-surface-hover`). Mũi tên nhỏ trong card nhích sang
phải (`group-hover:translate-x-0.5` trên icon) thì được, nó không phải khối.

*Gu flat — phong cách khác đã chọn theo `P1` thì xem `P2` trong `references/styles.md`.*

**F23. Không hiệu ứng xuất hiện cho nội dung tĩnh.** Không fade-in cả trang,
không cho biểu đồ tự vẽ, cột tự mọc, số tự đếm lên.

Phong cách nào cho phép hiệu ứng vào (màn điện thoại, `mobile/motion.md`) thì nội dung **hiện sẵn**
khi hiệu ứng không chạy: hiệu ứng CSS `@keyframes` với `from`, không để class `opacity-0` chờ
script gỡ. Script lỗi hay tới muộn thì cả trang trắng.

**F24. Không `transition-all`** trừ đúng một chỗ: card hover. Còn lại là
`transition-colors`.

---

## Đường chia

**F25. Đường chia trong khối có padding phải tràn hết bề ngang, không thụt theo
padding.**

Dropdown, card, panel đều có `p-*` quanh nội dung. Đặt `<hr>` vào trong đó thì
nó thụt vào hai đầu, thành một đoạn gạch lơ lửng giữa khối — nhìn như vẽ hụt chứ
không như một vách ngăn.

Đường chia là thứ **chia khối**, nên nó phải chạm hai mép khối. Hai cách, chọn
theo cấu trúc:

Chọn cách theo **nền hover của mục có thụt vào so với mép khung hay không**:

```html
<!-- Cách 1 — menu, dropdown: mục hover thụt vào, cách mép khung một khe.
     Khung chỉ padding dọc; khe ngang nằm ở từng nhóm mục, vạch đứng giữa hai nhóm nên tự chạm mép. -->
<div class="rounded-2xl py-1">
  <div class="px-1">
    <button class="flex h-10 w-full items-center rounded-xl px-3">…</button>
  </div>
  <hr class="my-1 border-border" />
  <div class="px-1">
    <button class="flex h-10 w-full items-center rounded-xl px-3">…</button>
  </div>
</div>

<!-- Cách 2 — danh sách trong card: dòng tràn hết bề ngang, không thụt.
     Khung không padding ngang, padding nằm ở từng dòng. -->
<div class="py-1.5">
  <a class="block px-4 py-3">…</a>
  <hr class="border-border" />
  <a class="block px-4 py-3">…</a>
</div>
```

**Đừng dùng cách 2 cho menu.** Bỏ padding ngang của khung là nền hover chạm sát
mép, mất khe hở, và bo góc của mục với bo góc của khung không còn đồng tâm
(`M19`).

**Cách 1 không kéo vạch ra bằng `-mx-*`** (`N11`). Để khung `p-2` rồi cho vạch
`-mx-2` thì hai con số phải khớp nhau, đổi padding khung mà quên đổi âm lề là vạch lại hụt
hoặc tràn khỏi khung. Gom mục thành nhóm `px-*` thì không còn số nào phải khớp. Nhóm
chỉ là `<div>` trơn, không `role`: trình đọc màn hình vẫn thấy các `menuitem` là con của
`menu`. Vị trí từng mục, từng vạch và chiều cao menu trùng từng pixel với bản `-mx-1`.

Cùng lý do, `divide-y` trên danh sách trong card cũng tràn hết bề ngang — xem
`references/components/card.md`.

Ngoại lệ duy nhất: đường chia **giữa các dòng của một danh sách** mà muốn bắt đầu
thẳng hàng với chữ (bỏ qua avatar bên trái). Cái đó là thụt có chủ ý, và phải
thụt đúng bằng chiều rộng avatar cộng gap, không phải bằng padding.

**F26. Hai khối có viền đứng sát nhau thì chỉ một bên vẽ đường giáp ranh.**

Mỗi mục tự có `border` đủ bốn phía rồi xếp liền nhau (không `gap`) thì chỗ giáp
nhau là **hai đường 1px chồng lên thành 2px**: đậm gấp đôi mọi viền khác, nhìn như
kẻ bút dày, liếc là thấy lỗi. Áp cho mọi hướng, trên dưới lẫn trái phải, và mọi loại
khối: dòng danh sách, ô lưới, nút trong nhóm nút, card xếp chồng, header với thanh
công cụ ngay dưới nó.

Đường giáp ranh **thuộc về đúng một chủ**:

- **Danh sách, hàng, cột liền nhau**: viền khung ở **cha**, vạch giữa bằng `divide-y`
  / `divide-x` trên cha. Mục con không có `border` nào. Không tự viết `border-b` cho
  mục rồi quên `last:border-b-0`, vì dòng cuối sẽ chồng lên viền đáy khung.
- **Lưới ô liền nhau hai chiều** (bảng số liệu dạng ô, lịch tháng, bảng so sánh): cha
  `grid gap-px bg-border` + viền ngoài, ô `bg-surface`. Khe 1px lộ nền cha thành vạch,
  không ô nào tự vẽ viền nên không chỗ nào dày.
- **Nhóm nút dính nhau** (segmented, nhóm nút viền): nút đầu đủ viền, các nút sau
  `border-l-0` (dọc thì `border-t-0`). Không kéo đè bằng `-ml-px` (`N11`).
- **Khối có viền nằm trong khung có viền và chạm mép** (bảng chạm mép card, ô trong
  panel): mép trùng thì bỏ viền khối trong, khung ngoài giữ. Hai vạch ngang từ hai khối
  liền nhau (`border-b` của header + `border-t` của thanh công cụ) thì xoá một cái.
- Muốn mỗi mục giữ viền riêng (card trong lưới) thì phải có **khe** (`gap-2` trở lên):
  có khe thì là hai khối tách rời, không còn chồng.

Rà trước khi giao: mỗi phần tử có `border` mà anh em kề nó cũng có `border` và giữa
hai đứa không có `gap` là chỗ nghi. Phóng 200% chỗ giáp ranh: vạch nào dày hơn viền
khung là dính.

---

## Trang trí

**F27. Không hoa văn, vạch, viền, bóng chỉ để trang trí** ⚑. Bốn thứ dưới đây thêm nét mà không giúp
người dùng làm việc, và là dấu quen của giao diện AI dựng:

- **Nền hoa văn**: lưới kẻ, chấm, sọc (`repeating-linear-gradient`, `bg-size-[24px_24px]`, ảnh SVG
  lưới) trên nền trang, section, card. Lưới chỉ có ở chỗ người dùng cần đo, đặt, căn: canvas vẽ,
  lưới giờ của lịch, bản đồ.
- **Vạch màu dày một bên card** (`border-l-4 border-primary` trên card bo góc): card đọc thành một
  thông báo. Vạch một bên chỉ để báo trạng thái: mục đang diễn ra (`styles.md`), mục đang chọn ở
  cột điều hướng không bo góc (`rules-state.md`). Thông báo thật dùng `components/banner.md`.
- **Viền màu dày quanh khối bo góc** (`border-2 border-primary` cho card "nổi bật"): viền tranh với
  nội dung. Muốn một mục nổi hơn nhóm thì một dấu hiệu theo `F6`. Viền, vòng màu chỉ cho lựa chọn
  đang chọn (`components/choice-controls.md`).
- **Bóng cứng lệch** (`shadow-[4px_4px_0_#000]`, bóng không nhoè lệch từ 3px): kiểu neobrutal mà
  công cụ AI hay tự chọn. Bóng theo `M15`.

Không thay luật nào, nối dài `M13`, `M15`, `F20`, `F21`. Gu flat: bộ mặt điện thoại có khối riêng
cho mép dày, bóng cứng (Playful, `mobile/faces.md`) thì theo khối đó. Probe mục "TRANG TRÍ KHÔNG
MANG NGHĨA".

**F28. Không chuyển động lặp cho thứ đang đứng yên** ⚑. Chuyển động lặp mãi (`animate-ping`,
`animate-pulse`, `animate-bounce`, `infinite`) kéo mắt liên tục, nên chỉ dùng khi **đang có việc
chạy**: khung chờ và thanh tải (`components/loading.md`), spinner, sóng âm lúc mic đang thu, chấm
"đang ghi" lúc đang ghi thật. Còn lại đứng yên:

- Chấm trạng thái "Đang hoạt động", "Online", "Hệ thống ổn": chấm tĩnh cạnh chữ (`N4`).
- Con trỏ nhấp nháy sau chữ tĩnh (tiêu đề giả terminal): bỏ. Con trỏ chỉ ở ô nhập, và ở câu trả
  lời đang chạy chữ (`components/chat.md`, con trỏ tĩnh).
- Dải logo, dải chữ tự chạy ngang: không. Nhiều mục quá một hàng thì hàng cuộn ngang để người dùng
  tự vuốt.
- Nảy, lố đích khi mở: không (`layouts/overlay.md`, "Không nảy, không lố").

Lặp được thì luôn kèm `motion-reduce:animate-none`. Cùng họ `F22`, `F23`; không phong cách nào đè.
Probe mục "TRANG TRÍ KHÔNG MANG NGHĨA".
