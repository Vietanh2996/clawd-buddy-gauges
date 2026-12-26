# clawd-buddy-gauges

[English](README.md)

Một bạn cua nhỏ ngồi cạnh khi Claude Code làm việc, liếc qua là biết nó đang làm gì.

**clawd-buddy-gauges** đặt một dải ngay trên ô nhập. Clawd diễn lại từng bước: đội mũ phù thủy lúc nghĩ, gõ phím kiểu
Matrix lúc sửa file, chạy bộ lúc chạy lệnh, khoe cơ khi xong lượt. Bên cạnh là các con số bình thường phải đi tìm:
context đã đầy bao nhiêu, hạn mức 5 giờ và theo tuần còn bao nhiêu, cache prompt còn giữ được bao lâu. Hết cache thì
dải báo chữ đỏ, bấm Compact là xong.

**Đang nghĩ**<br>
<img src="docs/demo/band-thinking.png" width="760" alt="Đang nghĩ">

**Đang sửa file**<br>
<img src="docs/demo/band-coding.png" width="760" alt="Đang sửa file">

**Xong lượt**<br>
<img src="docs/demo/band-done.png" width="760" alt="Xong lượt">

**Nghỉ giữa các lượt, cache đang đếm ngược**<br>
<img src="docs/demo/band-idle.png" width="760" alt="Nghỉ giữa các lượt, cache đang đếm ngược">

**Hết cache: nên bấm Compact**<br>
<img src="docs/demo/band-cache-expired.png" width="760" alt="Hết cache: nên bấm Compact">

**Ngồi đủ 1 tiếng: đứng dậy đi**<br>
<img src="docs/demo/band-standup.png" width="760" alt="Ngồi đủ 1 tiếng: đứng dậy đi">

**45 phút: uống ngụm nước**<br>
<img src="docs/demo/band-water.png" width="760" alt="45 phút: uống ngụm nước">

<sub>Vẽ từ chính code của mod, với số liệu mẫu.</sub>

<p>
  <img src="docs/pets/thinking.wizard.svg" width="150" alt="Clawd làm phép lúc đang nghĩ">
  <img src="docs/pets/running.jog.svg" width="150" alt="Clawd chạy bộ lúc chạy lệnh">
  <img src="docs/pets/done.roid.svg" width="150" alt="Clawd khoe cơ lúc xong lượt">
  <img src="docs/pets/idle.crab.svg" width="150" alt="Clawd bò ngang lúc rảnh">
</p>

**[▶ Xem hết các con Clawd, theo từng tình huống](docs/PETS.vi.md)**

## Trên dải có gì

- **Bên trái, bạn Clawd.** Clawd diễn lại việc Claude đang làm: nghĩ, đọc, sửa file, chạy lệnh, chờ bạn, xong lượt,
  test fail, đang compact. Có 17 trạng thái, mỗi trạng thái 3 tới 6 kiểu. [Xem hết các kiểu](docs/PETS.vi.md).
  Trên app desktop, bấm vào Clawd để đổi lần lượt các kiểu của trạng thái đang hiện.
- **Ở giữa, các thanh đo.** `CTX` (context đã dùng, có vạch chỗ tự compact), `5H` và `7D` (hạn mức 5 giờ và theo
  tuần, kèm dự báo tốc độ dùng của hạn 5 giờ tới lúc reset), và đồng hồ lượt. Bên dưới là dòng chữ Claude đang làm gì.
- **Bên phải, nút Compact.** Chạy y như `/compact`. Trên app desktop nút này còn đếm ngược cache prompt, hết cache
  thì chuyển đỏ.
- **⎇** mở danh sách repo git trong thư mục session và các nhánh của chúng, đổi nhánh ngay trên dải. File đang sửa dở được cất riêng theo nhánh vừa rời, quay lại nhánh đó thì tự lấy ra.
- **Stand up!** Ngồi đủ 1 tiếng thì dòng trạng thái chuyển chữ vàng nhắc đứng dậy, Clawd vươn vai. Đứng dậy xong
  bấm vào Clawd (VS Code thì gõ `/clawd remind`), tiếng tiếp theo tính từ lúc đó. Mọi session dùng chung một lời
  nhắc, tắt ở một session là tắt hết.
- **Drink water!** Cứ 45 phút, đếm riêng, dòng trạng thái chuyển chữ xanh nhạt nhắc uống nước, Clawd cầm cốc uống.
  Uống xong bấm vào Clawd. Hai lời nhắc trùng giờ thì nhắc đứng dậy trước.
- **Mũ và giờ trong ngày.** Tết Clawd mặc áo dài đỏ, Noel đội mũ ông già Noel, năm mới đội mũ tiệc, Halloween đội
  bí ngô, khuya đội mũ ngủ, hay ngáp và ngủ sớm hơn. Sáng sớm thì cà phê. [Xem các mũ](docs/PETS.vi.md#mũ).
- **Tuyết.** Cả mùa đông, tháng 12 và tháng 1, tuyết pixel phủ trên dải (chỉ có trong app desktop). Rê chuột để ủi tuyết
  và lăn cầu; nhấn giữ để nhấc cầu, xếp hai ba quả thành người tuyết, hoặc ném.
- **Ngày lễ trong tuyết.** Tuần Giáng sinh hai bé trang trí cây thông, tặng quà nhau (có hộp giấu bóng tuyết), người
  tuyết đội mũ Noel. Ông già Noel bay ngang thả quà: bấm vào ông để xin thêm một hộp, hoặc ném bóng tuyết trúng xe.
  Trong quà có đồ chơi, kẹo, tất hoặc cục than. Năm mới thì bắn pháo hoa. Bấm vào cây để rung, vào quà để mở, vào pháo
  để châm; cầu tuyết húc đổ được hết.
- **Bốn mùa trên dải** (chỉ có trong app desktop), mỗi mùa chơi một kiểu. Tuyết chỉ có trong tháng 12 và tháng 1.
  - Xuân, tới tháng 4: nền cỏ, cánh hoa bay. Một bé đào, một bé tưới, hoa lớn dần khi Claude làm việc. Bấm vào để tưới,
    hoa nở rồi thì bấm để hái. Mưa rào thì hoa lớn vọt: hai bé che chung ô rồi nhảy vũng nước, rê chuột qua vũng để tạt
    vào hai bé. Đôi khi ong chúa kéo đàn tới cướp hoa: một bé vung vợt, một bé cầm bình xịt, mất bốn bông là thua. Bạn
    bấm để đập ong, bấm vào ong chúa, hoặc nhấc tổ ong ném ra ngoài.
  - Hè, tới tháng 8: bãi biển. Hai bé xây lâu đài cát, thỉnh thoảng sóng đánh vào làm sập. Bấm xuống cát để tự xây từng
    phần, xây dở thì hai bé xây nốt. Hai bé còn ném bóng nước nhau, có xô bóng cho bạn lấy ném cùng. Đôi khi cua khổng
    lồ bò tới: một bé bắn súng nước, một bé ném cát vào mắt nó, bị kẹp ba lần là thua. Bạn ném bóng nước hoặc bấm vào
    cua để giúp.
  - Thu, tới tháng 11: lá khô. Hai bé cào lá thành đống, lấy đà rồi nhảy ùm vào. Bạn rê chuột để cào, hai bé sẽ nhảy vào
    đống của bạn; bấm vào đống lá thì lá bay tung.
  - Thêm đá bóng (hè, thu: mỗi bé một khung thành, ai ghi ba bàn trước thì thắng) và thả diều (hè). Bạn nhấc bóng lên
    ném, hoặc rê chuột gạt đi; cầm diều kéo thì bé bị lôi theo, thả tay là diều bay mất.
  - Mùa nào cũng có cây riêng: hoa đào, cây dừa, cây lá vàng, cây trụi và rặng thông phủ tuyết. Bấm vào thì cây rung,
    rụng hoa, lá, tuyết hoặc rơi trái dừa. Chỗ đó có chữ của cuộc trò chuyện thì cây tan đi để không che.
- **Hai bé Clawd.** Quanh năm có hai bé Clawd nhỏ ra chơi (chỉ có trong app desktop); dưới đây là mùa đông.
  - Hai bé đắp người tuyết, vun đồi rồi trượt xuống, ném tuyết nhau, có khi xây tường để nấp. Tối thì dựng lều, đốt lửa
    nướng kẹo dẻo rồi chui vào lều ngủ.
  - Thỉnh thoảng có một chú cánh cụt hoặc cả đàn ghé qua. Hai bé nối đuôi diễu hành theo, trượt vào làm cả đàn ngã như
    ky bowling, hoặc ném trộm rồi bị cả đàn đuổi.
  - Đôi khi có xe dọn tuyết. Hai bé ném cho xe chết máy, không thì bị cán bẹp; lần sau hai bé lăn cầu khổng lồ húc lại.
    Bạn cũng chơi với xe được: bấm cho xe bóp còi, giữ xe lại, nhấc lên thả xuống, ném ra ngoài mép. Lăn cầu vào đuôi
    thì xe bị đẩy vọt tới, thả cầu to từ trên xuống thì vùi kín buồng lái, còn từ phía trước thì bị ủi đi. Cầu khổng lồ
    thì cuốn luôn cả xe, từ phía nào cũng được. Nhấc xe lên thì ai ở dưới cũng chạy tránh. Lấy đà quăng xe xuống là xe
    nổ: tia lửa làm tan cầu, người tuyết và pháo đài, trúng ai thì người đó hoảng hốt chạy rồi lăn vào tuyết dập lửa.
  - Lăn cầu trúng hai bé là cuốn theo luôn. Cầu bạn lăn và xe dọn tuyết đều húc sập người tuyết trên đường.
  - Bóng ném, cầu lăn và xe còn đụng tới mọi thứ khác: cánh cụt bị cuốn vào cầu, ngã ngửa hoặc bị xe đẩy đi, lửa trại tắt
    bốc hơi, tường pháo đài đổ.
  - Hai bé theo việc Claude đang làm: xong lượt dài thì nhảy mừng, lệnh lỗi thì một bé trượt ngã, câu trả lời kết bằng câu
    hỏi thì giơ bảng "?".

Hiện trên app desktop Claude Code và extension VS Code. Terminal giữ nguyên, không đổi.

## Cài đặt

**Cách dễ nhất:** mở Claude Code (app desktop hoặc VS Code), dán đoạn này vào rồi gửi:

```text
Cài giúp tôi plugin Claude Code tên clawd-buddy-gauges. Chạy hai lệnh này trong terminal:
claude plugin marketplace add Vietanh2996/clawd-buddy-gauges
claude plugin install clawd-buddy-gauges@clawd-buddy-gauges
Sau đó chạy "claude plugin list" để kiểm tra đã cài và đang bật chưa, rồi báo tôi bằng lời dễ hiểu là được hay chưa. Nếu được thì nhắc tôi mở session mới để thấy dải.
```

**Hoặc tự gõ** trong terminal:

```bash
claude plugin marketplace add Vietanh2996/clawd-buddy-gauges
```

```bash
claude plugin install clawd-buddy-gauges@clawd-buddy-gauges
```

Mở session mới là thấy dải. Lấy bản mới về sau này:

```bash
claude plugin marketplace update clawd-buddy-gauges
```

## Dùng

- `/clawd theme avengers` hoặc `/clawd theme justice-league` chọn [biệt đội siêu anh hùng](docs/PETS.vi.md#biệt-đội-siêu-anh-hùng). `/clawd theme classic` trở về bộ mặc định.
- `/clawd` bật hoặc tắt dải; `/clawd on`, `/clawd off` để chỉ rõ.
- `/clawd remind 45` nhắc đứng dậy mỗi 45 phút thay vì 60; `/clawd remind off` tắt nhắc; `/clawd remind` trơn là
  đã đứng dậy, đếm lại từ đầu.
- `/clawd water 30` nhắc uống nước mỗi 30 phút thay vì 45; `/clawd water off` tắt; `/clawd water` trơn là đã uống.
- `/clawd hat santa` đội cố định một mũ (`tet`, `santa`, `party`, `pumpkin`, `nightcap`); `/clawd hat none` bỏ mũ;
  `/clawd hat auto` quay về theo lịch.
- `/clawd-scene-winter`, `/clawd-scene-spring`, `/clawd-scene-summer`, `/clawd-scene-autumn` giữ cố định một mùa;
  `/clawd-scene-auto` quay về theo lịch.
- `/clawd-snow-on` giữ tuyết quanh năm, `/clawd-snow-off` dọn trống dải, `/clawd-snow-auto` theo lịch;
  `/clawd-snow-reset` rải lớp mới, `/clawd-snow-sky` bật hoặc tắt tuyết rơi cả cửa sổ trong mùa đông (thay theme của mod
  khác nếu có).
- `/clawd-play-off` cho hai bé Clawd về mà vẫn giữ lớp trên dải, `/clawd-play-on` gọi ra lại; `/clawd-play-truck`,
  `/clawd-play-penguin`, `/clawd-play-flock`, `/clawd-play-fort`, `/clawd-play-tree`, `/clawd-play-gift`,
  `/clawd-play-santa`, `/clawd-play-fireworks` xem ngay cảnh đó, trong mùa đông; `/clawd-play-flowers`,
  `/clawd-play-rain`, `/clawd-play-bees`, `/clawd-play-castle`, `/clawd-play-wave`, `/clawd-play-splash`,
  `/clawd-play-crab`, `/clawd-play-leaves`, `/clawd-play-ball`, `/clawd-play-kite` thì trong mùa có trò đó, còn
  `/clawd-play-fire` thì trừ mùa hè.
- `/clawd-help` mở bảng mọi lệnh, chia theo mùa và ngày lễ, mùa đang diễn ra đứng trước và mở sẵn (bấm tên mục để gập,
  mở), có nút bấm chạy luôn (nơi không có panel thì hiện dạng chữ).
- Mỗi dạng trên cũng là một lệnh riêng, gõ `/clawd` là menu hiện đủ: `/clawd-on`, `/clawd-hat-tet`, `/clawd-hat-auto`,
  `/clawd-remind 45`, `/clawd-water-off`…

## Sửa mod

Clone repo, sửa, rồi chạy `./reinstall.sh` để cài bản đang sửa thành bản Claude Code chạy (mỗi lần tự nâng số bản;
`--minor` cho đợt sửa lớn). Test nằm trong `plugins/clawd-buddy-gauges/tests`.

## Nguồn và giấy phép

Dựa trên ba dự án mở, xin cảm ơn:

- [clawd-crew](https://github.com/hudcolighting/clawd-crew) của hudcolighting (GPL-3.0-or-later): hình pixel Clawd
  và các animation. Vẽ thêm 20 animation và bộ mũ cùng phong cách.
- [clawd-pet](https://github.com/Revono/clawd-pet) của Revono (MIT): khung ban đầu của dải, và icon.
- [clawd-companion](https://github.com/DevVaradPatil/clawd-companion) của Varad Patil (MIT): các thanh đo, từ mod
  clawd-bar.

Phát hành theo GNU General Public License v3.0 hoặc mới hơn, xem [LICENSE](LICENSE). Phần nào lấy từ đâu và nguyên
văn thông báo MIT gốc: [NOTICE.md](NOTICE.md).

Dự án fan làm, không chính thức. Claude, Claude Code và Clawd thuộc về Anthropic; mod này không do Anthropic làm,
bảo trợ hay hỗ trợ.
