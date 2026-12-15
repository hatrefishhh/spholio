# 家具模型清單（Rock Room）

由隊友組好的整間房 `design1_band/total/Rock_Room_test1.blend`（Google Drive）轉出，2026-12-14，assetVersion 2。

- 格式：GLB（glTF 2.0），+Y 朝上，1 單位 = 1 公尺，原點在物件底部中心
- 未使用 Draco／Meshopt 壓縮，Expo Go 可直接載入
- 每件的擺放位置直接取自隊友的場景，見 `assets/models/rock_room_layout.json`；燈光位置取自場景裡的燈，見 `src/features/genre-room/rooms/rockRoomLighting.ts`
- 為了手機效能：高面數物件減面、同材質零件合併、貼圖最大 1024px（小物件 512px）並轉成 JPEG（透明貼圖保留 PNG）
- 不能用玻璃折射（KHR_materials_transmission）：three.js 會為它多畫一次需要反鋸齒的畫面，expo-gl 不支援，手機會一直跳 `Exception in HostFunction: EXGL: render…` 錯誤。玻璃一律改成半透明
- 整間家具約 168 千面（原始場景約 216 萬面），合計 7.8 MB；牆壁地板仍是 `environment/rock_room_base.glb`
- 海報、毛巾、唱片用的是真實樂團的圖（Linkin Park、美秀集團、Fire EX. 等），公開發佈前要換成原創圖案
- 原始 .blend 仍保存在共用雲端資料夾，修改模型後請重新匯出並更新本表

| 檔案 | 來源 | 尺寸 X × Y × Z（m，Blender 方向） | 三角面 | 檔案大小 | 備註 |
|---|---|---|---|---|---|
| `boombox.glb` | `boombox.blend` | 0.552 × 0.609 × 0.437 | 5,674 | 0.39 MB | 外框描邊保留：Solidify 外殼改成單面發光材質；新增按鈕與喇叭網貼圖 |
| `keyboard_desk.glb` | `keyboard_desk.blend` | 0.548 × 0.548 × 0.85 | 12,245 | 0.35 MB | 電子琴旁的邊桌，貼圖縮到 512px |
| `keyboard.glb` | `keybord.blend` | 0.693 × 1.598 × 0.987 | 4,286 | 0.37 MB | 原檔名 keybord.blend；電子琴架原本離地 7.6 cm，擺放時已貼齊地面 |
| `keyboard_chair.glb` | `keyboard_chair.blend` | 0.423 × 0.423 × 0.742 | 1,596 | 0.07 MB | 吧台椅，貼圖縮到 512px，只保留顏色貼圖 |
| `rgb_pc.glb` | `RGB_PC.blend` | 0.808 × 0.407 × 0.637 | 41,995（原 155,141） | 1.39 MB | 高面數零件減面；原本貼牆 4.7 cm，往前移 5 cm |
| `computer_monitor.glb` | `computer_monitor.blend` | 0.833 × 0.161 × 0.518 | 11,697 | 0.41 MB | 曲面螢幕，放在 monitor_stand 上 |
| `monitor_stand.glb` | `total/` 場景 | 0.7 × 0.36 × 0.3 | 1,200 | 0.04 MB | 新增：螢幕下的木架；原本貼牆 5 cm，往前移 5 cm |
| `v_guitar.glb` | `V guitar.blend` | 0.534 × 0.256 × 1.33 | 1,384 | 0.39 MB | Gibson Flying V（紅）；掛牆 |
| `rug.glb` | `Rug.blend` | 2.728 × 2.728 × 0.019 | 3,068 | 0.11 MB | 布紋 Bump 移除 |
| `lounge_chair.glb` | `Lounge_Chair_Pillow.blend` | 1.09 × 0.833 × 0.929 | 11,344 | 0.21 MB | 兩條滾邊（Curve）已轉成網格；布料 Bump 移除 |
| `lamp.glb` | `Lamp.blend` | 0.368 × 0.369 × 0.532 | 5,992 | 0.13 MB | 燈本身的點光源不在 GLB 內，位置記在 rock_room_layout.json 的 lights |
| `piano_table_trio.glb` | `small 1/Piano_Table_Trio.blend` | 0.251 × 0.377 × 0.2 | 5,988（原 12,836） | 0.22 MB | 新增：邊桌上的鬧鐘、汽水罐、杯子；玻璃杯與冰塊的折射改成半透明 |
| `glass_pendant.glb` | `small 1/Glass_Pendant_Light.blend` | 0.212 × 0.212 × 0.62 | 3,996（原 21,168） | 0.08 MB | 新增：躺椅上方的玻璃吊燈，燈泡為發光材質；玻璃折射（transmission）改成 30% 透明 |
| `paper_lantern.glb` | `small 1/Paper_Lantern_Light.blend` | 0.457 × 0.457 × 0.694 | 5,994（原 83,568） | 0.11 MB | 新增：紙燈籠；燈光在紙裡面、three.js 照不穿，所以紙改成自己發光 |
| `track_light.glb` | `small 1/Four_Head_Track_Light.blend` | 1.24 × 0.132 × 0.258 | 5,972（原 12,788） | 0.16 MB | 新增：四頭軌道燈，燈頭為發光材質 |
| `pc_speaker.glb` | `small 1/com_speaker.blend` | 0.105 × 0.1 × 0.19 | 2,998（原 82,928） | 0.19 MB | 新增：主機上的喇叭；只保留顏色貼圖（11 → 4 張） |
| `ipad.glb` | `small 1/ipad.blend` | 0.371 × 0.382 × 0.217 | 7,970（原 136,864） | 0.64 MB | 新增：主機上的平板與支架；只保留顏色貼圖（26 → 12 張） |
| `headphone.glb` | `small 1/headphone.blend` | 0.241 × 0.235 × 0.311 | 9,578（原 1,502,252） | 0.35 MB | 新增：掛在後牆的耳機；原本 150 萬面；兩張貼圖（a4 tack 2.jpg、pexels 照片）沒打包，改成深灰色 |
| `rock_wall_decor.glb` | `small 1/Rock_Wall_Decor.blend` | 1.288 × 0.05 × 0.632 | 8,304（原 44,072） | 0.24 MB | 新增：BAR 字牌，文字（Curve）轉成網格後減面 |
| `beanbag.glb` | `small 1/beamchair.blend` | 0.894 × 0.903 × 0.457 | 5,997（原 27,052） | 1.05 MB | 新增：懶骨頭（場景裡是紅色）與上面的耳機 |
| `corner_trio.glb` | `small 1/Corner_Trio.blend` | 0.704 × 0.561 × 0.224 | 6,151（原 18,222） | 0.27 MB | 新增：地上的書、飲料、手機 |
| `album_frame.glb` | `have_png/Album.blend` | 0.513 × 0.056 × 0.513 | 952 | 0.09 MB | 新增：唱片畫框，封面 cd.jpg |
| `poster_1.glb` | `have_png/Poster1.blend` | 0.609 × 0.001 × 0.88 | 12 | 0.05 MB | 新增：後牆海報，等無.jpg |
| `poster_2.glb` | `have_png/Poster2.blend` | 0.066 × 0.606 × 0.88 | 12 | 0.23 MB | 新增：左牆海報，浪人.jpeg |
| `poster_3.glb` | `have_png/Poster3.blend` | 0.066 × 0.606 × 0.88 | 12 | 0.12 MB | 新增：左牆海報，LINK.jpg（場景裡誤接成 cd.jpg，已改回原檔的圖） |
| `towel_1.glb` | `have_png/towel1.blend` | 0.054 × 0.851 × 0.221 | 1,500（原 5,456） | 0.04 MB | 新增：毛巾，美秀感摩.png（原圖只有 112×32，看起來會糊） |
| `towel_2.glb` | `have_png/towel2.blend` | 0.117 × 0.849 × 0.226 | 1,500（原 5,456） | 0.03 MB | 新增：毛巾，fire_ex.png（原圖 90×32） |
| `towel_3.glb` | `have_png/towel3.blend` | 0.117 × 0.849 × 0.226 | 1,500（原 5,456） | 0.04 MB | 新增：毛巾，mango.png（原圖 110×33） |

## K-pop Room

由隊友的 Blender 原檔（Google Drive `design3_kpop/`）轉出，2026-12-13，assetVersion 1。

- 原檔每件家具都放在原點，擺放位置是照設計圖 `kpop_Room.png` 估的，見 `assets/models/kpop_room_layout.json`
- 為了手機效能：植物葉子大幅減面、同材質的零件合併；玻璃折射改成 35% 透明，布料的 sheen 與黑膠的 clear coat 移除，所有材質都是 three.js 標準材質
- 整間約 16 萬面（原本約 70 萬面），合計 7.4 MB
- 海報與相框用的是 BTS、TWICE 的官方 logo 與照片，公開發佈前要換成原創圖案

| 檔案 | 來源 | 尺寸 X × Y × Z（m，Blender 方向） | 三角面 | 檔案大小 | 備註 |
|---|---|---|---|---|---|
| `kpop_album_cabinet.glb` | `01_Album_Cabinet.blend` | 1.56 × 0.489 × 2.353 | 41,812 | 1.67 MB | 含應援棒與公仔；葉子減面，296,172 → 41,812；應援棒玻璃球改成 35% 透明 |
| `kpop_record_cabinet.glb` | `03_Record_Cabinet.blend` | 1.005 × 0.468 × 1.08 | 8,508 | 0.48 MB | 含檯燈與燈條（發光材質）；木紋 Bump 移除 |
| `kpop_record_player.glb` | `02_Record_Player.blend` | 0.46 × 0.365 × 0.474 | 13,644 | 0.71 MB | 放在唱片櫃上（離地 0.83 m）；壓克力上蓋改成 35% 透明 |
| `kpop_desk.glb` | `04_Desk.blend` | 1.563 × 0.642 × 1.44 | 23,664 | 1.31 MB | 含上方書架、檯燈、植物；葉子減面，169,858 → 23,664 |
| `kpop_chair.glb` | `05_Chair.blend` | 0.589 × 0.616 × 0.995 | 8,634 | 0.17 MB | 輪子減面；布料 sheen 移除 |
| `kpop_bed.glb` | `06_Bed_and_Nightstand.blend` | 1.995 × 2.08 × 1.22 | 17,522 | 0.66 MB | 床與床頭櫃一體；葉子減面，143,012 → 17,522；布料 sheen／Bump 移除 |
| `kpop_lamp_table.glb` | `07_Lamp_Side_Table.blend` | 0.588 × 0.588 × 0.816 | 3,422 | 0.13 MB | 燈罩為發光材質 |
| `kpop_rug.glb` | `08_Round_Rug.blend` | 1.7 × 1.7 × 0.042 | 512 | 0.10 MB | 布紋 Bump 移除 |
| `kpop_pouf.glb` | `09_Purple_Pouf.blend` | 0.625 × 0.625 × 0.495 | 33,932 | 1.39 MB | 662 條針織紋路合併成 3 個物件；sheen 移除 |
| `kpop_book_table.glb` | `10_Book_Side_Table.blend` | 0.588 × 0.588 × 0.493 | 1,646 | 0.10 MB | 玻璃桌面改成 35% 透明 |
| `kpop_bts_frame.glb` | `11_bts_Frame.blend` | 0.37 × 0.065 × 0.37 | 702 | 0.07 MB | 掛牆；背板內縮 1 mm，避免和框邊重疊閃爍 |
| `kpop_bts_poster.glb` | `12_bts_Poster.blend` | 0.75 × 0.055 × 0.75 | 702 | 0.14 MB | 掛牆（書桌上方） |
| `kpop_twice_frame.glb` | `15_twice_Frame.blend` | 0.37 × 0.065 × 0.37 | 702 | 0.07 MB | 掛牆；背板內縮 1 mm |
| `kpop_twice_poster.glb` | `16_twice_Poster.blend` | 0.75 × 0.055 × 0.75 | 702 | 0.22 MB | 掛牆（書桌上方） |

## J-pop Room

由 `design2_jpop/total/jpop_room.blend`（Blender 5.0）轉出，2026-12-15，assetVersion 1。

- 每件放在原點（底部中心），正面朝 +Z；擺放位置直接取自組好的場景，見 `assets/models/jpop_room_layout.json`
- 燈光跟著 App 主題：淺色模式是午後（陽光從左牆窗戶進來，燈都沒開），深色模式是晚上（立燈、檯燈、蘑菇燈、蠟燭、燈串、畫燈），見 `src/features/genre-room/rooms/jpopRoomLighting.ts`
- 名稱以 `Glow_` 開頭的材質（燈罩、燈泡、蠟燭火焰、鍵盤螢幕、畫燈）由 App 依主題設定發光強度；名稱以 `__night` 結尾的物件（蠟燭火焰）只在深色模式出現
- `jpop_turntable.glb` 內含動畫 `RecordSpin`（唱片 33⅓ rpm 順時針、無限循環），App 用 AnimationMixer 播放，播放時畫面每秒重畫約 30 次
- 整間約 6.8 萬面，合計 3.0 MB；所有材質都是 three.js 標準材質，玻璃（酒櫃門、蠟燭杯）用半透明
- 海報、專輯封面、地毯用的是真實作品的圖（`design2_jpop/album/`），公開發佈前要換成原創圖案；換圖時改 `design2_jpop/textures/` 再重新匯出

| 檔案 | 來源 | 尺寸 X × Y × Z（m，Blender 方向） | 三角面 | 檔案大小 | 備註 |
|---|---|---|---|---|---|
| `jpop_credenza.glb` | `01_Credenza.blend` | 1.4 × 0.42 × 0.56 | 644 | 0.06 MB | 唱片櫃，含黑膠唱片與書 |
| `jpop_turntable.glb` | `02_Turntable.blend` | 0.46 × 0.36 × 0.131 | 740 | 0.10 MB | 放在唱片櫃上（離地 0.56 m）；唱盤 `Turntable_Record` 有旋轉動畫 |
| `jpop_table_lamp.glb` | `03_Table_Lamp.blend` | 0.26 × 0.26 × 0.3 | 128 | 0.01 MB | 唱片櫃上的檯燈；燈罩 `Glow_TableLamp` |
| `jpop_liquor_cabinet.glb` | `04_Liquor_Cabinet.blend` | 0.95 × 0.4 × 1.14 | 5,180 | 0.29 MB | 梅酒、清酒、拍立得相機、蘑菇燈（`Glow_MushroomLamp`）；玻璃門半透明 |
| `jpop_coffee_table.glb` | `05_Coffee_Table.blend` | 1.67 × 1.23 × 0.594 | 2,988 | 0.13 MB | 茶具、香氛蠟燭、書、乾燥花、兩個坐墊；火焰 `Candle_Flames__night` 只在深色模式出現 |
| `jpop_rug.glb` | `06_Rug.blend` | 2.4 × 0.99 × 0.014 | 12 | 0.04 MB | 圖案為 Prema 毛巾照片 |
| `jpop_beanbag.glb` | `07_Beanbag.blend` | 1.1 × 1.07 × 0.639 | 4,368 | 0.10 MB | |
| `jpop_floor_lamp.glb` | `08_Floor_Lamp.blend` | 0.48 × 0.48 × 1.73 | 1,600 | 0.04 MB | 紙燈罩 `Glow_FloorLamp`；夜晚的主光源 |
| `jpop_tower_speaker.glb` | `09_Tower_Speaker.blend` | 0.345 × 0.358 × 1.21 | 5,564 | 0.18 MB | 含頂上的黃金葛；靠左牆，rotationY = π/2 |
| `jpop_keyboard.glb` | `10_Keyboard.blend` | 1.14 × 0.3 × 0.816 | 374 | 0.04 MB | 含 X 型琴架；螢幕 `Glow_KeyboardScreen`；靠左牆，rotationY = π/2 |
| `jpop_guitar.glb` | `11_Acoustic_Guitar.blend` | 0.503 × 0.493 × 1.24 | 540 | 0.04 MB | 斜靠在右後牆角 |
| `jpop_poster.glb` | `12_Poster.blend` | 0.8 × 0.036 × 1.1 | 14 | 0.03 MB | 掛牆（酒櫃上方） |
| `jpop_gallery_wall.glb` | `13_Album_Gallery_Wall.blend` | 1.9 × 0.11 × 1.27 | 1,024 | 0.65 MB | 專輯牆：7 個相框、層板上 3 張、2 張黑膠、黃銅畫燈（`Glow_PictureLight`） |
| `jpop_album_frame.glb` | `14_Album_Frame.blend` | 0.34 × 0.0855 × 0.339 | 14 | 0.07 MB | 斜靠在唱片櫃上的專輯 |
| `jpop_left_frames.glb` | `15_Album_Frames_Left_Wall.blend` | 0.34 × 0.027 × 0.74 | 28 | 0.04 MB | 左牆鍵盤上方的兩個相框；rotationY = π/2 |
| `jpop_martian_plush.glb` | `Martian_Plush.blend`（隊友） | 0.496 × 0.232 × 0.928 | 30,604 | 0.66 MB | 縮成 0.9 m，靠在懶骨頭上（傾斜 12° 已做進模型）；毛絨（Curves）無法放進 glTF；細分降到 1 級並減面，約 49 萬 → 30,604；程序材質改成單色 |
