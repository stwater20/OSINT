import { readFileSync } from "node:fs";
import { sources, topics } from "./catalog.mjs";
export const questions = readFileSync("questions.txt", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((line) => {
    const [topic, slug, title, answer, example, keywords, order] =
      line.split("|");
    const tools = sources.filter((r) => r.topic === topic);
    const group = tools[0]?.group;
    if (
      !tools.length ||
      !/^[a-z0-9-]+$/.test(slug) ||
      !answer ||
      !example ||
      !keywords ||
      !title.endsWith("？") ||
      order.split(" ").some((id) => !tools.some((r) => r.id === id))
    )
      throw Error(line);
    return {
      topic,
      slug,
      title,
      answer,
      example,
      group,
      keywords: keywords.split(" "),
      ids: order.split(" "),
    };
  });
if (
  questions.length !== topics.length ||
  ["topic", "slug", "title"].some(
    (k) => new Set(questions.map((q) => q[k])).size !== topics.length,
  )
)
  throw Error("Missing or duplicate topic page");
export const intents = questions.map(
  ({ topic, slug, title, answer, keywords, ids }) => ({
    topic,
    slug,
    title,
    answer,
    keywords,
    ids,
  }),
);
// Narrow everyday requests that can be answered more precisely than a whole category.
const shortcuts = [
  [
    "法院怎麼判 法院判決書 查判決 判決書怎麼查 案號 查官司 這件官司 怎麼判的",
    "judgment laws",
  ],
  ["人口趨勢 人口變化 縣市人口 人口圖表", "population statsmo"],
  [
    "pdf轉excel pdf表格轉成試算表 pdf轉表格 pdf怎麼轉excel",
    "tabula ocr refine",
  ],
  [
    "電話號碼 陌生來電 查電話 詐騙電話 來電辨識 誰打來的 電話查詢 來電顯示",
    "ref79 ref10_1 ref74 ref10_20",
  ],
  [
    "信箱外洩 個資外洩 我的email外洩 我的信箱有沒有外洩 外洩查詢",
    "ref1_25 ref207",
  ],
  [
    "釣魚連結 網站詐騙 詐騙網站 網址安全 網址是不是詐騙 釣魚網站 假網站 網站安全",
    "ref13 ref2_65 ref14 ref74",
  ],
  [
    "詐騙簡訊 信用卡詐騙 簡訊詐騙 反詐騙 假投資 詐騙集團 165",
    "ref74 ref9 ref151",
  ],
  ["車身號碼 vin 車身編號", "ref14_1 ref14_3 ref97"],
  ["台灣假消息 假新聞查證 轉傳訊息 LINE查證", "ref149 ref150 ref151 factcheck"],
  [
    "找人 查詢這個人 查人名 查作者 同名作者",
    "ref60 ref61 ref62 ref65 openalex",
  ],
  ["以太坊 eth 以太幣", "ref23_12 ref165 ref23_10"],
  ["比特幣 btc", "ref157 ref158 ref23_10"],
  ["solana", "ref159 ref160"],
  ["instagram廣告 臉書廣告 fb廣告 ig廣告", "ref42 ref51"],
  ["ig instagram", "ref50 ref42 ref51"],
  ["youtube影片", "ref38 ref5_72 invid"],
  ["商船 船名 船隻 船舶", "ref99 ref98 ports ref14_15 ref14_18"],
  ["信用卡 盜刷 信用卡詐騙", "ref74"],
  ["車牌 車型", "ref14_6 ref14_3"],
  ["商品認證 美國產品認證 fccid", "ref12_15"],
  ["歷史航班 班機紀錄", "ref14_9 ref96"],
  ["氣象衛星 雲圖動畫 颱風路徑", "ref15_24 nasa weather"],
  ["照片憑證 內容憑證", "ref5_48 credentials c2pa"],
  ["查航班 飛機延誤 班機延誤 航班取消", "ref96 iata airports"],
  ["查IP IP地址 ip位址 IP分配", "ref29 ref32 ref33"],
  ["MAC位址 網卡廠商", "ref31 ref30"],

  [
    "勞基法 違法雇主 加班費 欠薪 慣老闆 勞動裁罰 勞動法令 違反勞工 勞檢 公司被罰 雇主開罰 公司開罰 公司違規 公司被開罰 公司有沒有被開罰 公司有沒有違法",
    "labor business laws judgment",
  ],
  ["統一編號 公司統編 公司有沒有登記 這家公司是否合法 合法公司", "business"],
  ["台股財報 台灣財報 公司財報 重大訊息 月營收 上市櫃", "mops"],
  ["商標註冊 商標查詢 商標被註冊 品牌註冊 商標有沒有 商標是否", "mark brands"],
  ["台灣專利 專利查詢", "patent gpatent"],
  ["液化 土壤液化", "soil quake"],
  ["水庫 水情 缺水 蓄水量", "water weather"],
  ["震央 剛剛地震 地震報告 地震規模 地震幾級 地震了", "quake usgs"],
  ["空氣品質 空汙 空污 pm2.5 霧霾", "air"],
  ["郵遞區號 郵遞區碼", "post"],
  ["地號 地籍 門牌查 土地位置", "land"],
  ["看醫生 附近診所 健保 診所 藥局 特約醫院", "nhi"],
  ["商品召回 電器召回 被召回", "recall"],
  ["古蹟 古蹟查詢 歷史建築", "heritage"],
  ["通膨 物價 薪資漲幅 平均薪資 消費者物價", "economy ilostat"],
  ["法規查詢 法條 法律條文", "laws"],
  ["申辦 申請戶籍 戶籍謄本", "gov"],
  ["影片來源 影片出處 影片真假 以影片搜影片", "invid vlc lens"],
  ["ai生成 ai照片 ai圖片 ai合成", "credentials c2pa exif"],
  ["老照片在哪裡拍 照片在哪裡拍 哪裡拍的", "lens streetview osm"],
  ["衛星雲圖 雲量 看雲層", "nasa copernicus"],
  ["公報", "gazette bill manifesto historicalgaz"],
  ["政府公告 行政院公報", "gazette historicalgaz"],
  ["政府公報 歷史公報 舊公報", "historicalgaz gazette"],
  ["立法院公報 國會公報", "bill lyprint lymeet"],
  ["總統府公報", "proclamation historicalgaz"],
];
export const directIntents = shortcuts.map(([terms, order]) => {
  const ids = order.split(" ");
  const topic = sources.find((r) => r.id === ids[0]).topic;
  if (ids.some((id) => !sources.some((r) => r.id === id))) throw Error(order);
  return { topic, keywords: terms.split(" "), ids };
});
// Match a subject and a question even when conversational words separate them.
export const everyday = [
  [
    "立委|立法院|院會|法案|國會|記名|議案|表決",
    "投了|怎麼投|投票|投什麼|贊成|反對|表決|棄權|投給",
    "lyvote bill lymeet ivod",
    "先看當時在投什麼，再查誰投了哪一票",
    9,
  ],
  [
    "立委|立法院|質詢|國會|委員會|院會|斷章取義|完整發言|ivod",
    "質詢|原文|原話|逐字|說了|影片|完整|片段|發言|直播|斷章取義|前後文|原始|ivod",
    "ivod speech lyclip lyprint",
    "從完整問答確認原句、條件與回應",
    10,
  ],
  [
    "預算|經費|解凍案",
    "凍結|解凍|被砍|被刪|減列|刪減|動支|刪除|立法院|誰刪|砍了|預算案",
    "lybudget budgetguide budgetquery bill",
    "先看預算最後刪了多少、哪些錢暫時不能用",
    11,
  ],
  [
    "法律|修法|法案|條文|三讀|草案",
    "通過|修正|版本|提案|誰提|改了|差在|生效|三讀|施行|對照",
    "lyproposal bill lylaw proclamation laws",
    "先看最後通過哪一版，再查何時生效",
    12,
  ],
  [
    "政府|預算|公帑|納稅|稅金|決算|部會",
    "花多少|花了|花在|去哪|支出|審計|執行|花去哪|決算|使用情形",
    "finaltw audit budgetquery budgetview",
    "分開看打算花多少、最後花多少",
    13,
  ],
  [
    "政治獻金|選舉經費|競選經費|選舉收支",
    "獻金|捐|收支|經費|金額",
    "donations election manifesto",
    "核對申報對象、年度與收支範圍",
    20,
  ],
  [
    "政見|選舉|候選人|競選|選前",
    "承諾|說過|政見|跳票|兌現|公報|做到|實現",
    "manifesto track audit",
    "先找原文，再查同一項計畫的執行資料",
    14,
  ],
  [
    "新聞|新聞稿|官網|政府網站|聲明|公告",
    "偷偷改|修改|改過|改了|改稿|下架|刪掉|舊版",
    "wa wayback clarify historicalgaz",
    "先找前後兩份快照，再核對正式公告",
    15,
  ],
  [
    "統計|百分比|數字|圖表|數據",
    "原表|誤導|打臉|原始|來源|分母|真假|怎麼看|查證",
    "statportal calendar economy",
    "先看數字算了誰、算了多久、總共有多少人",
    16,
  ],
  [
    "募款|團體|捐錢|勸募|捐款|補助",
    "合法|政府|流向|錢|去哪|勸募|團體|協會",
    "grant charity tender",
    "分辨補助、委託及勸募",
    17,
  ],
  [
    "環評|附近|住家|工地|開發案",
    "開發|環評|要蓋|汙染|污染",
    "eia planning land waterquality",
    "先確認基地和案名，再找最新審查文件",
    18,
  ],
  [
    "薪水|薪資|年薪|工資",
    "平均|中位|行情|同業|職業|多少|排名",
    "occupation earnings jobs",
    "區分經常性薪資與含獎金的總薪資",
    19,
  ],
  [
    "公共工程|標案|政府採購|得標|決標",
    "得標|誰標|標案|承包|廠商|決標",
    "tender business mops",
    "先記下案號與標別，再查得標法人",
    7,
  ],

  [
    "照片|圖片|相片|這張圖|圖像|梗圖",
    "拍的地方|拍攝地點|在哪|哪裡|哪邊|哪拍|什麼地方|地點|哪個城市",
    "lens streetview osm",
    "找出照片拍攝地點",
  ],
  [
    "照片|圖片|相片|圖檔",
    "拍攝時間|幾點|哪天|何時|日期|哪一年|什麼時候拍",
    "exif credentials",
    "檢查照片的日期與原始資訊",
  ],
  [
    "照片|圖片|相片|圖像|這張圖",
    "人工智慧|ai|合成|生成|修過",
    "credentials c2pa exif",
    "檢查影像來源憑證與檔案資訊",
  ],
  [
    "影片|短片|視頻|短影音",
    "真假|原始|哪來|來源|最早|轉傳|拍的|舊|出處",
    "invid vlc lens",
    "拆出關鍵畫面，比對較早版本",
  ],
  [
    "照片|圖片|相片|圖像|這張圖|梗圖|圖檔",
    "出處|哪來|來源|最早|以前|舊|誰拍|真假|盜用|原圖|轉傳|出現",
    "lens tineye commons",
    "找更早出現的圖片版本",
  ],
  [
    "網頁|網站|網址|頁面|文章|公告",
    "改過|消失|以前|刪|舊|歷史|下架|改版|不見|過去|打不開",
    "wayback archive",
    "比對頁面存檔與時間",
  ],
  [
    "網站|連結|網址|短網址|登入頁|網頁",
    "安全|詐騙|假|釣魚|騙人|能點|敢點|可不可以點|有毒",
    "ref13 ref2_65 ref74",
    "先查安全警示，未列警示仍需核對官方網址",
  ],
  [
    "網域|網站|網址",
    "註冊|登記|到期|管理機構|誰買",
    "ref10 ref12 ref11",
    "核對網域登記與註冊機構",
  ],
  [
    "公司|老闆|雇主|企業|上班|工廠",
    "違法|違反|違規|開罰|勞檢|勞基法|欠薪|薪水|裁罰",
    "labor business laws judgment",
    "先核對裁罰紀錄，再確認公司全名",
  ],
  [
    "公司|商家|店家|廠商|企業",
    "合法|登記|統編|統一編號|成立|真的存在",
    "business",
    "核對台灣商工登記",
  ],
  [
    "下雨|降雨|氣溫|天氣|雨量",
    "昨天|過去|歷史|以前|當天|那天|上個月|哪天",
    "weather nasa",
    "回查當天的氣象觀測",
  ],
  [
    "房子|我家|住家|附近|租屋|買房|這裡|這邊",
    "淹水|積水|水災|洪水",
    "flood weather",
    "查看淹水潛勢與歷史雨量",
  ],
  [
    "房子|附近|我家|社區|買房|房價",
    "賣多少|成交|多少錢|實價|行情",
    "price land",
    "查實價登錄與地籍",
  ],
  [
    "新聞|訊息|群組|群聊|轉發|家人|長輩|line|傳言",
    "轉傳|真|假|騙|謠言|查證|可信",
    "ref149 ref150 ref151 factcheck",
    "比對已發布的事實查核結果",
  ],
  [
    "信箱|email|電子郵件",
    "洩漏|洩露|外流|外洩",
    "ref1_25 ref207",
    "核對自己的信箱是否涉及公開外洩事件",
  ],
  [
    "飛機|班機|航班",
    "延誤|取消|起飛|降落",
    "ref96 iata airports",
    "查看目前的航班狀態",
  ],
  [
    "地圖|衛星|空拍",
    "變化|歷史|以前|多年前|舊|過去|對比",
    "nasa copernicus",
    "比對不同日期的衛星影像",
  ],
].map(([subject, question, order, reason, guide]) => {
  const ids = order.split(" ");
  if (ids.some((id) => !sources.some((r) => r.id === id))) throw Error(order);
  return {
    subject,
    question,
    ids,
    reason,
    guide,
    topic: sources.find((r) => r.id === ids[0]).topic,
  };
});

export const queryLanguage = {
  en: {
    aliases: {
      photo: "image",
      photos: "image",
      company: "business",
      satellites: "satellite",
      court: "judgment",
    },
    filler: "^(howcani|wherecani|howdoi|howto)",
  },
  zh: {
    aliases: {
      公司登記: "商工登記",
      地理: "地圖",
      衛星照片: "衛星",
      反搜: "以圖搜圖",
      搜圖: "以圖搜圖",
      圖片搜尋: "以圖搜圖",
      企業登記: "公司登記",
      人工智慧: "AI 生成",
      衛星地圖: "衛星",
      衛星圖: "衛星",
      地理位置: "地理定位",
      地圖定位: "地理定位",

      照片: "圖片",
      房屋價格: "房價",
      圖片: "影像",
    },
    filler:
      "有沒有|到底|請問|怎麼|如何|幫我|想知道|查詢|這一?[張間家]|能不能|我想|看一下|有沒|能查|可以|的|過|嗎|呢|了",
  },
};
