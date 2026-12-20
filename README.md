# OSINT Lab 開源情報實驗室

[English](https://osint.sectools.tw/en/) · [全球情報](https://osint.sectools.tw/) · [台灣公開資料](https://osint.sectools.tw/taiwan.html) · [數據圖表](https://osint.sectools.tw/charts.html) · [查詢教學](https://osint.sectools.tw/learn.html) · [每日挑戰](https://osint.sectools.tw/cases.html) · [查證筆記](https://osint.sectools.tw/desk.html) · [問 AI](https://osint.sectools.tw/ai.html) · [小額贊助](https://sectools.tw/support)

繁體中文與英文的公開來源調查練習站。同一瀏覽器的兩種語言共用筆記和收藏。全球情報與台灣公開資料共用一套資源索引。按 / 聚焦搜尋框，輸入關鍵字可跨區搜尋。點名稱或「怎麼查」看步驟，「開網站」會在新分頁打開原始來源。不同來源之間的連線表示可一起查證的問題，仍需使用者逐項核對。每日挑戰依裝置日期從七題中輪替。收藏、答題進度、專案和筆記由瀏覽器 localStorage 保存，清除網站資料後無法復原。工作臺可匯出 Markdown。

AI 查證頁提供 8 種情境、5 個模型的提問範例和官方指南。內容只在頁內組合，按下複製後自行貼到所選服務。請勿輸入敏感資料，輸出應回到原始來源複核。

## 英文版

英文素材在 `i18n/`。工具、主題和搜尋詞依 ID 或 slug 對應，教學步驟依 guides.mjs 的順序排列。台灣資料的英文說明保留原網站欄位名稱。修改來源後請重新建置，避免直接修改 `en/` 的輸出檔。安裝 Playwright 與 Chromium 後用 `node scripts/check-english.cjs` 檢查雙語切換、搜尋和互動功能。

## 授權範圍

- **原創程式碼**採 [MIT License](LICENSE)，包括搜尋、知識圖譜、介面樣式、建置與維護腳本。可修改、散布和商用，請保留著作權及授權聲明。
- **原創內容與視覺素材**保留權利，包括繁中說明、查證案例、題庫、工具目錄的原創選編、插畫、標誌與分享圖。MIT 僅涵蓋程式碼，嵌在程式或產生的 HTML 中的文字內容與素材仍依各自授權。這不限制事實、單一網址或依法允許的使用，也不授予品牌或商標權。
- **第三方資料**沿用原始條款。OSINT Framework 部分保留 [Justin Nordine 的 MIT 聲明](FRAMEWORK-LICENSE.txt)，外部網站及政府資料依原提供者條款使用。

- PDF.js 5.4.624 與 exifr 7.1.3 以原始套件的瀏覽器版本存放於 `vendor/`，授權見 [Apache 2.0](vendor/pdfjs-LICENSE.txt) 與 [MIT](vendor/exifr-LICENSE.txt)。

## 探索公開來源

- [分類樹](https://osint.sectools.tw/#view=tree) 可沿著分類、子題和工具逐層展開。瀏覽方式和使用條件標示參考 [OSINT Framework](https://osintframework.com/)，本站獨立編寫繁中用途、操作提示與來源配對。
- [衛星搜尋](https://osint.sectools.tw/#q=衛星) 可再用空白加入第二個關鍵字，例如「衛星 雲量」。使用方式標記說明這筆查詢的主要操作，服務的額度、下載和註冊要求以原站為準。
- [查證路線](https://osint.sectools.tw/#view=guide) 提供練習題、操作順序與判讀限制。開啟來源後按返回，可繼續閱讀下一步。
- 查詢和工具代碼存放在網址片段，複製連結可分享目前查詢或單筆說明。分享前請檢查關鍵字有無敏感資訊。

## 用問句搜尋

搜尋可用「這張照片哪裡來的」、「我家附近會不會淹水」或「公司有沒有違反勞基法」。瀏覽器先比對本站編寫的用語，再搜尋資源內容。搜尋只在本站目錄找工具，實際紀錄需到原網站查詢。

[照片來源](https://osint.sectools.tw/topics/reverse-image-search.html)、[歷史衛星影像](https://osint.sectools.tw/topics/satellite-history.html)和[公司登記與勞動裁罰](https://osint.sectools.tw/topics/taiwan-company.html)都有獨立的查詢指南。

## 本機維護

- questions.txt 每行為子題、網址短名、問句、回答、例子、常見說法與優先來源 ID。questions.mjs 針對較具體的需求設定來源順序。建置會產生 topics/ 內的靜態頁、結構化資料、目錄連結與 sitemap.xml。
- sky.svg 是首頁和內頁共用的插畫圖層。建置會將它放進各頁並調整背景圖片路徑，動態樣式與暫停狀態由 style.css 和 app.js 控制。


- resources.txt（全球）和 taiwan.txt（台灣）每個子題以 # 開頭，依序為分類編號、子題名稱、搜尋別名，以 | 分隔。接著每行一筆資源，依序為唯一 ID、名稱、網址（省略 https://）、用途、操作與限制、關鍵字、使用方式、圖譜短名和圖示。
- links.txt 每行填兩個 ID 和交叉查核理由，用空白分隔。每筆至少配對兩個不同來源。guides.mjs 以 ID 引用各路線中的步驟。建置時檢查重複來源、配對與路線引用，並檢查圖譜節點數量。
- sections.mjs 包含手冊、題庫及互動頁面，app.js 負責互動。
- 使用 `node build.mjs` 重新產生中英文靜態 HTML、robots.txt 和 sitemap.xml。以 `python3 -m http.server 8080 --bind 127.0.0.1` 預覽。原始碼及輸出一併提交，GitHub Pages 從 main 根目錄部署。

- catalog.mjs 定義分類與輸入驗證。explore.js 管理搜尋、書籤和互動圖譜，icons.js 提供圖示。
- assets/tide.webp 是為本站生成的原創情境插畫。導覽列的暫停按鈕可以切換動效，初次造訪會採用裝置的減少動態偏好。
- 舊的 data.sectools.tw 只用於轉址。有本機收藏時，使用者可選擇透過網址片段帶入對應的公開站點，匯入後移除片段。兩份目錄與所有網站功能均在本專案維護。

## OSINT Framework 分類

[分類總覽](https://osint.sectools.tw/framework.html) 依照 [OSINT Framework](https://osintframework.com/) 的 33 個主類別建立中英文索引。2026-12-19 整理時，原站共有 1,171 筆連結紀錄及 1,111 個不重複網址。本站保留原站的分類分支與數量供比較，另行挑選適合公開查證的網址。包含帳密攻擊、入侵偵察與惡意程式規避等用途的工具不提供操作入口，相關分類以安全檢查、事件通報和公開研究為主。

本站收錄 870 個網址，其中全球 745 個、台灣 125 個。按網址對照原站後，有 423 個工具出現在原站 147 條分類路徑，其餘 447 個為本站補充。相同網址在不同分支會分別呈現，搜尋清單只列一次。來源可能需要帳號、付費或受地區限制。連線結果代表檢查當下的情況。「已核對來源」表示自動請求可能受阻，但可從原站頁面或搜尋結果核對用途。受限項目另見 access-notes.txt 的替代查證方式。原 96 筆複核紀錄列在 link-review.csv。

- framework-tree.json 保存原站分類名稱和各分支條目數。上游為 [lockfale/OSINT-Framework](https://github.com/lockfale/OSINT-Framework)，授權見 [FRAMEWORK-LICENSE.txt](FRAMEWORK-LICENSE.txt)。
- framework.txt 每列依原站順序填入網址短名、繁中主題、主圖分類編號、問句、查核提醒、搜尋用語、延伸查詢 ID。
- framework-sources.txt 每列為主題序號、固定 ID、名稱、網址、用途、使用條件、原站分支、連線檢查結果。原站分支欄位記錄編輯時的分類，實際歸屬依 framework-meta.json 的網址比對結果。更動請保留原有 ID，並重新驗證外部連結。
- [原站分類樹](https://osint.sectools.tw/#view=framework) 可依原站選錄路徑開啟圖譜。圖譜上方的路徑可回到指定層級，複製網址也會保存目前的分支和頁碼。聚焦圖譜按鈕時，使用 +、-、0 縮放或重設，左右鍵翻頁。
- 主目錄保留 238 組人工配對，延伸推薦會優先選取同一原站分支的工具。分支或主題相同不代表資料彼此獨立。
- framework-meta.json 保留已選錄網址的原站分支、用途、輸入輸出和使用條件。從[固定版本](https://github.com/lockfale/OSINT-Framework/blob/08720d5b594cb7513d7ec81f8e70c400375a85fc/public/arf.json)取得 arf.json 後，執行 `python3 scripts/import-framework.py /path/to/arf.json` 和 `node build.mjs` 重建。更新版本時需複核來源與分類樹，再更新雜湊和授權頁所列版本。
- [資料來源與授權](https://osint.sectools.tw/license.html) 保留 Justin Nordine 的 MIT 聲明和全文。外部服務另有各自條款。

## 圖譜和靜態索引

互動圖譜的 walk 記錄每一步的工具與上一個節點，at 指向當前位置。回到先前節點可沿其他關聯分支，網址片段能還原分支。藍色實線標示目前路徑，灰色實線保留其他分支，虛線表示還未加入的建議。「加入工具」能跨類別搜尋，手動連線標成「自行加入」。每一站都能點回去繼續探索。選取非起點的工具後可移除該分支和它的子節點，不影響已儲存的版本。

「我的圖譜」將命名的圖譜保存在目前瀏覽器。用「分享」複製連結或下載 Markdown 筆記，可保留節點、分支與目前位置。分享按鈕產生的網址會排除搜尋字詞、篩選條件與自訂圖名，直接複製瀏覽器網址仍可能包含搜尋內容。

tools/ 依穩定 ID 產生工具頁，guides/ 依查證路線產生步驟頁。以 `node build.mjs` 建置，接著執行 `python3 scripts/check-site.py` 檢查 sitemap、canonical、內部連結和結構化資料。網址片段只保存互動狀態，不加入 sitemap。

已安裝 Playwright 與 Chromium 的環境可執行 `node scripts/check-graph.cjs`，檢查圖譜在不同寬度的排列、儲存、匯出與移除分支。執行 `node scripts/check-taiwan.cjs` 檢查台灣搜尋、教學、圖示與外部搜尋。

## 專案與線索

在圖譜點選目前節點或「記錄」，選擇專案並填寫證據、註解或待查問題。記錄會連回當下圖譜，另可只存圖譜。[查證筆記](https://osint.sectools.tw/desk.html) 可建立不同專案、回到節點、編輯紀錄、追蹤引用及匯出報告。舊版筆記歸入「未分類筆記」。專案只存在本機瀏覽器，清除網站資料會失去紀錄。工作臺匯出包含專案私密內容，請自行檢視後再分享。圖譜的分享按鈕只保留公開工具路徑。

## 搜尋與教學

- 搜尋在瀏覽器內比對問題與用途，questions.mjs 中的 everyday 配對主題和意圖。沒找到結果時提供接近的子題。只有使用者主動點選外部搜尋才會將關鍵字帶到 Google，台灣資料另提供限 gov.tw 查詢。
- 台灣資料提供 32 個查詢主題與 14 條查證路線，可勾選已核對的步驟，或把整條路線展開到知識圖譜。進度只存於本機。
- 各工具頁可比較同類來源。費用和帳號依本站目錄及 Framework 資訊彙整，無標記代表未確認。難度為操作門檻估計，考量安裝、登入、資料處理與技術需求。比較對象優先採用已知替代入口，再依主題、原始分支與查證用途推薦。提供相近用途的工具範圍未必相同。
- [模擬調查室](https://osint.sectools.tw/cases.html#practice) 包含四個三步驟案例，題目及解釋在 practice.mjs。使用者可重做各案。執行 `node scripts/check-workspace.cjs` 驗證問句、比較、證據、專案、案例和提案預覽，需要 Playwright 和 Chromium。

## 目錄維護

[推薦工具與回報](https://osint.sectools.tw/contribute.html) 先在本機檢查重複網址，再讓提案人確認是否公開提交 GitHub Issue。維護者仍需核對原始來源、用途及授權後再收錄。

[每週檢查](https://github.com/stwater20/OSINT/actions/workflows/link-health.yml) 在每週日 21:23 UTC 排程，也能手動執行。檢查公開目錄網址，產生 link-health.csv 供複核，保留 30 天。也可在本機執行 `python3 scripts/check-links.py`。遇到 404 或 410 以 GET 再確認。拒絕存取、暫時故障和連線未確認各自分類。HTTP 成功回應無法證明內容正確，檢查結果不會自動改寫目錄。

## 數據圖表

[人口月報與縣市比較](https://osint.sectools.tw/charts.html) 使用[內政統計月報](https://statis.moi.gov.tw/micst/webMain.aspx?k=menum)的表 1.1、1.2、1.5、1.9。全台各月按戶籍登記計算，縣市可看月底或年底。指標卡顯示最新值和去年同月的差，年齡占比的差用百分點。下載的 CSV 對應選取的期間。

## 統計資料、自動更新與驗證

[數據總覽](https://osint.sectools.tw/charts.html) 和 [English overview](https://osint.sectools.tw/en/charts.html) 的各指標有獨立頁面。`scripts/taiwan.txt` 和 `scripts/world.txt` 定義中英文名稱、單位與時間彙整方式。資料只涵蓋來源實際提供的地區和期間。各指標 JSON 保留來源網址、更新日與觀測值，`datasets/changes.json` 記錄新增與修訂筆數。跨國指標取自世界銀行，台灣發電量與再生能源占比取自 [Our World in Data](https://github.com/owid/energy-data)。圖表註明各項統計的原始提供者。

[自動更新](https://github.com/stwater20/OSINT/actions/workflows/population.yml) 每小時排程檢查台電與水利署，台北時間每日 09:37 另檢查人口、縣市及其他指標。實際時間受 GitHub 排程及上游發布影響。過期或異常來源保留舊值並註記警告。通過完整性、人口加總與頁面驗證後才提交變更並請求 GitHub Pages 重建。各站時間和統計期請以畫面為準。指標下載失敗時可在[更新紀錄](https://osint.sectools.tw/updates.html)查看保留舊值的項目。水情快照超過三小時，瀏覽器會向水利署查詢並逐站比對時間，僅在當頁補上較新的有效讀數，請求不帶憑證或所在頁網址。

完整更新使用 Python 3.12、curl、Node 22。於獨立 Python 環境安裝 `python3 -m pip install xlrd==2.0.2 pypdfium2==5.15.2`，再依序執行以下指令。只改介面可從建置步驟開始。

```sh
python3 -B scripts/population.py
python3 -B scripts/regions.py
python3 -B scripts/indicators.py
python3 -B scripts/feeds.py
python3 scripts/quality.py
node build.mjs
python3 scripts/check-data.py
python3 scripts/check-site.py
python3 -B scripts/test_population.py
```

人口月報支援 `--folder` 指定含 321010.xlsx、321020.xlsx、321050.xlsx、321090.xlsx 的目錄。地圖使用簡化的 g0v 縣市界，離島為示意位置，必要時以 `scripts/boundaries.py` 重建。

安裝 Playwright 與 Chromium 後，以 `python3 -m http.server 8951 --bind 127.0.0.1` 啟動本機網站。另開終端執行 `node scripts/check-lab.cjs`。舊有圖表、閱讀與查證筆記測試為 `scripts/check-charts.cjs`、`scripts/check-reading.cjs` 及 `scripts/check-workspace.cjs`。

[檔案與網頁工具](https://osint.sectools.tw/workbench.html) 在瀏覽器處理檔案。PDF 表格依文字位置推測欄位，匯出前須複核。查詢歷史網頁時才會把輸入的公開網址和日期送到 Internet Archive，版本內文由使用者自行選取。

## 議題與分析工具

從[議題頁](https://osint.sectools.tw/stories.html)選題後，可在[地區概覽](https://osint.sectools.tw/places.html)核對共同統計期、[探索圖表](https://osint.sectools.tw/visuals.html)、[追蹤指標關聯](https://osint.sectools.tw/network.html)，或[更換時間起點](https://osint.sectools.tw/audit.html)。[個人儀表板](https://osint.sectools.tw/dashboard.html)用瀏覽器本機儲存，分享網址含所選指標、地區和時間。資料提醒依上次開啟時的匯入日期比對。開啟外來配置時預設只預覽。

- 台灣彙整資料取自各頁列出的原始發布機關。統計年鑑的表次與欄位定義見 `scripts/yearbook.json`。部分縣市僅提供最近一期。每次匯入保留歷史期別，無法讀取時沿用已驗證的資料。低度用電不等同空屋。
- 國際指標依[世界銀行 WDI](https://databank.worldbank.org/source/world-development-indicators)原表的經濟體及年度提供，授權依[世界銀行資料條款](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets)及個別來源規定。地圖底圖使用 [Natural Earth 公共領域資料](https://www.naturalearthdata.com/about/terms-of-use/)，可用 `python3 -B scripts/atlas.py` 重建。地圖僅供統計示意，未繪出的地區仍可從選單查看。
- 每次完整匯入後、建置前執行 `python3 scripts/quality.py`，按來源網域保留最近 90 個檢查日的成功數和檢查數。同日取最後一次結果。變動提示使用前期變化量的中位數和中位絕對偏差，供人工複核。各指標頁有 JSON 和選取期間的 CSV。[更新紀錄](https://osint.sectools.tw/updates.html)附[中文 RSS](https://osint.sectools.tw/feed.xml)、[英文 RSS](https://osint.sectools.tw/en/feed.xml) 及版本紀錄。
- 網站建置會更新議題、地區頁和多語言資料索引。啟動本機伺服器後執行 `node scripts/check-studio.cjs`，涵蓋兩種語言、四種螢幕寬度、圖表切換、路徑探索、儀表板與 PNG 匯出。

### 政府採購與實價登錄

- [政府採購](https://osint.sectools.tw/stories/procurement.html) 使用工程會 2012 年起的各年度執行報告。統計附表按採購性質、公開與否做縱橫加總檢查。各年連結、附表頁碼與原表數字保留在 datasets/procurement.json。個案查詢只在使用者提交搜尋詞後連線到 OpenFun，與年度報告分開。
- [實價登錄](https://osint.sectools.tw/stories/transactions.html) 取自內政部 110S3 起的完整季檔。先查季檔清單，每天重算最新一季、補齊新檔。日期及因欄數不符排除的筆數記在 datasets/deeds.json。a、b、c 依序是買賣、預售、租賃。只保留彙整結果，不存地址、案號或原始壓縮檔。中位數限 10 筆以上。季檔不等同曆季，與其他指標對照前應先核對涵蓋日期。
- 每天台北時間 09:37 檢查全部來源，13:37、19:37、23:37 針對當天仍失敗的房市、交通、政府採購及實價登錄來源重試。可在 GitHub Actions 勾選 check_records 或執行 `python3 -B scripts/retry_records.py --all` 單獨複查。補查只移除當天實際通過的失敗項目。完成後執行 quality.py、建置和資料及站點檢查。
