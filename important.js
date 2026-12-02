
/* =========================================
   SUPER10 ZENTRIX - IMPORTANT PAGE
   Google Sheet: Important
   ========================================= */

// আপনার Apps Script Web App URL
const IMPORTANT_API_URL =
  "https://script.google.com/macros/s/AKfycbz9lQxVpiEDH1gNcSmVpVZiiB-r3BnCw7W_5WITBuO9IX4Q61chMU49ScanrBGw21ih/exec";

const IMPORTANT_CATEGORIES = [
  "BO",
  "WEBSITE",
  "LIVE CHAT",
  "PLY LINK",
  "PLY SHEET",
  "SOP",
  "SPORT",
  "OTHER"
];

let importantData = [];
let selectedImportantCategory = "BO";

// Initialize IMPORTANT page
document.addEventListener("DOMContentLoaded", () => {
  initializeImportantPage();
});

function initializeImportantPage() {
  const categoryContainer =
    document.getElementById("importantCategories");

  const contentContainer =
    document.getElementById("importantContent");

  if (!categoryContainer || !contentContainer) return;

  renderImportantCategories();
  loadImportantData();
}

// Category buttons
function renderImportantCategories() {
  const container =
    document.getElementById("importantCategories");

  if (!container) return;

  container.innerHTML = IMPORTANT_CATEGORIES.map(category => `
    <button
      type="button"
      class="category-btn ${category === selectedImportantCategory ? "active" : ""}"
      data-category="${escapeImportantHTML(category)}"
      onclick="selectImportantCategory('${escapeImportantJS(category)}')">
      ${escapeImportantHTML(category)}
    </button>
  `).join("");
}

function selectImportantCategory(category) {
  selectedImportantCategory = category;

  renderImportantCategories();
  renderImportantContent();
}

// Load data from Google Sheet
async function loadImportantData() {
  const container =
    document.getElementById("importantContent");

  if (!container) return;

  container.innerHTML =
    '<p class="important-loading">Loading Important Links...</p>';

  try {
    const response = await fetch(
      IMPORTANT_API_URL + "?action=important"
    );

    if (!response.ok) {
      throw new Error("Server connection failed");
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.data)) {
      throw new Error(result.message || "Invalid API response");
    }

    importantData = result.data.filter(item =>
      isImportantActive(item.Active)
    );

    renderImportantContent();

  } catch (error) {
    console.error("IMPORTANT page error:", error);

    container.innerHTML = `
      <div class="important-empty">
        Unable to load Important Links.
        <br>
        Please check your internet connection or Apps Script deployment.
      </div>
    `;
  }
}

// Render selected category
function renderImportantContent() {
  const container =
    document.getElementById("importantContent");

  if (!container) return;

  const filteredData = importantData.filter(item =>
    normalizeImportantText(item.Category) ===
    normalizeImportantText(selectedImportantCategory)
  );

  if (!filteredData.length) {
    container.innerHTML = `
      <div class="important-empty">
        No links available in ${escapeImportantHTML(selectedImportantCategory)}.
      </div>
    `;
    return;
  }

  // Group data by Group name
  const groups = {};

  filteredData.forEach(item => {
    const groupName = String(item.Group || "GENERAL").trim();

    if (!groups[groupName]) {
      groups[groupName] = [];
    }

    groups[groupName].push(item);
  });

  container.innerHTML = Object.entries(groups).map(
    ([groupName, items]) => `
      <div class="important-group">
        <h3>${escapeImportantHTML(groupName)}</h3>

        <div class="important-links">
          ${items.map(item => renderImportantLink(item)).join("")}
        </div>
      </div>
    `
  ).join("");
}

// Individual link button
function renderImportantLink(item) {
  const name = String(item.Name || "Open Link").trim();
  const url = getSafeImportantURL(item.URL);
  const colorClass = getSafeImportantColor(item.Color);

  if (!url) {
    return `
      <div class="link-card ${colorClass}">
        <span>${escapeImportantHTML(name)}</span>
      </div>
    `;
  }

  return `
    <a
      class="link-card ${colorClass}"
      href="${escapeImportantHTML(url)}"
      target="_blank"
      rel="noopener noreferrer">
      <span>${escapeImportantHTML(name)}</span>
    </a>
  `;
}

// Active TRUE/FALSE support
function isImportantActive(value) {
  return [
    true,
    1,
    "1",
    "TRUE",
    "YES",
    "ACTIVE"
  ].includes(
    typeof value === "string"
      ? value.trim().toUpperCase()
      : value
  );
}

// Only allow safe web URLs
function getSafeImportantURL(value) {
  try {
    const url = new URL(String(value || "").trim());

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }

    return "";
  } catch {
    return "";
  }
}

// Allow CSS class names only
function getSafeImportantColor(value) {
  const color = String(value || "").trim();

  return /^[a-zA-Z0-9_-]+$/.test(color)
    ? color
    : "";
}

// Text helpers
function normalizeImportantText(value) {
  return String(value || "").trim().toUpperCase();
}

function escapeImportantHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function escapeImportantJS(value) {
  return String(value ?? "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

// Reload data when needed
window.refreshImportantData = loadImportantData;
