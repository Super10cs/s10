/************************************************************
 * SUPER10 ZENTRIX
 * MISTAKE REPORT - FRONTEND
 * Full Updated Version
 * Details + Advanced Report Summary
 * Statistics Graph - CS Ranking + Subject-wise
 ************************************************************/

(() => {

    "use strict";

    // ==========================================
    // CONFIGURATION
    // ==========================================

    const MISTAKE_API_URL =
        "https://script.google.com/macros/s/AKfycbz-cEOsn2sgSKWkVS4ZaGU86Vo3iCvEWl6335CJxK_vP2DAy4uiYtrWgGdNVdjju9bMOA/exec";

    const PAGE_ID = "mistake-check";
    const PAGE_SIZE = 10;
    const REQUEST_TIMEOUT = 20000;
    const MAX_SUGGESTIONS = 100;

    let currentMode = "detail";
    let mistakeRows = [];
    let currentPage = 1;

    let detailCache = null;
    let summaryCache = null;

    let selectedCSName = "";
    let selectedMonth = "";

    // Summary filters
    let summaryYear = "";
    let summaryCSMonth = "all";
    let summaryCSYear = "";
    let summaryCSSection = "all";
    let summaryCSName = "";
    let summaryCSDropdownOpen = false;

    // Rating thresholds
    const MISTAKE_RATING_RULES = [
        { max: 0, label: "No Mistakes", className: "rating-none" },
        { max: 2, label: "Very Good", className: "rating-very-good" },
        { max: 5, label: "Good", className: "rating-good" },
        { max: 10, label: "Average", className: "rating-average" },
        { max: 15, label: "Poor", className: "rating-poor" },
        { max: Infinity, label: "Very Poor", className: "rating-very-poor" }
    ];

    const MONTH_NAMES = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    let requestID = 0;
    let callbackSequence = 0;
    let mistakeInitialized = false;

    const root = document.getElementById(PAGE_ID);

    if (!root) {
        console.error("Mistake Report page not found:", PAGE_ID);
        return;
    }

    // ==========================================
    // PAGE STRUCTURE
    // ==========================================

    root.innerHTML = `
        <div class="mistake-page">

            <div class="mistake-heading">
                <div>
                    <div class="mistake-eyebrow">
                        SUPER10 MISTAKE CONTROL
                    </div>

                    <h2>
                        <i class="fa-solid fa-triangle-exclamation"></i>
                        Mistake Report
                    </h2>

                    <p>
                        Review feedback, chat records and screenshot evidence
                    </p>
                </div>

                <div class="mistake-live-indicator">
                    <span class="mistake-live-dot"></span>
                    REPORT CENTER
                </div>
            </div>

            <div class="mistake-toolbar">

                <div class="mistake-tabs">

                    <button
                        class="mistake-tab is-active"
                        data-mode="detail"
                        type="button">

                        <i class="fa-solid fa-list-check"></i>
                        Details
                    </button>

                    <button
                        class="mistake-tab"
                        data-mode="summary"
                        type="button">

                        <i class="fa-solid fa-chart-pie"></i>
                        Report Summary
                    </button>

                </div>

                <button
                    class="mistake-refresh"
                    id="mistakeRefresh"
                    type="button">

                    <i class="fa-solid fa-rotate"></i>
                    Refresh
                </button>

            </div>

            <div id="mistakeContent" class="mistake-content">
                ${loadingHTML()}
            </div>

        </div>
    `;

    // ==========================================
    // EVENT HANDLERS
    // ==========================================

    root.addEventListener("click", event => {

        // Tab switching
        const tab = event.target.closest("[data-mode]");

        if (tab) {

            const newMode = tab.dataset.mode;

            if (newMode !== "detail" && newMode !== "summary") {
                return;
            }

            if (currentMode === newMode) return;

            currentMode = newMode;
            currentPage = 1;

            closeAllDropdowns();
            updateTabs();
            loadCurrentMode();

            return;
        }

        // Refresh
        if (event.target.closest("#mistakeRefresh")) {
            loadCurrentMode(true);
            return;
        }

        // Summary CS autocomplete selection
        const summaryCSOption = event.target.closest(".mistake-summary-cs-option");
        if (summaryCSOption) {
            summaryCSName = summaryCSOption.dataset.csName || "";
            summaryCSDropdownOpen = false;
            renderSummary(summaryCache);
            return;
        }

        if (event.target.closest("#summaryCSFilter")) {
            summaryCSDropdownOpen = true;
            root.querySelector("#summaryCSOptions")?.classList.add("is-open");
            return;
        }

        // Details dropdown option
        const option = event.target.closest(
            ".mistake-autocomplete-option"
        );

        if (option) {

            const type = option.dataset.filterType;
            const value = option.dataset.filterValue || "";

            if (type === "name") selectedCSName = value;
            if (type === "month") selectedMonth = value;

            currentPage = 1;
            renderDetails();

            return;
        }

        // Clear Details filter
        const clearButton = event.target.closest(
            "[data-clear-filter]"
        );

        if (clearButton) {

            const type = clearButton.dataset.clearFilter;

            if (type === "name") selectedCSName = "";
            if (type === "month") selectedMonth = "";

            currentPage = 1;
            renderDetails();

            return;
        }

        // Pagination
        const pageButton = event.target.closest("[data-page]");

        if (pageButton) {

            const page = Number(pageButton.dataset.page);

            if (!Number.isInteger(page) || page < 1) return;

            currentPage = page;
            renderDetails();

            return;
        }

        // Close dropdown when clicking elsewhere
        if (!event.target.closest(".mistake-autocomplete")) {
            closeAllDropdowns();
        }
        if (!event.target.closest(".mistake-cs-search")) {
            summaryCSDropdownOpen = false;
            root.querySelector("#summaryCSOptions")?.classList.remove("is-open");
        }

    });

    // ==========================================
    // SEARCH INPUT
    // ==========================================

    root.addEventListener("input", event => {

        const target = event.target;

        // Summary CS search
        if (target.id === "summaryCSFilter") {

            summaryCSName = target.value;
            summaryCSDropdownOpen = true;

            const cursorPosition = target.selectionStart;

            renderSummary(summaryCache);

            const input = root.querySelector("#summaryCSFilter");

            if (input) {

                input.focus();

                try {
                    input.setSelectionRange(
                        cursorPosition,
                        cursorPosition
                    );
                } catch (error) {}

            }

            return;
        }

        if (
            target.id !== "mistakeNameFilter" &&
            target.id !== "mistakeMonthFilter"
        ) {
            return;
        }

        if (target.id === "mistakeNameFilter") {
            selectedCSName = target.value;
        }

        if (target.id === "mistakeMonthFilter") {
            selectedMonth = target.value;
        }

        currentPage = 1;

        const focusId = target.id;

        const cursorPosition =
            typeof target.selectionStart === "number"
                ? target.selectionStart
                : target.value.length;

        renderDetails({
            focusId,
            cursorPosition,
            openDropdown: true
        });

    });

    // ==========================================
    // SUMMARY DROPDOWN FILTERS
    // ==========================================

    root.addEventListener("change", event => {

        const target = event.target;

        if (target.id === "summaryYearFilter") {
            summaryYear = target.value;
        }

        if (target.id === "summaryCSYearFilter") {
            const parts = String(target.value || "").split("|");
            summaryCSYear = parts[0] || "";
            summaryCSSection = parts[1] || "all";
            summaryCSMonth = "all";
        }

        if (target.id === "summaryCSMonthFilter") {
            summaryCSMonth = target.value;
        }

        if (
            target.id === "summaryYearFilter" ||
            target.id === "summaryCSYearFilter" ||
            target.id === "summaryCSMonthFilter"
        ) {
            renderSummary(summaryCache);
        }

    });

    // ==========================================
    // OPEN DETAILS DROPDOWN ON FOCUS
    // ==========================================

    root.addEventListener("focusin", event => {

        const target = event.target;

        if (target.id === "summaryCSFilter") {
            summaryCSDropdownOpen = true;
            root.querySelector("#summaryCSOptions")?.classList.add("is-open");
        }

        if (
            target.id === "mistakeNameFilter" ||
            target.id === "mistakeMonthFilter"
        ) {

            const wrapper = target.closest(".mistake-autocomplete");

            if (wrapper) {

                closeAllDropdowns();

                const menu = wrapper.querySelector(
                    ".mistake-autocomplete-menu"
                );

                if (menu) menu.classList.add("is-open");
            }
        }

    });

    // ==========================================
    // KEYBOARD CONTROLS
    // ==========================================

    root.addEventListener("keydown", event => {

        const input = event.target;

        if (
            input.id !== "mistakeNameFilter" &&
            input.id !== "mistakeMonthFilter"
        ) {
            return;
        }

        const wrapper = input.closest(".mistake-autocomplete");

        if (!wrapper) return;

        const options = [
            ...wrapper.querySelectorAll(
                ".mistake-autocomplete-option"
            )
        ];

        if (event.key === "Escape") {
            closeAllDropdowns();
            input.blur();
            return;
        }

        if (event.key === "Enter") {

            event.preventDefault();

            if (options.length) options[0].click();

            return;
        }

        if (event.key === "ArrowDown") {

            event.preventDefault();

            if (options.length) options[0].focus();
        }

    });

    // ==========================================
    // TAB UPDATE
    // ==========================================

    function updateTabs() {

        root.querySelectorAll(".mistake-tab").forEach(button => {

            button.classList.toggle(
                "is-active",
                button.dataset.mode === currentMode
            );

        });

    }

    // ==========================================
    // DROPDOWN HELPERS
    // ==========================================

    function closeAllDropdowns() {

        root.querySelectorAll(
            ".mistake-autocomplete-menu"
        ).forEach(menu => {
            menu.classList.remove("is-open");
        });

    }

    function restoreFilterFocus(options = {}) {

        if (!options.focusId) return;

        const input = root.querySelector("#" + options.focusId);

        if (!input) return;

        input.focus();

        const position = Math.min(
            options.cursorPosition ?? input.value.length,
            input.value.length
        );

        try {
            input.setSelectionRange(position, position);
        } catch (error) {}

        if (options.openDropdown) {

            const menu = input
                .closest(".mistake-autocomplete")
                ?.querySelector(".mistake-autocomplete-menu");

            if (menu) menu.classList.add("is-open");
        }

    }

    // ==========================================
    // LOAD DATA - CACHE SYSTEM
    // ==========================================

    function loadCurrentMode(forceRefresh = false) {

        const content = root.querySelector("#mistakeContent");

        if (!content) return;

        const action = currentMode;
        const currentRequest = ++requestID;

        // Use cache
        if (!forceRefresh) {

            if (action === "detail" && detailCache !== null) {
                mistakeRows = detailCache;
                renderDetails();
                return;
            }

            if (action === "summary" && summaryCache !== null) {
                renderSummary(summaryCache);
                return;
            }

        }

        content.innerHTML = loadingHTML();

        requestJSONP(action)
            .then(data => {

                if (currentRequest !== requestID) return;
                if (action !== currentMode) return;

                if (!data || data.success !== true) {
                    throw new Error(
                        data?.message || "Unable to load report."
                    );
                }

                if (action === "detail") {

                    mistakeRows = Array.isArray(data.rows)
                        ? data.rows
                        : [];

                    detailCache = mistakeRows;
                    currentPage = 1;

                    renderDetails();

                } else {

                    summaryCache = data;
                    renderSummary(data);

                }

            })
            .catch(error => {

                if (currentRequest !== requestID) return;

                console.error("Mistake Report API Error:", error);

                content.innerHTML = `
                    <div class="mistake-error">
                        <i class="fa-solid fa-circle-exclamation"></i>
                        <strong>Report Loading Failed</strong>
                        <span>${escapeHTML(error.message)}</span>
                    </div>
                `;

            });

    }

    // ==========================================
    // JSONP REQUEST
    // ==========================================

    function requestJSONP(action) {

        return new Promise((resolve, reject) => {

            if (
                !MISTAKE_API_URL ||
                MISTAKE_API_URL.includes("PASTE_YOUR")
            ) {
                reject(new Error("Apps Script URL is missing."));
                return;
            }

            const callbackName =
                "__mistakeCallback_" +
                Date.now() +
                "_" +
                (++callbackSequence);

            const script = document.createElement("script");

            let completed = false;

            const timeout = setTimeout(() => {

                cleanup();

                reject(
                    new Error("Request timeout. Please try again.")
                );

            }, REQUEST_TIMEOUT);

            function cleanup() {

                if (completed) return;

                completed = true;

                clearTimeout(timeout);

                delete window[callbackName];

                script.onerror = null;

                if (script.parentNode) {
                    script.parentNode.removeChild(script);
                }

            }

            window[callbackName] = data => {

                if (completed) return;

                cleanup();
                resolve(data);

            };

            script.onerror = () => {

                if (completed) return;

                cleanup();
                reject(new Error("API connection failed."));

            };

            const separator = MISTAKE_API_URL.includes("?")
                ? "&"
                : "?";

            script.src =
                MISTAKE_API_URL +
                separator +
                "action=" + encodeURIComponent(action) +
                "&callback=" + encodeURIComponent(callbackName) +
                "&_=" + Date.now();

            document.body.appendChild(script);

        });

    }

    // ==========================================
    // DETAILS VIEW
    // ==========================================

    function renderDetails(options = {}) {

        const content = root.querySelector("#mistakeContent");

        if (!content) return;

        const total = mistakeRows.length;

        // Unique CS names
        const csNames = [
            ...new Set(
                mistakeRows
                    .map(row => String(row.csName || "").trim())
                    .filter(Boolean)
            )
        ].sort((a, b) => a.localeCompare(b));

        // Unique months and years
        const monthMap = new Map();

        mistakeRows.forEach(row => {

            const info = getRowMonthInfo(row.date);

            if (info) {
                monthMap.set(info.key, info.label);
            }

        });

        const monthOptions = [
            ...monthMap.entries()
        ].sort((a, b) => b[0].localeCompare(a[0]));

        // Filter values
        const nameQuery = selectedCSName.trim().toLowerCase();
        const monthQuery = selectedMonth.trim().toLowerCase();

        // Filter rows
        const filteredRows = mistakeRows.filter(row => {

            const rowName = String(
                row.csName || ""
            ).trim().toLowerCase();

            const nameMatch =
                !nameQuery || rowName.includes(nameQuery);

            const monthInfo = getRowMonthInfo(row.date);

            const monthMatch =
                !monthQuery ||
                (
                    monthInfo &&
                    (
                        monthInfo.label.toLowerCase().includes(monthQuery) ||
                        monthInfo.key.includes(monthQuery) ||
                        String(monthInfo.year).includes(monthQuery) ||
                        monthInfo.monthName.toLowerCase().includes(monthQuery)
                    )
                );

            return nameMatch && monthMatch;

        });

        const filteredTotal = filteredRows.length;

        // Dropdown suggestions
        const filteredNames = csNames
            .filter(name =>
                !nameQuery || name.toLowerCase().includes(nameQuery)
            )
            .slice(0, MAX_SUGGESTIONS);

        const filteredMonths = monthOptions
            .filter(([key, label]) =>
                !monthQuery ||
                label.toLowerCase().includes(monthQuery) ||
                key.includes(monthQuery)
            )
            .slice(0, MAX_SUGGESTIONS);

        const nameDropdownHTML = filteredNames.length
            ? filteredNames.map(name => `
                <button
                    type="button"
                    class="mistake-autocomplete-option"
                    data-filter-type="name"
                    data-filter-value="${escapeHTML(name)}">

                    <i class="fa-solid fa-user"></i>
                    <span>${escapeHTML(name)}</span>
                </button>
            `).join("")
            : `
                <div class="mistake-autocomplete-empty">
                    No matching CS name
                </div>
            `;

        const monthDropdownHTML = filteredMonths.length
            ? filteredMonths.map(([key, label]) => `
                <button
                    type="button"
                    class="mistake-autocomplete-option"
                    data-filter-type="month"
                    data-filter-value="${escapeHTML(label)}">

                    <i class="fa-regular fa-calendar"></i>
                    <span>${escapeHTML(label)}</span>
                </button>
            `).join("")
            : `
                <div class="mistake-autocomplete-empty">
                    No matching month or year
                </div>
            `;

        // Filter bar
        const filterHTML = `
            <div class="mistake-filter-bar">

                <div class="mistake-filter-group">
                    <label for="mistakeNameFilter">
                        <i class="fa-solid fa-user"></i>
                        CS Name
                    </label>

                    <div class="mistake-autocomplete">
                        <div class="mistake-filter-input-wrap">

                            <input
                                type="text"
                                id="mistakeNameFilter"
                                value="${escapeHTML(selectedCSName)}"
                                placeholder="Search CS Name..."
                                autocomplete="off"
                                spellcheck="false">

                            <button
                                type="button"
                                class="mistake-filter-clear"
                                data-clear-filter="name"
                                aria-label="Clear CS name filter">

                                <i class="fa-solid fa-xmark"></i>
                            </button>

                        </div>

                        <div class="mistake-autocomplete-menu">
                            ${nameDropdownHTML}
                        </div>
                    </div>
                </div>

                <div class="mistake-filter-group">
                    <label for="mistakeMonthFilter">
                        <i class="fa-solid fa-calendar-days"></i>
                        Month & Year
                    </label>

                    <div class="mistake-autocomplete">
                        <div class="mistake-filter-input-wrap">

                            <input
                                type="text"
                                id="mistakeMonthFilter"
                                value="${escapeHTML(selectedMonth)}"
                                placeholder="Search Month / Year..."
                                autocomplete="off"
                                spellcheck="false">

                            <button
                                type="button"
                                class="mistake-filter-clear"
                                data-clear-filter="month"
                                aria-label="Clear month filter">

                                <i class="fa-solid fa-xmark"></i>
                            </button>

                        </div>

                        <div class="mistake-autocomplete-menu">
                            ${monthDropdownHTML}
                        </div>
                    </div>
                </div>

            </div>
        `;

        // No original records
        if (!total) {

            content.innerHTML = filterHTML + `
                <div class="mistake-empty">
                    <i class="fa-regular fa-folder-open"></i>
                    <strong>No Mistake Reports Found</strong>
                    <span>
                        Reports will appear here when available.
                    </span>
                </div>
            `;

            restoreFilterFocus(options);
            return;
        }

        // No matching records
        if (!filteredTotal) {

            content.innerHTML = filterHTML + `
                <div class="mistake-empty">
                    <i class="fa-solid fa-filter-circle-xmark"></i>
                    <strong>No Matching Reports Found</strong>
                    <span>
                        Try another CS Name, Month or Year.
                    </span>
                </div>
            `;

            restoreFilterFocus(options);
            return;
        }

        // Pagination
        const pageCount = Math.ceil(filteredTotal / PAGE_SIZE);

        currentPage = Math.min(
            Math.max(currentPage, 1),
            pageCount
        );

        const start = (currentPage - 1) * PAGE_SIZE;

        const rows = filteredRows.slice(
            start,
            start + PAGE_SIZE
        );

        // Render
        content.innerHTML = `
            ${filterHTML}

            <div class="mistake-results-top">
                <div class="mistake-results-count">
                    <strong>
                        ${filteredTotal.toLocaleString()}
                    </strong>
                    Filtered Reports
                </div>

                <span>
                    Total: ${total.toLocaleString()} |
                    Latest Date First
                </span>
            </div>

            <div class="mistake-card-list">
                ${rows.map(renderCard).join("")}
            </div>

            ${pageCount > 1 ? renderPagination(pageCount) : ""}
        `;

        restoreFilterFocus(options);

    }

    // ==========================================
    // REPORT CARD
    // ==========================================

    function renderCard(row) {

        const chat = safeURL(row.chatLink);
        const screenshot = safeURL(row.screenshotLink);

        const subjectClass = getSubjectColor(row.subject);

        return `
            <article class="mistake-card">

                <div class="mistake-card-top">

                    <div class="mistake-cs">
                        <span class="mistake-avatar">
                            <i class="fa-solid fa-user"></i>
                        </span>

                        <div>
                            <strong>
                                ${escapeHTML(row.csName || "N/A")}
                            </strong>
                        </div>
                    </div>

                    <div class="mistake-date">
                        <strong>
                            <i class="fa-regular fa-calendar"></i>
                            ${escapeHTML(row.date || "N/A")}
                        </strong>
                    </div>

                </div>

                <div class="mistake-subject-row ${subjectClass}">
                    <strong>
                        ${escapeHTML(row.subject || "N/A")}
                    </strong>
                </div>

                <div class="mistake-feedback">

                    <div class="mistake-feedback-label">
                        <i class="fa-solid fa-message"></i>
                        Feedback from (TL/Senior)
                    </div>

                    <div class="mistake-remark">
                        ${escapeHTML(
                            row.remark || "No detailed remark provided."
                        )}
                    </div>

                </div>

                <div class="mistake-card-actions">

                    ${
                        chat
                            ? `
                                <a
                                    class="mistake-link-btn mistake-chat-btn"
                                    href="${escapeHTML(chat)}"
                                    target="_blank"
                                    rel="noopener noreferrer">

                                    <i class="fa-solid fa-comment-dots"></i>
                                    View Chat
                                </a>
                            `
                            : `
                                <span class="mistake-link-btn is-disabled">
                                    <i class="fa-solid fa-comment-dots"></i>
                                    Chat Link N/A
                                </span>
                            `
                    }

                    ${
                        screenshot
                            ? `
                                <a
                                    class="mistake-link-btn mistake-image-btn"
                                    href="${escapeHTML(screenshot)}"
                                    target="_blank"
                                    rel="noopener noreferrer">

                                    <i class="fa-solid fa-image"></i>
                                    View Screenshot
                                </a>
                            `
                            : `
                                <span class="mistake-link-btn is-disabled">
                                    <i class="fa-solid fa-image"></i>
                                    Screenshot N/A
                                </span>
                            `
                    }

                </div>

            </article>
        `;

    }

    // ==========================================
    // SUBJECT COLOR MAPPING
    // ==========================================

    function getSubjectColor(subject) {

        const value = String(subject || "")
            .trim()
            .toLowerCase();

        const colors = {
            "not follow sop": "subject-sop",
            "wrong information": "subject-information",
            "no explanation": "subject-explanation",
            "no solution": "subject-solution",
            "spelling mistake": "subject-spelling",
            "late reply": "subject-late-reply",
            "no reply": "subject-no-reply",
            "non professional": "subject-professional",
            "verbal warning": "subject-verbal-warning",
            "angry with player": "subject-angry",
            "warning letter": "subject-warning-letter"
        };

        return colors[value] || "subject-default";

    }

    // ==========================================
    // DATE MONTH + YEAR DETECTION
    // ==========================================

    function getRowMonthInfo(dateValue) {

        if (!dateValue) return null;

        const value = String(dateValue).trim();

        let year = 0;
        let month = 0;
        let match = null;

        // YYYY-MM-DD / YYYY/MM/DD
        match = value.match(
            /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/
        );

        if (match) {
            year = Number(match[1]);
            month = Number(match[2]);
        }

        // DD/MM/YYYY / DD-MM-YYYY
        if (!match) {

            match = value.match(
                /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/
            );

            if (match) {
                year = Number(match[3]);
                month = Number(match[2]);
            }

        }

        // Date with month name
        if (!match) {

            const parsed = new Date(value);

            if (!isNaN(parsed.getTime())) {
                year = parsed.getFullYear();
                month = parsed.getMonth() + 1;
            }

        }

        // Validate
        if (
            !year ||
            month < 1 ||
            month > 12
        ) {
            return null;
        }

        const monthName = MONTH_NAMES[month - 1];

        const key =
            year + "-" + String(month).padStart(2, "0");

        const label = monthName + " " + year;

        return {
            key,
            label,
            year,
            month,
            monthName
        };

    }

    // ==========================================
    // PAGINATION
    // ==========================================

    function renderPagination(pageCount) {

        let html = "";

        if (currentPage > 1) {
            html += `
                <button
                    type="button"
                    data-page="${currentPage - 1}"
                    aria-label="Previous page">

                    <i class="fa-solid fa-chevron-left"></i>
                </button>
            `;
        }

        const first = Math.max(1, currentPage - 2);
        const last = Math.min(pageCount, currentPage + 2);

        for (let i = first; i <= last; i++) {

            html += `
                <button
                    type="button"
                    data-page="${i}"
                    class="${i === currentPage ? "is-current" : ""}"
                    aria-label="Page ${i}"
                    ${i === currentPage ? 'aria-current="page"' : ""}>

                    ${i}
                </button>
            `;
        }

        if (currentPage < pageCount) {
            html += `
                <button
                    type="button"
                    data-page="${currentPage + 1}"
                    aria-label="Next page">

                    <i class="fa-solid fa-chevron-right"></i>
                </button>
            `;
        }

        return `
            <div class="mistake-pagination">
                ${html}
            </div>
        `;

    }

    // ==========================================
    // SUMMARY VIEW - ADVANCED
    // ==========================================

    function renderSummary(data) {

        const content = root.querySelector("#mistakeContent");
        if (!content) return;

        if (!data || typeof data !== "object") {
            content.innerHTML = `<div class="mistake-error">Summary data unavailable.</div>`;
            return;
        }

        const records = Array.isArray(data.records) ? data.records : [];
        const years = Array.isArray(data.years) ? data.years : [];
        const sourceNames = Array.isArray(data.csNames) ? data.csNames : [];

        if (!records.length) {
            content.innerHTML = `
                <div class="mistake-empty">
                    <i class="fa-solid fa-chart-column"></i>
                    <strong>Summary Data Unavailable</strong>
                    <span>The API must return records, years and csNames.</span>
                </div>`;
            return;
        }

        const availableYears = [...new Set([
            ...years.map(item => Number(item.year)),
            ...records.map(item => Number(item.year))
        ])].filter(year => year > 0).sort((a, b) => b - a);

        const allCSNames = [...new Set([
            ...sourceNames,
            ...records.map(item => item.csName)
        ])].map(name => String(name || "").trim())
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b));

        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth() + 1;

        if (!summaryYear || !availableYears.includes(Number(summaryYear))) {
            summaryYear = String(availableYears.includes(currentYear)
                ? currentYear : (availableYears[0] || currentYear));
        }

        if (!summaryCSYear || !availableYears.includes(Number(summaryCSYear))) {
            summaryCSYear = String(availableYears.includes(currentYear)
                ? currentYear : (availableYears[0] || currentYear));
            summaryCSSection = "all";
        }

        const selectedYear = Number(summaryYear);
        const selectedCSYear = Number(summaryCSYear);
        const yearOptions = availableYears.map(year => `
            <option value="${year}" ${year === selectedYear ? "selected" : ""}>${year}</option>
        `).join("");

        // Three choices for every year: full year, Jan-Jun and Jul-Dec.
        const csYearSectionOptions = availableYears.map(year => `
            <optgroup label="${year}">
                <option value="${year}|all" ${year === selectedCSYear && summaryCSSection === "all" ? "selected" : ""}>${year} Full Year</option>
                <option value="${year}|first" ${year === selectedCSYear && summaryCSSection === "first" ? "selected" : ""}>${year} 1st Section (Jan–Jun)</option>
                <option value="${year}|second" ${year === selectedCSYear && summaryCSSection === "second" ? "selected" : ""}>${year} 2nd Section (Jul–Dec)</option>
            </optgroup>
        `).join("");

        const sectionStartMonth = summaryCSSection === "first" ? 1 :
            summaryCSSection === "second" ? 7 : 1;
        const sectionEndMonth = summaryCSSection === "first" ? 6 :
            summaryCSSection === "second" ? 12 : 12;
        const allowedMonths = MONTH_NAMES
            .map((name, index) => ({ name, month: index + 1 }))
            .filter(item => item.month >= sectionStartMonth && item.month <= sectionEndMonth);

        if (summaryCSMonth !== "all" &&
            !allowedMonths.some(item => item.month === Number(summaryCSMonth))) {
            summaryCSMonth = "all";
        }

        const csMonthOptions = `
            <option value="all" ${summaryCSMonth === "all" ? "selected" : ""}>All Months</option>
            ${allowedMonths.map(item => `
                <option value="${item.month}" ${Number(summaryCSMonth) === item.month ? "selected" : ""}>${item.name}</option>
            `).join("")}
        `;

        // 1. Current-month overview is independent from every filter.
        const currentMonthRecords = records.filter(item =>
            Number(item.year) === currentYear && Number(item.month) === currentMonth
        );
        const currentMonthTotal = currentMonthRecords.length;
        const currentSubjectCounts = {};
        const currentCSCounts = {};

        currentMonthRecords.forEach(item => {
            const subject = String(item.subject || "Unknown").trim() || "Unknown";
            const csName = String(item.csName || "Unknown").trim() || "Unknown";
            currentSubjectCounts[subject] = (currentSubjectCounts[subject] || 0) + 1;
            currentCSCounts[csName] = (currentCSCounts[csName] || 0) + 1;
        });

        const currentSubjects = Object.entries(currentSubjectCounts)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
        const currentCSBreakdown = Object.entries(currentCSCounts)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
        const currentTopSubject = currentSubjects[0] || null;
        const currentTopCS = currentCSBreakdown[0] || null;
        const currentRating = getMistakeRating(currentMonthTotal);
        const currentMonthName = MONTH_NAMES[currentMonth - 1];

        // 2. Monthly performance boxes; only summaryYear controls this section.
        const yearRecords = records.filter(item => Number(item.year) === selectedYear);
        const monthlyTotals = Array(12).fill(0);
        yearRecords.forEach(item => {
            const month = Number(item.month);
            if (month >= 1 && month <= 12) monthlyTotals[month - 1]++;
        });

        const maxMonthly = Math.max(...monthlyTotals, 1);
        const monthlyHTML = MONTH_NAMES.map((name, index) => {
            const count = monthlyTotals[index];
            const width = count ? Math.max(3, Math.round((count / maxMonthly) * 100)) : 0;
            return `
                <div class="mistake-month-card">
                    <div class="mistake-month-card-top">
                        <span>${name}</span><i class="fa-regular fa-calendar"></i>
                    </div>
                    <strong>${count.toLocaleString()}</strong>
                    <small>${count ? "Mistakes recorded" : "No records"}</small>
                    <div class="mistake-month-track"><span style="width:${width}%"></span></div>
                </div>`;
        }).join("");

        // 3. CS-wise filters: exact CS selection + year section + month.
        const csQuery = String(summaryCSName || "").trim().toLowerCase();
        const exactCSName = allCSNames.find(name => name.toLowerCase() === csQuery) || "";
        const filteredCSNames = allCSNames
            .filter(name => !csQuery || name.toLowerCase().includes(csQuery))
            .slice(0, MAX_SUGGESTIONS);

        const csSuggestionHTML = `
            <button type="button" class="mistake-summary-cs-option" data-cs-name="">
                All CS Members
            </button>
            ${filteredCSNames.map(name => `
                <button type="button" class="mistake-summary-cs-option"
                    data-cs-name="${escapeHTML(name)}">${escapeHTML(name)}</button>
            `).join("")}
            ${!filteredCSNames.length ? `<div class="mistake-cs-no-results">No matching CS found</div>` : ""}
        `;

        const csRecords = records.filter(item => {
            if (Number(item.year) !== selectedCSYear) return false;

            const month = Number(item.month);
            if (month < sectionStartMonth || month > sectionEndMonth) return false;
            if (summaryCSMonth !== "all" && month !== Number(summaryCSMonth)) return false;

            if (exactCSName &&
                String(item.csName || "").trim().toLowerCase() !== exactCSName.toLowerCase()) {
                return false;
            }
            return true;
        });

        const csCounts = {};
        const csSubjectCounts = {};
        csRecords.forEach(item => {
            const name = String(item.csName || "Unknown").trim() || "Unknown";
            const subject = String(item.subject || "Unknown").trim() || "Unknown";
            csCounts[name] = (csCounts[name] || 0) + 1;
            csSubjectCounts[subject] = (csSubjectCounts[subject] || 0) + 1;
        });

        const csBreakdown = Object.entries(csCounts)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
        const csSubjectBreakdown = Object.entries(csSubjectCounts)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

        let firstGraphData = csBreakdown;
        let firstGraphLabel = "CS Mistake Ranking";
        let firstGraphDescription = "Mistake totals by CS member";

        if (exactCSName) {
            const monthlyCSCounts = Array(12).fill(0);
            records.forEach(item => {
                if (Number(item.year) !== selectedCSYear) return;
                if (String(item.csName || "").trim().toLowerCase() !== exactCSName.toLowerCase()) return;
                const month = Number(item.month);
                if (month >= sectionStartMonth && month <= sectionEndMonth) {
                    monthlyCSCounts[month - 1]++;
                }
            });

            firstGraphData = allowedMonths.map(item => ({
                name: item.name,
                count: monthlyCSCounts[item.month - 1]
            }));

            if (summaryCSMonth !== "all") {
                firstGraphData = firstGraphData.filter(item =>
                    item.name === MONTH_NAMES[Number(summaryCSMonth) - 1]
                );
            }

            firstGraphLabel = `${exactCSName} – Monthly Mistakes`;
            firstGraphDescription = "Monthly mistake trend for selected CS";
        }

        const selectedCSTotal = csRecords.length;
        const selectedCSRating = getMistakeRating(selectedCSTotal);
        const sectionLabel = summaryCSSection === "first" ? "Jan–Jun" :
            summaryCSSection === "second" ? "Jul–Dec" : "Full Year";
        const selectedPeriodLabel = `${selectedCSYear} · ${sectionLabel}` +
            (summaryCSMonth === "all" ? "" : ` · ${MONTH_NAMES[Number(summaryCSMonth) - 1]}`);

        const periodSubjectsHTML = renderCountList(csSubjectBreakdown);

        content.innerHTML = `
            <div class="mistake-summary-section">

                <!-- 1. CURRENT MONTH OVERVIEW -->
                <div class="mistake-summary-section-block">
                    <div class="mistake-summary-heading">
                        <div>
                            <span class="mistake-summary-eyebrow">CURRENT MONTH SNAPSHOT</span>
                            <h3><i class="fa-solid fa-gauge-high"></i> Mistake Performance Overview</h3>
                            <p>${currentMonthName} ${currentYear} · Always shows current month data</p>
                        </div>
                        <span class="mistake-summary-year">${currentMonthName} ${currentYear}</span>
                    </div>

                    <div class="mistake-summary-grid">
                        <div class="mistake-stat-card stat-total">
                            <i class="fa-solid fa-file-circle-exclamation"></i>
                            <small>TOTAL MISTAKES</small>
                            <strong>${currentMonthTotal.toLocaleString()}</strong>
                            <span>${currentMonthName} ${currentYear}</span>
                        </div>
                        <div class="mistake-stat-card stat-rating ${currentRating.className}">
                            <i class="fa-solid fa-award"></i>
                            <small>OVERALL RATING</small>
                            <strong class="mistake-rating-text">${escapeHTML(currentRating.label)}</strong>
                            <span>Current month rating</span>
                        </div>
                        <div class="mistake-stat-card stat-highest">
                            <i class="fa-solid fa-user-tie"></i>
                            <small>TOP CS</small>
                            <strong>${escapeHTML(currentTopCS ? currentTopCS.name : "N/A")}</strong>
                            <span>${currentTopCS ? `${currentTopCS.count} Mistakes` : "No records"}</span>
                        </div>
                        <div class="mistake-stat-card stat-lowest">
                            <i class="fa-solid fa-users"></i>
                            <small>CS MEMBERS</small>
                            <strong>${currentCSBreakdown.length.toLocaleString()}</strong>
                            <span>With current month records</span>
                        </div>
                        <div class="mistake-stat-card stat-subject">
                            <i class="fa-solid fa-bullseye"></i>
                            <small>MOST COMMON MISTAKE</small>
                            <strong class="mistake-subject-stat">${escapeHTML(currentTopSubject ? currentTopSubject.name : "N/A")}</strong>
                            <span>${currentTopSubject ? `${currentTopSubject.count} Reports` : "No records"}</span>
                        </div>
                    </div>
                </div>

                <!-- 2. YEARLY MONTH-BY-MONTH BOX SUMMARY -->
                <div class="mistake-summary-panel mistake-year-performance">
                    <div class="mistake-summary-panel-heading">
                        <div>
                            <span class="mistake-summary-eyebrow">YEARLY ANALYTICS</span>
                            <h3><i class="fa-solid fa-chart-line"></i> Mistake Performance Summary</h3>
                            <p>Month-by-month mistake totals · independent year filter</p>
                        </div>
                        <div class="mistake-summary-filter">
                            <label for="summaryYearFilter"><i class="fa-solid fa-calendar"></i> Year</label>
                            <select id="summaryYearFilter">${yearOptions}</select>
                        </div>
                    </div>
                    <div class="mistake-monthly-grid">${monthlyHTML}</div>
                </div>

                <!-- 3. CS-WISE PERFORMANCE -->
                <div class="mistake-summary-panel mistake-cs-main-panel">
                    <div class="mistake-summary-panel-heading">
                        <div>
                            <span class="mistake-summary-eyebrow">TEAM ANALYTICS</span>
                            <h3><i class="fa-solid fa-users"></i> CS-wise Performance</h3>
                            <p>Compare CS ranking, monthly trends and mistake subjects</p>
                        </div>
                    </div>

                    <div class="mistake-cs-filter-panel mistake-cs-filter-grid">
                        <div class="mistake-summary-filter mistake-cs-search">
                            <label for="summaryCSFilter"><i class="fa-solid fa-user-magnifying-glass"></i> CS Name</label>
                            <input type="text" id="summaryCSFilter"
                                value="${escapeHTML(summaryCSName)}"
                                placeholder="Type or select CS name..."
                                autocomplete="off" aria-expanded="${summaryCSDropdownOpen ? "true" : "false"}">
                            <div id="summaryCSOptions" class="mistake-summary-cs-options ${summaryCSDropdownOpen ? "is-open" : ""}">
                                ${csSuggestionHTML}
                            </div>
                        </div>

                        <div class="mistake-summary-filter">
                            <label for="summaryCSYearFilter"><i class="fa-solid fa-calendar"></i> Year Section</label>
                            <select id="summaryCSYearFilter">${csYearSectionOptions}</select>
                        </div>

                        <div class="mistake-summary-filter">
                            <label for="summaryCSMonthFilter"><i class="fa-solid fa-calendar-days"></i> Month</label>
                            <select id="summaryCSMonthFilter">${csMonthOptions}</select>
                        </div>
                    </div>

                    <div class="mistake-cs-performance">
                        <div class="mistake-cs-performance-info">
                            <span><i class="fa-solid fa-user-check"></i> ${exactCSName ? "Selected CS" : "CS Members"}</span>
                            <strong>${exactCSName ? escapeHTML(exactCSName) : csBreakdown.length.toLocaleString()}</strong>
                        </div>
                        <div class="mistake-cs-performance-info">
                            <span><i class="fa-solid fa-triangle-exclamation"></i> Total Mistakes</span>
                            <strong>${selectedCSTotal.toLocaleString()}</strong>
                        </div>
                        <div class="mistake-cs-performance-info">
                            <span><i class="fa-solid fa-award"></i> Overall Rating</span>
                            <strong class="${selectedCSRating.className}">${escapeHTML(selectedCSRating.label)}</strong>
                        </div>
                    </div>

                    <div class="mistake-breakdown-stack">
                        <div class="mistake-breakdown">
                            <div class="mistake-summary-panel-heading">
                                <div>
                                    <h3><i class="fa-solid fa-ranking-star"></i> ${escapeHTML(firstGraphLabel)}</h3>
                                    <p>${escapeHTML(firstGraphDescription)} · ${escapeHTML(selectedPeriodLabel)}</p>
                                </div>
                            </div>
                            ${renderStatisticsChart(firstGraphData, {
                                id: "cs-monthly-or-ranking",
                                label: firstGraphLabel
                            })}
                        </div>

                        <div class="mistake-breakdown">
                            <div class="mistake-summary-panel-heading">
                                <div>
                                    <h3><i class="fa-solid fa-layer-group"></i> Subject-wise Mistakes</h3>
                                    <p>Subject distribution · ${escapeHTML(selectedPeriodLabel)}</p>
                                </div>
                            </div>
                            ${renderStatisticsChart(csSubjectBreakdown, {
                                id: "subject-ranking",
                                label: "Subject-wise Mistakes"
                            })}
                        </div>

                        <div class="mistake-breakdown mistake-overall-subject">
                            <div class="mistake-summary-panel-heading">
                                <div>
                                    <h3><i class="fa-solid fa-chart-pie"></i> Overall Subject Breakdown</h3>
                                    <p>${escapeHTML(selectedPeriodLabel)} · Based on selected CS filters</p>
                                </div>
                            </div>
                            ${periodSubjectsHTML}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // ==========================================
    // MISTAKE RATING
    // ==========================================

    function getMistakeRating(total) {

        const count = Number(total) || 0;

        return MISTAKE_RATING_RULES.find(
            rule => count <= rule.max
        ) || MISTAKE_RATING_RULES[
            MISTAKE_RATING_RULES.length - 1
        ];

    }

    // ==========================================
    // SUMMARY COUNT LIST
    // ==========================================

    function renderCountList(items) {

        if (!items || !items.length) {
            return `
                <div class="mistake-count-empty">
                    No records available
                </div>
            `;
        }

        const max = Math.max(
            ...items.map(item => Number(item.count) || 0),
            1
        );

        return `
            <div class="mistake-count-list">

                ${items.map(item => {

                    const count = Number(item.count) || 0;

                    const width = Math.max(
                        2,
                        Math.min(
                            100,
                            Math.round((count / max) * 100)
                        )
                    );

                    return `
                        <div class="mistake-count-item">

                            <div class="mistake-count-label">
                                <span>
                                    ${escapeHTML(item.name || "N/A")}
                                </span>

                                <strong>${count}</strong>
                            </div>

                            <div class="mistake-count-track">
                                <span style="width:${width}%"></span>
                            </div>

                        </div>
                    `;

                }).join("")}

            </div>
        `;

    }

    // ==========================================
    // STATISTICS GRAPH - SVG COLUMN CHART
    // ==========================================

    function renderStatisticsChart(items, options = {}) {

        const chartLabel = String(options.label || "Statistics");

        if (!Array.isArray(items) || !items.length) {
            return `
                <div class="mistake-chart-empty">
                    <i class="fa-solid fa-chart-column"></i>
                    <strong>No Statistics Available</strong>
                    <span>No matching records found for this selection.</span>
                </div>
            `;
        }

        const data = items.map(item => ({
            name: String(item?.name || "Unknown").trim() || "Unknown",
            count: Math.max(0, Number(item?.count) || 0)
        })).filter(item => Number.isFinite(item.count))
          .sort((a, b) => b.count - a.count);

        const total = data.reduce((sum, item) => sum + item.count, 0);

        if (!data.length || total <= 0) {
            return `
                <div class="mistake-chart-empty">
                    <i class="fa-solid fa-chart-column"></i>
                    <strong>No Mistakes Recorded</strong>
                    <span>There are no mistakes in the selected period.</span>
                </div>
            `;
        }

        const maxValue = Math.max(...data.map(item => item.count), 1);
        const height = 370;
        const left = 66;
        const right = 28;
        const top = 38;
        const bottom = 112;
        const plotHeight = height - top - bottom;

        // Wider columns and horizontal scrolling keep long rankings readable.
        const slotWidth = data.length > 18 ? 68 : data.length > 10 ? 78 : 92;
        const width = Math.max(680, left + right + data.length * slotWidth);
        const barWidth = Math.min(46, Math.max(25, slotWidth * 0.56));

        // Human-friendly Y-axis intervals (1, 2, 5, 10, 20, 50, 100...).
        const roughStep = maxValue / 5;
        const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(roughStep, 1))));
        const normalized = roughStep / magnitude;
        const step = (normalized <= 1 ? 1 :
            normalized <= 2 ? 2 :
            normalized <= 5 ? 5 : 10) * magnitude;
        const roundedMax = Math.max(step * 5, Math.ceil(maxValue / step) * step);
        const tickCount = 5;

        let gridHTML = "";

        for (let i = 0; i <= tickCount; i++) {
            const value = roundedMax - (roundedMax / tickCount) * i;
            const y = top + (plotHeight / tickCount) * i;

            gridHTML += `
                <line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"
                    class="mistake-chart-grid-line" />
                <text x="${left - 12}" y="${y + 4}" text-anchor="end"
                    class="mistake-chart-axis-label">${Math.round(value).toLocaleString()}</text>
            `;
        }

        const barsHTML = data.map((item, index) => {
            const x = left + index * slotWidth + (slotWidth - barWidth) / 2;
            const barHeight = item.count > 0
                ? Math.max(3, (item.count / roundedMax) * plotHeight)
                : 0;
            const y = top + plotHeight - barHeight;
            const centerX = x + barWidth / 2;
            const categoryY = top + plotHeight + 22;
            const percentage = ((item.count / total) * 100).toFixed(1);

            return `
                <g class="mistake-chart-column" tabindex="0" role="img"
                    aria-label="${escapeHTML(item.name)}: ${item.count} mistakes, ${percentage}%">
                    <title>${escapeHTML(item.name)} — ${item.count.toLocaleString()} mistakes (${percentage}%)</title>
                    <rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}"
                        rx="6" class="mistake-chart-bar chart-color-${index % 6}" />
                    <text x="${centerX}" y="${Math.max(top + 16, y - 10)}"
                        text-anchor="middle" class="mistake-chart-value">
                        ${item.count.toLocaleString()}
                    </text>
                    <text x="${centerX}" y="${categoryY}" text-anchor="end"
                        transform="rotate(-45 ${centerX} ${categoryY})"
                        class="mistake-chart-category">${escapeHTML(item.name)}</text>
                </g>
            `;
        }).join("");

        return `
            <div class="mistake-stat-chart" data-chart-id="${escapeHTML(options.id || "mistake-chart")}">
                <div class="mistake-chart-summary">
                    <div>
                        <span class="mistake-chart-summary-label">${escapeHTML(chartLabel)}</span>
                        <strong>${total.toLocaleString()}</strong>
                        <small>Total Mistakes</small>
                    </div>
                    <div class="mistake-chart-summary-count">
                        <span>Categories</span>
                        <strong>${data.length.toLocaleString()}</strong>
                    </div>
                </div>

                <div class="mistake-chart-scroll" tabindex="0"
                    aria-label="Scrollable ${escapeHTML(chartLabel)} chart">
                    <svg class="mistake-chart-svg"
                        viewBox="0 0 ${width} ${height}"
                        width="${width}" height="${height}"
                        role="img" aria-label="${escapeHTML(chartLabel)} column chart">
                        ${gridHTML}
                        <line x1="${left}" y1="${top + plotHeight}"
                            x2="${width - right}" y2="${top + plotHeight}"
                            class="mistake-chart-axis-line" />
                        ${barsHTML}
                    </svg>
                </div>

                <div class="mistake-chart-footer">
                    <span><i class="fa-solid fa-chart-column"></i> Mistake Count</span>
                    <span><i class="fa-solid fa-arrow-down-wide-short"></i> Highest to Lowest</span>
                    <span>Scroll horizontally to view all</span>
                </div>
            </div>
        `;
    }

    // ==========================================
    // LOADING
    // ==========================================

    function loadingHTML() {

        return `
            <div class="mistake-loading">
                <span class="mistake-spinner"></span>
                Loading reports...
            </div>
        `;

    }

    // ==========================================
    // SAFE URL
    // ==========================================

    function safeURL(value) {

        const text = String(value || "").trim();

        if (!text) return "";

        try {

            const url = new URL(
                /^https?:\/\//i.test(text)
                    ? text
                    : "https://" + text
            );

            if (
                url.protocol === "https:" ||
                url.protocol === "http:"
            ) {
                return url.href;
            }

        } catch (error) {}

        return "";

    }

    // ==========================================
    // HTML ESCAPE
    // ==========================================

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

    // ==========================================
    // ZENTRIX PAGE INTEGRATION
    // ==========================================

    window.MISTAKE_REPORT = {

        load: function () {

            if (!mistakeInitialized) {
                mistakeInitialized = true;
                loadCurrentMode();
            }

        },

        refresh: function () {
            loadCurrentMode(true);
        }

    };

})();
