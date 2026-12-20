(() => {
  const {
    series: S,
    names: N,
    topics,
    groups,
    placeLinks,
    spend,
  } = window.catalogData;
  const base = document.currentScript.dataset.root,
    en = document.documentElement.lang === "en",
    t = (a, b) => (en ? b : a);
  const el = (id) => document.getElementById(id),
    qa = (s, box = document) => Array.from(box.querySelectorAll(s)),
    esc = (x) =>
      String(x)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll('"', "&quot;");
  const fmt = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 3 }),
    compact = (n) =>
      n.toLocaleString(en ? "en" : "zh-TW", {
        notation: "compact",
        maximumFractionDigits: 2,
      });
  const params = new URLSearchParams(location.hash.slice(1));
  function sync(entries) {
    const hash = "#" + new URLSearchParams(entries);
    history.replaceState(null, "", hash);
    setLanguageLink(hash);
  }
  const opts = (pairs, k) =>
    pairs
      .map(
        ([v, label]) =>
          `<option value="${esc(v)}" ${k === v ? "selected" : ""}>${esc(label)}</option>`,
      )
      .join("");
  const select = (id, label, entries, k) =>
    `<label>${label}<select id="${id}">${opts(entries, k)}</select></label>`;
  const dataOptions = Object.values(S).map((s) => [
    s.key,
    s.area + " · " + s.title,
  ]);
  const cache = new Map();
  window.observations = {};
  function read(k) {
    if (!Object.hasOwn(S, k)) throw Error("Unknown series");
    if (!cache.has(k))
      cache.set(
        k,
        new Promise((yes, no) => {
          const s = document.createElement("script");
          s.src = base + "datasets/js/" + k + ".js?d=" + S[k].date;
          s.onload = () => yes(window.observations[k]);
          s.onerror = () => {
            cache.delete(k);
            no(Error(k));
          };
          document.head.append(s);
        }),
      );
    return cache.get(k);
  }
  const spark = (arr) => {
    if (arr.length < 2) return "";
    let low = Math.min(...arr),
      range = Math.max(...arr) - low || 1;
    return `<svg viewBox="0 0 340 85" role="img" aria-label="${t("依觀測期排列的趨勢", "Trend by observation")}"><polyline fill="none" stroke="currentColor" stroke-width="2.7" points="${arr.map((v, i) => [5 + (330 * i) / (arr.length - 1), 78 - (70 * (v - low)) / range].join(",")).join(" ")}"/></svg>`;
  };
  const share = async (url, where) => {
    try {
      await navigator.clipboard.writeText(url);
      where.textContent = t("已複製連結", "Link copied");
    } catch {
      where.textContent = url;
    }
  };
  const source = (k) =>
    `<a href="${S[k].href}">${esc(S[k].title)}</a> · <a href="${esc(S[k].url)}" target="_blank" rel="noopener">${S[k].source}</a>`;
  const fail = (box) => {
    box.textContent = t(
      "這次讀取失敗，請重新整理。",
      "Data unavailable. Please reload.",
    );
  };
  window.instruments = {
    S,
    N,
    topics,
    groups,
    placeLinks,
    spend,
    t,
    el,
    qa,
    esc,
    fmt,
    compact,
    params,
    sync,
    select,
    opts,
    read,
    dataOptions,
    spark,
    share,
    source,
    fail,
    en,
  };
  qa("[data-cat]").forEach(
    (b) =>
      (b.onclick = () => {
        qa("[data-cat]").forEach((x) =>
          x.setAttribute("aria-pressed", x === b),
        );
        qa("[data-row]").forEach(
          (x) =>
            (x.hidden = !!b.dataset.cat && x.dataset.row !== b.dataset.cat),
        );
      }),
  );
  if (!el("placeSearch")) return;
  el("placeSearch").oninput = (e) => {
    const norm = (x) => x.replaceAll("臺", "台").toLowerCase().trim();
    qa("[data-place]").forEach(
      (x) => (x.hidden = !norm(x.dataset.place).includes(norm(e.target.value))),
    );
  };
  const A = el("regionA"),
    B = el("regionB"),
    out = el("matches");
  let epoch = 0,
    isTW = true;
  function setScope(tw, a, b) {
    isTW = tw;
    const areas = Object.keys(placeLinks)
      .filter((k) => tw === !/^[A-Z]+$/.test(k))
      .map((k) => [k, N[k]])
      .sort((a, b) => a[1].localeCompare(b[1], en ? "en" : "zh-Hant"));
    if (!areas.some(([k]) => k === a)) a = tw ? "臺北市" : "JPN";
    if (a === b || !areas.some(([k]) => k === b))
      b = (tw ? ["高雄市", "新北市"] : ["KOR", "USA"]).find((k) => k !== a);
    A.innerHTML = opts(areas, a);
    B.innerHTML = opts(areas, b);
    qa("[data-scope]").forEach((x) =>
      x.setAttribute("aria-pressed", tw === (x.dataset.scope === "tw")),
    );
    draw().catch(() => fail(out));
  }
  async function draw() {
    const a = A.value,
      b = B.value,
      request = ++epoch;
    sync({ left: a, right: b });
    out.textContent = t("正在核對共同期間…", "Checking dates…");
    if (a === b) {
      out.textContent = t(
        "請選兩個不同的地方。",
        "Choose two different places.",
      );
      return;
    }
    const keys = (
      isTW
        ? "density annual-rate bed-rate clinics-rate low-share mortgage affordability house-price primary-students physicians road-deaths"
        : "population gdp-per-capita life growth inflation internet unemployment fertility health pm25"
    )
      .split(" ")
      .map((k) => (isTW ? "tw-" : "global-") + k);
    const lines = await Promise.all(
      keys.map(async (k) => {
        const v = await read(k);
        if (!v[a] || !v[b]) return "";
        const d = Object.keys(v[a])
          .filter((d) => Object.hasOwn(v[b], d))
          .sort()
          .at(-1);
        if (!d) return "";
        const u = new URLSearchParams({
          A: k,
          B: k,
          APlace: a,
          BPlace: b,
          mode: "dual",
        });
        return `<tr><td><a href="compare.html#${u}">${esc(S[k].title)} · ${S[k].unit}</a></td><td>${d}</td><td data-area-label="${esc(N[a])}">${fmt(v[a][d])}</td><td data-area-label="${esc(N[b])}">${fmt(v[b][d])}</td></tr>`;
      }),
    );
    if (request !== epoch) return;
    out.innerHTML = `<p>${t("各列採兩地最近共同一期，略過缺值。點指標看歷年比較。", "Each row uses its latest common period. Missing pairs are omitted. Select a measure for its history.")}</p><div class="labscroll"><table><thead><tr><th>${t("指標", "Indicator")}</th><th>${t("期間", "Date")}</th>${[a, b].map((k) => `<th><a href="${placeLinks[k]}">${N[k]}</a></th>`).join("")}</tr></thead><tbody>${lines.join("")}</tbody></table></div>`;
  }
  A.onchange = B.onchange = () => draw().catch(() => fail(out));
  qa("[data-scope]").forEach(
    (x) => (x.onclick = () => setScope(x.dataset.scope === "tw")),
  );
  setScope(
    !/^[A-Z]{3}$/.test(params.get("left") || ""),
    params.get("left"),
    params.get("right"),
  );
})();
