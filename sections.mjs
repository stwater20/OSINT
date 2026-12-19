import { practice } from "./practice.mjs";
import { reviewForm } from "./assistant.mjs";
import icon from "./icons.js";
const lessons = [
  [
    "把傳言變成問題",
    "有人說「這座橋昨天才通車」。先把「昨天」換成貼文當地日期，把「通車」拆成行人開放和汽車開放。這兩件事可能相隔數月。",
    "各寫一項能支持和推翻主張的證據，例如交通局的啟用公告與更早的公車時刻表。",
  ],
  [
    "設定蒐集界線",
    "調查公共工程時，工程編號和施工日期就能辨識標案。照片裡路人的姓名、車牌和住址與問題無關，應在分享前遮蔽。",
    "替每個欄位寫下保留理由。移除無關個資，遵守網站條款與授權，遇到存取限制就停止。",
  ],
  [
    "從原句找回原文",
    "把轉載內少見的片語加上雙引號搜尋。先試完整橋名，再換舊稱、地方語言或縮寫，記錄每輪用詞。",
    "對照兩篇新聞，分別標出記者的觀察與引用的新聞稿。相同引文只算一條來源。",
  ],
  [
    "重建網頁歷史",
    "在 Wayback Machine 對照相鄰快照。如果六月還寫「規劃中」，九月已改為「完工」，只能把網頁更動範圍縮到兩次快照之間。",
    "保存兩個快照網址，檢查圖片是否也來自同一時間。缺少快照的日期請留白。",
  ],
  [
    "檢查舊照新用",
    "先用可公開影像做全圖比對，再裁出橋墩等固定特徵重查。找到較早版本後，檢查圖說是否描述同一場事件。",
    "寫下最早能證明影像已經存在的時間，另外標記拍攝日期是否仍未知。",
  ],
  [
    "用地圖排除候選點",
    "先找河道轉折和橋梁走向，再以岸邊固定建物交叉比對。季節植被和施工圍籬容易改變，辨識力較低。",
    "列出兩個候選公共景點，為每個地點找一個可能推翻它的地形特徵。",
  ],
  [
    "把時區放上時間線",
    "原始紀錄 03 月 02 日 00:30 UTC+8 換算為 03 月 01 日 16:30 UTC。日期不同的兩筆紀錄可能描述同一刻。",
    "保留原始時間、時區與換算值。沒有時區的截圖單獨列出，避免猜測。",
  ],
  [
    "核對公司與標案",
    "公司簡稱可能重複。先用同一司法管轄區的登記編號確認法人，再用公告案號連回得標文件。",
    "把預算、決標金額和後續變更分欄。先確認幣別與含稅方式再做比較。",
  ],
  [
    "從數字回推分母",
    "事件從 2 件增加到 4 件，件數翻倍。同期樣本若從 100 增加到 400，比例反而從 2% 降到 1%。",
    "在筆記同時寫下原始數量、分母與期間，檢查分類標準是否有變。",
  ],
  [
    "追查社群轉載鏈",
    "遇到多篇同樣的說法，逐篇記下引用連結、發文時間與引用句。若都回到同一則聲明，來源彼此相依。",
    "在工作臺加入三筆證據，將兩篇轉載都連到原始聲明。找出尚缺的獨立證據。",
  ],
  [
    "辨別合成內容",
    "嘴型偏移也可能來自壓縮與配音。先查發布機構是否有完整影片，逐段核對剪接點與前後問答。",
    "比對兩份逐字稿，圈出被省略的否定詞。若找不到原片，把真實性列為待查。",
  ],
  [
    "認識情資可信度",
    "公告能證明機關說了什麼。要確認實際執行，還需要驗收紀錄或其他獨立觀察。不同主張需要不同證據。",
    "為同一來源寫出一項可支持與一項無法支持的說法，並列出可能的反證。",
  ],
  [
    "用 AI 協助複核",
    "先為資料編號，再要求模型逐句引用。模型可能編造看似合理的引文，即使列出編號也要回到原文核對。",
    "用 AI 查證頁比較一份公告和轉載。移除公告後再試一次，檢查它是否仍把轉載當成已確認事實。",
  ],
  [
    "寫一份可複查的報告",
    "先列結論及信心程度，再給出時間範圍、來源與反例。明確交代何種新增證據會讓你改變結論。",
    "在分析工作臺依日期整理證據，匯出 Markdown，請另一人只靠報告重走一次。",
  ],
  [
    "從 OSINT 到 CTI",
    "將公開資安通報的發布者、來源網址、版本和觀察時間保留在報告。轉入 MISP 或 OpenCTI 前，確認分享範圍與再利用權限。",
    "同一段通報若由兩家媒體引用，保留引用關係。檢查匯入後是否錯把它們算作兩起事件。",
  ],
];
const puzzles = [
  [
    "消失的開幕日",
    "舊展館網頁在 4 月 8 日快照仍顯示籌備中，4 月 15 日快照已顯示開放。能確定什麼？",
    "4 月 15 日正式開幕|4 月 15 日網頁已寫開放|4 月 8 日尚未完工",
    1,
    "想想快照保存的是什麼。",
    "網頁狀態有紀錄，實際開幕日仍須查館方紀錄。",
  ],
  [
    "跨日的鐘聲",
    "甲記錄為 6 月 8 日 01:20 UTC+8。乙記錄為 6 月 7 日 17:35 UTC。哪個先發生？",
    "甲早 15 分鐘|乙早 15 分鐘|同一時間",
    0,
    "把甲的時間減去八小時。",
    "甲換算後為 6 月 7 日 17:20 UTC，比乙早 15 分鐘。",
  ],
  [
    "三篇頭條",
    "甲乙都逐字引用同一份新聞稿。丙只轉述乙。共有幾個可追溯的原始消息來源？",
    "3 個|2 個|1 個",
    2,
    "沿著每一條引文向上找。",
    "三條路徑都以同一份新聞稿為起點。",
  ],
  [
    "橋的另一端",
    "照片中河流向東，燈塔在下游右岸。地圖上方為北，應先查哪裡？",
    "北岸|南岸|西側上游",
    1,
    "面朝下游判斷左右。",
    "面向東方時右手邊為南方。",
  ],
  [
    "被放大的成長",
    "去年 200 件中 10 件異常。今年 500 件中 20 件異常。異常比例如何改變？",
    "下降 1 個百分點|上升 1 個百分點|上升一倍",
    0,
    "分別除以當年總件數。",
    "比例從 5% 降到 4%，件數和比例的方向相反。",
  ],
  [
    "相同的商標",
    "同一地區有兩家同名公司。要比對採購公告與登記資料，哪個欄位最有用？",
    "公司簡稱|商標顏色|法人登記編號",
    2,
    "找能穩定識別主體的資料。",
    "在同一登記制度下，編號比名稱和外觀更能區分法人。",
  ],
  [
    "昨天的煙火",
    "貼文稱照片是昨晚首拍。三年前的報紙掃描本已出現完全相同的畫面。能推論什麼？",
    "昨晚沒有煙火|這張照片早已存在|拍攝者是報社記者",
    1,
    "分清事件與配圖。",
    "舊照片可以推翻首拍說法，昨晚是否舉辦活動還要另查。",
  ],
];
export const sections = [
  [
    "learn",
    "用 15 個短練習走過一次調查，從拆解主張到撰寫可複核的報告。",
    lessons
      .map(
        ([n, p, t], i) =>
          `<details class="box" ${i === 0 ? "open" : ""}><summary>${String(i + 1).padStart(2, "0")}　${n}</summary><p>${p}</p><small>動手練習</small>${t}</details>`,
      )
      .join("") +
      '<p><a href="cases.html">進入解謎挑戰 →</a></p><h2 class="tools">時間換算實驗</h2><form class="box" id="zone"><label>事件當地日期與時間<input type="datetime-local" name="stamp" value="2026-03-02T00:30" required></label><label>當時與 UTC 的時差（小時，可填 5.5）<input type="number" name="offset" required min="-12" max="14" step="0.25" value="8"></label><button class="primary">換算 UTC</button><p role="status"></p></form><h2 class="tools">案例與名詞</h2><details class="box"><summary>虛構案例 · 展館真的提前開幕嗎？</summary><p>報紙甲與乙都寫「五月開放」，內文卻連到同一篇新聞稿。館方六月的票務頁寫著「七月一日正式營運」。若把兩家報紙視為兩票，很容易誤判為五月。</p><p>檢查原新聞稿標題可見「五月開放團體預約」。兩組資料描述的是預約和營運，並不矛盾。現階段能確認的是館方公布的營運日。若要證明實際開門，仍需當天的現場紀錄。</p></details><details class="box"><summary>常見名詞 · OSINT、GEOINT、CTI、來源溯源</summary><p>OSINT（開源情報）指針對明確問題，從公開來源蒐集、分析並驗證後得到的情報。GEOINT（地理空間情報）結合位置、地形和影像來判讀事件。CTI（網路威脅情資）將威脅證據轉為防禦決策所需資訊。</p><p>來源溯源（provenance）追查資料最初由誰、在何時、以何種方法產生，以及它經歷過哪些變更與轉載。</p></details>',
  ],
  [
    "cases",
    "每天依本機日期輪替一題，也可以自由選案。以下情境均為虛構。",
    `<a class="labJump" href="#practice">進入模擬調查室 · 4 個多步驟案例</a><div class="top"><h2 id="score"></h2><button id="today">回到今日題</button></div><div id="cases">${puzzles
      .map(
        ([t, q, a, key, h, why], i) =>
          `<section class="box puzzle" data-answer="${key}"><small>CASE 0${i + 1}</small><h2>${t}</h2><p>${q}</p>${a
            .split("|")
            .map((v) => `<button>${v}</button>`)
            .join(
              "",
            )}<details><summary>查看提示</summary>${h}</details><p role="status"></p><div hidden>${why}</div></section>`,
      )
      .join("")}</div>${practice()}`,
  ],
  [
    "desk",
    "將查證問題、圖譜和證據整理成專案。資料只存在這個瀏覽器，請勿輸入敏感資訊。",
    `<div class="projectHeader">
    <div class="rowActions"><h2>調查專案</h2><select aria-label="切換專案" id="projectPick"></select><button id="addProject" class="primary">＋ 建立專案</button><button id="editProject">編輯</button><button id="removeProject">刪除</button></div>
    <p id="projectQuestion"></p><div id="projectMaps"></div><a id="graphStart">${icon("network")} 從知識圖譜探索</a></div>
    <dialog id="projectDialog"><form id="projectForm" class="box"><h2 id="manageTitle"></h2><label>專案名稱<input name="name" maxlength="70" required></label><label>想查證的問題<textarea rows="3" name="question" maxlength="500"></textarea></label><div class="rowActions"><button class="primary">儲存</button><button type="button" id="cancelProject">取消</button></div></form></dialog>
    <div class="grid"><form class="box" id="note"><h2 id="noteTitle">新增紀錄</h2><p id="linkedTool"></p><div class="noteFields"></div><div class="rowActions"><button id="submitNote" class="primary">加入時間線</button><button id="cancelEdit" type="button">取消編輯</button></div></form>
    <section><div class="top"><h2>時間線</h2><button id="export">匯出 Markdown</button></div><p class="deskHint">匯出包含此專案的私人紀錄，分享前請先檢查。</p><details class="box" open><summary>來源關聯圖</summary><div id="graph"></div></details><div id="timeline"></div></section></div>`,
  ],
  [
    "ai",
    "挑選新聞、照片、影音或文件等素材，產生適合 ChatGPT、Claude、Gemini 等工具的查證提問。無須安裝。",
    reviewForm(icon),
  ],
];
