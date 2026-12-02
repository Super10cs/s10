
/************************************************************
 * SUPER10 ZENTRIX - GAME SEARCH FRONTEND
 * Features:
 * - Platform Category Filter
 * - ALL / ACTIVE / INACTIVE Status Filter
 * - Provider Filter
 * - Game Search
 * - Refresh
 ************************************************************/

(() => {
  "use strict";

  // Game Search Apps Script Web App URL
  const GAME_API_URL = "https://script.google.com/macros/s/AKfycbxE-PRy4UxNQMd3DsF7Ep6UItQvBdl6cC26oDjzjdNeAAMekES9MysNntOh7AU75xWuOg/exec";

  const root = document.getElementById("game-search");
  if (!root) return;

  // ==========================================
  // 1. GAME SEARCH STATE
  // ==========================================

  const state = {
    games: [],
    category: "হট",
    status: "ALL",
    provider: "ALL",
    query: "",
    requestId: 0
  };

  const categoryButtons = Array.from(
    root.querySelectorAll("#gameCategories [data-category]")
  );

  // ==========================================
  // 2. GAME SEARCH PANEL
  // ==========================================

  const panel = document.createElement("div");
  panel.id = "gameSearchTools";
  panel.className = "game-search-tools";

  panel.innerHTML = `
    <div class="game-search-toolbar">

      <label class="game-search-input-wrap">
        <span class="game-search-search-icon" aria-hidden="true">⌕</span>
        <input
          id="gameSearchInput"
          type="search"
          placeholder="Search game name or provider..."
          autocomplete="off"
        >
        <button
          type="button"
          id="gameSearchClear"
          class="game-search-clear"
          aria-label="Clear search"
        >×</button>
      </label>

      <label class="game-provider-filter">
        <span>STATUS</span>
        <select id="gameStatusFilter">
          <option value="ALL">ALL</option>
          <option value="Active">ACTIVE</option>
          <option value="Inactive">INACTIVE</option>
        </select>
      </label>

      <label class="game-provider-filter">
        <span>PROVIDER</span>
        <select id="gameProviderSelect">
          <option value="ALL">All Providers</option>
        </select>
      </label>

      <button type="button" id="gameRefreshBtn" class="game-refresh-btn">
        ↻ Refresh
      </button>

    </div>

    <div class="game-search-summary">
      <div>
        <span class="game-summary-label">TOTAL GAMES</span>
        <strong id="gameResultCount">0</strong>
      </div>
      <div class="game-search-meta" id="gameResultMeta">
        Loading game library...
      </div>
    </div>

    <div
      id="gameSearchStatus"
      class="game-search-status"
      role="status"
      aria-live="polite"
    >Loading games...</div>

    <div id="gameResults" class="game-results-grid"></div>
  `;

  const categories = root.querySelector("#gameCategories");

  if (categories) {
    categories.insertAdjacentElement("afterend", panel);
  } else {
    root.appendChild(panel);
  }

  const $ = selector => panel.querySelector(selector);

  // ==========================================
  // 3. HTML ESCAPE
  // ==========================================

  const esc = value =>
    String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  // ==========================================
  // 4. STATUS MESSAGE
  // ==========================================

  function setStatus(message, type = "") {
    $("#gameSearchStatus").className =
      "game-search-status" + (type ? " is-" + type : "");

    $("#gameSearchStatus").textContent = message;
  }

  // ==========================================
  // 5. JSONP API
  // ==========================================

  function jsonp(url) {
    return new Promise((resolve, reject) => {

      const callbackName =
        "__s10Game_" + Date.now() + "_" +
        Math.floor(Math.random() * 1e6);

      const script = document.createElement("script");

      const timer = setTimeout(() => {
        clean();
        reject(new Error("Game API timed out. Please refresh."));
      }, 20000);

      function clean() {
        clearTimeout(timer);

        try {
          delete window[callbackName];
        } catch (_) {
          window[callbackName] = undefined;
        }

        script.remove();
      }

      window[callbackName] = data => {
        clean();
        resolve(data);
      };

      script.onerror = () => {
        clean();
        reject(new Error("Could not connect to Game Search API."));
      };

      script.src =
        url +
        (url.includes("?") ? "&" : "?") +
        "action=games&callback=" +
        encodeURIComponent(callbackName) +
        "&_=" + Date.now();

      document.head.appendChild(script);
    });
  }

  // ==========================================
  // 6. NORMALIZE GAME STATUS
  // ==========================================

  function normalizeStatus(status) {
    const value = String(status || "").trim().toLowerCase();

    if (value === "active") return "Active";
    if (value === "inactive") return "Inactive";

    return "";
  }

  // ==========================================
  // 7. PROVIDER DROPDOWN
  // ==========================================

  function updateProviders() {

    const providers = [
      ...new Set(
        state.games
          .filter(game => {

            if (
    state.category !== "ALL" &&
    game.platform !== state.category
) return false;

            const gameStatus = normalizeStatus(game.status);

            if (
              state.status !== "ALL" &&
              gameStatus !== state.status
            ) {
              return false;
            }

            return Boolean(game.provider);

          })
          .map(game => game.provider)
      )
    ].sort((a, b) => a.localeCompare(b));

    const select = $("#gameProviderSelect");

    select.innerHTML =
      '<option value="ALL">All Providers</option>' +
      providers.map(provider =>
        `<option value="${esc(provider)}">${esc(provider)}</option>`
      ).join("");

    if (providers.includes(state.provider)) {
      select.value = state.provider;
    } else {
      state.provider = "ALL";
      select.value = "ALL";
    }
  }

  // ==========================================
  // 8. PLATFORM ICON
  // ==========================================

  function iconFor(platform) {
    return ({
      "হট": "✦",
      "স্লট": "🎰",
      "ক্র্যাশ": "↗",
      "ক্যাসিনো": "♠",
      "স্পোর্টস": "⚽",
      "আর্কেড": "🕹",
      "টেবিল": "🎲",
      "লটারি": "✧",
      "ফিশিং": "🐟"
    })[platform] || "✦";
  }

  // ==========================================
  // 9. RENDER GAMES
  // ==========================================

  function render() {

    // Platform button active state
    categoryButtons.forEach(button => {

      const active =
        button.dataset.category === state.category;

      button.classList.toggle("active", active);

      button.setAttribute(
        "aria-pressed",
        active ? "true" : "false"
      );
    });

    // Keep dropdown selection updated
    $("#gameStatusFilter").value = state.status;

    // Update provider options
    updateProviders();

    // Apply all filters together
    const games = state.games.filter(game => {

      // Platform filter
if (
  state.category !== "ALL" &&
  game.platform !== state.category
) {
  return false;
}

      // Status filter
      const gameStatus = normalizeStatus(game.status);

      if (
        state.status !== "ALL" &&
        gameStatus !== state.status
      ) {
        return false;
      }

      // Provider filter
      if (
        state.provider !== "ALL" &&
        game.provider !== state.provider
      ) {
        return false;
      }

      // Search filter
      const searchText = (
        game.name + " " +
        game.provider + " " +
        game.platform
      ).toLowerCase();

      if (
        state.query &&
        !searchText.includes(state.query)
      ) {
        return false;
      }

      return true;
    });

    // Result count
    $("#gameResultCount").textContent = games.length;

    $("#gameResultMeta").textContent =
      `${state.category} · ${state.status.toUpperCase()} · ` +
      (state.provider === "ALL"
        ? "All Providers"
        : state.provider);

    // Game cards
    $("#gameResults").innerHTML = games.length
      ? games.map(game => {

          const status = normalizeStatus(game.status);
          const isActive = status === "Active";

          return `
            <article class="game-card">

              <div class="game-card-topline">

                <span class="game-provider-badge">
                  ${esc(game.provider)}
                </span>

                <span
                  class="game-active-dot ${isActive ? "" : "is-inactive"}"
                  title="${esc(status)}"
                ></span>

              </div>

              <div class="game-card-icon" aria-hidden="true">
                ${iconFor(game.platform)}
              </div>

              <h3>${esc(game.name)}</h3>

              <div class="game-card-footer">

                <span>${esc(game.platform)}</span>

                <span class="game-card-status ${isActive ? "is-active" : "is-inactive"}">
                  ${esc(status.toUpperCase())}
                </span>

              </div>

            </article>
          `;
        }).join("")
      : `
        <div class="game-empty-state">
          <div class="game-empty-icon">⌕</div>
          <strong>No games found</strong>
          <span>
            Try another category, status, provider, or search keyword.
          </span>
        </div>
      `;
  }

  // ==========================================
  // 10. LOAD GAMES FROM GOOGLE SHEETS
  // ==========================================

  async function loadGames() {

    const id = ++state.requestId;

    if (!GAME_API_URL || GAME_API_URL.includes("PASTE_YOUR")) {
      setStatus(
        "Please add your deployed Game Search Web App URL in js/game.js.",
        "error"
      );
      return;
    }

    const refresh = $("#gameRefreshBtn");

    refresh.disabled = true;
    refresh.classList.add("is-loading");
    refresh.textContent = "↻ Loading...";

    setStatus("Loading games from Google Sheets...", "loading");

    try {

      const data = await jsonp(GAME_API_URL);

      if (id !== state.requestId) return;

      if (!data || data.success !== true) {
        throw new Error(
          data?.message || "Unable to load games."
        );
      }

      state.games = Array.isArray(data.games)
        ? data.games.map(game => ({
            ...game,
            status: normalizeStatus(game.status)
          })).filter(game => game.status)
        : [];

      render();

      setStatus(
        `Successfully loaded ${state.games.length} games.`,
        "success"
      );

      $("#gameResultMeta").textContent =
        `${state.category} · Updated ` +
        (data.updatedAt
          ? new Date(data.updatedAt).toLocaleString()
          : "now");

    } catch (error) {

      if (id === state.requestId) {
        setStatus(
          error.message || "Game data loading failed.",
          "error"
        );
      }

    } finally {

      if (id === state.requestId) {

        refresh.disabled = false;
        refresh.classList.remove("is-loading");
        refresh.textContent = "↻ Refresh";

      }
    }
  }

  // ==========================================
  // 11. PLATFORM BUTTON EVENTS
  // ==========================================

  categoryButtons.forEach(button => {

    button.addEventListener("click", () => {

      state.category = button.dataset.category || "হট";
      state.provider = "ALL";

      render();
    });
  });

  // ==========================================
  // 12. STATUS DROPDOWN EVENT
  // ==========================================

  $("#gameStatusFilter").addEventListener("change", event => {

    state.status = event.target.value;
    state.provider = "ALL";

    render();
  });

  // ==========================================
  // 13. SEARCH INPUT EVENT
  // ==========================================

  $("#gameSearchInput").addEventListener("input", event => {

    state.query = event.target.value.trim().toLowerCase();

    render();
  });

  // ==========================================
  // 14. CLEAR SEARCH EVENT
  // ==========================================

  $("#gameSearchClear").addEventListener("click", () => {

    $("#gameSearchInput").value = "";

    state.query = "";

    render();

    $("#gameSearchInput").focus();
  });

  // ==========================================
  // 15. PROVIDER FILTER EVENT
  // ==========================================

  $("#gameProviderSelect").addEventListener("change", event => {

    state.provider = event.target.value;

    render();
  });

  // ==========================================
  // 16. REFRESH EVENT
  // ==========================================

  $("#gameRefreshBtn").addEventListener("click", loadGames);

  // ==========================================
  // 17. INITIALIZE GAME SEARCH
  // ==========================================

  if (
    !categoryButtons.some(
      button => button.dataset.category === state.category
    )
  ) {
    state.category =
      categoryButtons[0]?.dataset.category || "হট";
  }

  render();
  loadGames();

  // External refresh access
  window.ZENTRIX_GAME_SEARCH = {
    refresh: loadGames,
    getGames: () => state.games.slice()
  };

})();
