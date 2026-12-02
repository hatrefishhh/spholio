# Spholio｜GenreRoom 程式

你負責把建模組員的模型放進 App，讓使用者可以觀看、旋轉、選擇家具、儲存和讀取房間。也負責三個功能共用的音樂 API。

## 1. 我的 Branch 和資料夾

- [feat/genre-room](https://github.com/hatrefishhh/spholio/tree/feat/genre-room)
- [src/features/gerne-room/](https://github.com/hatrefishhh/spholio/tree/feat/genre-room/src/features/gerne-room)：房間程式。
- [src/features/music-api/](https://github.com/hatrefishhh/spholio/tree/feat/genre-room/src/features/music-api)：共用音樂 API。

目前房間資料夾真的叫 `gerne-room`（拼字錯誤），先用現有路徑，等整合者統一改成 `genre-room` 並同步後再使用新名稱，不要自己建立第二個資料夾。

## 2. 我要新增或更新哪些檔案？

```text
src/features/
├── gerne-room/
│   ├── RoomScreen.tsx          # 已有：房間主畫面
│   ├── types.ts                # 已有：房間資料格式
│   ├── components/
│   │   ├── RoomCanvas.tsx      # 3D 場景、旋轉、觸控
│   │   ├── RoomModel.tsx       # 載入房間模型
│   │   ├── FurnitureModel.tsx  # 載入家具
│   │   └── FurnitureSelector.tsx # 家具選單
│   ├── hooks/useRoom.ts         # 房間狀態與操作
│   └── services/room-service.ts # 儲存、讀取房間
└── music-api/
    ├── spotify.ts              # 已有：Spotify 串接
    ├── music-service.ts        # 已有：共用歌曲／專輯搜尋
    └── mock-data.ts            # 已有：測試用假資料
```

標示「已有」的檔案目前是空白骨架，直接在裡面寫；其餘是建議新增的檔名，可依需要增減。主畫面 `RoomScreen.tsx` 要有 `export default`，整合者會把它接到 `src/app/genre-room.tsx`。

建模組的 GLB 在 `assets/models/environment/` 和 `assets/models/furniture/`，等合併並同步後就能直接載入。不要覆蓋或改名，模型比例與節點名稱有問題就找建模組。你自己簡單先建造用來測試功能用的小模型也可以先放在`assets/models/test`(自己建資料夾)。
目前還沒裝 Three.js、React Three Fiber、expo-gl。

`music-service.ts` 給 AlbumClub 和 DailySpholio 一起使用。先約好 MusicItem 格式（來源、ID、類型、歌名／專輯名、藝人、封面、連結），API 還沒好就先回傳同樣格式的 mock data。Spotify 授權、封面使用及聆聽解鎖規則要先確認，私密金鑰不放手機端。

## 3. 怎麼在電腦開發、用 Expo Go 測試？

第一次：接受 GitHub 協作者邀請，安裝 [GitHub Desktop](https://desktop.github.com/)、Node.js、VS Code，手機安裝與專案 Expo SDK 相容的 Expo Go。

1. GitHub Desktop → **File → Clone repository**，選 `hatrefishhh/spholio`。
2. 在 **Current Branch** 選 `feat/genre-room`，用 VS Code 開啟這個專案。已經下載過就不用再 Clone。
3. 在 VS Code 的 Terminal（專案根目錄）執行 `npm ci` 安裝套件。
4. 向整合者拿 Supabase 網址與公開金鑰，在根目錄建立 `.env.local`：

```env
EXPO_PUBLIC_SUPABASE_URL=XXXXXXXXX
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=XXXXXXXXXX
```

5. 執行 `npx expo start`，電腦和手機連同一個 Wi-Fi，用 iPhone 掃 QR Code。連不到可試 `npx expo start --tunnel`。改完程式按儲存就可以測試，不用先 Push 或開 PR。

每次開工：先確認自己在 `feat/genre-room`，按 **Fetch origin**，有更新再按 **Pull origin**。如果整合者更新了共同框架，先請他協助把最新 `develop` 合併進你的 Branch；不要切到 develop 寫自己的功能。如果有新套件版本，重新執行 `npm ci`。

目前三個功能的路由還是空白、底部導覽只有 Home／Explore，需等整合者完成入口並同步。找不到頁面就通知整合者，不要自行改共用導覽。Expo Go 不支援所需原生模組時，請與整合者討論 development build（專用測試 App）。

## 4. 怎麼把改好的程式上傳？

1. 回到 GitHub Desktop，確認 **Current Branch** 是 `feat/genre-room`。
2. 在 **Changes** 看看這次改了哪些檔案，不相關的檔案取消勾選。不要上傳 `.env.local`、私密金鑰、`node_modules/`。
3. 在 **Summary** 寫下本次修改，例如 `新增房間模型載入`。
4. 按 **Commit to feat/genre-room**（儲存修改版本），再按 **Push origin**（上傳 GitHub）。

平常可以自由 Commit、Push，不用整合者審核。想把成果合併到共同版本才開 PR。程式合併前建議執行 `npx expo lint`（檢查程式寫法）及 `npx tsc --noEmit`（檢查型別）；有錯誤就告訴整合者，不用假裝通過。

## 5. 怎麼發起 PR（Pull Request）？

PR 就是請整合者把你自己分支的修改合併到 `develop`。平常儲存、Commit、Push 都不用開 PR；想讓整合者把這次成果加進共同版本時才需要。

1. 先確認你已經把這次的修改上傳到自己的 Branch。
2. 打開 [你的 PR 專用連結](https://github.com/hatrefishhh/spholio/compare/develop...feat/genre-room)。
3. 確認上方的 **base: `develop`** 和 **compare: `feat/genre-room`**，不要選成 `main`。
4. 點 **Create pull request**（建立 PR）。
5. 填寫 Title，例如 `新增房間模型載入`。Description 簡單寫改了什麼、有哪些檔案，還有沒有已知問題。
6. 再點一次 **Create pull request**，把 PR 網址傳給整合者。

不用自己按 Merge pull request，也不用自己刪掉 Branch。若 PR 還沒合併，後續 Push 到同一 Branch 會自動更新這份 PR，不用重開。如果 GitHub 說沒有差異可比較，先確認是否已 Push 或已經合併過。若有衝突，找整合者處理。

## 6. 哪些東西不能自己改？

`src/app/`（頁面入口）、`src/components/SpholioTabs.tsx`（導覽列）、`src/theme/`、`src/types/`（共用型別）、`lib/supabase.ts`（資料庫連線）、`package.json`、鎖檔、`app.json`、`metro.config.js`、`.gitignore` 都是共用檔案。如果需要改或安裝新套件，先跟me講一下我同步到`develop`。  
新增 Expo 套件先看 `AGENTS.md`，確認 SDK 版本後使用 `npx expo install`。

自己的資料庫讀寫程式放在功能資料夾的 `services/`，使用共用的 Supabase Client。需要新資料表或權限時，先和整合者確認，再把 SQL 放進 `supabase/migrations/`（檔名和套用順序先約定）。不要直接在共用資料庫亂改資料表或刪除其他人的資料。每人用自己的測試帳號。音樂 API 的共用介面有變更時也要通知另外兩位程式組員。
