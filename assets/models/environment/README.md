# 房間外殼模型清單（Rock Room）

由隊友的 Blender 原檔（Google Drive `design1_band/`）轉出，2026-12-11，assetVersion 1。

- 格式：GLB（glTF 2.0），+Y 朝上，1 單位 = 1 公尺，原點在房間中心、地板表面（y = 0）
- 未使用 Draco／Meshopt 壓縮，Expo Go 可直接載入
- 相機、攝影用燈光不在 GLB 內；房間裡的擺放位置見 `assets/models/rock_room_layout.json`
- 原始 .blend 仍保存在共用雲端資料夾，修改模型後請重新匯出並更新本表

| 檔案 | 來源 | 尺寸 X × Y × Z（m，Blender 方向） | 三角面 | 檔案大小 | 備註 |
|---|---|---|---|---|---|
| `rock_room_base.glb` | `Rock_Room_Base.blend` | 4.0 × 4.0 × 2.95 | 30,048 | 0.95 MB | 牆面磁磚與木地板原本的 Noise 紋理改成單色（glTF 不支援程序材質）；280 個物件依材質合併成 17 個 |

## K-pop Room

由隊友的 Blender 原檔（Google Drive `design3_kpop/`）轉出，2026-12-13，assetVersion 1。房間裡的擺放位置見 `assets/models/kpop_room_layout.json`。

| 檔案 | 來源 | 尺寸 X × Y × Z（m，Blender 方向） | 三角面 | 檔案大小 | 備註 |
|---|---|---|---|---|---|
| `kpop_room_base.glb` | `17_Wall.blend`、`14_Floor.blend`、`13_Door.blend` | 4.395 × 3.965 × 2.798 | 3,692 | 0.22 MB | 牆、地板、門合成一個檔；門照設計圖放在後牆右側，貼在牆面上（牆沒有開洞）；地板布紋 Bump 移除；144 個物件依材質合併成 11 個 |

## J-pop Room

由 `design2_jpop/total/jpop_room.blend` 轉出，2026-12-15，assetVersion 1。房間裡的擺放位置見 `assets/models/jpop_room_layout.json`。

| 檔案 | 來源 | 尺寸 X × Y × Z（m，Blender 方向） | 三角面 | 檔案大小 | 備註 |
|---|---|---|---|---|---|
| `jpop_room_base.glb` | `room/16_Floor`～`19_String_Lights.blend` | 4.13 × 4.12 × 2.87 | 14,110 | 0.52 MB | 地板、兩面牆、踢腳板、左牆窗戶（窗框、窗簾、窗台小盆栽）、兩條燈串；窗外天空有午後與夜晚兩片（`Window_Sky__day`／`Window_Sky__night`），App 依淺色／深色模式只顯示一片 |
