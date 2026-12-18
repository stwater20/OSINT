import { readFileSync } from "node:fs";
export const groups = [
  ["網頁典藏", "archive", "blue"],
  ["空間與地圖", "map", "green"],
  ["影像與查核", "camera", "purple"],
  ["數據與統計", "chart", "orange"],
  ["企業與採購", "building", "cyan"],
  ["威脅情資", "shield", "rose"],
  ["企業與工作", "building", "blue"],
  ["住家與土地", "home", "green"],
  ["環境與氣象", "cloud", "purple"],
  ["生活與消費", "bag", "orange"],
  ["法律與公告", "law", "cyan"],
  ["統計與資料", "chart", "rose"],
];
const rows = ["resources.txt", "taiwan.txt"].flatMap((f) =>
  readFileSync(f, "utf8")
    .trim()
    .split("\n")
    .map((row) => row.split("|")),
);

export const sources = rows.map(
  ([cat, task, name, url, tip, keywords, id, short, icon]) => {
    if (!id || !short || !icon) throw Error("Missing label for " + name);
    const group = groups.findIndex((g) => g[0] === cat);
    if (group < 0) throw Error(cat);
    return {
      id,
      short,
      icon,
      group,
      task,
      name,
      url: "https://" + url,
      tip,
      keywords,
    };
  },
);
// Curated ways to check the same question against another source. Each line is bidirectional.
export const links = `wayback archive 尋找原始出版品
wayback factcheck 比對當時的報導
wayback tineye 追溯舊版配圖
archive loc 比對館藏版本
europeana loc 核對歷史地圖
europeana commons 追查圖像出處
loc osm 比較今昔地形
osm geonames 確認地名與座標
osm nasa 比對地表與道路
osm land 查台灣地籍圖層
nasa copernicus 比較同日衛星影像
nasa weather 核對當地觀測值
copernicus flood 比對積水範圍
geonames post 核對地名與郵區
lens tineye 比較影像版本
lens commons 查原圖與授權
lens osm 比對公共地標
tineye commons 追查圖片作者
factcheck lens 比對新聞配圖
factcheck owid 檢查圖表來源
bank un 核對指標定義
bank owid 比較指標趨勢
un population 核對人口統計口徑
owid economy 核對台灣經濟數字
eu ted 找歐盟採購資料
eu un 比較區域統計
sec gleif 確認申報法人
companies gleif 核對法人識別碼
companies wayback 查公司歷史網頁
ted gleif 比對得標法人
sec wayback 比對公司公告
cisa cve 核對公告引用編號
cisa cert 比對機構通報
enisa cert 追查報告引用
enisa cisa 核對趨勢與公告
cve cert 查驗通報時間
business labor 依登記名稱查裁罰
business tender 核對得標廠商
business mark 比對商標權人
business pollution 核對列管事業名稱
labor judgment 追查相關裁判
labor laws 查處分法條
tender gazette 查核機關公告
tender land 確認工程位置
mark patent 核對權利資料
patent grb 查研究計畫脈絡
price land 比對交易區段
price flood 查看周邊淹水潛勢
land soil 比對地質圖層
soil quake 比對所在地震度
flood weather 比對降雨情境
land post 確認門牌區段
pollution air 查附近測站資料
air weather 比對風向與雨量
water weather 對照集水區降雨
water flood 查看水文情境
quake land 確認震央位置
recall business 確認製造商名稱
recall mark 辨識品牌與型號
nhi post 核對院所地址
nhi gov 查找相關申辦服務
heritage land 查文化資產位置
heritage gazette 找指定公告
stay business 比對旅宿登記資訊
stay land 核對住宿位置
road land 辨識路段及方向
road weather 比對當時天候
judgment laws 查當時有效條文
laws gazette 核對施行日期
laws bill 找立法沿革
bill gazette 對照修正預告
gov laws 核對申辦依據
opendata economy 找統計原始資料
opendata population 下載人口資料集
opendata grb 尋找研究資料
economy population 對照人口分母`
  .split("\n")
  .map((row) => row.split(" "));
const ids = new Set(sources.map((r) => r.id));
if (
  ids.size !== rows.length ||
  links.some(([a, b]) => !ids.has(a) || !ids.has(b))
)
  throw Error("Invalid graph endpoint");
for (const r of sources)
  if (links.filter(([a, b]) => a === r.id || b === r.id).length < 2)
    throw Error("Missing links for " + r.id);
