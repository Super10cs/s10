
/************************************************************
 * SUPER10 ZENTRIX
 * SCHEDULE FRONTEND
 *
 * Features:
 * - Google Sheet Connection
 * - 6 Schedule Views
 * - Merged Staff Table
 * - Copy Table (MS Teams compatible 5 colors)
 * - Break Schedule: Copy Table + Telegram Picture
 * - Day / Night Break Column Order
 * - All Table Fonts Bold
 ************************************************************/

document.addEventListener("DOMContentLoaded", function () {

  const API_URL =
    "https://script.google.com/macros/s/AKfycbz9lQxVpiEDH1gNcSmVpVZiiB-r3BnCw7W_5WITBuO9IX4Q61chMU49ScanrBGw21ih/exec";

  const section = document.getElementById("schedule");
  if (!section) return;

  const dateInput = document.getElementById("scheduleDate");
  const tabs = document.getElementById("scheduleTabs");
  const content = document.getElementById("scheduleContent");
  const status = document.getElementById("scheduleStatus");

  if (!dateInput || !tabs || !content) {
    console.error("Schedule HTML elements missing.");
    return;
  }

  /* =========================================
     APPROVED MS TEAMS FONT COLORS
  ========================================= */

  const COLORS = {
    tl: "#2b9b62",
    groupB: "#cd5937",
    senior: "#1e53a3",
    groupA: "#bdcb4c",
    gold: "#fdc030"
  };

  /* =========================================
     TELEGRAM PICTURE COLORS
  ========================================= */

  const PICTURE_COLORS = {
    background: "#101b32",
    card: "#172641",
    header: "#24395c",
    gold: "#fdc030",
    white: "#ffffff",
    muted: "#c3d0e4",
    senior: "#4b8df8",
    groupA: "#bdcb4c",
    groupB: "#ff805e",
    tl: "#45c68b",
    border: "#405779"
  };

  const views = [
    { id: "dayStart", label: "Day Shift Start Up", shift: "DAY", icon: "☀️" },
    { id: "dayBreak", label: "Day Shift BreakSchedule", shift: "DAY", icon: "☕" },
    { id: "dayPassdown", label: "Day Shift Passdown", shift: "DAY", icon: "📋" },
    { id: "nightStart", label: "Night Shift Start Up", shift: "NIGHT", icon: "🌙" },
    { id: "nightBreak", label: "Night Shift BreakSchedule", shift: "NIGHT", icon: "☕" },
    { id: "nightPassdown", label: "Night Shift Passdown", shift: "NIGHT", icon: "📋" }
  ];

  let scheduleData = null;
  let activeView = "dayStart";
  let isLoading = false;

  /* =========================================
     HELPERS
  ========================================= */

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      }[char];
    });
  }

  function getTodayLocalDate() {
    const date = new Date();

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
  }

  function parseDate(value) {
    if (!value) return null;

    const parts = String(value).split("-");
    if (parts.length !== 3) return null;

    const date = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2])
    );

    return Number.isNaN(date.getTime()) ? null : date;
  }

  function formatDate(value) {
    const date = parseDate(value);
    if (!date) return String(value || "");

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function formatLongDate(value) {
    const date = parseDate(value);
    if (!date) return String(value || "");

    return date.toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  if (!dateInput.value) {
    dateInput.value = getTodayLocalDate();
  }

  function showStatus(message, type) {
    if (!status) return;

    status.className = "schedule-status";
    if (type) status.classList.add(type);

    status.textContent = message;
  }

  function getActiveView() {
    return views.find(view => view.id === activeView);
  }

  function normalizeGroup(value) {
    const text = String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[\s_-]/g, "");

    if (text.includes("groupa") || text === "a") return "groupA";
    if (text.includes("groupb") || text === "b") return "groupB";
    if (text.includes("senior") || text.includes("tg")) return "senior";
    if (text.includes("tl") || text.includes("teamleader")) return "tl";

    return text || "other";
  }

  function getGroupColor(group) {
    return COLORS[group] || COLORS.gold;
  }

  function getPictureGroupColor(group) {
    return PICTURE_COLORS[group] || PICTURE_COLORS.gold;
  }

  /* =========================================
     TABS
  ========================================= */

  function renderTabs() {
    tabs.innerHTML = views.map(view => `
      <button
        type="button"
        class="schedule-tab ${activeView === view.id ? "active" : ""}"
        data-view="${view.id}"
      >
        <span class="schedule-tab-icon">${view.icon}</span>
        <span>${escapeHTML(view.label)}</span>
      </button>
    `).join("");

    tabs.querySelectorAll(".schedule-tab").forEach(button => {
      button.addEventListener("click", function () {
        const viewId = button.dataset.view;
        if (!views.some(view => view.id === viewId)) return;

        activeView = viewId;
        renderTabs();
        renderActiveView();
      });
    });
  }

  /* =========================================
     LOADING / EMPTY
  ========================================= */

  function renderLoading() {
    content.innerHTML = `
      <div class="schedule-loading">
        <div class="schedule-spinner"></div>
        <p>Loading Schedule...</p>
      </div>
    `;
  }

  function renderEmpty(message) {
    content.innerHTML = `
      <div class="schedule-empty">
        <div class="schedule-empty-icon">📅</div>
        <h3>No Schedule Found</h3>
        <p>${escapeHTML(message)}</p>
      </div>
    `;
  }

  /* =========================================
     COPY TABLE
     MS TEAMS INLINE COLOR SUPPORT
  ========================================= */

  function getCopyRowColor(row) {
    if (row.classList.contains("tl")) return COLORS.tl;
    if (row.classList.contains("groupA")) return COLORS.groupA;
    if (row.classList.contains("groupB")) return COLORS.groupB;
    if (row.classList.contains("senior")) return COLORS.senior;

    if (row.classList.contains("staff-tl")) return COLORS.tl;
    if (row.classList.contains("staff-group-a")) return COLORS.groupA;
    if (row.classList.contains("staff-group-b")) return COLORS.groupB;
    if (row.classList.contains("staff-senior")) return COLORS.senior;

    return COLORS.gold;
  }

  function prepareTeamsTable(originalTable) {

    const clone = originalTable.cloneNode(true);

    clone.removeAttribute("id");

    clone.style.cssText = `
      border-collapse:collapse;
      width:100%;
      font-family:Arial,Helvetica,sans-serif;
      font-size:12px;
      font-weight:700;
      border:2px solid ${COLORS.gold};
    `;

    clone.querySelectorAll("th").forEach(function (cell) {
      cell.style.cssText = `
        background-color:#24345B;
        color:${COLORS.gold};
        font-family:Arial,Helvetica,sans-serif;
        font-weight:700;
        text-align:center;
        vertical-align:middle;
        padding:9px;
        border:1px solid ${COLORS.gold};
      `;
    });

    clone.querySelectorAll("td").forEach(function (cell) {
      cell.style.cssText = `
        background-color:#24345B;
        color:${COLORS.gold};
        font-family:Arial,Helvetica,sans-serif;
        font-weight:700;
        text-align:center;
        vertical-align:middle;
        padding:8px;
        border:1px solid #71809c;
      `;
    });

    clone.querySelectorAll("tr").forEach(function (row) {

      const rowColor = getCopyRowColor(row);

      /* Group headings */
      if (
        row.classList.contains("schedule-group-heading") ||
        row.classList.contains("break-group-row")
      ) {
        row.querySelectorAll("td").forEach(function (cell) {
          cell.style.cssText = `
            background-color:#344B7C;
            color:${COLORS.gold};
            font-family:Arial,Helvetica,sans-serif;
            font-weight:700;
            text-align:center;
            padding:10px;
            border:1px solid ${COLORS.gold};
          `;
        });

        return;
      }


      /* Break schedule staff rows */
      if (row.classList.contains("break-staff-row")) {

        let staffColor = COLORS.senior;

        if (row.classList.contains("groupA")) staffColor = COLORS.groupA;
        if (row.classList.contains("groupB")) staffColor = COLORS.groupB;
        if (row.classList.contains("tl")) staffColor = COLORS.tl;

        row.querySelectorAll("td").forEach(function (cell) {
          cell.style.cssText = `
            background-color:#24345B;
            color:${staffColor};
            font-family:Arial,Helvetica,sans-serif;
            font-weight:700;
            text-align:center;
            vertical-align:middle;
            padding:9px;
            border:1px solid #71809c;
          `;
        });

        return;
      }

      /* Main staff rows */
      if (row.classList.contains("schedule-staff-row")) {

        row.querySelectorAll("td").forEach(function (cell) {

          if (cell.classList.contains("schedule-task-cell")) {
            cell.style.color = COLORS.gold;
          } else {
            cell.style.color = rowColor;
          }

          cell.style.backgroundColor = "#24345B";
          cell.style.fontFamily = "Arial,Helvetica,sans-serif";
          cell.style.fontWeight = "700";
          cell.style.border = "1px solid #71809c";
          cell.style.padding = "8px";
          cell.style.textAlign = "center";
          cell.style.verticalAlign = "middle";
        });
      }
    });

    /* Break table title */
    clone.querySelectorAll(".break-schedule-title-row td").forEach(function (cell) {
      cell.style.cssText = `
        background-color:#24345B;
        color:${COLORS.gold};
        font-family:Arial,Helvetica,sans-serif;
        font-weight:700;
        font-size:15px;
        text-align:center;
        padding:12px;
        border:2px solid ${COLORS.gold};
      `;
    });

    /* Empty rows */
    clone.querySelectorAll(".empty-table-cell").forEach(function (cell) {
      cell.style.cssText = `
        background-color:#24345B;
        color:${COLORS.gold};
        font-weight:700;
        padding:10px;
        border:1px solid ${COLORS.gold};
      `;
    });

    return clone;
  }

  async function copyTable(table, button) {
    if (!table) return;

    const originalText = button.textContent;

    const plainText = Array.from(table.rows).map(row =>
      Array.from(row.cells).map(cell =>
        cell.innerText.trim().replace(/\s+/g, " ")
      ).join("\t")
    ).join("\n");

    const teamsTable = prepareTeamsTable(table);

    const html = `
      <html>
        <head>
          <meta charset="UTF-8">
        </head>
        <body>
          ${teamsTable.outerHTML}
        </body>
      </html>
    `;

    try {

      if (navigator.clipboard && window.ClipboardItem) {

        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], {
              type: "text/html"
            }),
            "text/plain": new Blob([plainText], {
              type: "text/plain"
            })
          })
        ]);

      } else {

        await navigator.clipboard.writeText(plainText);

      }

      button.textContent = "✓ Copied!";

    } catch (error) {

      console.error("Copy Table Error:", error);

      try {
        await navigator.clipboard.writeText(plainText);
        button.textContent = "✓ Copied!";
      } catch (fallbackError) {
        alert("Copy Table failed. Please allow clipboard permission.");
      }

    }

    setTimeout(() => {
      button.textContent = originalText;
    }, 1800);
  }

  function bindStaffCopyButton() {
    const button = document.getElementById("staffCopyTable");
    const table = document.getElementById("staffScheduleTable");

    if (!button || !table) return;

    button.addEventListener("click", function () {
      copyTable(table, button);
    });
  }

  /* =========================================
     STAFF TABLE ROW BUILDER
  ========================================= */

  function buildStaffRows(rows) {

    let html = "";
    const blocks = [];

    rows.forEach(row => {
      const group = normalizeGroup(row.groupId);
      let block = blocks[blocks.length - 1];

      if (!block || block.group !== group) {
        block = {
          group: group,
          rows: []
        };

        blocks.push(block);
      }

      block.rows.push(row);
    });

    blocks.forEach(block => {

      const group = block.group;
      const staffRows = block.rows;

      if (group === "groupA" || group === "groupB") {
        html += `
          <tr class="schedule-group-heading">
            <td colspan="6">
              ${group === "groupA" ? "Group-A" : "Group-B"}
            </td>
          </tr>
        `;
      }

      const taskText =
        staffRows.find(row => String(row.taskAssigned || "").trim())?.taskAssigned || "";

      const officeSpans = new Array(staffRows.length).fill(0);

      for (let i = 0; i < staffRows.length; i++) {

        const office = String(staffRows[i].officeName || "").trim();

        if (
          i > 0 &&
          office !== "" &&
          office === String(staffRows[i - 1].officeName || "").trim()
        ) {
          continue;
        }

        let span = 1;

        if (office !== "") {
          while (
            i + span < staffRows.length &&
            String(staffRows[i + span].officeName || "").trim() === office
          ) {
            span++;
          }
        }

        officeSpans[i] = span;
      }

      staffRows.forEach((row, index) => {

        const office = String(row.officeName || "").trim();

        const officeCell = officeSpans[index] > 0
          ? `
            <td class="schedule-office" rowspan="${officeSpans[index]}">
              ${escapeHTML(office)}
            </td>
          `
          : "";

        const taskCell = index === 0
          ? `
            <td class="schedule-task-cell" rowspan="${staffRows.length}">
              ${escapeHTML(taskText)}
            </td>
          `
          : "";

        html += `
          <tr class="schedule-staff-row ${group}">
            <td class="schedule-sl">${escapeHTML(row.slNo)}</td>
            ${officeCell}
            <td>${escapeHTML(row.psdId)}</td>
            <td class="schedule-staff-name">${escapeHTML(row.staffName)}</td>
            <td>${escapeHTML(row.agentName)}</td>
            ${taskCell}
          </tr>
        `;
      });

    });

    return html;
  }

  /* =========================================
     STAFF TABLE
  ========================================= */

  function renderStaffTable(data, title) {

    if (!data || !Array.isArray(data.rows)) {
      renderEmpty("Schedule data পাওয়া যায়নি।");
      return;
    }

    const rows = data.rows;

    if (!rows.length) {
      renderEmpty("এই তারিখে কোনো Staff পাওয়া যায়নি।");
      return;
    }

    const view = getActiveView();
    const isDay = view.shift === "DAY";

    const shiftTime = isDay
      ? "10:00 AM – 10:00 PM"
      : "10:00 PM – 10:00 AM";

    content.innerHTML = `
      <div class="schedule-report">

        <div class="schedule-report-header">
          <div>
            <div class="schedule-shift-label">
              ${view.shift} SHIFT
            </div>
            <h3>${escapeHTML(title)}</h3>
            <p>Date: ${escapeHTML(formatDate(data.date))}</p>
          </div>

          <button
            type="button"
            class="schedule-copy-btn"
            id="staffCopyTable"
          >
            📋 Copy Table
          </button>
        </div>

        <div class="schedule-date-banner">
          📅 ${escapeHTML(formatLongDate(data.date))}
          &nbsp; || &nbsp;
          ${isDay ? "🌅" : "🌙"} ${view.shift} Shift
          &nbsp; 🕒 (${shiftTime})
        </div>

        <div class="schedule-table-wrapper">
          <table
            class="schedule-table schedule-main-table"
            id="staffScheduleTable"
          >
            <thead>
              <tr>
                <th>SL NO</th>
                <th>OFFICE NAME</th>
                <th>PSD ID</th>
                <th>STAFF NAME</th>
                <th>ICX GENIE AGENT NAME</th>
                <th>TASK ASSIGNED</th>
              </tr>
            </thead>

            <tbody>
              ${buildStaffRows(rows)}
            </tbody>
          </table>
        </div>

      </div>
    `;

    bindStaffCopyButton();
  }

  /* =========================================
     BREAK TABLE
  ========================================= */

  function renderBreakTable(data, title) {

    if (!data || !Array.isArray(data.groups)) {
      renderEmpty("Break Schedule data পাওয়া যায়নি।");
      return;
    }

    const isDay = activeView === "dayBreak";
    const captureId = isDay ? "dayBreakCapture" : "nightBreakCapture";

    const shiftTitle = isDay
      ? "☀️ DAY SHIFT — BREAK SCHEDULE"
      : "🌙 NIGHT SHIFT — BREAK SCHEDULE";

    const headers = isDay
      ? [
          "CS Name",
          "1st Break (30 min)",
          "2nd Break (15 min)",
          "3rd Break (30 min)"
        ]
      : [
          "CS Name",
          "2nd Break (15 min)",
          "1st Break (30 min)",
          "3rd Break (30 min)"
        ];

    const groupTitles = [
      "Senior, TG FORCE, TP & LC BackUP",
      "Group A - DP → KV8 → BJDB → BN88 → BDV → DESHI777",
      "Group B - HB → JB → JW → SB → SBJ66 → CPC88"
    ];

    const groupClasses = [
      "senior",
      "groupA",
      "groupB"
    ];

    let groupsHTML = "";

    data.groups.forEach(function (group, groupIndex) {

      const rows = Array.isArray(group.rows) ? group.rows : [];
      const groupClass = groupClasses[groupIndex] || "senior";

      const tableRows = rows.map(function (row) {

const firstBreak = row.firstBreak;
const secondBreak = row.secondBreak;

        return `
          <tr class="break-staff-row ${groupClass}">

            <td class="break-name-cell schedule-staff-name">
              ${escapeHTML(row.staffName)}
            </td>

            <td class="break-first-cell">
              ${escapeHTML(firstBreak)}
            </td>

            <td class="break-second-cell">
              ${escapeHTML(secondBreak)}
            </td>

            <td class="break-third-cell">
              ${escapeHTML(row.thirdBreak)}
            </td>

          </tr>
        `;
      }).join("");

      const heading = groupTitles[groupIndex] || group.title || "Staff Group";

      groupsHTML += `
        <tr class="break-group-row ${groupClass}">
          <td colspan="4">
            ${escapeHTML(heading)}
          </td>
        </tr>

        ${tableRows || `
          <tr>
            <td colspan="4" class="empty-table-cell">
              No Staff Assigned
            </td>
          </tr>
        `}
      `;
    });

    content.innerHTML = `
      <div class="schedule-report" id="${captureId}">

        <div class="schedule-report-header">

          <div>
            <div class="schedule-shift-label">
              ${isDay ? "DAY" : "NIGHT"} SHIFT
            </div>

            <h3>${escapeHTML(title)}</h3>

            <p>Date: ${escapeHTML(formatDate(data.date))}</p>
          </div>

          <div class="schedule-action-buttons">

            <button
              type="button"
              class="schedule-copy-btn"
              id="breakCopyTable">
              📋 Copy Table
            </button>

            <button
              type="button"
              class="schedule-copy-picture-btn"
              id="breakCopyPicture">
              🖼️ Copy Picture
            </button>

          </div>

        </div>

        <div class="schedule-break-tables-only" id="${captureId}Tables">

          <table class="break-table" id="breakScheduleTable">

            <thead>

              <tr class="break-schedule-title-row">
                <td colspan="4">
                  ${shiftTitle}
                  &nbsp; • &nbsp;
                  ${escapeHTML(formatDate(data.date))}
                </td>
              </tr>

              <tr class="break-column-header">
                ${headers.map(function (header) {
                  return `<th>${escapeHTML(header)}</th>`;
                }).join("")}
              </tr>

            </thead>

            <tbody>
              ${groupsHTML}
            </tbody>

          </table>

        </div>

      </div>
    `;

    bindBreakCopyButtons(captureId + "Tables", data, isDay);
  }



/* =========================================
   TELEGRAM COPY PICTURE
   AUTOMATIC 14 DESIGN ROTATION
   7 DAY THEMES + 7 NIGHT THEMES
   MONDAY TO SUNDAY
========================================= */

function createTelegramPictureCard(table, data, isDay) {

    const clone = table.cloneNode(true);
    clone.removeAttribute("id");

    // ==========================================
    // WEEKDAY DETECTION
    // Monday = 0 | Sunday = 6
    // ==========================================

    const weekdayIndex = (new Date().getDay() + 6) % 7;


    // ==========================================
    // DAY DESIGN PALETTES
    // ==========================================

    const DAY_THEMES = [

        // MONDAY - OCEAN BLUE
        {
            bg: "#EAF3F7",
            card: "#FFFFFF",
            border: "#B8D1DC",
            text: "#263B4A",
            titleBg: "#123B5D",
            titleText: "#FFFFFF",
            header: ["#123B5D", "#176B70", "#24577B", "#207C78"],
            seniorBg: "#E8F0FC",
            seniorText: "#1E53A3",
            groupABg: "#F2F5DF",
            groupAText: "#687A20",
            groupBBg: "#FCEBE5",
            groupBText: "#B34F31",
            tlBg: "#E5F4EC",
            tlText: "#218653",
            row1: "#FFFFFF",
            row2: "#F3F8FA"
        },

        // TUESDAY - EMERALD
        {
            bg: "#EAF5EF",
            card: "#FFFFFF",
            border: "#B8D9C5",
            text: "#294438",
            titleBg: "#17613F",
            titleText: "#FFFFFF",
            header: ["#17613F", "#23845B", "#34785C", "#45966D"],
            seniorBg: "#E8F0FC",
            seniorText: "#1E53A3",
            groupABg: "#F2F5DF",
            groupAText: "#687A20",
            groupBBg: "#FCEBE5",
            groupBText: "#B34F31",
            tlBg: "#E5F4EC",
            tlText: "#218653",
            row1: "#FFFFFF",
            row2: "#F2F8F4"
        },

        // WEDNESDAY - LAVENDER
        {
            bg: "#F1EFFA",
            card: "#FFFFFF",
            border: "#CCC4E5",
            text: "#38334D",
            titleBg: "#51417D",
            titleText: "#FFFFFF",
            header: ["#51417D", "#69599A", "#7566A8", "#8274B5"],
            seniorBg: "#E8F0FC",
            seniorText: "#1E53A3",
            groupABg: "#F2F5DF",
            groupAText: "#687A20",
            groupBBg: "#FCEBE5",
            groupBText: "#B34F31",
            tlBg: "#E5F4EC",
            tlText: "#218653",
            row1: "#FFFFFF",
            row2: "#F7F5FC"
        },

        // THURSDAY - SILVER SLATE
        {
            bg: "#EDF1F4",
            card: "#FFFFFF",
            border: "#C3CDD5",
            text: "#344451",
            titleBg: "#455B6B",
            titleText: "#FFFFFF",
            header: ["#455B6B", "#526E7E", "#647D8D", "#718B98"],
            seniorBg: "#E8F0FC",
            seniorText: "#1E53A3",
            groupABg: "#F2F5DF",
            groupAText: "#687A20",
            groupBBg: "#FCEBE5",
            groupBText: "#B34F31",
            tlBg: "#E5F4EC",
            tlText: "#218653",
            row1: "#FFFFFF",
            row2: "#F4F6F8"
        },

        // FRIDAY - BURGUNDY
        {
            bg: "#F8EEEE",
            card: "#FFFFFF",
            border: "#E0BEC3",
            text: "#49343A",
            titleBg: "#762F43",
            titleText: "#FFFFFF",
            header: ["#762F43", "#914257", "#A45162", "#8C526A"],
            seniorBg: "#E8F0FC",
            seniorText: "#1E53A3",
            groupABg: "#F2F5DF",
            groupAText: "#687A20",
            groupBBg: "#FCEBE5",
            groupBText: "#B34F31",
            tlBg: "#E5F4EC",
            tlText: "#218653",
            row1: "#FFFFFF",
            row2: "#FBF5F6"
        },

        // SATURDAY - MINT FRESH
        {
            bg: "#E9F6F4",
            card: "#FFFFFF",
            border: "#B6DCD5",
            text: "#294744",
            titleBg: "#176B70",
            titleText: "#FFFFFF",
            header: ["#176B70", "#21877E", "#2E948A", "#3A9D8F"],
            seniorBg: "#E8F0FC",
            seniorText: "#1E53A3",
            groupABg: "#F2F5DF",
            groupAText: "#687A20",
            groupBBg: "#FCEBE5",
            groupBText: "#B34F31",
            tlBg: "#E5F4EC",
            tlText: "#218653",
            row1: "#FFFFFF",
            row2: "#F2F9F7"
        },

        // SUNDAY - ROYAL BLUE
        {
            bg: "#EEF2FA",
            card: "#FFFFFF",
            border: "#C1CDE5",
            text: "#2D3D58",
            titleBg: "#263F78",
            titleText: "#FFFFFF",
            header: ["#263F78", "#34569A", "#4168AE", "#5278BA"],
            seniorBg: "#E8F0FC",
            seniorText: "#1E53A3",
            groupABg: "#F2F5DF",
            groupAText: "#687A20",
            groupBBg: "#FCEBE5",
            groupBText: "#B34F31",
            tlBg: "#E5F4EC",
            tlText: "#218653",
            row1: "#FFFFFF",
            row2: "#F3F6FC"
        }

    ];


    // ==========================================
    // NIGHT DESIGN PALETTES
    // ==========================================

    const NIGHT_THEMES = [

        // MONDAY - MIDNIGHT
        {
            bg: "#081C2C",
            card: "#102B40",
            border: "#31566A",
            text: "#EAF4F7",
            titleBg: "#123B5D",
            titleText: "#FFFFFF",
            header: ["#173D63", "#12636A", "#24577B", "#176B70"],
            seniorBg: "#1D3558",
            seniorText: "#AFCBFF",
            groupABg: "#34402A",
            groupAText: "#D7E79A",
            groupBBg: "#4A2C2B",
            groupBText: "#FFB19A",
            tlBg: "#16433D",
            tlText: "#A9E8D2",
            row1: "#132F43",
            row2: "#0F2638"
        },

        // TUESDAY - DARK EMERALD
        {
            bg: "#071F19",
            card: "#103328",
            border: "#326B53",
            text: "#E6F5EC",
            titleBg: "#155B3D",
            titleText: "#FFFFFF",
            header: ["#155B3D", "#19734D", "#23845B", "#2D9067"],
            seniorBg: "#1D3558",
            seniorText: "#AFCBFF",
            groupABg: "#34402A",
            groupAText: "#D7E79A",
            groupBBg: "#4A2C2B",
            groupBText: "#FFB19A",
            tlBg: "#16433D",
            tlText: "#A9E8D2",
            row1: "#15392D",
            row2: "#102E25"
        },

        // WEDNESDAY - ROYAL VIOLET
        {
            bg: "#171329",
            card: "#251D3D",
            border: "#51416F",
            text: "#F0EBFA",
            titleBg: "#51417D",
            titleText: "#FFFFFF",
            header: ["#51417D", "#69599A", "#7566A8", "#8274B5"],
            seniorBg: "#1D3558",
            seniorText: "#AFCBFF",
            groupABg: "#34402A",
            groupAText: "#D7E79A",
            groupBBg: "#4A2C2B",
            groupBText: "#FFB19A",
            tlBg: "#16433D",
            tlText: "#A9E8D2",
            row1: "#2B2344",
            row2: "#241D3A"
        },

        // THURSDAY - GRAPHITE
        {
            bg: "#151C22",
            card: "#252F38",
            border: "#52616C",
            text: "#EDF2F5",
            titleBg: "#455B6B",
            titleText: "#FFFFFF",
            header: ["#455B6B", "#526E7E", "#647D8D", "#718B98"],
            seniorBg: "#1D3558",
            seniorText: "#AFCBFF",
            groupABg: "#34402A",
            groupAText: "#D7E79A",
            groupBBg: "#4A2C2B",
            groupBText: "#FFB19A",
            tlBg: "#16433D",
            tlText: "#A9E8D2",
            row1: "#2B3740",
            row2: "#222D36"
        },

        // FRIDAY - DARK BURGUNDY
        {
            bg: "#241219",
            card: "#3A202A",
            border: "#754454",
            text: "#F8EDEF",
            titleBg: "#762F43",
            titleText: "#FFFFFF",
            header: ["#762F43", "#914257", "#A45162", "#8C526A"],
            seniorBg: "#1D3558",
            seniorText: "#AFCBFF",
            groupABg: "#34402A",
            groupAText: "#D7E79A",
            groupBBg: "#4A2C2B",
            groupBText: "#FFB19A",
            tlBg: "#16433D",
            tlText: "#A9E8D2",
            row1: "#432630",
            row2: "#36202A"
        },

        // SATURDAY - DEEP TEAL
        {
            bg: "#071F24",
            card: "#10343A",
            border: "#326A70",
            text: "#E7F6F5",
            titleBg: "#176B70",
            titleText: "#FFFFFF",
            header: ["#176B70", "#21877E", "#2E948A", "#3A9D8F"],
            seniorBg: "#1D3558",
            seniorText: "#AFCBFF",
            groupABg: "#34402A",
            groupAText: "#D7E79A",
            groupBBg: "#4A2C2B",
            groupBText: "#FFB19A",
            tlBg: "#16433D",
            tlText: "#A9E8D2",
            row1: "#153B40",
            row2: "#102F35"
        },

        // SUNDAY - BLACK GOLD
        {
            bg: "#171717",
            card: "#292929",
            border: "#74613A",
            text: "#F5F0E5",
            titleBg: "#70551F",
            titleText: "#FFFFFF",
            header: ["#70551F", "#8A6926", "#A17C30", "#80632D"],
            seniorBg: "#1D3558",
            seniorText: "#AFCBFF",
            groupABg: "#34402A",
            groupAText: "#D7E79A",
            groupBBg: "#4A2C2B",
            groupBText: "#FFB19A",
            tlBg: "#16433D",
            tlText: "#A9E8D2",
            row1: "#302D25",
            row2: "#26241F"
        }

    ];


    // ==========================================
    // SELECT TODAY'S DESIGN
    // ==========================================

    const C = isDay
        ? DAY_THEMES[weekdayIndex]
        : NIGHT_THEMES[weekdayIndex];


    // ==========================================
    // TABLE BASE DESIGN
    // ==========================================

    clone.style.cssText = `
        width:100%;
        border-collapse:collapse;
        table-layout:fixed;
        font-family:Arial,Helvetica,sans-serif;
        font-weight:800;
        color:${C.text};
        background:${C.card};
        border:2px solid ${C.border};
    `;

    clone.querySelectorAll("th, td").forEach(cell => {

        cell.style.cssText += `
            border:2px solid ${C.border};
            padding:15px 12px;
            text-align:center;
            vertical-align:middle;
            font-size:22px;
            font-weight:800;
            line-height:1.35;
            white-space:normal;
            word-break:normal;
        `;

    });


    // ==========================================
    // ROW STYLING
    // ==========================================

    const rows = Array.from(clone.querySelectorAll("tr"));

    let currentGroup = "";
    let staffIndex = 0;

    rows.forEach(row => {

        const cells = Array.from(
            row.querySelectorAll("th, td")
        );

        if (!cells.length) return;

        const rowText = row.innerText.trim();
        const normalized = rowText.toLowerCase();


        // TITLE ROW
        if (
            normalized.includes("break schedule") &&
            cells.length === 1
        ) {

            row.style.background = C.titleBg;

            cells[0].style.cssText += `
                background:${C.titleBg};
                color:${C.titleText};
                font-size:27px;
                font-weight:900;
                padding:18px 12px;
                letter-spacing:.3px;
                border-color:${C.border};
            `;

            return;
        }


        // COLUMN HEADER
        if (
            normalized.includes("cs name") ||
            normalized.includes("1st break") ||
            normalized.includes("2nd break")
        ) {

            cells.forEach((cell, i) => {

                cell.style.background =
                    C.header[i] || C.header[0];

                cell.style.color = "#FFFFFF";
                cell.style.fontSize = "21px";
                cell.style.padding = "15px 10px";
                cell.style.fontWeight = "900";

            });

            return;
        }


        // SENIOR SECTION
        if (
            normalized.includes("senior") &&
            normalized.includes("tg force")
        ) {

            currentGroup = "senior";
            staffIndex = 0;

            row.style.background = C.seniorBg;

            cells.forEach(cell => {

                cell.style.background = C.seniorBg;
                cell.style.color = C.seniorText;
                cell.style.fontSize = "23px";
                cell.style.fontWeight = "900";
                cell.style.textAlign = "center";
                cell.style.padding = "16px";

            });

            return;
        }


        // GROUP A
        if (
            normalized.trim() === "group a" ||
            normalized.includes("group a")
        ) {

            currentGroup = "groupA";
            staffIndex = 0;

            row.style.background = C.groupABg;

            cells.forEach(cell => {

                cell.style.background = C.groupABg;
                cell.style.color = C.groupAText;
                cell.style.fontSize = "23px";
                cell.style.fontWeight = "900";
                cell.style.textAlign = "center";
                cell.style.padding = "16px";

            });

            return;
        }


        // GROUP B
        if (
            normalized.trim() === "group b" ||
            normalized.includes("group b")
        ) {

            currentGroup = "groupB";
            staffIndex = 0;

            row.style.background = C.groupBBg;

            cells.forEach(cell => {

                cell.style.background = C.groupBBg;
                cell.style.color = C.groupBText;
                cell.style.fontSize = "23px";
                cell.style.fontWeight = "900";
                cell.style.textAlign = "center";
                cell.style.padding = "16px";

            });

            return;
        }


        // STAFF ROWS
        staffIndex++;

        const rowBg = staffIndex % 2 === 0
            ? C.row2
            : C.row1;

        row.style.background = rowBg;

        cells.forEach((cell, cellIndex) => {

            cell.style.background = rowBg;
            cell.style.color = C.text;
            cell.style.fontWeight = "900";

            // STAFF NAME
            if (cellIndex === 0) {

                if (currentGroup === "senior") {
                    cell.style.color = C.seniorText;
                }

                else if (currentGroup === "groupA") {
                    cell.style.color = C.groupAText;
                }

                else if (currentGroup === "groupB") {
                    cell.style.color = C.groupBText;
                }

                else {
                    cell.style.color = C.text;
                }

                cell.style.fontSize = "22px";

            }

            // BREAK TIME COLUMNS
            else {

                cell.style.color = C.text;
                cell.style.fontSize = "22px";

            }

        });

    });


    // ==========================================
    // PICTURE WRAPPER
    // ==========================================

    const wrapper = document.createElement("div");

    wrapper.style.cssText = `
        position:fixed;
        left:-10000px;
        top:0;
        width:1400px;
        box-sizing:border-box;
        padding:28px;
        background:${C.bg};
        overflow:visible;
        z-index:-1;
    `;

    const holder = document.createElement("div");

    holder.style.cssText = `
        width:100%;
        background:${C.card};
        border:3px solid ${C.border};
        box-sizing:border-box;
        overflow:visible;
        border-radius:4px;
    `;

    holder.appendChild(clone);
    wrapper.appendChild(holder);

    document.body.appendChild(wrapper);

    return wrapper;
}



  /* =========================================
     BREAK COPY BUTTONS
  ========================================= */

  function bindBreakCopyButtons(captureId, data, isDay) {

    const copyTableButton =
      document.getElementById("breakCopyTable");

    const copyPictureButton =
      document.getElementById("breakCopyPicture");

    const table =
      document.getElementById("breakScheduleTable");

    /* COPY TABLE */

    if (copyTableButton && table) {

      copyTableButton.addEventListener("click", function () {
        copyTable(table, copyTableButton);
      });

    }

    /* COPY PICTURE */

    if (copyPictureButton && table) {

      copyPictureButton.addEventListener("click", async function () {

        const originalText = copyPictureButton.textContent;

        try {

          if (typeof html2canvas === "undefined") {
            throw new Error("html2canvas library is missing.");
          }

          if (!navigator.clipboard || !window.ClipboardItem) {
            throw new Error(
              "Image clipboard is not supported. Please use HTTPS."
            );
          }

          copyPictureButton.disabled = true;
          copyPictureButton.textContent = "Preparing Picture...";

          const pictureCard = createTelegramPictureCard(
            table,
            data,
            isDay
          );

          await new Promise(resolve => setTimeout(resolve, 150));

          const canvas = await html2canvas(pictureCard, {
    backgroundColor: null,
    scale: 2,
    useCORS: true,
    logging: false,

    width: pictureCard.scrollWidth,
    height: pictureCard.scrollHeight,

    windowWidth: pictureCard.scrollWidth,
    windowHeight: pictureCard.scrollHeight
});

          const blob = await new Promise(resolve => {
            canvas.toBlob(resolve, "image/png");
          });

          pictureCard.remove();

          if (!blob) {
            throw new Error("Picture creation failed.");
          }

          await navigator.clipboard.write([
            new ClipboardItem({
              "image/png": blob
            })
          ]);

          copyPictureButton.textContent = "✓ Picture Copied!";

        } catch (error) {

          console.error("Copy Picture Error:", error);

          const card = document.querySelector(".telegram-copy-card");
          if (card) card.remove();

          alert(error.message || "Copy Picture failed.");

        } finally {

          setTimeout(function () {
            copyPictureButton.textContent = originalText;
            copyPictureButton.disabled = false;
          }, 1800);

        }

      });

    }

  }

  /* =========================================
     RENDER ACTIVE VIEW
  ========================================= */

  function renderActiveView() {

    if (!scheduleData) return;

    const view = getActiveView();
    if (!view) return;

    const data = scheduleData[activeView];

    if (!data) {
      renderEmpty("এই Schedule View-এর Data পাওয়া যায়নি।");
      return;
    }

    if (activeView === "dayBreak" || activeView === "nightBreak") {
      renderBreakTable(data, view.label);
    } else {
      renderStaffTable(data, view.label);
    }
  }

  /* =========================================
     LOAD GOOGLE SHEET DATA
  ========================================= */

  async function loadSchedule() {

    if (isLoading) return;

    const selectedDate = dateInput.value;

    if (!selectedDate) {
      showStatus("Please select a date.", "error");
      return;
    }

    isLoading = true;

    renderLoading();
    showStatus("Connecting to Google Sheet...", "loading");

    try {

      const url = new URL(API_URL);

      url.searchParams.set("action", "schedule");
      url.searchParams.set("date", selectedDate);

      const response = await fetch(url.toString(), {
        method: "GET",
        redirect: "follow"
      });

      if (!response.ok) {
        throw new Error("Server response: " + response.status);
      }

      const result = await response.json();

      if (!result || result.success !== true) {
        throw new Error(
          result && result.message
            ? result.message
            : "Schedule data load failed."
        );
      }

      scheduleData = result;

      renderTabs();
      renderActiveView();

      showStatus(
        "Schedule Connected · " +
        formatDate(result.selectedDate || selectedDate),
        "success"
      );

    } catch (error) {

      console.error("Schedule Error:", error);

      scheduleData = null;

      content.innerHTML = `
        <div class="schedule-error">
          <div>⚠️</div>
          <h3>Schedule Connection Failed</h3>
          <p>${escapeHTML(error.message)}</p>
          <button type="button" id="scheduleRetry">
            Try Again
          </button>
        </div>
      `;

      const retry = document.getElementById("scheduleRetry");
      if (retry) retry.addEventListener("click", loadSchedule);

      showStatus("Google Sheet connection failed.", "error");

    } finally {
      isLoading = false;
    }

  }

  /* =========================================
     EVENTS
  ========================================= */

  dateInput.addEventListener("change", loadSchedule);

  renderTabs();
  loadSchedule();

  window.refreshScheduleData = loadSchedule;

});
