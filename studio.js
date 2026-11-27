const get = (id) => document.getElementById(id);
const sources = { "00": "Original", "01": "Indigo Dust", "02": "Salt Veil" };
const palettes = ["original", "dusk", "rose", "sage"];
const sourceSelect = get("source-look");
const controls = {
  top: get("top-piece"),
  skirt: get("skirt-piece"),
  boots: get("boots-piece"),
  hat: get("hat-piece"),
  length: get("skirt-length"),
};
const stage = get("fitting-stage");
const form = get("styling-form");
const status = get("publish-status");
const tree = get("demo-tree");
const draftStatus = get("draft-status");
const draftKey = "unfinished-runway-studio-v1";
const freeDesign = get("free-design");
const colorTarget = get("color-target");
const colorPicker = get("color-picker");
const colorInputs = ["red", "green", "blue"].map((channel) => get(`color-${channel}`));
const outfitLight = get("outfit-light");
const sceneMode = get("studio-scene");
const sceneLight = get("scene-light");
const colorTargets = ["top", "skirt", "boots", "hat", "background"];
const scenes = ["desert", "solid", "gradient"];
const sourceImages = new Map();
const displayedPieces = new WeakMap();
const defaultFinish = () => ({ colors: {}, outfitLight: 100, scene: "desert", sceneLight: 100 });
let finish = defaultFinish();
let parentId = "";
let selectedRecord = "00";
const demoKey = "unfinished-runway-demo-lineage-v1";
const presets = Object.entries(sources).map(([uid, title]) => {
  const index = Number(uid);
  return {
    uid, title,
    designer: uid === "00" ? "Evelyn Zhu" : "Studio concept",
    notes: uid === "00" ? "The portfolio design that started the lineage." : "A study based on the original silhouette.",
    parent: uid === "00" ? "" : "00",
    time: null,
    recipe: { top: index, skirt: index, boots: index, hat: uid !== "02", palette: "original" },
  };
});
let localRecords = [];

function validColor(color) {
  return typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color);
}

function validBrightness(value) {
  return Number.isInteger(value) && value >= 50 && value <= 150;
}

function validFinish(value) {
  return value && validBrightness(value.outfitLight) && validBrightness(value.sceneLight)
    && scenes.includes(value.scene) && value.colors && typeof value.colors === "object"
    && !Array.isArray(value.colors) && Object.entries(value.colors).every(([key, color]) => colorTargets.includes(key) && validColor(color));
}

function colorChannels(hex) {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
}

function syncColorControls() {
  const target = colorTarget.value;
  const hex = finish.colors[target] || (target === "background" ? "#d1bed9" : "#b89eaf");
  colorPicker.value = hex;
  colorChannels(hex).forEach((value, index) => { colorInputs[index].value = String(value); });
  get("reset-color").disabled = !finish.colors[target];
}

function setFinish(value) {
  finish = value && validFinish(value)
    ? { ...value, colors: { ...value.colors } }
    : defaultFinish();
  outfitLight.value = String(finish.outfitLight);
  sceneLight.value = String(finish.sceneLight);
  sceneMode.value = finish.scene;
  syncColorControls();
  if (Object.keys(finish.colors).length || finish.outfitLight !== 100 || finish.sceneLight !== 100 || finish.scene !== "desert") {
    freeDesign.open = true;
  }
}

function setPiece(element, asset, color) {
  const key = `${asset}|${color || ""}`;
  const previous = displayedPieces.get(element);
  if (previous === key) return;
  displayedPieces.set(element, key);
  element.removeAttribute("data-custom-color");
  if (!previous || previous.split("|")[0] !== asset || !color) element.src = asset;
  if (!color) return;
  if (!sourceImages.has(asset)) {
    const source = document.createElement("img");
    source.src = asset;
    sourceImages.set(asset, source.decode().then(() => source));
  }
  sourceImages.get(asset).then((source) => {
    if (displayedPieces.get(element) !== key) return;
    const canvas = document.createElement("canvas");
    canvas.width = source.naturalWidth;
    canvas.height = source.naturalHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    context.drawImage(source, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const rgb = colorChannels(color);
    for (let offset = 0; offset < pixels.data.length; offset += 4) {
      if (!pixels.data[offset + 3]) continue;
      const luminance = .2126 * pixels.data[offset] + .7152 * pixels.data[offset + 1] + .0722 * pixels.data[offset + 2];
      const detail = (luminance - 144) * .78;
      for (let channel = 0; channel < 3; channel += 1) {
        pixels.data[offset + channel] = rgb[channel] + detail;
      }
    }
    context.putImageData(pixels, 0, 0);
    element.src = canvas.toDataURL();
    element.setAttribute("data-custom-color", "");
  }).catch(() => {
    sourceImages.delete(asset);
    if (displayedPieces.get(element) === key) element.src = asset;
  });
}

function validRecipe(recipe) {
  return recipe && ["top", "skirt", "boots"].every((key) => Number.isInteger(recipe[key]) && recipe[key] >= 0 && recipe[key] <= 2)
    && (recipe.length === undefined || (Number.isInteger(recipe.length) && recipe.length >= 75 && recipe.length <= 115 && recipe.length % 5 === 0))
    && typeof recipe.hat === "boolean" && palettes.includes(recipe.palette)
    && (recipe.finish === undefined || validFinish(recipe.finish));
}

function getRecipe() {
  return {
    top: Number(controls.top.value),
    skirt: Number(controls.skirt.value),
    boots: Number(controls.boots.value),
    hat: controls.hat.checked,
    length: Number(controls.length.value),
    palette: form.querySelector('[name="palette"]:checked').value,
    finish: { ...finish, colors: { ...finish.colors } },
  };
}

function renderOutfit() {
  const recipe = getRecipe();
  const colors = recipe.finish.colors;
  setPiece(get("fit-top"), `assets/studio-${recipe.top}.webp`, colors.top);
  setPiece(get("fit-skirt"), `assets/studio-${recipe.skirt + 3}.webp`, colors.skirt);
  setPiece(get("fit-boots"), `assets/studio-${recipe.boots + 6}.webp`, colors.boots);
  setPiece(get("fit-hat"), "assets/studio-hat.webp", colors.hat);
  get("fit-hat").hidden = !recipe.hat;
  stage.dataset.palette = recipe.palette;
  stage.dataset.scene = finish.scene;
  stage.style.setProperty("--skirt-length", String(recipe.length / 100));
  stage.style.setProperty("--outfit-light", String(finish.outfitLight / 100));
  stage.style.setProperty("--scene-light", String(finish.sceneLight / 100));
  stage.style.setProperty("--scene-color", colors.background || "#d1bed9");
  stage.style.setProperty("--desert-tint", colors.background ? `${colors.background}59` : "transparent");
  get("outfit-light-value").value = `${finish.outfitLight}%`;
  get("scene-light-value").value = `${finish.sceneLight}%`;
  controls.length.setAttribute("aria-valuetext", `${recipe.length}% of original skirt length`);
  stage.setAttribute("aria-label", [
    controls.top.selectedOptions[0].textContent,
    controls.skirt.selectedOptions[0].textContent,
    controls.boots.selectedOptions[0].textContent,
    recipe.hat ? "cowboy hat" : "",
    `${recipe.palette} palette`,
  ].filter(Boolean).join(", "));
}

function setRecipe(recipe) {
  if (!validRecipe(recipe)) return;
  controls.top.value = String(recipe.top);
  controls.skirt.value = String(recipe.skirt);
  controls.boots.value = String(recipe.boots);
  controls.hat.checked = recipe.hat;
  controls.length.value = String(recipe.length ?? 100);
  form.querySelector(`[name="palette"][value="${recipe.palette}"]`).checked = true;
  setFinish(recipe.finish);
  renderOutfit();
}

function setPreset(id) {
  if (!Object.hasOwn(sources, id)) return;
  parentId = "";
  sourceSelect.value = id;
  const index = Number(id);
  setRecipe({ top: index, skirt: index, boots: index, hat: id !== "02", palette: "original" });
}

function useParent(record) {
  let option = sourceSelect.querySelector('[value="record"]');
  if (!option) {
    option = document.createElement("option");
    option.value = "record";
    sourceSelect.append(option);
  }
  option.textContent = record.title;
  option.dataset.uid = record.uid;
  parentId = record.uid;
  sourceSelect.value = "record";
  setRecipe(record.recipe);
}

sourceSelect.addEventListener("change", () => {
  if (sourceSelect.value === "record") {
    const parent = allRecords().find((record) => record.uid === sourceSelect.selectedOptions[0].dataset.uid);
    if (parent) useParent(parent);
  } else {
    setPreset(sourceSelect.value);
  }
});
form.addEventListener("change", () => {
  draftStatus.textContent = "";
  renderOutfit();
});
controls.length.addEventListener("input", renderOutfit);
form.addEventListener("submit", (event) => event.preventDefault());
function updateFinish() {
  draftStatus.textContent = "";
  renderOutfit();
}

colorTarget.addEventListener("change", syncColorControls);
colorPicker.addEventListener("input", () => {
  finish.colors[colorTarget.value] = colorPicker.value;
  syncColorControls();
  updateFinish();
});
colorInputs.forEach((input) => {
  input.addEventListener("input", () => {
    const channels = colorInputs.map((field) => field.value === "" ? NaN : Number(field.value));
    if (!channels.every((value) => Number.isInteger(value) && value >= 0 && value <= 255)) return;
    const hex = "#" + channels.map((value) => value.toString(16).padStart(2, "0")).join("");
    finish.colors[colorTarget.value] = hex;
    colorPicker.value = hex;
    get("reset-color").disabled = false;
    updateFinish();
  });
  input.addEventListener("change", syncColorControls);
});
get("reset-color").addEventListener("click", () => {
  delete finish.colors[colorTarget.value];
  syncColorControls();
  updateFinish();
});
outfitLight.addEventListener("input", () => {
  finish.outfitLight = Number(outfitLight.value);
  updateFinish();
});
sceneLight.addEventListener("input", () => {
  finish.sceneLight = Number(sceneLight.value);
  updateFinish();
});
sceneMode.addEventListener("change", () => {
  finish.scene = sceneMode.value;
  updateFinish();
});

syncColorControls();
renderOutfit();
get("studio-from-look").addEventListener("click", () => {
  const selected = document.querySelector('[data-version][aria-pressed="true"]');
  if (selected) setPreset(selected.dataset.version);
});

get("save-draft").addEventListener("click", () => {
  try {
    localStorage.setItem(draftKey, JSON.stringify({
      recipe: getRecipe(),
      preset: sourceSelect.value,
      parent: parentId,
      title: get("design-title").value,
      designer: get("designer-credit").value,
      notes: get("design-notes").value,
    }));
    draftStatus.textContent = "Draft saved on this device.";
  } catch {
    draftStatus.textContent = "This browser cannot save a local draft.";
  }
});

function readLocalRecords() {
  const stored = JSON.parse(localStorage.getItem(demoKey) || "[]");
  if (!Array.isArray(stored)) return [];
  const seen = new Set(presets.map((record) => record.uid));
  return stored.filter((record) => {
    if (!record || typeof record.uid !== "string" || seen.has(record.uid) || !seen.has(record.parent)
      || typeof record.title !== "string" || typeof record.designer !== "string" || typeof record.notes !== "string"
      || !Number.isFinite(record.time) || !validRecipe(record.recipe)) return false;
    seen.add(record.uid);
    return true;
  });
}

function allRecords() {
  return [...presets, ...localRecords];
}

try {
  localRecords = readLocalRecords();
} catch {
  // Keep the seeded demo available when browser storage cannot be read.
}

try {
  const draft = JSON.parse(localStorage.getItem(draftKey));
  if (validRecipe(draft?.recipe)) {
    const parent = allRecords().find((record) => record.uid === draft.parent);
    if (parent) {
      useParent({ ...parent, recipe: draft.recipe });
    } else {
      setPreset(draft.preset);
      setRecipe(draft.recipe);
    }
    get("design-title").value = typeof draft.title === "string" ? draft.title : "";
    get("designer-credit").value = typeof draft.designer === "string" ? draft.designer : "";
    get("design-notes").value = typeof draft.notes === "string" ? draft.notes : "";
  }
} catch {
  // An unavailable or outdated local draft does not block the studio.
}

function renderRecord(recordsById) {
  const record = recordsById.get(selectedRecord);
  const source = recordsById.get(record.parent);
  get("record-title").textContent = record.title;
  get("record-notes").textContent = record.notes;
  get("record-notes").hidden = !record.notes;
  get("record-designer").textContent = record.designer;
  get("record-time").textContent = record.time === null ? (record.uid === "00" ? "Spring 2026" : "Demo preset") : new Date(record.time).toLocaleString();
  get("record-source").textContent = source?.title || "Original portfolio design";
  get("open-parent").hidden = !source;
  const fingerprint = get("record-uid");
  fingerprint.textContent = "Calculating…";
  if (globalThis.crypto?.subtle) {
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(record))).then((digest) => {
      if (selectedRecord === record.uid) {
        fingerprint.textContent = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
      }
    }).catch(() => {
      if (selectedRecord === record.uid) fingerprint.textContent = "Fingerprint unavailable.";
    });
  } else {
    fingerprint.textContent = "Fingerprint unavailable.";
  }
}

function renderLineage(focusSelection = false) {
  const records = allRecords();
  const recordsById = new Map(records.map((record) => [record.uid, record]));
  const childrenByParent = new Map();
  for (const record of records) {
    if (!childrenByParent.has(record.parent)) childrenByParent.set(record.parent, []);
    childrenByParent.get(record.parent).push(record);
  }
  let activeButton;
  function renderChildren(parent) {
    const list = document.createElement("ul");
    for (const record of childrenByParent.get(parent) || []) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "demo-node";
      button.textContent = record.title;
      button.setAttribute("aria-pressed", String(record.uid === selectedRecord));
      if (record.uid === selectedRecord) activeButton = button;
      button.addEventListener("click", () => {
        selectedRecord = record.uid;
        renderLineage(true);
      });
      item.append(button);
      if (childrenByParent.has(record.uid)) item.append(renderChildren(record.uid));
      list.append(item);
    }
    return list;
  }
  const root = renderChildren("");
  root.className = "demo-tree";
  root.setAttribute("aria-label", "Design versions");
  tree.replaceChildren(root);
  renderRecord(recordsById);
  if (focusSelection) activeButton?.focus({ preventScroll: true });
}

get("publish-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const title = get("design-title").value.trim();
  const designer = get("designer-credit").value.trim();
  if (!title || !designer) {
    status.textContent = "Enter a design title and designer credit.";
    return;
  }
  const record = {
    uid: crypto.randomUUID(),
    title, designer,
    notes: get("design-notes").value.trim().slice(0, 500),
    parent: parentId || sourceSelect.value,
    time: Date.now(),
    recipe: getRecipe(),
  };
  let saved = false;
  try {
    const existing = new Map(readLocalRecords().map((item) => [item.uid, item]));
    for (const item of localRecords) existing.set(item.uid, item);
    localRecords = [...existing.values(), record];
    localStorage.setItem(demoKey, JSON.stringify(localRecords));
    saved = true;
  } catch {
    if (!localRecords.some((item) => item.uid === record.uid)) localRecords.push(record);
  }
  selectedRecord = record.uid;
  renderLineage();
  get("design-title").value = "";
  status.textContent = saved ? "Branch added to the demo lineage below." : "Branch added for this session. This browser could not save it.";
});

get("open-parent").addEventListener("click", () => {
  const current = allRecords().find((record) => record.uid === selectedRecord);
  if (!current?.parent) return;
  selectedRecord = current.parent;
  renderLineage(true);
});

get("fork-record").addEventListener("click", () => {
  const source = allRecords().find((record) => record.uid === selectedRecord);
  if (!source) return;
  if (Object.hasOwn(sources, source.uid)) {
    setPreset(source.uid);
  } else {
    useParent(source);
  }
  get("design-title").value = "";
  get("design-notes").value = "";
  sourceSelect.focus();
});

renderLineage();
