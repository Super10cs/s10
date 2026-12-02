
/*******************************************************
 * SUPER10 ZENTRIX
 * PAYMENT PAGE
 *
 * API:
 *   ?action=payment&brand=S10
 *   ?action=payment&brand=DARAZPLAY
 *******************************************************/

document.addEventListener("DOMContentLoaded", function () {
    const paymentSection = document.getElementById("payment");

    if (!paymentSection) return;

    // ==========================================
    // API CONFIGURATION
    // ==========================================

    // এখানে তোমার MAIN Code.js Web App URL বসাবে।
    // চাইলে অন্য JS ফাইলে window.ZENTRIX_API_URL সেট করতে পারো।
    const PAYMENT_API_URL =
        window.ZENTRIX_API_URL ||
        window.APPS_SCRIPT_URL ||
        "https://script.google.com/macros/s/AKfycbz9lQxVpiEDH1gNcSmVpVZiiB-r3BnCw7W_5WITBuO9IX4Q61chMU49ScanrBGw21ih/exec";

    // ==========================================
    // BRAND CONFIGURATION
    // ==========================================

    
const BRANDS = [
    { name: "ALL BRAND", apiBrand: "S10", logo: "", color: "#182c68" },
    { name: "DARAZPLAY", logo: "https://heyvipwin.com/wp-content/uploads/2026/03/Dp-2-300x64.png", color: "#38761d" },
    { name: "KV8", logo: "https://heyvipwin.com/wp-content/uploads/2026/03/kv8-300x64.png", color: "#5c2b0c" },
    { name: "HEYBAJI", logo: "https://heyvipwin.com/wp-content/uploads/2026/03/HB-300x64.png", color: "#112234" },
    { name: "JEETBANGLA", logo: "https://heyvipwin.com/wp-content/uploads/2026/03/jb-300x64.png", color: "#292e34" },
    { name: "JEETWAY", logo: "https://heyvipwin.com/wp-content/uploads/2026/03/JWAY-300x64.png", color: "#140c0a" },
    { name: "SUPERBAJI", logo: "https://heyvipwin.com/wp-content/uploads/2026/03/SB-2-300x64.png", color: "#2f5580" },
    { name: "SBJ66", logo: "https://heyvipwin.com/wp-content/uploads/2026/03/SBJ66-300x64.png", color: "#126166" },
    { name: "BETJDB", logo: "https://heyvipwin.com/wp-content/uploads/2026/03/bjd-300x64.png", color: "#2a2a26" },
    { name: "BN88", logo: "https://heyvipwin.com/wp-content/uploads/2026/03/bn88-300x64.png", color: "#116829" },
    { name: "BDVEGAS", logo: "https://heyvipwin.com/wp-content/uploads/2026/06/New-bdvegas-300x64.png", color: "#320342" },
    { name: "CPC88", logo: "https://heyvipwin.com/wp-content/uploads/2026/06/CPC88-300x64.png", color: "#001c20" },
    { name: "DESHI777", logo: "https://heyvipwin.com/wp-content/uploads/2026/06/New-Deshi777-300x64.png", color: "#502604" }
];


    const PAYMENT_METHODS = [
        "Autopay",
        "JustPay",
        "EXMerchantPay",
        "SMEXPAY",
        "SmartPay",
        "SMSmartPay",
        "Sendmoney",
        "Cashthru",
        "MerchantPay"
    ];

    let selectedBrand = "ALL BRAND";
    let currentPaymentData = null;
    let requestNumber = 0;

    // ==========================================
    // PAGE HTML
    // ==========================================

    const placeholder = paymentSection.querySelector(".placeholder-panel");

    if (!placeholder) return;

    placeholder.className = "payment-dashboard";

    placeholder.innerHTML = `
        <div class="payment-brand-panel">
            <div class="payment-panel-heading">
                <div>
                    <span class="payment-eyebrow">BRAND SELECTION</span>
                    <h2>Select Brand</h2>
                </div>
                <span class="payment-brand-count">13 BRANDS</span>
            </div>

            <div class="payment-brand-grid" id="paymentBrandGrid"></div>
        </div>

        <div class="payment-status-bar">
            <div class="payment-current-brand">
                <span class="payment-status-dot"></span>
                <span>SELECTED BRAND:</span>
                <strong id="paymentSelectedBrand">ALL BRAND</strong>
            </div>

            <div class="payment-updated" id="paymentUpdated">
                Waiting for data...
            </div>
        </div>

        <div class="payment-loading" id="paymentLoading">
            <span class="payment-spinner"></span>
            <span>Loading payment data...</span>
        </div>

        <div class="payment-error" id="paymentError" hidden></div>

        <div class="payment-content" id="paymentContent" hidden>

            <div class="payment-summary-grid">

                <div class="payment-data-card video-card">
                    <div class="payment-card-heading">
    <div class="payment-card-icon video-icon">
        <i class="fa-solid fa-video"></i>
    </div>
    <div>
        <span class="payment-card-label">PAYMENT SUMMARY</span>
        <h3>CS-PROVIDE VIDEO</h3>
    </div>

    <strong class="payment-heading-brand"
            id="paymentVideoBrand">ALL BRAND</strong>
</div>

                    <div class="payment-total-box">
                        <span>Total Cases</span>
                        <strong id="paymentVideoTotal">0</strong>
                    </div>

                    <div class="payment-table-wrap">
                        <table class="payment-summary-table">
                            <thead>
                                <tr>
                                    <th>Payment Method</th>
                                    <th>Count</th>
                                </tr>
                            </thead>
                            <tbody id="paymentVideoTable"></tbody>
                            <tfoot>
                                <tr>
                                    <th>Total</th>
                                    <th id="paymentVideoTableTotal">0</th>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>

                <div class="payment-data-card refund-card">
                    <div class="payment-card-heading">
    <div class="payment-card-icon refund-icon">
        <i class="fa-solid fa-rotate-left"></i>
    </div>
    <div>
        <span class="payment-card-label">PAYMENT SUMMARY</span>
        <h3>CS-REFUND</h3>
    </div>

    <strong class="payment-heading-brand"
            id="paymentRefundBrand">ALL BRAND</strong>
</div>

                    <div class="payment-total-box">
                        <span>Total Cases</span>
                        <strong id="paymentRefundTotal">0</strong>
                    </div>

                    <div class="payment-table-wrap">
                        <table class="payment-summary-table">
                            <thead>
                                <tr>
                                    <th>Payment Method</th>
                                    <th>Count</th>
                                </tr>
                            </thead>
                            <tbody id="paymentRefundTable"></tbody>
                            <tfoot>
                                <tr>
                                    <th>Total</th>
                                    <th id="paymentRefundTableTotal">0</th>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>

            </div>

            <div class="payment-reference-heading">
                <div>
                    <span class="payment-eyebrow">REFERENCE TRACKING</span>
                    <h2>Reference ID Records</h2>
                </div>
                <span class="payment-reference-brand" id="paymentReferenceBrand">
                    ALL BRAND
                </span>
            </div>

            <div class="payment-reference-grid">

                <div class="payment-reference-card">
                    <div class="payment-reference-title">
                        <div>
                            <span class="payment-reference-number video-number">01</span>
                            <h3>CS-PROVIDE VIDEO</h3>
                        </div>

                        <button
                            type="button"
                            class="payment-copy-button"
                            id="copyVideoReferences">
                            <i class="fa-regular fa-copy"></i>
                            Copy IDs
                        </button>
                    </div>

                    <div class="payment-reference-count">
                        Total References:
                        <strong id="paymentVideoReferenceCount">0</strong>
                    </div>

                    <div
                        class="payment-reference-list"
                        id="paymentVideoReferences">
                    </div>
                </div>

                <div class="payment-reference-card">
                    <div class="payment-reference-title">
                        <div>
                            <span class="payment-reference-number refund-number">02</span>
                            <h3>CS-REFUND</h3>
                        </div>

                        <button
                            type="button"
                            class="payment-copy-button"
                            id="copyRefundReferences">
                            <i class="fa-regular fa-copy"></i>
                            Copy IDs
                        </button>
                    </div>

                    <div class="payment-reference-count">
                        Total References:
                        <strong id="paymentRefundReferenceCount">0</strong>
                    </div>

                    <div
                        class="payment-reference-list"
                        id="paymentRefundReferences">
                    </div>
                </div>

            </div>

        </div>
    `;

    // ==========================================
    // ELEMENTS
    // ==========================================

    const brandGrid = document.getElementById("paymentBrandGrid");
    const loading = document.getElementById("paymentLoading");
    const errorBox = document.getElementById("paymentError");
    const content = document.getElementById("paymentContent");

    // ==========================================
    // BRAND BUTTONS
    // ==========================================

    
function renderBrandButtons() {

    brandGrid.innerHTML = BRANDS.map(brand => {
        const isActive = brand.name === selectedBrand;

        return `
            <button
                type="button"
                class="payment-brand-button ${isActive ? "active" : ""}"
                data-brand="${brand.name}"
                style="--brand-color: ${brand.color};">

                ${
                    brand.logo
                        ? `<span class="payment-logo-bg">
                               <img src="${brand.logo}"
                                    alt="${brand.name}"
                                    loading="lazy">
                           </span>`
                        : `<span class="payment-all-brand-logo">
                               <i class="fa-solid fa-layer-group"></i>
                               <b>ALL</b>
                           </span>`
                }

                <span class="payment-brand-name">
                    ${brand.name}
                </span>

            </button>
        `;
    }).join("");

    brandGrid.querySelectorAll(".payment-brand-button").forEach(button => {

        button.addEventListener("click", function () {

            const brand = this.dataset.brand;

            if (!brand || brand === selectedBrand) return;

            selectedBrand = brand;

            renderBrandButtons();
            loadPaymentData();

        });

    });
}


    // ==========================================
    // API REQUEST
    // ==========================================

    
async function requestPaymentData(brand) {

    const url = new URL(PAYMENT_API_URL);

    url.searchParams.set("action", "payment");
    url.searchParams.set("brand", brand);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {

        const response = await fetch(url.toString(), {
            method: "GET",
            cache: "no-store",
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error("API HTTP Error: " + response.status);
        }

        const data = await response.json();

        if (!data || data.success !== true) {
            throw new Error(data?.message || "Payment data load failed");
        }

        return data;

    } finally {
        clearTimeout(timeout);
    }
}

    // ==========================================
    // LOAD DATA
    // ==========================================


async function loadPaymentData() {
    const thisRequest = ++requestNumber;

    loading.hidden = false;
    errorBox.hidden = true;
    content.hidden = true;

document.getElementById("paymentVideoBrand").textContent =
    selectedBrand;

document.getElementById("paymentRefundBrand").textContent =
    selectedBrand;

    document.getElementById("paymentSelectedBrand").textContent =
        selectedBrand;

    document.getElementById("paymentReferenceBrand").textContent =
        selectedBrand;

    document.body.dataset.brand =
    selectedBrand === "ALL BRAND" ? "S10" : selectedBrand;

    try {
        const data = await requestPaymentData(selectedBrand);

        if (thisRequest !== requestNumber) return;

        if (!data || data.success === false) {
            throw new Error(
                data?.message || "Payment data পাওয়া যায়নি।"
            );
        }

        currentPaymentData = data;
        renderPaymentData(data);

        content.hidden = false;

        document.getElementById("paymentUpdated").textContent =
            data.updatedAt
                ? "Updated: " + data.updatedAt
                : "Data loaded successfully";

    } catch (error) {
        if (thisRequest !== requestNumber) return;

        errorBox.hidden = false;
        errorBox.textContent =
            error.message || "Payment data load করা যায়নি।";

    } finally {
        if (thisRequest === requestNumber) {
            loading.hidden = true;
        }
    }
}




    // ==========================================
    // DATA HELPERS
    // ==========================================

    function getCounts(section) {
        const counts = {};

        PAYMENT_METHODS.forEach(method => {
            counts[method] = 0;
        });

        if (Array.isArray(section?.counts)) {
            section.counts.forEach(item => {
                if (!item) return;

                const method = item.method || item.paymentMethod;
                const count = Number(item.count || 0);

                if (method && Object.prototype.hasOwnProperty.call(counts, method)) {
                    counts[method] = count;
                }
            });
        } else if (section?.counts && typeof section.counts === "object") {
            PAYMENT_METHODS.forEach(method => {
                counts[method] = Number(section.counts[method] || 0);
            });
        }

        return counts;
    }

    function getReferences(data, type) {
        let refs = [];

        if (Array.isArray(data?.[type]?.references)) {
            refs = data[type].references;
        } else if (Array.isArray(data?.references?.[type])) {
            refs = data.references[type];
        }

        return refs
            .map(item => {
                if (typeof item === "string" || typeof item === "number") {
                    return String(item).trim();
                }

                if (item && typeof item === "object") {
                    return String(
                        item.reference ||
                        item.referenceId ||
                        item.ref ||
                        item.id ||
                        ""
                    ).trim();
                }

                return "";
            })
            .filter(Boolean);
    }

    function getSectionTotal(section, counts) {
        const total = Number(section?.total);

        if (Number.isFinite(total) && total >= 0) {
            return total;
        }

        return Object.values(counts).reduce((sum, value) => sum + value, 0);
    }

    // ==========================================
    // RENDER SUMMARY TABLE
    // ==========================================

    function renderSummaryTable(type, section) {
        const counts = getCounts(section);
        const total = getSectionTotal(section, counts);

        const tbody = document.getElementById(
            type === "video" ? "paymentVideoTable" : "paymentRefundTable"
        );

        tbody.innerHTML = PAYMENT_METHODS.map(method => `
            <tr>
                <td>${method}</td>
                <td class="payment-count-cell">${counts[method]}</td>
            </tr>
        `).join("");

        if (type === "video") {
            document.getElementById("paymentVideoTotal").textContent = total;
            document.getElementById("paymentVideoTableTotal").textContent = total;
        } else {
            document.getElementById("paymentRefundTotal").textContent = total;
            document.getElementById("paymentRefundTableTotal").textContent = total;
        }
    }

    // ==========================================
    // RENDER REFERENCES
    // ==========================================

    function renderReferences(type, refs) {
        const list = document.getElementById(
            type === "video"
                ? "paymentVideoReferences"
                : "paymentRefundReferences"
        );

        const count = document.getElementById(
            type === "video"
                ? "paymentVideoReferenceCount"
                : "paymentRefundReferenceCount"
        );

        count.textContent = refs.length;

        if (!refs.length) {
            list.innerHTML = `
                <div class="payment-empty-reference">
                    <i class="fa-regular fa-folder-open"></i>
                    <span>No reference IDs found</span>
                </div>
            `;
            return;
        }

        list.innerHTML = refs.map((ref, index) => `
            <div class="payment-reference-item">
                <span class="payment-reference-index">${index + 1}</span>
                <span class="payment-reference-id">${escapeHTML(ref)}</span>
            </div>
        `).join("");
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    // ==========================================
    // RENDER ALL PAYMENT DATA
    // ==========================================

    function renderPaymentData(data) {
        const video = data.video || {};
        const refund = data.refund || {};

        const videoCounts = getCounts(video);
        const refundCounts = getCounts(refund);

        renderSummaryTable("video", video);
        renderSummaryTable("refund", refund);

        renderReferences("video", getReferences(data, "video"));
        renderReferences("refund", getReferences(data, "refund"));
    }

    // ==========================================
    // COPY REFERENCES
    // ==========================================

    async function copyReferences(type) {
        if (!currentPaymentData) return;

        const refs = getReferences(currentPaymentData, type);

        if (!refs.length) {
            showCopyFeedback(type, "No IDs");
            return;
        }

        const text = refs.join("\n");

        try {
            await navigator.clipboard.writeText(text);
            showCopyFeedback(type, "Copied!");
        } catch (error) {
            const textarea = document.createElement("textarea");
            textarea.value = text;
            textarea.style.position = "fixed";
            textarea.style.opacity = "0";

            document.body.appendChild(textarea);
            textarea.select();

            try {
                document.execCommand("copy");
                showCopyFeedback(type, "Copied!");
            } catch (copyError) {
                showCopyFeedback(type, "Copy failed");
            }

            textarea.remove();
        }
    }

    function showCopyFeedback(type, message) {
        const button = document.getElementById(
            type === "video"
                ? "copyVideoReferences"
                : "copyRefundReferences"
        );

        const originalHTML = button.innerHTML;

        button.innerHTML = `
            <i class="fa-solid fa-check"></i>
            ${message}
        `;

        button.classList.add("copied");

        setTimeout(() => {
            button.innerHTML = originalHTML;
            button.classList.remove("copied");
        }, 1600);
    }

    document.getElementById("copyVideoReferences")
        .addEventListener("click", () => copyReferences("video"));

    document.getElementById("copyRefundReferences")
        .addEventListener("click", () => copyReferences("refund"));

    // ==========================================
    // INITIALIZE
    // ==========================================

    renderBrandButtons();
    loadPaymentData();

});
