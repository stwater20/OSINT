import {lessons as enlessons, puzzles as enpuzzles} from "./i18n/course.mjs";
import { practice } from "./practice.mjs";
import { reviewForm } from "./assistant.mjs";
import icon from "./icons.js";
const lessons = [
  [
    "先弄清楚你要查哪一句話",
    "有人說「這座橋昨天才通車」。先把「昨天」換成貼文當地日期，把「通車」拆成行人開放和汽車開放。這兩件事可能相隔數月。",
    "找一份交通局的公告，再找一份舊公車時刻表。哪一份能告訴你公車何時開始過橋？",
  ],
  [
    "先想好哪些資料不用收",
    "調查公共工程時，工程編號和施工日期就能辨識標案。照片裡路人的姓名、車牌和住址與問題無關，應在分享前遮蔽。",
    "試著把不相關的人臉和車牌遮起來。公開分享前，確認你有權使用照片。",
  ],
  [
    "從原句找回原文",
    "把轉載內少見的片語加上雙引號搜尋。先試完整橋名，再換舊稱、地方語言或縮寫，記錄每輪用詞。",
    "對照兩篇新聞，分別標出記者的觀察與引用的新聞稿。相同引文只算一條來源。",
  ],
  [
    "找回改版前的網頁",
    "在 Wayback Machine 打開同一頁的兩份存檔。如果六月還寫「規劃中」，九月已改為「完工」，只能把網頁更動範圍縮到兩次存檔之間。",
    "保存兩個存檔網址，檢查圖片是否也來自同一時間。缺少存檔的日期請留白。",
  ],
  [
    "檢查舊照新用",
    "先用可公開影像做全圖比對，再裁出橋墩等固定特徵重查。找到較早版本後，檢查圖說是否描述同一場事件。",
    "寫下最早能證明影像已經存在的時間，另外標記拍攝日期是否仍未知。",
  ],
  [
    "用地圖看看照片在哪裡拍的",
    "先找河道轉折和橋梁走向，再以岸邊固定建物交叉比對。樹葉和施工圍籬容易改變，用橋墩或車站比較容易認出來。",
    "列出兩個候選公共景點，為每個地點找一個可能推翻它的地形特徵。",
  ],
  [
    "兩個不同日期，可能是同一刻嗎？",
    "原始紀錄 03 月 02 日 00:30 UTC+8 換算為 03 月 01 日 16:30 UTC。日期不同的兩筆紀錄可能描述同一刻。",
    "保留原始時間、時區與換算值。沒有時區的截圖單獨列出，避免猜測。",
  ],
  [
    "得標的是哪家公司？",
    "公司簡稱可能重複。先用公司登記編號確認是哪家公司，再用案號找出得標公告。",
    "把預算、決標金額和後續變更分欄。先確認幣別與含稅方式再做比較。",
  ],
  [
    "件數翻倍，比例也翻倍嗎？",
    "事件從 2 件增加到 4 件，件數翻倍。同期樣本若從 100 增加到 400，比例反而從 2% 降到 1%。",
    "在筆記同時寫下原始數量、分母與期間，檢查分類標準是否有變。",
  ],
  [
    "三篇文章會不會都在引同一段話？",
    "遇到多篇同樣的說法，逐篇記下引用連結、發文時間與引用句。如果三篇都引用同一份聲明，就只有一個消息來源。",
    "在「查證筆記」加入三筆證據，將兩篇轉載都連到原始聲明。找出尚缺的獨立證據。",
  ],
  [
    "嘴型和聲音對不上，就是假影片嗎？",
    "嘴型偏移也可能來自壓縮與配音。先查發布機構是否有完整影片，逐段核對剪接點與前後問答。",
    "比對兩份逐字稿，圈出被省略的否定詞。若找不到原片，把真實性列為待查。",
  ],
  [
    "這份資料能證明什麼？",
    "公告能證明機關說了什麼。要確認實際執行，還需要驗收紀錄或其他獨立觀察。不同主張需要不同證據。",
    "一份寫著「即將通車」的公告，能證明今天已經可以過橋嗎？還缺哪一份資料？",
  ],
  [
    "怎麼檢查 AI 給的答案？",
    "先為資料編號，再要求模型逐句引用。模型可能編造看似合理的引文，即使列出編號也要回到原文核對。",
    "到「問 AI」比較一份公告和轉載。移除公告後再試一次，檢查它是否仍把轉載當成已確認事實。",
  ],
  [
    "讓別人也能找到你用過的資料",
    "先列結論及信心程度，再給出時間範圍、來源與反例。明確交代何種新增證據會讓你改變結論。",
    "在「查證筆記」存下來源和日期。下載筆記，請朋友試著從頭查一次。",
  ],
  [
    "同一篇資安公告，怎麼會變兩起事件？",
    "一個軟體出了問題，兩家媒體各寫了一篇。先記下原公告的網址、日期和軟體版本，看看兩篇是不是都在講同一件事。",
    "把兩篇報導都連回同一份公告，再數一次有幾起事件。",
  ],
];
const puzzles = [
  [
    "消失的開幕日",
    "舊展館網頁在 4 月 8 日存檔仍顯示籌備中，4 月 15 日存檔已顯示開放。能確定什麼？",
    "4 月 15 日正式開幕|4 月 15 日網頁已寫開放|4 月 8 日尚未完工",
    1,
    "想想存檔保存的是什麼。",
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
if (process.argv.includes("--english")) {
lessons.splice(0,lessons.length,...enlessons);
puzzles.splice(0,puzzles.length,...enpuzzles);
}
export const sections = [
  [
    "learn",
    "跟著 15 個小練習，學會找原文、查照片、看懂數字。",
    lessons
      .map(
        ([n, p, t], i) =>
          `<details class="box" ${i === 0 ? "open" : ""}><summary>${String(i + 1).padStart(2, "0")}　${n}</summary><p>${p}</p><small>動手練習</small>${t}</details>`,
      )
      .join("") +
      '<p><a href="cases.html">進入解謎挑戰 →</a></p><h2 class="tools">把當地時間換成世界標準時間（UTC）</h2><form class="box" id="zone"><label>事件當地日期與時間<input type="datetime-local" name="stamp" value="2026-03-02T00:30" required></label><label>當地比 UTC 快幾小時？台灣填 8，慢 5 小時填 -5<input type="number" name="offset" required min="-12" max="14" step="0.25" value="8"></label><button class="primary">換算 UTC</button><p role="status"></p></form><h2 class="tools">案例與名詞</h2><details class="box"><summary>虛構案例 · 展館真的提前開幕嗎？</summary><p>報紙甲與乙都寫「五月開放」，內文卻連到同一篇新聞稿。館方六月的票務頁寫著「七月一日正式營運」。若把兩家報紙視為兩票，很容易誤判為五月。</p><p>檢查原新聞稿標題可見「五月開放團體預約」。兩組資料描述的是預約和營運，並不矛盾。現階段能確認的是館方公布的營運日。若要證明實際開門，仍需當天的現場紀錄。</p></details><details class="box"><summary>常見名詞 · OSINT、GEOINT、CTI、追查出處</summary><p>OSINT（開源情報）是用公開資料回答問題，例如用舊新聞找照片出處。GEOINT（地理空間情報）會用地圖和地形找線索。CTI（網路威脅情資）則用資安通報等線索判斷要保護哪些設備。</p><p>「追查出處」就是往回找，看看第一份資料是誰做的、何時發布、轉貼時改了什麼。</p></details>',
  ],
  [
    "cases",
    "每天一題。先讀線索、選答案，再看看為什麼。題目都是虛構的。",
    `<a class="labJump" href="#practice">試試連續三題的情境練習</a><div class="top"><h2 id="score"></h2><button id="today">回到今日題</button></div><div id="cases">${puzzles
      .map(
        ([t, q, a, key, h, why], i) =>
          `<section class="box puzzle" data-answer="${key}"><small>第 0${i + 1} 題</small><h2>${t}</h2><p>${q}</p>${a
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
    "把查到的網址、日期和原話記在一起。只存在這個瀏覽器，請勿填入個資。",
    `<div class="projectHeader">
    <div class="rowActions"><h2>我的專案</h2><select aria-label="切換專案" id="projectPick"></select><button id="addProject" class="primary">＋ 建立專案</button><button id="editProject">編輯</button><button id="removeProject">刪除</button></div>
    <p id="projectQuestion"></p><div id="projectMaps"></div><a id="graphStart">${icon("network")} 去找工具</a></div>
    <dialog id="projectDialog"><form id="projectForm" class="box"><h2 id="manageTitle"></h2><label>專案名稱<input name="name" maxlength="70" required></label><label>想確認哪件事？<textarea placeholder="例如，圖書館從哪天開始休館？" rows="3" name="question" maxlength="500"></textarea></label><div class="rowActions"><button class="primary">儲存</button><button type="button" id="cancelProject">取消</button></div></form></dialog>
    <div class="grid"><form class="box" id="note"><h2 id="noteTitle">新增紀錄</h2><p id="linkedTool"></p><div class="noteFields"></div><div class="rowActions"><button id="submitNote" class="primary">加入時間線</button><button id="cancelEdit" type="button">取消編輯</button></div></form>
    <section><div class="top"><h2>時間線</h2><button id="export">下載筆記 (.md)</button></div><div class="choices"><button id="eventsLab" aria-expanded="false">事件時間軸</button><button id="printLab">列印或另存 PDF</button></div><ol id="eventsList" hidden></ol><p class="deskHint">下載的檔案會包含私人筆記，分享前先檢查一次。</p><details class="box" open><summary>哪些筆記有關聯？</summary><div id="graph"></div></details><div id="timeline"></div></section></div>`,
  ],
  [
    "ai",
    "寫下問題，複製整理好的文字，再貼到你常用的 AI 對話框。",
    reviewForm(icon),
  ],
];
