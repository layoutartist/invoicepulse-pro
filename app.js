const STORAGE_KEY = "invoicepulse_pro_state_v1";
const LANG_KEY = "invoicepulse_pro_lang_v1";

let currentLang = localStorage.getItem(LANG_KEY) || "en";
let state = loadState();

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved
      ? { ...getDefaultInvoiceState(), ...JSON.parse(saved) }
      : getDefaultInvoiceState();
  } catch (e) {
    return getDefaultInvoiceState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function applyLanguage(lang) {
  currentLang = lang === "ua" ? "ua" : "en";
  localStorage.setItem(LANG_KEY, currentLang);
  document.documentElement.lang = currentLang;

  const dict = I18N[currentLang];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });

  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    const key = el.getAttribute("data-i18n-ph");
    if (dict[key]) el.placeholder = dict[key];
  });

  const btnEn = document.getElementById("lang-en");
  const btnUa = document.getElementById("lang-ua");
  const activeCls = "bg-emerald-600 text-stone-900 shadow";
  const inactiveCls = "text-slate-400 hover:text-stone-900";

  btnEn.className = `px-2.5 py-1 text-xs font-semibold rounded-md transition ${currentLang === "en" ? activeCls : inactiveCls}`;
  btnUa.className = `px-2.5 py-1 text-xs font-semibold rounded-md transition ${currentLang === "ua" ? activeCls : inactiveCls}`;

  if (document.getElementById("doc-type") && typeof renderAll === "function")
    renderAll();
}

function syncInputsFromState() {
  document.getElementById("doc-type").value = state.type;
  document.getElementById("doc-currency").value = state.currency;
  document.getElementById("doc-number").value = state.number;
  document.getElementById("doc-date").value = state.date;
  document.getElementById("doc-due").value = state.due;
  document.getElementById("sender-name").value = state.senderName;
  document.getElementById("sender-info").value = state.senderInfo;
  document.getElementById("client-name").value = state.clientName;
  document.getElementById("client-info").value = state.clientInfo;
  document.getElementById("doc-tax").value = state.tax;
  document.getElementById("doc-discount").value = state.discount;
  document.getElementById("doc-notes").value = state.notes;
}
function formatMoney(amount) {
  const num = Number(amount) || 0;
  return `${state.currency}${num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function escapeHtml(str) {
  return String(str || "").replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        m
      ],
  );
}

function renderItemsEditor() {
  const list = document.getElementById("items-editor-list");
  const ph = I18N[currentLang].phItemDesc;
  list.innerHTML = state.items
    .map(
      (item, idx) => `
    <div class="grid grid-cols-12 gap-2 items-center bg-[#FAF6F0] p-2 rounded-lg border border-stone-200">
      <input data-idx="${idx}" data-field="desc" type="text" value="${escapeHtml(item.desc)}" placeholder="${ph}" class="col-span-6 bg-transparent text-xs text-stone-900 focus:outline-none px-1.5 py-1" />
      <input data-idx="${idx}" data-field="qty" type="number" min="0" step="1" value="${item.qty}" class="col-span-2 bg-white border border-stone-200 rounded px-1.5 py-1 text-xs text-right text-stone-900 focus:outline-none" />
      <input data-idx="${idx}" data-field="price" type="number" min="0" step="0.01" value="${item.price}" class="col-span-3 bg-white border border-stone-200 rounded px-1.5 py-1 text-xs text-right text-stone-900 focus:outline-none" />
      <button data-remove="${idx}" type="button" class="col-span-1 text-slate-500 hover:text-rose-400 text-sm font-bold text-center" title="Remove">×</button>
    </div>
  `,
    )
    .join("");
}

function renderPreview() {
  const dict = I18N[currentLang];
  document.getElementById("prev-doc-type").textContent =
    state.type === "act" ? dict.badgeAct : dict.badgeInvoice;
  document.getElementById("prev-number").textContent = state.number
    ? `#${state.number}`
    : "#—";
  document.getElementById("prev-date").textContent = state.date || "—";
  document.getElementById("prev-due").textContent = state.due || "—";
  document.getElementById("prev-sender-name").textContent =
    state.senderName || "—";
  document.getElementById("prev-sender-info").textContent =
    state.senderInfo || "—";
  document.getElementById("prev-client-name").textContent =
    state.clientName || "—";
  document.getElementById("prev-client-info").textContent =
    state.clientInfo || "—";
  document.getElementById("prev-notes").textContent = state.notes || "—";

  let subtotal = 0;
  document.getElementById("prev-items-body").innerHTML = state.items
    .map((item) => {
      const rowTotal = (Number(item.qty) || 0) * (Number(item.price) || 0);
      subtotal += rowTotal;
      return `
      <tr>
        <td class="py-3 pr-4 font-medium text-zinc-800">${escapeHtml(item.desc) || "—"}</td>
        <td class="py-3 px-2 text-right text-slate-600">${Number(item.qty) || 0}</td>
        <td class="py-3 px-2 text-right text-slate-600">${formatMoney(item.price)}</td>
        <td class="py-3 pl-4 text-right font-semibold text-zinc-900">${formatMoney(rowTotal)}</td>
      </tr>
    `;
    })
    .join("");

  const discRate = Math.max(0, Number(state.discount) || 0);
  const taxRate = Math.max(0, Number(state.tax) || 0);
  const discVal = subtotal * (discRate / 100);
  const taxable = Math.max(0, subtotal - discVal);
  const taxVal = taxable * (taxRate / 100);
  const grandTotal = taxable + taxVal;

  document.getElementById("prev-subtotal").textContent = formatMoney(subtotal);
  document.getElementById("prev-discount-rate").textContent = discRate;
  document.getElementById("prev-discount-val").textContent =
    `-${formatMoney(discVal)}`;
  document.getElementById("prev-tax-rate").textContent = taxRate;
  document.getElementById("prev-tax-val").textContent =
    `+${formatMoney(taxVal)}`;
  document.getElementById("prev-grand-total").textContent =
    formatMoney(grandTotal);
}

function renderAll() {
  renderItemsEditor();
  renderPreview();
}

function initEvents() {
  document
    .getElementById("lang-en")
    ?.addEventListener("click", () => applyLanguage("en"));
  document
    .getElementById("lang-ua")
    ?.addEventListener("click", () => applyLanguage("ua"));

  const contactForm = document.getElementById("contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      contactForm.reset();
      document.getElementById("contact-status")?.classList.remove("hidden");
    });
  }

  if (!document.getElementById("doc-type")) return;

  const map = {
    "doc-type": "type",
    "doc-currency": "currency",
    "doc-number": "number",
    "doc-date": "date",
    "doc-due": "due",
    "sender-name": "senderName",
    "sender-info": "senderInfo",
    "client-name": "clientName",
    "client-info": "clientInfo",
    "doc-tax": "tax",
    "doc-discount": "discount",
    "doc-notes": "notes",
  };

  Object.entries(map).forEach(([id, key]) => {
    const el = document.getElementById(id);
    el.addEventListener("input", () => {
      state[key] = el.value;
      saveState();
      renderPreview();
    });
  });

  document
    .getElementById("items-editor-list")
    .addEventListener("input", (e) => {
      const idx = e.target.getAttribute("data-idx");
      const field = e.target.getAttribute("data-field");
      if (idx !== null && field) {
        state.items[idx][field] =
          field === "desc" ? e.target.value : Number(e.target.value);
        saveState();
        renderPreview();
      }
    });

  document
    .getElementById("items-editor-list")
    .addEventListener("click", (e) => {
      const idx = e.target.getAttribute("data-remove");
      if (idx !== null && state.items.length > 1) {
        state.items.splice(Number(idx), 1);
        saveState();
        renderAll();
      }
    });

  document.getElementById("btn-add-item").addEventListener("click", () => {
    state.items.push({ desc: "", qty: 1, price: 0 });
    saveState();
    renderAll();
  });

  document
    .getElementById("btn-print")
    .addEventListener("click", () => window.print());

  document.getElementById("btn-reset").addEventListener("click", () => {
    if (confirm(I18N[currentLang].confirmReset)) {
      state = getDefaultInvoiceState();
      saveState();
      syncInputsFromState();
      renderAll();
    }
  });
}

if (document.getElementById("doc-type")) syncInputsFromState();
initEvents();
applyLanguage(currentLang);
