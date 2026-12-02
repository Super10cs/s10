
document.addEventListener("DOMContentLoaded", function () {

    // ==========================================
    // SUPER10 ZENTRIX
    // MAIN DASHBOARD + MEMBER SEARCH
    // Soft Cream + Gold Theme
    // ==========================================

    const STAFF_API_URL =
        "https://script.google.com/macros/s/AKfycbz9lQxVpiEDH1gNcSmVpVZiiB-r3BnCw7W_5WITBuO9IX4Q61chMU49ScanrBGw21ih/exec";

    const menuItems = document.querySelectorAll(".menu-item");
    const pageSections = document.querySelectorAll(".page-section");
    const pageTitle = document.querySelector(".breadcrumb strong");
    const sidebar = document.querySelector(".sidebar");

    const staffFindInput = document.getElementById("staffFindInput");
    const staffFindButton = document.getElementById("staffFindButton");
    const staffFindResults = document.getElementById("staffFindResults");
    const staffFindStatus = document.getElementById("staffFindStatus");

    let allStaffData = [];
    let searchTimer = null;
    let searchSequence = 0;
    let staffLoaded = false;
    let staffLoadPromise = null;

    const pages = {
        overall: "Dashboard",
        member: "MEMBER",
    "mistake-check": "MISTAKE REPORT",
        payment: "PAYMENT",
        schedule: "SCHEDULE",
        important: "IMPORTANT",
        "live-search": "LIVE Search",
        "live-pending": "LIVE Pending",
        "agent-summary": "AGENT SUMMARY",
        "bonus-summary": "BONUS SUMMARY",
        "game-search": "GAME SEARCH"
    };

    // ==========================================
    // HELPER FUNCTIONS
    // ==========================================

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

    function normalizeKey(value) {
        return String(value || "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
    }

    function getField(staff, possibleNames) {
        if (!staff) return "";

        const keys = Object.keys(staff);

        for (const name of possibleNames) {
            const expected = normalizeKey(name);

            const foundKey = keys.find(function (key) {
                return normalizeKey(key) === expected;
            });

            if (foundKey !== undefined && staff[foundKey] != null) {
                return staff[foundKey];
            }
        }

        return "";
    }

    function getStaffName(staff) {
        return getField(staff, [
            "csName",
            "CS Name",
            "name",
            "staffName"
        ]);
    }

    function getPSD(staff) {
        return getField(staff, [
            "psdId",
            "PSD ID",
            "psd",
            "id"
        ]);
    }

    function getOffice(staff) {
        return getField(staff, [
            "office",
            "Office",
            "Office Location",
            "Office Locaton"
        ]);
    }

    function getPosition(staff) {
        return getField(staff, [
            "position",
            "STAFF Position",
            "staffPosition"
        ]);
    }

    function getMSID(staff) {
        return getField(staff, [
            "msTeamId",
            "STAFF MS Team ID",
            "MS Team ID"
        ]);
    }

    function getICX(staff) {
        return getField(staff, [
            "icxAgent",
            "ICX Agent"
        ]);
    }

    function getGroup(staff) {
        return getField(staff, [
            "group",
            "Group"
        ]);
    }

    function getActive(staff) {
        return getField(staff, [
            "active",
            "Active",
            "status"
        ]);
    }

    function isActive(staff) {
        const value = String(getActive(staff))
            .toLowerCase()
            .trim();

        return [
            "true",
            "active",
            "yes",
            "1"
        ].includes(value);
    }

    function displayValue(value) {
        if (value === null || value === undefined || String(value).trim() === "") {
            return "Not Available";
        }

        return String(value);
    }

    // ==========================================
    // API REQUEST
    // ==========================================

    function requestStaffAPI(params = {}) {

        return new Promise(function (resolve, reject) {

            const callbackName =
                "zentrixCallback_" +
                Date.now() +
                "_" +
                Math.floor(Math.random() * 100000);

            const query = new URLSearchParams({
                ...params,
                action: "members",
                callback: callbackName
            });

            const script = document.createElement("script");

            let timeout;

            function cleanup() {
                delete window[callbackName];

                if (script.parentNode) {
                    script.parentNode.removeChild(script);
                }

                clearTimeout(timeout);
            }

            window[callbackName] = function (result) {

                cleanup();

                if (!result || result.success !== true) {
                    reject(new Error(
                        result?.message || "Unable to load staff data."
                    ));
                    return;
                }

                resolve(result);
            };

            script.onerror = function () {
                cleanup();
                reject(new Error("Staff API connection failed."));
            };

            timeout = setTimeout(function () {
                cleanup();
                reject(new Error("Staff API request timed out."));
            }, 20000);

            script.src =
                STAFF_API_URL +
                (STAFF_API_URL.includes("?") ? "&" : "?") +
                query.toString();

            document.body.appendChild(script);
        });
    }

    // ==========================================
    // LOAD STAFF DIRECTORY
    // ==========================================

    async function loadStaffMembers(forceReload = false) {

        if (staffLoaded && !forceReload) {
            return allStaffData;
        }

        // Reuse the ongoing request instead of starting duplicates.
        if (staffLoadPromise) {
            return staffLoadPromise;
        }

        staffLoadPromise = (async function () {

            if (staffFindStatus) {
                staffFindStatus.textContent =
                    "Loading staff information...";
            }

            try {

                const result = await requestStaffAPI();

                allStaffData = Array.isArray(result.data)
                    ? result.data
                    : [];

                staffLoaded = true;

                console.log("ZENTRIX Staff Loaded:", allStaffData);
                console.log("Staff Summary:", result.summary);

                if (staffFindStatus) {
                    staffFindStatus.textContent =
                        allStaffData.length +
                        " staff records loaded. Enter PSD ID or Staff Name.";
                }

                return allStaffData;

            } catch (error) {

                console.error("Staff API Error:", error);

                staffLoaded = false;

                if (staffFindStatus) {
                    staffFindStatus.textContent =
                        "Unable to load staff data: " + error.message;
                }

                return null;

            } finally {
                staffLoadPromise = null;
            }

        })();

        return staffLoadPromise;
    }

    // ==========================================
    // SEARCH MATCH SCORE
    // ==========================================

    function getMatchScore(staff, keyword) {

        const psd = String(getPSD(staff))
            .toLowerCase()
            .trim();

        const name = String(getStaffName(staff))
            .toLowerCase()
            .trim();

        const search = keyword.toLowerCase().trim();

        if (psd === search || name === search) {
            return 100;
        }

        if (psd.startsWith(search) || name.startsWith(search)) {
            return 80;
        }

        if (psd.includes(search) || name.includes(search)) {
            return 60;
        }

        const words = search.split(/\s+/).filter(Boolean);

        if (words.length > 1) {

            const combined = name + " " + psd;

            if (words.every(word => combined.includes(word))) {
                return 40;
            }
        }

        return 0;
    }

    // ==========================================
    // HIDE STAFF DETAILS
    // ==========================================

    function hideStaffDetails() {

        const details =
            document.getElementById("staffDetailsContainer");

        if (details) {
            details.hidden = true;
        }
    }


    // ==========================================
    // SEARCH STAFF - LIVE LETTER BY LETTER
    // ==========================================

    async function searchStaff() {

        const currentSearch = ++searchSequence;

        if (!staffFindInput || !staffFindResults) return;

        const keyword = staffFindInput.value.trim();

        if (!keyword) {

            staffFindResults.innerHTML = "";
            hideStaffDetails();

            if (staffFindStatus) {
                staffFindStatus.textContent =
                    "Enter PSD ID or Staff Name.";
            }

            return;
        }

        hideStaffDetails();
        staffFindResults.innerHTML = "";

        if (staffFindStatus) {
            staffFindStatus.textContent = "Searching...";
        }

        const data = await loadStaffMembers();

        // Prevent old search results from replacing newer results.
        if (currentSearch !== searchSequence) return;

        if (!data) return;

        const matched = data
            .map(function (staff) {
                return {
                    staff: staff,
                    score: getMatchScore(staff, keyword)
                };
            })
            .filter(item => item.score > 0)
            .sort(function (a, b) {

                if (b.score !== a.score) {
                    return b.score - a.score;
                }

                return String(getStaffName(a.staff))
                    .localeCompare(String(getStaffName(b.staff)));
            });

        const exact = matched.filter(item => item.score === 100);
        const similar = matched.filter(item => item.score < 100);

        if (matched.length === 0) {

            if (staffFindStatus) {
                staffFindStatus.textContent = "No matching staff found.";
            }

            staffFindResults.innerHTML = `
                <div class="staff-empty-result">
                    <i class="fa-solid fa-user-slash"></i>
                    <span>No Staff Found</span>
                    <small>Try another PSD ID or Staff Name.</small>
                </div>
            `;

            return;
        }

        if (staffFindStatus) {
            staffFindStatus.textContent =
                matched.length + " matching staff member(s) found.";
        }

        let html = "";

        if (exact.length > 0) {

            html += `
                <div class="staff-result-section">
                    <h3 class="staff-result-heading">
                        Exact Match
                        <span>${exact.length}</span>
                    </h3>

                    <div class="staff-result-list">
                        ${exact.map(item =>
                            createStaffResult(item.staff, "Exact")
                        ).join("")}
                    </div>
                </div>
            `;
        }

        if (similar.length > 0) {

            html += `
                <div class="staff-result-section">
                    <h3 class="staff-result-heading">
                        Similar Results
                        <span>${similar.length}</span>
                    </h3>

                    <div class="staff-result-list">
                        ${similar.map(item =>
                            createStaffResult(item.staff, "Similar")
                        ).join("")}
                    </div>
                </div>
            `;
        }

        staffFindResults.innerHTML = html;

        staffFindResults
            .querySelectorAll("[data-staff-index]")
            .forEach(function (item) {

                item.addEventListener("click", function () {

                    const index = Number(this.dataset.staffIndex);
                    const staff = allStaffData[index];

                    if (staff) {
                        showStaffDetails(staff);
                    }
                });
            });
    }

    // ==========================================
    // COMPACT STAFF SEARCH RESULT
    // ==========================================

    function createStaffResult(staff, matchType) {

        const index = allStaffData.indexOf(staff);

        const name = getStaffName(staff) || "Unknown Staff";
        const psd = getPSD(staff) || "Not Available";
        const office = getOffice(staff) || "Not Available";
        const group = getGroup(staff) || "Not Available";

        return `
            <button
                type="button"
                class="staff-result-item"
                data-staff-index="${index}"
                aria-label="View ${escapeHTML(name)} details"
            >

                <span class="staff-result-number">
                    ${index + 1}
                </span>

                <span class="staff-result-info">

                    <strong>${escapeHTML(name)}</strong>

                    <span>
                        PSD: ${escapeHTML(psd)}
                        &nbsp;·&nbsp;
                        ${escapeHTML(office)}
                        &nbsp;·&nbsp;
                        ${escapeHTML(group)}
                    </span>

                </span>

                <span class="staff-result-meta">

                    <small class="staff-match-label">
                        ${escapeHTML(matchType)}
                    </small>

                    <small class="${isActive(staff) ? "staff-active" : "staff-inactive"}">
                        ${isActive(staff) ? "ACTIVE" : "INACTIVE"}
                    </small>

                </span>

                <i class="fa-solid fa-chevron-right"></i>

            </button>
        `;
    }

    // ==========================================
    // BRAND UID GETTER
    // ==========================================

    function getBrandUID(staff, brand) {

        const aliases = {
            "Super BO": ["Super BO", "SuperBO", "SUPER BO"],
            "DP": ["DP"],
            "KV": ["KV"],
            "HB": ["HB"],
            "JB": ["JB"],
            "JWAY": ["JWAY"],
            "SB": ["SB"],
            "SLB": ["SLB"],
            "BJDB": ["BJDB"],
            "BN": ["BN"],
            "BDVegas": ["BDVegas", "BD Vegas"],
            "CPC88": ["CPC88"],
            "BetVisa": ["BetVisa", "Bet Visa"],
            "Deshi777": ["Deshi777", "Deshi 777"],
            "TuneGaming": ["TuneGaming", "Tune Gaming", "TNG"]
        };

        const names = aliases[brand] || [brand];

        const directValue = getField(staff, names);

        if (directValue !== "") {
            return directValue;
        }

        const nested = getField(staff, [
            "brands",
            "brandUIDs",
            "brandUids"
        ]);

        if (nested && typeof nested === "object") {
            return getField(nested, names);
        }

        return "";
    }

    // ==========================================
    // SHOW STAFF DETAILS
    // ==========================================

    function showStaffDetails(staff) {

        if (!staff) return;

        const fields = {

            psdId: getPSD(staff),
            csName: getStaffName(staff),
            office: getOffice(staff),
            position: getPosition(staff),
            msTeamId: getMSID(staff),
            icxAgent: getICX(staff),
            memberGroup: getGroup(staff),
            memberStatus: isActive(staff) ? "ACTIVE" : "INACTIVE",

            uidSuperBO: getBrandUID(staff, "Super BO"),
            uidDP: getBrandUID(staff, "DP"),
            uidKV: getBrandUID(staff, "KV"),
            uidHB: getBrandUID(staff, "HB"),
            uidJB: getBrandUID(staff, "JB"),
            uidJWAY: getBrandUID(staff, "JWAY"),
            uidSB: getBrandUID(staff, "SB"),
            uidSLB: getBrandUID(staff, "SLB"),
            uidBJDB: getBrandUID(staff, "BJDB"),
            uidBN: getBrandUID(staff, "BN"),
            uidBDVEGAS: getBrandUID(staff, "BDVegas"),
            uidCPC88: getBrandUID(staff, "CPC88"),
            uidBetVisa: getBrandUID(staff, "BetVisa"),
            uidDESHI777: getBrandUID(staff, "Deshi777"),
            uidTNG: getBrandUID(staff, "TuneGaming")
        };

        Object.entries(fields).forEach(function ([id, value]) {

            const input = document.getElementById(id);

            if (input) {
                input.value = displayValue(value);
                input.readOnly = true;
            }
        });

        const details =
            document.getElementById("staffDetailsContainer");

        if (details) {

            details.hidden = false;

            details.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }


    // ==========================================
    // LIVE SEARCH EVENTS
    // ==========================================

    if (staffFindButton) {
        staffFindButton.addEventListener("click", function () {
            clearTimeout(searchTimer);
            searchStaff();
        });
    }

    if (staffFindInput) {

        staffFindInput.addEventListener("input", function () {

            clearTimeout(searchTimer);

            searchTimer = setTimeout(function () {
                searchStaff();
            }, 150);

        });

        staffFindInput.addEventListener("keydown", function (event) {

            if (event.key === "Enter") {
                event.preventDefault();
                clearTimeout(searchTimer);
                searchStaff();
            }

            if (event.key === "Escape") {

                clearTimeout(searchTimer);

                searchSequence++;

                staffFindInput.value = "";
                staffFindResults.innerHTML = "";

                hideStaffDetails();

                if (staffFindStatus) {
                    staffFindStatus.textContent = "";
                }
            }
        });
    }

    // ==========================================
    // MOBILE MENU
    // ==========================================

    let menuToggle = document.getElementById("menuToggle");

    if (!menuToggle) {

        menuToggle = document.createElement("button");

        menuToggle.id = "menuToggle";
        menuToggle.className = "mobile-menu-toggle";
        menuToggle.type = "button";
        menuToggle.setAttribute("aria-label", "Toggle navigation");
        menuToggle.setAttribute("aria-expanded", "false");

        menuToggle.innerHTML =
            '<i class="fa-solid fa-bars"></i>';

        const topbarLeft = document.querySelector(".topbar-left");

        if (topbarLeft) {
            topbarLeft.prepend(menuToggle);
        }
    }

    // ==========================================
    // PAGE SWITCHING
    // ==========================================

    function showPage(pageName, updateHistory = true) {

        if (!pages[pageName]) {
            pageName = "overall";
        }

        // Hide every page first.
        pageSections.forEach(function (section) {
            section.hidden = true;
        });

        // Show selected page.
        const selectedSection = document.getElementById(pageName);

        if (selectedSection) {
            selectedSection.hidden = false;
        }

        // Sidebar active state.
        menuItems.forEach(function (item) {

            const href = item.getAttribute("href") || "";
            const itemPage = href.replace("#", "");

            const active = itemPage === pageName;

            item.classList.toggle("active", active);

            if (active) {
                item.setAttribute("aria-current", "page");
            } else {
                item.removeAttribute("aria-current");
            }
        });

        // Page title.
        if (pageTitle) {
            pageTitle.textContent = pages[pageName];
        }

        // Close mobile sidebar.
        if (sidebar) {
            sidebar.classList.remove("sidebar-open");
        }

        if (menuToggle) {
            menuToggle.setAttribute("aria-expanded", "false");
        }

        // Browser URL.
        if (updateHistory) {

            const newHash = "#" + pageName;

            if (window.location.hash !== newHash) {
                history.pushState(null, "", newHash);
            }
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

        // Load staff directory when opening Member page.
        if (pageName === "member") {
            loadStaffMembers();
        }

        // Load Mistake Report when opening its page.
        if (pageName === "mistake-check") {

            if (
                window.MISTAKE_REPORT &&
                typeof window.MISTAKE_REPORT.load === "function"
            ) {
                window.MISTAKE_REPORT.load();
            }
        }


    }


    // ==========================================
    // SIDEBAR NAVIGATION
    // ==========================================

    menuItems.forEach(function (item) {

        item.addEventListener("click", function (event) {

            event.preventDefault();

            const href = this.getAttribute("href") || "";
            const pageName = href.replace("#", "");

            showPage(pageName);
        });
    });

    // ==========================================
    // OVERVIEW CARDS
    // ==========================================

    document.querySelectorAll(".overview-card").forEach(function (card) {

        card.addEventListener("click", function (event) {

            const href = this.getAttribute("href");

            if (!href || !href.startsWith("#")) return;

            event.preventDefault();

            const pageName = href.replace("#", "");

            showPage(pageName);
        });
    });

    // ==========================================
    // MOBILE SIDEBAR TOGGLE
    // ==========================================

    if (menuToggle && sidebar) {

        menuToggle.addEventListener("click", function () {

            const isOpen =
                sidebar.classList.toggle("sidebar-open");

            menuToggle.setAttribute(
                "aria-expanded",
                String(isOpen)
            );
        });
    }

    document.addEventListener("click", function (event) {

        if (!sidebar || !menuToggle) return;

        const clickedSidebar = sidebar.contains(event.target);
        const clickedToggle = menuToggle.contains(event.target);

        if (
            window.innerWidth <= 650 &&
            !clickedSidebar &&
            !clickedToggle
        ) {

            sidebar.classList.remove("sidebar-open");

            menuToggle.setAttribute(
                "aria-expanded",
                "false"
            );
        }
    });

    // ==========================================
    // BROWSER BACK / FORWARD
    // ==========================================

    window.addEventListener("popstate", function () {

        const currentPage =
            window.location.hash.replace("#", "");

        showPage(currentPage, false);
    });

    // ==========================================
    // INITIAL PAGE
    // ==========================================

    const initialPage =
        window.location.hash.replace("#", "");

    showPage(
        pages[initialPage] ? initialPage : "overall",
        false
    );

    // ==========================================
    // GLOBAL FUNCTIONS
    // ==========================================

    window.ZENTRIX = {

        loadStaffMembers: loadStaffMembers,

        searchStaff: searchStaff,

        getStaffData: function () {
            return allStaffData;
        },

        showStaffDetails: showStaffDetails,

        hideStaffDetails: hideStaffDetails,

        showPage: showPage
    };

});
