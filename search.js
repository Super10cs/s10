/************************************************************
 * SUPER10 ZENTRIX
 * LIVE SEARCH FRONTEND — UPDATED SEARCH HISTORY VERSION
 *
 * FEATURES:
 * - New search appears at TOP
 * - Same keyword updates existing card
 * - Previous searches remain below
 * - CLEAR ALL + Individual Remove
 * - Auto refresh every 10 seconds
 * - Individual COPY PICTURE
 * - Individual SAVE / EDIT per search card
 * - Independent drafts for every card
 * - Persistent browser history using localStorage
 * - Search queue while another request is running
 * - Enter key search
 * - Backend Search Time / Total Loading Time / Total Results
 * - Status CS dropdown (duplicates preserved)
 * - Saves Q:T to Google Sheets
 * - Backup records are READ ONLY
 * - UPDATE column hidden only during picture capture
 ************************************************************/

(function () {
  "use strict";

  // ==================================================
  // CONFIGURATION
  // ==================================================

 const SEARCH_API_URL =
  "https://script.google.com/macros/s/AKfycbw9OiIDP1Hd8GbCwNJ4qKtNKLl9PxE1tm5ocmgATmsmiQxOGynh0rt_UZB4JFnJS8vA/exec";

  const SEARCH_ROOT_ID = "live-search";
  const HISTORY_STORAGE_KEY =
    "SUPER10_ZENTRIX_LIVE_SEARCH_HISTORY_V1";

  const MAX_HISTORY_ITEMS = 30;
  const MAX_COPY_ROWS = 500;
  const AUTO_REFRESH_INTERVAL = 10000;
  const REQUEST_TIMEOUT = 60000;
  // ==================================================
  // CUSTOMER VIDEO MESSAGE TEMPLATE
  // ==================================================

  const CUSTOMER_VIDEO_MESSAGE_TEMPLATE = `প্রিয় গ্রাহক,
আমরা আন্তরিকভাবে দুঃখিত 💔
আপনার জমা দেওয়া স্লিপ অনুযায়ী আমাদের পেমেন্ট টিম [REFERENCE] ট্রানজেকশন খুঁজে পায়নি। আপনার ডিপোজিট ট্রানজেক্শন পুনরায় যাচাই করার জন্য একটি ভিডিও প্রয়োজন। অনুগ্রহ করে নিচের নিয়মে ভিডিওটি তৈরি করুন।

📹 ভিডিও করার নিয়ম:
1️⃣ দুটি মোবাইল ফোন নিন। একটি দিয়ে ভিডিও করবেন, অন্যটিতে Wallet App (bKash/Nagad/Rocket) খুলবেন।
2️⃣ (bKash/Nagad/Rocket) ওয়ালেট এপপ্স -এ লগইন করা থেকে শুরু করে ট্রানজেকশন হিস্টোরি -তে যান।
3️⃣ অন্য ফোনে আমাদের দেওয়া ভিডিও রেকর্ডিং লিংক খুলে Start চাপুন এবং ক্যামেরা ও মাইক্রোফোন Allow করুন।
4️⃣ স্ক্রিনে দেখানো কোড -টি মুখে জোরে জোরে বলুন।
5️⃣ ওয়ালেট -এর ট্রানজেকশন হিস্টোরি থেকে আপনার ডিপোজিট ট্রানজেকশন টি খুঁজে বের করে কমপক্ষে ৫ সেকেন্ড স্পষ্টভাবে দেখান।
6️⃣ ভিডিওটি Submit করুন।

🔗 ভিডিও করার লিংক: [CUSTOMER VIDEO LINK]

⚠️ মনে রাখবেন: ভিডিওতে ট্রানজেকশন আইডি ও টাকার পরিমান স্পষ্টভাবে দেখা যেতে হবে। ধন্যবাদ, স্যার। 🙏`;
  // ==================================================
  // STATUS CS OPTIONS — DUPLICATES PRESERVED
  // ==================================================

  const STATUS_CS_OPTIONS = [
    "Help to update PG Status",
    "Please help to process ASAP",
    "Already provided video on TG",
    "Provided player personal number on TG",
    "Already provided another slip on TG",
    "Already provided another number on TG",
    "Already provided Number, Date & Time on TG",
    "Cash out number kindly update",
    "Cash out number is wrong, kindly process Refund",
    "Player already raised again. Please help to check once",
    "Informed player by call",
    "Provide player's number to call",
    "We called to player but didn't respond",
    "We called to player but didn't respond ",
    "1st time informed by call",
    "Waiting for players' response",
    "Already deposit slip provided",
    "Checking with player, please wait",
    "Refund number already provided on TG",
    "Have any update team",
    "Please process refund",
    "Have any update team",
    "approved by system",
    "Player offline now",
    "Unavailable   ( 1 time follow up)",
    "It's Mobile Recharge slip",
    "Cash-Out Number is wrong-Kindly refund",
    "Help to update PG Status",
    "Unavailable (1st follow-up)",
    "Player is ffine now",
    "Please process refund —approved by system",
    "Any update from the team?",
    "Deposit slip already provided",
    "Waiting for player's response",
    "We called the player — 1st follow-up, no response",
    "We called the player but they did not respond",
    "Please provide player's number to cal"
  ];

  // ==================================================
  // STATE
  // ==================================================

  let historyItems = [];

  let searchBusy = false;
  let saveBusy = false;
  let copyBusy = false;

  let jsonpCounter = 0;
  let autoRefreshTimer = null;
  let autoRefreshRunning = false;

  let pendingManualKeyword = "";
  let manualSearchQueued = false;

  let activeSearchGeneration = 0;

  // ==================================================
  // HELPERS
  // ==================================================

  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function getRoot() {
    return document.getElementById(SEARCH_ROOT_ID);
  }

  function getSearchInput() {
    return document.getElementById("live-search-input");
  }

  function makeId() {
    return "search_" + Date.now() + "_" +
      Math.random().toString(36).slice(2, 9);
  }

  function formatDate(value) {
    try {
      return new Date(value).toLocaleString();
    } catch (error) {
      return "";
    }
  }

  function setSearchMessage(message, type) {
    const box = document.getElementById("live-search-message");
    if (!box) return;

    box.className = "live-search-message " + (type || "");
    box.textContent = message || "";
  }

  function waitForBrowserRender() {
    return new Promise(function (resolve) {
      requestAnimationFrame(function () {
        requestAnimationFrame(resolve);
      });
    });
  }

  function getDraftKey(ref) {
    return [
      ref.brand || "",
      ref.sourceSheet || "",
      ref.sourceRow || ""
    ].join("|");
  }

  function getHistoryItem(id) {
    return historyItems.find(function (item) {
      return item.id === id;
    });
  }

  function isReadOnlyRef(ref) {
    if (!ref) return true;

    const brand = String(ref.brand || "").trim().toUpperCase();

    return (
      ref.readOnly === true ||
      brand.indexOf("BACKUP") === 0 ||
      !ref.sourceSheet ||
      !ref.sourceRow
    );
  }

  function getElementByData(selector, value) {
  const elements = document.querySelectorAll(selector);

  for (let i = 0; i < elements.length; i++) {
    const element = elements[i];

    if (
      element.dataset.historyId === String(value) ||
      element.dataset.captureHistory === String(value)
    ) {
      return element;
    }
  }

  return null;
}

  function getNumber(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  // ==================================================
  // LOCAL STORAGE
  // ==================================================

  function saveHistoryToStorage() {
    try {
      localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(historyItems.slice(0, MAX_HISTORY_ITEMS))
      );
    } catch (error) {
      console.warn("Could not save search history:", error);
    }
  }

  function loadHistoryFromStorage() {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!saved) return;

      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return;

      historyItems = parsed
        .filter(function (item) {
          return item && item.id && Array.isArray(item.results);
        })
        .slice(0, MAX_HISTORY_ITEMS);

      historyItems.forEach(function (item) {
        if (!Array.isArray(item.headers)) item.headers = [];
        if (!Array.isArray(item.sourceRefs)) item.sourceRefs = [];

        if (!item.drafts || typeof item.drafts !== "object") {
          item.drafts = {};
        }

        if (!item.keyword) item.keyword = "";
        if (!item.createdAt) item.createdAt = Date.now();
        if (!item.lastUpdatedAt) {
          item.lastUpdatedAt = item.createdAt;
        }
      });
    } catch (error) {
      console.warn("Could not restore search history:", error);
      historyItems = [];
    }
  }

  // ==================================================
  // HISTORY COUNT
  // ==================================================

  function updateHistoryCount() {
    const count = document.getElementById(
      "live-search-history-count"
    );

    if (!count) return;

    count.textContent =
      historyItems.length +
      " SEARCH" +
      (historyItems.length === 1 ? "" : "ES");
  }

  // ==================================================
  // SEARCH PERFORMANCE
  // ==================================================

  function renderSearchTiming(item) {
    const area = document.getElementById("live-search-timing");
    if (!area) return;

    if (!item) {
      area.innerHTML = "";
      return;
    }

    const backendValue =
      item.backendTime == null
        ? "N/A"
        : getNumber(item.backendTime, 0).toLocaleString() + " ms";

    const totalValue =
      item.loadingTime == null
        ? "N/A"
        : getNumber(item.loadingTime, 0).toFixed(2) + " sec";

    const resultsValue =
      getNumber(item.total, 0).toLocaleString();

    area.innerHTML = `
          `;
  }

  // ==================================================
  // LOADING STATE
  // ==================================================

  function setLoading(loading) {
    searchBusy = Boolean(loading);

    const button = document.getElementById("live-search-button");
    if (!button) return;

    button.disabled = Boolean(loading);

    button.innerHTML = loading
      ? '<i class="fa-solid fa-spinner fa-spin"></i> SEARCHING...'
      : '<i class="fa-solid fa-magnifying-glass"></i> SEARCH';
  }

  // ==================================================
  // JSONP REQUEST
  // ==================================================

  function jsonpRequest(action, parameters, timeoutMessage) {
    return new Promise(function (resolve, reject) {
      const callbackName =
        "__zentrix_" + action + "_" +
        (++jsonpCounter) + "_" + Date.now();

      const script = document.createElement("script");
      let finished = false;

      const timeout = setTimeout(function () {
        finish(new Error(timeoutMessage || "Request timed out."));
      }, REQUEST_TIMEOUT);

      function cleanup() {
        clearTimeout(timeout);

        try {
          delete window[callbackName];
        } catch (error) {
          window[callbackName] = undefined;
        }

        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      }

      function finish(error, data) {
        if (finished) return;

        finished = true;
        cleanup();

        if (error) reject(error);
        else resolve(data);
      }

      window[callbackName] = function (data) {
        finish(null, data);
      };

      script.onerror = function () {
        finish(new Error("Could not connect to LIVE SEARCH API."));
      };

      let url;

      try {
        url = new URL(SEARCH_API_URL);
      } catch (error) {
        finish(new Error("Invalid LIVE SEARCH API URL."));
        return;
      }

      url.searchParams.set("action", action);
      url.searchParams.set("callback", callbackName);
      url.searchParams.set("_", Date.now());

      Object.keys(parameters || {}).forEach(function (key) {
        const value = parameters[key];

        url.searchParams.set(
          key,
          typeof value === "string" ? value : JSON.stringify(value)
        );
      });

      script.src = url.toString();
      document.body.appendChild(script);
    });
  }

  function jsonpSearch(keyword) {
    return jsonpRequest(
      "search",
      { q: keyword },
      "Search request timed out. Try again."
    );
  }

  function jsonpUpdate(payload) {
    return jsonpRequest(
      "update",
      { payload: JSON.stringify(payload) },
      "Save request timed out. Please check again."
    );
  }

  // ==================================================
  // HISTORY ITEM CREATE / UPDATE
  // ==================================================

  function createHistoryItem(keyword, response, loadingTime) {
    const rows = Array.isArray(response.rows) ? response.rows : [];

    return {
      id: makeId(),
      keyword: keyword,
      results: rows,
      sourceRefs: Array.isArray(response.sourceRefs)
        ? response.sourceRefs
        : [],
      headers: Array.isArray(response.headers)
        ? response.headers
        : [],
      drafts: {},
      total: getNumber(response.total, rows.length),
      backendTime:
        response.executionTimeMs != null
          ? getNumber(response.executionTimeMs, null)
          : null,
      loadingTime: getNumber(loadingTime, 0),
      truncated: Boolean(response.truncated),
      returned: getNumber(response.returned, rows.length),
      createdAt: Date.now(),
      lastUpdatedAt: Date.now()
    };
  }

  function updateHistoryItem(item, response, loadingTime) {
    if (!item) return;

    const rows = Array.isArray(response.rows) ? response.rows : [];

    item.results = rows;

    item.sourceRefs = Array.isArray(response.sourceRefs)
      ? response.sourceRefs
      : [];

    item.headers = Array.isArray(response.headers)
      ? response.headers
      : item.headers;

    item.total = getNumber(response.total, rows.length);

    item.backendTime =
      response.executionTimeMs != null
        ? getNumber(response.executionTimeMs, null)
        : null;

    item.loadingTime = getNumber(loadingTime, 0);
    item.truncated = Boolean(response.truncated);
    item.returned = getNumber(response.returned, rows.length);
    item.lastUpdatedAt = Date.now();
  }

  // ==================================================
  // QUEUED MANUAL SEARCH
  // ==================================================

  function queueManualSearch(keyword) {
    pendingManualKeyword = keyword;
    manualSearchQueued = true;

    setSearchMessage(
      "New search queued. Please wait for current operation...",
      "loading"
    );
  }

  function runQueuedSearchIfReady() {
    if (
      !manualSearchQueued ||
      !pendingManualKeyword ||
      searchBusy ||
      saveBusy ||
      copyBusy
    ) {
      return;
    }

    const nextKeyword = pendingManualKeyword;

    pendingManualKeyword = "";
    manualSearchQueued = false;

    const input = getSearchInput();
    if (input) input.value = nextKeyword;

    setTimeout(function () {
      runLiveSearch(false, nextKeyword);
    }, 0);
  }

  // ==================================================
  // RUN LIVE SEARCH
  // ==================================================

  async function runLiveSearch(
    silent,
    requestedKeyword,
    targetHistoryItem
  ) {
    silent = Boolean(silent);

    const input = getSearchInput();

    const keyword = String(
      requestedKeyword || (input ? input.value : "")
    ).trim();

    if (!keyword) {
      if (!silent) {
        setSearchMessage("Enter a search word first.", "error");
        if (input) input.focus();
      }
      return;
    }

    if (searchBusy || copyBusy || saveBusy) {
      if (!silent) queueManualSearch(keyword);
      return;
    }

    const generation = activeSearchGeneration;
    const startedAt = performance.now();

    const refreshTarget = silent
      ? (targetHistoryItem || historyItems[0])
      : null;

    if (silent && !refreshTarget) return;

    setLoading(true);

    if (!silent) {
      setSearchMessage(
        "Searching all Brand Sheets and Backup records...",
        "loading"
      );
    }

    try {
      const response = await jsonpSearch(keyword);

      if (!response || !response.success) {
        throw new Error(
          response && response.message
            ? response.message
            : "Search failed. Check your Apps Script API deployment."
        );
      }

      const loadingTime =
        (performance.now() - startedAt) / 1000;

      if (generation !== activeSearchGeneration) return;

      let updatedItem = null;

      if (silent) {
        const currentTarget = getHistoryItem(refreshTarget.id);

        if (!currentTarget) return;

        updateHistoryItem(
          currentTarget,
          response,
          loadingTime
        );

        updatedItem = currentTarget;
      } else {
        const existingIndex = historyItems.findIndex(function (item) {
          return String(item.keyword).trim().toLowerCase() ===
            keyword.toLowerCase();
        });

        if (existingIndex !== -1) {
          updatedItem = historyItems[existingIndex];

          updateHistoryItem(
            updatedItem,
            response,
            loadingTime
          );

          historyItems.splice(existingIndex, 1);
          historyItems.unshift(updatedItem);
        } else {
          updatedItem = createHistoryItem(
            keyword,
            response,
            loadingTime
          );

          historyItems.unshift(updatedItem);
        }

        historyItems = historyItems.slice(0, MAX_HISTORY_ITEMS);
      }

      saveHistoryToStorage();
      renderSearchHistory();

      if (historyItems.length) {
        renderSearchTiming(historyItems[0]);
      }

      startAutoRefresh();

      if (!silent) {
        const total = getNumber(
          response.total,
          Array.isArray(response.rows) ? response.rows.length : 0
        );

        let message;

        if (response.truncated) {
          message =
            "Found " + total +
            " matching rows. Showing first " +
            getNumber(response.returned, 0) + " results.";
        } else if (total > 0) {
          message = "Search completed successfully.";
        } else {
          message = "No matching records found.";
        }

        setSearchMessage(
          message +
          " Backend: " +
          (response.executionTimeMs == null
            ? "N/A"
            : response.executionTimeMs + " ms") +
          " | Total: " + loadingTime.toFixed(2) + " sec",
          total ? "success" : "warning"
        );
      }
    } catch (error) {
      if (!silent) {
        setSearchMessage(
          error.message || "Search failed.",
          "error"
        );
      } else {
        setSearchMessage(
          "Auto refresh failed. Previous results are still displayed.",
          "warning"
        );
      }
    } finally {
      setLoading(false);
      runQueuedSearchIfReady();
    }
  }

  // ==================================================
  // AUTO REFRESH ALL HISTORY CARDS
  // ==================================================

  async function refreshAllHistoryCards() {
    if (autoRefreshRunning) return;
    if (document.visibilityState !== "visible") return;
    if (searchBusy || copyBusy || saveBusy) return;
    if (manualSearchQueued || !historyItems.length) return;

    autoRefreshRunning = true;

    try {
      const targets = historyItems.slice();

      for (const target of targets) {
        if (document.visibilityState !== "visible") break;
        if (searchBusy || copyBusy || saveBusy) break;
        if (manualSearchQueued) break;

        const currentItem = getHistoryItem(target.id);

        if (!currentItem || !currentItem.keyword) continue;

        await runLiveSearch(
          true,
          currentItem.keyword,
          currentItem
        );

        if (manualSearchQueued) break;
      }
    } finally {
      autoRefreshRunning = false;
    }
  }

  function startAutoRefresh() {
    if (autoRefreshTimer) return;

    autoRefreshTimer = setInterval(function () {
      refreshAllHistoryCards();
    }, AUTO_REFRESH_INTERVAL);
  }

  function stopAutoRefresh() {
    if (!autoRefreshTimer) return;

    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }

  // ==================================================
  // STATUS ROW COLOR
  // ==================================================

  function getRowColorClass(row) {
    const pgStatus = String(row[7] || "")
      .trim()
      .toLowerCase();

    const paymentStatus = String(row[21] || "")
      .trim()
      .toLowerCase();

    const paymentBlueStatuses = [
      "pyt-mark as success",
      "pyt-auto success",
      "pyt-make up success"
    ];

    const paymentGreenStatuses = [
      "approved by system",
      "manually credited",
      "order approved"
    ];

    if (paymentBlueStatuses.includes(paymentStatus)) {
      return "ls-row-payment-blue";
    }

    if (paymentGreenStatuses.includes(paymentStatus)) {
      return "ls-row-payment-green";
    }

    if (pgStatus === "cs-refund") {
      return "ls-row-pg-refund";
    }

    if (pgStatus === "cs-refund success") {
      return "ls-row-pg-refund-success";
    }

    if (pgStatus === "cs-provide video") {
      return "ls-row-pg-provide-video";
    }

    if (pgStatus === "pg-processing") {
      return "ls-row-pg-processing";
    }

    return "";
  }

  // ==================================================
  // RENDER EDITABLE CELL
  // ==================================================

  function renderEditCell(item, row, rowIndex, ref, field) {
    const draftKey = getDraftKey(ref);
    const draft = item.drafts[draftKey] || {};
    const readOnly = isReadOnlyRef(ref);

    const value = Object.prototype.hasOwnProperty.call(
      draft,
      field.key
    )
      ? draft[field.key]
      : (row[field.index] == null ? "" : row[field.index]);

    const disabled = readOnly ? "disabled" : "";

    if (field.key === "statusCS") {
      let selectedAssigned = false;

      let optionsHTML = `
        <option value="" ${value === "" ? "selected" : ""}>
          -- Select Status CS --
        </option>
      `;

      STATUS_CS_OPTIONS.forEach(function (option) {
        const selected =
          !selectedAssigned && option === value;

        if (selected) selectedAssigned = true;

        optionsHTML += `
          <option value="${escapeHTML(option)}"
            ${selected ? "selected" : ""}>
            ${escapeHTML(option)}
          </option>
        `;
      });

      if (value && !selectedAssigned) {
        optionsHTML =
          `<option value="${escapeHTML(value)}" selected>` +
          `${escapeHTML(value)}</option>` +
          optionsHTML;
      }

      return `
        <td class="live-search-edit-cell" data-label="${escapeHTML(field.label)}">
          <select
            class="live-search-edit-select"
            data-history-id="${escapeHTML(item.id)}"
            data-row-index="${rowIndex}"
            data-field="statusCS"
            aria-label="Status CS"
            ${disabled}>
            ${optionsHTML}
          </select>
        </td>
      `;
    }

    return `
      <td class="live-search-edit-cell" data-label="${escapeHTML(field.label)}">
        <input
          type="text"
          class="live-search-edit-input"
          data-history-id="${escapeHTML(item.id)}"
          data-row-index="${rowIndex}"
          data-field="${field.key}"
          aria-label="${field.label}"
          value="${escapeHTML(value)}"
          ${disabled}>
      </td>
    `;
  }

  // ==================================================
  // RENDER ONE HISTORY CARD
  // ==================================================

  function renderOneHistoryCard(item) {
    const results = item.results || [];
    const headers = item.headers || [];
    const refs = item.sourceRefs || [];

    const editFields = [
      { index: 15, key: "picCS", label: "PIC CS" },
      { index: 16, key: "statusCS", label: "Status CS" },
      { index: 17, key: "customerCo", label: "Customer Co" },
      { index: 18, key: "uid", label: "UID" }
    ];

    let html = `
      <div class="live-search-result-card"
        data-history-id="${escapeHTML(item.id)}">

        <div class="live-search-result-toolbar">

          <div class="live-search-result-info">
            <p>
              Search Word:
              <strong>${escapeHTML(item.keyword)}</strong>
            </p>

            <div class="live-search-history-meta">
              <span>
                <i class="fa-regular fa-clock"></i>
                ${escapeHTML(formatDate(item.createdAt))}
              </span>

              <span class="live-search-history-updated">
                Updated: ${escapeHTML(formatDate(item.lastUpdatedAt))}
              </span>
            </div>
          </div>

          <div class="live-search-result-actions">

            <button type="button"
              class="live-search-copy-picture"
              data-copy-history="${escapeHTML(item.id)}">
              <i class="fa-solid fa-camera"></i>
              COPY PICTURE
            </button>



            <button type="button"
              class="live-search-remove-button"
              data-remove-history="${escapeHTML(item.id)}"
              title="Remove this search">
              <i class="fa-solid fa-xmark"></i>
            </button>

          </div>
        </div>

        <div class="live-search-table-viewport">

          <div class="live-search-capture"
            data-capture-history="${escapeHTML(item.id)}">


    `;

    if (!results.length) {
      html += `
        <div class="live-search-empty">
          <i class="fa-solid fa-folder-open"></i>
          <h3>No Records Found</h3>
          <p>No matching records for this search.</p>
        </div>
      `;
    } else {
      html += `
        <table class="live-search-table">
          <thead>
            <tr>
      `;

      headers.forEach(function (header) {
        html += `<th>${escapeHTML(header)}</th>`;
      });

      html += `
                            <th class="live-search-update-column">ACTION</th>
            </tr>
          </thead>
          <tbody>
      `;

      results.forEach(function (row, rowIndex) {
        row = Array.isArray(row) ? row : [];

        const ref = refs[rowIndex] || {};
        const readOnly = isReadOnlyRef(ref);
        const rowColorClass = getRowColorClass(row);

        const pgStatus = String(row[7] || "").trim();

        const isProvideVideo =
          pgStatus === "CS-Provide Video";

        const customerLink = String(
          ref.customerLink || ""
        ).trim();

        html += `<tr class="${rowColorClass}">`;

        headers.forEach(function (header, colIndex) {
          const field = editFields.find(function (f) {
            return f.index === colIndex;
          });

          if (!field) {
            html += `<td data-label="${escapeHTML(header)}">${escapeHTML(row[colIndex])}</td>`;
            return;
          }

          html += renderEditCell(
            item,
            row,
            rowIndex,
            ref,
            field
          );
        });

        html += `
          <td class="live-search-save-cell live-search-update-column" data-label="ACTION">

            ${
              isProvideVideo
                ? `
                  <button type="button"
                    class="live-search-copy-text-link"
                    data-copy-customer-message="${escapeHTML(item.id)}"
                    data-copy-customer-row="${rowIndex}"
                    ${customerLink ? "" : "disabled"}
                    title="${customerLink ? "Copy customer video message and link" : "Customer Video Link is missing from AJ"}">

                    <i class="fa-solid fa-link"></i>
                    COPY TEXT/LINK
                  </button>
                `
                : ""
            }

            <button type="button"
              class="live-search-save-button"
              data-save-history="${escapeHTML(item.id)}"
              data-save-row="${rowIndex}"
              ${readOnly ? "disabled" : ""}>
              <i class="fa-solid fa-floppy-disk"></i>
              SAVE
            </button>

          </td>
        </tr>
        `;
      });

      html += `
          </tbody>
        </table>
      `;
    }

    html += `


          </div>
        </div>
      </div>
    `;

    return html;
  }

  // ==================================================
  // RENDER ALL HISTORY
  // ==================================================

  function renderSearchHistory() {
    const area = document.getElementById("live-search-results");
    if (!area) return;

    let html = `
      <div class="live-search-history-heading">
        <div>
          <h3>
            <i class="fa-solid fa-clock-rotate-left"></i>
            SEARCH HISTORY
          </h3>
          <p>Your recent LIVE SEARCH records</p>
        </div>

        <span
          class="live-search-history-count"
          id="live-search-history-count">
          ${historyItems.length} SEARCH${historyItems.length === 1 ? "" : "ES"}
        </span>
      </div>
    `;

    if (!historyItems.length) {
      html += `
        <div class="live-search-empty">
          <i class="fa-solid fa-magnifying-glass"></i>
          <h3>LIVE Search</h3>
          <p>Enter a search word and click SEARCH.</p>
        </div>
      `;
    } else {
      historyItems.forEach(function (item) {
        html += renderOneHistoryCard(item);
      });
    }

    area.innerHTML = html;
    updateHistoryCount();
  }

  function renderSearchResults() {
    renderSearchHistory();
  }

  // ==================================================
  // REMOVE ONE HISTORY ITEM
  // ==================================================

  function removeHistoryItem(id) {
    const index = historyItems.findIndex(function (item) {
      return item.id === id;
    });

    if (index === -1) return;

    historyItems.splice(index, 1);

    saveHistoryToStorage();
    renderSearchHistory();

    if (historyItems.length) {
      renderSearchTiming(historyItems[0]);
    } else {
      renderSearchTiming(null);
    }

    setSearchMessage(
      "Selected search history removed.",
      "success"
    );
  }

  // ==================================================
  // CLEAR ALL HISTORY
  // ==================================================

  function clearAllHistory() {
    if (!historyItems.length) {
      setSearchMessage(
        "There is no search history to remove.",
        "warning"
      );
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to remove ALL search history?"
    );

    if (!confirmed) return;

    activeSearchGeneration++;

    historyItems = [];
    pendingManualKeyword = "";
    manualSearchQueued = false;

    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch (error) {
      console.warn("Could not clear local history:", error);
    }

    renderSearchHistory();
    renderSearchTiming(null);

    setSearchMessage(
      "All search history has been removed.",
      "success"
    );
  }

  // ==================================================
  // SAVE ONE ROW — CARD SPECIFIC
  // ==================================================

  async function saveLiveSearchRow(historyId, rowIndex, button) {
    if (saveBusy) {
      setSearchMessage(
        "Another update is running. Please wait.",
        "warning"
      );
      return;
    }

    const item = getHistoryItem(historyId);
    if (!item) return;

    const row = item.results[rowIndex];
    const ref = item.sourceRefs[rowIndex] || {};

    if (!row) {
      setSearchMessage("Record not found. Search again.", "error");
      return;
    }

    if (isReadOnlyRef(ref)) {
      setSearchMessage(
        "Backup records are READ ONLY. Update is not allowed.",
        "error"
      );
      return;
    }

    const draftKey = getDraftKey(ref);
    const draft = item.drafts[draftKey] || {};

    const transactionId = String(
      ref.transactionId || row[1] || ""
    ).trim();

    const reference = String(
      ref.reference || row[9] || ""
    ).trim();

    const payload = {
      brand: ref.brand,
      sourceSheet: ref.sourceSheet,
      sourceRow: ref.sourceRow,
      transactionId: transactionId,
      reference: reference,

      picCS: Object.prototype.hasOwnProperty.call(draft, "picCS")
        ? draft.picCS
        : (row[15] == null ? "" : row[15]),

      statusCS: Object.prototype.hasOwnProperty.call(draft, "statusCS")
        ? draft.statusCS
        : (row[16] == null ? "" : row[16]),

      customerCo: Object.prototype.hasOwnProperty.call(draft, "customerCo")
        ? draft.customerCo
        : (row[17] == null ? "" : row[17]),

      uid: Object.prototype.hasOwnProperty.call(draft, "uid")
        ? draft.uid
        : (row[18] == null ? "" : row[18])
    };

    if (!payload.transactionId && !payload.reference) {
      setSearchMessage(
        "Both Transaction ID and Reference are blank. Cannot safely update this record.",
        "error"
      );
      return;
    }

    saveBusy = true;

    const oldButtonHTML = button.innerHTML;

    button.disabled = true;
    button.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin"></i> SAVING...';

    setSearchMessage(
      "Verifying source record and saving Q:T...",
      "loading"
    );

    try {
      const response = await jsonpUpdate(payload);

      if (!response || !response.success) {
        throw new Error(
          response && response.message
            ? response.message
            : "Update failed."
        );
      }

      row[15] = payload.picCS;
      row[16] = payload.statusCS;
      row[17] = payload.customerCo;
      row[18] = payload.uid;

      ref.transactionId = payload.transactionId;
      ref.reference = payload.reference;

      delete item.drafts[draftKey];

      saveHistoryToStorage();
      renderSearchHistory();

      setSearchMessage(
        response.message || "Record updated successfully.",
        "success"
      );
    } catch (error) {
      setSearchMessage(
        error.message || "Save failed.",
        "error"
      );

      if (button.isConnected) {
        button.disabled = false;
        button.innerHTML = oldButtonHTML;
      }
    } finally {
      saveBusy = false;
      runQueuedSearchIfReady();
    }
  }

  // ==================================================
  // HTML2CANVAS
  // ==================================================

  function loadHtml2Canvas() {
    if (window.html2canvas) {
      return Promise.resolve(window.html2canvas);
    }

    if (window.__zentrixHtml2CanvasLoading) {
      return window.__zentrixHtml2CanvasLoading;
    }

    window.__zentrixHtml2CanvasLoading = new Promise(
      function (resolve, reject) {
        const script = document.createElement("script");

        script.src =
          "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";

        script.onload = function () {
          if (window.html2canvas) {
            resolve(window.html2canvas);
          } else {
            window.__zentrixHtml2CanvasLoading = null;
            reject(new Error("Image capture library unavailable."));
          }
        };

        script.onerror = function () {
          window.__zentrixHtml2CanvasLoading = null;
          reject(new Error("Could not load image capture library."));
        };

        document.head.appendChild(script);
      }
    );

    return window.__zentrixHtml2CanvasLoading;
  }


// ==================================================
// COPY CUSTOMER VIDEO MESSAGE
// BOLD TEXT + UNDERLINED CLICKABLE AJ LINK
// ==================================================

async function copyCustomerVideoMessage(historyId, rowIndex, button) {
if (copyBusy || saveBusy) {
  setSearchMessage(
    "Another copy or save operation is running. Please wait.",
    "warning"
  );
  return;
}

  const item = getHistoryItem(historyId);

  if (!item) {
    setSearchMessage("Search record not found.", "error");
    return;
  }

// এই History Card-এর নির্দিষ্ট Row ও Reference-এর Snapshot
const row = Array.isArray(item.results[rowIndex])
  ? item.results[rowIndex].slice()
  : null;

const ref = Object.assign(
  {},
  item.sourceRefs[rowIndex] || {}
);

  if (!row) {
    setSearchMessage("Customer record not found.", "error");
    return;
  }

  const pgStatus = String(row[7] || "").trim();

  if (pgStatus !== "CS-Provide Video") {
    setSearchMessage(
      "This action is only available for CS-Provide Video records.",
      "warning"
    );
    return;
  }
const reference = String(
  ref.reference || row[9] || ""
).trim();
  const customerLink = String(ref.customerLink || "").trim();

  if (!customerLink) {
    setSearchMessage(
      "Customer Video Link পাওয়া যায়নি। Backend থেকে AJ link পাঠানো হচ্ছে কি না যাচাই করো।",
      "error"
    );
    return;
  }

  // Validate URL
  let safeLink;

  try {
    safeLink = new URL(customerLink);

    if (
      safeLink.protocol !== "https:" &&
      safeLink.protocol !== "http:"
    ) {
      throw new Error("Invalid link protocol.");
    }
  } catch (error) {
    setSearchMessage("Customer Video Link is invalid.", "error");
    return;
  }

  const link = safeLink.href;

  // Plain text version
const message = CUSTOMER_VIDEO_MESSAGE_TEMPLATE
  .replace("[REFERENCE]", reference || "N/A")
  .replace("[CUSTOMER VIDEO LINK]", link);

  // Escape HTML safely
  const escape = (value) => {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  // HTML version
  let htmlMessage = escape(
  CUSTOMER_VIDEO_MESSAGE_TEMPLATE.replace(
    "[REFERENCE]",
    reference || "N/A"
  )
);

  // Clickable + Underlined + Bold URL
  htmlMessage = htmlMessage.replace(
    /\[CUSTOMER VIDEO LINK\]/g,
    '<a href="' + escape(link) + '" ' +
    'target="_blank" rel="noopener noreferrer" ' +
    'style="color:#0563C1;text-decoration:underline;font-weight:bold;">' +
    escape(link) +
    '</a>'
  );

  // Bold important headings and instructions
  const boldTexts = [
"প্রিয় গ্রাহক",
"আমরা আন্তরিকভাবে দুঃখিত 💔",
" খুঁজে পায়নি",
"একটি ভিডিও প্রয়োজন",
"নিচের নিয়মে ভিডিওটি",
    "📹 ভিডিও করার নিয়ম:",
    "🔗 ভিডিও করার লিংক:",
    "⚠️ মনে রাখবেন:",
    "1️⃣ দুটি মোবাইল ফোন নিন।",
    "2️⃣ (bKash/Nagad/Rocket) ","লগইন", "শুরু",   "হিস্টোরি -তে যান।",
    "3️⃣ অন্য ফোনে আমাদের দেওয়া ভিডিও রেকর্ডিং লিংক খুলে Start চাপুন এবং ক্যামেরা ও মাইক্রোফোন Allow করুন।",
    "4️⃣ স্ক্রিনে দেখানো কোড -টি মুখে জোরে জোরে বলুন।",
    "5️⃣ ওয়ালেট -এর ট্রানজেকশন হিস্টোরি থেকে আপনার ডিপোজিট ট্রানজেকশন টি খুঁজে বের করে কমপক্ষে ৫ সেকেন্ড স্পষ্টভাবে দেখান।",
    "6️⃣ ভিডিওটি Submit করুন।"
  ];

  boldTexts.forEach(text => {
    const escapedText = escape(text);

    htmlMessage = htmlMessage.replace(
      escapedText,
      "<strong>" + escapedText + "</strong>"
    );
  });

// Bold Reference Value
htmlMessage = htmlMessage.replace(
  escape(reference || "N/A"),
  "<strong>" + escape(reference || "N/A") + "</strong>"
);

  // Bold important warning sentence
  htmlMessage = htmlMessage.replace(
    "ভিডিওতে ট্রানজেকশন আইডি ও টাকার পরিমান স্পষ্টভাবে দেখা যেতে হবে।",
    "<strong>ভিডিওতে ট্রানজেকশন আইডি ও টাকার পরিমান স্পষ্টভাবে দেখা যেতে হবে।</strong>"
  );

  // Preserve line breaks
  htmlMessage = htmlMessage.replace(/\n/g, "<br>");

  // Complete HTML document
  const finalHTML = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
      </head>
      <body style="font-family:Arial,sans-serif;font-size:14px;line-height:1.7;">
        ${htmlMessage}
      </body>
    </html>
  `;

  copyBusy = true;

  const oldHTML = button.innerHTML;

  button.disabled = true;
  button.innerHTML =
    '<i class="fa-solid fa-spinner fa-spin"></i> COPYING...';

  try {
    if (
      navigator.clipboard &&
      window.isSecureContext &&
      window.ClipboardItem
    ) {
      const clipboardItem = new ClipboardItem({
        "text/plain": new Blob(
          [message],
          { type: "text/plain" }
        ),
        "text/html": new Blob(
          [finalHTML],
          { type: "text/html" }
        )
      });

      await navigator.clipboard.write([clipboardItem]);

    } else {
      // Fallback: Plain text copy
      const textarea = document.createElement("textarea");

      textarea.value = message;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      textarea.style.top = "0";

      document.body.appendChild(textarea);
      textarea.select();

      const copied = document.execCommand("copy");

      textarea.remove();

      if (!copied) {
        throw new Error("Clipboard copy is not supported.");
      }
    }

    setSearchMessage(
      "Customer message copied with bold formatting and clickable underlined video link.",
      "success"
    );

  } catch (error) {
    setSearchMessage(
      error.message || "Could not copy customer message.",
      "error"
    );

  } finally {
    copyBusy = false;

    if (button.isConnected) {
      button.disabled = false;
      button.innerHTML = oldHTML;
    }

    runQueuedSearchIfReady();
  }
}


  // ==================================================
  // COPY ONE CARD PICTURE
  // ==================================================

  async function copyHistoryPicture(historyId, button) {
    const item = getHistoryItem(historyId);

    if (!item || !item.results.length || copyBusy) return;

    if (item.results.length > MAX_COPY_ROWS) {
      setSearchMessage(
        "Too many rows to capture in one picture.",
        "warning"
      );
      return;
    }

    const root = getRoot();
    if (!root) return;

    const capture = getElementByData(
      "[data-capture-history]",
      historyId
    );

    if (!capture) return;

    copyBusy = true;

    const originalText = button.innerHTML;

    button.disabled = true;
    button.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin"></i> CREATING...';

    try {
      const html2canvas = await loadHtml2Canvas();

      capture.classList.add("copy-picture-mode");

      await waitForBrowserRender();

      const table = capture.querySelector("table");

      const fullWidth = Math.max(
        capture.scrollWidth,
        table ? table.scrollWidth : 0
      );

      const fullHeight = capture.scrollHeight;

      const canvas = await html2canvas(capture, {
        backgroundColor: "#edf1f6",
        scale: 2.5,
        useCORS: true,
        logging: false,
        width: fullWidth,
        height: fullHeight,
        windowWidth: fullWidth,
        windowHeight: fullHeight,
        scrollX: 0,
        scrollY: 0
      });

      const blob = await new Promise(function (resolve) {
        canvas.toBlob(resolve, "image/png");
      });

      if (!blob) {
        throw new Error("Could not create picture.");
      }

      if (
        navigator.clipboard &&
        window.ClipboardItem &&
        window.isSecureContext
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob })
        ]);

        setSearchMessage(
          "Search Result Picture copied successfully.",
          "success"
        );
      } else {
        const imageUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = imageUrl;
        link.download =
          "SUPER10-LIVE-SEARCH-" + Date.now() + ".png";

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(function () {
          URL.revokeObjectURL(imageUrl);
        }, 1000);

        setSearchMessage(
          "Picture downloaded. Clipboard image copy is not supported here.",
          "warning"
        );
      }
    } catch (error) {
      setSearchMessage(
        error.message || "Picture copy failed.",
        "error"
      );
    } finally {
      capture.classList.remove("copy-picture-mode");

      copyBusy = false;

      if (button.isConnected) {
        button.disabled = false;
        button.innerHTML = originalText;
      }

      runQueuedSearchIfReady();
    }
  }

  // ==================================================
  // DRAFT UPDATE
  // ==================================================

  function updateDraft(control) {
    const item = getHistoryItem(control.dataset.historyId);
    if (!item) return;

    const rowIndex = Number(control.dataset.rowIndex);
    const ref = item.sourceRefs[rowIndex] || {};

    if (isReadOnlyRef(ref)) return;

    const key = getDraftKey(ref);

    if (!item.drafts[key]) {
      item.drafts[key] = {};
    }

    item.drafts[key][control.dataset.field] = control.value;

    saveHistoryToStorage();
  }

  // ==================================================
  // EVENT DELEGATION
  // ==================================================

  function bindHistoryEvents() {
    const area = document.getElementById("live-search-results");
    if (!area) return;

    if (area.dataset.historyEventsBound === "true") return;

    area.dataset.historyEventsBound = "true";

    area.addEventListener("click", function (event) {
      const removeButton = event.target.closest(
        "[data-remove-history]"
      );

      if (removeButton) {
        event.preventDefault();

        removeHistoryItem(
          removeButton.dataset.removeHistory
        );
        return;
      }

      const copyButton = event.target.closest(
        "[data-copy-history]"
      );

      if (copyButton) {
        event.preventDefault();

        copyHistoryPicture(
          copyButton.dataset.copyHistory,
          copyButton
        );
        return;
      }
      const customerMessageButton = event.target.closest(
        "[data-copy-customer-message]"
      );

      if (customerMessageButton) {
        event.preventDefault();

        copyCustomerVideoMessage(
          customerMessageButton.dataset.copyCustomerMessage,
          Number(customerMessageButton.dataset.copyCustomerRow),
          customerMessageButton
        );

        return;
      }
      const saveButton = event.target.closest(
        "[data-save-history]"
      );

      if (saveButton) {
        event.preventDefault();

        saveLiveSearchRow(
          saveButton.dataset.saveHistory,
          Number(saveButton.dataset.saveRow),
          saveButton
        );
      }
    });

    area.addEventListener("input", function (event) {
      const control = event.target.closest(
        ".live-search-edit-input"
      );

      if (control) updateDraft(control);
    });

    area.addEventListener("change", function (event) {
      const control = event.target.closest(
        ".live-search-edit-select"
      );

      if (control) updateDraft(control);
    });
  }

  // ==================================================
  // INITIALIZE
  // ==================================================

  function initializeLiveSearch() {
    const root = getRoot();
    if (!root) return;

    if (root.dataset.searchInitialized === "true") return;

    root.dataset.searchInitialized = "true";

    root.innerHTML = `
      <div class="section-header">
        <div class="section-header-icon">
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>

        <div>
          <span class="eyebrow">LIVE MANAGEMENT</span>
          <h1>LIVE SEARCH</h1>
          <p>Search Live Transaction Records</p>
        </div>
      </div>

      <div class="live-search-panel">

        <div class="live-search-panel-heading">
          <div>
            <span class="live-search-eyebrow">
              TRANSACTION INVESTIGATION
            </span>

            <h2>
              <i class="fa-solid fa-database"></i>
              LIVE SEARCH
            </h2>

            <p>
              Search across Brand Sheets and Backup records
            </p>
          </div>
        </div>

        <div class="live-search-controls">

          <div class="live-search-input-wrap">
            <i class="fa-solid fa-magnifying-glass"></i>

            <input
              type="text"
              id="live-search-input"
              placeholder="Enter Reference ID, Transaction ID, Username, Agent Number..."
              autocomplete="off">
          </div>

          <button
            type="button"
            id="live-search-button"
            class="live-search-button">
            <i class="fa-solid fa-magnifying-glass"></i>
            SEARCH
          </button>

          <button
            type="button"
            id="live-search-clear-all"
            class="live-search-clear-all"
            title="Remove all search history">
            <i class="fa-solid fa-trash-can"></i>
            CLEAR ALL
          </button>

        </div>

        <div
          id="live-search-message"
          class="live-search-message"
          aria-live="polite">
        </div>

        <div
          id="live-search-timing"
          class="live-search-timing">
        </div>

        <div id="live-search-results"></div>

      </div>
    `;

    const searchButton = document.getElementById(
      "live-search-button"
    );

    const clearButton = document.getElementById(
      "live-search-clear-all"
    );

    const input = getSearchInput();

    searchButton.addEventListener("click", function () {
      runLiveSearch(false, input.value.trim());
    });

    clearButton.addEventListener("click", function () {
      clearAllHistory();
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        runLiveSearch(false, input.value.trim());
      }
    });

    loadHistoryFromStorage();
    renderSearchHistory();
    bindHistoryEvents();

    if (historyItems.length) {
      renderSearchTiming(historyItems[0]);
      startAutoRefresh();
    }

    updateHistoryCount();
  }

  // ==================================================
  // PAGE VISIBILITY
  // ==================================================

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && historyItems.length) {
      startAutoRefresh();
    }
  });

  // ==================================================
  // GLOBAL FUNCTIONS
  // ==================================================

  window.initializeLiveSearch = initializeLiveSearch;
  window.runLiveSearch = runLiveSearch;
  window.stopLiveSearchAutoRefresh = stopAutoRefresh;

  window.refreshLiveSearch = function () {
    if (historyItems.length) {
      runLiveSearch(
        true,
        historyItems[0].keyword,
        historyItems[0]
      );
    }
  };

  // ==================================================
  // AUTO INITIALIZE
  // ==================================================

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeLiveSearch
    );
  } else {
    initializeLiveSearch();
  }

})();