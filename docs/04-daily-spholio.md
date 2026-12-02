# Spholio｜DailySpholio

你負責每日選歌、儲存每日歌曲、看歷史紀錄，以及月底產生封面拼貼 Rewind 圖卡。畫面和資料讀寫都放在自己的功能資料夾。

## 1. 我的 Branch 和資料夾

- [feat/daily-spholio](https://github.com/hatrefishhh/spholio/tree/feat/daily-spholio)
- [src/features/daily-spholio/](https://github.com/hatrefishhh/spholio/tree/feat/daily-spholio/src/features/daily-spholio)

## 2. 我要新增或更新哪些檔案？

```text
src/features/daily-spholio/
├── DailySpholioScreen.tsx          # 已有：功能主畫面
├── types.ts                        # 已有：每日歌曲資料格式
├── components/
│   ├── SongSelector.tsx            # 搜尋、選歌
│   ├── DailySongCard.tsx           # 顯示今天的歌曲
│   ├── SongCalendar.tsx            # 歷史歌曲紀錄
│   └── MonthlyRewind.tsx           # 月底封面拼貼圖卡
├── hooks/useDailySpholio.ts         # 日期、選歌與狀態
└── services/daily-song-service.ts  # 儲存、讀取每日歌曲
```

標示「已有」的檔案目前是空白骨架，直接在裡面寫；其他是建議新增的，可依需要增減。`DailySpholioScreen.tsx` 要提供 `export default`，整合者會把它接到 `src/app/daily-spholio.tsx`。

開發功能要求：每日可以選最多三首、可以更換、日期用GMT+8時區。
月度圖卡的Spotify 封面匯出與 IG Story 分享的授權、技術方式需要再自行另外確認。

## 3. 怎麼在電腦開發、用 Expo Go 測試？

第一次：接受 GitHub 協作者邀請，安裝 [GitHub Desktop](https://desktop.github.com/)、Node.js、VS Code，手機安裝與專案 Expo SDK 相容的 Expo Go。

1. GitHub Desktop → **File → Clone repository**，選 `hatrefishhh/spholio`。
2. 在 **Current Branch** 選 `feat/daily-spholio`，用 VS Code 開啟這個專案。已經下載過就不用再 Clone。
3. 在 VS Code 的 Terminal（專案根目錄）執行 `npm ci` 安裝套件。
4. 向整合者拿 Supabase 網址與公開金鑰，在根目錄建立 `.env.local`：

```env
EXPO_PUBLIC_SUPABASE_URL=向整合者取得
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=向整合者取得
```

5. 執行 `npx expo start`，電腦和手機連同一個 Wi-Fi，用 iPhone 掃 QR Code。連不到可試 `npx expo start --tunnel`。改完程式按儲存就可以測試，不用先 Push 或開 PR。

每次開工：先確認自己在 `feat/daily-spholio`，按 **Fetch origin**，有更新再按 **Pull origin**。如果整合者更新了共同框架，先請他協助把最新 `develop` 合併進你的 Branch；不要切到 develop 寫自己的功能。如果有新套件版本，重新執行 `npm ci`。

目前三個功能的路由還是空白、底部導覽只有 Home／Explore，需等整合者完成入口並同步。找不到頁面就通知整合者，不要自行改共用導覽。Expo Go 不支援所需原生模組時，請與整合者討論 development build（專用測試 App）。

## 4. 怎麼把改好的程式上傳？

1. 回到 GitHub Desktop，確認 **Current Branch** 是 `feat/daily-spholio`。
2. 在 **Changes** 看看這次改了哪些檔案，不相關的檔案取消勾選。不要上傳 `.env.local`、私密金鑰、`node_modules/`。
3. 在 **Summary** 寫下本次修改，例如 `新增每日選歌與歌曲紀錄`。
4. 按 **Commit to feat/daily-spholio**（儲存修改版本），再按 **Push origin**（上傳 GitHub）。

平常可以自由 Commit、Push，不用整合者審核。想把成果合併到共同版本才開 PR。程式合併前建議執行 `npx expo lint`（檢查程式寫法）及 `npx tsc --noEmit`（檢查型別）；有錯誤就告訴整合者，不用假裝通過。

## 5. 怎麼發起 PR（Pull Request）？

PR 就是請整合者把你自己分支的修改合併到 `develop`。平常儲存、Commit、Push 都不用開 PR；想讓整合者把這次成果加進共同版本時才需要。

1. 先確認你已經把這次的修改上傳到自己的 Branch。
2. 打開 [你的 PR 專用連結](https://github.com/hatrefishhh/spholio/compare/develop...feat/daily-spholio)。
3. 確認上方的 **base: `develop`** 和 **compare: `feat/daily-spholio`**，不要選成 `main`。
4. 點 **Create pull request**（建立 PR）。
5. 填寫 Title，例如 `新增每日選歌與歌曲紀錄`。Description 簡單寫改了什麼、有哪些檔案，還有沒有已知問題。
6. 再點一次 **Create pull request**，把 PR 網址傳給整合者。

不用自己按 Merge pull request，也不用自己刪掉 Branch。若 PR 還沒合併，後續 Push 到同一 Branch 會自動更新這份 PR，不用重開。如果 GitHub 說沒有差異可比較，先確認是否已 Push 或已經合併過。若有衝突，找整合者處理。

## 6. 哪些東西不能自己改？

`src/app/`（頁面入口）、`src/components/SpholioTabs.tsx`（導覽列）、`src/theme/`、`src/types/`（共用型別）、`lib/supabase.ts`（資料庫連線）、`package.json`、鎖檔、`app.json`、`metro.config.js`、`.gitignore` 都是共用檔案。如果需要改或安裝新套件，先找整合者，別自行大改。新增 Expo 套件先看 `AGENTS.md`，確認 SDK 版本後使用 `npx expo install`。

自己的資料庫讀寫程式放在功能資料夾的 `services/`，使用共用的 Supabase Client。需要新資料表或權限時，先和整合者確認，再把 SQL 放進 `supabase/migrations/`（檔名和套用順序先約定）。不要直接在共用資料庫亂改資料表或刪除其他人的資料。每人用自己的測試帳號。
