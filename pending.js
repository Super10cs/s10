
/*******************************************************
 * SUPER10 ZENTRIX
 * LIVE PENDING - FRONTEND JAVASCRIPT
 *
 * FEATURES:
 * 1. ALL BRAND Pending Summary
 * 2. Individual Brand Pending Tables
 * 3. Instant Reference ID Popup
 * 4. Copy Individual Reference ID
 * 5. Copy All Reference IDs
 * 6. Copy Picture for Each Table
 * 7. Refresh Data
 * 8. Modal Close / Escape
 *
 * REFERENCE POPUP:
 * Uses already loaded pendingData.
 * No extra API request on count click.
 *******************************************************/


/* ================================================
   CURRENT BRAND
================================================ */

function getPendingCurrentBrand() {

    if (typeof currentBrand !== "undefined") {
        return currentBrand;
    }

    if (typeof window.currentBrand !== "undefined") {
        return window.currentBrand;
    }

    return "S10";
}


/* ================================================
   API CONFIG
================================================ */

const PENDING_API_URL =
    window.ZENTRIX_API_URL ||
    window.API_URL ||
    "https://script.google.com/macros/s/AKfycbz9lQxVpiEDH1gNcSmVpVZiiB-r3BnCw7W_5WITBuO9IX4Q61chMU49ScanrBGw21ih/exec";


/* ================================================
   STATUS CONFIG
================================================ */

const PENDING_STATUS_CONFIG = [

    {
        key: "Blank",
        label: "Blank"
    },

    {
        key: "PG-Processing",
        label: "PG-Processing"
    },

    {
        key: "CS-Refund",
        label: "CS-Refund"
    },

    {
        key: "CS-Provide Video",
        label: "CS-Provide Video"
    },

    {
        key: "CS-Wrong walletdeposit / invalidDeposit",
        label: "CS-Wrong walletdeposit / invalidDeposit"
    }

];


/* ================================================
   GLOBAL VARIABLES
================================================ */

let pendingData = null;

let pendingRequestSequence = 0;

window.pendingCurrentReferences = [];


/* ================================================
   HTML ESCAPE
================================================ */

function pendingEscapeHTML(value) {

    return String(value == null ? "" : value)

        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


/* ================================================
   NUMBER FORMAT
================================================ */

function pendingNumber(value) {

    return Number(value || 0).toLocaleString("en-US");

}


/* ================================================
   JSONP REQUEST
================================================ */

function pendingJsonpRequest(params) {

    return new Promise(function(resolve, reject) {

        const callbackName =
            "pendingCallback_" +
            Date.now() +
            "_" +
            Math.floor(Math.random() * 100000);


        const query = new URLSearchParams({

            ...params,

            callback: callbackName,

            _: Date.now()

        });


        const script = document.createElement("script");

        let completed = false;


        function cleanup() {

            if (script.parentNode) {
                script.parentNode.removeChild(script);
            }

            try {

                delete window[callbackName];

            } catch (e) {

                window[callbackName] = undefined;

            }

        }


        const timer = setTimeout(function() {

            if (completed) return;

            completed = true;

            cleanup();

            reject(
                new Error("API request timeout. Please try again.")
            );

        }, 30000);


        window[callbackName] = function(response) {

            if (completed) return;

            completed = true;

            clearTimeout(timer);

            cleanup();


            if (!response || response.success !== true) {

                reject(

                    new Error(

                        response && response.message
                            ? response.message
                            : "Invalid API response."

                    )

                );

                return;
            }


            resolve(response);

        };


        script.onerror = function() {

            if (completed) return;

            completed = true;

            clearTimeout(timer);

            cleanup();

            reject(
                new Error("Google Sheet connection failed.")
            );

        };


        script.src =

            PENDING_API_URL +

            (PENDING_API_URL.includes("?") ? "&" : "?") +

            query.toString();


        document.head.appendChild(script);

    });

}


/* ================================================
   LOAD LIVE PENDING DATA
================================================ */

async function loadLivePending() {

    const section = document.getElementById("live-pending");

    if (!section) return;


    const container =
        section.querySelector(".live-pending-container");

    if (!container) return;


    container.innerHTML = `

        <div class="pending-loading">

            <i class="fa-solid fa-spinner fa-spin"></i>

            <span>Loading LIVE Pending Data...</span>

        </div>

    `;


    try {

        /*
         * Only one initial data request.
         * This response must include references.
         */

        const response = await pendingJsonpRequest({

            action: "pending"

        });


        pendingData = response;


        renderLivePending();


    } catch (error) {

        console.error("LIVE PENDING ERROR:", error);


        container.innerHTML = `

            <div class="pending-error">

                <i class="fa-solid fa-triangle-exclamation"></i>

                <h3>LIVE Pending Loading Failed</h3>

                <p>
                    ${pendingEscapeHTML(error.message)}
                </p>

                <button
                    type="button"
                    class="pending-retry-btn"
                    id="pending-retry-btn"
                >

                    <i class="fa-solid fa-rotate-right"></i>

                    Try Again

                </button>

            </div>

        `;


        const retry =
            document.getElementById("pending-retry-btn");


        if (retry) {

            retry.addEventListener(
                "click",
                loadLivePending
            );

        }

    }

}


/* ================================================
   MAIN RENDER
================================================ */

function renderLivePending() {

    const section = document.getElementById("live-pending");

    if (!section || !pendingData) return;


    const container =
        section.querySelector(".live-pending-container");

    if (!container) return;


    const brands = pendingData.brands || [];


    const updated = pendingData.updatedAt

        ? new Date(
            pendingData.updatedAt
        ).toLocaleString()

        : "Recently";


    container.innerHTML = `

        <!-- TOOLBAR -->

        <div class="pending-toolbar">

            <div class="pending-toolbar-info">

                <span class="pending-live-indicator"></span>

                <strong>LIVE DATA</strong>

                <span class="pending-updated">

                    Updated: ${pendingEscapeHTML(updated)}

                </span>

            </div>


            <button
                type="button"
                class="pending-refresh-btn"
                id="pending-refresh-btn"
            >

                <i class="fa-solid fa-rotate-right"></i>

                Refresh

            </button>

        </div>


        <!-- ALL BRAND -->

        ${renderAllBrandTable()}


        <!-- INDIVIDUAL BRAND TABLES -->

        <div class="pending-brand-grid">

            ${brands.map(function(brand, index) {

                return renderIndividualBrandTable(
                    brand,
                    index
                );

            }).join("")}

        </div>


        <!-- REFERENCE MODAL -->

        <div
            class="pending-modal"
            id="pending-reference-modal"
            aria-hidden="true"
        >

            <div
                class="pending-modal-backdrop"
                data-pending-close="true"
            ></div>


            <div
                class="pending-modal-box"
                role="dialog"
                aria-modal="true"
            >

                <!-- HEADER -->

                <div class="pending-modal-header">

                    <div class="pending-modal-heading">

                        <span class="pending-modal-eyebrow">

                            REFERENCE DETAILS

                        </span>

                        <h3 id="pending-modal-title">

                            Reference IDs

                        </h3>

                        <p id="pending-modal-subtitle"></p>

                    </div>


                    <button
                        type="button"
                        class="pending-modal-close"
                        id="pending-modal-close"
                        aria-label="Close popup"
                    >

                        <i class="fa-solid fa-xmark"></i>

                    </button>

                </div>


                <!-- MODAL TOOLBAR -->

                <div class="pending-modal-toolbar">

                    <div
                        class="pending-modal-count"
                        id="pending-modal-count"
                    >

                        0 References

                    </div>


                    <button
                        type="button"
                        class="pending-copy-all-btn"
                        id="pending-copy-all-btn"
                        disabled
                    >

                        <i class="fa-regular fa-copy"></i>

                        Copy All

                    </button>

                </div>


                <!-- REFERENCE LIST -->

                <div
                    class="pending-modal-reference-list"
                    id="pending-modal-reference-list"
                ></div>


            </div>

        </div>

    `;


    /* =========================================
       REFRESH BUTTON
    ========================================= */

    const refresh =
        document.getElementById("pending-refresh-btn");


    if (refresh) {

        refresh.addEventListener(
            "click",
            loadLivePending
        );

    }


    /* =========================================
       COUNT BUTTONS
    ========================================= */

    container
        .querySelectorAll(".pending-count-btn")
        .forEach(function(button) {

            button.addEventListener("click", function() {

                if (button.disabled) return;


                openPendingReferencePopup(

                    button.dataset.brand,

                    button.dataset.method,

                    button.dataset.status

                );

            });

        });


    /* =========================================
       COPY PICTURE BUTTONS
    ========================================= */

    container
        .querySelectorAll(".pending-copy-picture")
        .forEach(function(button) {

            button.addEventListener("click", function() {

                copyPendingTablePicture(

                    button.dataset.target,

                    button

                );

            });

        });


    /* =========================================
       CLOSE MODAL BUTTON
    ========================================= */

    const closeButton =
        document.getElementById("pending-modal-close");


    if (closeButton) {

        closeButton.addEventListener(
            "click",
            closePendingModal
        );

    }


    /* =========================================
       BACKDROP CLOSE
    ========================================= */

    container
        .querySelectorAll("[data-pending-close='true']")
        .forEach(function(element) {

            element.addEventListener(
                "click",
                closePendingModal
            );

        });


    /* =========================================
       COPY ALL REFERENCES
    ========================================= */

    const copyAllButton =
        document.getElementById("pending-copy-all-btn");


    if (copyAllButton) {

        copyAllButton.addEventListener("click", function() {

            copyAllPendingReferences(copyAllButton);

        });

    }

}


/* ================================================
   COPY ACTION BAR
================================================ */

function renderPendingActionBar(tableId, label) {

    return `

        <div class="pending-action-bar">

            <div class="pending-action-label">

                <i class="fa-solid fa-table"></i>

                ${pendingEscapeHTML(label)}

            </div>


            <button

                type="button"

                class="pending-copy-picture"

                data-target="${pendingEscapeHTML(tableId)}"

                title="Copy ${pendingEscapeHTML(label)} as picture"

            >

                <i class="fa-solid fa-camera"></i>

                Copy Picture

            </button>

        </div>

    `;

}


/* ================================================
   ALL BRAND TABLE
================================================ */

function renderAllBrandTable() {

    const allBrand = pendingData.allBrand || {};

    const rows = allBrand.rows || [];

    const tableId = "pending-table-allbrand";


    return `

        <section class="pending-table-section pending-allbrand-section">


            ${renderPendingActionBar(
                tableId,
                "ALL BRAND REPORT"
            )}


            <div
                class="pending-table-card pending-allbrand-card"
                id="${tableId}"
            >


                <div class="pending-table-heading">

                    <div class="pending-heading-left">

                        <span class="pending-heading-icon">

                            <i class="fa-solid fa-layer-group"></i>

                        </span>


                        <div>

                            <h2>ALL BRAND</h2>

                            <p>All 12 Brands Pending Overview</p>

                        </div>

                    </div>


                    <span class="pending-total-badge">

                        ${pendingNumber(allBrand.total)}
                        Total Pending

                    </span>

                </div>


                <div class="pending-table-scroll">

                    <table class="pending-table pending-allbrand-table">

                        ${renderTableHeader("Brand")}


                        <tbody>

                            ${rows.map(function(row) {

                                return renderPendingRow(
                                    row,
                                    "S10",
                                    row.brand,
                                    true
                                );

                            }).join("")}

                        </tbody>


                        <tfoot>

                            ${renderTotalRow(
                                allBrand,
                                "ALL BRAND TOTAL"
                            )}

                        </tfoot>

                    </table>

                </div>

            </div>

        </section>

    `;

}


/* ================================================
   INDIVIDUAL BRAND TABLE
================================================ */

function renderIndividualBrandTable(brand, index) {

    const data =
        pendingData.brandData &&
        pendingData.brandData[brand];


    if (!data) return "";


    const tableId =
        "pending-table-brand-" + index;


    return `

        <section class="pending-table-section">


            ${renderPendingActionBar(
                tableId,
                brand + " REPORT"
            )}


            <div

                class="pending-table-card pending-brand-card"

                id="${tableId}"

                data-brand="${pendingEscapeHTML(brand)}"

            >


                <div class="pending-table-heading">

                    <div class="pending-heading-left">

                        <span class="pending-heading-icon">

                            <i class="fa-solid fa-building"></i>

                        </span>


                        <div>

                            <h2>${pendingEscapeHTML(brand)}</h2>

                            <p>Payment Method Pending Summary</p>

                        </div>

                    </div>


                    <span class="pending-total-badge">

                        ${pendingNumber(data.total)}

                        Total Pending

                    </span>

                </div>


                <div class="pending-table-scroll">

                    <table class="pending-table">


                        ${renderTableHeader("Payment Method")}


                        <tbody>

                            ${(pendingData.paymentMethods || [])
                                .map(function(method) {

                                    const payment =
                                        data.paymentMethods[method];

                                    return renderPendingRow(
                                        payment,
                                        brand,
                                        method,
                                        false
                                    );

                                }).join("")}

                        </tbody>


                        <tfoot>

                            ${renderTotalRow(
                                data,
                                "TOTAL"
                            )}

                        </tfoot>


                    </table>

                </div>

            </div>

        </section>

    `;

}


/* ================================================
   TABLE HEADER
================================================ */

function renderTableHeader(firstColumn) {

    return `

        <thead>

            <tr>

                <th class="pending-first-column">

                    ${pendingEscapeHTML(firstColumn)}

                </th>


                <th>

                    Total<br>Pending

                </th>


                <th>

                    Blank

                </th>


                <th>

                    PG-<br>Processing

                </th>


                <th>

                    CS-<br>Refund

                </th>


                <th>

                    CS-<br>Provide Video

                </th>


                <th>

                    CS-Wrong<br>walletdeposit /<br>invalidDeposit

                </th>

            </tr>

        </thead>

    `;

}


/* ================================================
   TABLE ROW
================================================ */

function renderPendingRow(row, brand, method, isAllBrand) {

    row = row || {};


    const label = isAllBrand
        ? row.brand
        : method;


    const total = Number(row.total || 0);


    let html = `

        <tr>

            <td class="pending-first-column">

                <strong>

                    ${pendingEscapeHTML(label)}

                </strong>

            </td>


            <td class="pending-total-cell">

                ${pendingNumber(total)}

            </td>

    `;


    PENDING_STATUS_CONFIG.forEach(function(status) {


        const count = Number(

            row.statuses && row.statuses[status.key]

                ? row.statuses[status.key]

                : 0

        );


        html += `

            <td>

                <button

                    type="button"

                    class="pending-count-btn ${
                        count > 0
                            ? "has-count"
                            : "zero-count"
                    }"

                    data-brand="${pendingEscapeHTML(brand)}"

                    data-method="${pendingEscapeHTML(method)}"

                    data-status="${pendingEscapeHTML(status.key)}"

                    ${count === 0 ? "disabled" : ""}

                    title="Show ${pendingEscapeHTML(status.key)} Reference IDs"

                >

                    ${pendingNumber(count)}

                </button>

            </td>

        `;

    });


    return html + "</tr>";

}


/* ================================================
   TOTAL ROW
================================================ */

function renderTotalRow(data, label) {

    let html = `

        <tr class="pending-grand-total-row">


            <td class="pending-first-column">

                <strong>

                    ${pendingEscapeHTML(label)}

                </strong>

            </td>


            <td>

                <strong>

                    ${pendingNumber(data.total)}

                </strong>

            </td>

    `;


    PENDING_STATUS_CONFIG.forEach(function(status) {

        const count = Number(

            data.statuses && data.statuses[status.key]

                ? data.statuses[status.key]

                : 0

        );


        html += `

            <td>

                <strong>

                    ${pendingNumber(count)}

                </strong>

            </td>

        `;

    });


    return html + "</tr>";

}


/* ================================================
   INSTANT REFERENCE LOOKUP
   NO API REQUEST
================================================ */

function getPendingReferencesFromLoadedData(
    brand,
    method,
    status
) {

    if (!pendingData) return [];


    let references = [];


    /* ALL BRAND */

    if (brand === "S10") {

        const rows =
            pendingData.allBrand?.rows || [];


        const row = rows.find(function(item) {

            return String(item.brand).toUpperCase() ===

                String(method).toUpperCase();

        });


        references =
            row?.references?.[status] || [];

    }


    /* INDIVIDUAL BRAND */

    else {

        const payment =

            pendingData.brandData?.[brand]
                ?.paymentMethods?.[method];


        references =
            payment?.references?.[status] || [];

    }


    return Array.isArray(references)

        ? references

            .map(function(item) {

                return String(
                    item == null ? "" : item
                ).trim();

            })

            .filter(Boolean)

        : [];

}


/* ================================================
   REFERENCE POPUP
   INSTANT DISPLAY FROM pendingData
================================================ */

function openPendingReferencePopup(brand, method, status) {


    const modal =
        document.getElementById("pending-reference-modal");


    const title =
        document.getElementById("pending-modal-title");


    const subtitle =
        document.getElementById("pending-modal-subtitle");


    const list =
        document.getElementById("pending-modal-reference-list");


    const count =
        document.getElementById("pending-modal-count");


    const copyAll =
        document.getElementById("pending-copy-all-btn");


    if (!modal || !list) return;


    /*
     * IMPORTANT:
     * No pendingrefs API call here.
     * Read from the first loaded pending response.
     */

    const references =
        getPendingReferencesFromLoadedData(
            brand,
            method,
            status
        );


    window.pendingCurrentReferences = references;


    const displayName = brand === "S10"

        ? method

        : brand + " / " + method;


    title.textContent = status;

    subtitle.textContent = displayName;


    count.textContent =

        pendingNumber(references.length) +

        " Reference IDs";


    copyAll.disabled =
        references.length === 0;


    /* NO REFERENCE */

    if (references.length === 0) {

        list.innerHTML = `

            <div class="pending-no-reference">

                <i class="fa-regular fa-folder-open"></i>

                <strong>No Reference ID Found</strong>

                <span>
                    No matching reference was found in loaded data.
                </span>

            </div>

        `;

    }


    /* SHOW REFERENCES */

    else {

        list.innerHTML = `

            <div class="pending-reference-items">

                ${references.map(function(reference, index) {

                    return `

                        <div class="pending-reference-item">


                            <span class="pending-reference-number">

                                ${index + 1}.

                            </span>


                            <span class="pending-reference-value">

                                ${pendingEscapeHTML(reference)}

                            </span>


                            <button

                                type="button"

                                class="pending-reference-copy"

                                data-reference="${pendingEscapeHTML(reference)}"

                                title="Copy Reference ID"

                            >

                                <i class="fa-regular fa-copy"></i>

                            </button>


                        </div>

                    `;

                }).join("")}

            </div>

        `;


        /* INDIVIDUAL COPY */

        list
            .querySelectorAll(".pending-reference-copy")
            .forEach(function(button) {

                button.addEventListener(
                    "click",
                    async function() {

                        const copied =
                            await pendingCopyText(
                                button.dataset.reference
                            );


                        if (copied) {

                            button.innerHTML =

                                '<i class="fa-solid fa-check"></i>';


                            setTimeout(function() {

                                button.innerHTML =

                                    '<i class="fa-regular fa-copy"></i>';

                            }, 1200);

                        }

                    }
                );

            });

    }


    /* SHOW MODAL IMMEDIATELY */

    modal.classList.add("active");

    modal.setAttribute("aria-hidden", "false");

    document.body.classList.add("pending-modal-open");

}


/* ================================================
   COPY TEXT HELPER
================================================ */

async function pendingCopyText(value) {

    try {

        if (
            navigator.clipboard &&
            window.isSecureContext
        ) {

            await navigator.clipboard.writeText(
                String(value)
            );

            return true;

        }


        const textarea =
            document.createElement("textarea");


        textarea.value = String(value);

        textarea.style.position = "fixed";

        textarea.style.opacity = "0";


        document.body.appendChild(textarea);

        textarea.select();


        const success =
            document.execCommand("copy");


        textarea.remove();


        return success;


    } catch (error) {

        console.error("Copy failed:", error);

        return false;

    }

}


/* ================================================
   COPY ALL REFERENCES
================================================ */

async function copyAllPendingReferences(button) {

    const references =
        window.pendingCurrentReferences || [];


    if (!references.length) return;


    const originalHTML =
        button.innerHTML;


    const text =
        references.join("\n");


    const copied =
        await pendingCopyText(text);


    if (copied) {

        button.innerHTML =

            '<i class="fa-solid fa-check"></i> Copied';

    } else {

        button.innerHTML =

            '<i class="fa-solid fa-xmark"></i> Failed';

    }


    setTimeout(function() {

        button.innerHTML = originalHTML;

    }, 1500);

}


/* ================================================
   CLOSE MODAL
================================================ */

function closePendingModal() {

    const modal =
        document.getElementById("pending-reference-modal");


    if (modal) {

        modal.classList.remove("active");

        modal.setAttribute("aria-hidden", "true");

    }


    document.body.classList.remove("pending-modal-open");

}


/* ================================================
   COPY TABLE AS PICTURE
================================================ */

async function copyPendingTablePicture(
    targetId,
    button
) {

    const target =
        document.getElementById(targetId);


    if (!target) return;


    if (typeof html2canvas !== "function") {

        alert(
            "html2canvas library not found. Please include html2canvas."
        );

        return;

    }


    const originalHTML =
        button.innerHTML;


    button.disabled = true;


    button.innerHTML =

        '<i class="fa-solid fa-spinner fa-spin"></i> Creating';


    target.classList.add("pending-capturing");


    try {

        const canvas = await html2canvas(target, {

            scale: 2,

            backgroundColor: "#101827",

            useCORS: true,

            logging: false,

            width: target.scrollWidth,

            windowWidth: Math.max(

                document.documentElement.clientWidth,

                target.scrollWidth

            )

        });


        const blob = await new Promise(function(resolve) {

            canvas.toBlob(resolve, "image/png");

        });


        if (!blob) {

            throw new Error(
                "Picture generation failed."
            );

        }


        if (

            navigator.clipboard &&

            window.ClipboardItem &&

            window.isSecureContext

        ) {

            await navigator.clipboard.write([

                new ClipboardItem({

                    "image/png": blob

                })

            ]);


            button.innerHTML =

                '<i class="fa-solid fa-check"></i> Copied';

        }


        else {

            const url =
                URL.createObjectURL(blob);


            const link =
                document.createElement("a");


            link.href = url;

            link.download = targetId + ".png";


            document.body.appendChild(link);

            link.click();

            link.remove();


            setTimeout(function() {

                URL.revokeObjectURL(url);

            }, 1000);


            button.innerHTML =

                '<i class="fa-solid fa-download"></i> Saved';

        }


    } catch (error) {

        console.error(
            "Copy Picture Error:",
            error
        );


        alert(
            "Copy Picture failed: " + error.message
        );


        button.innerHTML = originalHTML;

    }


    finally {

        target.classList.remove("pending-capturing");


        setTimeout(function() {

            button.innerHTML = originalHTML;

            button.disabled = false;

        }, 1600);

    }

}


/* ================================================
   ESCAPE KEY
================================================ */

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        closePendingModal();

    }

});


/* ================================================
   INITIALIZE LIVE PENDING
================================================ */

function initializeLivePending() {

    const section =
        document.getElementById("live-pending");


    if (!section) return;


    const placeholder =
        section.querySelector(".placeholder-panel");


    if (placeholder) {

        placeholder.outerHTML =

            '<div class="live-pending-container"></div>';

    }


    if (
        !section.querySelector(".live-pending-container")
    ) {

        const container =
            document.createElement("div");


        container.className =
            "live-pending-container";


        section.appendChild(container);

    }


    loadLivePending();

}


/* ================================================
   DOM READY
================================================ */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeLivePending
    );

} else {

    initializeLivePending();

}
