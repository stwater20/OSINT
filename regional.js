(() => {
  const { regions, records } = JSON.parse($("#labdata").textContent),
    en = document.documentElement.lang === "en",
    t = (a, b) => (en ? b : a);
  const periods = Object.keys(records).sort(),
    query = new URLSearchParams(location.hash.slice(1));
  const place = $("#locationLab"),
    period = $("#whenLab"),
    buttons = $("#mapChoices");
  const measures = [
    t("人口", "Population"),
    t("65 歲以上", "Ages 65+"),
    t("未滿 15 歲", "Under 15"),
    t("出生人數", "Births"),
    t("自然增減", "Natural change"),
    t("戶籍淨遷入", "Net inflow"),
  ];
  const valid = (k, n, def) =>
    Number.isInteger(+query.get(k)) &&
    query.has(k) &&
    +query.get(k) >= 0 &&
    +query.get(k) < n
      ? +query.get(k)
      : def;
  let metric = valid("m", measures.length, 1),
    timer = null;
  regions.forEach((n, i) => place.add(new Option(n, i)));
  place.selectedIndex = valid("region", regions.length, 2);
  periods.forEach((d) => period.add(new Option(d, d)));
  period.value = periods.includes(query.get("date"))
    ? query.get("date")
    : periods.at(-1);
  measures.forEach((name, i) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => {
      metric = i;
      draw();
    };
    buttons.append(b);
  });
  const sum = (xs) => xs.reduce((n, x) => n + x, 0);
  const numbers = Object.fromEntries(
    periods.map((d) => [
      d,
      records[d].ages.map(([male, female], i) => {
        const groups = male.map((n, k) => n + female[k]),
          total = sum(groups),
          [births, deaths, inflow] = records[d].events[i];
        return [
          total,
          (100 * sum(groups.slice(13))) / total,
          (100 * sum(groups.slice(0, 3))) / total,
          births,
          births - deaths,
          inflow,
        ];
      }),
    ]),
  );
  const format = (v, m = metric) =>
    m === 1 || m === 2 ? v.toFixed(2) + "%" : v.toLocaleString("en-US");
  const ranking = (d, k, i) =>
    1 + numbers[d].slice(1).filter((v) => v[k] > numbers[d][i][k]).length;
  function draw() {
    const loc = place.selectedIndex,
      date = period.value,
      rows = numbers[date],
      xs = rows.slice(1).map((r) => r[metric]);
    const min = Math.min(...xs),
      max = Math.max(...xs);
    const hash = "#" + new URLSearchParams({ m: metric, region: loc, date });
    history.replaceState(null, "", hash);
    setLanguageLink(hash);
    [...buttons.children].forEach((b, i) =>
      b.setAttribute("aria-pressed", metric === i),
    );
    for (const p of all("#island path")) {
      const i = +p.dataset.area,
        n = rows[i][metric];
      const name = regions[i] + " · " + format(n);
      p.setAttribute(
        "fill",
        `hsl(${190 + (15 * (n - min)) / (max - min || 1)} 67% ${90 - (59 * (n - min)) / (max - min || 1)}%)`,
      );
      p.querySelector("title").textContent = name;
      p.setAttribute("aria-label", name);
      p.setAttribute("aria-pressed", i === loc);
      const select = () => {
        place.selectedIndex = i;
        draw();
      };
      p.onclick = select;
      p.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          select();
        }
      };
    }
    $("#scaleLab").innerHTML = `${format(min)}<i></i>${format(max)}`;
    $("#regionLab").textContent = regions[loc] + " · " + date;
    $("#mapFact").textContent =
      measures[metric] +
      "　" +
      format(rows[loc][metric]) +
      (loc
        ? "　" + t("第 ", "Rank ") + ranking(date, metric, loc) + " / 22"
        : "") +
      "\n" +
      t("全台合計或比率 ", "National total or share ") +
      format(rows[0][metric]) +
      "\n" +
      t("22 縣市平均 ", "Mean across 22 regions ") +
      format(sum(xs) / 22);
    const point = (k, v) => [
      195 + Math.sin((k * Math.PI) / 3) * v,
      140 - Math.cos((k * Math.PI) / 3) * v,
    ];
    const poly = (f) => measures.map((_, k) => point(k, f(k))).join(" ");
    $("#radarLab").innerHTML =
      `<svg viewBox="0 0 390 280" aria-hidden="true">${[24, 48, 72, 96].map((n) => `<polygon points="${poly(() => n)}" stroke="#c3dce9" fill="none"/>`).join("")}<polygon points="${poly((k) => ((23 - ranking(date, k, loc)) * 96) / 22)}" fill="#16adc735" stroke="#00759b" stroke-width="2"/>${measures
        .map((name, k) => {
          let [x, y] = point(k, 123);
          return `<text text-anchor="middle" x="${x}" y="${y}">${name}</text><text text-anchor="middle" x="${x}" y="${y + 15}">${format(rows[loc][k], k)}</text>`;
        })
        .join("")}</svg>`;
    $("#radarLab").hidden = !loc;
    $("#radarLab").previousElementSibling.hidden = !loc;
    $("#radarLab").nextElementSibling.hidden = !loc;
    $("#pyramidPlace").textContent = regions[loc] + " · " + date;
    const [men, women] = records[date].ages[loc],
      peak = Math.max(...men, ...women);
    $("#pyramidLab").innerHTML =
      `<div><b>${t("男性", "Male")}</b><b>${t("年齡", "Age")}</b><b>${t("女性", "Female")}</b></div>` +
      men
        .map(
          (a, i) =>
            `<div><span>${format(a, 0)}<i style="width:${(100 * a) / peak}%"></i></span><b>${i === 20 ? "100+" : 5 * i + "–" + (5 * i + 4)}</b><span><i style="width:${(100 * women[i]) / peak}%"></i>${format(women[i], 0)}</span></div>`,
        )
        .reverse()
        .join("");
    const data = periods.map((d) => ranking(d, metric, loc));
    $("#rankPath").innerHTML = loc
      ? `<strong>${regions[loc]} · ${measures[metric]}</strong><div class="labscroll"><svg viewBox="0 0 ${82 * data.length} 210" style="min-width:${73 * data.length}px"><polyline points="${data.map((v, j) => [41 + j * 82, 12 + v * 7]).join(" ")}" fill="none" stroke="#138aaa" stroke-width="2"/>${data.map((v, j) => `<circle cx="${41 + j * 82}" cy="${12 + v * 7}" r="4" fill="#007fa9"/><text text-anchor="middle" x="${41 + j * 82}" y="${5 + v * 7}">${v}</text><text x="${41 + j * 82}" y="195" text-anchor="middle">${periods[j]}</text>`).join("")}</svg></div>`
      : "";
    const rankingTable = $("#rankingLab"),
      head = `<thead><tr><th>#</th><th>${t("選擇縣市", "Select region")}</th>${measures.map((m) => `<th>${m}</th>`).join("")}</tr></thead>`;
    rankingTable.innerHTML =
      head +
      "<tbody>" +
      regions
        .map((name, i) => ({ name, i }))
        .slice(1)
        .sort((a, b) => rows[b.i][metric] - rows[a.i][metric])
        .map(
          ({ name, i }) =>
            `<tr ${i === loc ? 'class="chosen"' : ""}><td>${ranking(date, metric, i)}</td><td><button data-loc="${i}">${name}</button></td>${rows[i].map((v, k) => `<td>${format(v, k)}</td>`).join("")}</tr>`,
        )
        .join("") +
      "</tbody>";
  }
  $("#rankingLab").onclick = (e) => {
    if (e.target.dataset.loc) {
      place.selectedIndex = +e.target.dataset.loc;
      draw();
      place.scrollIntoView({ block: "center" });
    }
  };
  place.onchange = period.onchange = draw;
  const play = $("#playLab");
  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = t("播放年份", "Play years");
  }
  play.onclick = () => {
    if (timer) {
      stop();
      return;
    }
    play.textContent = t("暫停", "Pause");
    if (period.selectedIndex === periods.length - 1) period.selectedIndex = 0;
    draw();
    timer = setInterval(() => {
      period.selectedIndex++;
      draw();
      if (period.selectedIndex >= periods.length - 1) stop();
    }, 1300);
  };
  period.onchange = () => {
    stop();
    draw();
  };
  document.addEventListener("visibilitychange", stop);
  draw();
})();
