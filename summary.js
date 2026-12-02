
/*******************************************************
 * SUPER10 ZENTRIX
 * AGENT SUMMARY - FRONTEND
 *******************************************************/

(() => {
  "use strict";

  // Replace with your deployed Apps Script URL
  const SUMMARY_API_URL = "https://script.google.com/macros/s/AKfycbz9lQxVpiEDH1gNcSmVpVZiiB-r3BnCw7W_5WITBuO9IX4Q61chMU49ScanrBGw21ih/exec";

  let summaryData = [];
  let summaryBrands = [];
  let filteredData = [];

  const $ = id => document.getElementById(id);


  // =====================================
  // LOAD SUMMARY
  // =====================================

  function loadSummary() {

    const body = $("summary-table-body");

    if (!body) return;

    body.innerHTML = `
      <tr>
        <td colspan="16">Loading Summary...</td>
      </tr>
    `;

    const callbackName =
      "summaryCallback_" + Date.now();

    const script = document.createElement("script");

    const timeout = setTimeout(() => {
      cleanup();

      body.innerHTML = `
        <tr>
          <td colspan="16">
            Unable to load Summary. Please refresh.
          </td>
        </tr>
      `;
    }, 30000);

    function cleanup() {
      clearTimeout(timeout);
      delete window[callbackName];
      script.remove();
    }

    window[callbackName] = function(response) {

      cleanup();

      if (!response || !response.success) {
        body.innerHTML = `
          <tr>
            <td colspan="16">Summary loading failed.</td>
          </tr>
        `;
        return;
      }

      summaryData = response.data || [];
      summaryBrands = response.brands || [];

      renderSummary(response);

    };

    script.onerror = function() {
      cleanup();

      body.innerHTML = `
        <tr>
          <td colspan="16">API connection failed.</td>
        </tr>
      `;
    };

    script.src =
      SUMMARY_API_URL +
      "?action=summary" +
      "&callback=" + encodeURIComponent(callbackName) +
      "&_=" + Date.now();

    document.body.appendChild(script);

  }


  // =====================================
  // TABLE HEADER
  // =====================================

  function renderHeader() {

    const head = $("summary-table-head");

    const columns = [
      "Channel Name",
      "Agent Number",
      "Reference ID",
      "CS-PROVIDE VIDEO Total",
      ...summaryBrands
    ];

    head.innerHTML = `
      <tr>
        ${columns.map(title => `
          <th>${escapeHTML(title)}</th>
        `).join("")}
      </tr>
    `;

  }


  // =====================================
  // TABLE BODY
  // =====================================

  function renderSummary(response) {

    renderHeader();

    const count = $("summary-agent-count");

    if (count) {
      count.textContent =
        response.totalAgents + " Agents";
    }

    const updated = $("summary-updated");

    if (updated) {
      updated.textContent =
        "Last Updated: " +
        new Date(response.updatedAt).toLocaleString();
    }

    applySearch();

  }


  function renderRows(data) {

    const body = $("summary-table-body");
    const empty = $("summary-empty");

    $("summary-result-count").textContent =
      data.length + " Results";

    if (!data.length) {

      body.innerHTML = "";
      empty.hidden = false;

      return;
    }

    empty.hidden = true;

    body.innerHTML = data.map((agent, index) => {

      const brandCells = summaryBrands.map(brand => {

        const number =
          Number(agent.brands?.[brand] || 0);

        return `
          <td class="summary-count-cell">
            ${
              number > 0
                ? `
                  <button
                    type="button"
                    class="summary-count-btn"
                    data-agent="${index}"
                    data-brand="${escapeHTML(brand)}">
                    ${number}
                  </button>
                `
                : `<span class="summary-zero">0</span>`
            }
          </td>
        `;

      }).join("");

      return `
        <tr>

          <td class="summary-channel">
            ${escapeHTML(agent.channelName)}
          </td>

          <td class="summary-agent-number">
            ${escapeHTML(agent.agentNumber)}
          </td>

          <td class="summary-references">
            ${escapeHTML((agent.references || []).join(", "))}
          </td>

          <td class="summary-total">
            ${Number(agent.total || 0)}
          </td>

          ${brandCells}

        </tr>
      `;

    }).join("");

    // Brand count click events
    body.querySelectorAll(".summary-count-btn")
      .forEach(button => {

        button.addEventListener("click", function() {

          const rowIndex =
            Number(this.dataset.agent);

          const brand = this.dataset.brand;

          const agent = data[rowIndex];

          if (!agent) return;

          showReferencePopup(agent, brand);

        });

      });

  }


  // =====================================
  // SEARCH
  // Agent / Channel / Reference / Brand
  // =====================================

  function applySearch() {

    const input = $("summary-search-input");

    const query = String(input?.value || "")
      .trim()
      .toLowerCase();

    filteredData = summaryData.filter(agent => {

      if (!query) return true;

      const channel =
        String(agent.channelName || "").toLowerCase();

      const number =
        String(agent.agentNumber || "").toLowerCase();

      const references =
        (agent.references || [])
          .join(" ")
          .toLowerCase();

      const brandNames = summaryBrands
        .filter(brand => {
          return Number(agent.brands?.[brand] || 0) > 0;
        })
        .join(" ")
        .toLowerCase();

      return (
        channel.includes(query) ||
        number.includes(query) ||
        references.includes(query) ||
        brandNames.includes(query)
      );

    });

    // Keep highest-to-lowest order
    filteredData.sort((a, b) => b.total - a.total);

    renderRows(filteredData);

  }


  // =====================================
  // REFERENCE POPUP
  // Brand count only
  // =====================================

  function showReferencePopup(agent, brand) {

    const references =
      agent.brandReferences?.[brand] || [];

    $("summary-modal-brand").textContent = brand;

    $("summary-modal-channel").textContent =
      agent.channelName || "-";

    $("summary-modal-agent").textContent =
      agent.agentNumber || "-";

    $("summary-modal-total").textContent =
      references.length;

    const list = $("summary-reference-list");

    if (!references.length) {
      list.innerHTML = `
        <div class="summary-no-reference">
          No Reference Found
        </div>
      `;
    } else {

      list.innerHTML = references.map((reference, index) => `
        <div class="summary-reference-item">
          <span class="summary-reference-index">
            ${index + 1}
          </span>

          <span class="summary-reference-value">
            ${escapeHTML(reference)}
          </span>
        </div>
      `).join("");

    }

    $("summary-reference-modal").hidden = false;

    document.body.classList.add("summary-modal-open");

  }


  function closeReferencePopup() {

    $("summary-reference-modal").hidden = true;

    document.body.classList.remove("summary-modal-open");

  }


  // =====================================
  // DOWNLOAD CSV
  // Downloads currently filtered rows
  // =====================================

  function downloadCSV() {

    const headers = [
      "Channel Name",
      "Agent Number",
      "Reference ID",
      "CS-PROVIDE VIDEO Total",
      ...summaryBrands
    ];

    const rows = filteredData.map(agent => {

      return [
        agent.channelName,
        agent.agentNumber,
        (agent.references || []).join(", "),
        agent.total,
        ...summaryBrands.map(brand =>
          Number(agent.brands?.[brand] || 0)
        )
      ];

    });

    const csv = [
      headers,
      ...rows
    ].map(row => {

      return row.map(value => {

        const safe = String(value ?? "")
          .replace(/"/g, '""');

        return `"${safe}"`;

      }).join(",");

    }).join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
      "SUPER10_AGENT_SUMMARY_" +
      new Date().toISOString().slice(0, 10) +
      ".csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

  }


  // =====================================
  // HTML ESCAPE
  // =====================================

  function escapeHTML(value) {

    return String(value ?? "").replace(
      /[&<>"']/g,
      char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]
    );

  }


  // =====================================
  // EVENTS
  // =====================================

  document.addEventListener("DOMContentLoaded", function() {

    $("summary-search-input")?.addEventListener(
      "input",
      applySearch
    );

    $("summary-search-clear")?.addEventListener(
      "click",
      function() {
        $("summary-search-input").value = "";
        applySearch();
      }
    );

    $("summary-csv-btn")?.addEventListener(
      "click",
      downloadCSV
    );

    $("summary-refresh-btn")?.addEventListener(
      "click",
      loadSummary
    );

    $("summary-modal-close")?.addEventListener(
      "click",
      closeReferencePopup
    );

    $("summary-modal-backdrop")?.addEventListener(
      "click",
      closeReferencePopup
    );

    document.addEventListener("keydown", function(event) {
      if (event.key === "Escape") {
        closeReferencePopup();
      }
    });

    loadSummary();

  });

})();
