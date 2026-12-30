/*
 * SendRate — single configuration file.
 * Update provider URLs (swap in affiliate links once approved) and Telegram links here.
 * Every link on the site is read from this file.
 */
window.SENDRATE_CONFIG = {
  brand: "SendRate",

  // Live reference-rate source (Frankfurter API v2, no key required).
  ratesApi: "https://api.frankfurter.dev/v2/rates",
  rateSourceLabel: "Frankfurter Central Bank Blend",

  // Optional secure server-side Quote Engine API origin (see api/README.md).
  // Leave empty on static GitHub Pages to run the built-in CORS-safe browser adapters.
  quoteApi: "",

  // Multi-provider and bank quotes fetched from Wise Comparison API v4.
  comparisonApi: "https://api.wise.com/v4/comparisons",

  // Official central-bank daily published FX feed (Bank of Canada Valet API, CORS-enabled).
  bankOfCanadaApi: "https://www.bankofcanada.ca/valet/observations",

  // Automatic background refresh interval in milliseconds (30 minutes, active tab only).
  autoRefreshMs: 1800000,

  // Nepal Rastra Bank official forex page (linked on Nepal mode).
  nrbPage: "https://www.nrb.org.np/forex/",

  // Origin countries for the dedicated Nepal & India calculator.
  origins: [
    { code: "USD", country: "USA", flag: "🇺🇸", symbol: "$", primary: true, wise: { NPR: true, INR: true } },
    { code: "GBP", country: "UK", flag: "🇬🇧", symbol: "£", primary: true, wise: { NPR: true, INR: true } },
    { code: "AUD", country: "Australia", flag: "🇦🇺", symbol: "A$", primary: true, wise: { NPR: true, INR: true } },
    { code: "CAD", country: "Canada", flag: "🇨🇦", symbol: "C$", primary: true, wise: { NPR: true, INR: true } },
    { code: "EUR", country: "Europe", flag: "🇪🇺", symbol: "€", primary: true, wise: { NPR: true, INR: true } },
    { code: "AED", country: "UAE", flag: "🇦🇪", symbol: "", primary: true, wise: { NPR: true, INR: true } },
    { code: "JPY", country: "Japan", flag: "🇯🇵", symbol: "¥", primary: true, wise: { NPR: true, INR: true } },
    { code: "KRW", country: "South Korea", flag: "🇰🇷", symbol: "₩", primary: false, wise: { NPR: false, INR: false } },
    { code: "QAR", country: "Qatar", flag: "🇶🇦", symbol: "", primary: false, wise: { NPR: false, INR: false } },
    { code: "SAR", country: "Saudi Arabia", flag: "🇸🇦", symbol: "", primary: false, wise: { NPR: false, INR: false } },
    { code: "MYR", country: "Malaysia", flag: "🇲🇾", symbol: "RM", primary: false, wise: { NPR: true, INR: true } },
    { code: "KWD", country: "Kuwait", flag: "🇰🇼", symbol: "", primary: false, wise: { NPR: false, INR: false } },
    { code: "OMR", country: "Oman", flag: "🇴🇲", symbol: "", primary: false, wise: { NPR: false, INR: false } },
    { code: "BHD", country: "Bahrain", flag: "🇧🇭", symbol: "", primary: false, wise: { NPR: false, INR: false } },
    { code: "SGD", country: "Singapore", flag: "🇸🇬", symbol: "S$", primary: false, wise: { NPR: true, INR: true } },
    { code: "NZD", country: "New Zealand", flag: "🇳🇿", symbol: "NZ$", primary: false, wise: { NPR: true, INR: true } },
    { code: "HKD", country: "Hong Kong", flag: "🇭🇰", symbol: "HK$", primary: false, wise: { NPR: true, INR: true } },
    { code: "CHF", country: "Switzerland", flag: "🇨🇭", symbol: "", primary: false, wise: { NPR: true, INR: true } },
    { code: "SEK", country: "Sweden", flag: "🇸🇪", symbol: "", primary: false, wise: { NPR: true, INR: true } },
    { code: "NOK", country: "Norway", flag: "🇳🇴", symbol: "", primary: false, wise: { NPR: true, INR: true } },
    { code: "DKK", country: "Denmark", flag: "🇩🇰", symbol: "", primary: false, wise: { NPR: true, INR: true } }
  ],
  sources: ["USD", "GBP", "AUD", "CAD", "EUR", "AED", "JPY", "KRW", "QAR", "SAR", "MYR", "KWD", "OMR", "BHD", "SGD", "NZD", "HKD", "CHF", "SEK", "NOK", "DKK"],
  destinations: {
    NPR: { country: "Nepal", flag: "🇳🇵", symbol: "Rs" },
    INR: { country: "India", flag: "🇮🇳", symbol: "₹" }
  },

  telegram: {
    ready: false,
    bot: "https://t.me/SendRateAlertBot",
    nepalChannel: "https://t.me/SendRateNepal",
    indiaChannel: "https://t.me/SendRateIndia"
  },

  // Scalable money transfer provider directory.
  providers: [
    {
      name: "Wise",
      alias: "wise",
      type: "moneyTransferProvider",
      url: "https://wise.com/",
      destinations: ["NPR", "INR"],
      payouts: {
        NPR: ["Bank transfer"],
        INR: ["Bank transfer", "UPI"]
      },
      speed: {
        NPR: "Often same day to Nepali banks; exact timing shown at checkout.",
        INR: "UPI usually instant; bank deposits often within 1 working day."
      }
    },
    {
      name: "Remitly",
      alias: "remitly",
      type: "moneyTransferProvider",
      url: "https://www.remitly.com/",
      destinations: ["NPR", "INR"],
      payouts: {
        NPR: ["Bank deposit", "Mobile wallet", "Cash pickup"],
        INR: ["Bank deposit", "Cash pickup"]
      },
      speed: {
        NPR: "Express (card-funded) can arrive in minutes; Economy 3–5 business days.",
        INR: "Express can arrive in minutes; Economy takes a few business days."
      }
    },
    {
      name: "WorldRemit",
      alias: "world-remit",
      type: "moneyTransferProvider",
      url: "https://www.worldremit.com/",
      destinations: ["NPR", "INR"],
      payouts: {
        NPR: ["Bank transfer", "Mobile money", "Cash pickup"],
        INR: ["Bank transfer", "Cash pickup"]
      },
      speed: {
        NPR: "Mobile money and cash pickup are typically fast; bank transfers take 1–2 working days.",
        INR: "Bank deposits usually arrive within 1–2 working days."
      }
    },
    {
      name: "Xe",
      alias: "xe",
      type: "moneyTransferProvider",
      url: "https://www.xe.com/",
      destinations: ["NPR", "INR"],
      payouts: {
        NPR: ["Bank transfer"],
        INR: ["Bank transfer"]
      },
      speed: {
        NPR: "Usually 1–4 working days depending on funding method.",
        INR: "Usually 1–3 working days depending on funding method."
      }
    },
    {
      name: "Ria Money Transfer",
      alias: "ria",
      type: "moneyTransferProvider",
      url: "https://www.riamoneytransfer.com/",
      destinations: ["NPR", "INR"],
      payouts: {
        NPR: ["Cash pickup", "Bank deposit", "Mobile wallet"],
        INR: ["Bank deposit", "Cash pickup"]
      },
      speed: {
        NPR: "Cash pickup can be ready in minutes; bank deposits typically take 1–3 working days.",
        INR: "Bank deposits typically take 1–3 working days."
      }
    },
    {
      name: "Western Union",
      alias: "western-union",
      type: "moneyTransferProvider",
      url: "https://www.westernunion.com/",
      destinations: ["NPR", "INR"],
      payouts: {
        NPR: ["Cash pickup", "Bank deposit", "Mobile wallet"],
        INR: ["Bank deposit", "Cash pickup"]
      },
      speed: {
        NPR: "Cash pickup can be ready in minutes; bank deposits typically take 1–2 business days.",
        INR: "Cash pickup in minutes; bank deposits vary by payment method."
      }
    },
    {
      name: "MoneyGram",
      alias: "moneygram",
      type: "moneyTransferProvider",
      url: "https://www.moneygram.com/",
      supportedSendCountries: ["US", "GB", "CA", "AU", "DE", "FR", "ES", "IT", "NL", "IE", "AE", "SG"],
      supportedReceiveCountries: ["IN", "NP", "MX", "PH", "NG", "PK", "BD", "VN", "CO", "BR", "KE", "GH"],
      destinations: ["NPR", "INR"],
      payouts: {
        NPR: ["Cash pickup", "Bank deposit", "Mobile wallet"],
        INR: ["Bank deposit", "Cash pickup"],
        MXN: ["Cash pickup", "Bank deposit"],
        PHP: ["Cash pickup", "Bank deposit", "Mobile wallet"],
        NGN: ["Bank deposit", "Cash pickup"]
      },
      speed: {
        NPR: "Cash pickup can arrive in minutes; bank deposits depend on receiving bank cut-off times.",
        INR: "Bank deposits and cash pickup vary by payment method."
      },
      note: "Direct public quote API unavailable without partner credentials. Check live rates and fees on MoneyGram's website."
    },
    {
      name: "Xoom (PayPal)",
      alias: "xoom",
      type: "moneyTransferProvider",
      url: "https://www.xoom.com/",
      supportedSendCountries: ["US", "CA", "GB", "DE", "FR", "ES", "IT", "NL", "IE", "BE", "AT", "PT"],
      supportedReceiveCountries: ["IN", "NP", "MX", "PH", "NG", "PK", "BD", "VN", "CO", "BR", "KE", "GH", "LK"],
      destinations: ["NPR", "INR"],
      payouts: {
        NPR: ["Bank deposit", "Cash pickup"],
        INR: ["Bank deposit", "UPI", "Cash pickup"],
        MXN: ["Bank deposit", "Cash pickup"],
        PHP: ["Bank deposit", "Cash pickup", "Mobile wallet"]
      },
      speed: {
        NPR: "Bank deposits typically arrive within minutes to 1 business day.",
        INR: "Bank deposits and UPI often arrive in minutes."
      }
    },
    {
      name: "Taptap Send",
      alias: "taptap-send",
      type: "moneyTransferProvider",
      url: "https://www.taptapsend.com/",
      detailsUrl: "https://support.taptapsend.com/en/receiving-countries",
      // Verified against support.taptapsend.com (Dec 2026): sends from US, UK, CA, AU, UAE, Europe, etc.
      // Does NOT send from Thailand, Nepal, or India.
      supportedSendCountries: ["US", "GB", "CA", "AU", "AE", "BH", "BR", "DE", "FR", "ES", "IT", "NL", "IE", "PT", "AT", "BE"],
      supportedReceiveCountries: ["NP", "IN", "PH", "MX", "NG", "GH", "KE", "PK", "BD", "VN", "CO", "BR", "LK", "ID", "TH", "MY", "KR", "JP", "SG", "CN", "ZA", "TR", "UA", "AR", "CL", "PE", "MA", "ET", "UG", "TZ"],
      destinations: ["NPR"],
      payouts: {
        NPR: ["Bank transfer", "Mobile wallet (IME Pay, Khalti, Prabhu Pay)", "Cash pickup"],
        INR: ["Bank transfer (IMPS / NEFT)"],
        PHP: ["Bank deposit", "Mobile wallet (GCash, Maya)", "Cash pickup"],
        MXN: ["Bank transfer (CLABE)", "Cash pickup"],
        NGN: ["Bank transfer"],
        PKR: ["Bank transfer", "Mobile wallet (JazzCash, Easypaisa)"],
        BDT: ["Bank transfer", "Mobile wallet (bKash, Nagad)"],
        VND: ["Bank transfer"]
      },
      speed: {
        NPR: "Taptap Send official support (checked Dec 2026): 95% of transfers arrive in under 5 minutes. Bank transfers process on weekdays."
      },
      note: "Direct public quote API unavailable (requires mobile app auth; no browser CORS feed). Supports this corridor — check live exchange rate and fee directly on Taptap Send."
    }
  ],

  // Scalable bank directory for international wire & bank-to-bank remittances.
  // No bank exchange rate or fee is hardcoded here — live quotes come only from verified APIs.
  banks: [
    {
      name: "Bank of America",
      alias: "bank-of-america",
      type: "bank",
      url: "https://www.bankofamerica.com/foreign-exchange/wire-transfer/",
      sendCountries: ["US"],
      receiveCountries: ["IN", "NP", "GB", "CA", "AU", "MX", "PH"],
      payouts: ["International wire transfer"],
      speed: "Typically 1–3 business days depending on destination bank.",
      note: "Customer wire rates are account-specific and not exposed via a public quote API."
    },
    {
      name: "Chase (US)",
      alias: "chase",
      type: "bank",
      url: "https://www.chase.com/personal/banking/wire-transfers",
      countries: ["US"],
      destinations: ["INR", "NPR"],
      channels: ["International wire transfer", "Online & branch banking"],
      note: "Live quotes appear automatically on corridors covered by Wise Comparison API v4 (such as US → India). Bank exchange rates and intermediary charges vary by account type."
    },
    {
      name: "Wells Fargo",
      alias: "wells-fargo",
      type: "bank",
      url: "https://www.wellsfargo.com/international-remittances/",
      countries: ["US"],
      destinations: ["INR", "NPR"],
      channels: ["ExpressSend remittance", "International wire transfer"],
      note: "Live quotes appear automatically on corridors covered by Wise Comparison API v4 (such as US → India). Rates and receiving charges vary by account and channel."
    },
    {
      name: "Barclays",
      alias: "barclays",
      type: "bank",
      url: "https://www.barclays.co.uk/ways-to-bank/international-payments/",
      countries: ["GB"],
      destinations: ["INR", "NPR"],
      channels: ["International bank payment (SWIFT)", "Online & mobile banking"],
      note: "Customer FX rates and intermediary bank fees depend on account tier and transfer amount. Confirm directly in Barclays online banking."
    },
    {
      name: "HSBC UK",
      alias: "hsbc",
      type: "bank",
      url: "https://www.hsbc.co.uk/international/send-money-abroad/",
      countries: ["GB"],
      destinations: ["INR", "NPR"],
      channels: ["Global Money Transfer", "International wire (SWIFT)"],
      note: "Rates and fees vary by HSBC account type (standard vs Premier) and transfer channel. Check directly with HSBC before sending."
    },
    {
      name: "State Bank of India (SBI)",
      alias: "sbi",
      type: "bank",
      url: "https://sbi.co.in/web/nri/remittances/nepal-remittance",
      countries: ["IN"],
      destinations: ["NPR", "INR"],
      channels: ["Indo-Nepal Remittance Facility (NEFT)", "SWIFT international wire"],
      note: "Supports Indo-Nepal NEFT remittance channels and international inward/outward wires. Charges and limits vary by branch and RBI/NRB rules."
    },
    {
      name: "HDFC Bank",
      alias: "hdfc-bank",
      type: "bank",
      url: "https://www.hdfcbank.com/personal/pay/money-transfer/remitnow-send-money-abroad",
      countries: ["IN"],
      destinations: ["NPR", "INR"],
      channels: ["RemitNow outward wire", "Inward international remittance"],
      note: "Outward and inward bank transfer rates, GST, and correspondent bank fees vary by customer segment and corridor."
    },
    {
      name: "Nabil Bank",
      alias: "nabil-bank",
      type: "bank",
      url: "https://www.nabilbank.com/individual/remittance",
      countries: ["NP"],
      destinations: ["NPR", "INR"],
      channels: ["Nabil Remit", "SWIFT / Indo-Nepal bank transfer"],
      note: "Major Nepali commercial bank for inward remittances and regulated outward transfers under Nepal Rastra Bank (NRB) rules."
    },
    {
      name: "Global IME Bank",
      alias: "global-ime-bank",
      type: "bank",
      url: "https://www.globalimebank.com/remittance",
      countries: ["NP"],
      destinations: ["NPR", "INR"],
      channels: ["IME / Global Remit", "SWIFT international transfer"],
      note: "Major Nepali bank supporting inward global remittances and regulated cross-border transfers. Verify applicable NRB limits and bank fees directly."
    },
    {
      name: "Bangkok Bank",
      alias: "bangkok-bank",
      type: "bank",
      url: "https://www.bangkokbank.com/en/Personal/Other-Services/Transfers/Transferring-Out-of-Thailand",
      countries: ["TH"],
      destinations: ["INR", "NPR"],
      channels: ["International funds transfer (SWIFT)", "Mobile banking outward transfer"],
      note: "Thai bank outward transfers carry a sending fee plus bank FX spread and possible intermediary charges. Confirm exact terms in Bangkok Bank Mobile Banking."
    },
    {
      name: "Kasikornbank (KBank)",
      alias: "kasikornbank",
      type: "bank",
      url: "https://www.kasikornbank.com/en/personal/services/payment/pages/international-transfer.aspx",
      countries: ["TH"],
      destinations: ["INR", "NPR"],
      channels: ["K PLUS international transfer", "SWIFT outward wire"],
      note: "Supports outward international transfers via K PLUS and branches. Exchange rates and receiving bank charges vary by corridor."
    }
  ],

  // Official websites for providers and banks that can appear in live comparison feeds.
  providerLinks: {
    "wise": "https://wise.com/",
    "remitly": "https://www.remitly.com/",
    "world-remit": "https://www.worldremit.com/",
    "western-union": "https://www.westernunion.com/",
    "xoom": "https://www.xoom.com/",
    "skrill": "https://www.skrill.com/",
    "ofx": "https://www.ofx.com/",
    "paypal": "https://www.paypal.com/",
    "moneygram": "https://www.moneygram.com/",
    "xe": "https://www.xe.com/",
    "ria": "https://www.riamoneytransfer.com/",
    "taptap-send": "https://www.taptapsend.com/",
    "chase": "https://www.chase.com/personal/banking/wire-transfers",
    "wells-fargo": "https://www.wellsfargo.com/international-remittances/",
    "bank-of-america": "https://www.bankofamerica.com/foreign-exchange/wire-transfer/",
    "citibank": "https://www.citi.com/",
    "barclays": "https://www.barclays.co.uk/ways-to-bank/international-payments/",
    "hsbc": "https://www.hsbc.co.uk/international/send-money-abroad/",
    "lloyds": "https://www.lloydsbank.com/banking-with-us/international-payments.html",
    "natwest": "https://www.natwest.com/banking-with-natwest/international-payments.html",
    "santander": "https://www.santander.co.uk/personal/support/ways-to-bank/international-payments",
    "sbi": "https://sbi.co.in/web/nri/remittances/nepal-remittance",
    "hdfc-bank": "https://www.hdfcbank.com/personal/pay/money-transfer/remitnow-send-money-abroad",
    "nabil-bank": "https://www.nabilbank.com/individual/remittance",
    "global-ime-bank": "https://www.globalimebank.com/remittance",
    "bangkok-bank": "https://www.bangkokbank.com/en/Personal/Other-Services/Transfers/Transferring-Out-of-Thailand",
    "kasikornbank": "https://www.kasikornbank.com/en/personal/services/payment/pages/international-transfer.aspx",
    "rbc": "https://www.rbcroyalbank.com/banking-services/international-money-transfer.html",
    "td-bank": "https://www.td.com/ca/en/personal-banking/solutions/global-transfer",
    "westpac": "https://www.westpac.com.au/personal-banking/services/international-money-transfers/",
    "hsbc-australia": "https://www.hsbc.com.au/international/send-money-overseas/",
    "anz": "https://www.anz.com.au/personal/travel-international/international-money-transfers/",
    "commonwealth-bank-of-australia": "https://www.commbank.com.au/international/international-money-transfers.html",
    "national-australia-bank": "https://www.nab.com.au/personal/international-banking/transfer-money-overseas",
    "deutsche-bank": "https://www.deutsche-bank.de/pk/konto-und-karte/geld-senden/auslandsueberweisung.html",
    "sparkasse": "https://www.sparkasse.de/pk/produkte/konten-und-karten/finanzen-verwalten/online-banking/auslandsueberweisung.html",
    "santander-uk": "https://www.santander.co.uk/personal/support/ways-to-bank/international-payments",
    "nationwide": "https://www.nationwide.co.uk/help/payments/international-payments/",
    "halifax": "https://www.halifax.co.uk/bankaccounts/help-guidance/international-payments.html",
    "monese": "https://monese.com/",
    "revolut": "https://www.revolut.com/",
    "n26": "https://n26.com/",
    "ing": "https://www.ing.com/",
    "unicredit": "https://www.unicredit.it/",
    "intesa-sanpaolo": "https://www.intesasanpaolo.com/",
    "bnp": "https://mabanque.bnpparibas/",
    "abn-amro-bank": "https://www.abnamro.nl/",
    "bbva": "https://www.bbva.es/",
    "dbs": "https://www.dbs.com.sg/personal/deposits/pay-with-ease/international-transfers",
    "ocbc": "https://www.ocbc.com/personal-banking/digital-banking/overseas-transfer",
    "uob": "https://www.uob.com.sg/personal/pay/overseas-fund-transfer.page",
    "cibc": "https://www.cibc.com/en/personal-banking/ways-to-bank/sending-receiving-wire-transfers.html",
    "bmo": "https://www.bmo.com/main/personal/bank-accounts/global-money-transfer/",
    "scotiabank": "https://www.scotiabank.com/ca/en/personal/bank-accounts/international-money-transfer.html"
  },

  // CSP-safe brand monogram tokens for provider and bank badges (no external image dependency).
  providerBrands: {
    "wise": { initials: "W", bg: "#9fe870", fg: "#163300" },
    "remitly": { initials: "RM", bg: "#1b4d89", fg: "#ffffff" },
    "world-remit": { initials: "WR", bg: "#5b21b6", fg: "#ffffff" },
    "western-union": { initials: "WU", bg: "#facc15", fg: "#111827" },
    "xoom": { initials: "XM", bg: "#0070ba", fg: "#ffffff" },
    "ofx": { initials: "OX", bg: "#0e7490", fg: "#ffffff" },
    "taptap-send": { initials: "TT", bg: "#059669", fg: "#ffffff" },
    "moneygram": { initials: "MG", bg: "#dc2626", fg: "#ffffff" },
    "ria": { initials: "RI", bg: "#ea580c", fg: "#ffffff" },
    "xe": { initials: "XE", bg: "#003087", fg: "#ffffff" },
    "skrill": { initials: "SK", bg: "#7e22ce", fg: "#ffffff" },
    "paypal": { initials: "PP", bg: "#003087", fg: "#ffffff" },
    "chase": { initials: "CH", bg: "#1d4ed8", fg: "#ffffff" },
    "wells-fargo": { initials: "WF", bg: "#b91c1c", fg: "#ffffff" },
    "bank-of-america": { initials: "BA", bg: "#be123c", fg: "#ffffff" },
    "barclays": { initials: "BC", bg: "#0284c7", fg: "#ffffff" },
    "hsbc": { initials: "HS", bg: "#dc2626", fg: "#ffffff" },
    "hsbc-australia": { initials: "HS", bg: "#dc2626", fg: "#ffffff" },
    "rbc": { initials: "RB", bg: "#1e40af", fg: "#ffffff" },
    "td-bank": { initials: "TD", bg: "#15803d", fg: "#ffffff" },
    "westpac": { initials: "WP", bg: "#b91c1c", fg: "#ffffff" },
    "anz": { initials: "AZ", bg: "#0369a1", fg: "#ffffff" },
    "commonwealth-bank-of-australia": { initials: "CB", bg: "#eab308", fg: "#111827" },
    "national-australia-bank": { initials: "NB", bg: "#18181b", fg: "#ffffff" },
    "deutsche-bank": { initials: "DB", bg: "#1e3a8a", fg: "#ffffff" },
    "sparkasse": { initials: "SP", bg: "#dc2626", fg: "#ffffff" },
    "sbi": { initials: "SB", bg: "#1d4ed8", fg: "#ffffff" },
    "hdfc-bank": { initials: "HD", bg: "#1e3a8a", fg: "#ffffff" },
    "nabil-bank": { initials: "NL", bg: "#15803d", fg: "#ffffff" },
    "global-ime-bank": { initials: "GI", bg: "#b91c1c", fg: "#ffffff" },
    "bangkok-bank": { initials: "BB", bg: "#1e40af", fg: "#ffffff" },
    "kasikornbank": { initials: "KB", bg: "#15803d", fg: "#ffffff" }
  },

  // Never shown (Instarem is closing individual remittances on 31 Jan 2027).
  excludedAliases: ["instarem"]
};
