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

- **Bạn Clawd.** Trong app desktop, Clawd đứng trên mép trên của dải, góc bên phải; trong VS Code, và lúc Claude đang hỏi
  bạn, Clawd ngồi trong dải, bên trái. Clawd diễn lại việc Claude đang làm: nghĩ, đọc, sửa file, chạy lệnh, chờ bạn, xong lượt,
  test fail, đang compact. Có 17 trạng thái, mỗi trạng thái 3 tới 6 kiểu. [Xem hết các kiểu](docs/PETS.vi.md).
  Trên app desktop, bấm vào Clawd để đổi lần lượt các kiểu của trạng thái đang hiện.
- **Ở giữa, các thanh đo.** `CTX` (context đã dùng, có vạch chỗ tự compact), `5H` và `7D` (hạn mức 5 giờ và theo
  tuần, kèm dự báo tốc độ dùng của hạn 5 giờ tới lúc reset), và đồng hồ lượt. Bên dưới là dòng chữ Claude đang làm gì.
- **Bên phải, nút Compact.** Chạy y như `/compact`. Trên app desktop nút này còn đếm ngược cache prompt, hết cache
  thì chuyển đỏ.
- **⌫, bên trái nút Compact.** Chạy `/clear`: bấm một cái là sang cuộc trò chuyện mới.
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
- **Hai bé Clawd trong tuyết.** Có tuyết là có hai bé Clawd nhỏ ra chơi (chỉ có trong app desktop). Phía sau có rặng
  thông, một cây trụi phủ tuyết và một trạm xe bus có cột đèn (đêm thì sáng): bấm vào là tuyết rụng. Chỗ đó có chữ của cuộc trò chuyện thì cây tan đi để không che.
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
  - Hai bé hay sang chơi với Clawd to: lúc nó rảnh thì ném tuyết và bị ném trả, lúc nó ngủ thì ném nhẹ, lúc nó làm việc thì
    chỉ ngồi xem, xong việc thì nhảy mừng cùng, có lỗi thì tới an ủi. Nó ngủ thì đắp chăn cho nó xong, hai bé cũng dựng
    lều gần đó ngủ theo, nó dậy mới dậy.
  - Clawd to lúc rảnh cũng chơi cùng: bạn ném tuyết thì nó ném trả, lăn cầu tới thì nó đá văng đi. Giơ cầu trên đầu nó thì nó ôm đầu
    chờ; thả xuống thì cầu úp lên đầu như cái mũ, cầu to thì nó bẹp dí như bánh. Cầu thật to lăn tới thì cuốn nó quay mấy vòng.
    Đang làm việc cũng dính, một lát là xong; đang rảnh thì nó ném trả bạn.
  - Có nó đứng đó thì xe ủi chỉ vào từ bên trái, hai bé núp sau lưng nó. Xe ép nó vào cuối dải tới lúc nó đỏ mặt: nó quăng xe
    bay ngang dải rồi nổ, lần sau thì nhảy lên lái luôn xe đi.
  - Nó chém, bắn hay đốt đồ của hai bé thì hai bé dỗi quay lưng lại, chụm đầu bàn nhau rồi trả đũa: thả cầu to lên đầu nó,
    lăn cầu cán qua người nó, hoặc ném tuyết tới tấp (`hooks/snow-feud.ts`).
  - Lúc rảnh nó còn rời góc ra cõng một bé đi chơi, và bị cả đống tuyết sập lên thì bị chôn rồi tự chui ra. Có việc là nó chạy
    về góc ngay. Đang chơi thì nó tạm cất các dáng như trượt ván; mặc đồ siêu anh hùng thì giữ nguyên đồ.
  - Dáng nào có di chuyển thì nó đi thật: chạy, bay, lướt tuyết lở, trượt ván, quét tuyết hay soi đèn pin qua lại trên dải, hai bé nhảy qua đầu nó
    hoặc chạy theo (`MOVES` trong `hooks/snow-roam.ts`).
  - Clawd to đang ở dáng nào thì hai bé chơi trò của dáng đó, khoảng bảy chục trò, phần lớn có nó chơi cùng: ba đứa chuyền
    bóng, nó hất đồ ăn thì hai bé chìa bát hứng, nó bắn rơi quả táo trên đầu một bé, cầm một đầu dây cho hai bé nhảy, bốc khói
    thì bị xịt nước. Gần như dáng nào, siêu anh hùng nào cũng có trò riêng (`hooks/snow-acts.ts`; dáng nào trò nào thì ở
    `hooks/snow-bits.ts`).
  - Chiêu của Clawd to tác động lên cả dải, khớp nhịp với nó: rút katana thì cả dải tối đen, hai bé thành bóng xám mắt trắng
    cúi, nhảy, lách né từng nhát chém, kiếm tra vào vỏ thì cây mới đứt ngọn (15 giây một lần: `hooks/snow-dark.ts`), tên lửa bazooka nổ ở
    đầu kia, cả dải loé trắng rồi tối sầm, sóng xung kích mới quét ngược về và đốt cháy cây cối. Đèn pin là nguồn sáng duy nhất trong đêm, gõ
    laptop thì cả dải hoá mã xanh, gồng Super Saiyan thì thổi bay cả tuyết, cây lẫn hai bé, gatling thì chống đổ bộ trên bãi biển (`hooks/snow-show.ts`). Thor gọi sét, lướt tuyết lở thì tuyết nâng hai bé lên, treo ngược dưới cột đèn ở trạm xe bus trộm kho báu, hai bé bảo vệ nã súng theo mà vẫn để thoát… gần 40 dáng (`hooks/snow-wide.ts`, mỗi dáng
    một dòng). Dáng nào nhắm, chạy hay làm việc về bên phải thì trên mép dải được lật lại, quay mặt vào dải (`TURNED` trong
    `hooks/crew-pet.ts`). Lần nào cũng thấy chiêu, nhưng tối đa 14 giây mới đánh đổ đồ một lần. Cây cối phản ứng theo
    từng chiêu: đứt ngọn, cháy thành tro, bật gốc, ngả theo gió, dính tên và phi tiêu, rồi mọc lại, trạm xe bus cũng vậy (`hooks/scenery.ts`). Không vẽ đè lên chữ trong khung chat, và
    tắt hẳn khi bật giảm chuyển động.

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
- `/clawd accounts` liệt kê hạn mức của mọi tài khoản đã dùng trên máy này, mỗi cái theo lần trả lời gần nhất (qua giờ
  reset thì tính là đầy lại), để chọn tài khoản đăng nhập tiếp khi tài khoản đang dùng hết hạn mức. Rê chuột vào 5H, 7D
  cũng thấy. Tài khoản được nhận ra qua giờ reset hạn mức tuần, mỗi tài khoản có một mốc cố định, không hỏi gì hay đoán
  gì. `/clawd accounts name 2 work` đặt tên, `/clawd accounts forget 2` bỏ một tài khoản. Hai tài khoản reset tuần trong
  cùng 10 phút bị tính là một.
- `/clawd-snow-on` giữ tuyết quanh năm, `/clawd-snow-off` tắt, `/clawd-snow-auto` quay về theo lịch; `/clawd-snow-reset`
  rải tuyết mới, `/clawd-snow-sky` bật hoặc tắt tuyết rơi cả cửa sổ (thay theme của mod khác nếu có).
- `/clawd-play-off` cho hai bé Clawd về mà vẫn giữ tuyết, `/clawd-play-on` gọi ra lại, chưa có tuyết thì bật luôn;
  `/clawd-play-truck`, `/clawd-play-fire`, `/clawd-play-penguin`, `/clawd-play-flock`, `/clawd-play-fort`,
  `/clawd-play-buddy`, `/clawd-play-prank`, `/clawd-play-tree`, `/clawd-play-gift`, `/clawd-play-santa`, `/clawd-play-fireworks` xem ngay cảnh đó.
- `/clawd-help` mở bảng mọi lệnh chia theo mục, đang dịp lễ nào thì mục đó đứng đầu (bấm tên mục để gập, mở), có nút bấm
  chạy luôn (nơi không có panel thì hiện dạng chữ).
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
