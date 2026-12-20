(() => {
  const en = document.documentElement.lang === "en",
    t = (a, b) => (en ? b : a);
  const base = new URL("vendor/", document.currentScript.src);
  const stamp = (d) => d.replaceAll("-", "");
  $("#lookup").onclick = async () => {
    const results = $("#archiveResults");
    results.replaceChildren();
    let target;
    try {
      target = new URL($("#archiveURL").value);
      if (
        !/^https?:$/.test(target.protocol) ||
        target.username ||
        target.password ||
        !target.hostname.includes(".") ||
        target.search ||
        target.hash ||
        !$("#dateA").value ||
        !$("#dateB").value
      )
        throw Error();
    } catch {
      results.textContent = t(
        "請填寫兩個日期，以及不含帳密、查詢參數和片段的公開網址。",
        "Enter two dates and a public URL without credentials, query or fragment.",
      );
      return;
    }
    results.append(
      t(
        "打開存檔核對實際時間，再把兩個版本貼到下方。",
        "Check the capture dates, then paste the two texts below.",
      ),
    );
    for (const id of ["A", "B"]) {
      const day = stamp($("#date" + id).value);
      const a = document.createElement("a");
      a.textContent = id + " · " + day + t(" 附近的存檔", " nearest capture");
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.href = "https://web.archive.org/web/" + day + "/" + target.href;
      results.append(a);
      const api = new URL("https://archive.org/wayback/available");
      api.search = new URLSearchParams({ url: target.href, timestamp: day });
      fetch(api, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(9000),
      })
        .then((r) => r.json())
        .then((data) => {
          const hit = data.archived_snapshots?.closest;
          if (!hit?.available || !/^\d{14}$/.test(hit.timestamp)) return;
          a.href =
            "https://web.archive.org/web/" + hit.timestamp + "/" + target.href;
          a.textContent =
            id +
            " · " +
            hit.timestamp.slice(0, 8) +
            " " +
            hit.timestamp.slice(8, 10) +
            ":" +
            hit.timestamp.slice(10, 12) +
            " UTC";
        })
        .catch(() => {});
    }
  };
  const line = (box, result, tag = "p") => {
    const p = document.createElement(tag);
    p.textContent = result;
    box.append(p);
    return p;
  };
  const different = $("#differences");
  $("#runDiff").onclick = () => {
    const split = (id) =>
      $("#text" + id)
        .value.split(/\r?\n|(?<=[。？！])|(?<=[.?!])\s+/)
        .map((x) => x.trim())
        .filter(Boolean);
    const a = split("A"),
      b = split("B");
    different.replaceChildren();
    if (!a.length || !b.length || a.length > 2500 || b.length > 2500) {
      different.textContent = t(
        "請兩欄都輸入文字，每欄最多 2,500 句。",
        "Enter up to 2,500 sentences on each side.",
      );
      return;
    }
    const n = a.length,
      m = b.length;
    const lcs = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        lcs[i][j] =
          a[i] === b[j]
            ? lcs[i + 1][j + 1] + 1
            : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    line(
      different,
      t("新增 ", "Added ") +
        (m - lcs[0][0]) +
        t(" 句，刪除 ", " · Removed ") +
        (n - lcs[0][0]) +
        t(" 句。保留原文供對照。", " · Original context included."),
    );
    for (let i = 0, j = 0; i < n || j < m; ) {
      if (i < n && j < m && a[i] === b[j]) {
        line(different, a[i]);
        i++;
        j++;
      } else if (i < n && (j === m || lcs[i + 1][j] >= lcs[i][j + 1]))
        line(different, "− " + a[i++], "del");
      else line(different, "+ " + b[j++], "ins");
    }
  };
  $("#demoDiff").onclick = () => {
    const shared = t("申請須知。", "How to apply.\n");
    $("#textA").value =
      shared + t("五月一日截止。", "Applications close on May 1.");
    $("#textB").value =
      shared +
      t(
        "五月十日截止。只接受線上申請。",
        "Applications close on May 10. Submit online only.",
      );
    $("#runDiff").click();
  };
  let pdfjs, exif;
  function valid(f) {
    if (!f || f.size > 30 * 1024 * 1024)
      throw Error(t("請選擇 30 MB 以內的檔案。", "Choose a file up to 30 MB."));
  }
  async function pdf(f) {
    valid(f);
    pdfjs ??= await import(new URL("pdf.min.mjs", base));
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdf.worker.min.mjs",
      base,
    ).href;
    return pdfjs.getDocument({
      data: await f.arrayBuffer(),
      isEvalSupported: false,
      useSystemFonts: true,
      disableFontFace: true,
      stopAtErrors: false,
    }).promise;
  }
  async function rows(doc, page) {
    const p = await doc.getPage(page);
    const content = await p.getTextContent(),
      vp = p.getViewport({ scale: 1 });
    const words = content.items
      .filter((i) => i.str?.trim())
      .map((i) => {
        const [, , , , x, y] = pdfjs.Util.transform(vp.transform, i.transform);
        return { x, y, end: x + i.width, text: i.str.trim() };
      })
      .sort((a, b) => a.y - b.y);
    const groups = [];
    for (const w of words) {
      let r = groups.at(-1);
      if (!r || Math.abs(r[0].y - w.y) > 3) {
        r = [];
        groups.push(r);
      }
      r.push(w);
    }
    return groups.map((r) => r.sort((a, b) => a.x - b.x));
  }
  const fileMessage = t(
    "無法讀取。請確認檔案未加密。掃描頁需先做文字辨識。",
    "Cannot read text. Check for encryption. Scans require OCR.",
  );
  for (const id of ["A", "B"])
    $("#doc" + id).onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const dst = $("#text" + id);
      dst.value = "";
      different.textContent = t("讀取中…", "Reading…");
      try {
        valid(f);
        let text = "";
        if (/\.pdf$/i.test(f.name)) {
          const doc = await pdf(f);
          try {
            if (doc.numPages > 100) throw Error();
            for (let i = 1; i <= doc.numPages; i++)
              text +=
                (await rows(doc, i))
                  .map((r) => r.map((w) => w.text).join(" "))
                  .join("\n") + "\n";
          } finally {
            await doc.destroy();
          }
        } else {
          text = await f.text();
          if (/\.html?$/i.test(f.name))
            text = text
              .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
              .replace(/<[^>]*>/g, " ");
        }
        if (!text.trim()) throw Error();
        dst.value = text;
        different.textContent = "";
      } catch {
        different.textContent =
          t(
            "文件上限 30 MB、PDF 上限 100 頁。",
            "Up to 30 MB or 100 PDF pages. ",
          ) + fileMessage;
      }
    };
  $("#photoLab").onchange = async (e) => {
    const out = $("#photoInfo");
    out.replaceChildren();
    try {
      const f = e.target.files[0];
      valid(f);
      exif ??= new Promise((ok, fail) => {
        const s = document.createElement("script");
        s.src = new URL("exifr.js", base);
        s.onload = ok;
        s.onerror = fail;
        document.head.append(s);
      });
      await exif;
      const data = await window.exifr.parse(f, { reviveValues: false });
      const items = {
        Make: t("廠牌", "Make"),
        Model: t("機型", "Model"),
        DateTimeOriginal: t("原始時間", "Original date"),
        OffsetTimeOriginal: t("時區", "UTC offset"),
        Software: t("軟體", "Software"),
        ExposureTime: t("曝光時間（秒）", "Exposure (s)"),
        ISO: "ISO",
        FNumber: t("光圈", "Aperture"),
        latitude: t("緯度", "Latitude"),
        longitude: t("經度", "Longitude"),
      };
      for (const [k, name] of Object.entries(items))
        if (data?.[k] != null)
          line(out, name + "　" + String(data[k]).slice(0, 220));
      if (!out.childElementCount)
        line(
          out,
          t("沒有可讀的拍攝資訊。", "No readable camera fields found."),
        );
    } catch {
      out.textContent = t(
        "無法解析，請試用 30 MB 以內的原始 JPEG 檔。",
        "Try an original JPEG file under 30 MB.",
      );
    }
  };
  let result = [],
    version = 0;
  const status = $("#pdfStatus"),
    save = $("#exportLab"),
    table = $("#pdfTable");
  function reset() {
    version++;
    save.disabled = true;
    result = [];
    table.replaceChildren();
    status.textContent = "";
  }
  for (const id of ["pdfLab", "pdfPage", "pdfGap"]) $("#" + id).oninput = reset;
  $("#extractLab").onclick = async () => {
    reset();
    const id = version;
    status.textContent = t("正在擷取文字…", "Extracting…");
    let doc;
    try {
      const page = $("#pdfPage").valueAsNumber,
        gap = $("#pdfGap").valueAsNumber;
      doc = await pdf($("#pdfLab").files[0]);
      if (
        !Number.isInteger(page) ||
        page < 1 ||
        page > doc.numPages ||
        !(gap >= 0)
      )
        throw Error();
      const groups = await rows(doc, page);
      if (id !== version) return;
      const data = groups.map((group) => {
        const cells = [];
        let last;
        for (const word of group) {
          if (!last || word.x - last.end > gap) cells.push({ ...word });
          else cells.at(-1).text += " " + word.text;
          last = word;
        }
        return cells;
      });
      if (!data.length) throw Error();
      const prototype = data.reduce((a, b) => (a.length >= b.length ? a : b));
      const matrix = data.map((cells) => {
        const row = Array(prototype.length).fill("");
        let from = 0;
        for (const [idx, c] of cells.entries()) {
          let best = from;
          for (
            let j = from + 1;
            j <= prototype.length - (cells.length - idx);
            j++
          )
            if (
              Math.abs(prototype[j].x - c.x) < Math.abs(prototype[best].x - c.x)
            )
              best = j;
          row[best] = c.text;
          from = best + 1;
        }
        return row;
      });
      if (matrix.length * prototype.length > 60000) throw Error();
      result = matrix;
      for (const row of result) {
        const tr = table.insertRow();
        for (const v of row) tr.insertCell().textContent = v;
      }
      save.disabled = false;
      status.textContent =
        t("頁次 ", "Page ") +
        page +
        " / " +
        doc.numPages +
        " · " +
        result.length +
        " × " +
        prototype.length;
    } catch {
      if (id === version)
        status.textContent =
          t(
            "請檢查頁碼和檔案（30 MB 以內）。",
            "Check file (up to 30 MB) and page number. ",
          ) + fileMessage;
    } finally {
      if (doc) await doc.destroy();
    }
  };
  save.onclick = () => {
    const safe = (s) =>
      '"' +
      (/^[=+@\-\t\r]/.test(s) && !/^-?\d+(?:\.\d+)?$/.test(s) ? "'" : "") +
      s.replaceAll('"', '""') +
      '"';
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        ["\ufeff" + result.map((r) => r.map(safe).join(",")).join("\r\n")],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    a.download = "table.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
})();
