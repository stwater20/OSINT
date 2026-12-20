(() => {
  const { page, cpi } = JSON.parse($("#labdata").textContent),
    en = document.documentElement.lang === "en",
    t = (a, b) => (en ? b : a);
  const fmt = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 3 });
  function bar(name, num, total, label) {
    const row = document.createElement("div");
    row.className = "feedRow";
    const a = document.createElement("span"),
      b = document.createElement("strong"),
      track = document.createElement("i"),
      fill = document.createElement("i");
    a.textContent = name;
    b.textContent = label;
    fill.style.width =
      Math.max(0, Math.min(100, (100 * num) / (total || 1))) + "%";
    track.append(fill);
    row.append(a, track, b);
    return row;
  }
  if (page === "feeds") {
    const { water, energy } = window.labFeeds,
      values = Object.entries(energy.values).sort((a, b) => b[1] - a[1]),
      total = values.reduce((n, [k, x]) => n + x, 0);
    const labels = {
      gas: "燃氣",
      coal: "燃煤",
      solar: "太陽能",
      wind: "風力",
      cogen: "汽電共生",
      oil: "燃料油",
      hydro: "水力",
      storage: "儲能",
      nuclear: "核能",
      pumped: "抽蓄水力",
      other: "其他再生能源",
      diesel: "輕油",
    };
    $("#feedTime").textContent =
      energy.time.replace("T", " ") + " UTC+8 · " + fmt(total) + " MW";
    for (const [k, n] of values)
      $("#generationLab").append(
        bar(
          en
            ? {
                cogen: "Cogeneration",
                other: "Other renewables",
                pumped: "Pumped hydro",
              }[k] || k[0].toUpperCase() + k.slice(1)
            : labels[k],
          n,
          total,
          fmt(n) + " MW · " + ((100 * n) / total).toFixed(1) + "%",
        ),
      );
    for (const [z, [e, stamp, v, cap, capDate]] of Object.entries(
      water.values,
    ).sort((a, b) => b[1][2] / b[1][3] - a[1][2] / a[1][3])) {
      const info = document.createElement("small");
      info.textContent =
        stamp.replace("T", " ") + " · " + t("容量資料 ", "Capacity ") + capDate;
      $("#waterLab").append(
        bar(
          en ? e : z,
          v,
          cap,
          fmt(v) +
            " / " +
            fmt(cap) +
            " · " +
            ((100 * v) / cap).toFixed(1) +
            "%",
        ),
        info,
      );
    }
    return;
  }
  const months = Object.keys(cpi).sort();
  months.forEach((m) => {
    for (const sel of [$("#date1"), $("#date2")]) sel.add(new Option(m, m));
  });
  $("#date1").value = "2016-01";
  $("#date2").value = months.at(-1);
  const n = (id) => $("#" + id).valueAsNumber;
  function show(id, text, valid) {
    $("#" + id).textContent = valid
      ? text
      : t("請檢查輸入的數值。", "Check your input.");
  }
  function update() {
    const x = n("baseN"),
      d = n("rateN"),
      s = n("shareN"),
      p = n("poolN"),
      v = n("valueN"),
      pop = n("popN"),
      money = n("moneyN");
    show(
      "afterN",
      fmt(x) +
        " × (1 + " +
        fmt(d) +
        "%) = " +
        fmt(x * (1 + d / 100)) +
        " · Δ " +
        fmt((x * d) / 100),
      x >= 0 && d >= -100,
    );
    show(
      "countN",
      fmt(p) + " × " + fmt(s) + "% = " + fmt((p * s) / 100),
      p >= 0 && s >= 0 && s <= 100,
    );
    show(
      "perN",
      t("每人 ", "Per person ") +
        fmt(v / pop) +
        t(" · 每十萬人 ", " · Per 100,000 ") +
        fmt((100000 * v) / pop),
      pop > 0 && v >= 0,
    );
    const a = cpi[$("#date1").value],
      b = cpi[$("#date2").value];
    show(
      "adjustN",
      "NT$ " +
        fmt(money) +
        " × " +
        b +
        " ÷ " +
        a +
        " ≈ NT$ " +
        fmt(Math.round((money * b) / a)),
      money >= 0,
    );
    const u = n("smallN"),
      w = n("largeN"),
      max = Math.max(u, w),
      target = $("#mislead");
    target.replaceChildren();
    if (!(u >= 0 && w >= 0 && max > 0)) {
      target.textContent = t(
        "請填入非負數，至少一個要大於零。",
        "Enter non-negative values, at least one above zero.",
      );
      return;
    }
    for (const base of [0, Math.max(0, Math.min(u, w) - max * 0.03)]) {
      const h = document.createElement("h3");
      h.textContent = t("起點 ", "Baseline ") + fmt(base);
      target.append(
        h,
        bar("A", u - base, max - base, fmt(u)),
        bar("B", w - base, max - base, fmt(w)),
      );
    }
    target.append(
      t("兩張圖都相差 ", "Both charts differ by ") +
        fmt(w - u) +
        (u ? " (" + fmt(((w - u) * 100) / u) + "%)" : ""),
    );
  }
  eachInput();
  function eachInput() {
    for (const c of all(".lab input, .lab select")) c.oninput = update;
    update();
  }
})();
