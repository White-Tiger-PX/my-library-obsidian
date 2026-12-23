const {
  ItemView, Menu, Modal, FuzzySuggestModal, Notice, Platform,
  Plugin, PluginSettingTab, Setting, TFile, normalizePath, setIcon,
} = require("obsidian");

const TYPE = "knizhny-shkaf";
const NAME = "Моя библиотека";
const DEFAULT_FOLDERS = {edition: "Media/Books/Издания", work: "Media/Books"};
const IMAGE_EXTENSIONS = new Set(["avif", "bmp", "gif", "jpeg", "jpg", "png", "svg", "webp"]);
const LEGACY = "Media/Books/_views/books/layout.json";
const MIN_WIDTH = 168;
const GRID = 12;
const BOOK_HEIGHT = 164;
const ZOOM_MIN = 0.35;
const ZOOM_MAX = 10;
const PLANK_HEIGHT = 34;
const SHELF_GAP = 32;
const SHELF_ROW_TOLERANCE = 25;
const PREVIEW_DELAY = 500;
const READING_STATUSES = [["Читаю", "Читаю сейчас"], ["Заброшено", "Заброшено"], ["Прочитано", "Прочитано"]];
const CABINET_HEADER = 44;
const CABINET_GAP = 35;
const FREE = {id: "free", title: "Свободные полки", x: 0, y: 0, width: 360, height: 120};
const KINDS = ["edition", "work"];
const SCENE_COLOR = "#29232b";
const SHELF_COLOR = "#392f39";
const DEFAULT_VIEW = {display: "spine", scale: "physical", fit: "stretch", sort: "manual", descending: false};
const SORTS = [
  ["manual", "Как расставлено"], ["title", "По алфавиту"], ["series", "По серии"],
  ["height", "По высоте"], ["width", "По ширине"], ["thickness", "По толщине"],
  ["total", "По страницам"], ["readDate", "По последнему чтению"],
];
const WOOD_COLORS = Object.fromEntries(Object.entries({
  walnut: ["#a87951", "#45342c"], oak: ["#cea66e", "#5d4634"], cherry: ["#b87b5d", "#50322b"],
  ash: ["#bfae96", "#4d433a"], ebony: ["#83766c", "#3b3332"],
}).map(([name, colors]) => [name, colors.map(color => mutedPreset(color, 0.85))]));
const TEXTURES = [
  ["dark-walnut", "Тёмный орех", "#8d6146"], ["gold-oak", "Медовый дуб", "#be915b"],
  ["navy-linen", "Сине-серый лён", "#4b5b65"], ["espresso-leather", "Кожа эспрессо", "#493329"],
  ["charcoal-slate", "Угольный сланец", "#484a4c"], ["sage-plaster", "Шалфейная штукатурка", "#7d8c70"],
  ["flax-canvas", "Льняной холст", "#b7a186"], ["mauve-velour", "Пыльно-розовый велюр", "#8f6974"],
  ["aged-copper", "Медь с патиной", "#a36a49"], ["black-basalt", "Чёрный базальт", "#3c3d3b"],
  ["handmade-paper", "Бумага ручной работы", "#d2ba95"], ["blue-steel", "Синёная сталь", "#475565"],
];
const TEXTURE_TINTS = Object.fromEntries(TEXTURES.map(([key, , tint]) => [key, mutedPreset(tint, 0.55)]));
const MATERIALS = [
  ["wood", "Дерево"], ["stone", "Камень"], ["marble", "Мрамор"], ["metal", "Металл"],
  ["glass", "Стекло"], ["matte", "Матовый"], ...TEXTURES,
];
const BACKGROUNDS = [
  ["light", "Мягкий свет"], ["soft", "Мягкий градиент"], ["gradient", "Градиент из двух цветов"], ["plain", "Однотонный"],
  ["fabric", "Ткань"], ["velvet", "Тёмная ткань"], ["paper", "Бумага"], ["stone", "Каменная крошка"],
  ["facets", "Грани"], ...TEXTURES,
];
const BACKGROUND_TEXTURES = {paper: "handmade-paper", stone: "gravel", facets: "facets", fabric: "flax-canvas", velvet: "navy-linen"};
const MATERIAL_TEXTURES = {wood: "walnut", stone: "slate", marble: "marble", metal: "steel"};
const GRADIENT_PALETTES = [
  ["Пастельные", [
    ["Сиреневый туман", "#e3d3ee", "#b6a9d5"], ["Розовое молоко", "#f8e4e4", "#e9adb9"],
    ["Абрикосовый крем", "#ffe8cf", "#eeb59b"], ["Голубой фарфор", "#dceef7", "#9cbfdb"],
    ["Мятный чай", "#e1f1e6", "#a9cebb"], ["Ваниль", "#fff1cc", "#e4ca91"],
    ["Персик и шалфей", "#f9d4bc", "#bacdb3"], ["Пион и лаванда", "#f2c4d1", "#c5b9df"],
  ]],
  ["Мягкие нейтральные", [
    ["Овсяное молоко", "#e9dbcc", "#bca994"], ["Лён на солнце", "#eee3cc", "#c9b798"],
    ["Фарфор и какао", "#eadbd8", "#b69a90"], ["Пепел и мел", "#e5e5dd", "#a6aaa5"],
    ["Дымчатый кварц", "#d5d3e1", "#a19aad"], ["Белый песок", "#f0e5d5", "#d2bba5"],
    ["Тёплый камень", "#cfc2b5", "#9b867a"], ["Утреннее небо", "#e1e9ee", "#9eafbe"],
  ]],
  ["Тёплые", [
    ["Янтарный свет", "#e2ab60", "#7e4435"], ["Осенний клён", "#c67549", "#6c3740"],
    ["Тёплая глина", "#d59073", "#865447"], ["Песчаный каньон", "#d1aa7a", "#694b46"],
    ["Тлеющие угли", "#813d3e", "#2f222d"], ["Бронзовая дымка", "#a97657", "#3f343e"],
    ["Медовый дуб", "#d0a369", "#6c4a38"], ["Винный бархат", "#a56c78", "#4c3044"],
  ]],
  ["Прохладные", [
    ["Полярное небо", "#657d9b", "#28384f"], ["Глубокое озеро", "#56959e", "#23465c"],
    ["Дождливый вечер", "#7b899f", "#384353"], ["Неоновый лёд", "#74c1c6", "#414175"],
    ["Сумерки", "#8b80b5", "#353656"], ["Северный ветер", "#8ab1bb", "#3c566c"],
    ["Фиолетовый лёд", "#9298c8", "#4c4171"], ["Туман над морем", "#9ab6be", "#385668"],
  ]],
  ["Природные", [
    ["Оливковая роща", "#7a8456", "#384735"], ["Сад после дождя", "#8aae8e", "#36524d"],
    ["Сосновая хвоя", "#547770", "#263d39"], ["Полевые травы", "#b9b98f", "#6f815e"],
    ["Водоросли", "#5f9290", "#33424b"], ["Яблоневый сад", "#d0c894", "#759174"],
    ["Папоротник", "#708b75", "#344844"], ["Тихая бухта", "#83a6a1", "#34575d"],
  ]],
  ["Тёмные", [
    ["Чернила", "#424e6a", "#1d2437"], ["Эспрессо", "#5b403d", "#252024"],
    ["Слива", "#67465f", "#2e243a"], ["Графит", "#515961", "#242730"],
    ["Костёр", "#6c413d", "#271e26"], ["Лес ночью", "#455c51", "#22302f"],
    ["Мокрый асфальт", "#4c606a", "#202a35"], ["Черника", "#504c77", "#26233a"],
  ]],
];
const MARK_COLORS = [
  ["#d76e86", "Розовый"], ["#e6816d", "Коралловый"], ["#f0cc71", "Золотой"],
  ["#8ac69d", "Зелёный"], ["#75c9da", "Бирюзовый"], ["#859fea", "Синий"],
  ["#bc90df", "Сиреневый"], ["#efe7d3", "Слоновая кость"],
].map(([color, label]) => [mutedPreset(color, 0.72), label]);
const MARK_SHAPES = [
  ["ribbon", "Лента"], ["flag", "Флажок"], ["corner", "Уголок"], ["dot", "Кружок"], ["star", "Звезда"],
];
const DEFAULT_MARK = {color: MARK_COLORS[0][0], shape: "ribbon"};
const BY_TITLE = new Intl.Collator("ru", { numeric: true, sensitivity: "base" });
const READING_DATE = new Intl.DateTimeFormat("ru-RU", {dateStyle: "medium"});
const TRANSFER_TYPE = "application/x-knizhny-shkaf";

function node(parent, tag, className, text) {
  const element = parent.ownerDocument.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return parent.appendChild(element);
}

function action(parent, text, title, click, className = "", icon = "") {
  const button = node(parent, "button", "ks-button " + className, text);
  button.type = "button";
  button.title = title;
  button.setAttribute("aria-label", title);
  if (icon) setIcon(node(button, "span", "ks-icon"), icon);
  button.addEventListener("click", click);
  return button;
}

function bookButton(parent, className, click) {
  const button = node(parent, "button", "ks-button " + className);
  button.type = "button";
  button.addEventListener("click", click);
  return button;
}

function options(parent, values, label, current, onChange) {
  const select = node(parent, "select", "ks-select");
  select.setAttribute("aria-label", label);
  select.title = label;
  for (const [key, text] of values) node(select, "option", "", text).value = key;
  select.value = current;
  select.addEventListener("change", () => onChange(select.value));
  return select;
}

function physical(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function blankState() {
  return {version: 3, sheets: [], sheetId: null, layouts: [], pools: [newPool(DEFAULT_POOL)],
    history: {past: [], future: []}, bookmarks: {}, folders: {...DEFAULT_FOLDERS}, drawerWidth: 260, kind: "edition",
    snap: true, zoom: 1, presentation: {...DEFAULT_VIEW}};
}

function newCabinet(title, x = 26, y = 28) {
  return {id: globalThis.crypto.randomUUID(), title, x, y, width: 350, height: 170};
}

function newSheet(title, seed = false, inheritedThickness = PLANK_HEIGHT, kind = "edition", poolId = DEFAULT_POOL) {
  return {id: globalThis.crypto.randomUUID(), title, shelvesInitialized: !seed,
    kind, poolId, presentation: {...DEFAULT_VIEW}, zoom: 1,
    plankHeight: inheritedThickness, showCabinets: true, restoredSteinsZero: true, cabinets: [], collections: {}};
}

function places(sheet) {
  return [FREE, ...sheet.cabinets];
}

function moveToPlane(shelf, target, x, y) {
  Object.assign(shelf, {cabinetId: target, x: Math.max(0, x), y: Math.max(30, y)});
}

function normalizePlanes(state) {
  const normalize = sheet => {
    const old = new Map(sheet.cabinets.filter(cabinet => cabinet.loose).map(cabinet => [cabinet.id, cabinet]));
    sheet.cabinets = sheet.cabinets.filter(cabinet => !cabinet.loose);
    const real = new Set(sheet.cabinets.map(cabinet => cabinet.id));
    let changed = old.size > 0;
    for (const collection of [sheet.collections, sheet.layoutPrevious || {}]) {
      for (const kind of KINDS) {
        for (const shelf of collection[kind] || []) {
          if (shelf.cabinetId === FREE.id || real.has(shelf.cabinetId)) continue;
          const position = old.get(shelf.cabinetId) || FREE;
          moveToPlane(shelf, FREE.id, shelf.x + position.x, shelf.y + position.y);
          changed = true;
        }
      }
    }
    return changed;
  };
  let changed = false;
  for (const sheet of [...state.sheets, ...(state.layoutUndo?.sheets || []),
    ...(state.layouts || []).flatMap(layout => layout.scope === "all" ? layout.data?.sheets || [] :
      layout.scope === "sheet" && layout.data?.cabinets ? [layout.data] : [])]) {
    if (normalize(sheet)) changed = true;
  }
  return changed;
}

function cabinetShelves(sheet, kind, cabinet) {
  return (sheet.collections[kind] || []).filter(shelf => (shelf.cabinetId || FREE.id) === cabinet.id);
}

const HISTORY_LIMIT = 50;
const DEFAULT_POOL = "catalog-default";
const KIND_LABEL = {edition: "Издания", work: "Произведения"};

function newPool(id = globalThis.crypto.randomUUID(), name = "Общий набор", reserve = {}) {
  return {id, name, reserve};
}

function migrateWorkspace(workspace, defaults = {}) {
  if (!Array.isArray(workspace?.sheets) || !workspace.sheets.length) return;
  if (Array.isArray(workspace.pools)) return;
  const common = newPool(DEFAULT_POOL, "Общий набор", workspace.reserve || {});
  const pools = [common];
  const activeKind = KINDS.includes(defaults.kind) ? defaults.kind : "edition";
  const sheets = [];
  for (const sheet of workspace.sheets) {
    const group = workspace.bookMode === "independent"
      ? newPool("pool:" + sheet.id, sheet.title, sheet.reserve || {}) : common;
    if (group !== common) pools.push(group);
    const populated = KINDS.filter(kind => (sheet.collections[kind]?.length || sheet.layoutPrevious?.[kind]?.length));
    const primary = populated.includes(activeKind) || !populated.length ? activeKind : populated[0];
    for (const kind of [primary, ...populated.filter(kind => kind !== primary)]) {
      const copy = cloneLayout(sheet);
      copy.kind = kind;
      copy.poolId = group.id;
      copy.presentation = {...DEFAULT_VIEW, ...defaults.presentation};
      copy.zoom = physical(defaults.zoom, 1);
      copy.collections = Object.hasOwn(sheet.collections, kind) ? {[kind]: sheet.collections[kind]} : {};
      delete copy.layoutPrevious;
      delete copy.reserve;
      if (kind !== primary) {
        copy.id += ":" + kind;
        copy.title += " · " + KIND_LABEL[kind].toLowerCase();
      }
      sheets.push(copy);
    }
  }
  workspace.sheets = sheets;
  workspace.pools = pools;
  delete workspace.reserve;
  delete workspace.bookMode;
}

function sheetScope(state, sheet) {
  return state.sheets.filter(other => other.kind === sheet.kind && other.poolId === sheet.poolId);
}

function bookOccurrences(sheets, kind) {
  const locations = new Map();
  for (const sheet of sheets) {
    for (const shelf of sheet.collections[kind] || []) {
      for (const key of shelf.books) {
        if (!locations.has(key)) locations.set(key, []);
        locations.get(key).push({sheet, shelf});
      }
    }
  }
  return locations;
}

function bookLocations(sheets, kind) {
  return new Map([...bookOccurrences(sheets, kind)].map(([key, locations]) => [key, locations[0]]));
}

function reserveStore(state, sheet) {
  return (state.pools.find(pool => pool.id === sheet.poolId) || state.pools[0]).reserve;
}

function reserveBooks(state, sheet, kind, keys, putAway) {
  if (!keys.length) return false;
  const store = reserveStore(state, sheet);
  const current = store[kind] || [];
  const reserved = new Set(current);
  const moved = putAway && placeBooks(sheet.collections[kind] || [], keys);
  const occupied = putAway ? bookLocations(sheetScope(state, sheet), kind) : null;
  for (const key of keys) {
    if (putAway && !occupied.has(key)) reserved.add(key);
    else reserved.delete(key);
  }
  if (!moved && reserved.size === current.length && current.every(key => reserved.has(key))) return false;
  store[kind] = [...reserved];
  return true;
}

function placeOnSheet(state, sheet, kind, keys, destination, index, source = sheet) {
  if (!sheet.collections[kind]?.includes(destination)) return false;
  const samePool = source !== sheet && source.kind === kind && source.poolId === sheet.poolId;
  const shelves = [...sheet.collections[kind], ...(samePool ? source.collections[kind] || [] : [])];
  const moved = placeBooks(shelves, keys, destination, index);
  const released = reserveBooks(state, sheet, kind, keys, false);
  return moved || released;
}

function cloneLayout(value) {
  return JSON.parse(JSON.stringify(value));
}

function workspaceLayout(state) {
  return cloneLayout({sheets: state.sheets, sheetId: state.sheetId, pools: state.pools});
}

function restoreWorkspace(state, snapshot) {
  const {sheets, sheetId, pools} = cloneLayout(snapshot);
  Object.assign(state, {sheets, sheetId, pools});
}

function restoreSheet(state, stored, group) {
  const sheet = cloneLayout(stored);
  if (!state.pools.some(pool => pool.id === sheet.poolId)) {
    if (group?.id === sheet.poolId) state.pools.push(cloneLayout(group));
    else sheet.poolId = state.pools[0].id;
  }
  const index = state.sheets.findIndex(other => other.id === sheet.id);
  if (index < 0) state.sheets.push(sheet);
  else state.sheets[index] = sheet;
  state.sheetId = sheet.id;
  reserveBooks(state, sheet, sheet.kind, [...bookLocations([sheet], sheet.kind).keys()], false);
}

function trackHistory(plugin, reset = false) {
  const state = plugin.state;
  state.history ??= {past: [], future: []};
  const current = workspaceLayout(state);
  const previous = plugin.historyBaseline;
  if (!reset && previous && (JSON.stringify(previous.sheets) !== JSON.stringify(current.sheets) ||
                                JSON.stringify(previous.pools) !== JSON.stringify(current.pools))) {
    state.history.past.push(previous);
    if (state.history.past.length > HISTORY_LIMIT) state.history.past.shift();
    state.history.future = [];
  }
  plugin.historyBaseline = current;
}


function upgradeV1(stored) {
  const state = blankState();
  state.version = 2;
  state.bookMode = "shared";
  delete state.pools;
  const sheet = newSheet("Библиотека", true);
  state.sheets = [sheet];
  state.sheetId = sheet.id;
  delete sheet.restoredSteinsZero;
  const cabinetId = FREE.id;
  const convert = group => Object.fromEntries(KINDS.filter(kind => Array.isArray(group?.[kind]))
    .map(kind => [kind, group[kind].map(shelf => ({...shelf, cabinetId,
      x: Math.max(12, shelf.x - 24), y: Math.max(32, shelf.y - 18)}))]));
  sheet.collections = convert(stored.collections);
  sheet.layoutPrevious = convert(stored.layoutPrevious);
  sheet.scene = stored.scene;
  for (const key of ["bookmarks", "drawerWidth", "kind", "snap", "zoom", "presentation"]) {
    if (Object.hasOwn(stored, key)) state[key] = stored[key];
  }
  state.bookmarks = migrateMarks(state.bookmarks);
  return state;
}

function shelfAt(x, y, width, books = [], title = "", wood = "walnut") {
  return { id: globalThis.crypto.randomUUID(), x, y, width, books, title, wood };
}

function readOldLayout(old) {
  if (old?.version !== 1 || !old.rows || !Array.isArray(old.bookmarks)) {
    throw new Error("Не удалось распознать прежнюю расстановку.");
  }
  const state = {version: 1, collections: {}};
  state.bookmarks = migrateMarks(old.bookmarks);
  for (const kind of KINDS) {
    if (!Object.hasOwn(old.rows, kind)) continue;
    const used = new Set();
    state.collections[kind] = old.rows[kind].flatMap((row, level) => {
      let x = 42;
      return row.sections.map(section => {
        const books = section.books.filter(id => {
          if (typeof id !== "string" || used.has(id)) return false;
          used.add(id);
          return true;
        });
        const width = Math.max(216, books.length * 36 + 32);
        const shelf = shelfAt(x, 52 + level * 242, width, books, section.label || "", section.wood || "walnut");
        x += width + 32;
        return shelf;
      });
    });
  }
  return upgradeV1(state);
}

function validState(data) {
  const validCollections = collections => collections && !Array.isArray(collections) && KINDS.every(kind => {
      const shelves = collections[kind];
      if (shelves === undefined) return true;
      return Array.isArray(shelves) && shelves.every(shelf =>
        typeof shelf?.id === "string" && Number.isFinite(shelf.x) && Number.isFinite(shelf.y)
        && Number.isFinite(shelf.width) && Array.isArray(shelf.books));
    });
  if (!data?.bookmarks || typeof data.bookmarks !== "object") return false;
  if (data.version === 1) return validCollections(data.collections);
  return [2, 3].includes(data.version) && Array.isArray(data.sheets) &&
    (data.version === 3 || data.sheets.length > 0) &&
    data.sheets.every(sheet => typeof sheet?.id === "string" && typeof sheet.title === "string" &&
      Array.isArray(sheet.cabinets) && validCollections(sheet.collections) &&
      sheet.cabinets.every(cabinet => typeof cabinet?.id === "string" && Number.isFinite(cabinet.x) &&
        Number.isFinite(cabinet.y) && Number.isFinite(cabinet.width) && Number.isFinite(cabinet.height)));
}

function measures(book, presentation = DEFAULT_VIEW) {
  const cover = presentation.display === "cover";
  const heightMM = physical(book.shelfHeight, physical(book.height, 180));
  const widthMM = cover ? physical(book.shelfWidth, physical(book.width, 120)) : physical(book.thickness, 25);
  const height = presentation.scale === "uniform" ? 144 : Math.min(BOOK_HEIGHT, heightMM * 0.55);
  const sourceRatio = presentation.scale === "uniform" && presentation.fit === "original"
    ? physical(cover ? book.coverRatio : book.spineRatio, null) : null;
  const width = Math.max(cover ? 36 : book.spine ? 9 : 22,
    Math.min(cover ? 240 : 94, height * (sourceRatio ?? widthMM / heightMM)));
  return { height, width };
}

function arrange(books, presentation) {
  if (!books.length) return [];
  const shelves = [];
  let group = [];
  let width = 24;
  for (const book of books) {
    const pixels = measures(book, presentation).width + 4;
    if (group.length && width + pixels > 520) {
      const i = shelves.length;
      shelves.push(shelfAt(42 + (i % 2) * 552, 52 + Math.floor(i / 2) * 242, 520, group));
      group = [];
      width = 24;
    }
    group.push(book.key);
    width += pixels;
  }
  const i = shelves.length;
  shelves.push(shelfAt(42 + (i % 2) * 552, 52 + Math.floor(i / 2) * 242, 520, group));
  return shelves;
}

function shelfWidth(books, presentation) {
  return Math.max(MIN_WIDTH, Math.ceil(26 + books.reduce((width, book) => width + measures(book, presentation).width + 4, 0)));
}

function limited(value, fallback, min, max) {
  return Math.max(min, Math.min(max, Number.isFinite(value) ? value : fallback));
}

const DESIGN_KEYS = ["material", "tint", "background", "plankHeight", "fontSize", "backdropOpacity", "showTitle"];
const DESIGN_DEFAULTS = {wood: "walnut", material: "wood", fontSize: 14, backdropOpacity: 100, showTitle: true};
const SHELF_BACKGROUND = {pattern: "velvet", color: SHELF_COLOR, color2: "#211d2b", image: ""};

function shelfHasDesign(shelf) {
  return Boolean(shelf.customDesign || DESIGN_KEYS.some(key => shelf[key] != null) ||
    (shelf.wood && shelf.wood !== "walnut"));
}

function designFor(shelf, sheet) {
  const base = {...DESIGN_DEFAULTS, plankHeight: sheet?.plankHeight || PLANK_HEIGHT, background: SHELF_BACKGROUND};
  const scoped = shelf && shelfHasDesign(shelf) ? shelf : sheet?.shelfDesign;
  if (!scoped) return base;
  for (const key of [...DESIGN_KEYS, "wood"]) {
    if (scoped[key] != null) base[key] = scoped[key];
  }
  return base;
}

function plankHeight(shelf, sheet) {
  return limited(designFor(shelf, sheet).plankHeight, PLANK_HEIGHT, 16, 96);
}

function shelfHeight(books, presentation, plank = PLANK_HEIGHT) {
  return Math.max(40, 8 + Math.ceil(books.reduce((highest, book) =>
    Math.max(highest, measures(book, presentation).height), 0))) + plank;
}

function displayShelves(shelves, library, presentation, sheet) {
  const ordered = [...shelves].sort((a, b) => a.y - b.y || a.x - b.x);
  const layout = new Map();
  const placed = [];
  for (const shelf of ordered) {
    const books = shelf.books.map(key => library.get(key)).filter(Boolean);
    const design = designFor(shelf, sheet);
    const font = limited(design.fontSize, 14, 8, 36);
    const caption = design.showTitle ? Math.min(700, 32 + (shelf.title || "").length * font * 0.56) : 0;
    const minWidth = Math.max(caption, books.length ? shelfWidth(books, presentation) : MIN_WIDTH);
    const width = Math.max(shelf.width, minWidth);
    const height = shelfHeight(books, presentation, plankHeight(shelf, sheet));
    let x = shelf.x;
    let y = shelf.y;
    for (const peer of placed) {
      if (Math.abs(peer.baseY - shelf.y) < SHELF_ROW_TOLERANCE && peer.x + peer.width + SHELF_GAP > x) {
        x = peer.x + peer.width + SHELF_GAP;
      }
    }
    for (const peer of placed) {
      if (Math.abs(peer.baseY - shelf.y) >= SHELF_ROW_TOLERANCE && x < peer.x + peer.width + SHELF_GAP &&
          x + width + SHELF_GAP > peer.x && y < peer.y + peer.height + SHELF_GAP) {
        y = peer.y + peer.height + SHELF_GAP;
      }
    }
    const spot = {x, y, width, minWidth, height, baseY: shelf.y};
    placed.push(spot);
    layout.set(shelf.id, spot);
  }
  return layout;
}

function compactShelves(shelves, library, presentation, sheet) {
  const layout = displayShelves(shelves, library, presentation, sheet);
  const ordered = [...shelves].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows = [];
  for (const shelf of ordered) {
    const row = rows.at(-1);
    if (row && shelf.y - row[0].y < SHELF_ROW_TOLERANCE) row.push(shelf);
    else rows.push([shelf]);
  }
  let y = 52;
  const positions = new Map();
  for (const row of rows) {
    let x = 42;
    let height = 0;
    for (const shelf of row.sort((a, b) => a.x - b.x || a.y - b.y)) {
      const spot = layout.get(shelf.id);
      positions.set(shelf.id, {x, y, width: spot.minWidth});
      x += spot.minWidth + SHELF_GAP;
      height = Math.max(height, spot.height);
    }
    y += height + SHELF_GAP;
  }
  return shelves.map(shelf => ({...shelf, ...positions.get(shelf.id), books: [...shelf.books]}));
}

function layoutCabinets(sheet, kind, library, presentation) {
  const result = new Map();
  for (const cabinet of [FREE, ...[...sheet.cabinets].sort((a, b) => a.y - b.y || a.x - b.x)]) {
    const shelves = cabinetShelves(sheet, kind, cabinet);
    const layout = displayShelves(shelves, library, presentation, sheet);
    const spots = [...layout.values()];
    const header = sheet.showCabinets && cabinet !== FREE ? CABINET_HEADER : 0;
    const minWidth = Math.max(240, ...spots.map(spot => spot.x + spot.width + 24));
    const minHeight = Math.max(120, header + Math.max(0, ...spots.map(spot => spot.y + spot.height + 24)));
    const width = header ? Math.max(cabinet.width, minWidth) : minWidth;
    const height = header ? Math.max(cabinet.height, minHeight) : minHeight;
    let {x, y} = cabinet;
    for (const [id, peer] of result) {
      if (id === FREE.id) continue;
      if (Math.abs(cabinet.y - peer.baseY) < CABINET_GAP && x < peer.x + peer.width + CABINET_GAP) {
        x = peer.x + peer.width + CABINET_GAP;
      }
    }
    for (const [id, peer] of result) {
      if (id === FREE.id) continue;
      if (x < peer.x + peer.width + CABINET_GAP && x + width + CABINET_GAP > peer.x &&
          y < peer.y + peer.height + CABINET_GAP) y = peer.y + peer.height + CABINET_GAP;
    }
    result.set(cabinet.id, {x, y, width, height, baseY: cabinet.y, shelves, layout, minWidth, minHeight, header});
  }
  return result;
}

function compareSeries(a, b) {
  if (Boolean(a.series) !== Boolean(b.series)) return a.series ? -1 : 1;
  return BY_TITLE.compare(a.series, b.series) ||
    ((a.shelfOrder ?? a.volume ?? Infinity) - (b.shelfOrder ?? b.volume ?? Infinity)) || BY_TITLE.compare(a.title, b.title);
}

function compareForView(a, b, sort, descending) {
  const direction = descending ? -1 : 1;
  if (sort === "title") return direction * BY_TITLE.compare(a.title, b.title);
  if (sort === "series") {
    if (Boolean(a.series) !== Boolean(b.series)) return a.series ? -1 : 1;
    return direction * BY_TITLE.compare(a.series, b.series) || compareSeries(a, b);
  }
  const value = book => {
    if (sort === "readDate") {
      const stamp = Date.parse(book.readDate);
      return Number.isFinite(stamp) ? stamp : null;
    }
    if (sort === "height") return physical(book.shelfHeight, physical(book.height, null));
    if (sort === "width") return physical(book.shelfWidth, physical(book.width, null));
    return physical(book[sort], null);
  };
  const left = value(a), right = value(b);
  if (left === null || right === null) return Number(left === null) - Number(right === null) || compareSeries(a, b);
  return direction * (left - right) || compareSeries(a, b);
}

function packShelves(shelves, widthFor, rowWidth) {
  let x = 42;
  let y = 52;
  let rowHeight = 0;
  const right = 42 + Math.max(MIN_WIDTH, rowWidth);
  return shelves.map(shelf => {
    const {width, height} = widthFor(shelf);
    if (x !== 42 && x + width > right) {
      x = 42;
      y += rowHeight + SHELF_GAP;
      rowHeight = 0;
    }
    const placed = {...shelf, x, y};
    x += width + SHELF_GAP;
    rowHeight = Math.max(rowHeight, height);
    return placed;
  });
}

function nearbyAuthorGroups(groups) {
  const broad = /^(?:эксклюзивная классика|графические романы|азбука классика|мировая классика|книга на все времена|манга|большие книги)(?: |$)/u;
  const bySeries = new Map();
  const names = new Map();
  for (const group of groups) {
    for (const book of group.books) {
      const series = seriesKey(book.series);
      if (!series || broad.test(series)) continue;
      if (!bySeries.has(series)) bySeries.set(series, new Set());
      bySeries.get(series).add(group);
      if (!names.has(group)) names.set(group, new Set());
      names.get(group).add(series);
    }
  }
  const seen = new Set();
  const visitedSeries = new Set();
  const ordered = [];
  for (const first of groups) {
    if (seen.has(first)) continue;
    const cluster = [first];
    seen.add(first);
    for (const group of cluster) {
      for (const series of names.get(group) || []) {
        if (visitedSeries.has(series)) continue;
        visitedSeries.add(series);
        for (const neighbor of bySeries.get(series)) {
          if (seen.has(neighbor)) continue;
          seen.add(neighbor);
          cluster.push(neighbor);
        }
      }
    }
    ordered.push(...cluster);
  }
  return ordered;
}

function automaticLayout(books, mode, rowWidth, presentation, sheet) {
  if (!books.length) return [];
  if (mode === "single") {
    return [shelfAt(42, 52, shelfWidth(books, presentation), books.map(book => book.key), "Все книги")];
  }

  const groups = new Map();
  const ungrouped = [];
  for (const book of books) {
    const name = mode === "author" ? book.author.trim().replace(/\s+/g, " ") : book.series;
    const key = seriesKey(name);
    if (!key) {
      ungrouped.push(book);
      continue;
    }
    if (!groups.has(key)) groups.set(key, {name, books: []});
    groups.get(key).books.push(book);
  }

  let ordered = [...groups.values()].sort((a, b) => BY_TITLE.compare(a.name, b.name));
  if (mode === "author") ordered = nearbyAuthorGroups(ordered);
  if (ungrouped.length) ordered.push({name: mode === "author" ? "Без автора" : "Без серии", books: ungrouped});
  const geometry = new Map();
  const result = [];
  for (const group of ordered) {
    group.books.sort(compareSeries);
    let chunk = [];
    let width = 26;
    const push = () => {
      const titleWidth = Math.min(700, 32 + group.name.length * (sheet.shelfDesign?.fontSize || 14) * 0.56);
      const shelf = shelfAt(42, 52, Math.max(MIN_WIDTH, width, titleWidth), chunk.map(book => book.key), group.name);
      geometry.set(shelf.id, {width: shelf.width, height: shelfHeight(chunk, presentation, plankHeight(null, sheet))});
      result.push(shelf);
      chunk = [];
      width = 26;
    };
    for (const book of group.books) {
      const bookWidth = measures(book, presentation).width + 4;
      if (chunk.length && width + bookWidth > Math.max(260, rowWidth)) push();
      chunk.push(book);
      width += bookWidth;
    }
    push();
  }
  return packShelves(result, shelf => geometry.get(shelf.id), rowWidth);
}

function previewPosition(rect, width, height, viewportWidth, viewportHeight) {
  const gap = 7;
  if (viewportWidth < gap * 2 + 1 || viewportHeight < gap * 2 + 1) return null;
  const maxHeight = viewportHeight - gap * 2;
  const w = Math.min(width, viewportWidth - gap * 2);
  const h = Math.min(height, maxHeight);
  const clamp = (value, limit, size) => Math.max(gap, Math.min(value, limit - gap - size));
  const below = viewportHeight - rect.bottom - gap * 2;
  const above = rect.top - gap * 2;
  const left = rect.left - gap * 2;
  const right = viewportWidth - rect.right - gap * 2;
  if (below >= h) return {left: clamp(rect.left, viewportWidth, w), top: rect.bottom + gap, maxHeight};
  if (above >= h) return {left: clamp(rect.left, viewportWidth, w), top: rect.top - gap - h, maxHeight};
  if (right >= w) return {left: rect.right + gap, top: clamp(rect.top, viewportHeight, h), maxHeight};
  if (left >= w) return {left: rect.left - gap - w, top: clamp(rect.top, viewportHeight, h), maxHeight};
  // Stay completely inside even in a very small pane.
  return {
    left: clamp(rect.left + (rect.width - w) / 2, viewportWidth, w),
    top: clamp(above > below ? rect.top - gap - h : rect.bottom + gap, viewportHeight, h),
    maxHeight,
  };
}

function placeBooks(shelves, keys, destination, index) {
  if (!keys.length || (destination && !shelves.includes(destination))) return false;
  const picked = new Set(keys);
  const remaining = shelf => shelf.books.filter(id => !picked.has(id));
  if (!destination && !shelves.some(shelf => shelf.books.some(id => picked.has(id)))) return false;
  const changedElsewhere = shelves.some(shelf => shelf !== destination && shelf.books.some(key => picked.has(key)));
  if (destination) {
    const before = destination.books.slice(0, index).filter(id => !picked.has(id)).length;
    const next = remaining(destination);
    next.splice(before, 0, ...keys);
    if (!changedElsewhere && next.length === destination.books.length &&
        next.every((key, offset) => key === destination.books[offset])) {
      return false;
    }
    destination.books = next;
  }
  for (const shelf of shelves) if (shelf !== destination) shelf.books = remaining(shelf);
  return true;
}

function migrateMarks(bookmarks) {
  if (Array.isArray(bookmarks)) {
    return Object.fromEntries(bookmarks.filter(id => typeof id === "string")
      .map(id => [id, {...DEFAULT_MARK, color: "#c36b59"}]));
  }
  return bookmarks;
}

function seriesKey(value) {
  return String(value || "").normalize("NFKC").toLowerCase().replaceAll("ё", "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function shelfSeries(value) {
  const name = String(value || "").trim();
  const key = seriesKey(name);
  if (["манга", "графические романы манга"].includes(key)) return "";
  for (const franchise of ["Атака на титанов", "Токийский гуль", "Врата Штейна", "Магическая битва", "Король на все времена"]) {
    const target = seriesKey(franchise);
    if (key === target || key.startsWith(target + " ") || key.endsWith(" " + target)) return franchise;
  }
  return name;
}

function reconcileCatalog(state, kind, library) {
  const previous = new Map();
  for (const book of library.values()) {
    for (const key of book.previousKeys || []) {
      if (!library.has(key) && typeof key === "string") previous.set(key, book.key);
    }
  }
  const resolve = key => previous.get(key) || key;
  let changed = false;
  const replace = (record, field, values) => {
    const old = record[field];
    if (values.length !== old.length || values.some((key, index) => key !== old[index])) {
      record[field] = values;
      changed = true;
    }
  };
  const migrateShelves = (shelves, placed = new Set()) => {
    for (const shelf of shelves) {
      const keys = [];
      for (const key of shelf.books.map(resolve)) {
        if (placed.has(key)) continue;
        placed.add(key);
        keys.push(key);
      }
      replace(shelf, "books", keys);
    }
    return placed;
  };
  const oldSeries = new Set(["манга", "графические романы манга", "графические романы манга атака на титанов",
    "графические романы магическая битва", "магическая битва 0", "врата штейна 0",
    "король на все времена мягкая обложка", "эксклюзив русская классика"]);
  const fixSeries = shelves => {
    for (const shelf of [...shelves]) {
      if (!oldSeries.has(seriesKey(shelf.title)) || !shelf.books.length) continue;
      const books = shelf.books.map(key => library.get(key));
      if (books.some(book => !book)) continue;
      const legacy = seriesKey(shelf.title);
      if (legacy === "манга" || legacy === "графические романы манга") {
        const targets = new Map(shelves.filter(other => other !== shelf && other.cabinetId === shelf.cabinetId
          && !oldSeries.has(seriesKey(other.title))).map(other => [seriesKey(other.title), other]));
        const reposition = new Set(["атака на титанов", "токийский гуль", "врата штейна", "магическая битва"]);
        const remaining = books.filter(book => {
          const group = seriesKey(book.series);
          const target = reposition.has(group) && targets.get(group);
          if (!target) return true;
          target.books.push(book.key);
          return false;
        });
        if (remaining.length !== books.length) {
          replace(shelf, "books", remaining.map(book => book.key));
          if (!shelf.books.length) {
            shelves.splice(shelves.indexOf(shelf), 1);
            continue;
          }
        }
      }
      const groups = new Set(shelf.books.map(key => library.get(key).series || "Без серии"));
      if (groups.size !== 1) continue;
      const [title] = groups;
      const target = shelves.find(other => other !== shelf && other.cabinetId === shelf.cabinetId &&
        seriesKey(other.title) === seriesKey(title));
      if (target) {
        target.books.push(...shelf.books);
        shelves.splice(shelves.indexOf(shelf), 1);
      } else shelf.title = title;
      changed = true;
    }
  };
  const migrateStore = (store, placed) => {
    if (Array.isArray(store?.[kind])) replace(store, kind, [...new Set(store[kind].map(resolve))].filter(key => !placed.has(key)));
  };
  const steins = "work:врата штейна";
  const steinsZero = steins + " 0";
  const hasSteins = kind === "work" && library.has(steins) && library.has(steinsZero);
  const restoreSteins = (shelves, books, reserved) => {
    if (books.has(steinsZero) || reserved?.includes(steinsZero)) return;
    const shelf = shelves.find(shelf => shelf.books.includes(steins));
    if (!shelf) return;
    shelf.books.splice(shelf.books.indexOf(steins) + 1, 0, steinsZero);
    books.add(steinsZero);
    changed = true;
  };
  const migrateWorkspace = workspace => {
    if (!Array.isArray(workspace?.sheets)) return;
    for (const sheet of workspace.sheets) {
      if (sheet.kind !== kind) continue;
      migrateShelves(sheet.collections[kind] || []);
      fixSeries(sheet.collections[kind] || []);
    }
    for (const pool of workspace.pools || []) migrateStore(pool.reserve, new Set());
    if (hasSteins) {
      for (const sheet of workspace.sheets) {
        if (sheet.kind !== kind || sheet.restoredSteinsZero) continue;
        const present = new Set(bookLocations(sheetScope(workspace, sheet), kind).keys());
        restoreSteins(sheet.collections[kind] || [], present, reserveStore(workspace, sheet).work);
        sheet.restoredSteinsZero = true;
        changed = true;
      }
    }
  };
  migrateWorkspace(state);
  for (const layout of state.layouts || []) {
    if (layout.scope === "all") migrateWorkspace(layout.data);
    if (layout.scope === "sheet" && layout.data?.collections) {
      migrateWorkspace({sheets: [layout.data], pools: [layout.pool || newPool(layout.data.poolId)]});
    }
  }
  for (const key of previous.keys()) {
    if (!state.bookmarks[key]) continue;
    state.bookmarks[resolve(key)] ??= state.bookmarks[key];
    delete state.bookmarks[key];
    changed = true;
  }
  return changed;
}

function localDate(value) {
  return [String(value.getFullYear()).padStart(4, "0"),
    String(value.getMonth() + 1).padStart(2, "0"), String(value.getDate()).padStart(2, "0")].join("-");
}

function readingDate(value) {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + "T12:00:00" : value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function readingProgress(meta) {
  const journalUpdate = readingDate(meta.book_progress_updated_at);
  const pluginUpdate = readingDate(meta.library_progress_updated_at);
  const pluginRead = readingDate(meta.library_last_read);
  const journalIsNewer = journalUpdate && (pluginUpdate ? journalUpdate > pluginUpdate
    : pluginRead && localDate(journalUpdate) > localDate(pluginRead));
  const journalRead = readingDate(meta.book_read_date);
  const journalStatus = meta.book_status || "";
  const journalDate = journalStatus === "Прочитано" ? journalRead : journalUpdate || journalRead;
  if (journalIsNewer) return {page: meta.book_current_page, status: journalStatus, lastRead: journalDate};
  const status = READING_STATUSES.some(([value]) => value === meta.library_status) ? meta.library_status
    : typeof meta.library_finished === "boolean" ? (meta.library_finished ? "Прочитано" : "Читаю")
    : journalStatus;
  return {
    page: Object.hasOwn(meta, "library_page") ? meta.library_page : meta.book_current_page,
    status,
    lastRead: Object.hasOwn(meta, "library_last_read") ? pluginRead : journalDate,
  };
}

function bookFolder(path, folder) {
  if (folder === "/" || (folder && path.startsWith(folder + "/"))) {
    const relative = folder === "/" ? path : path.slice(folder.length + 1);
    return !relative.split("/").includes("_views");
  }
  return false;
}

function noteKind(path, folders, explicit) {
  const matches = KINDS.filter(kind => bookFolder(path, folders[kind]));
  if (explicit) return matches.includes(explicit) ? explicit : null;
  if (matches.length < 2) return matches[0] || null;
  const [a, b] = matches;
  return folders[a] === folders[b] ? null : folders[a].length > folders[b].length ? a : b;
}

function folderValue(value) {
  const path = value.trim().replace(/\\/g, "/");
  if (!path || /^\/+$/u.test(path)) return path ? "/" : "";
  if (/^(?:\/|[a-z]:)|(?:^|\/)\.{1,2}(?:\/|$)/iu.test(path)) return null;
  return normalizePath(path);
}

function hex(value, fallback) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

function pattern(value, fallback) {
  return BACKGROUNDS.some(([name]) => name === value) ? value : fallback;
}

function typeOfMaterial(value) {
  return MATERIALS.some(([name]) => name === value) ? value : "wood";
}

function colorField(parent, label, value) {
  const field = node(parent, "label", "ks-field ks-color-field", label);
  const input = node(field, "input");
  input.type = "color";
  input.value = value;
  return input;
}

function choose(parent, label, values, value) {
  const field = node(parent, "label", "ks-field", label);
  return options(field, values, label, value, () => {});
}

function sheetPoolPicker(form, state, current) {
  const pool = choose(form, "Набор книг", [...state.pools.map(item => [item.id, item.name]),
    ["new", "Создать набор…"]], current);
  const label = node(form, "label", "ks-field", "Название нового набора");
  const name = node(label, "input", "ks-input");
  name.value = "";
  label.hidden = true;
  pool.addEventListener("change", () => {
    label.hidden = pool.value !== "new";
    name.required = !label.hidden;
    if (name.required) name.focus();
  });
  node(form, "small", "ks-dialog-help", "Листы с одним набором делят книги и резерв. У нового набора свой полный каталог.");
  return () => {
    if (pool.value !== "new") return pool.value;
    if (!name.value.trim()) { name.focus(); return null; }
    const created = newPool(undefined, name.value.trim());
    state.pools.push(created);
    return created.id;
  };
}

function numberField(parent, label, value, min, max, placeholder) {
  const field = node(parent, "label", "ks-field", label);
  const input = node(field, "input");
  input.type = "number";
  input.min = min;
  input.max = max;
  input.value = value ?? "";
  input.placeholder = placeholder ?? "";
  return input;
}

function mutedPreset(color, weight = 0.3) {
  const base = [35, 32, 38];
  return "#" + base.map((value, index) => {
    const channel = parseInt(color.slice(1 + index * 2, 3 + index * 2), 16);
    return Math.round(value * (1 - weight) + channel * weight).toString(16).padStart(2, "0");
  }).join("");
}

function paintBackground(element, plugin, settings, fallback, preset) {
  element.dataset.pattern = pattern(settings?.pattern, preset);
  const color = hex(settings?.color, fallback);
  element.style.setProperty("--ks-background", color);
  element.style.setProperty("--ks-gradient", `linear-gradient(138deg, ${color}, ${hex(settings?.color2, "#211d2b")})`);
  const src = plugin.resource(settings?.image);
  element.style.setProperty("--ks-background-art", src ? "url(" + JSON.stringify(src) + ")" : "none");
  const selected = element.dataset.pattern;
  const texture = src ? "none" : plugin.texture(BACKGROUND_TEXTURES[selected] || (Object.hasOwn(TEXTURE_TINTS, selected) ? selected : ""));
  element.style.setProperty("--ks-backdrop-texture", texture);
  element.style.setProperty("--ks-backdrop-tint", texture === "none" ? "none"
    : element.dataset.pattern === "velvet"
      ? "linear-gradient(145deg, color-mix(in srgb, var(--ks-background) 84%, transparent), color-mix(in srgb, var(--ks-background) 96%, transparent))"
      : "linear-gradient(color-mix(in srgb, var(--ks-background) 42%, transparent), color-mix(in srgb, var(--ks-background) 52%, transparent))");
}

function paintShelf(panel, shelf, plugin) {
  panel.dataset.material = typeOfMaterial(shelf.material);
  const material = panel.dataset.material;
  const texture = plugin.texture(MATERIAL_TEXTURES[material] || (Object.hasOwn(TEXTURE_TINTS, material) ? material : ""));
  panel.style.setProperty("--ks-plank-texture", texture);
  panel.style.setProperty("--ks-plank-tint", texture === "none" ? "none"
    : "linear-gradient(color-mix(in srgb, var(--ks-material-tint) 42%, transparent), color-mix(in srgb, var(--ks-material-tint) 50%, transparent))");
  const [tint] = WOOD_COLORS[shelf.wood] || WOOD_COLORS.walnut;
  const shade = hex(shelf.tint, tint);
  panel.style.setProperty("--ks-material-tint", shade);
  const rgb = [1, 3, 5].map(i => parseInt(shade.slice(i, i + 2), 16));
  const light = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000 > 125;
  panel.style.setProperty("--ks-plank-ink", light ? "#181512" : "#fff1df");
}

class ArtChooser extends FuzzySuggestModal {
  constructor(app, onChoose) {
    super(app);
    this.onChoose = onChoose;
    this.setPlaceholder("Найти картинку в хранилище");
  }
  getItems() {
    return this.app.vault.getFiles().filter(file => /^(png|jpe?g|webp|avif|gif|bmp)$/i.test(file.extension));
  }
  getItemText(file) { return file.path; }
  onChooseItem(file) { this.onChoose(file.path); }
}

class NamedLayoutDialog extends Modal {
  constructor(app, heading, value, onSave, label = "Сохранить") {
    super(app);
    Object.assign(this, {heading, value, onSave, label});
  }

  onOpen() {
    this.setTitle(this.heading);
    const form = node(this.contentEl, "form", "ks-dialog-form");
    const field = node(form, "label", "ks-field", "Название");
    const input = node(field, "input");
    input.value = this.value;
    input.required = true;
    input.maxLength = 80;
    const save = node(form, "button", "mod-cta", this.label);
    save.type = "submit";
    form.addEventListener("submit", event => {
      event.preventDefault();
      const name = input.value.trim();
      if (!name) return;
      this.close();
      this.onSave(name);
    });
    input.focus();
    input.select();
  }

  onClose() { this.contentEl.replaceChildren(); }
}

class ShelfPicker extends FuzzySuggestModal {
  constructor(app, items, onChoose) {
    super(app);
    this.items = items;
    this.onChoose = onChoose;
    this.setPlaceholder("Найти лист, шкаф или полку");
  }
  getItems() { return this.items; }
  getItemText(item) { return item.label; }
  onChooseItem(item) { this.onChoose(item); }
}

class LayoutsDialog extends Modal {
  constructor(view) {
    super(view.app);
    this.view = view;
  }

  onOpen() {
    const state = this.view.plugin.state;
    this.setTitle("Расстановки");
    const root = node(this.contentEl, "div", "ks-dialog-form");
    const actions = node(root, "div", "ks-dialog-actions");
    for (const [scope, label] of [["sheet", "Сохранить лист"], ["all", "Сохранить все листы"]]) {
      action(actions, label, label, () => { this.close(); this.view.saveLayout(scope); })
        .disabled = scope === "sheet" && !this.view.sheet;
    }
    if (!state.layouts.length) {
      node(root, "p", "ks-dialog-help", "Сохранённых расстановок пока нет.");
      return;
    }
    const list = node(root, "div", "ks-layout-history");
    for (const layout of [...state.layouts].reverse()) {
      const line = node(list, "div", "ks-layout-record");
      const info = node(line, "div");
      node(info, "strong", "", layout.title);
      const scope = layout.scope === "all" ? "Все листы" : "Лист «" + layout.data.title + "»";
      node(info, "small", "ks-dialog-help", scope + " · " + READING_DATE.format(layout.saved));
      action(line, "Восстановить", "Восстановить расстановку «" + layout.title + "»", () => {
        this.close();
        this.view.restoreSavedLayout(layout);
      });
    }
  }

  onClose() { this.contentEl.replaceChildren(); }
}

function drawAppearance(container, plugin, record, scope, onSave, onChange, withSubmit = true) {
  const furniture = scope !== "sheet";
  const shelfControls = scope === "shelf" || scope === "defaults";
  const [tint] = WOOD_COLORS[record.wood] || WOOD_COLORS.walnut;
  const wall = furniture ? SHELF_COLOR : SCENE_COLOR;
  const settings = furniture ? record.background : record;
  const form = node(container, "form", "ks-shelf-form");
  let title, material, materialColor, thickness, fontSize, opacity, showTitle;
  if (furniture) {
    if (scope !== "defaults") {
      const label = node(form, "label", "ks-field", scope === "shelf" ? "Подпись на полке" : "Название шкафа");
      title = node(label, "input", "ks-input");
      title.value = record.title || "";
      title.placeholder = "Например, Манга";
      title.maxLength = 80;
    }
    material = choose(form, "Материал планки", MATERIALS, typeOfMaterial(record.material));
    materialColor = colorField(form, "Цвет материала", hex(record.tint, tint));
    if (shelfControls) {
      thickness = numberField(form, "Толщина полки, px", record.plankHeight, 16, 96, "Как на листе");
      fontSize = numberField(form, "Размер подписи, px", record.fontSize ?? 14, 8, 36);
      opacity = numberField(form, "Непрозрачность фона, %", record.backdropOpacity ?? 100, 0, 100);
      showTitle = choose(form, "Подписи полок", [["yes", "Показывать"], ["no", "Скрыть"]],
        record.showTitle === false ? "no" : "yes");
    }
    material.addEventListener("change", () => {
      if (Object.hasOwn(TEXTURE_TINTS, material.value)) materialColor.value = TEXTURE_TINTS[material.value];
      updateSample();
    });
  }
  const field = node(form, "fieldset", "ks-background-fields");
  node(field, "legend", "", furniture ? "Задняя стенка" : "Общий фон");
  const style = choose(field, "Фактура фона", BACKGROUNDS, pattern(settings?.pattern, "velvet"));
  const color = colorField(field, "Цвет фона", hex(settings?.color, wall));
  const gradient = node(field, "div", "ks-gradient-controls");
  const color2 = colorField(gradient, "Второй цвет градиента", hex(settings?.color2, "#211d2b"));
  const palette = node(field, "details", "ks-gradient-palette");
  palette.open = style.value === "gradient";
  node(palette, "summary", "", "48 готовых палитр");
  const swatchButtons = [];
  for (const [group, presets] of GRADIENT_PALETTES) {
    node(palette, "strong", "", group);
    const swatches = node(palette, "div", "ks-gradient-swatches");
    for (const [name, start, end] of presets) {
      const from = mutedPreset(start);
      const to = mutedPreset(end);
      const swatch = action(swatches, "", name, () => {
        style.value = "gradient";
        color.value = from;
        color2.value = to;
        image = "";
        showName();
      }, "ks-preset-swatch");
      swatchButtons.push(swatch);
      swatch.style.setProperty("--ks-preset", `linear-gradient(138deg, ${from}, ${to})`);
    }
  }
  let image = settings?.image || "";
  const sample = node(field, "div", "ks-backdrop-sample");
  sample.setAttribute("aria-hidden", "true");
  const plankSample = furniture ? node(form, "div", "ks-plank-sample") : null;
  if (plankSample) node(plankSample, "div", "ks-wood", "Материал планки");
  const background = () => ({pattern: style.value, color: color.value, color2: color2.value, image});
  const updateSample = () => {
    gradient.hidden = style.value !== "gradient";
    paintBackground(sample, plugin, background(), wall, "velvet");
    if (plankSample) paintShelf(plankSample, {material: material.value, tint: materialColor.value}, plugin);
  };
  style.addEventListener("change", () => {
    if (Object.hasOwn(TEXTURE_TINTS, style.value)) color.value = TEXTURE_TINTS[style.value];
    if (style.value === "gradient") palette.open = true;
    updateSample();
  });
  for (const control of [style, color, color2, material, materialColor]) {
    control?.addEventListener("input", updateSample);
    control?.addEventListener("change", updateSample);
  }
  const picture = node(field, "div", "ks-art-controls");
  const pictureName = node(picture, "span", "ks-art-name");
  let onPicture;
  const showName = () => {
    pictureName.textContent = image.split("/").pop() || "Без картинки";
    updateSample();
  };
  action(picture, "Картинка из хранилища", "Выбрать фоновую картинку", () => {
    new ArtChooser(plugin.app, path => { image = path; showName(); onPicture?.(); }).open();
  });
  const removePicture = action(picture, "Убрать", "Убрать фоновую картинку", () => { image = ""; showName(); });
  const read = () => furniture ? {
    ...(title ? {title: title.value.trim() || (scope === "cabinet" ? record.title : "")} : {}),
    material: material.value, tint: materialColor.value, background: background(),
    ...(shelfControls ? {
      plankHeight: thickness.value ? limited(Number(thickness.value), PLANK_HEIGHT, 16, 96) : undefined,
      fontSize: fontSize.value ? limited(Number(fontSize.value), 14, 8, 36) : 14,
      backdropOpacity: opacity.value ? limited(Number(opacity.value), 100, 0, 100) : 100,
      showTitle: showTitle.value !== "no",
    } : {}),
  } : background();
  showName();
  if (onChange) {
    form.addEventListener("input", () => onChange(read()));
    form.addEventListener("change", () => onChange(read()));
    for (const button of [...swatchButtons, removePicture]) {
      button.addEventListener("click", () => onChange(read()));
    }
    onPicture = () => onChange(read());
  }
  if (withSubmit) node(form, "button", "mod-cta", onChange ? "Готово" : "Сохранить").type = "submit";
  form.addEventListener("submit", event => {
    event.preventDefault();
    onSave(read());
  });
  if (!onChange) {
    title?.focus();
    title?.select();
  }
}

class Appearance extends Modal {
  constructor(plugin, record, onSave, scope = "sheet") {
    super(plugin.app);
    this.plugin = plugin;
    this.record = record;
    this.onSave = onSave;
    this.scope = scope;
  }

  onOpen() {
    this.setTitle({cabinet: "Оформление шкафа", sheet: "Фон листа"}[this.scope]);
    drawAppearance(this.contentEl, this.plugin, this.record || {}, this.scope, changes => {
      this.onSave(changes);
      this.close();
    });
  }

  onClose() { this.contentEl.replaceChildren(); }
}

class ReadingDialog extends Modal {
  constructor(view, book) {
    super(view.app);
    this.view = view;
    this.book = book;
  }

  onOpen() {
    const book = this.book;
    const total = physical(book.total, null);
    this.setTitle("Прогресс чтения");
    const form = node(this.contentEl, "form", "ks-shelf-form ks-reading-form");
    node(form, "strong", "", book.title);
    const page = numberField(form, total ? "Последняя прочитанная страница из " + total
      : "Последняя прочитанная страница", book.page, 1, total || "", "");
    page.step = "1";
    const date = node(node(form, "label", "", "Дата чтения"), "input");
    date.type = "date";
    const today = localDate(new Date());
    const lastRead = book.lastRead ? localDate(book.lastRead) : "";
    const status = choose(form, "Статус", READING_STATUSES,
      READING_STATUSES.some(([value]) => value === book.status) ? book.status : "Читаю");
    date.value = status.value === "Заброшено" ? lastRead : today;
    date.required = status.value !== "Заброшено";
    let dateEdited = false;
    date.addEventListener("change", () => { dateEdited = true; });
    status.addEventListener("change", () => {
      date.required = status.value !== "Заброшено";
      if (!dateEdited) date.value = date.required ? today : lastRead;
    });
    const message = node(form, "div", "ks-reading-error");
    message.setAttribute("role", "alert");
    const save = node(form, "button", "mod-cta", "Сохранить");
    save.type = "submit";
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (save.disabled) return;
      const state = status.value;
      const value = page.value === "" ? (state === "Прочитано" ? total : null) : Number(page.value);
      if ((value == null && state === "Читаю") || (value != null &&
        (!Number.isSafeInteger(value) || value < 1 || (total && value > total)))) {
        message.textContent = "Укажи последнюю прочитанную страницу.";
        return;
      }
      const dayText = date.value;
      const day = readingDate(dayText);
      if (dayText ? !day || localDate(day) !== dayText : state !== "Заброшено") {
        message.textContent = "Укажи дату чтения.";
        return;
      }
      message.textContent = "";
      save.disabled = true;
      try {
        await this.app.fileManager.processFrontMatter(book.file, frontmatter => {
          frontmatter.library_page = value;
          frontmatter.library_last_read = dayText || null;
          frontmatter.library_status = state;
          frontmatter.library_finished = state === "Прочитано";
          frontmatter.library_progress_updated_at = new Date().toISOString();
        });
        this.close();
        new Notice("Прогресс чтения сохранён.");
      } catch (error) {
        message.textContent = "Не удалось сохранить прогресс. " + error.message;
        save.disabled = false;
      }
    });
  }

  onClose() { this.contentEl.replaceChildren(); }
}

class LibrarySettings extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const {containerEl} = this;
    containerEl.replaceChildren();
    if (!this.plugin.state) {
      node(containerEl, "p", "", this.plugin.error || "Загрузка настроек…");
      return;
    }
    node(containerEl, "p", "", "Укажи папки с Markdown-заметками внутри хранилища. Подпапки тоже учитываются.");
    const inputs = {};
    for (const [kind, name] of [["edition", "Папка изданий"], ["work", "Папка произведений"]]) {
      new Setting(containerEl).setName(name).addText(input => {
        inputs[kind] = input.setPlaceholder(DEFAULT_FOLDERS[kind]).setValue(this.plugin.state.folders[kind]);
      });
    }
    node(containerEl, "p", "", "Пустое поле отключает папку. Знак / означает всё хранилище. Для общей папки укажи catalog_kind в заметках.");
    const message = node(containerEl, "p");
    message.setAttribute("role", "status");
    new Setting(containerEl).addButton(button => button.setButtonText("Сохранить папки").setCta().onClick(() => {
      const folders = Object.fromEntries(KINDS.map(kind => [kind, folderValue(inputs[kind].getValue())]));
      if (KINDS.some(kind => folders[kind] == null)) {
        message.textContent = "Укажи путь относительно хранилища, например Книги/Издания.";
        return;
      }
      this.plugin.state.folders = folders;
      this.plugin.bookCache.clear();
      for (const {view} of this.app.workspace.getLeavesOfType(TYPE)) view.queueRefresh?.();
      this.plugin.persist(null, false);
      message.textContent = "Папки сохранены.";
    }));
  }
}

class Shelves extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.editing = false;
    this.toolsOpen = false;
    this.drawerTab = "books";
    this.presentationOpen = false;
    this.mobileActionsOpen = false;
    this.zoom = 1;
    this.query = "";
    this.cameras = new Map();
    this.previewTimer = 0;
    this.closeTimer = 0;
    this.hoverAnchor = null;
    this.previewAnchor = null;
    this.overPreview = false;
    this.catalogTimer = 0;
    this.dragged = null;
    this.selected = new Set();
    this.selectionAnchor = null;
    this.moving = false;
  }

  getViewType() { return TYPE; }
  getDisplayText() { return NAME; }
  getIcon() { return "library"; }

  async onOpen() {
    await this.plugin.ready;
    this.contentEl.replaceChildren();
    this.contentEl.classList.add("ks-host");
    this.root = node(this.contentEl, "div", "ks-app");
    this.root.classList.toggle("ks-mobile", Boolean(Platform.isMobile));
    if (this.plugin.error) {
      node(this.root, "p", "ks-empty", this.plugin.error);
      return;
    }
    this.win = this.root.ownerDocument.defaultView;
    this.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, physical(this.sheet?.zoom, 1)));
    this.top = node(this.root, "header", "ks-top");
    this.body = node(this.root, "div", "ks-body");
    this.scroller = node(this.body, "div", "ks-scroller");
    this.scroller.tabIndex = 0;
    this.scroller.setAttribute("aria-label", "Холст с полками");
    this.pad = node(this.scroller, "div", "ks-pad");
    this.canvas = node(this.pad, "div", "ks-canvas");
    this.emptyShelves = node(this.scroller, "div", "ks-empty");
    node(this.emptyShelves, "p", "", "В библиотеке пока нет листов.");
    action(this.emptyShelves, "Создать лист", "Выбрать каталог для нового листа", () => this.createSheet(), "ks-primary");
    this.splitter = node(this.body, "div", "ks-splitter");
    this.splitter.tabIndex = 0;
    this.splitter.setAttribute("role", "separator");
    this.splitter.setAttribute("aria-orientation", "vertical");
    this.splitter.setAttribute("aria-label", "Ширина списка книг");
    this.splitter.title = "Перетащи, чтобы изменить ширину списка книг";
    this.drawer = node(this.body, "aside", "ks-drawer");
    this.shelfEditor = node(this.body, "aside", "ks-shelf-editor");
    this.shelfEditor.setAttribute("aria-label", "Оформление полки");
    this.shelfEditor.hidden = true;
    this.resizeDrawer();
    this.preview = node(this.root, "aside", "ks-preview");
    this.preview.hidden = true;
    this.palette = node(this.root, "aside", "ks-palette");
    this.palette.hidden = true;
    this.palette.setAttribute("aria-label", "Настройка закладки");
    this.root.ownerDocument.addEventListener("pointerdown", event => {
      if (!this.palette.hidden && !this.palette.contains(event.target)) this.hidePalette();
      if (this.mobileActionsOpen && !this.top.contains(event.target) && !this.mobileActions.contains(event.target)) {
        this.toggleMobileActions(false);
      }
    }, {signal: (this.uiEvents = new this.win.AbortController()).signal});
    this.preview.addEventListener("pointerenter", () => {
      this.overPreview = true;
      this.win.clearTimeout(this.closeTimer);
    });
    this.preview.addEventListener("pointerleave", event => {
      this.overPreview = false;
      if (!this.previewAnchor?.contains(event.relatedTarget)) this.deferClose();
    });
    this.scroller.addEventListener("scroll", () => this.hidePreview(), true);
    this.scroller.addEventListener("wheel", event => {
      if (!this.sheet || !event.ctrlKey || !event.deltaY) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = this.scroller.getBoundingClientRect();
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.scroller.clientHeight : 1;
      const delta = Math.max(-100, Math.min(100, event.deltaY * units));
      this.setZoom(this.zoom * Math.exp(-delta * 0.0018), event.clientX - rect.left, event.clientY - rect.top);
    }, {passive: false});
    this.root.addEventListener("keydown", event => {
      const typing = /^(?:INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName) || event.target?.isContentEditable;
      if (!typing && (event.ctrlKey || event.metaKey) && ["z", "y"].includes(event.key.toLowerCase())) {
        event.preventDefault();
        this.undoWorkspace(event.shiftKey || event.key.toLowerCase() === "y");
      }
      if (event.key === "Escape") {
        this.toggleMobileActions(false);
        this.closeShelfEditor();
        this.hidePreview();
        this.hidePalette();
        this.clearSelection();
        this.canvas.querySelectorAll(".ks-choose-split").forEach(panel => panel.classList.remove("ks-choose-split"));
      }
    });
    this.scroller.addEventListener("pointerdown", event => this.pan(event));
    this.registerPinchZoom();
    const update = file => {
      if (this.plugin.catalogPath(file.path)) this.queueRefresh();
    };
    this.registerEvent(this.app.metadataCache.on("changed", update));
    const updateFiles = file => {
      if (this.plugin.catalogPath(file.path) || this.plugin.imageFile(file)) this.queueRefresh();
    };
    this.registerEvent(this.app.vault.on("create", updateFiles));
    this.registerEvent(this.app.vault.on("rename", (file, previous) => {
      updateFiles(file);
      if (this.plugin.catalogPath(previous)) this.queueRefresh();
    }));
    this.registerEvent(this.app.vault.on("delete", updateFiles));
    this.refresh();
  }

  queueRefresh() {
    if (!this.win || !this.root.isConnected) return;
    this.win.clearTimeout(this.catalogTimer);
    const refreshWhenReady = () => {
      if (this.moving || this.dragged) this.catalogTimer = this.win.setTimeout(refreshWhenReady, 230);
      else this.refresh();
    };
    this.catalogTimer = this.win.setTimeout(refreshWhenReady, 230);
  }

  async onClose() {
    if (this.win) {
      this.win.clearTimeout(this.catalogTimer);
      if (this.zoomTimer) {
        this.win.clearTimeout(this.zoomTimer);
        this.plugin.persist(this);
      }
      this.shelfObserver?.disconnect();
      this.hidePreview();
      this.uiEvents?.abort();
      this.closeShelfEditor(false);
    }
    this.contentEl.replaceChildren();
    this.contentEl.classList.remove("ks-host");
  }

  onResize() {
    if (this.scroller && this.zoomLabel) {
      if (!this.preview.hidden) this.hidePreview();
      this.applyDrawerWidth(this.plugin.state.drawerWidth);
      this.applyZoom();
    }
  }

  get sheet() {
    const state = this.plugin.state;
    return state.sheets.find(sheet => sheet.id === state.sheetId) || state.sheets[0];
  }
  get cabinet() { return this.sheet.cabinets.find(cabinet => cabinet.id === this.cabinetId) || FREE; }
  get shelves() { return this.sheet?.collections[this.kind] || []; }
  get kind() { return this.sheet.kind; }
  get presentation() { return this.sheet.presentation; }
  sortOf(shelf) { return shelf?.sort || this.presentation.sort; }
  isSorted(shelf) { return !this.editing && this.sortOf(shelf) !== "manual"; }

  refresh() {
    if (!this.sheet) {
      this.library = new Map();
      if (!this.plugin.historyBaseline) trackHistory(this.plugin, true);
      this.render();
      return;
    }
    this.library = new Map(this.plugin.books(this.kind).map(book => [book.key, book]));
    const changed = reconcileCatalog(this.plugin.state, this.kind, this.library);
    if (this.library.size && !this.sheet.shelvesInitialized && !Object.hasOwn(this.sheet.collections, this.kind)) {
      this.sheet.collections[this.kind] = arrange(this.booksForLayout(this.cabinet), this.presentation)
        .map(shelf => ({...shelf, cabinetId: this.cabinet.id}));
      this.sheet.shelvesInitialized = true;
      trackHistory(this.plugin, true);
      this.plugin.persist(this);
    } else if (changed || !this.plugin.historyBaseline) {
      trackHistory(this.plugin, true);
      if (changed) this.plugin.persist(this);
    } else this.plugin.historyBaseline.sheetId = this.sheet.id;
    this.render();
  }

  render() {
    if (!this.root || !this.library) return;
    this.hidePreview();
    this.hidePalette();
    if (this.editedShelf && !this.shelves.includes(this.editedShelf)) this.closeShelfEditor(false);
    const sheet = this.sheet;
    paintBackground(this.scroller, this.plugin, sheet?.scene, SCENE_COLOR, "velvet");
    this.root.classList.toggle("ks-editing", this.editing);
    this.top.replaceChildren();
    const mobileActionsId = this.mobileActions?.id;
    this.mobileActions?.remove();
    this.bookMenuButton = null;
    const sheets = node(this.top, "nav", "ks-sheets");
    const primary = Platform.isMobile ? node(this.top, "div", "ks-mobile-toolbar") : this.top;
    const actions = Platform.isMobile ? node(this.body, "div", "ks-mobile-actions") : this.top;
    this.drawSheetsBar(sheets, Platform.isMobile ? actions : sheets);
    if (Platform.isMobile) {
      this.mobileActions = actions;
      actions.id = mobileActionsId || "ks-actions-" + globalThis.crypto.randomUUID();
      this.mobileToggle = action(primary, "Ещё", "Действия библиотеки",
        () => this.toggleMobileActions(!this.mobileActionsOpen), "", "ellipsis");
      this.mobileToggle.setAttribute("aria-controls", actions.id);
      this.toggleMobileActions(this.mobileActionsOpen);
      actions.addEventListener("click", event => {
        const button = event.target.closest?.("button");
        if (button && !button.closest(".ks-view-settings") && !button.classList.contains("ks-view-toggle")) {
          this.toggleMobileActions(false);
        }
      });
    }
    this.undoButton = action(actions, "↶", "Отменить действие", () => this.undoWorkspace(), "ks-icon-button");
    this.redoButton = action(actions, "↷", "Повторить действие", () => this.undoWorkspace(true), "ks-icon-button");
    this.updateHistoryButtons();
    action(actions, "Расстановки", "Сохранённые расстановки",
      () => new LayoutsDialog(this).open(), "", "save");
    this.pad.hidden = !sheet;
    this.emptyShelves.hidden = Boolean(sheet);
    if (!sheet) {
      this.shelfObserver?.disconnect();
      this.shelfObserver = null;
      this.canvas.replaceChildren();
      this.drawer.hidden = this.splitter.hidden = true;
      this.zoomLabel = null;
      return;
    }
    node(actions, "span", "ks-sheet-kind", KIND_LABEL[this.kind]);
    action(actions, this.editing ? "Готово" : "Расставить", this.editing ? "Закончить расстановку" : "Расставить полки",
      () => { this.editing = !this.editing; this.render(); }, "ks-primary", this.editing ? "check" : "move");
    action(actions, "Дизайн", "Оформление листа и полок", () => this.editScene(), "", "image");
    const layout = action(actions, "Раскладка", "Варианты раскладки книг", event => this.layoutMenu(event), "", "chevron-down");
    layout.setAttribute("aria-haspopup", "menu");
    layout.disabled = !this.library.size;
    const compact = action(actions, "Сжать полки", "Убрать пустое место на полках и между ними",
      () => this.compactLayout(), "", "minimize-2");
    compact.disabled = !this.shelves.length;
    action(actions, "Уместить полки", "Разложить существующие полки по ширине экрана при текущем масштабе",
      () => this.reflowLayout(), "", "layout-grid").disabled = this.shelves.length < 2;
    const appearance = action(actions, "Вид и сортировка", "Настроить отображение книг",
      () => {
        this.presentationOpen = !this.presentationOpen;
        settings.hidden = !this.presentationOpen;
        appearance.setAttribute("aria-expanded", String(this.presentationOpen));
      }, "ks-view-toggle", "sliders-horizontal");
    appearance.setAttribute("aria-expanded", String(this.presentationOpen));
    if (this.editing) {
      action(actions, "Полка", "Добавить полку", () => this.addShelf(), "", "plus");
      action(actions, "Шкаф", "Добавить шкаф на лист", () => this.addCabinet(), "", "plus");
      if (this.sheet.cabinets.length) {
        options(actions, places(this.sheet).map(cabinet => [cabinet.id, cabinet.title]),
          "Шкаф для автоматической раскладки", this.cabinet.id, value => {
            this.cabinetId = value;
            this.render();
          });
      }
      const snap = action(actions, "Сетка", "Привязка к сетке и соседним полкам", () => {
        this.plugin.state.snap = !this.plugin.state.snap;
        this.plugin.persist();
        this.render();
      }, "ks-snap", "grid-2x2");
      snap.setAttribute("aria-pressed", String(this.plugin.state.snap !== false));
    }
    const drawer = action(primary, "Книги", this.toolsOpen ? "Скрыть панель книг" : "Открыть панель книг",
      () => {
        this.toggleMobileActions(false);
        if (this.editedShelf || this.editingDesign) this.closeShelfEditor(false);
        else this.toolsOpen = !this.toolsOpen;
        this.render();
      }, "", "book-open");
    drawer.setAttribute("aria-pressed", String(this.toolsOpen));
    if (Platform.isMobile) {
      const mobileMenu = action(primary, "", "Действия с выбранной книгой", () => {
        const selection = this.selectionAnchor;
        const book = this.library.get(selection?.key);
        if (!book || !this.selected.has(book.key)) return;
        const anchor = [...this.root.querySelectorAll("[data-book]")].find(item => item.dataset.book === book.key);
        this.bookMenu(book, selection.shelf, null, anchor || mobileMenu, mobileMenu);
      }, "ks-icon-button", "bookmark");
      this.bookMenuButton = mobileMenu;
    }
    const zoom = node(primary, "div", "ks-zoom");
    action(zoom, "−", "Уменьшить масштаб", () => this.setZoom(this.zoom - Math.max(0.15, this.zoom * 0.15)));
    const zoomHint = Platform.isMobile ? "Сведите или разведите два пальца на полках" : "Ctrl + колесо для изменения";
    this.zoomLabel = action(zoom, "", "Вернуть масштаб 100%. " + zoomHint, () => this.setZoom(1));
    action(zoom, "+", "Увеличить масштаб", () => this.setZoom(this.zoom + Math.max(0.15, this.zoom * 0.15)));
    const settings = node(actions, "div", "ks-view-settings");
    settings.hidden = !this.presentationOpen;
    this.drawViewSettings(settings);
    this.drawer.hidden = !this.toolsOpen || Boolean(this.editedShelf) || this.editingDesign === true;
    this.splitter.hidden = Platform.isMobile || this.drawer.hidden;
    this.applyDrawerWidth(this.plugin.state.drawerWidth);
    if (!this.drawer.hidden) this.drawDrawer();
    this.drawCanvas();
  }

  drawCanvas() {
    this.shelfObserver?.disconnect();
    this.shelfObserver = null;
    this.pendingShelves = new WeakMap();
    if (!this.editing && !this.editedShelf && !this.editingDesign && this.win.IntersectionObserver) {
      this.shelfObserver = new this.win.IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || !entry.target.isConnected) continue;
          this.pendingShelves.get(entry.target)?.();
          this.pendingShelves.delete(entry.target);
          observer.unobserve(entry.target);
        }
      }, {root: this.scroller, rootMargin: "300px"});
    }
    this.canvas.replaceChildren();
    this.occurrences = bookOccurrences(sheetScope(this.plugin.state, this.sheet), this.kind);
    this.cabinetLayout = layoutCabinets(this.sheet, this.kind, this.library, this.presentation);
    const free = this.cabinetLayout.get(FREE.id);
    const plane = node(this.canvas, "div", "ks-free-plane");
    for (const shelf of free.shelves) this.drawShelf(shelf, plane, free.layout.get(shelf.id));
    for (const cabinet of this.sheet.cabinets) this.drawCabinet(cabinet, this.cabinetLayout.get(cabinet.id));
    this.applyZoom();
    this.highlightSelection();
  }

  toggleMobileActions(open) {
    if (!this.mobileActions) return;
    this.mobileActionsOpen = open;
    this.mobileActions.hidden = !open;
    this.mobileToggle.setAttribute("aria-expanded", String(open));
  }

  drawSheetsBar(bar, actions) {
    bar.setAttribute("aria-label", "Листы библиотеки");
    const tabs = node(bar, "div", "ks-sheet-tabs");
    for (const sheet of this.plugin.state.sheets) {
      const button = action(tabs, sheet.title, "Открыть лист «" + sheet.title + "»",
        () => this.switchSheet(sheet), "ks-sheet-tab");
      button.setAttribute("aria-current", sheet.id === this.sheet.id ? "page" : "false");
      button.setAttribute("title", KIND_LABEL[sheet.kind] + " · " + sheet.title);
    }
    action(bar, Platform.isMobile ? "" : "Лист", "Создать лист", () => this.createSheet(),
      Platform.isMobile ? "ks-icon-button" : "", "plus");
    if (!this.sheet) return;
    action(actions, Platform.isMobile ? "Переименовать лист" : "", "Переименовать текущий лист", () => {
      const sheet = this.sheet;
      new NamedLayoutDialog(this.app, "Переименовать лист", sheet.title, name => {
        sheet.title = name;
        this.commit();
      }).open();
    }, "ks-icon-button", "pencil");
    action(actions, Platform.isMobile ? "Настройки листа" : "", "Настройки листа", () => this.editSheet(), "ks-icon-button", "settings-2");
    action(actions, Platform.isMobile ? "Удалить лист" : "", "Удалить текущий лист", () => this.removeSheet(), "ks-icon-button", "trash-2");
  }

  createSheet() {
    const state = this.plugin.state;
    const modal = new Modal(this.app);
    modal.setTitle("Новый лист");
    const form = node(modal.contentEl, "form", "ks-shelf-form");
    const label = node(form, "label", "ks-field", "Название листа");
    const title = node(label, "input", "ks-input");
    title.value = "Лист " + (state.sheets.length + 1);
    title.required = true;
    const kind = choose(form, "Каталог листа", Object.entries(KIND_LABEL), this.sheet?.kind || "edition");
    const pickPool = sheetPoolPicker(form, state, this.sheet?.poolId ?? DEFAULT_POOL);
    node(form, "button", "mod-cta", "Создать").type = "submit";
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!title.value.trim()) return;
      const poolId = pickPool();
      if (!poolId) return;
      this.closeShelfEditor(false);
      const sheet = newSheet(title.value.trim(), false, plankHeight(null, this.sheet), kind.value, poolId);
      state.sheets.push(sheet);
      state.sheetId = sheet.id;
      trackHistory(this.plugin);
      this.reloadWorkspace();
      modal.close();
    });
    modal.open();
    title.focus();
    title.select();
  }

  editSheet() {
    const sheet = this.sheet;
    const modal = new Modal(this.app);
    modal.setTitle("Настройки листа");
    const form = node(modal.contentEl, "form", "ks-shelf-form");
    const state = this.plugin.state;
    node(form, "p", "ks-dialog-help", KIND_LABEL[sheet.kind] + " · Для другого каталога создай новый лист.");
    const pickPool = sheetPoolPicker(form, state, sheet.poolId);
    const cabinets = choose(form, "Рамы шкафов", [["hide", "Без шкафов"], ["show", "Показать шкафы"]],
      sheet.showCabinets ? "show" : "hide");
    node(form, "button", "mod-cta", "Сохранить").type = "submit";
    form.addEventListener("submit", event => {
      event.preventDefault();
      const poolId = pickPool();
      if (!poolId) return;
      this.closeShelfEditor(false);
      sheet.poolId = poolId;
      sheet.showCabinets = cabinets.value === "show";
      trackHistory(this.plugin);
      this.reloadWorkspace();
      modal.close();
    });
    modal.open();
  }

  removeSheet() {
    const state = this.plugin.state;
    const sheet = this.sheet;
    if (!sheet) return;
    const index = state.sheets.indexOf(sheet);
    this.closeShelfEditor(false);
    this.win.clearTimeout(this.zoomTimer);
    state.sheets.splice(index, 1);
    if (sheet.poolId !== DEFAULT_POOL && !state.sheets.some(other => other.poolId === sheet.poolId)) {
      state.pools = state.pools.filter(pool => pool.id !== sheet.poolId);
    }
    state.sheetId = state.sheets[Math.min(index, state.sheets.length - 1)]?.id ?? null;
    trackHistory(this.plugin);
    this.reloadWorkspace();
    new Notice("Лист удалён. Нажми ↶, чтобы вернуть его.");
  }

  switchSheet(sheet) {
    const previous = this.sheet;
    if (previous?.id === sheet.id) return;
    this.toggleMobileActions(false);
    this.closeShelfEditor(false);
    if (previous) this.cameras.set(previous.id, {left: this.scroller.scrollLeft, top: this.scroller.scrollTop});
    this.plugin.state.sheetId = sheet.id;
    this.zoom = physical(sheet.zoom, 1);
    this.cabinetId = null;
    this.clearSelection();
    this.refresh();
    this.scroller.scrollTo(this.cameras.get(sheet.id) || {left: 0, top: 0});
    this.plugin.persist(this);
  }

  saveLayout(scope) {
    const state = this.plugin.state;
    const title = scope === "sheet" ? this.sheet.title : "Вся библиотека";
    new NamedLayoutDialog(this.app, scope === "sheet" ? "Сохранить расстановку листа" : "Сохранить все листы",
      title, name => {
        state.layouts.push({
          id: globalThis.crypto.randomUUID(), title: name, scope, saved: Date.now(),
          data: scope === "sheet" ? cloneLayout(this.sheet) : workspaceLayout(state),
          ...(scope === "sheet" ? {pool: cloneLayout(state.pools.find(pool => pool.id === this.sheet.poolId))} : {}),
        });
        this.plugin.persist(this);
        new Notice("Расстановка «" + name + "» сохранена.");
      }).open();
  }

  restoreSavedLayout(layout) {
    const state = this.plugin.state;
    this.closeShelfEditor(false);
    if (layout.scope === "sheet") restoreSheet(state, layout.data, layout.pool);
    else restoreWorkspace(state, layout.data);
    trackHistory(this.plugin);
    this.reloadWorkspace();
  }

  updateHistoryButtons() {
    if (!this.undoButton) return;
    this.undoButton.disabled = !this.plugin.state.history?.past.length;
    this.redoButton.disabled = !this.plugin.state.history?.future.length;
  }

  undoWorkspace(forward = false) {
    this.closeShelfEditor(false);
    const state = this.plugin.state;
    const source = state.history[forward ? "future" : "past"];
    const target = state.history[forward ? "past" : "future"];
    if (!source.length) return;
    target.push(workspaceLayout(state));
    if (target.length > HISTORY_LIMIT) target.shift();
    restoreWorkspace(state, source.pop());
    trackHistory(this.plugin, true);
    this.reloadWorkspace();
  }

  reloadWorkspace() {
    this.zoom = physical(this.sheet?.zoom, 1);
    this.cameras.clear();
    this.cabinetId = null;
    this.clearSelection();
    this.refresh();
    this.scroller.scrollTo(0, 0);
    this.plugin.persist(this);
  }

  booksForLayout(cabinet) {
    const state = this.plugin.state;
    const reserved = new Set(reserveStore(state, this.sheet)[this.kind] || []);
    const occupied = bookOccurrences(sheetScope(state, this.sheet), this.kind);
    return [...this.library.values()].filter(book => {
      const positions = occupied.get(book.key);
      return positions ? positions.some(({sheet, shelf}) => sheet === this.sheet && shelf.cabinetId === cabinet.id)
        : !reserved.has(book.key);
    });
  }

  drawViewSettings(parent) {
    const view = this.presentation;
    const change = (key, value) => {
      view[key] = value;
      this.commit();
    };
    const field = (label, values, key) => options(node(parent, "label", "ks-view-field", label),
      values, label, view[key], value => change(key, value));
    field("Вид книг", [["spine", "Корешки"], ["cover", "Обложки"]], "display");
    field("Размеры книг", [["physical", "Физические размеры"], ["uniform", "Одна высота"]], "scale");
    field("Пропорции картинок", [["stretch", "Заполнить целиком"], ["original", "Сохранить пропорции"]], "fit");
    field("Порядок книг", SORTS, "sort");
    const direction = action(parent, view.descending ? "↓" : "↑", view.descending ? "По убыванию" : "По возрастанию",
      () => change("descending", !view.descending));
    direction.disabled = view.sort === "manual";
    if (this.editing && (view.sort !== "manual" || this.shelves.some(shelf => shelf.sort && shelf.sort !== "manual"))) {
      node(parent, "small", "ks-sort-hint", "Сортировка включится после «Готово»");
    }
  }

  layoutMenu(event) {
    const menu = new Menu();
    menu.addItem(item => item.setTitle("На одну полку").setIcon("align-justify")
      .onClick(() => this.applyLayout("single")));
    menu.addItem(item => item.setTitle("По сериям").setIcon("library")
      .onClick(() => this.applyLayout("series")));
    menu.addItem(item => item.setTitle("По авторам").setIcon("users")
      .onClick(() => this.applyLayout("author")));
    menu.showAtMouseEvent(event);
  }

  applyLayout(mode) {
    const available = this.booksForLayout(this.cabinet);
    if (!available.length) return new Notice("Для этого шкафа нет свободных книг.");
    const cabinetId = this.cabinet.id;
    this.sheet.collections[this.kind] = [
      ...this.shelves.filter(shelf => shelf.cabinetId !== cabinetId),
      ...automaticLayout(available, mode, this.scroller.clientWidth / this.zoom - 84, this.presentation, this.sheet)
        .map(shelf => ({...shelf, cabinetId})),
    ];
    this.clearSelection();
    this.scroller.scrollTo(0, 0);
    this.commit();
  }

  reflowLayout() {
    this.closeShelfEditor(false);
    const width = Math.max(0, this.scroller.clientWidth / this.zoom - 84);
    const next = new Map();
    for (const cabinet of places(this.sheet)) {
      const shelves = cabinetShelves(this.sheet, this.kind, cabinet).sort((a, b) => a.y - b.y || a.x - b.x);
      const geometry = this.cabinetLayout.get(cabinet.id).layout;
      const available = cabinet === FREE ? width : Math.min(width, cabinet.width - 70);
      for (const shelf of packShelves(shelves, item => geometry.get(item.id), available)) next.set(shelf.id, shelf);
    }
    this.sheet.collections[this.kind] = this.shelves.map(shelf => next.get(shelf.id) || shelf);
    this.scroller.scrollTo(0, 0);
    this.commit();
  }

  compactLayout() {
    const previous = this.shelves;
    const replacements = new Map(places(this.sheet).flatMap(cabinet => compactShelves(
      cabinetShelves(this.sheet, this.kind, cabinet), this.library, this.presentation, this.sheet).map(shelf => [shelf.id, shelf])));
    const next = previous.map(shelf => replacements.get(shelf.id));
    if (next.every((shelf, index) => {
      const old = previous[index];
      return shelf.x === old.x && shelf.y === old.y && shelf.width === old.width;
    })) return;
    this.sheet.collections[this.kind] = next;
    this.clearSelection();
    this.scroller.scrollTo(0, 0);
    this.commit();
  }

  registerPinchZoom() {
    let pinch = null;
    const update = event => {
      const touches = Array.from(event.touches).filter(touch => this.scroller.contains(touch.target));
      const sheet = this.sheet;
      if (touches.length !== 2 || !sheet || this.moving || this.dragged) {
        pinch = null;
        return;
      }
      if (!event.cancelable) return;
      event.preventDefault();
      const [first, second] = touches;
      const rect = this.scroller.getBoundingClientRect();
      const x = (first.clientX + second.clientX) / 2 - rect.left;
      const y = (first.clientY + second.clientY) / 2 - rect.top;
      const distance = Math.max(1, Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY));
      if (pinch?.sheet === sheet && event.type === "touchmove") {
        this.setZoom(pinch.zoom * distance / pinch.distance, pinch.x, pinch.y, x, y);
        pinch.x = x;
        pinch.y = y;
      } else {
        pinch = {sheet, distance, zoom: this.zoom, x, y};
      }
    };
    const options = {capture: true, passive: false, signal: this.uiEvents.signal};
    this.scroller.addEventListener("touchstart", update, options);
    this.scroller.addEventListener("touchmove", update, options);
    const reset = () => { pinch = null; };
    this.scroller.addEventListener("touchend", reset, options);
    this.scroller.addEventListener("touchcancel", reset, options);
  }

  setZoom(zoom, cursorX = this.scroller.clientWidth / 2, cursorY = this.scroller.clientHeight / 2,
    nextX = cursorX, nextY = cursorY) {
    const target = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom));
    const changed = target !== this.zoom;
    if (!changed && nextX === cursorX && nextY === cursorY) return;
    const x = (this.scroller.scrollLeft + cursorX) / this.zoom;
    const y = (this.scroller.scrollTop + cursorY) / this.zoom;
    if (changed) {
      this.zoom = target;
      this.applyZoom();
    }
    this.scroller.scrollTo({left: x * target - nextX, top: y * target - nextY, behavior: "instant"});
    if (!changed) return;
    this.hidePreview();
    this.hidePalette();
    this.sheet.zoom = target;
    const baselineSheet = this.plugin.historyBaseline?.sheets.find(sheet => sheet.id === this.sheet.id);
    if (baselineSheet) baselineSheet.zoom = target;
    this.win.clearTimeout(this.zoomTimer);
    this.zoomTimer = this.win.setTimeout(() => {
      this.zoomTimer = 0;
      this.plugin.persist(this);
    }, 250);
  }

  applyZoom() {
    const spots = [...(this.cabinetLayout?.values() || [])];
    const width = Math.max(680, ...spots.map(shelf => shelf.x + shelf.width)) + this.scroller.clientWidth / this.zoom;
    const height = Math.max(300, ...spots.map(shelf => shelf.y + shelf.height)) + this.scroller.clientHeight / this.zoom;
    this.pad.style.width = width * this.zoom + "px";
    this.pad.style.height = height * this.zoom + "px";
    this.canvas.style.width = width + "px";
    this.canvas.style.height = height + "px";
    this.canvas.style.transform = `scale(${this.zoom})`;
    this.zoomLabel.textContent = Math.round(this.zoom * 100) + "%";
  }

  pan(event) {
    if (event.button !== 1) return;
    event.preventDefault();
    const { clientX, clientY, pointerId } = event;
    const left = this.scroller.scrollLeft;
    const top = this.scroller.scrollTop;
    this.scroller.setPointerCapture(pointerId);
    const move = e => {
      this.scroller.scrollTo(left + clientX - e.clientX, top + clientY - e.clientY);
    };
    const end = () => {
      this.scroller.removeEventListener("pointermove", move);
      this.scroller.removeEventListener("pointerup", end);
      this.scroller.removeEventListener("pointercancel", end);
    };
    this.scroller.addEventListener("pointermove", move);
    this.scroller.addEventListener("pointerup", end);
    this.scroller.addEventListener("pointercancel", end);
  }

  addCabinet() {
    const sheet = this.sheet;
    new NamedLayoutDialog(this.app, "Новый шкаф", "Шкаф " + (sheet.cabinets.length + 1), name => {
      const spots = [...this.cabinetLayout.values()].filter(spot => spot.shelves.length || spot.header);
      const right = Math.max(26, ...spots.map(spot => spot.x + spot.width + CABINET_GAP));
      const bottom = Math.max(28, ...spots.map(spot => spot.y + spot.height + CABINET_GAP));
      const beside = right + 350 <= this.scroller.clientWidth / this.zoom;
      const cabinet = newCabinet(name, beside ? right : 26, beside ? 28 : bottom);
      sheet.cabinets.push(cabinet);
      sheet.showCabinets = true;
      this.cabinetId = cabinet.id;
      this.commit();
      const spot = this.cabinetLayout.get(cabinet.id);
      this.scroller.scrollTo(Math.max(0, spot.x - 28) * this.zoom, Math.max(0, spot.y - 24) * this.zoom);
    }, "Создать").open();
  }

  addShelf(cabinet = this.cabinet, keys = [], source = this.sheet) {
    this.editing = true;
    this.cabinetId = cabinet.id;
    const existing = displayShelves(cabinetShelves(this.sheet, this.kind, cabinet), this.library, this.presentation, this.sheet);
    const y = Math.max(44, ...[...existing.values()].map(spot => spot.y + spot.height + SHELF_GAP));
    const shelf = {...shelfAt(24, y, Math.max(260, Math.min(cabinet.width - 48, 430))), cabinetId: cabinet.id};
    (this.sheet.collections[this.kind] ??= []).push(shelf);
    placeOnSheet(this.plugin.state, this.sheet, this.kind, keys, shelf, 0, source);
    this.commit();
    const spot = this.cabinetLayout.get(cabinet.id);
    this.scroller.scrollTo({left: Math.max(0, spot.x - 28) * this.zoom,
      top: Math.max(0, (existing.size ? spot.y + spot.header + y - 52 : spot.y - 24)) * this.zoom});
  }

  removeCabinet(cabinet) {
    const sheet = this.sheet;
    const position = this.cabinetLayout.get(cabinet.id);
    for (const shelf of cabinetShelves(sheet, this.kind, cabinet)) {
      const shown = position.layout.get(shelf.id);
      moveToPlane(shelf, FREE.id, shown.x + position.x, shown.y + position.y + position.header);
    }
    sheet.cabinets.splice(sheet.cabinets.indexOf(cabinet), 1);
    this.cabinetId = FREE.id;
    this.commit();
    new Notice("Шкаф удалён. Его полки остались на листе.");
  }

  drawCabinet(cabinet, spot) {
    const panel = node(this.canvas, "section", "ks-cabinet");
    panel.dataset.cabinet = cabinet.id;
    panel.classList.toggle("ks-cabinet-flat", !spot.header);
    panel.setAttribute("aria-label", cabinet.title);
    panel.classList.toggle("ks-active-cabinet", cabinet.id === this.cabinet.id);
    Object.assign(panel.style, {left: spot.x + "px", top: spot.y + "px",
      width: spot.width + "px", height: spot.height + "px"});
    paintShelf(panel, cabinet, this.plugin);
    const header = node(panel, "div", "ks-cabinet-header ks-wood");
    const title = action(header, cabinet.title, "Выбрать «" + cabinet.title + "» для раскладки",
      () => { this.cabinetId = cabinet.id; this.render(); }, "ks-cabinet-name");
    title.setAttribute("aria-pressed", String(cabinet.id === this.cabinet.id));
    if (this.editing) {
      const grip = action(header, "", "Переместить шкаф", () => {}, "ks-icon-button ks-cabinet-grip", "grip");
      this.dragCabinet(grip, panel, cabinet, spot);
      const resize = action(panel, "", "Изменить ширину и высоту шкафа", () => {},
        "ks-resize ks-cabinet-resize", "expand");
      this.dragCabinet(resize, panel, cabinet, spot, true);
      action(header, "", "Оформление шкафа", () => {
        new Appearance(this.plugin, cabinet, changes => { Object.assign(cabinet, changes); this.commit(); },
          "cabinet").open();
      }, "ks-icon-button", "pencil");
      action(header, "Полка", "Добавить полку в шкаф", () => this.addShelf(cabinet), "", "plus");
      action(header, "", "Удалить шкаф", () => this.removeCabinet(cabinet), "ks-icon-button", "trash-2");
    }
    const body = node(panel, "div", "ks-cabinet-body");
    paintBackground(body, this.plugin, cabinet.background, "#382c2a", "velvet");
    for (const shelf of spot.shelves) this.drawShelf(shelf, body, spot.layout.get(shelf.id));
    if (!spot.shelves.length && this.editing) {
      const empty = node(body, "div", "ks-cabinet-empty");
      action(empty, "Добавить полку", "Добавить первую полку в шкаф", () => this.addShelf(cabinet), "", "plus");
    }
    if (this.editing) this.dropZone(body, keys => {
      if (!spot.shelves.length) this.addShelf(cabinet, keys);
      else this.moveBooks(keys, spot.shelves[0]);
    });
  }

  dragCabinet(grip, panel, cabinet, spot, resize = false) {
    const dimensions = resize ? ["width", "height"] : ["x", "y"];
    const styles = resize ? dimensions : ["left", "top"];
    const limits = resize ? [spot.minWidth, spot.minHeight] : [10, 10];
    const positionAfter = (dx, dy) => dimensions.map((key, index) =>
      Math.max(limits[index], spot[key] + (index === 0 ? dx : dy)));
    const save = position => {
      dimensions.forEach((key, index) => { cabinet[key] = position[index]; });
      this.cabinetId = cabinet.id;
      this.commit();
    };
    grip.addEventListener("pointerdown", event => {
      if (event.button !== 0 || this.moving) return;
      event.preventDefault();
      grip.setPointerCapture(event.pointerId);
      this.moving = true;
      const start = {x: event.clientX + this.scroller.scrollLeft, y: event.clientY + this.scroller.scrollTop};
      let position = positionAfter(0, 0);
      const move = current => {
        position = positionAfter((current.clientX + this.scroller.scrollLeft - start.x) / this.zoom,
          (current.clientY + this.scroller.scrollTop - start.y) / this.zoom);
        styles.forEach((style, index) => { panel.style[style] = position[index] + "px"; });
      };
      const finish = current => {
        grip.removeEventListener("pointermove", move);
        grip.removeEventListener("pointerup", finish);
        grip.removeEventListener("pointercancel", finish);
        this.moving = false;
        if (current.type === "pointerup" && dimensions.some((key, index) => spot[key] !== position[index])) {
          save(position);
        } else this.render();
      };
      grip.addEventListener("pointermove", move);
      grip.addEventListener("pointerup", finish);
      grip.addEventListener("pointercancel", finish);
    });
    grip.addEventListener("keydown", event => {
      const delta = {ArrowUp: [0, -GRID], ArrowDown: [0, GRID], ArrowLeft: [-GRID, 0], ArrowRight: [GRID, 0]}[event.key];
      if (!delta) return;
      event.preventDefault();
      save(positionAfter(...delta));
      const control = resize ? ".ks-cabinet-resize" : ".ks-cabinet-grip";
      this.canvas.querySelector(`[data-cabinet="${cabinet.id}"] ${control}`)?.focus();
    });
  }

  drawShelf(shelf, parent, spot) {
    // Hidden in browsing mode only; keep the saved shelf editable/restorable.
    if (!this.editing && !shelf.books.some(key => this.library.has(key))) return;
    const panel = node(parent, "section", "ks-shelf");
    panel.dataset.shelf = shelf.id;
    const start = {x: shelf.x, y: shelf.y, width: shelf.width};
    const design = designFor(shelf, this.sheet);
    paintShelf(panel, design, this.plugin);
    panel.setAttribute("aria-label", shelf.title || "Полка");
    const thickness = plankHeight(shelf, this.sheet);
    panel.classList.toggle("ks-edited-shelf", this.editedShelf === shelf);
    panel.style.setProperty("--ks-plank-height", thickness + "px");
    panel.style.setProperty("--ks-backdrop-opacity", design.backdropOpacity / 100);
    const position = () => {
      panel.style.left = spot.x + shelf.x - start.x + "px";
      panel.style.top = spot.y + shelf.y - start.y + "px";
      panel.style.width = Math.max(shelf.width, spot.minWidth) + "px";
      panel.style.setProperty("--ks-shelf-space", (spot.height - thickness) + "px");
    };
    position();
    const books = node(panel, "div", "ks-spines");
    const backdrop = node(books, "div", "ks-shelf-backdrop");
    backdrop.setAttribute("aria-hidden", "true");
    paintBackground(backdrop, this.plugin, design.background, SHELF_COLOR, "velvet");
    const populate = () => {
      for (const book of this.booksOn(shelf)) this.drawSpine(books, shelf, book);
    };
    if (this.shelfObserver) {
      this.pendingShelves.set(panel, populate);
      this.shelfObserver.observe(panel);
    } else populate();
    if (this.editing) {
      if (books.childElementCount === 1) node(books, "span", "ks-drop-text", "Перетащи сюда книги");
      this.shelfDropZone(books, shelf);
    }
    const label = node(panel, "div", "ks-wood");
    const caption = node(label, "span", "ks-wood-caption", design.showTitle ? shelf.title : "");
    const size = Math.min(design.fontSize, Math.max(8, Math.floor(thickness * 0.76)),
      Math.max(8, (spot.width - 24) / Math.max(1, (shelf.title || "").length * 0.48)));
    caption.style.fontSize = size + "px";
    if (!this.editing) return;
    label.title = "Двойной клик по подписи";
    label.addEventListener("dblclick", () => this.editShelf(shelf));
    const bar = node(panel, "div", "ks-handlebar");
    const grip = action(bar, "", "Перетащить полку", () => {}, "ks-grip", "grip-horizontal");
    action(bar, "", "Оформление полки", () => this.editShelf(shelf), "ks-icon-button", "pencil");
    action(bar, "", "Действия с полкой", event => this.shelfMenu(shelf, event), "ks-icon-button", "ellipsis");
    const resize = action(panel, "", "Изменить ширину полки", () => {}, "ks-resize", "move-horizontal");
    this.geometry(grip, panel, shelf, position, false);
    this.geometry(resize, panel, shelf, position, true);
  }

  booksOn(shelf) {
    const books = shelf.books.map(key => this.library.get(key)).filter(Boolean);
    return this.isSorted(shelf) ? books.sort((a, b) =>
      compareForView(a, b, this.sortOf(shelf), shelf.descending ?? this.presentation.descending)) : books;
  }

  geometry(handle, panel, shelf, draw, resize) {
    const bound = (value, candidates, event) => {
      if (event.altKey || this.plugin.state.snap === false) return Math.round(value);
      const closest = candidates.reduce((best, point) =>
        Math.abs(point - value) < Math.abs(best - value) ? point : best, Infinity);
      return Math.abs(closest - value) <= 9 ? closest : Math.round(value / GRID) * GRID;
    };
    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0 || this.moving) return;
      event.preventDefault();
      this.hidePreview();
      handle.setPointerCapture(event.pointerId);
      this.moving = true;
      panel.classList.add("ks-moving");
      const others = this.shelves.filter(other => other !== shelf && other.cabinetId === shelf.cabinetId);
      const start = { x: shelf.x, y: shelf.y, width: shelf.width };
      const rect = this.scroller.getBoundingClientRect();
      const scrollX = this.scroller.scrollLeft;
      const scrollY = this.scroller.scrollTop;
      const move = current => {
        const edge = 34;
        this.scroller.scrollBy(
          current.clientX > rect.right - edge ? 16 : current.clientX < rect.left + edge ? -16 : 0,
          current.clientY > rect.bottom - edge ? 16 : current.clientY < rect.top + edge ? -16 : 0,
        );
        const dx = (current.clientX - event.clientX + this.scroller.scrollLeft - scrollX) / this.zoom;
        const dy = (current.clientY - event.clientY + this.scroller.scrollTop - scrollY) / this.zoom;
        if (resize) {
          const right = bound(start.x + start.width + dx, others.map(s => s.x + s.width), current);
          shelf.width = Math.max(MIN_WIDTH, right - start.x);
        } else {
          shelf.x = bound(start.x + dx, others.map(s => s.x), current);
          shelf.y = bound(start.y + dy, others.map(s => s.y), current);
          this.highlightCabinetTarget(this.cabinetUnder(current));
        }
        draw();
        this.applyZoom();
      };
      const finish = current => {
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", finish);
        handle.removeEventListener("pointercancel", finish);
        this.moving = false;
        panel.classList.remove("ks-moving");
        this.highlightCabinetTarget(null);
        if (current.type === "pointercancel") Object.assign(shelf, start);
        if (shelf.x === start.x && shelf.y === start.y && shelf.width === start.width) {
          draw();
          return;
        }
        if (!resize) {
          const target = this.cabinetUnder(current) || FREE.id;
          if (target !== shelf.cabinetId) {
            const canvas = this.canvas.getBoundingClientRect();
            const measured = panel.getBoundingClientRect();
            const spot = this.cabinetLayout.get(target);
            moveToPlane(shelf, target, (measured.left - canvas.left) / this.zoom - spot.x,
              (measured.top - canvas.top) / this.zoom - spot.y - spot.header);
            this.cabinetId = target;
          } else moveToPlane(shelf, target, shelf.x, shelf.y);
        }
        this.commit();
      };
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", finish);
      handle.addEventListener("pointercancel", finish);
    });
    handle.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      const step = event.shiftKey ? 1 : GRID;
      if (resize) {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          shelf.width = Math.max(MIN_WIDTH, shelf.width + (event.key === "ArrowLeft" ? -step : step));
        }
      }
      else {
        shelf.x = Math.max(0, shelf.x + (event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0));
        shelf.y = Math.max(32, shelf.y + (event.key === "ArrowDown" ? step : event.key === "ArrowUp" ? -step : 0));
      }
      this.commit();
    });
  }

  cabinetUnder(event) {
    const canvas = this.canvas.getBoundingClientRect();
    const x = (event.clientX - canvas.left) / this.zoom;
    const y = (event.clientY - canvas.top) / this.zoom;
    return [...this.cabinetLayout.entries()].reverse().find(([id, spot]) =>
      id !== FREE.id && spot.header && x >= spot.x && x < spot.x + spot.width &&
      y >= spot.y + spot.header && y < spot.y + spot.height)?.[0];
  }

  highlightCabinetTarget(id) {
    for (const panel of this.canvas.querySelectorAll(".ks-cabinet")) {
      panel.classList.toggle("ks-cabinet-target", panel.dataset.cabinet === id);
    }
  }

  openEditor(title) {
    this.shelfEditor.hidden = false;
    this.shelfEditor.setAttribute("aria-label", title);
    const heading = node(this.shelfEditor, "header", "ks-shelf-editor-heading");
    node(heading, "strong", "", title);
    action(heading, "", "Закрыть оформление", () => this.closeShelfEditor(), "ks-icon-button", "x");
  }

  previewDesign() {
    this.win.clearTimeout(this.shelfEditTimer);
    this.shelfEditTimer = this.win.setTimeout(() => this.saveDesign(), 350);
    this.hidePreview();
    paintBackground(this.scroller, this.plugin, this.sheet.scene, SCENE_COLOR, "velvet");
    this.drawCanvas();
  }

  saveDesign() {
    this.win.clearTimeout(this.shelfEditTimer);
    this.shelfEditTimer = 0;
    trackHistory(this.plugin);
    this.plugin.persist(this);
    this.updateHistoryButtons();
  }

  editShelf(shelf) {
    if (this.editedShelf === shelf) return;
    this.closeShelfEditor(false);
    this.editedShelf = shelf;
    this.openEditor("Оформление полки");
    const settings = {...designFor(shelf, this.sheet), title: shelf.title};
    const apply = changes => {
      if (this.editedShelf !== shelf) return;
      const {title, ...design} = changes;
      shelf.title = title;
      const before = designFor(shelf, this.sheet);
      const changed = DESIGN_KEYS.some(key => {
        if (key === "tint" && before.tint == null) {
          const [tint] = WOOD_COLORS[before.wood] || WOOD_COLORS.walnut;
          return design.tint !== tint;
        }
        return JSON.stringify(design[key]) !== JSON.stringify(before[key]);
      });
      if (changed) {
        Object.assign(shelf, design);
        shelf.customDesign = true;
      }
      this.previewDesign();
    };
    const order = node(this.shelfEditor, "label", "ks-field", "Порядок книг этой полки");
    options(order, [["", "Как на листе"], ...SORTS], "Порядок книг этой полки", shelf.sort || "", value => {
      if (value) shelf.sort = value;
      else delete shelf.sort;
      this.previewDesign();
    });
    const direction = node(this.shelfEditor, "label", "ks-field", "Направление сортировки");
    options(direction, [["", "Как на листе"], ["up", "По возрастанию"], ["down", "По убыванию"]],
      "Направление сортировки полки", shelf.descending == null ? "" : shelf.descending ? "down" : "up", value => {
        if (value) shelf.descending = value === "down";
        else delete shelf.descending;
        this.previewDesign();
      });
    drawAppearance(this.shelfEditor, this.plugin, settings, "shelf", changes => {
      apply(changes);
      this.closeShelfEditor();
    }, apply);
    this.render();
    const visible = this.scroller.getBoundingClientRect();
    const panel = [...this.canvas.querySelectorAll(".ks-shelf")].find(item => item.dataset.shelf === shelf.id);
    if (panel) {
      const rect = panel.getBoundingClientRect();
      if (rect.left < visible.left || rect.left + Math.min(rect.width, visible.width) > visible.right) {
        this.scroller.scrollBy(rect.left - visible.left - 16, 0);
      }
    }
  }

  closeShelfEditor(render = true) {
    if (!this.editedShelf && !this.editingDesign) return;
    if (this.shelfEditTimer) this.saveDesign();
    this.editedShelf = null;
    this.editingDesign = false;
    this.shelfEditor.hidden = true;
    this.shelfEditor.replaceChildren();
    if (render) this.render();
  }

  editScene() {
    if (this.editingDesign) return;
    const sheet = this.sheet;
    this.closeShelfEditor(false);
    this.editingDesign = true;
    this.openEditor("Дизайн листа");
    node(this.shelfEditor, "p", "ks-design-help",
      "Настройки полок применяются ко всем полкам этого листа, кроме полок со своим оформлением.");
    const custom = node(this.shelfEditor, "details", "ks-design-section");
    const summary = node(custom, "summary", "", "");
    const list = node(custom, "div", "ks-custom-shelves");
    const showCustom = () => {
      const shelves = this.shelves.filter(shelfHasDesign);
      summary.textContent = "Полки со своим оформлением · " + shelves.length;
      list.replaceChildren();
      if (!shelves.length) node(list, "small", "", "У всех полок оформление листа.");
      for (const shelf of shelves) {
        const row = node(list, "div", "ks-custom-shelf");
        node(row, "span", "", shelf.title || "Полка " + (this.shelves.indexOf(shelf) + 1));
        action(row, "Сбросить", "Применить оформление листа к этой полке", () => {
          for (const key of [...DESIGN_KEYS, "wood", "customDesign"]) delete shelf[key];
          showCustom();
          this.previewDesign();
        });
      }
    };
    showCustom();
    const scene = node(this.shelfEditor, "details", "ks-design-section");
    node(scene, "summary", "", "Фон холста");
    const setScene = value => {
      if (this.sheet !== sheet || !this.editingDesign) return;
      sheet.scene = value;
      this.previewDesign();
    };
    drawAppearance(scene, this.plugin, sheet.scene || {}, "sheet", setScene, setScene, false);
    const designs = node(this.shelfEditor, "details", "ks-design-section");
    designs.open = true;
    node(designs, "summary", "", "Оформление полок");
    const setDefaults = value => {
      if (this.sheet !== sheet || !this.editingDesign) return;
      sheet.shelfDesign = value;
      this.previewDesign();
    };
    drawAppearance(designs, this.plugin, designFor(null, sheet), "defaults", setDefaults, setDefaults, false);
    action(this.shelfEditor, "Готово", "Закрыть дизайн листа", () => this.closeShelfEditor(), "mod-cta");
    this.render();
  }

  shelfMenu(shelf, event) {
    const menu = new Menu();
    menu.addItem(item => item.setTitle("Оформление полки").setIcon("pencil").onClick(() => this.editShelf(shelf)));
    menu.addItem(item => item.setTitle("Копировать полку…").setIcon("copy")
      .onClick(() => this.copyShelf(shelf)));
    menu.addItem(item => item.setTitle("Разделить на две полки…").setIcon("columns-2")
      .setDisabled(shelf.books.length < 2).onClick(() => this.chooseSplit(shelf)));
    const cabinets = this.sheet.cabinets.filter(cabinet => cabinet.id !== shelf.cabinetId);
    if (cabinets.length) menu.addItem(item => item.setTitle("Прикрепить к шкафу…").setIcon("arrow-right")
      .onClick(() => new ShelfPicker(this.app, cabinets.map(cabinet => ({cabinet, label: cabinet.title})), target => {
        const cabinet = target.cabinet;
        const spots = displayShelves(cabinetShelves(this.sheet, this.kind, cabinet), this.library, this.presentation, this.sheet);
        moveToPlane(shelf, cabinet.id, 24, Math.max(44, ...[...spots.values()].map(
          spot => spot.y + spot.height + SHELF_GAP)));
        this.cabinetId = cabinet.id;
        this.commit();
        const position = this.cabinetLayout.get(cabinet.id);
        this.scroller.scrollTo(position.x * this.zoom, position.y * this.zoom);
      }).open()));
    if (shelf.cabinetId && shelf.cabinetId !== FREE.id) {
      menu.addItem(item => item.setTitle("Отделить от шкафа").setIcon("unlink").onClick(() => {
        const spot = this.cabinetLayout.get(shelf.cabinetId);
        const position = spot.layout.get(shelf.id);
        moveToPlane(shelf, FREE.id, spot.x + spot.width + SHELF_GAP, spot.y + spot.header + position.y);
        this.cabinetId = FREE.id;
        this.commit();
      }));
    }
    menu.addItem(item => item.setTitle(shelf.books.length ? "Убрать полку, книги вернуть в список" : "Убрать пустую полку")
      .setIcon("minus").onClick(() => {
        this.shelves.splice(this.shelves.indexOf(shelf), 1);
        this.commit();
      }));
    menu.showAtMouseEvent(event);
  }

  copyShelf(shelf) {
    const state = this.plugin.state;
    const kind = this.kind;
    const items = state.sheets.filter(sheet => sheet.kind === kind).flatMap(sheet => places(sheet).map(cabinet => ({
      sheet, cabinet, label: sheet.title + (sheet.cabinets.length ? " / " + cabinet.title : ""),
    })));
    new ShelfPicker(this.app, items, ({sheet, cabinet}) => {
      const spots = displayShelves(cabinetShelves(sheet, kind, cabinet), this.library, this.presentation, sheet);
      const y = Math.max(44, ...[...spots.values()].map(spot => spot.y + spot.height + SHELF_GAP));
      const canCopyBooks = sheet.poolId !== this.sheet.poolId && sheet !== this.sheet;
      const occupied = canCopyBooks ? bookLocations(sheetScope(state, sheet), kind) : new Map();
      const keys = canCopyBooks ? shelf.books.filter(key => !occupied.has(key)) : [];
      const copy = {...cloneLayout(shelf), id: globalThis.crypto.randomUUID(),
        x: 24, y, cabinetId: cabinet.id, books: []};
      const sourceDesign = designFor(shelf, this.sheet);
      if (JSON.stringify(sourceDesign) !== JSON.stringify(designFor(copy, sheet))) {
        Object.assign(copy, cloneLayout(sourceDesign), {customDesign: true});
      }
      (sheet.collections[kind] ??= []).push(copy);
      placeOnSheet(state, sheet, kind, keys, copy, 0);
      this.commit();
      new Notice(keys.length ? "Полка скопирована. Книг добавлено: " + keys.length + "." : "Оформление и размер полки скопированы.");
    }).open();
  }

  chooseSplit(shelf) {
    this.canvas.querySelectorAll(".ks-choose-split").forEach(panel => panel.classList.remove("ks-choose-split"));
    const left = [...this.canvas.querySelectorAll(".ks-shelf")].find(panel => panel.dataset.shelf === shelf.id);
    left?.classList.add("ks-choose-split");
    new Notice("Нажми на линию между книгами в точке разреза.");
  }

  split(shelf, index) {
    if (!this.shelves.includes(shelf) || index < 1 || index >= shelf.books.length) return;
    const books = shelf.books.splice(index);
    const oldWidth = shelf.width;
    shelf.width = Math.max(MIN_WIDTH, Math.round(oldWidth * index / (index + books.length)));
    const width = Math.max(MIN_WIDTH, oldWidth - shelf.width);
    let x = shelf.x + shelf.width + 28;
    const neighbors = this.shelves.filter(other => other !== shelf && other.cabinetId === shelf.cabinetId &&
      Math.abs(other.y - shelf.y) < 211)
      .sort((a, b) => a.x - b.x);
    for (const other of neighbors) {
      if (other.x < x + width && other.x + other.width > x) x = other.x + other.width + 28;
    }
    const part = {...cloneLayout(shelf), ...shelfAt(x, shelf.y, width, books, "", shelf.wood)};
    this.shelves.splice(this.shelves.indexOf(shelf) + 1, 0, part);
    this.commit();
  }

  drawSpine(parent, shelf, book) {
    const slot = node(parent, "div", "ks-slot");
    slot.dataset.key = book.key;
    const {display, fit, scale} = this.presentation;
    const button = bookButton(slot, "ks-book", event => this.selectBook(book, shelf, event));
    const spots = this.occurrences.get(book.key) || [];
    if (spots.length > 1) {
      const other = spots.filter(place => place.shelf !== shelf);
      const names = other.map(({sheet, shelf: target}) => "«" + sheet.title + "»" +
        (target.title ? " · «" + target.title + "»" : ""));
      const warning = "Книга уже стоит: " + names.join(", ");
      button.classList.add("ks-book-conflict");
      button.dataset.conflict = warning;
      button.title = warning;
      node(button, "span", "ks-conflict-icon", "!").setAttribute("aria-hidden", "true");
    }
    node(button, "span", "ks-accessible-name", book.title + (book.total ? " · " + book.total + " стр." : ""));
    button.dataset.display = display;
    button.dataset.fit = fit;
    const size = measures(book, this.presentation);
    button.style.width = size.width + "px";
    button.style.height = size.height + "px";
    const colors = ["#5b4147", "#455853", "#68503d", "#394d5e", "#5d4c60"];
    const image = this.plugin.resource(book[display], book.file);
    const fallback = () => {
      button.style.background = colors[(book.title.codePointAt(0) || 0) % colors.length];
      const caption = node(button, "span", "ks-book-name", book.title.replace(/\s+([!?…])/gu, "$1"));
      caption.setAttribute("aria-hidden", "true");
      const flatWidth = display === "cover" ? size.width : size.height;
      const flatHeight = display === "cover" ? size.height : size.width;
      caption.style.width = Math.floor(flatWidth - 4) + "px";
      caption.style.maxHeight = Math.floor(flatHeight - 4) + "px";
      const characters = Math.max(1, caption.textContent.length);
      const fitted = Math.min(flatHeight / 1.22, Math.sqrt(flatWidth * flatHeight / (characters * 0.72)));
      caption.style.fontSize = Math.max(6, Math.min(display === "cover" ? 13 : 11, fitted)) + "px";
    };
    if (image) {
      const art = node(button, "img", "ks-spine");
      art.alt = "";
      art.loading = "lazy";
      art.decoding = "async";
      art.draggable = false;
      art.addEventListener("error", () => { art.remove(); fallback(); }, {once: true});
      art.src = image;
      if (book.sharedCover && display === "cover") {
        node(button, "span", "ks-shared-cover-label", book.title).setAttribute("aria-hidden", "true");
      }
    } else fallback();
    if (scale === "physical" && (this.kind === "edition" || book.hasEdition) && !physical(book.shelfHeight, book.height)) {
      node(button, "span", "ks-size-unknown", "?").setAttribute("aria-hidden", "true");
    }
    this.drawMark(button, book);
    this.bookEvents(button, book, shelf, true);
    if (this.editing && shelf.books.indexOf(book.key) > 0) {
      action(slot, "", "Разрезать в этом промежутке", () => this.split(shelf, shelf.books.indexOf(book.key)), "ks-cut");
    }
  }

  bookEvents(button, book, shelf, hover) {
    button.dataset.book = book.key;
    button.addEventListener("contextmenu", event => {
      event.preventDefault();
      event.stopPropagation();
      this.bookMenu(book, shelf, event, button);
    });
    button.addEventListener("dblclick", event => {
      if (!event.shiftKey) this.openBook(book, event);
    });
    button.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        this.openBook(book, event);
      }
    });
    if (hover) {
      button.addEventListener("pointerenter", event => this.beginPreview(button, book, event));
      button.addEventListener("pointerleave", event => this.leaveBook(button, event));
    }
    if (shelf && !this.editing) return;
    button.draggable = true;
    button.addEventListener("dragstart", event => {
      this.hidePreview();
      this.hidePalette();
      if (!this.selected.has(book.key)) this.selectBook(book, shelf, {});
      this.dragged = this.orderedSelection();
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData(TRANSFER_TYPE, JSON.stringify(this.dragged));
      event.dataTransfer.setData("text/plain", this.dragged.map(key => this.library.get(key)?.title || key).join("\n"));
    });
    button.addEventListener("dragend", () => this.finishDrag());
  }

  bookMenu(book, shelf, event, anchor, menuAnchor = anchor) {
    this.hidePreview();
    const menu = new Menu();
    menu.addItem(item => item.setTitle("Открыть заметку").setIcon("book-open")
      .onClick(() => this.openBook(book)));
    menu.addItem(item => item.setTitle("Записать прогресс…").setIcon("book-marked")
      .onClick(() => new ReadingDialog(this, book).open()));
    const keys = this.selected.has(book.key) ? this.orderedSelection() : [book.key];
    const reserved = (reserveStore(this.plugin.state, this.sheet)[this.kind] || []).includes(book.key);
    menu.addItem(item => item.setTitle("Поставить на полку…").setIcon("library").onClick(() => this.chooseShelf(keys)));
    menu.addItem(item => item.setTitle(reserved ? "Вернуть в список книг" : "Убрать в резерв")
      .setIcon(reserved ? "inbox" : "archive").onClick(() => this.setReserved(keys, !reserved)));
    const marked = Object.hasOwn(this.plugin.state.bookmarks, book.key);
    menu.addItem(item => item.setTitle(marked ? "Изменить закладку…" : "Поставить закладку…")
      .setIcon("bookmark").onClick(() => this.showPalette(anchor, book)));
    if (marked) {
      menu.addItem(item => item.setTitle("Снять закладку").setIcon("bookmark-minus")
        .onClick(() => this.setMark(book, null)));
    }
    if (shelf && this.editing) {
      const index = shelf.books.indexOf(book.key);
      if (index > 0) menu.addItem(item => item.setTitle("Разрез слева от книги").setIcon("scissors")
        .onClick(() => this.split(shelf, index)));
      if (index < shelf.books.length - 1) menu.addItem(item => item.setTitle("Разрез справа от книги").setIcon("scissors")
        .onClick(() => this.split(shelf, index + 1)));
      menu.addItem(item => item.setTitle("Вернуть в список книг").setIcon("corner-up-left")
        .onClick(() => this.moveBooks([book.key], null)));
    }
    if (event) menu.showAtMouseEvent(event);
    else {
      const {left, bottom} = menuAnchor.getBoundingClientRect();
      menu.showAtPosition({x: left, y: bottom});
    }
  }

  drawMark(button, book) {
    button.querySelector(".ks-ribbon")?.remove();
    const mark = Object.hasOwn(this.plugin.state.bookmarks, book.key) ? this.plugin.state.bookmarks[book.key] : null;
    const abandoned = book.status === "Заброшено";
    if (!mark && !abandoned && book.status !== "Читаю") return;
    const flag = node(button, "span", "ks-ribbon");
    flag.dataset.shape = mark?.shape || (abandoned ? "flag" : "ribbon");
    flag.style.setProperty("--ks-mark", hex(mark?.color, abandoned ? "#a3a0a3" : MARK_COLORS[2][0]));
    flag.setAttribute("aria-hidden", "true");
  }

  setMark(book, mark) {
    if (mark) this.plugin.state.bookmarks[book.key] = mark;
    else delete this.plugin.state.bookmarks[book.key];
    this.root.querySelectorAll("[data-book]").forEach(button => {
      if (button.dataset.book === book.key) this.drawMark(button, book);
    });
    this.plugin.persist(this);
  }

  showPalette(anchor, book) {
    const mark = {...(Object.hasOwn(this.plugin.state.bookmarks, book.key)
      ? this.plugin.state.bookmarks[book.key] : DEFAULT_MARK)};
    this.setMark(book, mark);
    this.hidePreview();
    this.palette.replaceChildren();
    node(this.palette, "strong", "", "Закладка");
    const colors = node(this.palette, "div", "ks-swatches");
    const colorOptions = MARK_COLORS.map(([value, title]) => {
      const swatch = action(colors, "", title, () => update({color: value}), "ks-swatch");
      swatch.style.setProperty("--ks-swatch", value);
      return [value, swatch];
    });
    const shapes = node(this.palette, "div", "ks-shapes");
    const shapeOptions = MARK_SHAPES.map(([value, title]) => {
      const shape = action(shapes, "", title, () => update({shape: value}), "ks-shape");
      const glyph = node(shape, "span", "ks-ribbon");
      glyph.dataset.shape = value;
      return [value, shape];
    });
    const custom = colorField(this.palette, "Свой цвет", hex(mark.color, DEFAULT_MARK.color));
    const sync = () => {
      for (const [value, button] of colorOptions) button.setAttribute("aria-pressed", String(value === mark.color));
      for (const [value, button] of shapeOptions) button.setAttribute("aria-pressed", String(value === mark.shape));
      this.palette.style.setProperty("--ks-mark", mark.color);
      custom.value = mark.color;
    };
    const update = change => {
      Object.assign(mark, change);
      this.setMark(book, {...mark});
      sync();
    };
    custom.addEventListener("change", () => update({color: custom.value}));
    const controls = node(this.palette, "div", "ks-palette-actions");
    action(controls, "Снять", "Снять закладку", () => { this.setMark(book, null); this.hidePalette(); });
    action(controls, "Готово", "Закрыть палитру", () => this.hidePalette(), "ks-primary");
    sync();
    this.palette.hidden = false;
    const rect = anchor.getBoundingClientRect();
    const width = this.palette.offsetWidth;
    const height = this.palette.offsetHeight;
    this.palette.style.left = Math.max(6, Math.min(rect.left + (rect.width - width) / 2, this.win.innerWidth - width - 6)) + "px";
    this.palette.style.top = (rect.top - height > 8 ? rect.top - height - 6
      : Math.max(6, Math.min(rect.bottom + 6, this.win.innerHeight - height - 6))) + "px";
  }

  hidePalette() {
    if (this.palette) this.palette.hidden = true;
  }

  selectBook(book, shelf, event) {
    if (event.detail > 1) return;
    const extend = event.ctrlKey || event.metaKey;
    const anchor = this.selectionAnchor;
    const keys = shelf && (this.isSorted(shelf) ? this.booksOn(shelf).map(book => book.key) : shelf.books);
    const index = keys?.indexOf(book.key) ?? -1;
    const first = keys && anchor?.shelf === shelf ? keys.indexOf(anchor.key) : -1;
    if (event.shiftKey && first >= 0 && index >= 0) {
      if (!extend) this.selected.clear();
      for (const key of keys.slice(Math.min(first, index), Math.max(first, index) + 1)) {
        if (this.library.has(key)) this.selected.add(key);
      }
    } else {
      if (!extend) this.selected.clear();
      if (extend && this.selected.has(book.key)) this.selected.delete(book.key);
      else this.selected.add(book.key);
      this.selectionAnchor = {key: book.key, shelf};
    }
    this.highlightSelection();
  }

  clearSelection() {
    this.selected.clear();
    this.selectionAnchor = null;
    this.highlightSelection();
  }

  highlightSelection() {
    if (this.bookMenuButton) this.bookMenuButton.hidden = !this.selected.has(this.selectionAnchor?.key);
    this.root.querySelectorAll("[data-book]").forEach(element => {
      element.classList.toggle("ks-selected", this.selected.has(element.dataset.book));
      element.setAttribute("aria-pressed", String(this.selected.has(element.dataset.book)));
    });
  }

  orderedSelection() {
    const displayed = [...this.shelves].sort((a, b) => a.y - b.y || a.x - b.x).flatMap(shelf => shelf.books);
    return [...new Set([...displayed, ...this.selected])].filter(key => this.selected.has(key) && this.library.has(key));
  }

  shelfDropZone(target, shelf) {
    const marker = node(target, "span", "ks-insert");
    marker.hidden = true;
    marker.setAttribute("aria-hidden", "true");
    const gap = event => {
      const area = target.getBoundingClientRect();
      const slots = [...target.querySelectorAll(".ks-slot")].map(slot => ({
        key: slot.dataset.key, bounds: slot.getBoundingClientRect(),
      }));
      let index = slots.findIndex(slot => event.clientX < (slot.bounds.left + slot.bounds.right) / 2);
      if (index < 0) index = slots.length;
      const previous = slots[index - 1]?.bounds;
      const next = slots[index]?.bounds;
      const line = previous && next ? (previous.right + next.left) / 2
        : next ? next.left - 2 * this.zoom : previous ? previous.right + 2 * this.zoom : area.left + 12 * this.zoom;
      const visible = Math.max(area.left + 3, Math.min(area.right - 3, line));
      marker.style.left = (visible - area.left) / this.zoom + target.scrollLeft + "px";
      return slots[index] ? shelf.books.indexOf(slots[index].key) : shelf.books.length;
    };
    target.addEventListener("dragover", event => {
      if (!this.dragged) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "move";
      const rect = target.getBoundingClientRect();
      if (event.clientX < rect.left + 18) target.scrollLeft -= 12;
      if (event.clientX > rect.right - 18) target.scrollLeft += 12;
      this.root.querySelectorAll(".ks-insert:not([hidden])").forEach(other => { if (other !== marker) other.hidden = true; });
      gap(event);
      marker.hidden = false;
    });
    target.addEventListener("dragleave", event => {
      if (!event.relatedTarget || !target.contains(event.relatedTarget)) marker.hidden = true;
    });
    target.addEventListener("drop", event => {
      if (!this.dragged) return;
      event.preventDefault();
      event.stopPropagation();
      const keys = this.dragged;
      const index = gap(event);
      this.finishDrag();
      this.moveBooks(keys, shelf, index);
    });
  }

  dropZone(target, accept) {
    target.addEventListener("dragover", event => {
      if (!this.dragged) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "move";
      target.classList.add("ks-drop");
    });
    target.addEventListener("dragleave", event => {
      if (!event.relatedTarget || !target.contains(event.relatedTarget)) target.classList.remove("ks-drop");
    });
    target.addEventListener("drop", event => {
      if (!this.dragged) return;
      event.preventDefault();
      event.stopPropagation();
      const keys = this.dragged;
      this.finishDrag();
      accept(keys);
    });
  }

  finishDrag() {
    this.dragged = null;
    this.root.querySelectorAll(".ks-drop").forEach(element => element.classList.remove("ks-drop"));
    this.root.querySelectorAll(".ks-insert").forEach(element => { element.hidden = true; });
  }

  moveBooks(keys, shelf, index = shelf?.books.length, source = this.sheet) {
    const available = keys.filter(key => this.library.has(key));
    const changed = shelf ? placeOnSheet(this.plugin.state, this.sheet, this.kind, available, shelf, index, source)
      : placeBooks(this.shelves, available);
    if (!changed) return;
    this.selectionAnchor = null;
    this.commit();
  }

  setReserved(keys, putAway) {
    if (!reserveBooks(this.plugin.state, this.sheet, this.kind, keys.filter(key => this.library.has(key)), putAway)) return;
    this.clearSelection();
    this.commit();
  }

  chooseShelf(keys) {
    if (!keys.length) return;
    const state = this.plugin.state;
    const targets = state.sheets.filter(sheet => sheet.kind === this.kind).flatMap(sheet => places(sheet).flatMap(cabinet => {
      const shelves = cabinetShelves(sheet, this.kind, cabinet);
      if (!shelves.length) return [{sheet, cabinet, label: sheet.title + " / " + cabinet.title + " / Новая полка"}];
      return shelves.map((shelf, index) => ({sheet, cabinet, shelf,
        label: sheet.title + " / " + cabinet.title + " / " + (shelf.title || "Полка " + (index + 1))}));
    }));
    new ShelfPicker(this.app, targets, target => {
      const source = this.sheet;
      if (target.sheet !== source) this.switchSheet(target.sheet);
      this.cabinetId = target.cabinet.id;
      if (target.shelf) {
        this.moveBooks(keys, target.shelf, target.shelf.books.length, source);
        const spot = this.cabinetLayout.get(target.cabinet.id);
        this.scroller.scrollTo(spot.x * this.zoom, spot.y * this.zoom);
      } else this.addShelf(target.cabinet, keys, source);
    }).open();
  }

  applyDrawerWidth(requested) {
    const max = Math.max(164, this.body.clientWidth - 105);
    const width = Math.round(Math.max(164, Math.min(max, physical(requested, 260))));
    this.drawer.style.setProperty("--ks-side-width", width + "px");
    this.drawer.style.setProperty("--ks-side-cover", Math.min(175, Math.round(width * 0.34)) + "px");
    this.splitter.setAttribute("aria-valuemin", "164");
    this.splitter.setAttribute("aria-valuemax", String(max));
    this.splitter.setAttribute("aria-valuenow", String(width));
    return width;
  }

  resizeDrawer() {
    this.splitter.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      event.preventDefault();
      this.splitter.setPointerCapture(event.pointerId);
      const oldWidth = this.drawer.getBoundingClientRect().width;
      let width = oldWidth;
      this.root.classList.add("ks-resizing-drawer");
      const move = current => {
        width = this.applyDrawerWidth(oldWidth + event.clientX - current.clientX);
        this.applyZoom();
      };
      const finish = current => {
        this.splitter.removeEventListener("pointermove", move);
        this.splitter.removeEventListener("pointerup", finish);
        this.splitter.removeEventListener("pointercancel", finish);
        this.root.classList.remove("ks-resizing-drawer");
        if (current.type === "pointercancel") this.applyDrawerWidth(this.plugin.state.drawerWidth);
        else {
          this.plugin.state.drawerWidth = width;
          this.plugin.persist(this);
        }
        this.applyZoom();
      };
      this.splitter.addEventListener("pointermove", move);
      this.splitter.addEventListener("pointerup", finish);
      this.splitter.addEventListener("pointercancel", finish);
    });
    this.splitter.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const step = event.key === "ArrowLeft" ? 24 : -24;
      this.plugin.state.drawerWidth = this.applyDrawerWidth(this.drawer.getBoundingClientRect().width + step);
      this.applyZoom();
      this.plugin.persist(this);
    });
  }

  drawDrawer() {
    const previous = this.drawer.querySelector(".ks-results")?.scrollTop || 0;
    this.drawer.replaceChildren();
    const state = this.plugin.state;
    const locations = bookOccurrences(sheetScope(state, this.sheet), this.kind);
    const occupied = new Map([...locations].map(([key, places]) =>
      [key, places.find(place => place.sheet === this.sheet) || places[0]]));
    const reserved = new Set((reserveStore(state, this.sheet)[this.kind] || []).filter(key => !occupied.has(key)));
    const unplaced = [...this.library.keys()].filter(key => !occupied.has(key) && !reserved.has(key));
    const header = node(this.drawer, "div", "ks-drawer-header");
    const tabs = node(header, "div", "ks-book-tabs");
    if (Platform.isMobile) action(header, "", "Закрыть список книг", () => {
      this.toolsOpen = false;
      this.render();
    }, "ks-icon-button", "x");
    for (const [key, title, count] of [["books", "Книги", unplaced.length], ["reserve", "Резерв",
      [...reserved].filter(key => this.library.has(key)).length]]) {
      const tab = action(tabs, title + " · " + count, title, () => {
        this.drawerTab = key;
        this.clearSelection();
        this.drawDrawer();
      });
      tab.setAttribute("aria-pressed", String(this.drawerTab === key));
    }
    const inReserve = this.drawerTab === "reserve";
    const search = node(this.drawer, "input", "ks-input ks-search");
    search.type = "search";
    search.placeholder = "Название или автор";
    search.value = this.query;
    const controls = node(this.drawer, "div", "ks-drawer-menu");
    if (!inReserve) options(controls, [["unplaced", "Неразложенные"], ["sheet", "На этом листе"], ["all", "Все вне резерва"]],
      "Книги в списке", this.sheet.drawerFilter || "unplaced", value => {
        this.sheet.drawerFilter = value;
        const baselineSheet = this.plugin.historyBaseline?.sheets.find(sheet => sheet.id === this.sheet.id);
        if (baselineSheet) baselineSheet.drawerFilter = value;
        this.plugin.persist(this);
        this.clearSelection();
        renderList();
      });
    let shownKeys = [];
    const selectShown = action(controls, "", "Выбрать все показанные книги", () => {
      this.selected = new Set(shownKeys);
      this.selectionAnchor = null;
      this.highlightSelection();
    }, "ks-icon-button", "list-checks");
    action(controls, "", "Поставить выбранные на полку", () => this.chooseShelf(this.orderedSelection()),
      "ks-icon-button", "library");
    action(controls, "", inReserve ? "Вернуть выбранные в книги" : "Убрать выбранные в резерв",
      () => this.setReserved(this.orderedSelection(), !inReserve), "ks-icon-button", inReserve ? "inbox" : "archive");
    if (!inReserve && unplaced.length) action(controls, "Весь остаток в резерв", "Убрать все нерасставленные книги в резерв",
      () => this.setReserved(unplaced, true), "ks-bulk-reserve");
    const results = node(this.drawer, "div", "ks-results");
    const renderList = () => {
      const tokens = this.query.toLowerCase().replaceAll("ё", "е").trim().split(/\s+/).filter(Boolean);
      const shown = [...this.library.values()].filter(book => {
        const index = (book.title + " " + book.author + " " + book.series + " " + book.isbn).toLowerCase().replaceAll("ё", "е");
        const location = occupied.get(book.key);
        const filter = this.sheet.drawerFilter || "unplaced";
        const belongs = inReserve ? reserved.has(book.key) : !reserved.has(book.key) &&
          (filter === "all" || (filter === "sheet" ? location?.sheet === this.sheet : !location));
        return belongs && tokens.every(token => index.includes(token));
      });
      shownKeys = shown.map(book => book.key);
      selectShown.disabled = !shownKeys.length;
      results.replaceChildren();
      if (!shown.length) node(results, "p", "ks-no-results", "Здесь пока нет книг.");
      for (const book of shown) {
        const row = action(results, "", book.title, event => this.selectBook(book, null, event), "ks-result");
        const cover = this.plugin.resource(book.cover, book.file);
        if (cover) {
          const image = node(row, "img", "ks-mini");
          image.alt = "";
          image.loading = "lazy";
          image.draggable = false;
          image.src = cover;
        }
        const caption = node(row, "span", "ks-result-text");
        node(caption, "strong", "", book.title);
        if (book.author) node(caption, "small", "", book.author);
        const location = occupied.get(book.key);
        if (location) node(caption, "small", "", location.sheet.title +
          (location.shelf.title ? " · " + location.shelf.title : ""));
        this.drawMark(row, book);
        this.bookEvents(row, book, null, false);
      }
      this.highlightSelection();
    };
    search.addEventListener("input", () => {
      this.query = search.value;
      renderList();
    });
    this.dropZone(results, keys => inReserve ? this.setReserved(keys, true) : this.moveBooks(keys, null));
    this.dropZone(tabs.lastElementChild, keys => {
      this.drawerTab = "reserve";
      this.setReserved(keys, true);
    });
    renderList();
    results.scrollTop = previous;
  }

  beginPreview(anchor, book, event) {
    if (event.pointerType === "touch" || this.dragged || this.moving || !this.palette.hidden) return;
    if (this.hoverAnchor === anchor) return;
    if (this.previewAnchor === anchor && !this.preview.hidden) {
      this.hoverAnchor = anchor;
      this.win.clearTimeout(this.closeTimer);
      return;
    }
    this.hidePreview();
    this.hoverAnchor = anchor;
    this.previewTimer = this.win.setTimeout(() => {
      if (this.hoverAnchor === anchor) this.showPreview(anchor, book);
    }, PREVIEW_DELAY);
  }

  leaveBook(anchor, event) {
    if (this.hoverAnchor !== anchor) return;
    this.hoverAnchor = null;
    this.win.clearTimeout(this.previewTimer);
    if (this.previewAnchor === anchor && !this.preview.contains(event.relatedTarget)) this.deferClose();
  }

  deferClose() {
    this.win.clearTimeout(this.closeTimer);
    const current = this.previewAnchor;
    this.closeTimer = this.win.setTimeout(() => {
      if (this.previewAnchor === current && !this.hoverAnchor && !this.overPreview) this.hidePreview();
    }, 285);
  }

  showPreview(anchor, book) {
    if (!anchor.isConnected || this.dragged || this.moving || !this.palette.hidden) return;
    if (this.previewAnchor === anchor && !this.preview.hidden) return;
    this.previewAnchor = anchor;
    this.win.clearTimeout(this.closeTimer);
    this.preview.replaceChildren();
    const cover = this.plugin.resource(book.cover, book.file);
    const open = bookButton(this.preview, "ks-preview-book", event => this.openBook(book, event));
    if (cover) {
      const art = node(open, "span", "ks-preview-art");
      const image = node(art, "img");
      image.alt = "";
      image.addEventListener("load", () => image.classList.add("ks-cover-turn"), {once: true});
      image.addEventListener("error", () => art.remove(), {once: true});
      image.src = cover;
    }
    node(open, "strong", "", book.title);
    if (book.author) node(this.preview, "small", "", book.author);
    if (anchor.dataset.conflict) node(this.preview, "small", "ks-conflict-detail", anchor.dataset.conflict);
    const readingLabel = READING_STATUSES.find(([value]) => value === book.status)?.[1];
    if (book.page != null || readingLabel || book.lastRead || book.total) {
      const progress = node(this.preview, "div", "ks-reading-progress");
      if (readingLabel) node(progress, "strong", "", readingLabel);
      if (book.page != null) {
        const prefix = book.status === "Читаю" ? "Страница " : "Последняя прочитанная страница ";
        node(progress, "span", "", prefix + book.page + (book.total ? " из " + book.total : ""));
      } else if (book.total) {
        node(progress, "span", "", book.total + " стр.");
      }
      if (book.lastRead) node(progress, "small", "", "Последнее чтение · " + READING_DATE.format(book.lastRead));
    }
    action(this.preview, "Закладка", "Настроить закладку", () => this.showPalette(anchor, book), "ks-mark-button", "bookmark");
    this.preview.style.visibility = "hidden";
    this.preview.hidden = false;
    this.positionPreview();
  }

  positionPreview() {
    if (this.preview.hidden || !this.previewAnchor?.isConnected) return;
    const pane = this.root.getBoundingClientRect();
    const scaleX = pane.width / this.root.clientWidth || 1;
    const scaleY = pane.height / this.root.clientHeight || 1;
    const viewport = this.win.visualViewport;
    const screenLeft = viewport?.offsetLeft || 0;
    const screenTop = viewport?.offsetTop || 0;
    const screenRight = screenLeft + (viewport?.width || this.win.innerWidth);
    const screenBottom = screenTop + (viewport?.height || this.win.innerHeight);
    const originX = Math.max(0, (screenLeft - pane.left) / scaleX);
    const originY = Math.max(0, (screenTop - pane.top) / scaleY);
    const limitX = Math.min(this.root.clientWidth, (screenRight - pane.left) / scaleX);
    const limitY = Math.min(this.root.clientHeight, (screenBottom - pane.top) / scaleY);
    const viewportWidth = limitX - originX;
    const viewportHeight = limitY - originY;
    if (viewportWidth < 30 || viewportHeight < 30) {
      this.hidePreview();
      return;
    }
    const anchor = this.previewAnchor.getBoundingClientRect();
    const rect = {
      left: Math.max(0, (anchor.left - pane.left) / scaleX - originX),
      right: Math.min(viewportWidth, (anchor.right - pane.left) / scaleX - originX),
      top: Math.max(0, (anchor.top - pane.top) / scaleY - originY),
      bottom: Math.min(viewportHeight, (anchor.bottom - pane.top) / scaleY - originY),
    };
    if (rect.left >= rect.right || rect.top >= rect.bottom) {
      this.hidePreview();
      return;
    }
    rect.width = rect.right - rect.left;
    const preview = this.preview;
    preview.style.width = Math.min(245, viewportWidth - 14) + "px";
    preview.style.maxHeight = viewportHeight - 14 + "px";
    preview.style.removeProperty("--ks-preview-image-height");
    const image = preview.querySelector(".ks-preview-art img");
    if (image) {
      const currentHeight = image.getBoundingClientRect().height / scaleY;
      const overflow = preview.scrollHeight + (preview.offsetHeight - preview.clientHeight) - (viewportHeight - 14);
      if (overflow > 0) preview.style.setProperty("--ks-preview-image-height", Math.max(0, currentHeight - overflow - 2) + "px");
    }
    const position = previewPosition(rect, preview.offsetWidth, preview.offsetHeight,
      viewportWidth, viewportHeight);
    if (!position) {
      this.hidePreview();
      return;
    }
    preview.style.left = (originX + position.left) + "px";
    preview.style.top = (originY + position.top) + "px";
    preview.style.visibility = "";
  }

  hidePreview() {
    if (!this.win) return;
    this.win.clearTimeout(this.previewTimer);
    this.win.clearTimeout(this.closeTimer);
    this.hoverAnchor = null;
    this.previewAnchor = null;
    this.overPreview = false;
    this.preview.hidden = true;
  }

  openBook(book, event) {
    this.hidePreview();
    const active = !(event?.ctrlKey || event?.metaKey);
    void this.app.workspace.getLeaf("tab").openFile(book.file, {active});
  }

  commit() {
    trackHistory(this.plugin);
    this.plugin.persist(this);
    this.render();
  }
}

class KnizhnyShkaf extends Plugin {
  onload() {
    this.queue = Promise.resolve();
    this.bookCache = new Map();
    const invalidate = file => {
      if (this.catalogPath(file.path) || this.imageFile(file)) this.bookCache.clear();
    };
    this.registerEvent(this.app.metadataCache.on("changed", file => {
      if (this.catalogPath(file.path)) this.bookCache.clear();
    }));
    for (const event of ["create", "delete"]) this.registerEvent(this.app.vault.on(event, invalidate));
    this.registerEvent(this.app.vault.on("rename", (file, previous) => {
      invalidate(file);
      if (this.catalogPath(previous)) this.bookCache.clear();
    }));
    this.ready = this.readState();
    this.registerView(TYPE, leaf => new Shelves(leaf, this));
    this.addRibbonIcon("library", NAME, () => this.openShelves());
    this.addCommand({id: "open", name: "Открыть библиотеку", callback: () => this.openShelves()});
    this.addSettingTab(new LibrarySettings(this.app, this));
  }

  async readState() {
    try {
      const stored = await this.loadData();
      if (stored != null) {
        if (!validState(stored)) throw new Error("Не удалось распознать сохранённый шкаф.");
        const migrated = stored.version === 1;
        this.state = migrated ? upgradeV1(stored) : stored;
        this.state.presentation = {...DEFAULT_VIEW, ...stored.presentation};
        if (!SORTS.some(([key]) => key === this.state.presentation.sort)) this.state.presentation.sort = DEFAULT_VIEW.sort;
        this.upgradeWorkspace();
        if (migrated || stored.version !== 3 || Array.isArray(stored.bookmarks)) this.persist();
        return;
      }
      this.state = blankState();
      try {
        if (await this.app.vault.adapter.exists(LEGACY)) {
          this.state = readOldLayout(JSON.parse(await this.app.vault.adapter.read(LEGACY)));
          this.upgradeWorkspace();
          this.persist();
        }
      } catch (error) {
        new Notice("Расстановку v8 не удалось перенести. " + error.message, 7000);
      }
    } catch (error) {
      this.error = error.message || "Не удалось открыть расстановку.";
    }
  }

  upgradeWorkspace() {
    const state = this.state;
    state.layouts = Array.isArray(state.layouts) ? state.layouts : [];
    const older = state.version !== 3;
    if (older) {
      const formerlyIndependent = state.bookMode === "independent";
      normalizePlanes(state);
      migrateWorkspace(state, state);
      if (state.layoutUndo) migrateWorkspace(state.layoutUndo, state);
      const upgraded = [];
      for (const layout of state.layouts) {
        if (layout.scope === "all") {
          migrateWorkspace(layout.data, state);
          upgraded.push(layout);
        } else if (layout.data?.cabinets) {
          const packageState = {sheets: [layout.data], bookMode: formerlyIndependent ? "independent" : "shared"};
          migrateWorkspace(packageState, state);
          for (const [index, sheet] of packageState.sheets.entries()) {
            const pool = packageState.pools.find(pool => pool.id === sheet.poolId);
            upgraded.push({...layout, id: index ? layout.id + ":" + sheet.kind : layout.id,
              title: index ? sheet.title : layout.title, data: sheet, pool});
          }
        }
      }
      state.layouts = upgraded;
      state.history = {past: state.layoutUndo?.pools ? [state.layoutUndo] : [], future: []};
      delete state.layoutUndo;
      state.version = 3;
    }
    delete state.primarySheetId;
    state.history = {
      past: (state.history?.past || []).slice(-HISTORY_LIMIT),
      future: (state.history?.future || []).slice(-HISTORY_LIMIT),
    };
    delete state.directions;
    state.folders = Object.fromEntries(KINDS.map(kind => [
      kind, typeof state.folders?.[kind] === "string" ? folderValue(state.folders[kind]) ?? DEFAULT_FOLDERS[kind]
        : DEFAULT_FOLDERS[kind],
    ]));
    state.bookmarks = migrateMarks(state.bookmarks);
    trackHistory(this, true);
  }

  persist(origin, renderViews = true) {
    if (!this.state || this.error) return;
    if (!this.writeScheduled) {
      this.writeScheduled = true;
      this.queue = this.queue.then(async () => {
        this.writeScheduled = false;
        await this.saveData(cloneLayout(this.state));
      }).catch(error => {
        new Notice("Настройки библиотеки не сохранились. " + error.message, 7000);
      });
    }
    if (!renderViews) return;
    for (const {view} of this.app.workspace.getLeavesOfType(TYPE)) {
      if (view instanceof Shelves && view !== origin && !view.moving && !view.dragged) view.render();
    }
  }

  texture(name) {
    if (!name) return "none";
    const dir = this.manifest?.dir || (this.app.vault.configDir || ".obsidian") + "/plugins/" + TYPE;
    const url = this.app.vault.adapter.getResourcePath(normalizePath(dir + "/textures/" + name + ".webp"));
    return "url(" + JSON.stringify(url) + ")";
  }

  catalogPath(path) {
    const folders = this.state?.folders || DEFAULT_FOLDERS;
    return KINDS.some(kind => bookFolder(path, folders[kind]));
  }

  imageFile(file) {
    return file instanceof TFile && IMAGE_EXTENSIONS.has(file.extension?.toLowerCase());
  }

  linkedFile(path, source) {
    if (typeof path !== "string" || !path.trim()) return null;
    const link = path.trim().replace(/^!?\[\[|\]\]$/g, "").split("|")[0];
    const vault = this.app.vault;
    const direct = vault.getAbstractFileByPath(normalizePath(link));
    const file = direct || this.app.metadataCache.getFirstLinkpathDest(link.split("#")[0], source?.path || "");
    return file instanceof TFile ? file : null;
  }

  resource(path, source) {
    const file = this.linkedFile(path, source);
    return file ? this.app.vault.getResourcePath(file) : "";
  }

  noteImages(file, cache, fromEdition = false) {
    const imagePath = link => {
      const image = this.linkedFile(link, file);
      return this.imageFile(image) ? image.path : "";
    };
    const cover = imagePath(cache.frontmatter?.book_cover);
    const spine = imagePath(cache.frontmatter?.book_spine);
    if (cover && spine) return {cover, spine};
    const block = cache.blocks?.["edition-cover"]?.position;
    if (block) {
      const images = (cache.embeds || [])
        .filter(embed => embed.position.start.offset >= block.start.offset && embed.position.end.offset <= block.end.offset)
        .filter(embed => IMAGE_EXTENSIONS.has(embed.link.split(".").pop().toLowerCase()))
        .map(embed => imagePath(embed.link));
      const back = imagePath(cache.frontmatter?.book_back);
      return {
        cover: cover || (images[0] !== spine && images[0] !== back ? images[0] : ""),
        spine: spine || (images[1] !== cover && images[1] !== back ? images[1] : ""),
      };
    }
    if (!fromEdition) {
      const embed = cache.embeds?.find(item => item.link.endsWith("#^edition-cover"));
      const edition = this.linkedFile(embed?.link, file);
      if (edition && edition !== file && edition.extension === "md") {
        const art = this.noteImages(edition, this.app.metadataCache.getFileCache(edition) || {}, true);
        return {cover: cover || art.cover, spine: spine || art.spine};
      }
    }
    return {cover, spine};
  }

  books(kind) {
    if (this.bookCache.has(kind)) return this.bookCache.get(kind);
    const seen = new Set();
    const books = [];
    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!this.catalogPath(file.path)) continue;
      const cache = this.app.metadataCache.getFileCache(file) || {};
      const meta = cache.frontmatter || {};
      if (noteKind(file.path, this.state.folders, meta.catalog_kind) !== kind) continue;
      const key = typeof meta.catalog_id === "string" && meta.catalog_id.trim() ? meta.catalog_id : file.path;
      if (seen.has(key)) continue;
      seen.add(key);
      const {page, status, lastRead} = readingProgress(meta);
      books.push({
        key, file, title: String(meta.book_title || file.basename),
        author: Array.isArray(meta.book_author) ? meta.book_author.join(", ") : String(meta.book_author || ""),
        isbn: String(meta.book_isbn || ""), status, page,
        lastRead, readDate: lastRead?.toISOString(),
        total: physical(meta.book_total_pages, null), hasEdition: meta.book_has_edition,
        height: meta.book_height_mm, shelfHeight: meta.book_shelf_height_mm,
        width: meta.book_width_mm, shelfWidth: meta.book_shelf_width_mm, thickness: meta.book_thickness_mm,
        ...this.noteImages(file, cache), coverRatio: meta.book_cover_ratio, spineRatio: meta.book_spine_ratio,
        series: shelfSeries(meta.book_sort_series || meta.book_series),
        sharedCover: meta.book_shared_cover === true,
        previousKeys: Array.isArray(meta.catalog_previous_ids) ? meta.catalog_previous_ids : [],
        shelfOrder: Number.isFinite(meta.book_shelf_order) ? meta.book_shelf_order : null,
        volume: typeof meta.book_volume === "number" && Number.isFinite(meta.book_volume)
          ? meta.book_volume : null,
      });
    }
    books.sort((a, b) => BY_TITLE.compare(a.title, b.title));
    this.bookCache.set(kind, books);
    return books;
  }

  async openShelves() {
    const {workspace} = this.app;
    let leaf = workspace.getLeavesOfType(TYPE)[0];
    if (!leaf) {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({type: TYPE, active: true});
    }
    await workspace.revealLeaf(leaf);
  }
}

module.exports = KnizhnyShkaf;
