# Spholio｜3D 建模：房間與家具

你們負責 Blender 建模，不需要寫 App 程式。房間和家具分開上傳，這樣之後程式組才方便載入，也不會互相蓋掉檔案。

## 1. 我要去哪裡上傳？

| 誰 | 點這裡進入自己的 Branch | 檔案放在哪裡 |
|---|---|---|
| 房間建模 | [art/room-environment](https://github.com/hatrefishhh/spholio/tree/art/room-environment) | `assets/models/environment/` |
| 家具建模 | [art/room-furniture](https://github.com/hatrefishhh/spholio/tree/art/room-furniture) | `assets/models/furniture/` |

不要直接把模型丟進 `assets/` 或 `main`！

## 2. 我要新增或更新哪些檔案？

```text
assets/models/
├── environment/             # 房間建模者
│   ├── room_basic.glb        # 房間外殼、地板、牆壁
│   └── README.md            # 房間模型清單
└── furniture/               # 家具建模者
    ├── sofa.glb
    ├── desk.glb
    ├── picture_frame.glb
    ├── record_player.glb
    └── README.md            # 家具模型清單
```

這些是範例檔名，不是一定要做的所有模型。新增家具或房間就放進自己的資料夾；修改原本的模型時，更新對應 GLB，不要隨意改名。若模型尺寸、原點、節點名稱或用途有改，先通知程式組，再更新自己的 README，簡單記錄檔名、版本、尺寸及變更內容。

- Blender 的 `.blend` 原始檔放共用雲端資料夾，App 使用的 `.glb` 放 GitHub。
> 資料夾連結：https://drive.google.com/drive/u/1/folders/1XfoDvYir1AMTBoiNY6mTblpsJJaKRNh6
- 房間外殼與可移動家具分開輸出。比例先統一為 1 單位 = 1 公尺，家具原點放底部中心。
- 相框的框體和可以換圖片的平面分開命名（例如 `frame_body`、`frame_image`）。
- 檔名用英文小寫加底線，不加空格；貼圖盡量包進 GLB。需要獨立貼圖時放自己的 `textures/`，先與程式組確認。
- 模型先在 Blender 重新匯入看看；手機顯示由程式組協助。若檔案太大無法上傳，找 @hatrefish，不要自行改 Git 設定。

## 3. 怎麼上傳？（直接用 GitHub 網頁）

1. 接受 GitHub 協作者邀請，點第 1 節自己的 Branch 連結。
2. 確認左上方顯示`art/model`，而不是 `main` 或 `develop`。
3. 點進 `assets/models/environment/` 或 `assets/models/furniture/`。
4. 點 **Add file → Upload files**，把 GLB 拖進去。要更新原有檔案，使用同一路徑與檔名；README 可點鉛筆編輯。
5. 填寫簡短說明，例如 `Add sofa model`，選 **Commit directly to** 自己的分支，按 **Commit changes**。
6. 回到資料夾確認檔案已經上傳。平常上傳不需要 PR，也不用等整合者同意。

## 4. 不要改什麼？

只修改自己負責的模型資料夾，不修改其他檔案。
## 5. 怎麼發起 PR（Pull Request）？

PR 就是請整合者把你自己的分支合併到 `develop`。平常上傳模型不用 PR，想把這次更新加入共同版本時（例如：要給蔡定倫你們做的模型的最新進度時）才需要。

| 誰 | 點這個連結發起 PR | base（合併到哪裡） | compare（自己的分支） |
|---|---|---|---|
| 房間建模 | [建立房間 PR](https://github.com/hatrefishhh/spholio/compare/develop...art/room-environment) | `develop` | `art/room-environment` |
| 家具建模 | [建立家具 PR](https://github.com/hatrefishhh/spholio/compare/develop...art/room-furniture) | `develop` | `art/room-furniture` |

1. 先確定檔案已上傳到自己的 Branch，再點上表對應的 PR 連結。
2. 確認上方 base 和 compare 與表格一致，不要選 `main`。
3. 點 **Create pull request**。
4. 填 Title 跟 Description 
5. 再按 **Create pull request**，將 PR 網址傳給整合者。


