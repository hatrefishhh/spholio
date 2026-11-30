# spholio
1151商管程式設計期末專案
# Spholio：團隊開發與整合建議

整理日期：2026-11-30  
Repo：https://github.com/hatrefishhh/spholio  
專案定位：課程專題、非營利、暫不公開上架。


## 1. 核心方向

產品有三條主線：

1. **3D GenreRoom**：旋轉觀看、點選家具、放置裝飾、更換相框封面；希望依音樂風格與聆聽累積解鎖物品，未來加入房間參觀與播放。
2. **Album Club**：任何人可發起專輯討論，先各自提交心得，至少三天截止後才公開他人心得，降低從眾效應。
3. **DailySpholio**：每天主動選歌分享，月底以單曲/專輯封面為主產生rewind圖卡(類似retro的圖片拼接形式)，未來銜接 IG Story。


## 2. 專案架構

目前使用 Expo SDK 58、React 19、Expo Router 與 Supabase，已有以下分層，可沿用而不必重建：

| 現有位置 | 觀察到的內容 |
|---|---|
| src/app | 路由入口 |
| src/screens | AppScreen、AuthScreen、SocialScreen、FeedHeader、ProfileHeader |
| src/components/social | NoteCard、ThemeButton |
| src/hooks | use-session、use-social、use-social-theme 等 |
| src/services/social.ts | 社群資料服務 |
| src/types/social.ts | 社群型別 |
| src/theme | 社群主題與樣式 |
| lib/supabase.ts | Supabase 連線模組 |

根目錄同時有 package-lock.json 和 yarn.lock。開始平行開發前先統一套件管理器；若選 npm，由一個專門 PR 整理鎖檔，不要各自混用 npm／yarn，或為了修錯自行刪鎖檔、升級全部套件。

依據：[package.json](https://github.com/hatrefishhh/spholio/blob/main/package.json)、[src](https://github.com/hatrefishhh/spholio/tree/main/src)、[repo 根目錄](https://github.com/hatrefishhh/spholio)、[AGENTS.md](https://github.com/hatrefishhh/spholio/blob/main/AGENTS.md)。

### 目前專案大致執行架構

flowchart TD
    A["Expo／React Native App"] --> B["Expo Router：畫面入口"]
    B --> C["AppScreen：判斷登入狀態"]
    C --> D["登入／註冊"]
    C --> E["首頁／個人頁"]
    E --> F["Hooks：管理資料與操作"]
    D --> G["Services：向雲端讀寫"]
    F --> G
    G --> H["Supabase Auth：帳號"]
    G --> I["Postgres：貼文、個人資料、按讚"]
    G --> J["Storage：頭像圖片"]
    I --> K["Realtime：資料變更通知"]
    K -->|"重新取得資料並更新畫面"| F

    
## 3. 即時 3D 技術方面

~~~text
Expo／React Native
├─ 一般畫面：登入、專輯俱樂部、每日歌曲
└─ 房間畫面：React Three Fiber Native
               └─ Three.js＋expo-gl
                    └─ Blender 匯出的 GLB 模型
~~~

React Three Fiber 官方支援 React Native，底層使用 expo-gl 與 expo-asset；React 19 對應 Fiber 9。Expo SDK 58 提供 GLView。

**第一個技術任務：載入小型 GLB 房間，在 iPhone 實體機驗證模型、材質、觸控與效能。** 不要只在電腦網頁或模擬器驗收。

| 功能 | 定義 | 優先級 |
|---|---|---|
| 即時 3D 渲染 | 手機即時繪製，可旋轉、縮放與移動物件 | 第一版核心 |
| 參觀朋友房間 | 載入朋友已儲存的配置，在本機即時渲染 | 後續可先做 |
| 多人即時同步 | 同時進房間，看見彼此角色或操作 | 更後面再做 |

朋友參觀已儲存房間仍然是真正的即時 3D，不必一開始就處理角色移動、多人同步與編輯衝突。
依據：[R3F 官方文件](https://r3f.docs.pmnd.rs/getting-started/installation)、[Expo SDK 58 GLView](https://docs.expo.dev/versions/v58.0.0/sdk/gl-view/)。

## 4. 分工

| 成員 | 主要責任 | 可驗收成果 |
|---|---|---|
| 後端、整合 | Supabase、登入、資料表、權限、音樂資料來源、解鎖規則與共用介面 | 資料服務、SQL migrations、模擬資料、介面規格 |
| 3D 技術 | 載入模型、鏡頭、點選、放置、貼圖替換與效能 | 能操作並儲存的房間 |
| App 功能 | 每日歌曲、Album Club、月度圖卡、導覽整合；指導一般 UI 實作 | 能走完的使用者流程 |
| 建模／美術 | 房間、家具、裝飾、材質、燈光風格、資產優化 | 可在手機即時載入的模型 |

## 5. 美術與程式的資產交付規格

附圖可以當視覺目標，但單張渲染圖無法證明模型適合手機即時運作。先交付：一個房間外殼、一張桌子或床、一個裝飾、一個可換圖片的相框。

| 項目 | 起始約定 |
|---|---|
| 執行格式 | GLB；原始 .blend 另外保存 |
| 比例 | 統一單位，例如 1 單位＝1 公尺 |
| 家具原點 | 底部中心，方便對齊地板 |
| 房間結構 | 外殼與可替換家具分開 |
| 相框 | 框體與圖片平面分開命名 |
| 擺放方式 | 第一版採預定義牆面／地板槽位 |
| 版本 | assetId 固定，另加版本號，避免換檔破壞舊房間 |

效能起始目標：在最弱測試手機上，旋轉與放置約維持 30 FPS，連續操作不明顯卡頓。
面數、貼圖尺寸、材質和燈光數依實機測試調整。烘焙燈光可搭配即時 3D，不必全部採昂貴的動態陰影。先定規格，再製作多種風格裝飾。

## 6. Git 分支與合併

採穩定 main＋短期功能分支。七人課程專題先不必增加複雜的長期 develop／release 分支。

~~~text
main                         隨時可以示範
├─ feat/room-model-loader
├─ feat/room-decoration-slots
├─ feat/album-club-submit
├─ feat/album-club-reveal
├─ feat/daily-song-represent
├─ feat/monthly-card
└─ art/room-basic-assets
~~~
每個分支只做一件可驗收的事情。

固定流程：
1. 從最新 main 開分支。
2. 完成一個小功能；未完成可先開 Draft PR。
3. 給整合的人看過，執行型別檢查和 lint。
4. 合併 main，其他人更新後再繼續。

建議每 1～3 天整合一次。未完成的大功能可先放在暫不顯示的入口後面，不用等整套完成才合併。

repo 文件列出的檢查包含 npx tsc --noEmit、npx expo lint；依賴變更需另檢查 Expo 相容性。本次只整理規劃，未修改 repo，也未執行或宣稱這些檢查通過。

共用的 package.json、鎖檔、導覽、型別與資料表，先溝通再改。避免一個 PR 同時升級依賴、搬全部目錄和新增大功能。資料庫修改放 migration，不要只在網站各改各的。.env.local 由組員另外取得／建立，不提交設定值。

## 7. 目錄與資料介面

新功能逐步採用以下結構；不必一次搬動所有既有程式：

~~~text
src/
  app/                 路由與導覽入口
  features/
    room/              房間渲染、操作、裝飾選單
    album-club/        活動、心得、截止揭露
    daily-song/        每日歌曲、月度圖卡
    music/             搜尋、資料來源、統一格式
  components/ui/       共用按鈕、輸入框、提示
  types/               跨功能共用型別
supabase/
  migrations/          資料表與權限變更
  functions/           必要的伺服器邏輯
docs/
  contracts/           資料格式與介面約定
  assets/              模型交付規格
~~~

三條功能線共用音樂資料，先訂共同格式：

~~~text
MusicItem
- provider
- providerId
- kind：track 或 album
- title
- artistNames
- artworkUrl
- externalUrl

RoomItem
- instanceId
- assetId
- assetVersion
- slotId 或 position／rotation／scale
- 相框對應的 MusicItem
~~~

API 串接尚未完成，其他人先使用同格式的模擬資料做 UI。正式展示須區分示範與真實聆聽資料，讓 UI 先暫時綁定spotify web API/ last.fm API 的原始格式。

## 8. Album Club

**活動建立後至少 72 小時截止；截止前只能讀自己的心得，截止後成員才能讀其他人的心得。**

資料庫保存 closes_at，以伺服器時間判斷讀寫權限，可用 Supabase RLS 控制。

截止前不要透過 API、Realtime 或通知把其他人的內容送到手機。

必測：

- A 看不到 B 尚未揭露的心得。
- 截止後才能查看，原心得在截止公布前都可修改，截止後不能再改。
- 主辦人不能任意縮短期限提前偷看。

參考：[Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)。

## 9. 音樂 API 與分享前置條件

這些限制不妨礙使用模擬資料開發，但會影響正式資料來源與展示承諾。

### 9.1 依曲風／時長解鎖

Spotify 的公開規範限制衍生聆聽分析與遊戲用途。課程、非營利、不上架不代表自動豁免。房間視覺化與獎勵解鎖須依具體用途確認。

Last.fm 不是無條件替代：官方要求研究／學術用途事先聯絡，另有 100 MB Reasonable Usage Cap，不是每位使用者 100 MB。資料授權上限與 Supabase 儲存容量是不同問題。

來源：[Spotify Policy](https://developer.spotify.com/policy)、[Last.fm API 條款](https://www.last.fm/api/tos)、[Last.fm API](https://www.last.fm/api)。

### 9.2 時長準確性

最近播放與 scrobble 次數都不等於精確實聽秒數。歌曲可能中途跳過，不能加總全長就宣稱實際聆聽兩小時。要想替代方法

### 9.3 房間播放

Spotify Web API 播放端點有 Premium 等條件。第一版可先開啟 Spotify 聆聽
- 房內播放，獨立驗證播放方式、裝置行為、帳號條件與授權。

來源：[Spotify Playback API](https://developer.spotify.com/documentation/web-api/reference/start-a-users-playback)。

### 9.4 相框與 IG Story

封面做相框貼圖、月度封面拼圖、圖片匯出、直接開啟 IG Story、附帶歌曲音訊，是不同情境，要分別核對內容規範與整合方式。


來源：[Quota Modes](https://developer.spotify.com/documentation/web-api/concepts/quota-modes)、[2026 年 7 月更新](https://developer.spotify.com/blog/2026-07-23-web-api-quota-updates)。

