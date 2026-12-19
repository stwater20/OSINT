import {labs as enlabs} from "./i18n/course.mjs";
// Each step pairs a new simulated source with a decision and a specific explanation.
import { sources } from "./catalog.mjs";
const labs = [
  [
    "舊照新傳",
    "照片真的拍於昨晚的市集嗎？",
    "lens tineye wayback",
    [
      [
        "群組貼文",
        "8 月 14 日早上，一則貼文附上滿街人潮的照片，稱這是昨晚新開幕的海星市集。",
        "第一步要檢驗什麼？",
        "找出這張照片最早可查的版本",
        "計算貼文的分享次數",
        0,
        "轉傳量只反映流傳程度。用招牌、店面或人群排列比對早期版本。",
      ],
      [
        "舊報導的網頁存檔",
        "去年 6 月，地方報紙的一份存檔已有同一張街景照。比對後，連路人的姿勢和車牌遮罩都一致。",
        "目前能確認什麼？",
        "市集昨晚沒有舉辦",
        "照片在昨晚以前就出現過",
        1,
        "存檔能證明圖片當時已出現，活動是否舉辦仍需另一份證據。",
      ],
      [
        "活動日曆",
        "主辦單位在 8 月 1 日公告，市集預定於 8 月 13 日舉辦。",
        "發布查核結果時怎麼寫？",
        "市集照常舉辦，只是配圖錯了",
        "圖片是舊照，活動是否如期舉辦仍待確認",
        1,
        "預告只說明計畫。可再找當日不同角度的現場紀錄，並保留原始連結。",
      ],
    ],
  ],
  [
    "兩篇報導，一個來源",
    "兩家媒體都說五月開館，能算兩份證據嗎？",
    "wayback archive factcheck",
    [
      [
        "新聞甲與乙",
        "甲報寫海岸館五月開放，乙報隔日說即將迎賓。兩篇文末都有一個資料來源連結。",
        "如何判斷是否獨立？",
        "先看哪一篇比較長",
        "比對兩個連結的原始公告和引用段落",
        1,
        "媒體名稱不同也可能共用同一份新聞稿。",
      ],
      [
        "館方公告",
        "兩篇報導連到同一份公告，標題是「五月開放團體預約」，內文寫七月開始試營運。",
        "工作臺的來源關係怎麼畫？",
        "一份公告，兩篇分別引用它的報導",
        "把較晚的報導當作較早報導的來源",
        0,
        "直接引用同一公告就共用上游來源。發布順序不足以證明引用。",
      ],
      [
        "售票紀錄",
        "六月售票頁顯示首個可入場日期為 7 月 1 日。",
        "哪句結論最嚴謹？",
        "五月開放預約，公告預計七月營運",
        "五月已正式開館",
        0,
        "預約、售票和實際入館是不同事件。要證明已開館，還需實際入館紀錄。",
      ],
    ],
  ],
  [
    "消失的一天",
    "兩筆公告相差一天，是否有人提前發布？",
    "wayback news",
    [
      [
        "地方公告",
        "公告顯示 3 月 2 日 00:30，頁尾標明 UTC+8。另一份存檔顯示 3 月 1 日 16:40 UTC。",
        "比較時間前先做什麼？",
        "先把兩筆時間換到同一時區",
        "直接按日期排序",
        0,
        "跨時區時，午夜前後的同一事件可能落在不同日期。",
      ],
      [
        "時區換算",
        "地方時間比 UTC 快八小時。",
        "3 月 2 日 00:30 換成 UTC 是？",
        "3 月 2 日 08:30",
        "3 月 1 日 16:30",
        1,
        "將當地時間減去八小時，要跨回前一天。實戰手冊的換算實驗可以重做。",
      ],
      [
        "存檔說明",
        "存檔時間記錄系統擷取該頁面的時刻。",
        "兩筆時間支持哪個結論？",
        "存檔比公告標示時間晚十分鐘",
        "存檔證明文章提前一天外洩",
        0,
        "擷取時間與文章標示時間不同。兩者無法證明首次發布時刻或是否曾修改。",
      ],
    ],
  ],
  [
    "比例的陷阱",
    "新聞說事故增加一倍，搭車更危險了嗎？",
    "owid bank",
    [
      [
        "頭條",
        "海灣線去年記錄 10 件事故，今年 20 件，報導稱風險翻倍。",
        "還缺哪一筆關鍵資料？",
        "新聞點閱率",
        "同期旅次與統計口徑",
        1,
        "比較每趟旅程的風險，需要知道總旅次與事故定義。",
      ],
      [
        "年報附表",
        "去年 100 萬旅次，今年 250 萬旅次，兩年通報規則一致。",
        "今年每百萬旅次的事故數是多少？",
        "8 件",
        "20 件",
        0,
        "20 除以 2.5 等於 8。去年則是每百萬旅次 10 件。",
      ],
      [
        "記者追問",
        "今年加裝多項安全設備，同時也開通大量短程班次。",
        "應如何描述？",
        "安全設備讓事故率下降兩成",
        "每百萬旅次事故數下降兩成，原因未定",
        1,
        "從 10 降至 8 是兩成。旅程結構也有改變，這份資料無法單獨確認因果。",
      ],
    ],
  ],
];
if (process.argv.includes("--english")) {
labs.splice(0,labs.length,...enlabs);
}
export function practice() {
  return (
    `<section class="practice" id="practice"><div class="top"><h2>情境練習</h2><span id="practiceScore"></span></div><p>每個故事有三條線索。一次看一條，再選出目前能確定的答案。</p><div id="labTabs">` +
    labs.map(([title]) => `<button>${title}</button>`).join("") +
    `</div>` +
    labs
      .map(([, claim, ids, steps], i) => {
        const tools = ids
          .split(" ")
          .map((id) => sources.find((r) => r.id === id));
        return `<section class="lab" hidden><h3>${claim}</h3><div class="labDots"></div>${steps.map(([source, clue, ask, a, b, key, why], j) => `<section class="labStep" data-key="${key}" hidden><aside><b>線索 0${j + 1}　${source}</b><p>${clue}</p></aside><strong>${ask}</strong><div class="answers"><button>${a}</button><button>${b}</button></div><p role="status" hidden>${why}</p><button class="primary advance" hidden>${j === steps.length - 1 ? "完成查證" : "查看下一份線索"}</button></section>`).join("")}<div class="labFinish" hidden><h3>完成練習</h3><p>${steps.at(-1).at(-1)}</p><div class="rowActions">${tools.map((r) => `<a href="./#tool=${r.id}">${r.name} · ${r.task}</a>`).join("")}<a href="desk.html">把結論寫進查證筆記</a></div></div><button class="repeat">再做一次</button></section>`;
      })
      .join("") +
    `</section>`
  );
}
