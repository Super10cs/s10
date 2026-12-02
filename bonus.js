
/* =========================================
   SUPER10 ZENTRIX - BONUS MODULE
   DARAZPLAY Calculator + Message Generator
   Independent / No Google Sheets / No API
========================================= */

(function () {
    "use strict";

    const BONUS_BRANDS = [
        "DARAZPLAY", "KV8", "HEYBAJI", "JEETBANGLA",
        "JEETWAY", "SUPERBAJI", "SBJ66", "BETJDB",
        "BDVEGAS", "CPC88", "DESHI777"
    ];

    // Custom full-page palettes requested for each brand.
    const BRAND_THEMES = {
        DARAZPLAY:   { accent:"#30d283", soft:"#183D2D", dark:"#B8F5D5", light:"#55C58D", rgb:"48,210,131", page:"#10251C", surface:"#173328", surfaceAlt:"#204534", text:"#FFFFFF", muted:"#FFFFFF", border:"#315B45", input:"#112A20" },
        KV8:         { accent:"#85817a", soft:"#49371F", dark:"#E7C78C", light:"#D6B36D", rgb:"181,138,69", page:"#261D14", surface:"#352719", surfaceAlt:"#493620", text:"#FFFFFF", muted:"#FFFFFF", border:"#6B5232", input:"#2C2117" },
        HEYBAJI:     { accent:"#5091e4", soft:"#1D3553", dark:"#B9D7FF", light:"#76ACEB", rgb:"80,145,228", page:"#101D30", surface:"#172B45", surfaceAlt:"#203B5D", text:"#FFFFFF", muted:"#FFFFFF", border:"#355477", input:"#12243A" },
        JEETBANGLA:  { accent:"#ff7500", soft:"#f0bc90", dark:"#FFC18A", light:"#FFAA5C", rgb:"242,138,50", page:"#17130F", surface:"#24201A", surfaceAlt:"#38291C", text:"#FFFFFF", muted:"#FFFFFF", border:"#634326", input:"#1D1914" },
        JEETWAY:     { accent:"#bcf9ca", soft:"#171a18", dark:"#B8F5C8", light:"#82e9af", rgb:"188,249,202", page:"#132616", surface:"#1b352c", surfaceAlt:"#284a24", text:"#ffab00", muted:"#ffab00", border:"#367146", input:"#172b21" },
        SUPERBAJI:   { accent:"#4D8FE0", soft:"#1D3656", dark:"#B4D3FF", light:"#80B2F0", rgb:"77,143,224", page:"#101C2D", surface:"#182A40", surfaceAlt:"#213B59", text:"#FFFFFF", muted:"#FFFFFF", border:"#355474", input:"#13243A" },
        SBJ66:       { accent:"#168F83", soft:"#153F3B", dark:"#8FE0D6", light:"#43B7A9", rgb:"22,143,131", page:"#0D211F", surface:"#14312E", surfaceAlt:"#1C4540", text:"#FFFFFF", muted:"#FFFFFF", border:"#2D625B", input:"#102925" },
        BETJDB:      { accent:"#E6C52D", soft:"#493F14", dark:"#F8E88A", light:"#F1D64F", rgb:"230,197,45", page:"#17170E", surface:"#262515", surfaceAlt:"#3B3719", text:"#FFFFFF", muted:"#FFFFFF", border:"#625A25", input:"#1E1D11" },
        BDVEGAS:     { accent:"#9665D8", soft:"#35234F", dark:"#D2B5FF", light:"#B18BEA", rgb:"150,101,216", page:"#1A1426", surface:"#292039", surfaceAlt:"#392B50", text:"#FFFFFF", muted:"#FFFFFF", border:"#594477", input:"#211A30" },
        CPC88:       { accent:"#159A91", soft:"#153F3D", dark:"#91E2DC", light:"#48BDB4", rgb:"21,154,145", page:"#0D2221", surface:"#143331", surfaceAlt:"#1D4845", text:"#FFFFFF", muted:"#FFFFFF", border:"#2D6762", input:"#102A28" },
        DESHI777:    { accent:"#51010e", soft:"#49371F", dark:"#E7C78C", light:"#D6B36D", rgb:"181,138,69", page:"#261D14", surface:"#352719", surfaceAlt:"#493620", text:"#FFFFFF", muted:"#FFFFFF", border:"#6B5232", input:"#2C2117" }
    };

    function installBrandThemeStyles() {
        // Inject the theme rules from JS as well, so the theme still works
        // even if the dashboard does not load the updated bonus.css file.
        if (document.getElementById("bonusBrandThemeRuntimeStyles")) return;
        const style = document.createElement("style");
        style.id = "bonusBrandThemeRuntimeStyles";
        style.textContent = `
            #bonus-summary.bonus-brand-themed {
                background: var(--bonus-page) !important;
                color: var(--bonus-text) !important;
                transition: background-color .2s ease, color .2s ease;
            }
            #bonus-summary.bonus-brand-themed :is(h1,h2,h3,h4,h5,h6,p,span,label,strong,b,small,em,i,li,div) {
                color: var(--bonus-text);
            }
            #bonus-summary.bonus-brand-themed :is(.bonus-header p,.bonus-brand-heading span,.bonus-workspace p,.bonus-calculator-heading p,.bonus-message-heading p,.bonus-field label,.bonus-category-rule,.bonus-total-item span) {
                color: var(--bonus-muted) !important;
            }
            #bonus-summary.bonus-brand-themed :is(.bonus-brand-container,.bonus-workspace,.bonus-category-card,.bonus-total-panel,.bonus-message-panel) {
                background: var(--bonus-surface) !important; color: var(--bonus-text) !important; border-color: var(--bonus-border) !important;
            }
            #bonus-summary.bonus-brand-themed :is(.bonus-category-card.selected,.bonus-total-item.highlight,.bonus-empty-icon,.bonus-category-tag,.bonus-coming-soon) {
                background: var(--bonus-surface-alt) !important; border-color: var(--bonus-border) !important;
            }
            #bonus-summary.bonus-brand-themed .bonus-total-item { background: var(--bonus-page) !important; border-color: var(--bonus-border) !important; }
            #bonus-summary.bonus-brand-themed .bonus-brand-btn { background: var(--bonus-surface-alt) !important; color: var(--bonus-text) !important; border-color: var(--bonus-border) !important; }
            #bonus-summary.bonus-brand-themed .bonus-brand-btn:hover { background: var(--bonus-accent-soft) !important; color: var(--bonus-accent-dark) !important; border-color: var(--bonus-accent) !important; }
            #bonus-summary.bonus-brand-themed .bonus-brand-btn.active { background: linear-gradient(135deg,var(--bonus-accent),var(--bonus-accent-light)) !important; color: #fff !important; border-color: var(--bonus-accent) !important; }
            #bonus-summary.bonus-brand-themed :is(.bonus-empty-icon,.bonus-calculator-icon) { background: var(--bonus-accent-soft) !important; color: var(--bonus-accent-dark) !important; }
            #bonus-summary.bonus-brand-themed :is(.bonus-eyebrow,.bonus-category-result,.bonus-category-tag,.bonus-total-heading h4 i,.bonus-message-heading h4 i,.bonus-total-item.highlight strong) { color: var(--bonus-accent-dark) !important; }
           #bonus-summary.bonus-brand-themed .bonus-total-item.highlight {
    background: var(--bonus-surface-alt) !important;
    border-color: var(--bonus-accent) !important;
}

#bonus-summary.bonus-brand-themed .bonus-total-item.highlight span {
    color: #FFFFFF !important;
}

#bonus-summary.bonus-brand-themed .bonus-total-item.highlight strong {
    color: #FFFFFF !important;
    -webkit-text-fill-color: #FFFFFF !important;
}
            #bonus-summary.bonus-brand-themed #bonusTotalTurnover {
    color: #FFFFFF !important;
    -webkit-text-fill-color: #FFFFFF !important;
    font-weight: 900 !important;
}
            #bonus-summary.bonus-brand-themed .bonus-category-result { border-top-color: var(--bonus-border) !important; }
            #bonus-summary.bonus-brand-themed :is(.bonus-field input,.bonus-field select,.bonus-message-panel textarea) { background: var(--bonus-input) !important; color: var(--bonus-text) !important; border-color: var(--bonus-border) !important; caret-color: var(--bonus-accent) !important; }
            #bonus-summary.bonus-brand-themed :is(.bonus-field input,.bonus-field select,.bonus-message-panel textarea):focus { border-color: var(--bonus-accent) !important; box-shadow: 0 0 0 3px rgba(var(--bonus-accent-rgb),.14) !important; }
            #bonus-summary.bonus-brand-themed :is(input,select,textarea)::placeholder { color: var(--bonus-muted) !important; }
            #bonus-summary.bonus-brand-themed .bonus-message-heading button { background: var(--bonus-accent) !important; color: #fff !important; }
            #bonus-summary.bonus-brand-themed .bonus-status { background: var(--bonus-surface) !important; color: var(--bonus-accent-dark) !important; border-color: var(--bonus-border) !important; }
            #bonus-summary.bonus-brand-themed #bonusMessageStatus { color: var(--bonus-accent-dark) !important; }
            /* User preference: keep every font/icon white across every brand theme. */
            #bonus-summary.bonus-brand-themed,
            #bonus-summary.bonus-brand-themed :is(h1,h2,h3,h4,h5,h6,p,span,label,strong,b,small,em,i,li,div,a,button,output) {
                color: #FFFFFF !important;
            }
            #bonus-summary.bonus-brand-themed :is(input,select,textarea) { color: #FFFFFF !important; }
            #bonus-summary.bonus-brand-themed :is(input,select,textarea)::placeholder { color: rgba(255,255,255,.68) !important; }
#bonus-summary.bonus-brand-themed .bonus-category-title strong {
    font-size: 19px !important;
    line-height: 1.35 !important;
    font-weight: 900 !important;
    letter-spacing: .2px !important;
}
        `;
        document.head.appendChild(style);
    }

    function applyBrandTheme(brand) {
        installBrandThemeStyles();
        const section = document.getElementById("bonus-summary");
        const theme = BRAND_THEMES[brand];
        if (!section || !theme) return;

        const variables = {
            "--bonus-accent": theme.accent,
            "--bonus-accent-soft": theme.soft,
            "--bonus-accent-dark": theme.dark,
            "--bonus-accent-light": theme.light,
            "--bonus-accent-rgb": theme.rgb,
            "--bonus-page": theme.page,
            "--bonus-surface": theme.surface,
            "--bonus-surface-alt": theme.surfaceAlt,
            "--bonus-text": theme.text,
            "--bonus-muted": theme.muted,
            "--bonus-border": theme.border,
            "--bonus-input": theme.input
        };
        Object.entries(variables).forEach(([name, value]) => section.style.setProperty(name, value));
        section.dataset.bonusBrandTheme = brand;
        section.classList.add("bonus-brand-themed");
    }


    // null cap = table-এ নির্দিষ্ট maximum bonus দেওয়া নেই
    // null max = table-এ maximum deposit দেওয়া নেই
    // null turnover = turnover rule পাওয়া যায়নি; calculation বন্ধ থাকবে

    const makeLevels = (items, min, max, turnover) =>
        items.map(item => ({
            rate: item.rate,
            cap: item.cap ?? null,
            min: item.min ?? min,
            max: item.max ?? max,
            turnover: item.turnover ?? turnover,
            label: item.label || ""
        }));

    const progressive = (thresholds, rates, caps, turnover, min = 200, max = 1000) =>
        rates.map((rate, i) => ({
            rate,
            cap: caps ? caps[i] : null,
            min,
            max,
            turnover,
            label: `${i + 1}ম Level · Accumulated ৳${thresholds[i]}`
        }));

    const sports = (rates, caps, turnovers, minimums, max = 25000) =>
        rates.map((rate, i) => ({
            rate,
            cap: caps[i],
            min: minimums[i],
            max,
            turnover: turnovers[i]
        }));

    const countBonus = (rates, caps, turnovers, minimums) =>
        rates.map((rate, i) => ({
            rate,
            cap: caps[i],
            min: minimums[i],
            max: 25000,
            turnover: turnovers[i]
        }));

    const BRAND_CONFIG = {

        /* =========================
           DARAZPLAY CALCULATOR
        ========================= */
        DARAZPLAY: {
            categories: [
                {
                    id: "slot",
                    name: "৳৬,৬০০ স্লট ৬৬০% দৈনিক রিলোড বোনাস",
                    levels: makeLevels([
                        {rate:35,cap:1600},{rate:65,cap:1400},
                        {rate:95,cap:1200},{rate:125,cap:1000},
                        {rate:155,cap:800},{rate:185,cap:600}
                    ], 200, 5000, 18),
                    description: (l,n) => `৬৬০% দৈনিক স্লট রিলোড বোনাসের  ${bn(n)}ম ডিপোজিট বোনাস`
                },
                {
                    id: "sports",
                    name: "১৮৮% ডেইলি রিলোড বোনাস স্পোর্টস সর্বোচ্চ বোনাস ৳২,৫০০",
                    levels: sports(
                        [31,69,88],[400,600,1500],[18,20,22],[200,600,1000]
                    ),
                    description: (l,n) => `দৈনিক স্পোর্টস রিলোডের ${bn(n)}ম ডিপোজিট বোনাস`
                },
                {
                    id: "jili",
                    name: "১৫০% প্রথম জমার বোনাস JILI গেমসে সর্বোচ্চ বোনাস ৳১,০০০",
                    levels: makeLevels([{rate:150,cap:1000}],200,25000,15),
                    description: l => `${bn(l.rate)}% প্রথম ডিপোজিট JILI গেমস বোনাস`
                },
                {
                    id: "reload",
                    name: "৬০% রিলোড বোনাস সর্বোচ্চ ৳৫,০০০",
                    levels: makeLevels([{rate:60,cap:5000}],200,25000,12),
                    description: l => `${bn(l.rate)}% রিলোড বোনাস`
                }
            ]
        },

        /* =========================
           KV8 / KHELOVIP
        ========================= */
        KV8: {
            categories: [
                {
                    id: "slot",
                    name: "৳৮,৪০০ স্লট  ৮৭৫% দৈনিক রিলোড বোনাস",
                    levels: makeLevels([
                        {rate:50,cap:1800},{rate:75,cap:1600},
                        {rate:100,cap:1400},{rate:125,cap:1200},
                        {rate:150,cap:1000},{rate:175,cap:800},
                        {rate:200,cap:200}
                    ],200,5000,18),
                    description: (l,n) => `৮৭৫% দৈনিক স্লট রিলোডের ${bn(n)}ম ডিপোজিট  বোনাস`
                },
                {
                    id: "sports",
                    name: "১৮৮% দৈনিক স্পোর্টস রিলোড সর্বোচ্চ বোনাস ৳২,৫০০",
                    levels: sports(
                        [31,69,88],[400,600,1500],[18,20,22],[200,600,1000]
                    ),
                    description: (l,n) => `১৮৮% দৈনিক স্পোর্টস রিলোডের ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "jili",
                    name: "১৫০% প্রথম ডিপোজিট সকল JILI গেম সর্বোচ্চ বোনাস ৳১,০০০",
                    levels: makeLevels([{rate:150,cap:1000}],200,25000,18),
                    description: l => `১৫০% প্রথম ডিপোজিট সকল JILI গেম বোনাস`
                },
                {
                    id: "reload",
                    name: "৬৫% আনলিমিটেড রিলোড বোনাস সকল JILI স্লট সর্বোচ্চ বোনাস ৳৬,৫০০",
                    levels: makeLevels([{rate:65,cap:6500}],200,25000,12),
                    description: l => `৬৫% আনলিমিটেড রিলোড বোনাস`
                }
            ]
        },

        /* =========================
           HEYBAJI
        ========================= */
        HEYBAJI: {
            categories: [
                {
                    id: "slot",
                    name: "৳২২,৫০০ সাপ্তাহিক ২২৫০% স্লট রিলোড বোনাস",
                    levels: progressive(
                        [1888,3888,5888,8888,9888,11888,13888,15888,18888],
                        [50,100,150,200,250,300,350,400,450],
                        null,15
                    ),
                    description: l => `২২৫০% সাপ্তাহিক প্রগ্রেসিভ স্লট রিলোড ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "sports",
                    name: "১০০% দৈনিক স্পোর্টস রিলোড সর্বোচ্চ বোনাস ৳২,০০০",
                    levels: sports(
                        [25,30,45],[350,650,1000],[15,18,20],[200,600,1000]
                    ),
                    description: (l,n) => `১০০% দৈনিক স্পোর্টস রিলোডের ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "jili",
                    name: "১৫০% প্রথম জমার JILI স্লট গেমস সর্বোচ্চ বোনাস ৳১,০০০",
                    levels: makeLevels([{rate:150,cap:1000}],200,25000,15),
                    description: l => `১৫০% JILI প্রথম ডিপোজিট বোনাস`
                },
                {
                    id: "reload",
                    name: "৬০% আনলিমিটেড রিলোড JILI স্লট সর্বোচ্চ বোনাস ৳৫,০০০",
                    levels: makeLevels([{rate:60,cap:5000}],100,25000,12),
                    description: l => `৬০% আনলিমিটেড রিলোড JILI স্লট`
                }
            ]
        },

        /* =========================
           JEETBANGLA
        ========================= */
        JEETBANGLA: {
            categories: [
                {
                    id: "slot",
                    name: "৳২২,৫০০ সাপ্তাহিক ২২৫০% স্লট রিলোড বোনাস",
                    levels: progressive(
                        [1777,3777,5777,7777,9777,11777,13777,15777,18777],
                        [77,107,157,207,257,307,357,407,457],
                        null,15
                    ),
                    description: l => `২২৫০% সাপ্তাহিক প্রগ্রেসিভ স্লট রিলোড ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "sports",
                    name: "১০০% দৈনিক স্পোর্টস রিলোড সর্বোচ্চ বোনাস ৳২,০০০",
                    levels: sports(
                        [20,30,50],[400,600,1000],[18,20,22],[200,600,1000]
                    ),
                    description: (l,n) => `১০০% দৈনিক স্পোর্টস রিলোড বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "jili",
                    name: "১৫০% প্রথম ডিপোজিট JILI স্লট গেমস সর্বোচ্চ বোনাস ৳১,০০০",
                    levels: makeLevels([{rate:150,cap:1000}],200,25000,15),
                    description: l => `১৫০% JILI প্রথম ডিপোজিট`
                },
                {
                    id: "reload",
                    name: "৬০% রিলোড বোনাস সর্বোচ্চ ৳৫,০০০",
                    levels: makeLevels([{rate:60,cap:5000}],200,25000,12),
                    description: l => `৬০% সমস্ত JILI স্লট রিলোড`
                },
                {
                    id: "casino",
                    name: "৫০% ক্যাসিনো সর্বোচ্চ বোনাস ৳৮৮৮",
                    levels: makeLevels([{rate:50,cap:888}],100,25000,15),
                    description: l => `৫০% লাইভ ক্যাসিনো নতুন ডিপোজিট`
                }
            ]
        },

        /* =========================
           JEETWAY
        ========================= */
        JEETWAY: {
            categories: [
                {
                    id: "slot",
                    name: "৳১১,০০০ স্লটে ১১০০% সাপ্তাহিক রিলোড বোনাস",
                    levels: makeLevels([
                        {rate:40,cap:2000},{rate:60,cap:1850},
                        {rate:80,cap:1650},{rate:100,cap:1500},
                        {rate:120,cap:1200},{rate:150,cap:1000},
                        {rate:165,cap:750},{rate:185,cap:600},
                        {rate:200,cap:400}
                    ],200,1000,18),
                    description: (l,n) => `১১০০% সাপ্তাহিক রিলোড বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "sports",
                    name: "১৫০% দৈনিক স্পোর্টস রিলোড  সর্বোচ্চ ৳১,৮০০",
                    levels: sports(
                        [30,70,50],[300,500,1000],[15,18,20],[200,600,1000]
                    ),
                    description: (l,n) => `১৫০% দৈনিক স্পোর্টস রিলোড বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "first",
                    name: "১৫০% প্রথম জমার সর্বোচ্চ বোনাস ৳১,০০০",
                    levels: makeLevels([{rate:150,cap:1000}],200,25000,18),
                    description: l => `১৫০% প্রথম ডিপোজিট`
                },
                {
                    id: "reload",
                    name: "৬৫% আনলিমিটেড রিলোড সর্বোচ্চ বোনাস ৳৬,৫০০",
                    levels: makeLevels([{rate:65,cap:6500}],200,25000,12),
                    description: l => `৬৫% আনলিমিটেড রিলোড`
                }
            ]
        },

        /* =========================
           SUPERBAJI
        ========================= */
        SUPERBAJI: {
            categories: [
                {
                    id: "slot",
                    name: "৳১০,৮০০ সাপ্তাহিক স্লটস ১০৮০% রিলোড বোনাস",
                    levels: makeLevels([
                        {rate:40,cap:2000},{rate:60,cap:1800},
                        {rate:80,cap:1600},{rate:100,cap:1400},
                        {rate:120,cap:1200},{rate:140,cap:1000},
                        {rate:160,cap:800},{rate:180,cap:600},
                        {rate:200,cap:400}
                    ],200,1000,18),
                    description: (l,n) => `স্লটস ১০৮০% রিলোড বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "sports",
                    name: "১০০% দৈনিক স্পোর্টস রিলোড সর্বোচ্চ বোনাস ৳২,০০০",
                    levels: sports(
                        [25,30,45],[350,650,1000],[15,18,20],[200,600,1000]
                    ),
                    description: (l,n) => `১০০% দৈনিক স্পোর্টস রিলোড বোনাস এর ${bn(n)}ম ডিপোজিটে ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "first",
                    name: "১৫০% প্রথম জমার সর্বোচ্চ বোনাস ৳১,০০০",
                    levels: makeLevels([{rate:150,cap:1000}],200,25000,18),
                    description: l => `১৫০% প্রথম জমার বোনাস`
                },
                {
                    id: "reload",
                    name: "৬৫% দৈনিক আনলিমিটেড রিলোড সর্বোচ্চ বোনাস ৳৬,৫০০",
                    levels: makeLevels([{rate:65,cap:6500}],200,25000,12),
                    description: l => `দৈনিক ${bn(l.rate)}% রিলোড বোনাস`
                }
            ]
        },

        /* =========================
           SBJ66
        ========================= */
        SBJ66: {
            categories: [
                {
                    id: "slot",
                    name: "৳১১,০০০ স্লট ১১০০% সাপ্তাহিক রিলোড বোনাস",
                    levels: makeLevels([
                        {rate:40,cap:2000},{rate:60,cap:1850},
                        {rate:75,cap:1650},{rate:100,cap:1500},
                        {rate:125,cap:1250},{rate:150,cap:1000},
                        {rate:165,cap:750},{rate:185,cap:600},
                        {rate:200,cap:400}
                    ],200,1000,18),
                    description: (l,n) => `১১০০% সাপ্তাহিক স্লট রিলোড বোনাস এর ${bn(n)}ম ডিপোজিটে ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "sports",
                    name: "১৮৮% ডেইলি রিলোড বোনাস স্পোর্টস সর্বোচ্চ বোনাস ৳২,৫০০",
                    levels: sports(
                        [31,69,88],[400,600,1500],[18,20,22],[200,600,1000]
                    ),
                    description: (l,n) => `১৮৮% ডেইলি স্পোর্টস রিলোড বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "first",
                    name: "১৫০% প্রথম জমার সর্বোচ্চ বোনাস ৳১,০০০",
                    levels: makeLevels([{rate:150,cap:1000}],200,25000,18),
                    description: l => `${bn(l.rate)}% প্রথম ডিপোজিট বোনাস`
                },
                {
                    id: "reload",
                    name: "৬৫% দৈনিক আনলিমিটেড রিলোড সর্বোচ্চ বোনাস ৳৬,৫০০",
                    levels: makeLevels([{rate:65,cap:6500}],200,25000,12),
                    description: l => `দৈনিক ${bn(l.rate)}% রিলোড বোনাস`
                }
            ]
        },

        /* =========================
           BETJDB
        ========================= */
        BETJDB: {
            categories: [
                {
                    id: "slot",
                    name: "৳৯৪৫০ স্লট ৮৮৮% সাপ্তাহিক রিলোড বোনাস",
                    levels: makeLevels([
                        {rate:55,cap:275},{rate:75,cap:1550},
                        {rate:95,cap:1450},{rate:125,cap:1350},
                        {rate:155,cap:1250},{rate:175,cap:1150},
                        {rate:208,cap:1050}
                    ],500,5000,18),
                    description: (l,n) => `৮৮৮% সাপ্তাহিক রিলোড বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },

                {
                    id: "sports",
                    name: "১০০% দৈনিক স্পোর্টস রিলোড সর্বোচ্চ বোনাস ৳২,০০০",
                    levels: sports(
                        [20,30,50],[400,600,1000],[18,20,22],[200,500,1000]
                    ),
                    description: (l,n) => `১০০% দৈনিক রিলোড বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },

                {
                    id: "first",
                    name: "১৮৮% ফার্স্ট ডিপোজিট সকল JDB গেমস সর্বোচ্চ বোনাস ৳১,৮৮৮",
                    levels: makeLevels([{rate:188,cap:1888}],200,25000,20),
                    description: l => `১৮৮% ফার্স্ট ডিপোজিট`
                },
                {
                    id: "reload",
                    name: "৩৫% দৈনিক আনলিমিটেড রিলোড সকল JDB গেমস সর্বোচ্চ বোনাস ৳৬,০০০",
                    levels: makeLevels([{rate:35,cap:6000}],200,25000,8),
                    description: l => `৩৫% দৈনিক আনলিমিটেড রিলোড`
                }
            ]
        },

        /* =========================
           BDVEGAS
        ========================= */
        BDVEGAS: {
            categories: [
                {
                    id: "slot",
                    name: "স্লট ৬৬০% সাপ্তাহিক প্রগতিশীল বোনাস সর্বোচ্চ বোনাস ৳৬,৬০০",
                    levels: makeLevels([
                        {rate:35,cap:1600},{rate:65,cap:1400},
                        {rate:95,cap:1200},{rate:125,cap:1000},
                        {rate:155,cap:800},{rate:185,cap:600}
                    ],200,2000,15),
                    description: (l,n) => `৬৬০% সাপ্তাহিক প্রগতিশীল বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "slot200",
                    name: "২০০% JILI স্লটস ওয়েলকাম বোনাস সর্বোচ্চ বোনাস ৳২,০০০",
                    levels: makeLevels([{rate:200,cap:2000}],500,25000,18),
                    description: l => `২০০% JILI স্লটস ওয়েলকাম বোনাস `
                },
                {
                    id: "crash",
                    name: "ক্র্যাশ গেমসে ৫০% ওয়েলকাম বোনাস সর্বোচ্চ বোনাস ৳৩,০০০",
                    levels: makeLevels([{rate:50,cap:3000}],200,null,20),
                    description: l => `ক্র্যাশ গেমসে ৫০% ওয়েলকাম বোনাস`
                },
                {
                    id: "casinoReload",
                    name: "২৫% ক্যাসিনো রিলোড বোনাস ৳২,০০০",
                    levels: makeLevels([{rate:25,cap:2000}],200,null,15),
                    description: l => `২৫% ক্যাসিনো রিলোড বোনাস`
                },
                {
                    id: "jiliReload",
                    name: "৬৫% দৈনিক JILI স্লট রিলোড বোনাস ৳৫,০০০ ",
                    levels: makeLevels([{rate:65,cap:5000}],200,null,12),
                    description: l => `৬৫% দৈনিক JILI স্লট রিলোড বোনাস`
                },
                {
                    id: "allGames",
                    name: "সকল গেমে ১০০% স্বাগত বোনাস",
                    levels: makeLevels([{rate:100,cap:null,min:1000}],1000,null,12),
                    description: l => `সকল গেমে ১০০% স্বাগত বোনাস`
                },
                {
                    id: "casinoWelcome",
                    name: "ক্যাসিনোতে ৬৬% স্বাগত বোনাস",
                    levels: makeLevels([{rate:66,cap:1500}],200,25000,12),
                    description: l => `ক্যাসিনোতে ৬৬% স্বাগত বোনাস`
                },
                {
                    id: "count",
                    name: "৪৮০% সাপ্তাহিক ৫,০০০ টাকার রিলোড বোনাস",
                    levels: countBonus(
                        [30,45,55,65,85,100,100],
                        [400,500,600,700,900,900,1000],
                        [14,18,19,20,22,20,20],
                        [200,500,600,700,900,1000,1500]
                    ),
                    description: (l,n) => `৪৮০% সাপ্তাহিক রিলোড বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                }
            ]
        },

        /* =========================
           CPC88
        ========================= */
        CPC88: {
            categories: [
                {
                    id: "slot",
                    name: "স্লট সাপ্তাহিক ৬৬০% প্রগ্রেসিভ বোনাস সর্বোচ্চ বোনাস ৳৬,৬০০",
                    levels: makeLevels([
                        {rate:35,cap:1600},{rate:65,cap:1400},
                        {rate:95,cap:1200},{rate:125,cap:1000},
                        {rate:155,cap:800},{rate:185,cap:600}
                    ],200,2000,15),
                    description: (l,n) => `স্লট সাপ্তাহিক ৬৬০% প্রগ্রেসিভ বোনাসের ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "count",
                    name: "৪৮০% সাপ্তাহিক ৫,০০০ টাকার রিলোড বোনাস",
                    levels: countBonus(
                        [30,45,55,65,85,100,100],
                        [400,500,600,700,900,900,1000],
                        [14,18,19,20,22,20,20],
                        [200,500,600,700,900,1000,1500]
                    ),
                    description: (l,n) => `৪৮০% সাপ্তাহিক রিলোড বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "casino",
                    name: "ক্যাসিনোতে ৬৬% স্বাগত বোনাস সর্বোচ্চ বোনাস ৳১,৫০০",
                    levels: makeLevels([{rate:66,cap:1500}],200,25000,12),
                    description: l => `ক্যাসিনোতে ৬৬% স্বাগত বোনাস`
                },
                {
                    id: "crash",
                    name: "ক্র্যাশ গেমস ৫০% স্বাগত বোনাস সর্বোচ্চ বোনাস ৳৩,০০০",
                    levels: makeLevels([{rate:50,cap:3000}],200,null,20),
                    description: l => `ক্র্যাশ গেমস ৫০% স্বাগত বোনাস `
                },
                {
                    id: "jili",
                    name: "JILI স্লটস গেমে ২০০% স্বাগতম বোনাস সর্বোচ্চ বোনাস ৳২,০০০",
                    levels: makeLevels([{rate:200,cap:2000}],500,25000,18),
                    description: l => `JILI স্লটস গেমে ২০০% স্বাগতম বোনাস `
                },
                {
                    id: "casinoReload",
                    name: "ক্যাসিনো ২৫% ডেইলি রিলোড বোনাস সর্বোচ্চ বোনাস ৳২,০০০",
                    levels: makeLevels([{rate:25,cap:2000}],200,25000,15),
                    description: l => `ক্যাসিনো ২৫% ডেইলি রিলোড বোনাস `
                },
                {
                    id: "jiliReload",
                    name: "৬৫% JILI স্লট রিলোড বোনাস সর্বোচ্চ ডিপোজিট ৳৫,০০০",
                    levels: makeLevels([{rate:65,cap:null,min:200}],5000,null,12),
                    description: l => `৬৫% JILI স্লট রিলোড বোনাস`
                }


            ]
        },

        /* =========================
           DESHI777
        ========================= */
        DESHI777: {
            categories: [
                {
                    id: "slot",
                    name: "স্লট সাপ্তাহিক ৬৬০% প্রগ্রেসিভ বোনাস সর্বোচ্চ বোনাস ৳৬,৬০০",
                    levels: makeLevels([
                        {rate:35,cap:1600},{rate:65,cap:1400},
                        {rate:95,cap:1200},{rate:125,cap:1000},
                        {rate:155,cap:800},{rate:185,cap:600}
                    ],200,2000,15),
                    description: (l,n) => `স্লট সাপ্তাহিক ৬৬০% প্রগ্রেসিভ বোনাসের ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "count",
                    name: "৪৮০% সাপ্তাহিক ৫,০০০ টাকার রিলোড বোনাস",
                    levels: countBonus(
                        [30,45,55,65,85,100,100],
                        [400,500,600,700,900,900,1000],
                        [14,18,19,20,22,20,20],
                        [200,500,600,700,900,1000,1500]
                    ),
                    description: (l,n) => `৪৮০% সাপ্তাহিক রিলোড বোনাস এর ${bn(n)}ম ডিপোজিট ${bn(l.rate)}% বোনাস`
                },
                {
                    id: "crash",
                    name: "ক্র্যাশ গেমস ৫০% স্বাগত বোনাস সর্বোচ্চ বোনাস ৳৩,০০০",
                    levels: makeLevels([{rate:50,cap:3000}],200,null,20),
                    description: l => `ক্র্যাশ গেমস ৫০% স্বাগত বোনাস `
                },
                {
                    id: "jili",
                    name: "JILI স্লটস গেমে ২০০% স্বাগতম বোনাস সর্বোচ্চ বোনাস ৳২,০০০",
                    levels: makeLevels([{rate:200,cap:2000}],500,25000,18),
                    description: l => `JILI স্লটস গেমে ২০০% স্বাগতম বোনাস `
                },
                {
                    id: "casino",
                    name: "ক্যাসিনোতে ৬৬% স্বাগত বোনাস সর্বোচ্চ বোনাস ৳১,৫০০",
                    levels: makeLevels([{rate:66,cap:1500}],200,25000,12),
                    description: l => `ক্যাসিনোতে ৬৬% স্বাগত বোনাস`
                },
                {
                    id: "casinoReload",
                    name: "ক্যাসিনো ২৫% ডেইলি রিলোড বোনাস সর্বোচ্চ বোনাস ৳২,০০০",
                    levels: makeLevels([{rate:25,cap:2000}],200,25000,15),
                    description: l => `ক্যাসিনো ২৫% ডেইলি রিলোড বোনাস `
                },
                {
                    id: "jiliReload",
                    name: "৬৫% JILI স্লট রিলোড বোনাস সর্বোচ্চ ডিপোজিট ৳৫,০০০",
                    levels: makeLevels([{rate:65,cap:null,min:200}],5000,null,12),
                    description: l => `৬৫% JILI স্লট রিলোড বোনাস`
                }

            ]
        }
    };

    let selectedBrand = "DARAZPLAY";

    const bn = value => Number(value).toLocaleString("bn-BD");

    function money(value) {
        return bn(Math.round(value * 100) / 100);
    }

    function getWorkspace() {
        return document.getElementById("bonusWorkspace");
    }

    function renderBonusWorkspace(brand) {
        const workspace = getWorkspace();
        if (!workspace) return;

        if (!BRAND_CONFIG[brand]) {
            workspace.innerHTML = `
                <div class="bonus-empty-icon">
                    <i class="fas fa-gift"></i>
                </div>
                <h3>${brand}</h3>
                <p>এই Brand-এর Bonus Configuration এখনো তৈরি করা হয়নি।</p>
                <span class="bonus-coming-soon">CONFIGURATION PENDING</span>
            `;
            return;
        }

        const config = BRAND_CONFIG[brand];

        workspace.innerHTML = `
            <div class="bonus-calculator">

                <div class="bonus-calculator-heading">
                    <div>
                        <span class="bonus-eyebrow">BONUS MANAGEMENT</span>
                        <h3>${brand} BONUS CALCULATOR</h3>
                        <p>এক বা একাধিক Bonus নির্বাচন করে হিসাব তৈরি করুন</p>
                    </div>
                    <div class="bonus-calculator-icon">
                        <i class="fas fa-calculator"></i>
                    </div>
                </div>

                <div class="bonus-category-list">
                    ${config.categories.map(category => `
                        <div class="bonus-category-card" data-category="${category.id}">

<div class="bonus-category-top">
    <div class="bonus-category-title">
        <strong>${category.name}</strong>
    </div>
    <span class="bonus-category-tag">BONUS</span>
</div>

                            <div class="bonus-category-fields">
    <div class="bonus-field">
        <label>SELECT LEVEL</label>
        <select class="bonus-level" data-id="${category.id}">
            ${category.levels.map((level, index) => {
                const ordinal = [
                    "১ম",
                    "২য়",
                    "৩য়",
                    "৪র্থ",
                    "৫ম",
                    "৬ষ্ঠ",
                    "৭ম",
                    "৮ম",
                    "৯ম"
                ];

                const depositName = ordinal[index] || `${bn(index + 1)}তম`;

                const label = category.levels.length > 1
                    ? (level.label || `${depositName} ডিপোজিট — ${bn(level.rate)}%`)
                    : (level.label || `${depositName} ডিপোজিট — ${bn(level.rate)}%`);

                return `
                    <option value="${index}">
                        ${label}
                    </option>
                `;
            }).join("")}
        </select>
    </div>

                                <div class="bonus-field">
                                    <label>DEPOSIT AMOUNT (৳)</label>
                                    <input type="number"
                                           class="bonus-deposit"
                                           data-id="${category.id}"
                                           min="0"
                                           step="1"
                                           placeholder="Enter deposit">
                                </div>
                            </div>

                            <div class="bonus-category-rule" data-rule="${category.id}">
                                ${ruleText(category.levels[0])}
                            </div>

                            <div class="bonus-category-result" data-result="${category.id}">
                                <span>Bonus: ৳০</span>
                                <span>Turnover: ০X</span>
                            </div>

                            <div class="bonus-category-error"
                                 data-error="${category.id}"
                                 aria-live="polite"></div>
                        </div>
                    `).join("")}
                </div>

                <div class="bonus-total-panel">
                    <div class="bonus-total-heading">
                        <h4><i class="fas fa-chart-pie"></i> TOTAL CALCULATION</h4>
                        <span>SELECTED BONUSES</span>
                    </div>

                    <div class="bonus-total-grid">
                        <div class="bonus-total-item">
                            <span>Total Deposit</span>
                            <strong id="bonusTotalDeposit">৳০</strong>
                        </div>
                        <div class="bonus-total-item">
                            <span>Total Bonus</span>
                            <strong id="bonusTotalBonus">৳০</strong>
                        </div>
                        <div class="bonus-total-item">
                            <span>Account Total</span>
                            <strong id="bonusAccountTotal">৳০</strong>
                        </div>
                        <div class="bonus-total-item">
                            <span>Extra Deposit (1X)</span>
                            <strong id="bonusTotalExtraDeposit">৳০</strong>
                        </div>
                        <div class="bonus-total-item highlight">
                            <span>Total Turnover</span>
                            <strong id="bonusTotalTurnover">৳০</strong>
                        </div>
                    </div>
                </div>

                <div class="bonus-message-panel">
                    <div class="bonus-message-heading">
                        <div>
                            <h4><i class="fas fa-comment-dots"></i> CUSTOMER MESSAGE</h4>
                            <p>Customer-কে পাঠানোর জন্য তৈরি করা মেসেজ</p>
                        </div>
                        <button type="button" id="bonusCopyMessage" disabled>
                            <i class="fas fa-copy" aria-hidden="true"></i><span>COPY MESSAGE</span>
                        </button>
                    </div>

                    <textarea id="bonusCustomerMessage"
                              readonly
                              placeholder="Bonus নির্বাচন করে Deposit Amount দিন। Customer message এখানে তৈরি হবে।"></textarea>

                    <div id="bonusMessageStatus" aria-live="polite"></div>
                </div>

            </div>
        `;

        updateCalculator();
    }

function ruleText(level) {
    const capText = level.cap == null
        ? "Maximum bonus not specified"
        : `Maximum ৳${money(level.cap)}`;

    const minText = level.min == null ? "Minimum deposit not specified" : `৳${money(level.min)}`;
    const maxText = level.max == null ? "No maximum deposit specified" : `৳${money(level.max)}`;
    const depositText = `${minText} – ${maxText}`;

    const turnoverText = level.turnover == null
        ? "Turnover rule not specified"
        : `Turnover ${bn(level.turnover)}X`;

    return `Bonus ${bn(level.rate)}% · ${capText} · Deposit ${depositText} · ${turnoverText}`;
}

    function getCategoryData(id) {
        return BRAND_CONFIG[selectedBrand].categories.find(item => item.id === id);
    }

    function calculateCategory(category) {
    const workspace = getWorkspace();

    const depositInput = workspace.querySelector(
        `.bonus-deposit[data-id="${category.id}"]`
    );

    const levelSelect = workspace.querySelector(
        `.bonus-level[data-id="${category.id}"]`
    );

    const depositValue = depositInput.value.trim();
    const enabled = depositValue !== "";
    const deposit = Number(depositValue);

    const levelIndex = Number(levelSelect.value);
    const level = category.levels[levelIndex];

    const result = {
        enabled,
        valid: false,
        deposit: 0,
        bonus: 0,
        total: 0,
        extraDeposit: 0,
        turnover: 0,
        level,
        description: ""
    };

    if (!level) {
        return { ...result, error: "সঠিক Level নির্বাচন করুন।" };
    }

    workspace.querySelector(`[data-rule="${category.id}"]`).textContent =
        ruleText(level);

    if (!enabled) return result;

    if (!Number.isFinite(deposit) || deposit <= 0) {
        return { ...result, error: "Deposit Amount সঠিকভাবে দিন।" };
    }

    if (
        (level.min != null && deposit < level.min) ||
        (level.max != null && deposit > level.max)
    ) {
        let rangeText = "";

        if (level.min != null && level.max != null) {
            rangeText = `৳${money(level.min)} থেকে ৳${money(level.max)}`;
        } else if (level.min != null) {
            rangeText = `কমপক্ষে ৳${money(level.min)}`;
        } else if (level.max != null) {
            rangeText = `সর্বোচ্চ ৳${money(level.max)}`;
        }

        return {
            ...result,
            error: rangeText
                ? `Deposit Amount ${rangeText} হতে হবে।`
                : "Deposit Amount সঠিক নয়।"
        };
    }

    const rawBonus = deposit * level.rate / 100;

    const bonus = level.cap == null
        ? rawBonus
        : Math.min(rawBonus, level.cap);

    const total = deposit + bonus;

    const eligibleDeposit = level.cap != null && level.rate > 0
        ? Math.min(deposit, level.cap / (level.rate / 100))
        : deposit;

    const extraDeposit = Math.max(0, deposit - eligibleDeposit);

    const turnover = level.turnover == null
        ? null
        : (eligibleDeposit + bonus) * level.turnover + extraDeposit;

    result.valid = true;
    result.deposit = deposit;
    result.bonus = bonus;
    result.total = total;
    result.extraDeposit = extraDeposit;
    result.turnover = turnover;

    result.description = category.description
        ? category.description(level, levelIndex + 1)
        : `${category.name} ${bn(level.rate)}% বোনাস`;

    return result;
}

    function updateCalculator() {
        const workspace = getWorkspace();
        if (!workspace || !BRAND_CONFIG[selectedBrand]) return;

        let totalDeposit = 0;
        let totalBonus = 0;
        let totalAccount = 0;
        let totalExtraDeposit = 0;
        let totalTurnover = 0;
        let hasUnknownTurnover = false;
        let descriptions = [];
        let hasError = false;
        let selectedCount = 0;

        BRAND_CONFIG[selectedBrand].categories.forEach(category => {
            const result = calculateCategory(category);

            const resultElement = workspace.querySelector(
                `[data-result="${category.id}"]`
            );
            const errorElement = workspace.querySelector(
                `[data-error="${category.id}"]`
            );

            errorElement.textContent = result.error || "";
            // Show deposit-range validation messages prominently in red.
            errorElement.style.color = result.error ? "#e53935" : "";
            errorElement.style.fontSize = result.error ? "17px" : "";
            errorElement.style.fontWeight = result.error ? "800" : "";
            errorElement.style.lineHeight = result.error ? "1.5" : "";

            const card = workspace.querySelector(
                `[data-category="${category.id}"]`
            );

            card.classList.toggle("selected", result.enabled);
            card.classList.toggle("has-error", Boolean(result.error));

            if (!result.enabled) {
                resultElement.innerHTML =
                    `<span>Bonus: ৳০</span><span>Turnover: ০X</span>`;
                return;
            }

            selectedCount++;

            if (!result.valid) {
                hasError = true;
                resultElement.innerHTML =
                    `<span>Bonus: —</span><span>Turnover: —</span>`;
                return;
            }

            totalDeposit += result.deposit;
            totalBonus += result.bonus;
            totalAccount += result.total;
            totalExtraDeposit += result.extraDeposit;

            if (result.turnover == null) {
                hasUnknownTurnover = true;
            } else {
                totalTurnover += result.turnover;
            }

            descriptions.push(result.description);

            resultElement.innerHTML = `
                <span>Bonus: ৳${money(result.bonus)}</span>
                <span>Extra Deposit (1X): ৳${money(result.extraDeposit)}</span>
                <span>Turnover: ${result.level.turnover == null
                    ? "Not specified"
                    : `${bn(result.level.turnover)}X + Extra 1X`}</span>
            `;
        });

        workspace.querySelector("#bonusTotalDeposit").textContent =
            `৳${money(totalDeposit)}`;
        workspace.querySelector("#bonusTotalBonus").textContent =
            `৳${money(totalBonus)}`;
        workspace.querySelector("#bonusAccountTotal").textContent =
            `৳${money(totalAccount)}`;
        workspace.querySelector("#bonusTotalExtraDeposit").textContent =
            `৳${money(totalExtraDeposit)}`;
        workspace.querySelector("#bonusTotalTurnover").textContent =
            hasUnknownTurnover ? "Not specified" : `৳${money(totalTurnover)}`;

        const messageBox = workspace.querySelector("#bonusCustomerMessage");
        const copyButton = workspace.querySelector("#bonusCopyMessage");

        // Reset previous copy feedback whenever the calculation/message changes.
        resetCopyButton(copyButton);
        const statusElement = workspace.querySelector("#bonusMessageStatus");
        if (statusElement) {
            statusElement.textContent = "";
            statusElement.className = "";
        }

        if (selectedCount === 0) {
            messageBox.value = "";
            messageBox.placeholder =
                "Bonus নির্বাচন করে Deposit Amount দিন। Customer message এখানে তৈরি হবে।";
            copyButton.disabled = true;
            return;
        }

        if (hasError || descriptions.length !== selectedCount) {
            messageBox.value = "দয়া করে সঠিক Deposit Amount দিন।";
            copyButton.disabled = true;
            return;
        }

        const descriptionText = descriptions.join(" ও ");

        const turnoverMessage = hasUnknownTurnover
            ? "নির্বাচিত কিছু বোনাসের টার্নওভার শর্ত এখানে নির্দিষ্ট নেই, তাই সঠিক টার্নওভার জানতে সংশ্লিষ্ট বোনাসের শর্ত যাচাই করতে হবে।"
            : `বোনাসের শর্ত অনুযায়ী আপনাকে মোট ${money(totalTurnover)} টাকার টার্নওভার করতে হবে। টার্নওভার সম্পূর্ণ হলে প্রযোজ্য টাকা আপনার মূল ওয়ালেটে যোগ হবে। এরপর আপনি উইথড্র করতে পারবেন।`;

        messageBox.value =
            `স্যার, আপনি যদি ${descriptionText} নিয়ে ${money(totalDeposit)} টাকা ডিপোজিট করেন, তাহলে আপনি ${money(totalBonus)} টাকা বোনাস পাবেন। আপনার অ্যাকাউন্টে মোট ${money(totalAccount)} টাকা যোগ হবে। ${turnoverMessage} 🙏`;

        copyButton.disabled = false;
    }

    async function copyCustomerMessage() {
        const workspace = getWorkspace();
        const textarea = workspace?.querySelector("#bonusCustomerMessage");
        const message = textarea?.value;
        const copyButton = workspace?.querySelector("#bonusCopyMessage");

        if (!message || !copyButton || copyButton.disabled) return;

        let copied = false;

        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(message);
                copied = true;
            } else {
                throw new Error("Clipboard API unavailable");
            }
        } catch (error) {
            try {
                textarea.focus();
                textarea.select();
                textarea.setSelectionRange(0, textarea.value.length);
                copied = document.execCommand("copy");
            } catch (fallbackError) {
                copied = false;
            }
        }

        if (copied) {
            copyButton.classList.remove("copy-error");
            copyButton.classList.add("copy-success");
            copyButton.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i><span>COPIED!</span>';
            copyButton.setAttribute("aria-label", "Message copied");
            showCopyStatus("মেসেজটি সফলভাবে কপি হয়েছে। এখন Customer-কে পাঠাতে পারবেন।", "success");
        } else {
            copyButton.classList.remove("copy-success");
            copyButton.classList.add("copy-error");
            copyButton.innerHTML = '<i class="fas fa-rotate-right" aria-hidden="true"></i><span>TRY AGAIN</span>';
            copyButton.setAttribute("aria-label", "Copy failed. Try again");
            showCopyStatus("মেসেজ কপি করা যায়নি। আবার চেষ্টা করুন অথবা মেসেজটি Select করে Copy করুন।", "error");
        }
    }

    function resetCopyButton(button) {
        if (!button) return;
        button.classList.remove("copy-success", "copy-error");
        button.innerHTML = '<i class="fas fa-copy" aria-hidden="true"></i><span>COPY MESSAGE</span>';
        button.removeAttribute("aria-label");
    }

    function showCopyStatus(message, state) {
        const status = getWorkspace()?.querySelector("#bonusMessageStatus");
        if (!status) return;
        status.textContent = message;
        status.className = state ? `copy-status-${state}` : "";
        status.setAttribute("role", state === "error" ? "alert" : "status");
    }

    function selectBonusBrand(brand) {
        if (!BONUS_BRANDS.includes(brand)) return;

        selectedBrand = brand;
        applyBrandTheme(brand);

        document.querySelectorAll(".bonus-brand-btn").forEach(button => {
            button.classList.toggle("active", button.dataset.brand === brand);
        });

        const title = document.getElementById("bonusSelectedBrand");
        if (title) title.textContent = brand;

        renderBonusWorkspace(brand);
        // Re-apply after rendering so newly-created calculator elements inherit the active palette.
        applyBrandTheme(brand);
    }

function initBonusModule() {
    const buttons = document.querySelectorAll(".bonus-brand-btn");

    buttons.forEach(button => {
        button.addEventListener("click", function () {
            selectBonusBrand(this.dataset.brand);
        });
    });

    const workspace = getWorkspace();

    if (workspace) {

        // Deposit Amount Input
        workspace.addEventListener("input", function (event) {

            if (!event.target.matches(".bonus-deposit")) return;

            const currentInput = event.target;

            // একই Brand-এর অন্য সব Category Amount Clear
            if (currentInput.value.trim() !== "") {

                workspace.querySelectorAll(".bonus-deposit").forEach(input => {

                    if (input !== currentInput) {
                        input.value = "";
                    }

                });
            }

            updateCalculator();
        });

        // Level Change
        workspace.addEventListener("change", function (event) {

            if (event.target.matches(".bonus-level")) {
                updateCalculator();
            }

        });

        // Copy Message
        workspace.addEventListener("click", function (event) {

            const copyButton = event.target.closest("#bonusCopyMessage");

            if (copyButton && !copyButton.disabled) {
                copyCustomerMessage();
            }

        });
    }

    selectBonusBrand(selectedBrand);
}

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initBonusModule);
    } else {
        initBonusModule();
    }

    window.BONUS_MODULE = {
        getSelectedBrand: () => selectedBrand,
        getBrands: () => [...BONUS_BRANDS],
        selectBrand: selectBonusBrand,
        refresh: updateCalculator
    };

})();
