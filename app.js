let $ = (id) => document.getElementById(id),
  DAYS = ["월", "화", "수", "목", "금", "토"],
  PEOPLE = [],
  DEFAULT_PAGE = "00000000-0000-4000-8000-000000000001",
  START = 540,
  END = 1260;

let DEFAULT_COLORS = {},
  SWATCHES = [
    "#389677",
    "#5685d0",
    "#9b73ce",
    "#d39752",
    "#d16d85",
    "#758b4f",
    "#409da5",
    "#818b9d",
  ];

const THEMES = {
  modern: ["Modern Light", "#f3f5f9", "#dcefe7", "#e1ebfb", "#eee4fa"],
  apple: ["Apple Minimal", "#f7f7f8", "#e2f2de", "#e1edff", "#f7e6ec"],
  warm: ["Warm Family", "#f3eee6", "#dce7cb", "#d8e6ee", "#efd9c9"],
  dark: ["Premium Dark", "#202a39", "#396557", "#385681", "#644e80"],
  outline: ["Outline Planner", "#f7f8fa", "#e0f0e8", "#e4ecfa", "#f0e7fa"],
};

const CARD_STYLES = {
  auto: ["테마 기본값", "테마에 맞춰 자동 선택"],
  filled: ["Filled", "파스텔 배경 + 좌측 강조선"],
  outline: ["Outline", "흰색/패널 배경 + 컬러 테두리"],
  minimal: ["Minimal", "패널 배경 + 좌측 강조선"],
};

const PAPER_STYLES = {
  outline: ["Outline Planner", "컬러 테두리와 시간 띠"],
  modern: ["Modern Paper", "부드러운 파스텔 카드"],
  classic: ["Classic Grid", "진한 격자와 파스텔 카드"],
  mono: ["Monochrome", "흑백 프린터용"],
};

const validCard = (v) => (Object.hasOwn(CARD_STYLES, v) ? v : "auto");

const effectiveCard = (theme, style) =>
  validCard(style) === "auto"
    ? theme === "outline"
      ? "outline"
      : "filled"
    : style;

function decodePrefs(v = {}) {
  const raw = v.colors || {},
    theme =
      v.theme === "modern" && raw._ow_theme === "outline"
        ? "outline"
        : Object.hasOwn(THEMES, v.theme)
          ? v.theme
          : "modern";
  return {
    theme: theme,
    scale: Number(v.scale) || 1,
    cardStyle: validCard(v.cardStyle ?? raw._ow_card_style),
    colors: Object.fromEntries(
      PEOPLE.map((p) => [p, hex(raw[p], DEFAULT_COLORS[p])]),
    ),
  };
}

const ICONS = {
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2m4 0h2m-8 3h2"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M12 2l2 3 3 .4 2-1 2 3-1.4 2.6.4 3 2 2-2 3-3-.3-2 1.5L14 22h-4l-1-3-2-1.5-3 .3-2-3 2-2 .4-3L3 7l2-3 3 1 2-3z"/>',
  full: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  exit: '<path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};

const icon = (n) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );

const readLocal = (k, f) => {
  try {
    return JSON.parse(localStorage.getItem(ns + k)) ?? f;
  } catch {
    return f;
  }
};

const writeLocal = (k, v) => {
  try {
    localStorage.setItem(ns + k, JSON.stringify(v));
  } catch {}
};

const demo = new URLSearchParams(location.search).has("demo"),
  config = window.OURWEEK;

const ns =
  "ow4:" +
  location.pathname.replace(/index[.]html$/, "") +
  ":" +
  (demo ? "demo" : config?.url) +
  ":";

const week = [...DAYS, "일"],
  hours = () => (END - START) / 60;

let step = 10,
  board,
  db,
  personal = readLocal("design", {}),
  snapshot;

const label = (id) =>
  id === "*"
    ? "가족 전체"
    : id
        .split(",")
        .map((x) => board.members.find((m) => m.id === x)?.name || "?")
        .join(" · ");

function initial() {
  return {
    format: "ourweek/2",
    title: "Our Week",
    members: [],
    days: week.slice(0, 6),
    start: 540,
    end: 1260,
    step: 10,
    pages: [
      {
        id: DEFAULT_PAGE,
        name: "기본 시간표",
      },
    ],
    events: [],
    prefs: {
      theme: "modern",
      cardStyle: "auto",
      colors: {},
    },
  };
}

function sample() {
  const d = initial();
  d.members = ["하늘", "바다", "봄"].map((name, i) => ({
    id: "m" + i,
    name: name,
  }));
  d.events = [
    "수영",
    "독서 모임",
    "피아노",
    "농구",
    "도서관",
    "가족 산책",
    "미술",
    "영어",
    "과학 교실",
    "발레",
    "장보기",
    "점심 약속",
  ].map((title, i) => ({
    id: "e" + i,
    title: title,
    page_id: DEFAULT_PAGE,
    person_name: ["m0", "m1", "m2", "m0,m1", "m1", "*"][i % 6],
    day_of_week: week[i % 6],
    start_time: time(600 + (i % 3) * 60 + Math.floor(i / 6) * 300),
    end_time: time(690 + (i % 3) * 60 + Math.floor(i / 6) * 300),
  }));
  return {
    rev: 1,
    doc: d,
  };
}

function apply(row) {
  if (row.doc?.format && row.doc.format !== "ourweek/2")
    throw Error("호환되지 않는 데이터 버전입니다.");
  revision = row.rev;
  snapshot = structuredClone(row);
  board = structuredClone(row.doc || initial());
  pages = board.pages;
  events = board.events;
  DAYS = board.days;
  START = board.start;
  END = board.end;
  step = board.step;
  PEOPLE = [...board.members.map((m) => m.id), "*"];
  DEFAULT_COLORS = Object.fromEntries(
    PEOPLE.map((p, i) => [
      p,
      p === "*" ? "#d39752" : SWATCHES[i % SWATCHES.length],
    ]),
  );
  prefs = decodePrefs({
    ...board.prefs,
    ...personal,
    colors: {
      ...board.prefs.colors,
      ...personal.colors,
    },
  });
  PEOPLE.includes(filter) || (filter = "all");
  DAYS.includes(mobileDay) || (mobileDay = DAYS[0]);
  pages.some((p) => p.id === active) || (active = pages[0].id);
  $("ev-day").innerHTML = DAYS.map((d) => option(d, d + "요일")).join("");
  document.title = document.querySelector("h1").textContent = board.title;
  $("range").textContent = time(START) + " – " + time(END);
  document.documentElement.style.setProperty("--cols", DAYS.length);
  document.documentElement.style.setProperty("--hours", hours());
  ready = !!row.doc;
  secure = {
    enabled: true,
    setup: !ready,
  };
  guardUI();
  render();
  if (ready && $("house").open && !$("first").hidden) $("house").close();
  if (ready)
    notice(
      demo
        ? "체험용 시간표 · 이 브라우저에만 저장됩니다. 관리자 버튼으로 편집을 체험하세요."
        : "",
    );
  else {
    notice("관리자 버튼에서 최초 설정을 완료하세요.");
    $("house").open || family();
  }
}

async function rpc(op, args = {}) {
  const { data: data, error: error } = await db.rpc("ow_action", {
    op: op,
    session_id: token || null,
    ...args,
  });
  if (error || data?.error) throw Error(error?.message || data.error);
  return data;
}

async function readBoard() {
  if (demo) return readLocal("data", sample());
  const { data: data, error: error } = await db
    .from("ow_board")
    .select("*")
    .single();
  if (error) throw Error(error.message);
  return data;
}

async function load() {
  if (busy) return;
  const seq = ++loadSeq;
  try {
    const row = await readBoard();
    if (seq !== loadSeq || busy) return;
    if (!ready && board && !row.doc && $("house").open) return;
    if (row.rev !== revision || !ready) {
      if (ready && document.querySelector("dialog[open]")) {
        status("새 변경 있음");
        return;
      }
      apply(row);
    }
    status(demo ? "데모" : "연결됨", "ok");
  } catch (e) {
    status("연결 실패", "bad");
    notice("연결과 설치 상태를 확인하세요. " + e.message);
  }
}

async function startBoard() {
  guardUI();
  setWritable();
  if (!demo && !config) {
    location.replace("setup.html");
    return;
  }
  if (demo) window.addEventListener("storage", load);
  else
    try {
      await new Promise((ok, no) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
        s.onload = ok;
        s.onerror = no;
        document.head.append(s);
      });
      db = window.supabase.createClient(config.url, config.key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
      db.channel("ourweek4")
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "ow_board",
          },
          load,
        )
        .subscribe();
    } catch {
      notice("연결 설정 또는 인터넷을 확인하세요.");
      return;
    }
  await load();
  setInterval(load, 3e4);
  document.addEventListener(
    "close",
    () => {
      document.querySelector("dialog[open]") || load();
    },
    true,
  );
}

function lockNow() {
  !demo && token && rpc("logout").catch(() => {});
  token = "";
  clearUndo();
  document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  guardUI();
  render();
}

const expired = () => token && Date.now() - last > 6e5;

setInterval(() => {
  expired() && lockNow();
}, 5e3);

for (const event of ["pointerdown", "keydown", "wheel"])
  document.addEventListener(
    event,
    () => {
      if (expired()) return lockNow();
      last = Date.now();
      if (token && !demo && last - touched > 6e4) {
        touched = last;
        rpc("touch").catch(lockNow);
      }
    },
    true,
  );

function login(change = false) {
  $("login").reset();
  $("heading").textContent = change ? "비밀번호 변경" : "관리자 편집";
  $("change").hidden = !change;
  $("err").textContent = "";
  $("auth").showModal();
  $("login").onsubmit = async (e) => {
    e.preventDefault();
    try {
      if (change && $("newPass").value !== $("checkPass").value)
        throw Error("비밀번호 확인이 다릅니다.");
      const r = await rpc(change ? "change" : "login", {
        secret: $("pw").value,
        replacement: $("newPass").value,
      });
      token = r.token;
      last = Date.now();
      $("login").reset();
      $("auth").close();
      guardUI();
      render();
    } catch (e) {
      $("err").textContent = e.message;
    }
  };
}

$("lock").onclick = () => {
  if (token) return lockNow();
  if (!ready) return board ? family() : location.reload();
  if (demo) {
    token = "local";
    last = Date.now();
    guardUI();
    render();
  } else login();
};

$("security").onclick = () =>
  demo ? alert("체험 모드에서는 비밀번호를 사용하지 않습니다.") : login(true);

// PostgreSQL jsonb and JavaScript may serialize keys in different orders.
function same(a, b) {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  );
}

function merge(base, next, remote) {
  const conflict = () => {
    throw Error(
      "같은 일정 또는 가족 설정이 변경됐습니다. 최신 내용을 확인하고 다시 시도하세요.",
    );
  };
  const meta = ({ events: events, ...rest }) => rest;
  (same(meta(base), meta(next)) && same(meta(base), meta(remote))) ||
    conflict();
  const map = new Map(remote.events.map((e) => [e.id, e]));
  for (const e of base.events) {
    const n = next.events.find((x) => x.id === e.id);
    if (same(n, e)) continue;
    same(map.get(e.id), e) || conflict();
    n ? map.set(e.id, n) : map.delete(e.id);
  }
  for (const n of next.events)
    base.events.some((e) => e.id === n.id) || map.set(n.id, n);
  return {
    ...remote,
    events: [...map.values()],
  };
}

async function perform(fn, dialog, message, undo) {
  expired() && lockNow();
  if (!writable() || busy || !ready) return;
  clearUndo();
  busy = true;
  loadSeq++;
  setWritable();
  try {
    await fn();
    let doc = {
      ...board,
      events: events,
      pages: pages,
    };
    const current = await readBoard();
    current.rev !== revision && (doc = merge(snapshot.doc, doc, current.doc));
    const row = {
      rev: current.rev + 1,
      doc: doc,
    };
    demo
      ? writeLocal("data", row)
      : await rpc("save", {
          expected: current.rev,
          payload: doc,
        });
    dialog?.close();
    apply(row);
    undo ? undo() : toast(message);
  } catch (e) {
    dialog?.close();
    apply(snapshot);
    alert(e.message);
  } finally {
    busy = false;
    setWritable();
    load();
  }
}

function choose(e) {
  const selected = (
    e?.person_name || (filter === "all" ? PEOPLE[0] : filter)
  ).split(",");
  $("targets").innerHTML = PEOPLE.map(
    (p) =>
      '<label><input type="checkbox" value="' +
      esc(p) +
      '" ' +
      (selected.includes(p) ? "checked " : "") +
      (writable() ? "" : "disabled") +
      ">" +
      esc(label(p)) +
      "</label>",
  ).join("");
  const inputs = [...$("targets").querySelectorAll("input")];
  function update() {
    $("ev-person").value = inputs
      .filter((i) => i.checked)
      .map((i) => i.value)
      .join(",");
    $("ev-person").onchange();
  }
  inputs.forEach(
    (i) =>
      (i.onchange = () => {
        i.checked &&
          inputs.forEach((j) => {
            (i.value === "*") !== (j.value === "*") && (j.checked = false);
          });
        update();
      }),
  );
  update();
}

function addMember(name = "", id = uid()) {
  const row = document.createElement("div");
  row.dataset.id = id;
  row.innerHTML =
    '<input aria-label="이름" required maxlength="30" placeholder="이름 또는 별명"><button type="button" class="btn" aria-label="위로">↑</button><button type="button" class="btn">삭제</button>';
  row.firstChild.value = name;
  row.children[1].onclick = () => {
    row.previousElementSibling && row.previousElementSibling.before(row);
  };
  row.lastChild.onclick = () => {
    if (events.some((e) => e.person_name.split(",").includes(id)))
      return alert("연결된 일정의 대상자를 먼저 변경하세요.");
    row.remove();
  };
  $("rows").append(row);
}

function family() {
  $("houseForm").reset();
  $("first").hidden = ready;
  $("warning").textContent = "";
  $("familyName").value = board.title;
  $("rows").replaceChildren();
  board.members.forEach((m) => addMember(m.name, m.id));
  ready || addMember();
  $("days").innerHTML = week
    .map(
      (d) =>
        '<label><input type="checkbox" value="' +
        d +
        '" ' +
        (DAYS.includes(d) ? "checked" : "") +
        ">" +
        d +
        "</label>",
    )
    .join("");
  for (const key of ["fromHour", "toHour"]) {
    $(key).innerHTML = Array.from(
      {
        length: 24,
      },
      (_, i) =>
        option(
          i + Number(key === "toHour"),
          time((i + Number(key === "toHour")) * 60),
        ),
    ).join("");
    $(key).value = (key === "fromHour" ? START : END) / 60;
  }
  $("interval").innerHTML = [5, 10, 15, 30, 60]
    .map((n) => option(n, n + "분"))
    .join("");
  $("interval").value = step;
  $("house").showModal();
}

$("plus").onclick = () => addMember();

$("family").onclick = () => {
  $("settings-dialog").close();
  family();
};

$("houseForm").onsubmit = async (e) => {
  e.preventDefault();
  const members = [...$("rows").children].map((r) => ({
    id: r.dataset.id,
    name: r.firstChild.value.trim(),
  }));
  const days = [...$("days").querySelectorAll(":checked")].map((x) => x.value);
  const start = 60 * +$("fromHour").value,
    end = 60 * +$("toHour").value,
    title = $("familyName").value.trim();
  const data = {
    members: members,
    days: days,
    start: start,
    end: end,
    title: title,
    step: +$("interval").value,
  };
  try {
    if (
      !title ||
      !members.length ||
      members.some((m) => !m.name) ||
      !days.length ||
      start >= end
    )
      throw Error("제목, 구성원, 요일과 시간 범위를 확인하세요.");
    if (
      events.some(
        (e) =>
          !days.includes(e.day_of_week) ||
          mins(e.start_time) < start ||
          mins(e.end_time) > end,
      )
    )
      throw Error("범위 밖에 기존 일정이 있습니다. 일정을 먼저 옮겨 주세요.");
    if (ready)
      return perform(
        () => {
          board = {
            ...board,
            ...data,
            prefs: decodePrefs(board.prefs),
          };
        },
        $("house"),
        "가족 설정을 저장했습니다.",
      );
    const replacement = $("pass").value;
    if (replacement !== $("again").value)
      throw Error("비밀번호 확인이 다릅니다.");
    const doc = {
      ...board,
      ...data,
    };
    const r = await rpc("setup", {
      secret: $("setupKey").value.trim(),
      replacement: replacement,
      payload: doc,
      expected: 0,
    });
    token = r.token;
    last = Date.now();
    $("houseForm").reset();
    $("house").close();
    apply({
      rev: r.rev,
      doc: doc,
    });
  } catch (e) {
    $("warning").textContent = e.message;
  }
};

$("reset-colors").onclick = () => {
  draftPrefs.colors = {
    ...DEFAULT_COLORS,
  };
  renderColorSettings();
  renderCardOptions();
};

$("reset").onclick = () => {
  personal = {};
  writeLocal("design", personal);
  $("settings-dialog").close();
  apply(snapshot);
};

$("publish").onclick = () => {
  confirm("선택한 테마와 카드, 색상을 가족 기본값으로 저장할까요?") &&
    perform(
      () => {
        board.prefs = structuredClone(draftPrefs);
      },
      $("settings-dialog"),
      "가족 기본값을 저장했습니다.",
    );
};

$("settings-form").onsubmit = (e) => {
  e.preventDefault();
  const defaults = decodePrefs(board.prefs);
  personal = {
    colors: {},
  };
  for (const k of ["theme", "cardStyle", "scale"])
    draftPrefs[k] !== defaults[k] && (personal[k] = draftPrefs[k]);
  for (const p of PEOPLE)
    draftPrefs.colors[p] !== defaults.colors[p] &&
      (personal.colors[p] = draftPrefs.colors[p]);
  device = {
    fit: $("fit-setting").checked,
    summary: $("show-summary-setting").checked,
    today: $("show-today-setting").checked,
  };
  writeLocal("design", personal);
  writeLocal(demo ? "ow2-demo-device-v21" : "ow2-device-v21", device);
  $("settings-dialog").close();
  apply(snapshot);
};

function download(name, value) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([value], {
      type: "application/json",
    }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
}

$("backup-btn").onclick = () => {
  $("settings-dialog").close();
  $("importFile").value = "";
  $("importMsg").textContent = "";
  $("vault").showModal();
};

$("export").onclick = () => {
  writable() &&
    download("OurWeek-4.json", JSON.stringify(snapshot.doc, null, 2));
};

$("importFile").onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (!file) return;
    const d = JSON.parse(await file.text()),
      old = d.format === "ourweek/1";
    const bad = () => {
      throw Error("백업 형식, 대상자 또는 시간을 확인하세요.");
    };
    (!["ourweek/1", "ourweek/2"].includes(d.format) ||
      !Array.isArray(d.pages) ||
      !Array.isArray(d.events) ||
      !d.pages.length ||
      (old && d.count !== d.events.length)) &&
      bad();
    const people = new Map(),
      pageIds = new Map(),
      extra = [],
      copies = [];
    function member(id, name) {
      if (!people.has(id)) {
        (typeof name === "string" && name.trim()) || bad();
        const m = {
          id: uid(),
          name: name,
        };
        extra.push(m);
        people.set(id, m.id);
      }
      return people.get(id);
    }
    if (!old) {
      if (!Array.isArray(d.members) || !d.members.length) bad();
      for (const m of d.members) {
        if (
          typeof m.id !== "string" ||
          !m.id ||
          m.id.includes(",") ||
          m.id === "*" ||
          people.has(m.id)
        )
          bad();
        member(m.id, m.name);
      }
    }
    for (const p of d.pages) {
      (typeof p.name === "string" &&
        p.name.trim() &&
        typeof p.id === "string" &&
        p.id &&
        !pageIds.has(p.id)) ||
        bad();
      const id = uid();
      pageIds.set(p.id, id);
      let name = p.name + " 사본",
        n = 1;
      while ([...pages, ...copies].some((p) => p.name === name))
        name = p.name + " 사본 " + ++n;
      copies.push({
        id: id,
        name: name,
      });
    }
    let start = START,
      end = END;
    const days = new Set(DAYS);
    const rows = d.events.map((x) => {
      const validTime = (value) =>
        typeof value === "string" &&
        /^(?:[01]\d|2[0-3]):[0-5]\d(?::00(?:\.0+)?)?$/.test(value);
      if (
        !validTime(x.start_time) ||
        !(validTime(x.end_time) || x.end_time === "24:00") ||
        typeof x.person_name !== "string"
      )
        bad();
      for (const k of [
        "memo",
        "pickup",
        "location",
        "font_family",
        "font_weight",
        "color",
      ])
        if (x[k] != null && typeof x[k] !== "string") bad();
      const s = mins(x.start_time),
        t = mins(x.end_time);
      (s >= 0 &&
        s < t &&
        t <= 1440 &&
        week.includes(x.day_of_week) &&
        pageIds.has(x.page_id) &&
        typeof x.title === "string") ||
        bad();
      days.add(x.day_of_week);
      start = Math.min(start, Math.floor(s / 60) * 60);
      end = Math.max(end, Math.ceil(t / 60) * 60);
      const ids = old
        ? x.person_name === "가족공통"
          ? ["*"]
          : x.person_name.split("&").map((n) => member(n, n))
        : x.person_name === "*"
          ? ["*"]
          : x.person_name.split(",").map((id) => people.get(id));
      ids.some((id) => !id) && bad();
      return {
        ...copyEvent(x, pageIds.get(x.page_id)),
        id: uid(),
        person_name: ids.join(","),
        color: hex(x.color),
        font_weight: x.font_weight === "bold" ? "bold" : "normal",
      };
    });
    if (
      !confirm(
        "구성원 " +
          extra.map((m) => m.name).join(", ") +
          " / " +
          copies.length +
          "개 페이지 / " +
          rows.length +
          "건을 사본으로 추가합니다. 전체 일정은 모든 구성원에게 표시됩니다. 계속할까요?",
      )
    )
      return;
    perform(
      () => {
        board.members.push(...extra);
        board.start = start;
        board.end = end;
        board.days = week.filter((d) => days.has(d));
        pages.push(...copies);
        events.push(...rows);
        active = copies[0].id;
      },
      $("vault"),
      "사본을 추가했습니다.",
    );
  } catch (err) {
    $("importMsg").textContent = err.message;
  }
};

let pages = [],
  events = [],
  prefs = {
    theme: "modern",
    cardStyle: "auto",
    colors: {
      ...DEFAULT_COLORS,
    },
  },
  device = readLocal(demo ? "ow2-demo-device-v21" : "ow2-device-v21", {
    fit: true,
    summary: false,
    today: false,
  }),
  active = readLocal(demo ? "ow2-demo-active" : "ow2-active", DEFAULT_PAGE),
  filter = readLocal("filter", "all"),
  mobileDay = week[new Date().getDay() - 1] || "월",
  viewWeek = readLocal("view", false),
  screen = false,
  ready = false,
  legacy = false,
  editing = null,
  editPage = null,
  pageMode = "create",
  draftPrefs = null,
  hour = 60,
  toastTimer,
  loadSeq = 0,
  busy = false,
  refreshTimer;

const pad = (n) => String(n).padStart(2, "0"),
  mins = (t) => {
    const [h, m] = String(t || "0:0")
      .split(":")
      .map(Number);
    return h * 60 + m;
  },
  time = (n) => `${pad(Math.floor(n / 60))}:${pad(n % 60)}`,
  shortTime = (t) => String(t || "").slice(0, 5),
  uid = () =>
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const currentDay = () => week[new Date().getDay() - 1] || null;

const currentMin = () => new Date().getHours() * 60 + new Date().getMinutes();

const hex = (x, f = "#818b9d") => (/^#[0-9a-f]{6}$/i.test(x || "") ? x : f);

let secure = null,
  token = "",
  last = 0,
  touched = 0,
  revision = 0,
  undoTimer,
  trial = "",
  trialState = {
    setup: true,
    enabled: true,
    idle: 10,
  };

const writable = () => !!secure && (!secure.enabled || !!token);

function guardUI() {
  document.body.classList.toggle("locked", !writable());
  $("lock").textContent = secure
    ? secure.setup
      ? "🔒 최초 설정"
      : secure.enabled
        ? token
          ? "🔓 편집 중"
          : "🔒 관리자"
        : "🔓 잠금 꺼짐"
    : "🔒 조회 전용";
  $("lock").classList.toggle("unlocked", writable());
}

function clearUndo() {
  clearTimeout(undoTimer);
  $("undo").hidden = true;
  $("restore").onclick = null;
}

function offerUndo(old, after) {
  const undoRev = revision;
  if (!writable()) return;
  clearUndo();
  clearTimeout(toastTimer);
  $("toast").hidden = true;
  $("undo").querySelector("span").textContent =
    old.title +
    (after
      ? " · " +
        after.day_of_week +
        "요일 " +
        shortTime(after.start_time) +
        " 이동"
      : " · 삭제됨");
  $("undo").hidden = false;
  undoTimer = setTimeout(clearUndo, 8e3);
  $("restore").onclick = () =>
    undoRev !== revision
      ? toast("일정이 변경되어 취소할 수 없습니다.")
      : perform(
          async () => {
            if (after) {
              const back = {
                day_of_week: old.day_of_week,
                start_time: old.start_time,
                end_time: old.end_time,
              };
              Object.assign(
                events.find((x) => x.id === old.id),
                back,
              );
            } else {
              events.push(old);
            }
          },
          null,
          "변경을 되돌렸습니다.",
        );
}

$("remove-page").onclick = () => {
  const target = active;
  if (
    target === DEFAULT_PAGE ||
    !confirm("이 시간표와 포함된 모든 일정을 삭제할까요? 되돌릴 수 없습니다.")
  )
    return;
  perform(
    async () => {
      pages = pages.filter((p) => p.id !== target);
      events = events.filter((e) => e.page_id !== target);
      active = DEFAULT_PAGE;
      writeLocal(demo ? "ow2-demo-active" : "ow2-active", active);
    },
    $("page-dialog"),
    "시간표를 삭제했습니다.",
  );
};

function rgb(h) {
  h = hex(h);
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function mix(a, b, w) {
  const x = rgb(a),
    y = rgb(b);
  return (
    "#" +
    x
      .map((n, i) =>
        Math.round(n * (1 - w) + y[i] * w)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

function luminance(h) {
  return rgb(h)
    .map((v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    })
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
}

function paint(e) {
  const c =
      e.use_custom_color || legacy
        ? hex(e.color)
        : hex(
            prefs.colors[e.person_name.split(",")[0]],
            DEFAULT_COLORS[e.person_name] || "#818b9d",
          ),
    dark = prefs.theme === "dark",
    bg = mix(c, dark ? "#202a39" : "#ffffff", dark ? 0.64 : 0.79),
    fg =
      luminance(bg) > 0.35 ? mix(c, "#172333", 0.72) : mix(c, "#ffffff", 0.8);
  return `--event-accent:${c};--event-bg:${bg};--event-fg:${fg}`;
}

function toast(s) {
  $("toast").textContent = s;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 5e3);
}

function status(s, kind = "") {
  $("sync").textContent = s;
  $("sync").className = "sync " + kind;
}

function notice(s) {
  $("notice").textContent = s;
  $("notice").hidden = !s;
}

function setWritable() {
  document
    .querySelectorAll("[data-write]")
    .forEach((el) => (el.disabled = !writable() || !ready || legacy || busy));
}

function render() {
  document.documentElement.dataset.theme = prefs.theme;
  document.documentElement.dataset.card = effectiveCard(
    prefs.theme,
    prefs.cardStyle,
  );
  renderPages();
  renderFilters();
  renderSummary();
  renderGrid();
  renderMobile();
  renderLegend();
  setWritable();
}

function renderPages() {
  $("pages").innerHTML =
    pages
      .map(
        (p) =>
          `<button class="page-tab" data-page="${esc(p.id)}" aria-selected="${p.id === active}">${esc(p.name)}</button>`,
      )
      .join("") +
    `<button class="add-page" id="new-page" data-write ${!ready || legacy || busy ? "disabled" : ""}>＋ 시간표 추가</button>`;
  $("pages")
    .querySelectorAll("[data-page]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          active = b.dataset.page;
          writeLocal(demo ? "ow2-demo-active" : "ow2-active", active);
          render();
        }),
    );
  $("new-page").onclick = () => openPage("create");
}

function renderFilters() {
  $("filters").innerHTML = [
    ["all", "전체"],
    ...PEOPLE.map((p) => [p, esc(label(p))]),
  ]
    .map(
      ([k, n]) =>
        `<button class="seg" data-filter="${k}" aria-pressed="${k === filter}">${k === "all" ? "" : `<i class="dot" style="background:${hex(prefs.colors[k])}"></i>`}${n}</button>`,
    )
    .join("");
  $("filters")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          filter = b.dataset.filter;
          writeLocal("filter", filter);
          renderFilters();
          renderGrid();
          renderMobile();
          renderSummary();
        }),
    );
}

function renderLegend() {
  $("legend").innerHTML = PEOPLE.map(
    (p) =>
      `<span><i class="dot" style="background:${hex(prefs.colors[p])}"></i>${esc(label(p))}</span>`,
  ).join("");
}

function visible() {
  return events.filter(
    (e) =>
      e.page_id === active &&
      (filter === "all" ||
        e.person_name === "*" ||
        e.person_name.split(",").includes(filter)),
  );
}

function sortEvents(a, b) {
  return (
    mins(a.start_time) - mins(b.start_time) ||
    PEOPLE.indexOf(a.person_name) - PEOPLE.indexOf(b.person_name) ||
    mins(b.end_time) - mins(a.end_time)
  );
}

function layout(list) {
  const groups = [];
  let cluster = [],
    end = -1;
  for (const e of [...list].sort(sortEvents)) {
    if (cluster.length && mins(e.start_time) >= end) {
      groups.push(cluster);
      cluster = [];
      end = -1;
    }
    cluster.push(e);
    end = Math.max(end, mins(e.end_time));
  }
  cluster.length && groups.push(cluster);
  return groups.flatMap((g) => {
    const lanes = [];
    let out = [];

    for (const e of g) {
      const preferred = 0;
      let order = Array.from(
        {
          length: lanes.length,
        },
        (_, i) => i,
      ).sort((a, b) => (a === preferred ? -1 : b === preferred ? 1 : a - b));
      let lane = order.find(
        (i) =>
          !lanes[i].length ||
          mins(lanes[i].at(-1).end_time) <= mins(e.start_time),
      );
      if (lane === void 0) {
        lane = lanes.length;
        lanes.push([]);
      }
      lanes[lane].push(e);
      out.push({
        e: e,
        lane: lane,
      });
    }
    return out.map((o) => ({
      ...o,
      count: lanes.length,
    }));
  });
}

function fitHeight() {
  const c = $("calendar");
  let room = innerHeight - c.getBoundingClientRect().top - 48;
  const weekMode =
    matchMedia("(min-width:701px)").matches ||
    c.classList.contains("show-week") ||
    screen;
  c.style.maxHeight = weekMode ? Math.max(260, room) + "px" : "none";
  hour = device.fit
    ? Math.max(34, Math.min(86, Math.floor((room - 50) / hours())))
    : 72;
  document.documentElement.style.setProperty("--hour", hour + "px");
  $("fit-btn").textContent = device.fit ? "화면 맞춤 ✓" : "화면 맞춤";
  $("fit-btn").setAttribute("aria-pressed", String(device.fit));
}

let draggingEvent = null;
const guide = document.createElement("div");
guide.className = "snap-guide";
guide.append(document.createElement("span"));
function dropTime(x, col) {
  const { duration, offset } = draggingEvent;
  const raw =
    START +
    ((x.clientY - col.getBoundingClientRect().top - offset) * 60) / hour;
  return Math.max(
    START,
    Math.min(Math.round(raw / 30) * 30, Math.floor((END - duration) / 30) * 30),
  );
}
function cardEvent(e, lane, count) {
  let start = Math.max(START, mins(e.start_time)),
    end = Math.min(END, mins(e.end_time));
  if (end <= start) return null;
  const px = ((end - start) * hour) / 60;
  const el = document.createElement("button");
  const available = Math.max(5, px - 2),
    font = Math.min(
      20,
      Math.max(10, (Number(e.font_size) || 14) * prefs.scale),
    );
  const outline = effectiveCard(prefs.theme, prefs.cardStyle) === "outline";
  let mode =
      available < 13
        ? "tiny"
        : available < 27
          ? "short"
          : available < Math.max(46, font * 2.85 + 8)
            ? "compact"
            : "roomy",
    outlineVars = "";
  if (outline) {
    const target = Math.min(22, font + 2),
      t = Math.max(10, target * 0.82),
      p = Math.max(11, target * 0.8),
      sum = (target + t + p) * 1.12;
    let tf = target,
      tm = t,
      pf = p,
      gap = 7,
      bottom = 7,
      stripPad = 2;
    const roomyMin = Math.ceil(sum + 34);
    const mediumMin = Math.ceil(Math.max(60, sum * 0.78 + 26));
    mode =
      available < 13
        ? "tiny"
        : available < 27
          ? "short"
          : available < mediumMin
            ? "compact"
            : available < roomyMin
              ? "outline-medium"
              : "roomy";
    if (mode === "outline-medium") {
      const scale = Math.min(1, (available - 26) / sum);
      tf *= scale;
      tm *= scale;
      pf *= scale;
    } else if (mode === "compact") {
      stripPad = available >= 44 ? 2 : 1;
      const minText = (Math.min(target, 12) + Math.min(t, 11)) * 1.12;
      gap = bottom = Math.max(
        1,
        Math.min(
          7,
          Math.floor((available - 4 - 2 * stripPad - 1 - minText) / 2),
        ),
      );
      const cap = Math.max(
        1,
        (available - 4 - 2 * stripPad - gap - bottom - 1) / 2.24,
      );
      tf = Math.min(target, cap);
      tm = Math.min(t, cap);
      pf = Math.min(p, cap);
    } else if (mode === "short") {
      const cap = (available - 5) / 1.12;
      tf = Math.min(target, 14, cap);
      pf = Math.min(p, 12, cap);
    } else mode === "tiny" && (pf = Math.min(10, available - 2));
    outlineVars = `--o-title:${tf}px;--o-time:${tm}px;--o-person:${pf}px;--o-gap:${gap}px;--o-bottom:${bottom}px;--o-strip-pad:${stripPad}px;`;
  }
  el.className = "event " + mode;
  el.style.cssText =
    paint(e) +
    `;top:${((start - START) * hour) / 60 + 1}px;height:${Math.max(5, px - 2)}px;left:calc(${(lane * 100) / count}% + 3px);width:calc(${100 / count}% - 6px);font-size:${font}px;--card-height:${available}px;${outlineVars}`;
  String(e.font_family).includes("Serif") &&
    (el.style.fontFamily = "'Noto Serif KR',serif");
  e.font_weight === "bold" && (el.style.fontWeight = "700");
  el.innerHTML = `<strong>${esc(e.title)}</strong><span class="time">${esc(shortTime(e.start_time))}${outline ? "–" : " – "}${esc(shortTime(e.end_time))}</span><span class="person"><span class="person-full">${esc(label(e.person_name))}</span><span class="person-abbr">${esc(e.person_name === "*" ? "가족" : label(e.person_name))}</span></span>`;
  el.setAttribute(
    "aria-label",
    `${e.title}, ${label(e.person_name)}, ${shortTime(e.start_time)}–${shortTime(e.end_time)}`,
  );
  el.title = `${e.title} · ${label(e.person_name)}\n${shortTime(e.start_time)}–${shortTime(e.end_time)}${e.location ? "\n" + e.location : ""}`;
  el.onclick = (x) => {
    x.stopPropagation();
    openEvent(e);
  };
  el.draggable = writable() && ready && !legacy && !screen;
  el.ondragstart = (x) => {
    if (!writable() || busy) return x.preventDefault();
    draggingEvent = {
      id: String(e.id),
      duration: mins(e.end_time) - mins(e.start_time),
      offset: x.clientY - el.getBoundingClientRect().top,
    };
    x.dataTransfer.setData("application/x-ourweek", String(e.id));
    x.dataTransfer.effectAllowed = "move";
    document.body.classList.add("dragging");
  };
  el.ondragend = () => {
    guide.remove();
    draggingEvent = null;
    document.body.classList.remove("dragging");
    document
      .querySelectorAll(".drop-target")
      .forEach((x) => x.classList.remove("drop-target"));
  };
  return el;
}

let renderedDay = null;

function renderGrid() {
  fitHeight();
  const d = device.today ? currentDay() : null;
  renderedDay = d;
  $("grid-header").innerHTML =
    '<div class="axis-title">TIME</div>' +
    DAYS.map(
      (x) =>
        `<div class="${x === d ? "today" : ""}">${x}요일${x === d ? '<span class="today-label">오늘</span>' : ""}</div>`,
    ).join("");
  const body = $("grid-body");
  body.innerHTML = "";
  const axis = document.createElement("div");
  axis.className = "axis";
  for (let h = START / 60; h <= END / 60; h++) {
    const t = document.createElement("span");
    t.className = "tick";
    t.style.top = (h - START / 60) * hour + "px";
    t.textContent = pad(h) + ":00";
    axis.append(t);
  }
  body.append(axis);
  const es = visible();
  for (const day of DAYS) {
    const col = document.createElement("div");
    col.className = "day-col " + (day === d ? "today" : "");
    col.dataset.day = day;
    for (let h = 0; h < hours(); h++) {
      const half = document.createElement("div");
      half.className = "half";
      half.style.top = (h + 0.5) * hour + "px";
      col.append(half);
    }
    const slot = (x) =>
      Math.min(
        END - step,
        Math.max(
          START,
          START +
            Math.floor(
              (((x.clientY - col.getBoundingClientRect().top) / hour) * 60) /
                step,
            ) *
              step,
        ),
      );
    col.onclick = (x) => {
      !ready ||
        legacy ||
        screen ||
        x.target !== col ||
        openEvent(null, day, slot(x));
    };
    col.ondragover = (x) => {
      if (!draggingEvent || !writable() || !ready || busy || screen) return;
      x.preventDefault();
      const start = dropTime(x, col);
      guide.style.top = ((start - START) * hour) / 60 + "px";
      guide.firstChild.textContent = time(start);
      if (guide.parentNode !== col) col.append(guide);
      col.classList.add("drop-target");
    };
    col.ondragleave = (x) => {
      if (col.contains(x.relatedTarget)) return;
      if (guide.parentNode === col) guide.remove();
      col.classList.remove("drop-target");
    };
    col.ondrop = (x) => {
      x.preventDefault();
      col.classList.remove("drop-target");
      document.body.classList.remove("dragging");
      guide.remove();
      if (
        !draggingEvent ||
        draggingEvent.id !== x.dataTransfer.getData("application/x-ourweek")
      )
        return;
      const start = dropTime(x, col),
        id = draggingEvent.id;
      draggingEvent = null;
      moveEvent(id, day, start);
    };
    for (const { e: e, lane: lane, count: count } of layout(
      es.filter((e) => e.day_of_week === day),
    )) {
      const el = cardEvent(e, lane, count);
      el && col.append(el);
    }
    body.append(col);
  }
  renderNow();
}

function renderNow() {
  document.querySelectorAll(".now-line").forEach((x) => x.remove());
  if (!device.today) return;
  const m = currentMin(),
    d = currentDay();
  if (!d || m < START || m >= END) return;
  const col = document.querySelector(`.day-col[data-day="${d}"]`);
  if (!col) return;
  const el = document.createElement("div");
  el.className = "now-line";
  el.style.top = ((m - START) * hour) / 60 + "px";
  el.innerHTML = `<span>${time(m)}</span>`;
  col.append(el);
}

function renderSummary() {
  $("summary").hidden = !device.summary;
  const d = currentDay(),
    m = currentMin(),
    today = visible()
      .filter((e) => e.day_of_week === d)
      .sort(sortEvents),
    running = today.filter(
      (e) => mins(e.start_time) <= m && mins(e.end_time) > m,
    ),
    next = today.filter((e) => mins(e.start_time) > m);
  const first = running.length
    ? running
    : next.filter((e) => mins(e.start_time) === mins(next[0]?.start_time));
  const desc = first.length
    ? first.map((e) => `${e.title} (${label(e.person_name)})`).join(" · ")
    : "오늘 남은 일정 없음";
  const detail = first.length
    ? first
        .map((e) => `${shortTime(e.start_time)}–${shortTime(e.end_time)}`)
        .filter((v, i, a) => a.indexOf(v) === i)
        .join(" · ")
    : "편안한 하루 보내세요";
  $("summary").innerHTML =
    `<div class="summary-title">${icon("clock")}<div><small>${d ? d + "요일" : "일요일"}</small><strong>오늘의 일정</strong></div></div><div class="summary-info"><small>전체 ${today.length}개 · 남은 ${today.filter((e) => mins(e.end_time) > m).length}개</small><strong>${running.length ? "진행 중" : next.length ? "다음 일정" : "일정 종료"} · ${esc(desc)}</strong><small>${esc(detail)}</small></div>`;
}

function renderMobile() {
  const m = $("mobile-list");
  m.innerHTML = `<div class="day-picker">${DAYS.map((d) => `<button data-day="${d}" aria-pressed="${d === mobileDay}">${d}</button>`).join("")}</div><div id="list-items"></div><button class="btn" id="mobile-add" data-write>＋ ${mobileDay}요일 일정 추가</button>`;
  m.querySelectorAll("[data-day]").forEach(
    (b) =>
      (b.onclick = () => {
        mobileDay = b.dataset.day;
        renderMobile();
      }),
  );
  const list = $("list-items"),
    es = visible()
      .filter((e) => e.day_of_week === mobileDay)
      .sort(sortEvents);
  es.length ||
    (list.innerHTML = '<div class="empty">등록된 일정이 없습니다.</div>');
  for (const e of es) {
    const b = document.createElement("button");
    b.className = "list-event";
    b.style.cssText = paint(e);
    b.style.fontSize = 14 * prefs.scale + "px";
    b.innerHTML = `<div class="ltime">${esc(shortTime(e.start_time))}<br>${esc(shortTime(e.end_time))}</div><div><strong>${esc(e.title)}</strong><small>${esc(label(e.person_name))}${e.location ? " · " + esc(e.location) : ""}</small></div>`;
    b.onclick = () => openEvent(e);
    list.append(b);
  }
  $("mobile-add").onclick = () => openEvent(null, mobileDay, START);
  setWritable();
}

function option(v, t = v) {
  return `<option value="${esc(v)}">${esc(t)}</option>`;
}

function fillTime(prefix, n) {
  const h = Math.floor(n / 60),
    m = n % 60;
  $(prefix + "-h").innerHTML = Array.from(
    {
      length: hours() + (prefix === "start" ? 0 : 1),
    },
    (_, i) => option(pad(START / 60 + i)),
  ).join("");
  (h < START / 60 || h > END / 60 || (prefix === "start" && h === END / 60)) &&
    $(prefix + "-h").insertAdjacentHTML("beforeend", option(pad(h)));
  $(prefix + "-h").value = pad(h);
  fillMinutes(prefix, m);
}

function fillMinutes(prefix, m = 0) {
  const end = $(prefix + "-h").value === pad(END / 60);
  let ms = end
    ? [0]
    : Array.from(
        {
          length: 60 / step,
        },
        (_, i) => i * step,
      );
  ms.includes(m) || end || (ms = [...ms, m].sort((a, b) => a - b));
  $(prefix + "-m").innerHTML = ms.map((v) => option(pad(v))).join("");
  $(prefix + "-m").value = pad(end ? 0 : m);
}

function selectedTime(p) {
  return Number($(p + "-h").value) * 60 + Number($(p + "-m").value);
}

function duration() {
  const s = selectedTime("start"),
    e = selectedTime("end");
  $("duration").textContent =
    e > s
      ? `소요 시간 ${Math.floor((e - s) / 60) ? Math.floor((e - s) / 60) + "시간 " : ""}${(e - s) % 60 ? ((e - s) % 60) + "분" : ""}`
      : "종료 시간은 시작 시간보다 늦어야 합니다.";
}

function chosenDays() {
  return [...$("day-options").querySelectorAll('[aria-pressed="true"]')].map(
    (b) => b.value,
  );
}
function setEventDays(event, day) {
  $("single-day").hidden = !event;
  $("multi-day").hidden = !!event;
  $("day-options").replaceChildren();
  const update = () => {
    const n = chosenDays().length;
    $("save-event").textContent = n > 1 ? n + "개 일정 저장" : "저장";
    $("save-event").disabled = !event && !n;
  };
  if (!event)
    for (const d of DAYS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn";
      button.value = d;
      button.textContent = d;
      button.setAttribute("aria-label", d + "요일");
      button.setAttribute("aria-pressed", String(d === day));
      button.onclick = () => {
        button.setAttribute(
          "aria-pressed",
          String(button.getAttribute("aria-pressed") !== "true"),
        );
        update();
      };
      $("day-options").append(button);
    }
  update();
}

function openEvent(e = null, day = mobileDay, start = START) {
  if (!e && (!writable() || !ready || legacy || busy)) return;
  $("event-form")
    .querySelectorAll("input,select,textarea,.swatch")
    .forEach((x) => (x.disabled = !writable()));
  editing = e?.id ?? null;
  editPage = active;
  $("event-heading").textContent = writable()
    ? e
      ? "일정 상세 / 수정"
      : "새 일정"
    : "일정 상세";
  $("ev-title").value = e?.title || "";
  choose(e);
  setEventDays(e, day);
  $("ev-day").value = e?.day_of_week || day;
  fillTime("start", e ? mins(e.start_time) : start);
  fillTime("end", e ? mins(e.end_time) : Math.min(END, start + 60));
  $("ev-location").value = e?.location || "";
  $("ev-pickup").value = e?.pickup || "";
  $("ev-memo").value = e?.memo || "";
  $("ev-custom").checked = !!e?.use_custom_color;
  $("ev-color").value = hex(
    e?.color,
    prefs.colors[$("ev-person").value.split(",")[0]],
  );
  $("ev-font").value = String(e?.font_family).includes("Serif")
    ? "serif"
    : "default";
  $("ev-size").value = String(e?.font_size || 14);
  $("ev-weight").value = e?.font_weight === "bold" ? "bold" : "normal";
  $("delete-event").hidden = !e;
  document.querySelector("#event-dialog details").open = false;
  duration();
  $("event-dialog").showModal();
  setWritable();
}

function payload() {
  return {
    page_id: editPage,
    title: $("ev-title").value.trim(),
    person_name: $("ev-person").value,
    day_of_week: $("ev-day").value,
    start_time: time(selectedTime("start")),
    end_time: time(selectedTime("end")),
    color: $("ev-custom").checked
      ? $("ev-color").value
      : hex(prefs.colors[$("ev-person").value.split(",")[0]]),
    use_custom_color: $("ev-custom").checked,
    font_size: Number($("ev-size").value),
    font_family:
      $("ev-font").value === "serif"
        ? "'Noto Serif KR', serif"
        : "'Inter', 'Noto Sans KR', sans-serif",
    font_weight: $("ev-weight").value,
    location: $("ev-location").value.trim(),
    pickup: $("ev-pickup").value.trim(),
    memo: $("ev-memo").value.trim(),
  };
}

$("event-form").onsubmit = (x) => {
  x.preventDefault();
  const p = payload(),
    s = mins(p.start_time),
    e = mins(p.end_time);
  if (!p.person_name || !p.title || s < START || e > END || s >= e)
    return toast("대상자, 제목, 시간을 확인하세요.");
  const id = editing;
  const days = id === null ? chosenDays() : [p.day_of_week];
  if (!days.length || days.some((day) => !DAYS.includes(day)))
    return alert("요일을 선택하세요.");
  perform(
    () => {
      if (id !== null)
        events = events.map((e) => (e.id === id ? { ...e, ...p } : e));
      else
        events.push(
          ...days.map((day) => ({ ...p, day_of_week: day, id: uid() })),
        );
    },
    $("event-dialog"),
    days.length > 1
      ? days.join("·") + " 일정을 저장했습니다."
      : "일정을 저장했습니다.",
  );
};

$("delete-event").onclick = () => {
  if (editing === null || !confirm("이 일정을 삭제하시겠습니까?")) return;
  const id = editing,
    old = {
      ...events.find((e) => e.id === id),
    };
  perform(
    async () => {
      events = events.filter((e) => e.id !== id);
    },
    $("event-dialog"),
    "일정을 삭제했습니다.",
    () => offerUndo(old),
  );
};

function moveEvent(id, day, start) {
  const e = events.find(
    (x) => String(x.id) === id && (x.page_id || DEFAULT_PAGE) === active,
  );
  if (!writable() || !e || screen) return;
  const dur = mins(e.end_time) - mins(e.start_time);
  if (dur <= 0 || dur > END - START) return;
  if (
    start % 30 ||
    start + dur > END ||
    (day === e.day_of_week && start === mins(e.start_time))
  )
    return;
  if (start < START) return;
  const old = {
      ...e,
    },
    p = {
      day_of_week: day,
      start_time: time(start),
      end_time: time(start + dur),
    };
  perform(
    async () => {
      Object.assign(e, p);
    },
    null,
    "일정을 이동했습니다.",
    () => offerUndo(old, p),
  );
}

function styleSample(style, colors, theme = "modern") {
  const dark = theme === "dark",
    panel = dark ? "#202a39" : theme === "warm" ? "#fffcf7" : "#fff";
  return `<div class="style-sample ${style}">${PEOPLE.slice(0, 3)
    .map((p) => {
      const c =
        style === "mono" ? "#666666" : hex(colors[p], DEFAULT_COLORS[p]);
      return `<i style="--sample-color:${c};--sample-bg:${mix(c, panel, 0.76)};--sample-panel:${panel};--sample-ink:${dark ? "#eef3fa" : "#26313e"}"></i>`;
    })
    .join("")}</div>`;
}

function renderCardOptions() {
  $("card-style-grid").innerHTML = Object.entries(CARD_STYLES)
    .map(
      ([k, t]) =>
        `<button type="button" class="style-choice" data-card-key="${k}" aria-pressed="${validCard(draftPrefs.cardStyle) === k}">${styleSample(effectiveCard(draftPrefs.theme, k), draftPrefs.colors, draftPrefs.theme)}<strong>${t[0]}</strong><small>${t[1]}</small></button>`,
    )
    .join("");
  $("card-style-grid")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          draftPrefs.cardStyle = b.dataset.cardKey;
          renderCardOptions();
        }),
    );
}

function renderThemeOptions() {
  $("theme-grid").innerHTML = Object.entries(THEMES)
    .map(
      ([k, t]) =>
        `<button type="button" class="theme-option" data-theme-key="${k}" aria-pressed="${draftPrefs.theme === k}"><div class="theme-preview ${k === "outline" ? "outline" : ""}" style="background:${t[1]}">${t
          .slice(2)
          .map(
            (c, i) =>
              `<i style="background:${c};--sample-color:${DEFAULT_COLORS[PEOPLE[i]]}"></i>`,
          )
          .join("")}</div>${t[0]}</button>`,
    )
    .join("");
  $("theme-grid")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          draftPrefs.theme = b.dataset.themeKey;
          renderThemeOptions();
          renderCardOptions();
        }),
    );
}

function renderColorSettings() {
  $("person-colors").innerHTML = "";
  for (const p of PEOPLE) {
    const r = document.createElement("div");
    r.className = "color-row";
    r.style.marginBottom = "8px";
    r.innerHTML = `<div class="group"><i class="dot" style="background:${hex(draftPrefs.colors[p])}"></i><strong>${esc(label(p))}</strong></div><div class="color-swatches">${SWATCHES.slice(
      0,
      5,
    )
      .map(
        (c) =>
          `<button type="button" class="swatch" style="background:${c}" data-color="${c}" aria-label="${c}" aria-pressed="${draftPrefs.colors[p] === c}"></button>`,
      )
      .join(
        "",
      )}</div><input type="color" value="${hex(draftPrefs.colors[p])}" aria-label="${esc(label(p))} 색상">`;
    r.querySelectorAll("[data-color]").forEach(
      (b) =>
        (b.onclick = () => {
          draftPrefs.colors[p] = b.dataset.color;
          renderColorSettings();
          renderCardOptions();
        }),
    );
    r.querySelector("input").onchange = (x) => {
      draftPrefs.colors[p] = x.target.value;
      renderColorSettings();
      renderCardOptions();
    };
    $("person-colors").append(r);
  }
}

$("settings-btn").onclick = () => {
  draftPrefs = {
    theme: prefs.theme,
    scale: prefs.scale,
    cardStyle: validCard(prefs.cardStyle),
    colors: {
      ...prefs.colors,
    },
  };
  renderThemeOptions();
  renderCardOptions();
  renderColorSettings();
  $("scale").value = String(prefs.scale);
  $("scale").onchange = () => (draftPrefs.scale = Number($("scale").value));
  $("fit-setting").checked = device.fit;
  $("show-summary-setting").checked = device.summary;
  $("show-today-setting").checked = !!device.today;
  $("settings-hint").textContent = "저장하면 이 브라우저에만 적용됩니다.";
  $("settings-dialog").showModal();
};

function openPage(mode) {
  $("remove-page").hidden = active === DEFAULT_PAGE;
  if (!writable() || !ready || legacy || busy) return;
  pageMode = mode;
  $("page-heading").textContent =
    mode === "create"
      ? "새 시간표 만들기"
      : mode === "import"
        ? "기존 일정 불러오기"
        : "시간표 관리";
  $("page-name-field").hidden = mode === "import";
  $("page-name").required = mode !== "import";
  $("page-name").value =
    (mode === "rename" && pages.find((p) => p.id === active)?.name) || "";
  $("page-tools").hidden = mode !== "rename";
  $("copy-section").hidden = mode === "rename";
  $("copy-source").innerHTML =
    option("", "불러오지 않음") +
    pages
      .filter((p) => mode === "create" || p.id !== active)
      .map((p) => option(p.id, p.name))
      .join("");
  $("copy-source").value = "";
  $("copy-controls").hidden = true;
  $("copy-list").innerHTML = "";
  $("save-page").textContent =
    mode === "create" ? "만들기" : mode === "import" ? "불러오기" : "이름 저장";
  $("page-dialog").open || $("page-dialog").showModal();
}

$("page-menu").onclick = () => openPage("rename");

$("import-mode").onclick = () => openPage("import");

$("copy-source").onchange = () => {
  const p = $("copy-source").value;
  $("copy-controls").hidden = !p;
  $("copy-all").checked = true;
  $("copy-list").innerHTML =
    events
      .filter((e) => (e.page_id || DEFAULT_PAGE) === p)
      .sort(
        (a, b) =>
          DAYS.indexOf(a.day_of_week) - DAYS.indexOf(b.day_of_week) ||
          sortEvents(a, b),
      )
      .map(
        (e) =>
          `<label class="copy-item"><input type="checkbox" data-copy="${esc(e.id)}" checked><span>${esc(e.title)} <small>${esc(label(e.person_name))}</small></span><small>${esc(e.day_of_week)} ${esc(shortTime(e.start_time))}</small></label>`,
      )
      .join("") || '<p class="hint">복사할 일정이 없습니다.</p>';
};

$("copy-all").onchange = (x) =>
  $("copy-list")
    .querySelectorAll("input")
    .forEach((b) => (b.checked = x.target.checked));

$("copy-list").onchange = () => {
  $("copy-all").checked = [...$("copy-list").querySelectorAll("input")].every(
    (b) => b.checked,
  );
};

const copyFields = [
  "title",
  "person_name",
  "day_of_week",
  "start_time",
  "end_time",
  "color",
  "font_size",
  "font_family",
  "font_weight",
  "use_custom_color",
  "location",
  "pickup",
  "memo",
];

function copyEvent(e, p) {
  return Object.fromEntries([
    ["page_id", p],
    ...copyFields.filter((k) => e[k] !== void 0).map((k) => [k, e[k]]),
  ]);
}

function signature(e) {
  return JSON.stringify([
    e.title,
    e.person_name,
    e.day_of_week,
    shortTime(e.start_time),
    shortTime(e.end_time),
  ]);
}

$("page-form").onsubmit = (x) => {
  x.preventDefault();
  const mode = pageMode,
    name = $("page-name").value.trim(),
    source = $("copy-source").value,
    ids = [...$("copy-list").querySelectorAll("input:checked")].map(
      (b) => b.dataset.copy,
    ),
    selected = events.filter(
      (e) =>
        String(e.page_id || DEFAULT_PAGE) === source &&
        ids.includes(String(e.id)),
    );
  if (mode !== "import" && !name) return toast("시간표 이름을 입력하세요.");
  if (mode === "import" && !selected.length)
    return toast("불러올 일정을 선택하세요.");
  if (
    mode !== "import" &&
    pages.some((p) => p.name === name && (mode === "create" || p.id !== active))
  )
    return toast("같은 이름의 시간표가 이미 있습니다.");
  const target = active;
  perform(
    async () => {
      if (mode === "rename") {
        pages.find((p) => p.id === target).name = name;
      } else if (mode === "create") {
        let newId;
        newId = uid();
        pages.push({
          id: newId,
          name: name,
        });
        events.push(
          ...selected.map((e) => ({
            ...copyEvent(e, newId),
            id: uid(),
          })),
        );
        active = newId;
        writeLocal(demo ? "ow2-demo-active" : "ow2-active", active);
      } else {
        const sigs = new Set(
          events.filter((e) => e.page_id === target).map(signature),
        );
        const rows = selected
          .filter((e) => {
            const s = signature(e);
            if (sigs.has(s)) return false;
            sigs.add(s);
            return true;
          })
          .map((e) => copyEvent(e, target));
        events.push(
          ...rows.map((e) => ({
            ...e,
            id: uid(),
          })),
        );
      }
    },
    $("page-dialog"),
    mode === "create"
      ? "새 시간표를 만들었습니다."
      : mode === "rename"
        ? "시간표 이름을 변경했습니다."
        : "일정을 불러왔습니다. (동일 일정 제외)",
  );
};

$("fit-btn").onclick = () => {
  device.fit = !device.fit;
  writeLocal(demo ? "ow2-demo-device-v21" : "ow2-device-v21", device);
  renderGrid();
};

function syncView() {
  const mobile = matchMedia("(max-width:700px)").matches;
  const c = $("calendar");
  c.classList.toggle("show-week", mobile && viewWeek);
  c.classList.toggle("desktop-list", !mobile && viewWeek);
  $("view-btn").textContent = mobile
    ? viewWeek
      ? "요일별 보기"
      : "주간 보기"
    : viewWeek
      ? "주간 보기"
      : "요일별 보기";
}

$("view-btn").onclick = () => {
  viewWeek = !viewWeek;
  writeLocal("view", viewWeek);
  syncView();
  renderGrid();
};

function screenUI() {
  document.querySelector(".brand p").textContent =
    (screen && pages.find((p) => p.id === active)?.name) ||
    "우리 가족의 주간 일정 · Beta 1.2";
  document.body.classList.toggle("screen-mode", screen);
  $("fullscreen-btn").innerHTML = icon(screen ? "exit" : "full");
  $("fullscreen-btn").title = screen ? "전체 화면 종료" : "전체 화면";
  renderGrid();
}

$("fullscreen-btn").onclick = async () => {
  if (screen) {
    screen = false;
    if (document.fullscreenElement)
      try {
        await document.exitFullscreen();
      } catch {}
    screenUI();
  } else {
    screen = true;
    screenUI();
    try {
      await document.documentElement.requestFullscreen();
    } catch {}
  }
};

document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && screen) {
    screen = false;
    screenUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && screen && !document.fullscreenElement) {
    screen = false;
    screenUI();
  }
});

$("brand-icon").innerHTML = icon("calendar");

$("settings-btn").innerHTML = icon("settings");

$("fullscreen-btn").innerHTML = icon("full");

$("add-btn").insertAdjacentHTML("afterbegin", icon("plus"));

$("add-btn").onclick = () => openEvent();

$("ev-day").innerHTML = DAYS.map((d) => option(d, d + "요일")).join("");

$("ev-size").innerHTML = [12, 13, 14, 15, 16]
  .map((n) => option(n, n + "px"))
  .join("");

$("ev-swatches").innerHTML = SWATCHES.map(
  (c) =>
    `<button type="button" class="swatch" style="background:${c}" data-color="${c}" aria-label="${c}"></button>`,
).join("");

$("ev-swatches")
  .querySelectorAll("button")
  .forEach(
    (b) =>
      (b.onclick = () => {
        $("ev-color").value = b.dataset.color;
        $("ev-custom").checked = true;
      }),
  );

$("ev-color").oninput = () => ($("ev-custom").checked = true);

$("ev-person").onchange = () => {
  $("ev-custom").checked ||
    ($("ev-color").value = hex(
      prefs.colors[$("ev-person").value.split(",")[0]],
    ));
};

for (const p of ["start", "end"]) {
  $(p + "-h").onchange = () => {
    const m = Number($(p + "-m").value);
    fillMinutes(p, m);
    p === "start" &&
      selectedTime("start") >= selectedTime("end") &&
      fillTime("end", Math.min(END, selectedTime("start") + step));
    duration();
  };
  $(p + "-m").onchange = () => {
    p === "start" &&
      selectedTime("start") >= selectedTime("end") &&
      fillTime("end", Math.min(END, selectedTime("start") + step));
    duration();
  };
}

document
  .querySelectorAll("[data-close]")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));

let resizeTimer;

window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    syncView();
    renderGrid();
  }, 100);
});

setInterval(() => {
  renderNow();
  renderSummary();
  device.today && renderedDay !== currentDay() && renderGrid();
}, 3e4);

syncView();

startBoard();

const printKey = demo ? "ow2-demo-print-layout" : "ow2-print-layout";

const paperKey = demo ? "ow2-demo-paper-style" : "ow2-paper-style";

const validPaper = (v) => (Object.hasOwn(PAPER_STYLES, v) ? v : "outline");

let paperStyle = validPaper(readLocal(paperKey, "outline")),
  draftPaper = paperStyle;

function renderPaperOptions() {
  $("paper-style-grid").innerHTML = Object.entries(PAPER_STYLES)
    .map(
      ([k, t]) =>
        `<button type="button" class="style-choice" data-paper-key="${k}" aria-pressed="${draftPaper === k}">${styleSample(k === "modern" ? "filled" : k, prefs.colors)}<strong>${t[0]}</strong><small>${t[1]}</small></button>`,
    )
    .join("");
  $("paper-style-grid")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          draftPaper = b.dataset.paperKey;
          renderPaperOptions();
        }),
    );
}

let printMode =
  readLocal(printKey, "single") === "double" ? "double" : "single";

function setPrintMode(mode) {
  printMode = mode === "double" ? "double" : "single";
  $("print-page-size").textContent =
    "@page{size:A4 " +
    (printMode === "double" ? "portrait" : "landscape") +
    ";margin:8mm}";
}

function buildPrintSheet() {
  setPrintMode(printMode);
  const root = $("print-sheet");
  root.replaceChildren();
  root.dataset.paper = paperStyle;
  const list = visible();
  const groups =
    printMode === "double" && DAYS.length > 1
      ? [
          DAYS.slice(0, Math.ceil(DAYS.length / 2)),
          DAYS.slice(Math.ceil(DAYS.length / 2)),
        ]
      : [DAYS];
  groups.forEach((days, i) => {
    const right = printMode === "double" && i === 1,
      page = document.createElement("section");
    page.className =
      "p-page" +
      (printMode === "double" ? " portrait" : "") +
      (right ? " axis-right" : "");
    page.style.setProperty("--days", days.length);
    const head = document.createElement("div");
    head.className = "p-grid p-head";
    const dayHead = days.map((d) => `<div>${d}요일</div>`).join("");
    head.innerHTML = right
      ? dayHead + "<div>시간</div>"
      : "<div>시간</div>" + dayHead;
    page.append(head);
    const body = document.createElement("div");
    body.className = "p-grid p-body";
    const axis = document.createElement("div");
    axis.className = "p-axis";
    for (let h = START / 60; h <= END / 60; h++) {
      const el = document.createElement("span");
      el.className = "p-tick";
      el.style.top = ((h - START / 60) / hours()) * 100 + "%";
      el.textContent = pad(h) + ":00";
      axis.append(el);
    }
    right || body.append(axis);
    for (const day of days) {
      const col = document.createElement("div");
      col.className = "p-col";
      for (let h = 0; h < hours(); h++)
        for (const half of [false, true]) {
          if (!half && h === 0) continue;
          const line = document.createElement("div");
          line.className = half ? "p-half" : "p-hour";
          line.style.top = ((h + (half ? 0.5 : 0)) / hours()) * 100 + "%";
          col.append(line);
        }
      for (const { e: e, lane: lane, count: count } of layout(
        list.filter((x) => x.day_of_week === day),
      )) {
        const start = Math.max(START, mins(e.start_time)),
          end = Math.min(END, mins(e.end_time));
        if (end <= start) continue;
        const duration = end - start,
          portrait = printMode === "double",
          card = document.createElement("div");
        card.className =
          "p-card" +
          (count > 1 ? " narrow" : "") +
          (duration < 25
            ? " tiny"
            : duration < (portrait ? 45 : 50)
              ? " short"
              : "");
        if (paperStyle === "outline") {
          const mm = (duration * (portrait ? 265 : 182)) / (END - START) - 0.6;
          card.className =
            "p-card" +
            (count > 1 ? " narrow" : "") +
            (mm < 3.2
              ? " tiny micro"
              : mm < (portrait ? 9 : 6.9)
                ? " tiny"
                : mm < (portrait ? 18 : 13.9)
                  ? " comp"
                  : mm < (portrait ? 23 : 17)
                    ? " medium"
                    : "");
        }
        const c =
          e.use_custom_color || legacy
            ? hex(e.color)
            : hex(
                prefs.colors[e.person_name.split(",")[0]],
                DEFAULT_COLORS[e.person_name] || "#818b9d",
              );
        const bg = mix(c, "#ffffff", 0.79),
          fg = mix(c, "#172333", 0.72);
        card.style.cssText = `--event-accent:${c};--event-bg:${bg};--event-fg:${fg};top:calc(${((start - START) / (END - START)) * 100}% + .3mm);height:calc(${(duration / (END - START)) * 100}% - .6mm);left:calc(${(lane / count) * 100}% + .5mm);width:calc(${100 / count}% - 1mm)`;
        const person = label(e.person_name);
        card.innerHTML = `<div class="p-title">${esc(e.title)}</div><div class="p-time">${esc(shortTime(e.start_time))}–${esc(shortTime(e.end_time))}</div><div class="p-person">${esc(person)}</div>`;
        paperStyle === "outline" &&
          count > 1 &&
          (card.querySelector(".p-time").style.fontSize =
            Math.min(portrait ? 10 : 8, (portrait ? 21 : 16) / count) + "pt");
        col.append(card);
      }
      body.append(col);
    }
    right && body.append(axis);
    page.append(body);
    root.append(page);
  });
}

setPrintMode(printMode);

$("print-btn").onclick = () => {
  if (!ready) {
    toast("시간표를 불러온 후 인쇄해 주세요.");
    return;
  }
  if (screen) return;
  const name = pages.find((p) => p.id === active)?.name || "기본 시간표";
  $("print-scope").textContent =
    name + " · " + (filter === "all" ? "전체 일정" : filter + " 일정");
  $("print-form").querySelector(`input[value="${printMode}"]`).checked = true;
  draftPaper = paperStyle;
  renderPaperOptions();
  $("print-dialog").showModal();
};

$("print-form").onsubmit = (e) => {
  e.preventDefault();
  const choice = new FormData(e.currentTarget).get("print-layout");
  setPrintMode(choice);
  writeLocal(printKey, printMode);
  paperStyle = validPaper(draftPaper);
  writeLocal(paperKey, paperStyle);
  $("print-dialog").close();
  buildPrintSheet();
  window.print();
};

window.addEventListener("beforeprint", buildPrintSheet);
