# Spholio 團隊協作規範

適用於七人課程專題。產品功能與技術方向見 [README.md](README.md)，Expo 及程式開發規範見 [AGENTS.md](AGENTS.md)。

## 1. 分支與責任

| 分支 | 負責內容 |
|---|---|
| `main` | 穩定展示版本，僅由整合組透過 PR 更新 |
| `develop` | 共同開發、整合測試 |
| `core/integration` | 技術整合與產品／商業分析（兩人） |
| `art/room-environment` | 房間外殼與場景建模 |
| `art/room-furniture` | 家具及裝飾建模 |
| `feat/genre-room` | 房間程式、共用音樂 API |
| `feat/album-club` | 專輯討論、心得、揭露 |
| `feat/daily-spholio` | 每日歌曲、月度圖卡 |

初期工作分支已依模組規劃。工作分支完成並合併後可刪除；後續從最新 develop 建立任務分支，例如 `feat/12-room-item-selection`、`fix/album-club-rls`、`docs/product-research`。不要直接 push 至 main 或 develop；不要在共用分支 force push。共用後端不另設長期分支。

## 2. 開發環境與初次設定

安裝 Git、Node.js（符合專案 Expo SDK 要求）、VS Code；建模者另安裝 Blender，手機端準備 Expo Go。建議團隊統一 npm（repo 目前同時有 npm 與 Yarn 鎖檔，待整合組確認後統一，不自行刪除或混用）。

```bash
git clone https://github.com/hatrefishhh/spholio.git
cd spholio
git fetch origin
git switch feat/album-club
npm ci
npx expo start
```

將 `feat/album-club` 換成自己的分支。若尚無本地分支，可用 `git switch --track origin/feat/album-club`。環境變數由整合組提供，依 `lib/supabase.ts` 所需欄位建立 `.env.local`。不要提交真實憑證；`EXPO_PUBLIC_` 變數會進入客戶端，禁止放入私密金鑰。Expo Go 僅支援其內建原生模組，必要時使用 development build。

建模／商業組員如只交付資產或文件，不必安裝全部程式依賴。

## 3. 每次開始與結束工作

開始前確保工作區乾淨（`git status`），切至自己的分支，同步遠端同名分支，再合併 develop：

```bash
git switch feat/album-club
git pull --ff-only
git fetch origin
git merge origin/develop
```

有衝突先和檔案負責人討論，不要直接覆蓋他人的成果。尚未完成的變更先 commit 或 stash，再切分支。

完成一個可驗收任務：

```bash
git status
git add src/features/album-club/
git diff --cached
git commit -m "feat(album-club): add review submission"
git push -u origin feat/album-club
```

依實際變更調整 git add 路徑；如包含 migration、文件或測試也要一併提交。提交前確認沒有 `.env.local`、`node_modules`、快取、無關檔案或金鑰。

## 4. Commit 與 Pull Request

Commit 格式建議為 `type(scope): description`，例如 `feat(room): load GLB`、`fix(album-club): prevent early reveal`、`art(room): add basic sofa`、`docs(product): update user flow`、`chore(core): update navigation`。

在 GitHub 建立 PR：base = develop，compare = 自己的工作分支。未完成可先開 Draft PR；每 1～3 天整合可驗收成果，不要等到期末一次合併。

PR 描述至少包含：

- 對應 Issue（例如 `Closes #12`；若 PR 目標不是預設分支，Issue 可能需在發版後手動關閉）。
- 完成項目、主要變更及共用檔案影響。
- 測試方式、實際結果及畫面／模型預覽（如適用）。
- 是否涉及套件、環境變數、migration 或 API 限制。
- 尚未完成或需要協助的事項。

程式 PR 由整合者審核，需求與流程可由產品組員驗收。審核前執行：

```bash
npx tsc --noEmit
npx expo lint
```

套件變更另執行 `npx expo-doctor`，新增 Expo／React Native 套件依 AGENTS.md 先確認 SDK 版本，使用 `npx expo install`。沒有實際執行的檢查不得標註通過；若純文件或美術 PR 無法跑程式檢查，由整合組代測或說明不適用。

短期工作分支建議 Squash and merge，合併後刪除並從最新 develop 開下一任務。若初期工作分支持續使用，改用 Merge commit 保留共同歷史並同步 develop，避免重複提交。develop 發版到 main 使用 Merge commit，確認實機測試通過。若 main 有修正，將變更同步回 develop。

## 5. 檔案與資料庫管理

| 路徑 | 主要維護者 |
|---|---|
| `assets/models/environment/` | 場景建模 |
| `assets/models/furniture/` | 家具建模 |
| `src/features/genre-room/`（目前為 `gerne-room/`） | 房間程式 |
| `src/features/music-api/` | 房間程式與技術整合者 |
| `src/features/album-club/` | AlbumClub |
| `src/features/daily-spholio/` | DailySpholio |
| `docs/product/` | 商業分析組員 |
| `src/app/`、共用導覽／主題／型別、`lib/supabase.ts` | 技術整合者 |
| `supabase/migrations/` | 各功能負責人提出、技術整合者審核 |

修改 `package.json`、鎖檔、`metro.config.js`、`app.json`、共用路由、登入或共用型別之前先通知整合組。`src/app/` 只放路由；功能邏輯放 `features/`。

各功能服務透過同一 Supabase Client 存取資料。資料表、權限、RLS 以具名 SQL migration 保存；不可只在遠端 Dashboard 修改而不留紀錄。共用 migration 由整合組安排套用順序；不要修改已套用的 migration，應新增修正 migration。正式資料庫禁止自行執行破壞性變更。

AlbumClub 截止前他人心得不得傳到客戶端；以伺服器時間與 RLS 控制，至少驗證兩個使用者。Spotify／Last.fm 的資料來源及授權需先驗證；UI 使用統一 MusicItem 與 mock data，不綁定原始 API 格式。

## 6. 3D 資產交付

- 先交付房間外殼和可替換圖片的相框，與程式組驗證 iPhone GLB 渲染、材質、觸控與效能。
- 房間與家具分開 GLB，1 單位 = 1 公尺，家具原點為底部中心；相框框體與圖片平面分開命名。
- 檔名採英文小寫 snake_case，固定 assetId 並記錄版本、尺寸、貼圖及必要的使用說明。
- Blender 原始檔可放共用雲端資料夾，repo 保存 App 實際使用的 GLB 與資產清單；大型檔案先與整合組確認是否使用 Git LFS。
- 避免兩人同時修改同一個二進位檔，不提交無關素材或無授權資源。

## 7. 進度與驗收

用 GitHub Issues 記錄任務、負責人、期限與驗收標準；GitHub Projects 可追蹤 Todo、In progress、Review、Done。受阻時立即在 Issue 說明依賴或錯誤，通知相關負責人。產品組員維護需求、競品與使用流程，技術整合者處理框架、PR 及實機整合。

第一階段先統一共用資料介面與模型規格，並驗證小型 GLB 在 iPhone 可用。第二階段完成三大功能最小流程。第三階段再加入進階功能與月度圖卡。最終在 develop 完整測試後才合併 main。

建議由 repo 管理者設定 main/develop 的 PR 審核、禁止 force push／刪除，以及建立 CI 後啟用必要檢查；這些設定並非本文建立即自動生效。
