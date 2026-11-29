/**
 * TrendWise AI - Interactive Frontend Core Application
 * Full implementation of Stock Prediction, Technical Indicators,
 * 50-Tree Random Forest Simulation, Gemini Explainable Insights,
 * Interactive Candlestick Charts, and Historical Feature Matrix.
 */

// --- 1. POPULAR STOCKS REPOSITORY & PRE-CALIBRATED DATA ---
const POPULAR_STOCKS = {
  "Reliance": {
    name: "Reliance Industries Ltd",
    ticker: "RELIANCE.NS",
    exchange: "NSE",
    currency: "₹",
    sector: "Energy & Conglomerate",
    basePrice: 2980.50,
    dailyChange: "+32.40",
    dailyChangePct: "+1.10%",
    direction: "UP",
    upVotes: 37,
    downVotes: 13,
    accuracy: "76.4%",
    precision: "74.2%",
    recall: "78.0%",
    f1: "76.0%",
    high52: "3,024.90",
    low52: "2,210.00"
  },
  "TCS": {
    name: "Tata Consultancy Services",
    ticker: "TCS.NS",
    exchange: "NSE",
    currency: "₹",
    sector: "Information Technology",
    basePrice: 4210.80,
    dailyChange: "+18.90",
    dailyChangePct: "+0.45%",
    direction: "UP",
    upVotes: 34,
    downVotes: 16,
    accuracy: "73.8%",
    precision: "71.5%",
    recall: "75.2%",
    f1: "73.3%",
    high52: "4,592.25",
    low52: "3,310.00"
  },
  "Infosys": {
    name: "Infosys Limited",
    ticker: "INFY.NS",
    exchange: "NSE",
    currency: "₹",
    sector: "Information Technology",
    basePrice: 1945.20,
    dailyChange: "-12.60",
    dailyChangePct: "-0.64%",
    direction: "DOWN",
    upVotes: 18,
    downVotes: 32,
    accuracy: "72.0%",
    precision: "70.1%",
    recall: "73.4%",
    f1: "71.7%",
    high52: "1,991.45",
    low52: "1,358.35"
  },
  "HDFC Bank": {
    name: "HDFC Bank Limited",
    ticker: "HDFCBANK.NS",
    exchange: "NSE",
    currency: "₹",
    sector: "Banking & Financial Services",
    basePrice: 1742.60,
    dailyChange: "+14.80",
    dailyChangePct: "+0.86%",
    direction: "UP",
    upVotes: 39,
    downVotes: 11,
    accuracy: "78.1%",
    precision: "76.5%",
    recall: "80.2%",
    f1: "78.3%",
    high52: "1,794.00",
    low52: "1,363.55"
  },
  "Tata Motors": {
    name: "Tata Motors Limited",
    ticker: "TMPV.NS",
    exchange: "NSE",
    currency: "₹",
    sector: "Automotive",
    basePrice: 985.40,
    dailyChange: "+21.10",
    dailyChangePct: "+2.19%",
    direction: "UP",
    upVotes: 41,
    downVotes: 9,
    accuracy: "75.0%",
    precision: "73.8%",
    recall: "77.5%",
    f1: "75.6%",
    high52: "1,179.05",
    low52: "650.20"
  },
  "ITC Ltd": {
    name: "ITC Limited",
    ticker: "ITC.NS",
    exchange: "NSE",
    currency: "₹",
    sector: "FMCG",
    basePrice: 472.15,
    dailyChange: "+2.40",
    dailyChangePct: "+0.51%",
    direction: "UP",
    upVotes: 31,
    downVotes: 19,
    accuracy: "71.5%",
    precision: "69.8%",
    recall: "73.0%",
    f1: "71.4%",
    high52: "510.65",
    low52: "399.30"
  },
  "Avantel": {
    name: "Avantel Limited",
    ticker: "AVANTEL.NS",
    exchange: "NSE",
    currency: "₹",
    sector: "Defense & Telecom",
    basePrice: 168.90,
    dailyChange: "+6.85",
    dailyChangePct: "+4.23%",
    direction: "UP",
    upVotes: 43,
    downVotes: 7,
    accuracy: "79.2%",
    precision: "77.4%",
    recall: "81.6%",
    f1: "79.4%",
    high52: "198.50",
    low52: "92.10"
  },
  "HBL Power": {
    name: "HBL Power Systems Ltd",
    ticker: "HBLENGINE.NS",
    exchange: "NSE",
    currency: "₹",
    sector: "Electricals & Railways",
    basePrice: 594.30,
    dailyChange: "-8.40",
    dailyChangePct: "-1.39%",
    direction: "DOWN",
    upVotes: 16,
    downVotes: 34,
    accuracy: "74.0%",
    precision: "72.3%",
    recall: "75.8%",
    f1: "74.0%",
    high52: "662.90",
    low52: "245.00"
  },
  "SBI Bank": {
    name: "State Bank of India",
    ticker: "SBIN.NS",
    exchange: "NSE",
    currency: "₹",
    sector: "Public Banking",
    basePrice: 835.60,
    dailyChange: "+11.30",
    dailyChangePct: "+1.37%",
    direction: "UP",
    upVotes: 38,
    downVotes: 12,
    accuracy: "77.0%",
    precision: "75.2%",
    recall: "79.1%",
    f1: "77.1%",
    high52: "912.00",
    low52: "555.30"
  },
  "Nvidia": {
    name: "NVIDIA Corporation",
    ticker: "NVDA",
    exchange: "NASDAQ",
    currency: "$",
    sector: "Semiconductors & AI",
    basePrice: 142.80,
    dailyChange: "+4.65",
    dailyChangePct: "+3.37%",
    direction: "UP",
    upVotes: 44,
    downVotes: 6,
    accuracy: "81.2%",
    precision: "80.1%",
    recall: "83.5%",
    f1: "81.8%",
    high52: "149.77",
    low52: "45.11"
  },
  "Apple": {
    name: "Apple Inc.",
    ticker: "AAPL",
    exchange: "NASDAQ",
    currency: "$",
    sector: "Consumer Electronics",
    basePrice: 232.50,
    dailyChange: "+1.85",
    dailyChangePct: "+0.80%",
    direction: "UP",
    upVotes: 36,
    downVotes: 14,
    accuracy: "75.4%",
    precision: "73.6%",
    recall: "77.9%",
    f1: "75.7%",
    high52: "237.23",
    low52: "164.08"
  },
  "Tesla": {
    name: "Tesla Inc.",
    ticker: "TSLA",
    exchange: "NASDAQ",
    currency: "$",
    sector: "Automotive & Clean Energy",
    basePrice: 345.10,
    dailyChange: "-9.20",
    dailyChangePct: "-2.60%",
    direction: "DOWN",
    upVotes: 15,
    downVotes: 35,
    accuracy: "73.2%",
    precision: "71.4%",
    recall: "74.8%",
    f1: "73.0%",
    high52: "360.00",
    low52: "138.80"
  }
};

// State Variables
let currentStockKey = "Reliance";
let currentFilter = "ALL";
let chartData = [];
let currentRequestId = 0;
let historyRequestId = 0;
let backendStocks = [];
let overlaySettings = {
  sma5: true,
  sma10: true,
  ema5: true,
  ema20: true
};
let currentTimeframe = "1M";
let currentSpeech = null;
let isSpeaking = false;

// --- 2. DATA GENERATOR & INDICATOR CALCULATIONS ---
function generateStockSeries(stockKey, days = 40) {
  const stock = POPULAR_STOCKS[stockKey] || POPULAR_STOCKS["Reliance"];
  const base = stock.basePrice;
  const isUpTarget = stock.direction === "UP";
  const data = [];
  
  // Date calculation
  const today = new Date();
  
  let currentClose = base * 0.94;
  
  for (let i = days; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    // Skip weekends
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    
    // Controlled pseudo-random drift matching target direction
    const trendDrift = isUpTarget ? (i < 8 ? 0.006 : 0.002) : (i < 8 ? -0.007 : -0.001);
    const volatility = 0.016;
    const change = (Math.random() - 0.48 + trendDrift) * volatility;
    
    const open = currentClose * (1 + (Math.random() - 0.5) * 0.008);
    currentClose = currentClose * (1 + change);
    const close = currentClose;
    const high = Math.max(open, close) * (1 + Math.random() * 0.012);
    const low = Math.min(open, close) * (1 - Math.random() * 0.012);
    const volume = Math.floor(1200000 + Math.random() * 2500000);
    
    data.push({
      date: d.toISOString().split("T")[0],
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
      volume: volume
    });
  }
  
  // Compute Technical Indicators
  for (let i = 0; i < data.length; i++) {
    // 1. Daily Return (%)
    if (i === 0) {
      data[i].returnPct = 0;
    } else {
      const prevClose = data[i - 1].close;
      data[i].returnPct = parseFloat((((data[i].close - prevClose) / prevClose) * 100).toFixed(2));
    }
    
    // 2. Intraday Spread
    data[i].spread = parseFloat((data[i].high - data[i].low).toFixed(2));
    
    // 3. SMA 5
    if (i >= 4) {
      let sum5 = 0;
      for (let j = 0; j < 5; j++) sum5 += data[i - j].close;
      data[i].sma5 = parseFloat((sum5 / 5).toFixed(2));
    } else {
      data[i].sma5 = data[i].close;
    }
    
    // 4. SMA 10
    if (i >= 9) {
      let sum10 = 0;
      for (let j = 0; j < 10; j++) sum10 += data[i - j].close;
      data[i].sma10 = parseFloat((sum10 / 10).toFixed(2));
    } else {
      data[i].sma10 = data[i].close;
    }
    
    // 5. SMA Gap
    data[i].smaGap = parseFloat((data[i].sma5 - data[i].sma10).toFixed(2));
    
    // 6. EMA 5 & EMA 20
    const k5 = 2 / (5 + 1);
    const k20 = 2 / (20 + 1);
    if (i === 0) {
      data[i].ema5 = data[i].close;
      data[i].ema20 = data[i].close;
    } else {
      data[i].ema5 = parseFloat((data[i].close * k5 + data[i - 1].ema5 * (1 - k5)).toFixed(2));
      data[i].ema20 = parseFloat((data[i].close * k20 + data[i - 1].ema20 * (1 - k20)).toFixed(2));
    }
    
    // 7. Volume Ratio (vs 20-day mean)
    const startIdx = Math.max(0, i - 19);
    let volSum = 0;
    for (let j = startIdx; j <= i; j++) volSum += data[j].volume;
    const volAvg = volSum / (i - startIdx + 1);
    data[i].volRatio = parseFloat((data[i].volume / volAvg).toFixed(2));
    
    // 8. Next Session Target y_t (1 if next close > current close, else 0)
    if (i < data.length - 1) {
      data[i].target = data[i + 1].close > data[i].close ? "UP" : "DOWN";
    } else {
      data[i].target = stock.direction;
    }
  }
  
  return data;
}

// --- 3. UI RENDERING & COMPONENT UPDATES ---
function selectStock(stockKey) {
  if (!POPULAR_STOCKS[stockKey]) return;
  currentStockKey = stockKey;
  
  // Update Active Pill styling
  document.querySelectorAll(".stock-pill").forEach(pill => {
    if (pill.dataset.stock === stockKey) {
      pill.classList.add("active");
    } else {
      pill.classList.remove("active");
    }
  });
  
  const stock = POPULAR_STOCKS[stockKey];
  chartData = generateStockSeries(stockKey, 45);
  const latest = chartData[chartData.length - 1];
  
  // 1. Stock Header Banner
  const avatarEl = document.getElementById("stockAvatar");
  if (avatarEl) avatarEl.textContent = stockKey.substring(0, 2).toUpperCase();
  
  document.getElementById("stockTitle").textContent = stock.name;
  document.getElementById("stockTicker").textContent = `${stock.ticker} • ${stock.exchange} • ${stock.sector}`;
  document.getElementById("currentPrice").textContent = `${stock.currency}${latest.close.toLocaleString()}`;
  
  const priceChangeEl = document.getElementById("priceChangeBadge");
  const isPositive = stock.dailyChangePct.startsWith("+");
  priceChangeEl.className = `price-change-badge ${isPositive ? 'up' : 'down'}`;
  priceChangeEl.innerHTML = `${isPositive ? '▲' : '▼'} ${stock.dailyChange} (${stock.dailyChangePct})`;
  
  // 2. Metric Ribbon Cards
  document.getElementById("metricClose").textContent = `${stock.currency}${latest.close.toFixed(2)}`;
  document.getElementById("metricReturn").textContent = `${latest.returnPct >= 0 ? '+' : ''}${latest.returnPct}%`;
  document.getElementById("metricReturn").style.color = latest.returnPct >= 0 ? 'var(--up-color)' : 'var(--down-color)';
  document.getElementById("metricSMA5").textContent = `${stock.currency}${latest.sma5.toFixed(2)}`;
  document.getElementById("metricSMA10").textContent = `${stock.currency}${latest.sma10.toFixed(2)}`;
  document.getElementById("metricEMA5").textContent = `${stock.currency}${latest.ema5.toFixed(2)}`;
  document.getElementById("metricEMA20").textContent = `${stock.currency}${latest.ema20.toFixed(2)}`;
  document.getElementById("metricSMAGap").textContent = `${latest.smaGap >= 0 ? '+' : ''}${latest.smaGap.toFixed(2)}`;
  document.getElementById("metricSpread").textContent = `${stock.currency}${latest.spread.toFixed(2)}`;
  document.getElementById("metricVolRatio").textContent = `${latest.volRatio.toFixed(2)}x`;
  
  // RSI estimate
  const rsiVal = stock.direction === "UP" ? (58 + Math.floor(Math.random() * 9)) : (38 + Math.floor(Math.random() * 8));
  document.getElementById("metricRSI").textContent = `${rsiVal}`;
  
  // 3. Random Forest Prediction Card
  const bannerEl = document.getElementById("directionBanner");
  const mainDirEl = document.getElementById("directionMain");
  const totalVotes = stock.upVotes + stock.downVotes;
  const confidence = ((stock.direction === "UP" ? stock.upVotes : stock.downVotes) / totalVotes * 100).toFixed(1);
  
  if (stock.direction === "UP") {
    bannerEl.className = "direction-banner up";
    mainDirEl.className = "direction-main up";
    mainDirEl.innerHTML = `UP ↗ <span style="font-size:1.1rem; font-weight:600">(${confidence}%)</span>`;
  } else {
    bannerEl.className = "direction-banner down";
    mainDirEl.className = "direction-main down";
    mainDirEl.innerHTML = `DOWN ↘ <span style="font-size:1.1rem; font-weight:600">(${confidence}%)</span>`;
  }
  
  document.getElementById("voteLabelUp").textContent = `${stock.upVotes} UP Trees`;
  document.getElementById("voteLabelDown").textContent = `${stock.downVotes} DOWN Trees`;
  const upPct = (stock.upVotes / totalVotes) * 100;
  document.getElementById("voteBarFill").style.width = `${upPct}%`;
  
  document.getElementById("modelAccuracy").textContent = stock.accuracy;
  document.getElementById("modelPrecision").textContent = stock.precision;
  document.getElementById("modelRecall").textContent = stock.recall;
  document.getElementById("modelF1").textContent = stock.f1;
  
  // 4. Gemini AI Insights Generation
  renderGeminiInsights(stock, latest);
  
  // 5. Historical Feature Table
  renderFeatureTable();
  
  // 6. Draw Candlestick Canvas Chart
  renderChart();
}

// --- 4. GEMINI EXPLAINABLE INSIGHTS GENERATION ---
function renderGeminiInsights(stock, latest) {
  const isBullish = stock.direction === "UP";
  document.getElementById("insightSource").textContent = "Demo insight";
  
  const takeaway = isBullish
    ? `Strong bullish momentum supported by a positive 5-Day/20-Day EMA golden alignment and high institutional volume (${latest.volRatio}x average). Next session projection is UP with ${stock.upVotes}/50 decision tree consensus.`
    : `Bearish retracement pressure indicated as the 5-Day EMA trails the 20-Day EMA. Momentum indicators suggest cautious positioning with ${stock.downVotes}/50 tree votes projecting DOWN.`;
    
  document.getElementById("execTakeawayText").textContent = takeaway;
  
  const investorText = isBullish
    ? `The Random Forest model has observed a recurring consolidation breakout pattern in ${stock.name}. Short-term moving averages (EMA 5 at ${latest.ema5}) have crossed decisively above medium-term baselines (EMA 20 at ${latest.ema20}). For everyday investors, this suggests buying sentiment is outstripping sell orders, signaling favorable upside probabilities over the upcoming trading day.`
    : `Short-term momentum is showing signs of exhaustion for ${stock.name}. High-low spread expansion (${latest.spread}) combined with a negative SMA Gap (${latest.smaGap}) indicates sellers are dominating intraday liquidity. Everyday investors should consider defensive risk limits or trailing stop-losses rather than chasing fresh longs.`;
    
  document.getElementById("investorTranslation").textContent = investorText;
  
  const ruleOfThumb = isBullish
    ? `When EMA 5 remains > 0.8% above EMA 20 accompanied by Volume Ratio > 1.2x, continuation probabilities in large-caps exceed 74% over 24-48 hour horizons.`
    : `A widening negative SMA Gap (SMA 5 < SMA 10) indicates distribution; wait for price to reclaim the 10-day moving average before anticipating a reversal.`;
    
  document.getElementById("analystRule").textContent = ruleOfThumb;
  
  // Technical Drivers
  const driversContainer = document.getElementById("technicalDrivers");
  driversContainer.innerHTML = `
    <div class="driver-tag-item">
      <span>EMA 5 / EMA 20 Momentum Spread</span>
      <span class="driver-pill ${latest.ema5 >= latest.ema20 ? 'bullish' : 'bearish'}">${latest.ema5 >= latest.ema20 ? 'Bullish Cross' : 'Bearish Gap'}</span>
    </div>
    <div class="driver-tag-item">
      <span>Volume Expansion (20-day MA)</span>
      <span class="driver-pill ${latest.volRatio >= 1.0 ? 'bullish' : 'neutral'}">${latest.volRatio}x (${latest.volRatio >= 1.0 ? 'High Liquidity' : 'Standard'})</span>
    </div>
    <div class="driver-tag-item">
      <span>Intraday High-Low Range Spread</span>
      <span class="driver-pill neutral">${latest.spread} Points</span>
    </div>
  `;
  
  // Risk Watchouts
  const risksContainer = document.getElementById("riskWatchouts");
  risksContainer.innerHTML = `
    <li>Headline volatility or overnight macro interest rate announcements can invalidate short-term price momentum.</li>
    <li>Break below previous session low of ${stock.currency}${(latest.low * 0.995).toFixed(2)} may trigger stop-loss cascade.</li>
    <li>Earnings season proximity and sector-wide sentiment shifts could compress the predicted tree probability.</li>
  `;
  
  // Reset audio button state if playing
  if (isSpeaking) {
    stopSpeech();
  }
}

// --- 5. AUDIO TTS (READ-ALOUD) FEATURE ---
function toggleSpeech() {
  if (isSpeaking) {
    stopSpeech();
    return;
  }
  
  if (!('speechSynthesis' in window)) {
    alert("Speech Synthesis is not supported in this browser.");
    return;
  }
  
  const takeaway = document.getElementById("execTakeawayText").textContent;
  const translation = document.getElementById("investorTranslation").textContent;
  const fullText = `TrendWise AI Market Summary for ${POPULAR_STOCKS[currentStockKey].name}. Executive takeaway: ${takeaway}. What this means for everyday investors: ${translation}. Note: This is a probabilistic signal, not financial advice.`;
  
  currentSpeech = new SpeechSynthesisUtterance(fullText);
  currentSpeech.rate = 1.0;
  currentSpeech.pitch = 1.0;
  
  currentSpeech.onend = () => {
    isSpeaking = false;
    updateAudioBtn();
  };
  
  currentSpeech.onerror = () => {
    isSpeaking = false;
    updateAudioBtn();
  };
  
  window.speechSynthesis.speak(currentSpeech);
  isSpeaking = true;
  updateAudioBtn();
}

function stopSpeech() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  isSpeaking = false;
  updateAudioBtn();
}

function updateAudioBtn() {
  const btn = document.getElementById("audioTTSBtn");
  if (!btn) return;
  if (isSpeaking) {
    btn.innerHTML = `<span>⏹ Stop Voice</span>`;
    btn.style.borderColor = "var(--down-color)";
    btn.style.color = "var(--down-color)";
  } else {
    btn.innerHTML = `<span>🔊 Read Aloud</span>`;
    btn.style.borderColor = "var(--border-color)";
    btn.style.color = "var(--text-primary)";
  }
}

// --- 6. HISTORICAL SESSIONS & FEATURE MATRIX TABLE ---
function renderFeatureTable() {
  const tbody = document.getElementById("featureTableBody");
  if (!tbody) return;
  tbody.innerHTML = "";
  
  const currency = POPULAR_STOCKS[currentStockKey].currency;
  
  // Filter data
  const filtered = chartData.filter(row => {
    if (currentFilter === "UP") return row.target === "UP";
    if (currentFilter === "DOWN") return row.target === "DOWN";
    return true;
  });
  
  // Show last 20 rows in reverse chronological order
  const displayRows = [...filtered].reverse().slice(0, 20);
  
  displayRows.forEach(row => {
    const tr = document.createElement("tr");
    const isUp = row.target === "UP";
    const retColor = row.returnPct >= 0 ? "var(--up-color)" : "var(--down-color)";
    const showPrice = value => value == null ? "—" : `${currency}${Number(value).toFixed(2)}`;
    
    tr.innerHTML = `
      <td>${row.date}</td>
      <td><strong>${currency}${row.close.toFixed(2)}</strong></td>
      <td style="color:${retColor}">${row.returnPct == null ? "—" : `${row.returnPct >= 0 ? "+" : ""}${row.returnPct}%`}</td>
      <td>${showPrice(row.sma5)}</td>
      <td>${showPrice(row.sma10)}</td>
      <td>${showPrice(row.ema5)}</td>
      <td>${showPrice(row.ema20)}</td>
      <td>${currency}${row.spread.toFixed(2)}</td>
      <td>${row.volRatio.toFixed(2)}x</td>
      <td><span class="target-badge ${isUp ? 'up' : 'down'}">${row.target}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

function filterTable(filterType) {
  currentFilter = filterType;
  document.querySelectorAll(".filter-btn").forEach(btn => {
    if (btn.dataset.filter === filterType) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });
  renderFeatureTable();
}

function exportCSV() {
  if (!chartData || chartData.length === 0) return;
  
  const stock = POPULAR_STOCKS[currentStockKey];
  const headers = ["Date", "Open", "High", "Low", "Close", "Volume", "Return_Pct", "SMA_5", "SMA_10", "SMA_Gap", "EMA_5", "EMA_20", "Spread", "Volume_Ratio", "Target_Direction"];
  
  const rows = chartData.map(r => [
    r.date,
    r.open,
    r.high,
    r.low,
    r.close,
    r.volume,
    r.returnPct,
    r.sma5,
    r.sma10,
    r.smaGap,
    r.ema5,
    r.ema20,
    r.spread,
    r.volRatio,
    r.target
  ]);
  
  const csvContent = "data:text/csv;charset=utf-8," 
    + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `TrendWise_${stock.ticker}_features.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// --- 7. HIGH-PERFORMANCE INTERACTIVE CANVAS CHART ---
function renderChart() {
  const canvas = document.getElementById("stockChartCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  
  // Set real pixel resolution for high DPI screens
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  
  const width = rect.width;
  const height = rect.height;
  
  // Clear
  ctx.clearRect(0, 0, width, height);
  
  if (!chartData || chartData.length < 5) return;
  
  // Timeframe slice
  let sliceCount = 25;
  if (currentTimeframe === "1M") sliceCount = 21;
  else if (currentTimeframe === "2M") sliceCount = 42;
  else if (currentTimeframe === "ALL") sliceCount = chartData.length;
  
  const visibleData = chartData.slice(-sliceCount);
  const n = visibleData.length;
  
  // Layout bounds
  const paddingLeft = 10;
  const paddingRight = 65;
  const paddingTop = 20;
  const paddingBottom = 25;
  const chartHeight = (height - paddingTop - paddingBottom) * 0.72;
  const volumeHeight = (height - paddingTop - paddingBottom) * 0.22;
  const volumeTop = paddingTop + chartHeight + 10;
  
  // Min & Max prices
  let minPrice = Infinity;
  let maxPrice = -Infinity;
  let maxVolume = 0;
  
  visibleData.forEach(d => {
    if (d.low < minPrice) minPrice = d.low;
    if (d.high > maxPrice) maxPrice = d.high;
    if (overlaySettings.sma5 && d.sma5 != null && d.sma5 < minPrice) minPrice = d.sma5;
    if (overlaySettings.sma5 && d.sma5 != null && d.sma5 > maxPrice) maxPrice = d.sma5;
    if (overlaySettings.ema20 && d.ema20 != null && d.ema20 < minPrice) minPrice = d.ema20;
    if (overlaySettings.ema20 && d.ema20 != null && d.ema20 > maxPrice) maxPrice = d.ema20;
    if (d.volume > maxVolume) maxVolume = d.volume;
  });
  
  // Add 4% vertical padding to price range
  const priceRange = (maxPrice - minPrice) || 1;
  minPrice -= priceRange * 0.04;
  maxPrice += priceRange * 0.04;
  
  const usableWidth = width - paddingLeft - paddingRight;
  const candleStep = usableWidth / n;
  const candleWidth = Math.max(3, candleStep * 0.65);
  
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const gridColor = isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.05)";
  const textColor = isDark ? "#94a3b8" : "#64748b";
  
  // 1. Draw Horizontal Grid Lines & Price Labels
  const gridSteps = 5;
  ctx.textAlign = "left";
  ctx.font = "11px Inter, monospace";
  ctx.fillStyle = textColor;
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  
  for (let i = 0; i <= gridSteps; i++) {
    const p = minPrice + (priceRange / gridSteps) * i;
    const y = paddingTop + chartHeight - ((p - minPrice) / priceRange) * chartHeight;
    
    ctx.beginPath();
    ctx.moveTo(paddingLeft, y);
    ctx.lineTo(width - paddingRight, y);
    ctx.stroke();
    
    // Label
    ctx.fillText(p.toFixed(1), width - paddingRight + 8, y + 4);
  }
  
  // 2. Draw Candlesticks & Volume Bars
  visibleData.forEach((d, i) => {
    const xCenter = paddingLeft + i * candleStep + candleStep / 2;
    const isBull = d.close >= d.open;
    const candleColor = isBull ? "#10b981" : "#ef4444";
    
    // Y coordinates
    const yOpen = paddingTop + chartHeight - ((d.open - minPrice) / priceRange) * chartHeight;
    const yClose = paddingTop + chartHeight - ((d.close - minPrice) / priceRange) * chartHeight;
    const yHigh = paddingTop + chartHeight - ((d.high - minPrice) / priceRange) * chartHeight;
    const yLow = paddingTop + chartHeight - ((d.low - minPrice) / priceRange) * chartHeight;
    
    // Draw Wick (High to Low line)
    ctx.strokeStyle = candleColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(xCenter, yHigh);
    ctx.lineTo(xCenter, yLow);
    ctx.stroke();
    
    // Draw Candle Body
    ctx.fillStyle = candleColor;
    const bodyTop = Math.min(yOpen, yClose);
    const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));
    ctx.fillRect(xCenter - candleWidth / 2, bodyTop, candleWidth, bodyHeight);
    
    // Draw Volume Bar
    const vHeight = (d.volume / maxVolume) * volumeHeight;
    const vTop = volumeTop + volumeHeight - vHeight;
    ctx.fillStyle = isBull ? "rgba(16, 185, 129, 0.35)" : "rgba(239, 68, 68, 0.35)";
    ctx.fillRect(xCenter - candleWidth / 2, vTop, candleWidth, vHeight);
  });
  
  // Helper to draw moving average overlay lines
  function drawLine(key, color, lineWidth = 2, dash = []) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.setLineDash(dash);
    ctx.beginPath();
    let started = false;
    
    visibleData.forEach((d, i) => {
      const val = d[key];
      if (val == null || !Number.isFinite(val)) return;
      const x = paddingLeft + i * candleStep + candleStep / 2;
      const y = paddingTop + chartHeight - ((val - minPrice) / priceRange) * chartHeight;
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  // 3. Draw Overlays
  if (overlaySettings.sma5) drawLine("sma5", "#f59e0b", 2);
  if (overlaySettings.sma10) drawLine("sma10", "#3b82f6", 2);
  if (overlaySettings.ema5) drawLine("ema5", "#8b5cf6", 2);
  if (overlaySettings.ema20) drawLine("ema20", "#10b981", 2.2);
}

// --- 8. SEARCH & AUTOCOMPLETE LOGIC ---
function setupSearch() {
  const searchInput = document.getElementById("stockSearchInput");
  const dropdown = document.getElementById("searchDropdown");
  if (!searchInput || !dropdown) return;
  let searchRequestId = 0;
  
  searchInput.addEventListener("input", async (e) => {
    const query = e.target.value.trim().toLowerCase();
    const requestId = ++searchRequestId;
    if (!query) {
      dropdown.classList.remove("active");
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 180));
    if (requestId !== searchRequestId) return;
    
    let matches;
    if (typeof TrendWiseAPI !== "undefined") {
      try {
        const results = await TrendWiseAPI.searchStocks(query);
        if (requestId !== searchRequestId) return;
        matches = results
          .map(item => Object.keys(POPULAR_STOCKS).find(key => POPULAR_STOCKS[key].ticker === item.ticker))
          .filter(Boolean);
      } catch {
        matches = null;
      }
    }
    if (!matches) matches = Object.keys(POPULAR_STOCKS).filter(k => {
      const stock = POPULAR_STOCKS[k];
      return k.toLowerCase().includes(query) ||
             stock.name.toLowerCase().includes(query) ||
             stock.ticker.toLowerCase().includes(query);
    });
    if (requestId !== searchRequestId) return;
    
    if (matches.length === 0) {
      dropdown.innerHTML = `<div style="padding:1rem; text-align:center; color:var(--text-muted); font-size:0.88rem;">No stock found for "${query}"</div>`;
      dropdown.classList.add("active");
      return;
    }
    
    dropdown.innerHTML = matches.map(k => {
      const s = POPULAR_STOCKS[k];
      return `
        <div class="dropdown-item" data-stock="${k}">
          <div class="dropdown-item-left">
            <span class="dropdown-name">${s.name} (${k})</span>
            <span class="dropdown-ticker">${s.ticker} • ${s.exchange}</span>
          </div>
          <span class="dropdown-badge">${s.exchange}</span>
        </div>
      `;
    }).join("");
    
    dropdown.classList.add("active");
  });
  
  // Click on dropdown suggestion
  dropdown.addEventListener("click", (e) => {
    const item = e.target.closest(".dropdown-item");
    if (item && item.dataset.stock) {
      dropdown.classList.remove("active");
      searchInput.value = "";
      openStockDetails(item.dataset.stock);
    }
  });
  
  // Close dropdown on outside click
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrapper")) {
      dropdown.classList.remove("active");
    }
  });
  
  // Handle Enter key
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const query = searchInput.value.trim().toLowerCase();
      const match = Object.keys(POPULAR_STOCKS).find(k => {
        const s = POPULAR_STOCKS[k];
        return k.toLowerCase() === query || s.ticker.toLowerCase().includes(query) || s.name.toLowerCase().includes(query);
      });
      if (match) {
        dropdown.classList.remove("active");
        searchInput.value = "";
        openStockDetails(match);
      }
    }
  });
  
  document.getElementById("searchSubmitBtn")?.addEventListener("click", () => {
    const query = searchInput.value.trim().toLowerCase();
    const match = Object.keys(POPULAR_STOCKS).find(k => {
      const s = POPULAR_STOCKS[k];
      return k.toLowerCase() === query || s.ticker.toLowerCase().includes(query) || s.name.toLowerCase().includes(query);
    });
    if (match) {
      dropdown.classList.remove("active");
      searchInput.value = "";
      openStockDetails(match);
    }
  });
}

function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem("trendwise-user") || "null");
  } catch {
    return null;
  }
}

function updateNavAuthVisibility(isLoggedIn, user) {
  const mainNav = document.getElementById("mainNav");
  const profileBtn = document.getElementById("userProfileBtn");
  const mobileBtn = document.getElementById("mobileMenuBtn");

  if (isLoggedIn && user && user.name) {
    if (mainNav) mainNav.style.display = "block";
    if (profileBtn) {
      profileBtn.style.display = "inline-flex";
      profileBtn.innerHTML = `<span>👤</span><span>${user.name.split(" ")[0]}</span>`;
    }
    if (mobileBtn) mobileBtn.style.display = "";
  } else {
    if (mainNav) mainNav.style.display = "none";
    if (profileBtn) profileBtn.style.display = "none";
    if (mobileBtn) mobileBtn.style.display = "none";
  }
}

function showWelcomePage() {
  const welcomeSec = document.getElementById("welcomeSection");
  const homeSec = document.getElementById("homeSection");
  const dashboardSec = document.getElementById("dashboardSection");
  const screensSec = document.getElementById("screensSection");

  if (welcomeSec) welcomeSec.style.display = "flex";
  if (homeSec) homeSec.style.display = "none";
  if (dashboardSec) dashboardSec.style.display = "none";
  if (screensSec) screensSec.classList.remove("active");

  updateNavAuthVisibility(false, null);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showHomePage() {
  const user = getSavedUser();
  if (!user || !user.name) {
    showWelcomePage();
    return;
  }

  const welcomeSec = document.getElementById("welcomeSection");
  const homeSec = document.getElementById("homeSection");
  const dashboardSec = document.getElementById("dashboardSection");
  const screensSec = document.getElementById("screensSection");

  if (welcomeSec) welcomeSec.style.display = "none";
  if (homeSec) homeSec.style.display = "block";
  if (dashboardSec) dashboardSec.style.display = "none";
  if (screensSec) screensSec.classList.remove("active");

  document.querySelectorAll(".stock-pill").forEach(p => p.classList.remove("active"));
  document.getElementById("navHome")?.classList.add("active");
  document.getElementById("navScreens")?.classList.remove("active");
  document.getElementById("navTools")?.classList.remove("active");
  document.getElementById("navLinks")?.classList.remove("mobile-open");

  updateNavAuthVisibility(true, user);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openStockDetails(stockKey) {
  const user = getSavedUser();
  if (!user || !user.name) {
    showWelcomePage();
    return;
  }

  const welcomeSec = document.getElementById("welcomeSection");
  const homeSec = document.getElementById("homeSection");
  const dashboardSec = document.getElementById("dashboardSection");
  const screensSec = document.getElementById("screensSection");

  if (welcomeSec) welcomeSec.style.display = "none";
  if (homeSec) homeSec.style.display = "none";
  if (screensSec) screensSec.classList.remove("active");
  if (dashboardSec) dashboardSec.style.display = "block";

  document.getElementById("navHome")?.classList.remove("active");
  document.getElementById("navScreens")?.classList.remove("active");
  document.getElementById("navLinks")?.classList.remove("mobile-open");

  const requestId = ++currentRequestId;
  historyRequestId += 1;
  selectStock(stockKey);
  setBackendStatus("loading", "Loading live market data...");
  requestAnimationFrame(() => renderChart());
  window.scrollTo({ top: 0, behavior: "smooth" });

  const stock = POPULAR_STOCKS[stockKey];
  if (stock && typeof TrendWiseAPI !== "undefined") loadBackendData(stockKey, requestId);
}

function setBackendStatus(state, message) {
  const status = document.getElementById("backendStatus");
  if (!status) return;
  status.className = `backend-status ${state}`;
  status.textContent = message;
}

function syncStockDirectory(stocks) {
  backendStocks = stocks;
  stocks.forEach(item => {
    const stock = Object.values(POPULAR_STOCKS).find(candidate => candidate.ticker === item.ticker);
    if (!stock) return;
    stock.name = item.name;
    stock.exchange = item.exchange;
    stock.sector = item.sector;
    stock.currency = item.currency_symbol;
  });
}

function historyToChartData(history, prediction) {
  const points = history.points;
  return points.map((point, index) => {
    const previous = points[index - 1];
    const volumeWindow = points.slice(Math.max(0, index - 19), index + 1);
    const averageVolume = volumeWindow.reduce((sum, item) => sum + item.volume, 0) / volumeWindow.length;
    const target = points[index + 1]
      ? (points[index + 1].close > point.close ? "UP" : "DOWN")
      : prediction;
    return {
      date: point.date,
      open: point.open,
      high: point.high,
      low: point.low,
      close: point.close,
      volume: point.volume,
      returnPct: previous ? Number((((point.close - previous.close) / previous.close) * 100).toFixed(2)) : null,
      spread: Number((point.high - point.low).toFixed(2)),
      sma5: point.sma_5,
      sma10: point.sma_10,
      smaGap: point.sma_5 == null || point.sma_10 == null ? null : Number((point.sma_5 - point.sma_10).toFixed(2)),
      ema5: point.ema_5,
      ema20: point.ema_20,
      volRatio: averageVolume ? Number((point.volume / averageVolume).toFixed(2)) : 0,
      target,
    };
  });
}

function updateRSIFromHistory(points) {
  const recent = points.slice(-15);
  if (recent.length < 2) return;
  let gains = 0;
  let losses = 0;
  for (let index = 1; index < recent.length; index += 1) {
    const change = recent[index].close - recent[index - 1].close;
    if (change > 0) gains += change;
    else losses -= change;
  }
  const periods = recent.length - 1;
  const averageGain = gains / periods;
  const averageLoss = losses / periods;
  const rsi = averageLoss === 0
    ? (averageGain === 0 ? 50 : 100)
    : 100 - 100 / (1 + averageGain / averageLoss);
  document.getElementById("metricRSI").textContent = rsi.toFixed(1);
}

function renderBackendFeatureImportance(features) {
  const container = document.querySelector(".fi-list");
  if (!container || !Array.isArray(features)) return;
  const labels = {
    volume: "Volume",
    sma_5: "SMA 5",
    sma_10: "SMA 10",
    ema_5: "EMA 5",
    ema_20: "EMA 20",
    daily_return: "Daily Return",
    hl_spread: "High-Low Spread",
    sma_diff: "SMA Gap (5-10)",
    volume_ratio: "Volume Ratio",
  };
  const maxImportance = Math.max(...features.map(item => item.importance), 0);
  container.replaceChildren();
  features.forEach(item => {
    const row = document.createElement("div");
    row.className = "fi-item";
    const name = document.createElement("span");
    name.className = "fi-name";
    name.textContent = labels[item.feature] || item.feature;
    const wrapper = document.createElement("div");
    wrapper.className = "fi-bar-wrap";
    const bar = document.createElement("div");
    bar.className = "fi-bar";
    bar.style.width = `${maxImportance ? (item.importance / maxImportance) * 100 : 0}%`;
    wrapper.appendChild(bar);
    const value = document.createElement("span");
    value.className = "fi-val";
    value.textContent = `${(item.importance * 100).toFixed(1)}%`;
    row.append(name, wrapper, value);
    container.appendChild(row);
  });
}

function applyBackendOverview(stock, data) {
  const currency = data.currency_symbol;
  const price = data.price;
  const indicators = data.indicators;
  const prediction = data.prediction;
  const metrics = data.metrics;
  const positive = price.change >= 0;

  stock.name = data.name;
  stock.exchange = data.exchange;
  stock.sector = data.sector;
  stock.currency = currency;
  stock.direction = prediction.direction;
  stock.upVotes = prediction.votes_up;
  stock.downVotes = prediction.votes_down;
  stock.accuracy = `${metrics.accuracy}%`;
  stock.precision = `${metrics.precision}%`;
  stock.recall = `${metrics.recall}%`;
  stock.f1 = `${metrics.f1}%`;

  document.getElementById("stockTitle").textContent = data.name;
  document.getElementById("stockTicker").textContent = `${data.ticker} • ${data.exchange} • ${data.sector}`;
  document.getElementById("currentPrice").textContent = `${currency}${price.last.toLocaleString()}`;
  const changeBadge = document.getElementById("priceChangeBadge");
  changeBadge.className = `price-change-badge ${positive ? "up" : "down"}`;
  changeBadge.textContent = `${positive ? "▲" : "▼"} ${positive ? "+" : ""}${price.change.toFixed(2)} (${positive ? "+" : ""}${price.change_percent.toFixed(2)}%)`;

  document.getElementById("metricClose").textContent = `${currency}${price.last.toFixed(2)}`;
  const returnEl = document.getElementById("metricReturn");
  returnEl.textContent = `${indicators.daily_return >= 0 ? "+" : ""}${indicators.daily_return.toFixed(2)}%`;
  returnEl.style.color = indicators.daily_return >= 0 ? "var(--up-color)" : "var(--down-color)";
  document.getElementById("metricSMA5").textContent = `${currency}${indicators.sma_5.toFixed(2)}`;
  document.getElementById("metricSMA10").textContent = `${currency}${indicators.sma_10.toFixed(2)}`;
  document.getElementById("metricEMA5").textContent = `${currency}${indicators.ema_5.toFixed(2)}`;
  document.getElementById("metricEMA20").textContent = `${currency}${indicators.ema_20.toFixed(2)}`;
  document.getElementById("metricSMAGap").textContent = `${indicators.sma_5 >= indicators.sma_10 ? "+" : ""}${(indicators.sma_5 - indicators.sma_10).toFixed(2)}`;
  document.getElementById("metricSpread").textContent = `${currency}${(indicators.session_high - indicators.session_low).toFixed(2)}`;

  const banner = document.getElementById("directionBanner");
  const mainDirection = document.getElementById("directionMain");
  const isUp = prediction.direction === "UP";
  banner.className = `direction-banner ${isUp ? "up" : "down"}`;
  mainDirection.className = `direction-main ${isUp ? "up" : "down"}`;
  mainDirection.textContent = `${prediction.direction} ${isUp ? "↗" : "↘"} (${prediction.confidence.toFixed(1)}%)`;
  document.getElementById("voteLabelUp").textContent = `${prediction.votes_up} UP Trees`;
  document.getElementById("voteLabelDown").textContent = `${prediction.votes_down} DOWN Trees`;
  document.getElementById("voteBarFill").style.width = `${(prediction.votes_up / prediction.n_trees) * 100}%`;
  document.querySelector(".badge-tag").textContent = `${prediction.n_trees} Decision Trees`;
  document.getElementById("modelAccuracy").textContent = `${metrics.accuracy}%`;
  document.getElementById("modelPrecision").textContent = `${metrics.precision}%`;
  document.getElementById("modelRecall").textContent = `${metrics.recall}%`;
  document.getElementById("modelF1").textContent = `${metrics.f1}%`;
  renderBackendFeatureImportance(prediction.feature_importance);
}

function applyBackendInsight(insight) {
  document.getElementById("insightSource").textContent =
    insight.source === "gemini" ? "Gemini" : "Rule-based fallback";
  document.getElementById("execTakeawayText").textContent = insight.executive_takeaway;
  document.getElementById("investorTranslation").textContent = insight.explanation_paragraphs.join(" ");
  document.getElementById("analystRule").textContent = insight.analyst_rule_of_thumb;

  const drivers = document.getElementById("technicalDrivers");
  drivers.replaceChildren();
  insight.technical_drivers.forEach(driver => {
    const item = document.createElement("div");
    item.className = "driver-tag-item";
    const title = document.createElement("span");
    title.textContent = driver.title;
    const sentiment = document.createElement("span");
    sentiment.className = `driver-pill ${driver.sentiment === "positive" ? "bullish" : driver.sentiment === "negative" ? "bearish" : "neutral"}`;
    sentiment.textContent = driver.sentiment;
    const description = document.createElement("span");
    description.textContent = driver.description;
    item.append(title, sentiment, description);
    drivers.appendChild(item);
  });

  const risks = document.getElementById("riskWatchouts");
  risks.replaceChildren();
  insight.risk_watchouts.forEach(watchout => {
    const item = document.createElement("li");
    item.textContent = watchout;
    risks.appendChild(item);
  });
}

async function loadBackendData(stockKey, requestId) {
  const stock = POPULAR_STOCKS[stockKey];
  const requestedHistoryId = ++historyRequestId;
  const requests = await Promise.allSettled([
    TrendWiseAPI.getOverview(stock.ticker),
    TrendWiseAPI.getHistory(stock.ticker, currentTimeframe),
    TrendWiseAPI.getInsight(stock.ticker),
  ]);
  if (requestId !== currentRequestId || currentStockKey !== stockKey) return;

  const failures = [];
  if (requests[0].status === "fulfilled") applyBackendOverview(stock, requests[0].value);
  else failures.push(requests[0].reason.message);
  if (requests[1].status === "fulfilled" && requestedHistoryId === historyRequestId) {
    chartData = historyToChartData(requests[1].value, stock.direction);
    updateRSIFromHistory(requests[1].value.points);
    renderFeatureTable();
    renderChart();
  } else if (requests[1].status === "rejected") failures.push(requests[1].reason.message);
  if (requests[2].status === "fulfilled") applyBackendInsight(requests[2].value);
  else failures.push(requests[2].reason.message);

  if (failures.length === 0) {
    setBackendStatus("online", `Live data • ${stock.ticker} • ${requests[0].value.latest_session} • ${requests[0].value.data_label}`);
  } else if (failures.length < requests.length) {
    setBackendStatus("partial", `Some live data could not be loaded: ${failures.join(" ")}`);
  } else {
    setBackendStatus("offline", `Backend unavailable; showing demo data. ${failures[0]}`);
  }
}

async function loadHistoryForCurrentStock(timeframe, stockKey, requestId) {
  if (typeof TrendWiseAPI === "undefined") return;
  const requestedHistoryId = ++historyRequestId;
  try {
    const history = await TrendWiseAPI.getHistory(POPULAR_STOCKS[stockKey].ticker, timeframe);
    if (requestId !== currentRequestId || currentStockKey !== stockKey || requestedHistoryId !== historyRequestId) return;
    chartData = historyToChartData(history, POPULAR_STOCKS[stockKey].direction);
    updateRSIFromHistory(history.points);
    renderFeatureTable();
    renderChart();
  } catch (error) {
    if (requestId === currentRequestId && currentStockKey === stockKey && requestedHistoryId === historyRequestId) {
      setBackendStatus("partial", `Could not load ${timeframe} history: ${error.message}`);
    }
  }
}

function scrollToDashboard() {
  openStockDetails(currentStockKey || "Reliance");
}

// --- 9. THEME MANAGEMENT ---
function initTheme() {
  const savedTheme = localStorage.getItem("trendwise-theme") || "light";
  setTheme(savedTheme);
  
  const toggleBtn = document.getElementById("themeToggleBtn");
  const footerToggleBtn = document.getElementById("footerThemeBtn");
  
  function handleToggle() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    setTheme(next);
  }
  
  if (toggleBtn) toggleBtn.addEventListener("click", handleToggle);
  if (footerToggleBtn) footerToggleBtn.addEventListener("click", handleToggle);
}

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("trendwise-theme", theme);
  
  const toggleBtn = document.getElementById("themeToggleBtn");
  const footerToggleBtn = document.getElementById("footerThemeBtn");
  
  if (theme === "dark") {
    if (toggleBtn) toggleBtn.innerHTML = `<span>☀️</span><span>Light Mode</span>`;
    if (footerToggleBtn) footerToggleBtn.innerHTML = `<span>☀️</span><span>Light Theme</span>`;
  } else {
    if (toggleBtn) toggleBtn.innerHTML = `<span>☾</span><span>Dark Mode</span>`;
    if (footerToggleBtn) footerToggleBtn.innerHTML = `<span>☾</span><span>Dark Theme</span>`;
  }
  
  // Re-draw chart on theme change for appropriate grid contrast
  renderChart();
}

// --- 10. USER AUTH / ONBOARDING & WELCOME FLOW ---
function initUserAuth() {
  const modal = document.getElementById("authModal");
  const openBtn = document.getElementById("userProfileBtn");
  const closeBtn = document.getElementById("authModalClose");
  const form = document.getElementById("authForm");
  const welcomeForm = document.getElementById("welcomeForm");
  const logoutBtn = document.getElementById("logoutBtn");

  if (welcomeForm) {
    welcomeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("welcomeNameInput").value.trim();
      const contact = document.getElementById("welcomeContactInput").value.trim();
      const exp = document.getElementById("welcomeExpInput").value;

      if (!name || !contact) return;
      const user = { name, contact, exp, timestamp: new Date().toISOString() };
      localStorage.setItem("trendwise-user", JSON.stringify(user));
      welcomeForm.reset();
      showHomePage();
    });
  }

  if (openBtn && modal) {
    openBtn.addEventListener("click", () => {
      const user = getSavedUser();
      if (user) {
        document.getElementById("userNameInput").value = user.name || "";
        document.getElementById("userContactInput").value = user.contact || "";
        document.getElementById("userExpInput").value = user.exp || "Intermediate";
      }
      modal.classList.add("active");
    });
  }
  if (closeBtn && modal) {
    closeBtn.addEventListener("click", () => modal.classList.remove("active"));
  }
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.remove("active");
    });
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("userNameInput").value.trim();
      const contact = document.getElementById("userContactInput").value.trim();
      const exp = document.getElementById("userExpInput").value;

      if (!name) return;
      const user = { name, contact, exp, timestamp: new Date().toISOString() };
      localStorage.setItem("trendwise-user", JSON.stringify(user));

      updateNavAuthVisibility(true, user);
      modal.classList.remove("active");
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("trendwise-user");
      modal?.classList.remove("active");
      showWelcomePage();
    });
  }
}

// --- 11. SCREENS & TOOLS NAVIGATION ---
function initNavigation() {
  const homeNav = document.getElementById("navHome");
  const screensNav = document.getElementById("navScreens");
  const toolsNav = document.getElementById("navTools");
  const brandLogoBtn = document.getElementById("brandLogoBtn");
  const backToHomeBtn = document.getElementById("backToHomeBtn");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const navLinks = document.getElementById("navLinks");

  const welcomeSec = document.getElementById("welcomeSection");
  const homeSec = document.getElementById("homeSection");
  const dashboardSec = document.getElementById("dashboardSection");
  const screensSec = document.getElementById("screensSection");

  function showScreens() {
    const user = getSavedUser();
    if (!user || !user.name) {
      showWelcomePage();
      return;
    }
    homeNav?.classList.remove("active");
    screensNav?.classList.add("active");
    toolsNav?.classList.remove("active");
    navLinks?.classList.remove("mobile-open");
    if (welcomeSec) welcomeSec.style.display = "none";
    if (homeSec) homeSec.style.display = "none";
    if (dashboardSec) dashboardSec.style.display = "none";
    if (screensSec) screensSec.classList.add("active");
    renderScreensContent();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  homeNav?.addEventListener("click", showHomePage);
  brandLogoBtn?.addEventListener("click", showHomePage);
  backToHomeBtn?.addEventListener("click", showHomePage);
  screensNav?.addEventListener("click", showScreens);
  toolsNav?.addEventListener("click", () => {
    navLinks?.classList.remove("mobile-open");
    alert("Tools Module: Interactive Decision Tree Inspector and EMA Momentum Calculator are available inside any stock's details page!");
  });
  mobileMenuBtn?.addEventListener("click", () => {
    navLinks?.classList.toggle("mobile-open");
  });
}

function renderScreensContent() {
  const container = document.getElementById("screensContainer");
  if (!container) return;
  
  // Categorize popular stocks
  const bullishStocks = Object.keys(POPULAR_STOCKS).filter(k => POPULAR_STOCKS[k].direction === "UP");
  const highAccuracy = Object.keys(POPULAR_STOCKS).filter(k => parseFloat(POPULAR_STOCKS[k].accuracy) >= 76);
  
  container.innerHTML = `
    <div class="screen-card">
      <h3>🚀 Bullish Momentum Screen</h3>
      <p>Stocks where Random Forest 50-tree ensemble predicts strong UP continuation with EMA 5 > EMA 20 golden alignment.</p>
      ${bullishStocks.map(k => `
        <div class="screen-stock-item" onclick="switchToStock('${k}')">
          <span><strong>${POPULAR_STOCKS[k].name}</strong> (${k})</span>
          <span class="target-badge up">${POPULAR_STOCKS[k].upVotes}/50 UP</span>
        </div>
      `).join("")}
    </div>
    
    <div class="screen-card">
      <h3>🎯 High Ensemble Accuracy Screen</h3>
      <p>Stocks where the Random Forest classifier achieves greater than 76% test accuracy and F1 score.</p>
      ${highAccuracy.map(k => `
        <div class="screen-stock-item" onclick="switchToStock('${k}')">
          <span><strong>${POPULAR_STOCKS[k].name}</strong> (${k})</span>
          <span style="font-weight:700; color:var(--brand-cyan);">${POPULAR_STOCKS[k].accuracy} Acc</span>
        </div>
      `).join("")}
    </div>
  `;
}

window.switchToStock = function(stockKey) {
  openStockDetails(stockKey);
};

// --- 12. INITIALIZATION ON DOM READY ---
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  setupSearch();
  if (typeof TrendWiseAPI !== "undefined") {
    TrendWiseAPI.getStocks().then(syncStockDirectory).catch(error => {
      console.warn(`Could not load the stock directory: ${error.message}`);
    });
  }
  initUserAuth();
  initNavigation();
  
  // Quick Pills click handlers
  document.querySelectorAll(".stock-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      const stock = pill.dataset.stock;
      if (stock) {
        openStockDetails(stock);
      }
    });
  });
  
  // Timeframe buttons
  document.querySelectorAll(".tf-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tf-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentTimeframe = btn.dataset.tf;
      loadHistoryForCurrentStock(currentTimeframe, currentStockKey, currentRequestId);
    });
  });
  
  // Overlay checkboxes / pills
  document.querySelectorAll(".overlay-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      const ov = pill.dataset.overlay;
      overlaySettings[ov] = !overlaySettings[ov];
      pill.classList.toggle("active", overlaySettings[ov]);
      renderChart();
    });
  });
  
  // Audio TTS button
  document.getElementById("audioTTSBtn")?.addEventListener("click", toggleSpeech);
  
  // Filter buttons for Table
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => filterTable(btn.dataset.filter));
  });
  
  // Export CSV button
  document.getElementById("exportCSVBtn")?.addEventListener("click", exportCSV);
  
  // Window resize chart re-render
  window.addEventListener("resize", () => {
    renderChart();
  });
  
  // Register PWA Service Worker for mobile installability
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  // Start on Welcome Login page if not logged in, otherwise show Homepage
  const savedUser = getSavedUser();
  if (savedUser && savedUser.name) {
    showHomePage();
  } else {
    showWelcomePage();
  }
});
