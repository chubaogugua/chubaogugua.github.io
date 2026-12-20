// Kambily: one script for every page.
// This is a portfolio project, not a real shop. The checkout only shows a pretend confirmation:
// no message, order or payment is ever sent.

const $ = (s, root = document) => root.querySelector(s);
// Builds elements as plain text, so product details can never run as code.
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.includes("-") ? n.setAttribute(k, v) : (n[k] = v);
  n.append(...kids.filter((k) => k != null));
  return n;
}
// Temporary storage: the bag and any changes last until the visitor closes the tab.
const read = (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const money = (v) => "£" + (Number(v) || 0).toFixed(2);

/* ---------- Menu ---------- */
const nav = $(".nav"), menuButton = $(".menu-button");
const menu = (open) => { nav.classList.toggle("open", open); menuButton.setAttribute("aria-expanded", open); };
menuButton.addEventListener("click", () => menu(!nav.classList.contains("open")));
document.addEventListener("click", (e) => { if (!e.target.closest(".menu-button") && !(e.target.closest(".links") && !e.target.closest("a"))) menu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") menu(false); });

/* ---------- Pop-ups ---------- */
function popup(cls, label) {
  const d = el("dialog", { className: cls, "aria-label": label });
  d.addEventListener("click", (e) => { if (e.target === d || e.target.closest(".close")) d.close(); });
  document.body.append(d);
  return d;
}
const viewer = popup("viewer", "Larger picture");
const bigPic = el("img", { alt: "" });
viewer.append(bigPic, el("button", { className: "btn close", type: "button" }, "Close"));
function zoom(src, alt) { bigPic.src = src; bigPic.alt = alt; viewer.showModal(); }
document.querySelectorAll(".wall button").forEach((b) => b.addEventListener("click", () => zoom($("img", b).src, $("img", b).alt)));

/* ---------- Bag (product id: how many) ---------- */
const BAG = "kambilyBag";
const bag = read(BAG) || {};
const bagBox = popup("bag", "Your bag");
const bagTitle = el("h2", { tabIndex: -1, autofocus: true }, "Your bag");
const bagList = el("ul"), bagTotal = el("p", { className: "sum" }), bagNote = el("p", { className: "note" });
const goCheckout = el("a", { className: "btn", href: "checkout.html" }, "Check out");
bagBox.append(bagTitle, bagList, bagTotal, bagNote, el("div", { className: "row" }, goCheckout, el("button", { className: "btn line close", type: "button" }, "Keep shopping")));

// What is in the bag, matched to today's collection.
function bagItems() {
  return Object.keys(bag).map((id) => {
    const p = products?.find((x) => x.id === id);
    const why = !products ? "" : !p ? "No longer available" : p.sold ? "Sold" : "";
    return { id, p, why, ok: !!p && !why, n: bag[id] };
  });
}
const oneOff = (p) => (p?.style || "Vintage") === "Vintage"; // vintage pieces are one of a kind
const bagSum = () => bagItems().filter((i) => i.ok).reduce((t, i) => t + i.p.price * i.n, 0);
function bagRow(i) {
  const { id, p } = i, name = p?.name || (products ? "A piece from your bag" : "Loading…"), src = p && photoOf(p);
  const step = (by, sign) => el("button", { type: "button", "aria-label": (by > 0 ? "Add one " : "Remove one ") + name, onclick: (e) => { e.stopPropagation(); changeBag(id, by); } }, sign);
  return el("li", { className: i.why ? "gone" : "" },
    src ? el("img", { src, alt: "" }) : el("span", { className: "blank" }),
    el("div", {}, el("b", {}, name), p?.size ? el("span", { className: "note" }, p.size) : null, i.why ? el("span", { className: "why" }, i.why) : null),
    el("strong", {}, i.ok ? money(p.price * i.n) : ""),
    el("div", { className: "qty" }, ...(i.ok && !oneOff(p) ? [step(-1, "−"), el("span", {}, String(i.n)), step(1, "+")] : []),
        el("button", { className: "mini", type: "button", "aria-label": "Remove " + name, onclick: (e) => { e.stopPropagation(); changeBag(id, -i.n); } }, "Remove")));
}
function drawBag() {
  const items = bagItems(), good = items.filter((i) => i.ok);
  bagList.replaceChildren(...items.map(bagRow));
  if (!items.length) bagList.textContent = "Nothing in here yet.";
  bagTotal.hidden = !good.length; bagTotal.replaceChildren("Total ", el("strong", {}, money(bagSum())));
  bagNote.hidden = !items.some((i) => i.why); bagNote.textContent = "Pieces that are not available will not be in your order.";
  goCheckout.hidden = !good.length;
  $(".bag-count").textContent = items.reduce((n, i) => n + i.n, 0);
  drawCheckout();
}
function changeBag(id, by) {
  bag[id] = (bag[id] || 0) + by;
  if (by > 0 && oneOff(products?.find((p) => p.id === id))) bag[id] = 1;
  if (bag[id] < 1) delete bag[id];
  write(BAG, bag); drawBag();
}
$(".bag-button").addEventListener("click", () => bagBox.showModal());

/* ---------- The collection ---------- */
const PRODUCTS = "kambilyProducts";
const STARTER = [
  {"id": "starter-tee", "name": "Vintage T-Shirt", "price": 18, "dept": "Men", "style": "Vintage", "category": "Clothing", "size": "One-off vintage find", "condition": "", "description": "An easy-to-style pre-loved piece with its own character. Please check the details and ask if you need more information.", "image": "images/fashion-outdoor.jpg", "sold": false, "added": 30},
  {"id": "starter-dress", "name": "Vintage Dress", "price": 28, "dept": "Women", "style": "Vintage", "category": "Clothing", "size": "One-off vintage find", "condition": "", "description": "A distinctive piece to make your own. Vintage sizing can vary, so please ask for measurements before choosing.", "image": "images/fashion-indoor.jpg", "sold": false, "added": 31},
  {"id": "starter-find", "name": "Classic Vintage Find", "price": 24, "dept": "Men", "style": "Vintage", "category": "Clothing", "size": "One-off vintage find", "condition": "", "description": "A pre-loved find selected for its individual style. Small details and signs of wear are part of its story.", "image": "images/fashion-classy.jpg", "sold": false, "added": 29},
  {"id": "example-silver-top", "name": "Silver Evening Top", "price": 26, "dept": "Women", "style": "Vintage", "category": "Clothing", "size": "Example size: UK 10", "condition": "", "description": "A shimmering sleeveless top for evenings out. Easy to dress down with jeans.", "image": "images/events-3.jpg", "sold": false, "added": 20},
  {"id": "example-burgundy-coat", "name": "Burgundy Coat", "price": 65, "dept": "Women", "style": "Modern", "category": "Clothing", "size": "Example size: UK 12", "condition": "", "description": "A deep burgundy coat with a wide collar. Smart enough for work, warm enough for winter.", "image": "images/grid-1.jpg", "sold": false, "added": 19},
  {"id": "example-quilted-bag", "name": "Black Quilted Bag", "price": 32, "dept": "Women", "style": "Modern", "category": "Accessories", "size": "One size", "condition": "", "description": "A neat quilted bag with a long strap, for day or evening.", "image": "images/grid-5.jpg", "sold": false, "added": 18},
  {"id": "example-leather-jacket", "name": "Brown Biker Jacket", "price": 70, "dept": "Men", "style": "Modern", "category": "Clothing", "size": "Example size: Medium", "condition": "", "description": "A fitted biker-style jacket in warm brown. Works over a shirt and tie or a plain T-shirt.", "image": "images/grid-3.jpg", "sold": false, "added": 17},
  {"id": "example-printed-set", "name": "Printed Shirt and Shorts Set", "price": 38, "dept": "Men", "style": "Modern", "category": "Clothing", "size": "Example size: Large", "condition": "", "description": "A matching white and gold set for summer. Wear it together or split it up.", "image": "images/grid-4.jpg", "sold": false, "added": 16},
  {"id": "example-gingham-dress", "name": "Gingham Party Dress", "price": 16, "dept": "Kids", "style": "Vintage", "category": "Clothing", "size": "Example size: 4 to 5 years", "condition": "", "description": "A red and white checked dress with a rounded collar and a full skirt.", "image": "images/kids-gingham-dress.svg", "sold": false, "added": 15},
  {"id": "example-cord-dungarees", "name": "Corduroy Dungarees", "price": 18, "dept": "Kids", "style": "Vintage", "category": "Clothing", "size": "Example size: 3 to 4 years", "condition": "", "description": "Soft rust-coloured cord dungarees with a front pocket and turned-up hems.", "image": "images/kids-cord-dungarees.svg", "sold": false, "added": 14},
  {"id": "example-striped-tee", "name": "Striped Pocket T-Shirt", "price": 9, "dept": "Kids", "style": "Modern", "category": "Clothing", "size": "Example size: 6 to 7 years", "condition": "", "description": "A blue and white striped T-shirt with a bright pocket. Easy to wash and wear.", "image": "images/kids-striped-tee.svg", "sold": false, "added": 13},
  {"id": "example-yellow-raincoat", "name": "Yellow Raincoat", "price": 22, "dept": "Kids", "style": "Modern", "category": "Clothing", "size": "Example size: 5 to 6 years", "condition": "", "description": "A cheerful hooded raincoat with two big pockets.", "image": "images/kids-yellow-raincoat.svg", "sold": false, "added": 12},
];
let products = null;
const listeners = [() => drawBag()];
const changed = () => listeners.forEach((f) => f());
const sorted = (list) => list.sort((a, b) => (b.added || 0) - (a.added || 0));
function photoOf(p) {
  const i = String(p.image || "").replace(/^\.\//, "");
  return /^images\/[\w.-]+$/.test(i) || /^data:image\/(jpeg|png|webp|gif);base64,/.test(i) ? i : "";
}
queueMicrotask(() => { // after the code below has set up the page
  const saved = read(PRODUCTS);
  products = sorted(Array.isArray(saved) ? saved : STARTER.slice());
  changed();
});
function saveProduct(p) {
  const next = sorted([p, ...products.filter((x) => x.id !== p.id)]);
  if (!write(PRODUCTS, next)) throw new Error("full");
  products = next; changed();
}
function removeProduct(p) { products = products.filter((x) => x.id !== p.id); write(PRODUCTS, products); changed(); }

/* ---------- Product cards ---------- */
function card(p, preview) {
  const src = p.preview || photoOf(p);
  const tag = el("span", { className: "tag" }, p.sold ? "Sold" : p.style === "Modern" ? "Modern" : "Vintage");
  const c = el("article", { className: "card" + (p.sold ? " sold" : "") },
    el("button", { className: "photo", type: "button", "aria-label": "See a larger photo of " + p.name, disabled: !src, onclick: () => zoom(src, p.name) }, src ? el("img", { src, alt: p.name, loading: preview ? "eager" : "lazy" }) : null, tag),
    el("div", { className: "name" }, el("h3", {}, p.name), el("span", { className: "price" }, money(p.price))),
    el("p", { className: "soft" }, [p.size, p.condition].filter(Boolean).join(" · ")),
    p.description ? el("p", {}, p.description) : null);
  if (!preview) c.append(el("button", { className: "btn", type: "button", disabled: !!p.sold, onclick: () => { changeBag(p.id, 1); bagBox.showModal(); } }, p.sold ? "Sold" : "Add to bag"));
  return c;
}

/* Catalogue: Women, Men and Kids, each with vintage and modern */
const shop = $("#shop");
if (shop) {
  let style = "", dept = "";
  const sort = $("#f-sort"), press = (sel, on) => document.querySelectorAll(sel).forEach((x) => x.setAttribute("aria-pressed", on(x)));
  const order = { new: () => 0, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, az: (a, b) => a.name.localeCompare(b.name), za: (a, b) => b.name.localeCompare(a.name) };
  const grid = (list) => el("div", { className: "grid" }, ...list.map((p) => card(p)));
  const who = (p) => (["Women", "Men", "Kids"].includes(p.dept) ? p.dept : "Unisex");
  const draw = () => {
    if (!products) { $("#shop-state").textContent = "Loading the collection…"; return; }
    const list = products.filter((p) => !style || (p.style || "Vintage") === style).sort(order[sort.value]);
    // Unisex pieces also appear under Women and Men.
    const mine = dept ? list.filter((p) => who(p) === dept || (dept !== "Kids" && who(p) === "Unisex")) : list;
    shop.replaceChildren(...(dept ? [grid(mine)] : ["Women", "Men", "Kids", "Unisex"].map((d) => [d, list.filter((p) => who(p) === d)]).filter(([, l]) => l.length)
      .map(([d, l]) => el("section", { className: "dept" }, el("div", { className: "top" }, el("h3", { className: "dept-name" }, d)), grid(l)))));
    $("#shop-state").textContent = mine.length ? "" : products.length ? `No ${[style, dept].filter(Boolean).join(" ").toLowerCase()} pieces just yet.` : "New pieces are on their way.";
  };
  const show = () => { press("[data-dept]", (x) => x.dataset.dept === dept); press("[data-style]", (x) => x.dataset.style === style); draw(); };
  document.querySelectorAll("[data-dept]").forEach((b) => b.addEventListener("click", () => { dept = b.dataset.dept; show(); }));
  document.querySelectorAll("[data-style]").forEach((b) => b.addEventListener("click", () => { style = b.dataset.style; show(); }));
  sort.addEventListener("change", draw);
  const fromLink = () => {
    const d = { women: "Women", men: "Men", kids: "Kids", catalogue: "" }[location.hash.slice(1)];
    if (d === undefined) return;
    dept = d; show(); $("#catalogue").scrollIntoView();
  };
  // A tap on the link for the section already in the address still works.
  document.querySelectorAll('a[href*="#"]').forEach((a) => a.addEventListener("click", () => setTimeout(fromLink)));
  addEventListener("hashchange", fromLink);
  listeners.push(draw); draw(); fromLink();
}

/* ---------- Demo checkout ---------- */
const checkout = $("#checkout"), DELIVERY = 3.95;
const orderRef = "K" + Math.random().toString(36).slice(2, 7).toUpperCase();
function drawCheckout() {
  if (!checkout) return;
  const items = bagItems();
  $("#c-items").replaceChildren(...items.map(bagRow));
  $("#c-empty").hidden = !!items.length; $("#c-body").hidden = !items.length;
  $("#c-sub").textContent = money(bagSum());
  $("#c-fee").textContent = money(DELIVERY);
  $("#c-total").textContent = money(bagSum() + DELIVERY);
  $("#c-send").hidden = !items.some((i) => i.ok);
}
if (checkout) {
  const say = (t) => { $("#c-status").textContent = t; };
  const needed = [["name", "your name"], ["phone", "your phone number"], ["line1", "your address"], ["town", "your town or city"], ["postcode", "your postcode"]];
  checkout.addEventListener("input", () => say(""));
  checkout.addEventListener("submit", (e) => {
    e.preventDefault();
    const missing = needed.find(([k]) => !$("#c-" + k).value.trim());
    if (missing) { say(`Please add ${missing[1]}.`); return $("#c-" + missing[0]).focus(); }
    $("#c-done-text").textContent = `Reference ${orderRef}. In a real shop, this order would now go to the seller. Nothing was sent.`;
    $("#c-done").hidden = false; $("#c-done").scrollIntoView({ block: "center" });
  });
  $("#c-clear").addEventListener("click", () => { Object.keys(bag).forEach((k) => delete bag[k]); write(BAG, bag); $("#c-done").hidden = true; drawBag(); });
}

/* ---------- Add clothes ---------- */
const add = $("#add-form");
if (add) {
  const F = (n) => $("#p-" + n), status = $("#add-status"), save = $("#save"), cancel = $("#cancel");
  let editing = null, blob = null, blobUrl = "", busy = false;
  const say = (t) => { status.textContent = t; };
  const values = () => ({ name: F("name").value.trim(), price: Math.round(Number(F("price").value) * 100) / 100, dept: add.elements.dept.value, style: add.elements.style.value, category: F("category").value, size: F("size").value.trim(), condition: F("condition").value, description: F("description").value.trim() });
  const fill = (v) => { for (const n of ["name", "price", "category", "size", "condition", "description"]) if (v[n] != null) F(n).value = v[n]; add.elements.style.value = v.style === "Modern" ? "Modern" : "Vintage"; add.elements.dept.value = ["Women", "Men", "Kids"].includes(v.dept) ? v.dept : "Unisex"; };
  const preview = () => {
    const v = values(), old = editing && products?.find((p) => p.id === editing);
    $("#preview").replaceChildren(card({ ...old, ...v, name: v.name || "Item name", preview: blobUrl }, true));
  };
  const setPhoto = (b) => { if (blobUrl) URL.revokeObjectURL(blobUrl); blob = b; blobUrl = b ? URL.createObjectURL(b) : ""; $("#photo-text").textContent = b ? "Photo ready. Tap to choose a different one" : "Tap to take or choose a photo"; preview(); };
  const mode = (id) => { editing = id; save.textContent = id ? "Save changes" : "Add to shop"; cancel.hidden = !id; $("#form-title").textContent = id ? "Edit this piece" : "Add a piece"; };
  const clear = () => { const s = add.elements.style.value, w = add.elements.dept.value, c = F("category").value; add.reset(); add.elements.style.value = s; add.elements.dept.value = w; F("category").value = c; mode(null); setPhoto(null); };
  // Shrinks big phone photos so the shop stays quick.
  async function shrink(file, max) {
    const url = URL.createObjectURL(file), img = new Image();
    try {
      img.src = url; await img.decode();
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = el("canvas", { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("photo"))), "image/jpeg", 0.84));
    } finally { URL.revokeObjectURL(url); }
  }
  const asData = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  F("photo").addEventListener("change", async () => {
    const f = F("photo").files[0]; if (!f) return;
    say("Getting the photo ready…");
    try { setPhoto(await shrink(f, 800)); say(""); } catch { say("That photo could not be opened. Try a JPG or PNG."); }
    F("photo").value = "";
  });
  add.addEventListener("input", preview);
  cancel.addEventListener("click", () => { clear(); say(""); });
  add.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    const v = values();
    if (!v.name) { say("Give the piece a name."); return F("name").focus(); }
    if (F("price").value === "" || !(v.price >= 0)) { say("Add a price, such as 25."); return F("price").focus(); }
    if (!products) return say("The collection is still loading. Try again in a moment.");
    const old = products.find((p) => p.id === editing);
    const p = { sold: false, added: Date.now(), ...old, ...v, id: old?.id || "piece-" + Date.now() };
    busy = save.disabled = true; say("Saving…");
    try {
      if (blob) p.image = await asData(blob);
      saveProduct(p);
      clear(); say(old ? `“${p.name}” is updated.` : `“${p.name}” is in the catalogue. Add another whenever you like.`);
    } catch (err) {
      say(err?.message === "full" ? "There is no room left for this photo. Remove an old piece and try again." : "That did not save. Your details are still here, so please try again.");
    }
    busy = save.disabled = false;
  });

  let asking = null;
  const stock = $("#stock");
  function drawStock() {
    $("#stock-state").textContent = products ? (products.length ? "" : "Nothing in the shop yet.") : "Loading…";
    stock.replaceChildren(...(products || []).map((p) => {
      const src = photoOf(p);
      const b = (text, fn) => el("button", { className: "mini", type: "button", onclick: fn }, text);
      const act = (fn) => () => { try { fn(); } catch { $("#stock-state").textContent = "That change did not save. Please try again."; } };
      const tools = asking === p.id
        ? [el("span", {}, "Delete for good?"), b("Yes, delete", act(() => { asking = null; if (editing === p.id) clear(); removeProduct(p); })), b("Keep it", () => { asking = null; drawStock(); })]
        : [b("Edit", () => { mode(p.id); fill(p); setPhoto(null); $("#photo-text").textContent = src ? "Tap to replace the photo" : "Tap to add a photo"; say(""); add.scrollIntoView(); F("name").focus({ preventScroll: true }); }),
           b(p.sold ? "Mark available" : "Mark sold", act(() => saveProduct({ ...p, sold: !p.sold }))),
           b("Delete", () => { asking = p.id; drawStock(); })];
      return el("li", {}, src ? el("img", { src, alt: "" }) : el("span", { className: "blank" }),
        el("div", {}, el("b", {}, p.name), el("span", { className: "note" }, [money(p.price), p.dept || "Unisex", p.style || "Vintage", p.sold ? "Sold" : ""].filter(Boolean).join(" · "))),
        el("div", { className: "row" }, ...tools));
    }));
  }
  listeners.push(drawStock); drawStock(); preview();
}
