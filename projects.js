// Only the local workspace reads project IDs. Shared graph URLs carry no project state.
const projects = (() => {
  const uid = () => crypto.randomUUID();
  const allProjects = () =>
    load("labProjects", null) ?? [
      {
        id: "inbox",
        name: "未分類筆記",
        question: "",
        maps: [],
        notes: load("notes", []),
      },
    ];
  const get = (id) => allProjects().find((p) => p.id === id);
  function write(items) {
    if (!save("labProjects", items)) return false;
    return true;
  }
  function change(id, action) {
    const items = allProjects();
    const p = items.find((x) => x.id === id);
    if (!p) {
      alert("這個專案已被移除，請重新選擇。");
      return false;
    }
    action(p);
    return write(items);
  }
  function create(name, question = "") {
    const p = {
      name: name.trim(),
      question: question.trim(),
      id: uid(),
      notes: [],
      maps: [],
    };
    if (!p.name || !write([...allProjects(), p])) return;
    return p.id;
  }
  function options(el, id) {
    el.replaceChildren();
    for (const p of allProjects())
      el.add(new Option(p.name + " · " + p.notes.length + " 筆", p.id));
    el.value = get(id) ? id : "inbox";
  }
  const graphURL = (p, m) =>
    m.page + m.hash + "&project=" + encodeURIComponent(p.id);
  const fields = `<div class="duo"><label>哪一天？<input name="date" type="date" required></label><label>要記什麼？<select name="kind"><option>證據</option><option>註解</option><option>待查問題</option></select></label></div>
 <label>標題<input name="title" maxlength="100" required pattern=".*\\S.*" placeholder="這筆資料能確認什麼？"></label>
 <label>來源網址<input type="url" pattern="https?://.+" name="url" placeholder="https://"></label>
 <label>你查到了什麼？<textarea rows="3" name="body" maxlength="6000" required placeholder="原文寫了什麼？哪些部分仍無法確認？"></textarea></label>
 <div class="duo"><label>跟原來的說法一致嗎？<select name="rating"><option>待查證</option><option>可佐證</option><option>有矛盾</option></select></label>
 <label>你有多確定？<select name="confidence"><option>未評估</option><option>低</option><option>中</option><option>高</option></select></label></div>
 <label>跟哪一筆有關？<select name="parent"></select></label>
 <label>兩筆資料有什麼關係？<input name="reason" maxlength="300" placeholder="例如，兩篇報導引用了同一份公告"></label>`;
  function prepare(form, p, n = {}) {
    form.reset();
    const f = form.elements;
    const excluded = new Set([n.id]);
    for (let size = -1; size !== excluded.size; ) {
      size = excluded.size;
      for (const item of p.notes)
        if (excluded.has(item.parent)) excluded.add(item.id);
    }
    f.parent.replaceChildren(new Option("暫時不連到其他筆記", ""));
    for (const item of p.notes)
      if (!excluded.has(item.id)) f.parent.add(new Option(item.title, item.id));
    const d = new Date();
    f.date.value = new Date(d - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
    for (const key of Object.keys(n))
      if (f.namedItem(key)) f.namedItem(key).value = n[key];
    f.kind.onchange = () => {
      f.url.required = f.kind.value === "證據";
      f.url.placeholder = f.url.required ? "貼上實際資料的完整網址" : "可留空";
    };
    f.kind.onchange();
  }
  function addNote(p, form, extra = {}) {
    const note = {
      id: uid(),
      ...extra,
      ...Object.fromEntries(new FormData(form)),
    };
    if (note.url && !/^https?:\/\//.test(note.url))
      throw Error("Invalid source");
    if (!p.notes.some((n) => n.id === note.parent)) note.parent = "";
    const at = p.notes.findIndex((n) => n.id === note.id);
    if (at >= 0) p.notes[at] = note;
    else p.notes.push(note);
  }
  const put = (root, tag, label, action) => {
    const el = document.createElement(tag);
    el.textContent = label;
    if (action) el.onclick = action;
    root.append(el);
    return el;
  };
  function drawDesk() {
    const form = $("#note"),
      select = $("#projectPick");
    let pid =
      new URLSearchParams(location.hash.slice(1)).get("project") || "inbox";
    let editing;
    form.querySelector(".noteFields").innerHTML = fields;
    function edit(n = {}) {
      editing = n;
      prepare(form, get(pid), n);
      $("#noteTitle").textContent = n.id ? "編輯紀錄" : "新增紀錄";
      $("#cancelEdit").hidden = !n.id;
      $("#submitNote").textContent = n.id ? "儲存修改" : "加入時間線";
      $("#linkedTool").textContent = n.toolName
        ? "查詢工具 · " + n.toolName
        : "";
    }
    $("#cancelEdit").onclick = () => edit();
    function draw() {
      if (!get(pid)) pid = "inbox";
      const p = get(pid),
        notes = p.notes.sort((a, b) => a.date.localeCompare(b.date));
      history.replaceState(null, "", "#project=" + encodeURIComponent(pid));
      options(select, pid);
      $("#projectQuestion").textContent =
        p.question || "先貼一個公開網址，再寫下你從中查到什麼。";
      $("#editProject").hidden = $("#removeProject").hidden = pid === "inbox";
      $("#graphStart").href = "index.html#project=" + encodeURIComponent(pid);
      const maps = $("#projectMaps");
      maps.replaceChildren();
      for (const m of [...p.maps].reverse()) {
        const row = put(maps, "div", "");
        put(row, "a", m.label + " · " + m.count + " 站").href = graphURL(p, m);
        put(row, "button", "移除圖譜", () => {
          if (
            confirm("從專案移除這張圖譜？紀錄會保留。") &&
            change(pid, (x) => (x.maps = x.maps.filter((v) => v.id !== m.id)))
          )
            draw();
        });
      }
      edit();
      $("#timeline").textContent = notes.length
        ? ""
        : "新增第一筆紀錄後，這裡會依日期排列。";
      const events = $("#eventsList");
      events.replaceChildren();
      for (const n of notes) {
        const entry = put(events, "li", "");
        put(entry, "time", n.date);
        put(entry, "button", n.title, () =>
          document.getElementById(n.id).scrollIntoView({ block: "center" }),
        );
        put(
          entry,
          "small",
          [n.kind, n.rating, n.toolName].filter(Boolean).join(" · "),
        );
      }
      $("#eventsLab").disabled = !notes.length;
      $("#printLab").disabled = $("#export").disabled =
        !notes.length && !p.maps.length;
      const graph = $("#graph");
      graph.textContent = notes.length
        ? ""
        : "在「跟哪一筆有關？」選另一篇筆記，這裡就會把兩篇連起來。";
      const seen = new Set();
      function branch(parent, container) {
        for (const n of notes.filter((n) => n.parent === parent)) {
          if (seen.has(n.id)) continue;
          seen.add(n.id);
          const div = put(container, "div", "");
          put(div, "button", n.title, () =>
            document.getElementById(n.id).scrollIntoView({ block: "center" }),
          );
          branch(n.id, div);
        }
      }
      branch("", graph);
      for (const n of notes) {
        const el = put($("#timeline"), "div", "");
        el.id = n.id;
        el.className = "box entry";
        put(
          el,
          "small",
          [
            n.date,
            n.kind || "證據",
            n.rating,
            "信心 " + (n.confidence || "未評估"),
          ].join(" · "),
        );
        put(el, "h3", n.title);
        if (n.tool) {
          const m = p.maps.find((x) => x.id === n.mapId);
          const tool = put(
            el,
            "a",
            "工具 · " + (n.from ? n.from + " → " : "") + n.toolName,
          );
          tool.className = "toolReturn";
          tool.href = m
            ? graphURL(p, m)
            : "index.html#tool=" +
              encodeURIComponent(n.tool) +
              "&project=" +
              pid;
        }
        if (/^https?:\/\//.test(n.url)) {
          const a = put(el, "a", new URL(n.url).hostname);
          a.href = n.url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        }
        put(el, "p", n.body);
        if (n.reason) put(el, "p", "兩筆資料有什麼關係？ · " + n.reason);
        const ref = notes.find((x) => x.id === n.parent);
        if (ref)
          put(el, "button", "引用 " + ref.title, () =>
            document.getElementById(ref.id).scrollIntoView({ block: "center" }),
          );
        const actions = put(el, "div", "");
        actions.className = "rowActions";
        put(actions, "button", "編輯", () => {
          edit(n);
          form.scrollIntoView({ block: "start" });
          form.elements.title.focus({ preventScroll: true });
        });
        put(actions, "button", "刪除", () => {
          if (!confirm("刪除這筆紀錄並解除其他紀錄對它的引用？")) return;
          if (
            change(pid, (x) => {
              x.notes = x.notes.filter((v) => v.id !== n.id);
              for (const v of x.notes) if (v.parent === n.id) v.parent = "";
            })
          )
            draw();
        });
      }
    }
    select.onchange = () => {
      pid = select.value;
      draw();
    };
    const modal = $("#projectDialog"),
      details = $("#projectForm");
    function open(isEdit) {
      const p = get(pid);
      $("#manageTitle").textContent = isEdit ? "編輯專案" : "建立調查專案";
      details.elements.name.value = isEdit ? p.name : "";
      details.elements.question.value = isEdit ? p.question : "";
      details.onsubmit = (e) => {
        e.preventDefault();
        const { name, question } = Object.fromEntries(new FormData(details));
        if (!name.trim()) return;
        if (isEdit) {
          if (
            !change(pid, (p) =>
              Object.assign(p, { name: name.trim(), question }),
            )
          )
            return;
        } else {
          const id = create(name, question);
          if (!id) return;
          pid = id;
        }
        modal.close();
        draw();
      };
      modal.showModal();
    }
    $("#addProject").onclick = () => open(false);
    $("#editProject").onclick = () => open(true);
    $("#cancelProject").onclick = () => modal.close();
    $("#removeProject").onclick = () => {
      const p = get(pid);
      if (
        confirm(
          "刪除「" +
            p.name +
            "」及其中 " +
            p.notes.length +
            " 筆紀錄和 " +
            p.maps.length +
            " 張圖譜？此操作無法復原。",
        ) &&
        write(allProjects().filter((x) => x.id !== pid))
      )
        draw();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      if (change(pid, (p) => addNote(p, form, editing))) draw();
    };
    $("#printLab").onclick = () => {
      const p = get(pid),
        notes = [...p.notes].sort((a, b) => a.date.localeCompare(b.date));
      const report = document.createElement("article");
      report.id = "printReport";
      put(report, "small", "OSINT Lab · " + new Date().toLocaleDateString());
      put(report, "h1", p.name);
      put(report, "p", p.question);
      for (const m of p.maps)
        put(
          report,
          "p",
          m.label + " · " + new URL(graphURL(p, m), location.href).href,
        );
      for (const [i, n] of notes.entries()) {
        const block = put(report, "section", "");
        put(block, "h2", i + 1 + ". " + n.title);
        put(
          block,
          "small",
          [n.date, n.kind, n.rating, n.confidence, n.toolName]
            .filter(Boolean)
            .join(" · "),
        );
        put(block, "p", n.body);
        if (n.url) put(block, "p", n.url);
        if (n.parent)
          put(
            block,
            "p",
            "→ " + (notes.find((x) => x.id === n.parent)?.title || ""),
          );
        if (n.reason) put(block, "p", n.reason);
      }
      document.body.append(report);
      try {
        window.print();
      } finally {
        report.remove();
      }
    };
    $("#eventsLab").onclick = () => {
      const list = $("#eventsList");
      list.hidden = !list.hidden;
      $("#eventsLab").setAttribute("aria-expanded", !list.hidden);
    };

    $("#export").onclick = () => {
      const p = get(pid),
        notes = p.notes.sort((a, b) => a.date.localeCompare(b.date));
      const clean = (s) =>
        String(s || "")
          .replace(/[\\`*_[\]<>#|~!]/g, "\\$&")
          .replace(/\n/g, "\n> ");
      const md = [
        "# " + clean(p.name),
        clean(p.question),
        "## 探索圖譜",
        ...p.maps.map(
          (m) =>
            "[" +
            clean(m.label) +
            "](" +
            new URL(m.page + m.hash, location.href).href +
            ")",
        ),
        "## 調查紀錄",
        ...notes.map((n, i) =>
          [
            "### " + (i + 1) + ". " + n.date + " " + clean(n.title),
            [
              n.kind || "證據",
              n.rating,
              "信心 " + (n.confidence || "未評估"),
              clean((n.from ? n.from + " → " : "") + (n.toolName || "")),
            ]
              .filter(Boolean)
              .join(" · "),
            n.url ? "<" + new URL(n.url).href + ">" : "",
            clean(n.body),
            n.parent
              ? "引用 [" + (notes.findIndex((x) => x.id === n.parent) + 1) + "]"
              : "",
            clean(n.reason),
          ]
            .filter(Boolean)
            .join("\n\n"),
        ),
      ];
      const a = document.createElement("a");
      a.download = "osint-report.md";
      a.href = URL.createObjectURL(
        new Blob([md.join("\n\n")], { type: "text/markdown;charset=utf-8" }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    draw();
    window.addEventListener("hashchange", () => {
      pid = new URLSearchParams(location.hash.slice(1)).get("project");
      draw();
    });
  }
  if ($("#note")) drawDesk();
  return { get, change, uid, create, fields, options, put, prepare, addNote };
})();
