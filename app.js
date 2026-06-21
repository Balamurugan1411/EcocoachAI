import Chart from 'chart.js/auto';

// EcoCoach AI - Core Application Logic

// Configuration: Set your Google Client ID here to test real Google Sign-In
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ""; 

// --- STATE MANAGEMENT ---
let userProfile = {
  name: "Green Explorer",
  age: "25-34",
  occupation: "Professional",
  country: "US",
  householdSize: 2,
  transportType: "petrol-car",
  transportKm: 40,
  flightsShort: 3,
  flightsLong: 1,
  diet: "average-meat",
  shopping: 2,
  deliveries: 5,
  waste: "average",
  electricity: 300,
  waterShower: 10,
  waterLaundry: 3,
  greenTariff: false
};

let currentSustainabilityScore = 50;

// Gamification State
let gameState = {
  xp: 250,
  points: 150,
  streak: 1,
  lastCheckinDate: null,
  completedTasks: [],
  completedChallenges: [],
  unlockedBadges: []
};

// Wizard State
let currentStep = 1;
const totalSteps = 4;

// Country Grid factors (kg CO2e / kWh)
const countryGridFactors = {
  IN: 0.75, // India - Coal heavy
  US: 0.38, // US - Mixed
  DE: 0.40, // Germany - Mixed
  UK: 0.25, // UK - Gas & Wind
  FR: 0.06, // France - Nuclear
  BR: 0.10  // Brazil - Hydro
};

// Active Planner Tab
let activePlannerTab = 'daily';
// Active Challenge Tab (7 or 30 days)
let activeChallengeTab = 7;

// Chart variables to prevent duplicate initialization errors
let breakdownChart = null;
let predictionChart = null;

// Previous stats tracker for count-up animations
let previousStats = {
  sustainability: 0,
  risk: 0,
  dashTotal: 0,
  dashGross: 0,
  heroScore: 0
};

// Preset Personas
const presets = {
  urban: {
    name: "Urban Professional",
    age: "25-34",
    occupation: "Professional",
    country: "US",
    householdSize: 1,
    transportType: "petrol-car",
    transportKm: 45,
    flightsShort: 4,
    flightsLong: 2,
    diet: "average-meat",
    shopping: 4,
    deliveries: 10,
    waste: "average",
    electricity: 350,
    waterShower: 12,
    waterLaundry: 2,
    greenTariff: false
  },
  eco: {
    name: "Eco Student",
    age: "18-24",
    occupation: "Student",
    country: "UK",
    householdSize: 3,
    transportType: "transit",
    transportKm: 15,
    flightsShort: 1,
    flightsLong: 0,
    diet: "vegan",
    shopping: 1,
    deliveries: 2,
    waste: "low",
    electricity: 180,
    waterShower: 5,
    waterLaundry: 1,
    greenTariff: true
  },
  family: {
    name: "Suburban Family",
    age: "35-50",
    occupation: "Professional",
    country: "US",
    householdSize: 4,
    transportType: "petrol-car",
    transportKm: 70,
    flightsShort: 2,
    flightsLong: 1,
    diet: "heavy-meat",
    shopping: 3,
    deliveries: 8,
    waste: "high",
    electricity: 650,
    waterShower: 15,
    waterLaundry: 6,
    greenTariff: false
  }
};

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
  checkActiveSession();
  loadSavedState();
  initGoogleSignIn();
  initFormListeners();
  initWizardNavigation();
  initSidebarNavigation();
  initSimulatorListeners();
  initThemeToggle();
  initCommandPalette();
  
  // Advanced & 3D features initialization
  initOffsetMarket();
  init3DGlobe();
  init3DTiltEffects();
  
  // Calculate footprint and render initial state
  recalculateAll();
  
  // Trigger check in status display
  updateStreakDisplay();
});

// Load state from local storage if exists
function loadSavedState() {
  try {
    const savedProfile = localStorage.getItem("ecocoach_profile");
    if (savedProfile) {
      userProfile = JSON.parse(savedProfile);
      syncProfileToForm();
    } else {
      // Default prefill UI
      prefillPersona('urban');
    }
  } catch (e) {
    console.error("Error loading user profile from local storage:", e);
    prefillPersona('urban');
  }
  
  try {
    const savedGameState = localStorage.getItem("ecocoach_gamestate");
    if (savedGameState) {
      gameState = JSON.parse(savedGameState);
    }
  } catch (e) {
    console.error("Error loading game state from local storage:", e);
  }
  
  updateXPWidget();
}

// Save state to local storage
function saveState() {
  localStorage.setItem("ecocoach_profile", JSON.stringify(userProfile));
  localStorage.setItem("ecocoach_gamestate", JSON.stringify(gameState));
}

// Sync form inputs to match active profile object
function syncProfileToForm() {
  document.getElementById("profile-name").value = userProfile.name || "";
  document.getElementById("profile-age").value = userProfile.age;
  document.getElementById("profile-job").value = userProfile.occupation;
  document.getElementById("profile-country").value = userProfile.country;
  document.getElementById("profile-household").value = userProfile.householdSize;
  document.getElementById("profile-transport-type").value = userProfile.transportType;
  document.getElementById("profile-transport-km").value = userProfile.transportKm;
  document.getElementById("profile-flights-short").value = userProfile.flightsShort;
  document.getElementById("profile-flights-long").value = userProfile.flightsLong;
  document.getElementById("profile-diet").value = userProfile.diet;
  document.getElementById("profile-shopping").value = userProfile.shopping;
  document.getElementById("profile-deliveries").value = userProfile.deliveries;
  document.getElementById("profile-waste").value = userProfile.waste;
  document.getElementById("profile-electricity").value = userProfile.electricity;
  document.getElementById("profile-water-shower").value = userProfile.waterShower;
  document.getElementById("profile-water-laundry").value = userProfile.waterLaundry;
  document.getElementById("profile-green-tariff").checked = userProfile.greenTariff;
  
  // Trigger visual label updates
  updateSliderLabels();
}

// Update slider visual text indicator labels
function updateSliderLabels() {
  document.getElementById("val-household").innerText = `${userProfile.householdSize} Person` + (userProfile.householdSize > 1 ? 's' : '');
  document.getElementById("val-transport-km").innerText = `${userProfile.transportKm} km`;
  document.getElementById("val-flights-short").innerText = `${userProfile.flightsShort} flights`;
  document.getElementById("val-flights-long").innerText = `${userProfile.flightsLong} flight` + (userProfile.flightsLong !== 1 ? 's' : '');
  document.getElementById("val-shopping").innerText = `${userProfile.shopping} item` + (userProfile.shopping !== 1 ? 's' : '');
  document.getElementById("val-deliveries").innerText = `${userProfile.deliveries} parcel` + (userProfile.deliveries !== 1 ? 's' : '');
  document.getElementById("val-electricity").innerText = `${userProfile.electricity} kWh`;
  document.getElementById("val-water-shower").innerText = `${userProfile.waterShower} mins`;
  document.getElementById("val-water-laundry").innerText = `${userProfile.waterLaundry} load` + (userProfile.waterLaundry !== 1 ? 's' : '');
}

// Prefill onboarding form from persona card clicks
function prefillPersona(key) {
  const selectedPreset = presets[key];
  if (!selectedPreset) return;
  
  userProfile = { ...selectedPreset };
  syncProfileToForm();
  
  // Highlight active card
  document.querySelectorAll(".persona-card").forEach(c => c.classList.remove("active"));
  document.getElementById(`persona-${key}`).classList.add("active");
  
  showNotification("🌱 Preset Loaded", `Profile prefilled with the "${key.toUpperCase()}" lifestyle.`, "success");
  
  recalculateAll();
}

// Handle country dropdown changes
function updateCountryGridFactor() {
  userProfile.country = document.getElementById("profile-country").value;
  saveState();
  recalculateAll();
}

// --- FORM LISTENERS & SLIDER BINDINGS ---
function initFormListeners() {
  const inputs = [
    { id: "profile-name", key: "name" },
    { id: "profile-age", key: "age" },
    { id: "profile-job", key: "occupation" },
    { id: "profile-country", key: "country" },
    { id: "profile-household", key: "householdSize", isInt: true },
    { id: "profile-transport-type", key: "transportType" },
    { id: "profile-transport-km", key: "transportKm", isInt: true },
    { id: "profile-flights-short", key: "flightsShort", isInt: true },
    { id: "profile-flights-long", key: "flightsLong", isInt: true },
    { id: "profile-diet", key: "diet" },
    { id: "profile-shopping", key: "shopping", isInt: true },
    { id: "profile-deliveries", key: "deliveries", isInt: true },
    { id: "profile-waste", key: "waste" },
    { id: "profile-electricity", key: "electricity", isInt: true },
    { id: "profile-water-shower", key: "waterShower", isInt: true },
    { id: "profile-water-laundry", key: "waterLaundry", isInt: true },
    { id: "profile-green-tariff", key: "greenTariff", isBool: true }
  ];
  
  inputs.forEach(input => {
    const el = document.getElementById(input.id);
    if (!el) return;
    
    const handler = () => {
      let val = el.type === "checkbox" ? el.checked : el.value;
      if (input.isInt) val = parseInt(val, 10);
      if (input.isBool) val = !!val;
      
      userProfile[input.key] = val;
      
      // Remove preset highlighting if they tweak a slider
      if (input.id.startsWith("profile-transport") || input.id.startsWith("profile-diet") || input.id.startsWith("profile-electricity")) {
        document.querySelectorAll(".persona-card").forEach(c => c.classList.remove("active"));
      }
      
      updateSliderLabels();
      saveState();
      recalculateAll();
    };
    
    el.addEventListener("input", handler);
    el.addEventListener("change", handler);
  });
}

// --- ONBOARDING WIZARD STEPS ---
function initWizardNavigation() {
  const prevBtn = document.getElementById("btn-wizard-prev");
  const nextBtn = document.getElementById("btn-wizard-next");
  
  prevBtn.addEventListener("click", () => {
    if (currentStep > 1) {
      goToWizardStep(currentStep - 1);
    }
  });
  
  nextBtn.addEventListener("click", () => {
    if (currentStep < totalSteps) {
      goToWizardStep(currentStep + 1);
    } else {
      // Completed, redirect to dashboard
      switchSection("section-dashboard");
      showNotification("✨ Profile Locked!", "Welcome aboard! Let's examine your carbon analytics dashboard.", "success");
      awardXP(200, "Profile Completion Bonus");
    }
  });
}

function goToWizardStep(step) {
  // Hide current pane
  document.getElementById(`wizard-pane-${currentStep}`).style.display = "none";
  document.querySelector(`.wizard-step[data-step="${currentStep}"]`).classList.remove("active");
  
  // Show new pane
  currentStep = step;
  document.getElementById(`wizard-pane-${currentStep}`).style.display = "block";
  document.querySelector(`.wizard-step[data-step="${currentStep}"]`).classList.add("active");
  
  // Mark completed steps
  for (let s = 1; s <= totalSteps; s++) {
    const stepEl = document.querySelector(`.wizard-step[data-step="${s}"]`);
    if (s < currentStep) {
      stepEl.classList.add("completed");
    } else {
      stepEl.classList.remove("completed");
    }
  }
  
  // Progress Bar Width
  const progressPct = ((currentStep - 1) / (totalSteps - 1)) * 100;
  document.getElementById("wizard-progress-bar").style.width = `${progressPct}%`;
  
  // Button states
  const prevBtn = document.getElementById("btn-wizard-prev");
  const nextBtn = document.getElementById("btn-wizard-next");
  
  prevBtn.style.display = currentStep === 1 ? "none" : "block";
  nextBtn.innerText = currentStep === totalSteps ? "Generate Footprint Dashboard" : "Next Step";
}

// --- SIDEBAR SPA ROUTING ---
function initSidebarNavigation() {
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", () => {
      const targetSection = item.getAttribute("data-section");
      switchSection(targetSection);
    });
  });
}

function switchSection(sectionId) {
  // Update sidebar active highlights and aria attributes
  document.querySelectorAll(".nav-item").forEach(item => {
    const btn = item.querySelector("button");
    if (item.getAttribute("data-section") === sectionId) {
      item.classList.add("active");
      if (btn) btn.setAttribute("aria-selected", "true");
    } else {
      item.classList.remove("active");
      if (btn) btn.setAttribute("aria-selected", "false");
    }
  });
  
  // Hide all sections, show active
  document.querySelectorAll(".app-section").forEach(sec => {
    sec.classList.remove("active");
  });
  
  const target = document.getElementById(sectionId);
  if (target) {
    target.classList.add("active");
  }
  
  // Trigger chart responsive redraws
  if (sectionId === "section-dashboard" && breakdownChart) {
    breakdownChart.resize();
  }
  if (sectionId === "section-predictions" && predictionChart) {
    predictionChart.resize();
  }
}

// --- EMISSIONS ENGINE ---
function calculateEmissions() {
  // 1. Transportation
  const commuteKmYear = userProfile.transportKm * 365;
  let transportFactor = 0; // kg CO2e / km
  switch (userProfile.transportType) {
    case "petrol-car": transportFactor = 0.18; break;
    case "electric-car": transportFactor = 0.05; break;
    case "motorcycle": transportFactor = 0.10; break;
    case "transit": transportFactor = 0.03; break;
    case "bicycle": transportFactor = 0.00; break;
  }
  const E_commute = commuteKmYear * transportFactor;
  const E_flights = (userProfile.flightsShort * 250) + (userProfile.flightsLong * 1000);
  const totalTransport = E_commute + E_flights;

  // 2. Electricity
  const gridFactor = countryGridFactors[userProfile.country] || 0.38;
  const gridFactorAdjusted = userProfile.greenTariff ? (gridFactor * 0.1) : gridFactor;
  const E_electricity = (userProfile.electricity * 12 * gridFactorAdjusted) / userProfile.householdSize;

  // 3. Water (heated showers + laundry power + delivery footprint)
  const E_shower_heating = (userProfile.waterShower * 365 * 0.15 * gridFactorAdjusted) / userProfile.householdSize;
  const E_laundry_heating = (userProfile.waterLaundry * 52 * 0.5 * gridFactorAdjusted) / userProfile.householdSize;
  
  const totalLitersWater = (userProfile.waterShower * 9 * 365) + (userProfile.waterLaundry * 52 * 50);
  const E_water_direct = (totalLitersWater * 0.0003) / userProfile.householdSize;
  const totalWater = E_shower_heating + E_laundry_heating + E_water_direct;

  // 4. Food
  let totalFood = 1700;
  switch (userProfile.diet) {
    case "heavy-meat": totalFood = 2800; break;
    case "average-meat": totalFood = 1700; break;
    case "flexitarian": totalFood = 1100; break;
    case "vegetarian": totalFood = 750; break;
    case "vegan": totalFood = 450; break;
  }

  // 5. Shopping
  const totalShopping = (userProfile.shopping * 12 * 15) + (userProfile.deliveries * 12 * 5);

  // 6. Waste
  let totalWaste = 150;
  switch (userProfile.waste) {
    case "high": totalWaste = 300; break;
    case "average": totalWaste = 150; break;
    case "low": totalWaste = 40; break;
  }

  // Sum total footprint
  const footprintTotal = totalTransport + E_electricity + totalWater + totalFood + totalShopping + totalWaste;

  return {
    transport: Math.round(totalTransport),
    electricity: Math.round(E_electricity),
    water: Math.round(totalWater),
    food: Math.round(totalFood),
    shopping: Math.round(totalShopping),
    waste: Math.round(totalWaste),
    total: Math.round(footprintTotal)
  };
}

// Calculate scores
function calculateScores(emissions) {
  // Lifestyle Risk Score (0-100)
  // Base targets: global threshold is ~4 tonnes per person, USA average is ~16 tonnes.
  // 12 tonnes represents extremely high risk.
  const riskRaw = (emissions.total / 12000) * 100;
  const riskScore = Math.min(100, Math.max(5, Math.round(riskRaw)));
  
  // Sustainability Score (0-100)
  // Higher points for vegetarian/vegan diets, low commutes, low waste, green tariff.
  let sustainabilityScore = 100 - riskScore;
  
  // Add habit bonuses
  if (userProfile.diet === 'vegan') sustainabilityScore += 12;
  else if (userProfile.diet === 'vegetarian') sustainabilityScore += 8;
  
  if (userProfile.transportType === 'bicycle') sustainabilityScore += 12;
  else if (userProfile.transportType === 'transit') sustainabilityScore += 8;
  
  if (userProfile.greenTariff) sustainabilityScore += 10;
  if (userProfile.waste === 'low') sustainabilityScore += 8;
  if (userProfile.householdSize > 2) sustainabilityScore += 4; // shared resource efficiency
  
  sustainabilityScore = Math.min(99, Math.max(5, Math.round(sustainabilityScore)));
  
  return {
    risk: riskScore,
    sustainability: sustainabilityScore
  };
}

// Recalculate everything, update UI dashboards, tables, and charts
function recalculateAll() {
  const emissions = calculateEmissions();
  const scores = calculateScores(emissions);
  
  // Store globally for 3D Globe Radar
  currentSustainabilityScore = scores.sustainability;
  
  // Update Grid Forecast indices
  updateGridForecast();
  
  // Update Leaderboard ranks
  updateLeaderboard();
  
  // Update sidebar profile elements
  const displayName = userProfile.name || "Green Explorer";
  document.getElementById("sidebar-name-display").innerText = displayName;
  
  const initialsEl = document.getElementById("sidebar-avatar-initials");
  if (userProfile.avatarUrl) {
    initialsEl.innerHTML = `<img src="${escapeHTML(userProfile.avatarUrl)}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;" referrerPolicy="no-referrer">`;
  } else {
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .map(w => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
    initialsEl.innerText = initials || "UA";
  }
  
  // 1. Dashboard stat values
  const totalOffsetKg = userProfile.offsetsPurchased || 0;
  const netFootprintTotal = Math.max(0, emissions.total - totalOffsetKg);
  
  const oldDashTotal = previousStats.dashTotal;
  const oldDashGross = previousStats.dashGross;
  previousStats.dashTotal = netFootprintTotal / 1000;
  previousStats.dashGross = emissions.total / 1000;
  animateValue("val-dash-total", oldDashTotal, netFootprintTotal / 1000, 800, val => val.toFixed(2));
  animateValue("val-dash-gross", oldDashGross, emissions.total / 1000, 800, val => val.toFixed(2));
  document.getElementById("val-dash-offsets").innerText = `${totalOffsetKg.toLocaleString()} kg`;
  
  // Find largest emitter
  const categories = [
    { name: "Transportation", val: emissions.transport },
    { name: "Electricity", val: emissions.electricity },
    { name: "Water Usage", val: emissions.water },
    { name: "Food Habits", val: emissions.food },
    { name: "Shopping", val: emissions.shopping },
    { name: "Waste Disposal", val: emissions.waste }
  ];
  categories.sort((a, b) => b.val - a.val);
  
  document.getElementById("val-dash-largest").innerText = categories[0].name;
  document.getElementById("val-dash-largest-val").innerText = (categories[0].val / 1000).toFixed(2) + " Tonnes";
  
  // Compare to global averages
  const comparisonText = document.getElementById("val-dash-comparison");
  const tonnes = emissions.total / 1000;
  const treesTotal = Math.round(emissions.total / 22);
  const kmTotal = Math.round(emissions.total / 0.18);
  
  if (tonnes > 12) {
    comparisonText.innerHTML = `⚠️ High Carbon footprint (${Math.round(tonnes / 4.5)}x global average). Requires planting <strong>${treesTotal} trees</strong> annually or matches driving <strong>${kmTotal.toLocaleString()} km</strong> to absorb.`;
    comparisonText.className = "stat-change bad";
  } else if (tonnes > 4.5) {
    comparisonText.innerHTML = `⚠️ Moderate Carbon footprint (${Math.round(tonnes / 4.5)}x global average). Requires planting <strong>${treesTotal} trees</strong> or matches driving <strong>${kmTotal.toLocaleString()} km</strong> to absorb.`;
    comparisonText.className = "stat-change warning";
  } else {
    comparisonText.innerHTML = `🌿 Excellent Carbon footprint (Below global average). Requires <strong>${treesTotal} trees</strong> to absorb; matches driving <strong>${kmTotal.toLocaleString()} km</strong>.`;
    comparisonText.className = "stat-change good";
  }

  // 2. Score gauges
  updateGauges(scores);
  
  // 3. Breakdown Chart
  renderBreakdownChart(emissions);
  
  // 4. Breakdown Table
  updateBreakdownTable(emissions);
  
  // 5. Root Causes
  updateRootCauses(emissions);
  
  // 6. Action Planner Tasks (if empty, populate based on lifestyle)
  generateActionPlannerTasks();
  
  // 7. Gamification Badge checks
  evaluateBadges(scores);
  
  // 8. Climate Impact comparisons
  updateImpactComparisons(emissions);
  
  // 8b. Climate Twin Update
  updateClimateTwin(emissions, scores);
  
  // 9. Predictions graphs
  renderPredictionsChart(emissions);
  
  // 10. Behavioral Coach Card
  updateBehavioralCoachCard();
  
  // 11. Sync data to Printable Report Card
  syncToPrintReport(emissions, scores);
  
  // 12. Draw static Climate Radar Globe & update its spotlight DOM labels
  draw3DGlobe();
  const coords = countryCoords[userProfile.country || "US"];
  if (coords) {
    const statusNameEl = document.getElementById("globe-status-name");
    const statusRatingEl = document.getElementById("globe-status-rating");
    if (statusNameEl && statusRatingEl) {
      statusNameEl.innerText = `Spotlight: ${coords.name}`;
      statusRatingEl.innerText = scores.sustainability > 60 ? "🌿 High Efficiency" : "⚠️ High Emissions";
      statusRatingEl.style.color = scores.sustainability > 60 ? "var(--color-primary)" : "var(--color-danger)";
    }
  }
}

// Update sustainability and risk gauges
function updateGauges(scores) {
  const oldSustainability = previousStats.sustainability;
  const oldRisk = previousStats.risk;
  const oldHeroScore = previousStats.heroScore;
  
  previousStats.sustainability = scores.sustainability;
  previousStats.risk = scores.risk;
  previousStats.heroScore = scores.sustainability;

  // Sustainability Score Gauge
  animateValue("val-gauge-sustainability", oldSustainability, scores.sustainability, 800, val => Math.round(val).toString());
  animateGauge("gauge-sustainability", oldSustainability, scores.sustainability, "var(--color-primary)", 800);
  
  // Risk Score Gauge
  animateValue("val-gauge-risk", oldRisk, scores.risk, 800, val => Math.round(val).toString());
  animateGauge("gauge-risk", oldRisk, scores.risk, "var(--color-danger)", 800);
  
  // Hero Preview Gauge
  animateValue("hero-preview-score-val", oldHeroScore, scores.sustainability, 800, val => Math.round(val).toString());
  animateGauge("hero-preview-gauge", oldHeroScore, scores.sustainability, "var(--color-primary)", 800);

  const heroPreviewText = document.getElementById("hero-preview-text");
  if (heroPreviewText) {
    if (scores.sustainability >= 75) {
      heroPreviewText.innerText = "Excellent Sustainability Quotient";
      heroPreviewText.className = "stat-change good";
    } else if (scores.sustainability >= 50) {
      heroPreviewText.innerText = "Moderate Sustainability Quotient";
      heroPreviewText.className = "stat-change warning";
    } else {
      heroPreviewText.innerText = "Needs Improvement";
      heroPreviewText.className = "stat-change bad";
    }
  }
}

// Render Doughnut Breakdown Chart using Chart.js
function renderBreakdownChart(emissions) {
  const ctx = document.getElementById("chart-footprint-breakdown").getContext("2d");
  
  const chartData = {
    labels: ['Transport', 'Electricity', 'Water', 'Food', 'Shopping', 'Waste'],
    datasets: [{
      data: [emissions.transport, emissions.electricity, emissions.water, emissions.food, emissions.shopping, emissions.waste],
      backgroundColor: ['#6366F1', '#10B981', '#06B6D4', '#F59E0B', '#EC4899', '#6B7280'],
      borderColor: '#111827',
      borderWidth: 2,
      hoverOffset: 12
    }]
  };
  
  if (breakdownChart) {
    breakdownChart.data = chartData;
    breakdownChart.update();
  } else {
    breakdownChart = new Chart(ctx, {
      type: 'doughnut',
      data: chartData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        cutout: '65%'
      }
    });
  }
  
  // Render Custom Legend in HTML
  const legendContainer = document.getElementById("dashboard-breakdown-legend");
  legendContainer.innerHTML = "";
  
  const total = emissions.total;
  const colors = ['#6366F1', '#10B981', '#06B6D4', '#F59E0B', '#EC4899', '#6B7280'];
  const labels = ['Transport', 'Electricity', 'Water', 'Food', 'Shopping', 'Waste'];
  const values = [emissions.transport, emissions.electricity, emissions.water, emissions.food, emissions.shopping, emissions.waste];
  
  labels.forEach((lbl, idx) => {
    const pct = ((values[idx] / total) * 100).toFixed(1);
    const item = document.createElement("div");
    item.className = "legend-item";
    item.style.borderLeftColor = colors[idx];
    item.innerHTML = `
      <div class="legend-info">
        <span class="legend-dot" style="background:${colors[idx]}"></span>
        <span class="legend-name">${lbl}</span>
      </div>
      <span class="legend-value">${pct}%</span>
    `;
    legendContainer.appendChild(item);
  });
}

// Populate Dashboard Carbon table rows
function updateBreakdownTable(emissions) {
  const tbody = document.getElementById("dashboard-table-body");
  tbody.innerHTML = "";
  
  const categories = [
    { name: "Transportation", key: "transport", class: "cat-transport", icon: "🚗" },
    { name: "Electricity Utility", key: "electricity", class: "cat-energy", icon: "💡" },
    { name: "Water footprint", key: "water", class: "cat-water", icon: "💧" },
    { name: "Diet Habits", key: "food", class: "cat-food", icon: "🍏" },
    { name: "Consumer Goods", key: "shopping", class: "cat-shopping", icon: "🛍️" },
    { name: "Waste Management", key: "waste", class: "cat-waste", icon: "🗑️" }
  ];
  
  categories.forEach(cat => {
    const val = emissions[cat.key];
    const pct = ((val / emissions.total) * 100).toFixed(1);
    
    // Evaluate lifestyle grade for table
    let rating = "Good 🌿";
    if (cat.key === "transport" && val > 3000) rating = "Warning ⚠️";
    else if (cat.key === "electricity" && val > 1500) rating = "High ⚠️";
    else if (cat.key === "food" && val > 1800) rating = "Heavy 🥩";
    else if (cat.key === "shopping" && val > 800) rating = "Excessive 🛍️";
    else if (cat.key === "waste" && val > 200) rating = "Lax 🗑️";
    
    const treesEq = Math.round(val / 22);
    const kmEq = Math.round(val / 0.18);
    const flightHrs = Math.round(val / 250); // standard flights equivalent
    
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>
        <span class="cat-badge ${cat.class}">
          <span>${cat.icon}</span> ${cat.name}
        </span>
      </td>
      <td>
        <div><strong>${val.toLocaleString()} kg</strong></div>
        <div style="font-size:0.75rem; color:var(--text-secondary); line-height:1.4; margin-top:0.25rem;">
          🌲 ${treesEq} trees/yr demand<br>
          🚗 ${kmEq.toLocaleString()} km driving eq.<br>
          ✈️ ${flightHrs} flight hrs eq.
        </div>
      </td>
      <td>${(val/1000).toFixed(2)} Tonnes</td>
      <td><strong>${pct}%</strong></td>
      <td>${rating}</td>
    `;
    tbody.appendChild(row);
  });
}

// --- ROOT CAUSES (PHASE 3) ---
function updateRootCauses(emissions) {
  const container = document.getElementById("root-causes-list");
  container.innerHTML = "";
  
  const causes = [];
  
  // 1. Commute alone in petrol car
  if (userProfile.transportType === "petrol-car" && userProfile.transportKm > 15) {
    causes.push({
      title: "Solo Commuting in Fossil-Fuel Vehicle",
      desc: `You drive ${userProfile.transportKm} km daily in a single-occupancy petrol vehicle. Over a year, this generates ${Math.round(userProfile.transportKm * 365 * 0.18)} kg of CO2e.`,
      action: "💡 Sharing your commute via carpool, taking light rail, or remote working 2 days/week will reduce transportation emissions by approximately 30-50%.",
      icon: "🚗"
    });
  }
  
  // 2. High grid carbon intensity
  const factor = countryGridFactors[userProfile.country] || 0.38;
  if (factor > 0.3 && userProfile.electricity > 180 && !userProfile.greenTariff) {
    causes.push({
      title: "Coal-Heavy Power Grid & Standard Tariff",
      desc: `Your home utility grid generates electricity with significant fossil fuel combustion (${Math.round(factor * 1000)}g CO2e per kWh). Your current contract translates to ${Math.round((userProfile.electricity * 12 * factor) / userProfile.householdSize)} kg CO2e / occupant.`,
      action: "💡 Contacting your utility to sign up for a certified 100% green tariff contract eliminates 90% of your electrical emissions overnight.",
      icon: "⚡"
    });
  }
  
  // 3. Frequent beef/lamb food intake
  if (userProfile.diet === "heavy-meat" || userProfile.diet === "average-meat") {
    causes.push({
      title: "High Greenhouse Gas Food Intake",
      desc: "Your diet contains frequent beef, dairy, or lamb. Agriculture is a massive source of global methane and carbon dioxide release, generating roughly 1,700 - 2,800 kg per year for average diets.",
      action: "💡 Incorporating plant-based milk and replacing beef or lamb meals with poultry, fish, or high-protein legumes (lentils/beans) drops food emissions by up to 40%.",
      icon: "🥩"
    });
  }
  
  // 4. Hot water thermal emissions
  if (userProfile.waterShower > 8 && !userProfile.greenTariff) {
    causes.push({
      title: "Heated Shower Energy Loss",
      desc: `Your average shower length is ${userProfile.waterShower} minutes. Heating water is extremely energy-intensive, representing about 1.5 kWh per shower session.`,
      action: "💡 Shaving 2-3 minutes off your shower routine and using a low-flow aerated shower head saves both hot water energy and raw utility costs.",
      icon: "🚿"
    });
  }
  
  // 5. High shopping purchases / fast fashion
  if (userProfile.shopping > 2) {
    causes.push({
      title: "Retail Supply Chain Footprint",
      desc: `Buying ${userProfile.shopping} new items per month adds up to ${userProfile.shopping * 12} new garments/consumer goods annually, yielding a heavy manufacturing and transport footprint.`,
      action: "💡 Adopting a 'one-in, one-out' rule, buying certified secondhand items, or renting special attire can cut retail footprint by 50%.",
      icon: "🛍️"
    });
  }

  // 6. Flight Frequency
  if (userProfile.flightsShort + userProfile.flightsLong > 3) {
    causes.push({
      title: "Frequent Flying Altitude Emissions",
      desc: `Aviation contributes significant high-altitude radiative forcing. Your ${userProfile.flightsShort} short-haul and ${userProfile.flightsLong} long-haul flights emit ${userProfile.flightsShort * 250 + userProfile.flightsLong * 1000} kg of direct CO2 annually.`,
      action: "💡 For trips under 400 km, opt for high-speed train networks. Consider bundling flight trips or offsetting carbon directly.",
      icon: "✈️"
    });
  }

  // If no root causes matched, add generic achievements
  if (causes.length === 0) {
    container.innerHTML = `
      <div class="root-cause-item good-cause">
        <div class="root-cause-icon good-cause">🌟</div>
        <div class="root-cause-body">
          <div class="root-cause-title">Clean Habits Detected!</div>
          <div class="root-cause-text">Your emissions are highly optimized. No critical root causes detected. Continue doing what you're doing to lead by example.</div>
        </div>
      </div>
    `;
    return;
  }
  
  // Render causes (show at least 5)
  causes.slice(0, 5).forEach(c => {
    const item = document.createElement("div");
    item.className = "root-cause-item";
    item.innerHTML = `
      <div class="root-cause-icon">${c.icon}</div>
      <div class="root-cause-body">
        <div class="root-cause-title">${c.title}</div>
        <div class="root-cause-text">${c.desc}</div>
        <div class="root-cause-action">${c.action}</div>
      </div>
    `;
    container.appendChild(item);
  });
}

// --- BEHAVIORAL PSYCHOLOGY COACH (PHASE 9) ---
function updateBehavioralCoachCard() {
  const quickWinTitle = document.getElementById("psych-quick-win-title");
  const quickWinText = document.getElementById("psych-quick-win-text");
  
  const easiestTitle = document.getElementById("psych-easiest-title");
  const easiestText = document.getElementById("psych-easiest-text");
  
  const keystoneTitle = document.getElementById("psych-keystone-title");
  const keystoneText = document.getElementById("psych-keystone-text");
  
  const hardestTitle = document.getElementById("psych-hardest-title");
  const hardestText = document.getElementById("psych-hardest-text");
  
  // Custom Psychology triggers based on lifestyle:
  // Quick Win
  quickWinTitle.innerText = "Recycling Sort / LEDs";
  quickWinText.innerText = "Switching to LED bulbs or composting waste. These actions have almost zero habit friction and immediately yield physical savings.";
  
  // Easiest to Adopt
  if (userProfile.waterShower > 8) {
    easiestTitle.innerText = "The 5-Minute Shower Challenge";
    easiestText.innerText = "Shaving 2 minutes off your daily shower. Place a visual timer in your bathroom. This reduces hot water demands with minimal effort.";
  } else {
    easiestTitle.innerText = "Full-Load Cold Washing";
    easiestText.innerText = "Washing laundry at 30°C on full loads. Modern detergents work perfectly in cold water, saving 80% of wash electricity.";
  }

  // Keystone
  if (userProfile.diet !== "vegan" && userProfile.diet !== "vegetarian") {
    keystoneTitle.innerText = "Meatless Mondays Diet Shift";
    keystoneText.innerText = "Committing to eat plant-based on Mondays. This serves as an anchor habit, teaching you culinary alternatives and spilling over into shopping behaviors.";
  } else {
    keystoneTitle.innerText = "Zero-Waste Habits";
    keystoneText.innerText = "Refusing single-use plastics and meal preps. Eliminating food waste changes your entire cognitive relationship with consumer consumption.";
  }

  // Hardest to Change
  if (userProfile.transportType === "petrol-car") {
    hardestTitle.innerText = "Fossil Commute Separation";
    hardestText.innerText = "Swapping your daily car drive for light rail or public transport. Requires planning schedules and walking to stations, representing high cognitive habit friction.";
  } else {
    hardestTitle.innerText = "Aviation Restructuring";
    hardestText.innerText = "Choosing train journeys or staycations over budget international weekend flights. High emotional friction that requires systemic lifestyle planning.";
  }
}

// --- WHAT-IF SIMULATOR (PHASE 4) ---
let currentSimSavings = 0;

function initSimulatorListeners() {
  const sliders = [
    { id: "sim-bike-days", valId: "val-sim-bike-days", unit: " Days" },
    { id: "sim-hvac-hours", valId: "val-sim-hvac-hours", unit: " Hours" },
    { id: "sim-veg-pct", valId: "val-sim-veg-pct", unit: "%" },
    { id: "sim-appliances-pct", valId: "val-sim-appliances-pct", unit: "%" },
    { id: "sim-ev-transition", valId: "val-sim-ev", unit: "", isEV: true }
  ];
  
  sliders.forEach(slide => {
    const el = document.getElementById(slide.id);
    if (!el) return;
    
    el.addEventListener("input", () => {
      let val = el.value;
      if (slide.isEV) {
        document.getElementById(slide.valId).innerText = val === "1" ? "EV Switch (Active)" : "No EV";
      } else {
        document.getElementById(slide.valId).innerText = val + slide.unit;
      }
      
      calculateSimulator();
    });
  });
}

function calculateSimulator() {
  const currentEmissions = calculateEmissions();
  let savings = 0;
  let annualCostSavings = 0;
  
  // 1. Commute Biking
  const bikeDays = parseInt(document.getElementById("sim-bike-days").value, 10);
  if (bikeDays > 0 && userProfile.transportType !== 'bicycle') {
    const currentCommuteAnnual = (userProfile.transportKm * 365);
    let currentCommuteEmissions = 0;
    switch (userProfile.transportType) {
      case "petrol-car": currentCommuteEmissions = currentCommuteAnnual * 0.18; break;
      case "electric-car": currentCommuteEmissions = currentCommuteAnnual * 0.05; break;
      case "motorcycle": currentCommuteEmissions = currentCommuteAnnual * 0.10; break;
      case "transit": currentCommuteEmissions = currentCommuteAnnual * 0.03; break;
    }
    // Saved portions
    const fraction = bikeDays / 7;
    const commuteSaved = currentCommuteEmissions * fraction;
    savings += commuteSaved;
    annualCostSavings += (currentCommuteAnnual * fraction) * 0.12; // $0.12 per km in petrol/transit saved
  }
  
  // 2. AC/Heating Reduction
  const hvacHours = parseInt(document.getElementById("sim-hvac-hours").value, 10);
  if (hvacHours > 0) {
    const gridFactor = countryGridFactors[userProfile.country] || 0.38;
    const gridFactorAdjusted = userProfile.greenTariff ? (gridFactor * 0.1) : gridFactor;
    // Assume average HVAC unit draws 1.5 kW
    const kWhSaved = hvacHours * 1.5 * 365;
    const hvacSaved = (kWhSaved * gridFactorAdjusted) / userProfile.householdSize;
    savings += hvacSaved;
    annualCostSavings += (kWhSaved * 0.15) / userProfile.householdSize; // $0.15 per kWh
  }
  
  // 3. Vegetarian/Vegan substitute
  const vegPct = parseInt(document.getElementById("sim-veg-pct").value, 10);
  if (vegPct > 0) {
    // Current food footprint
    let currentFood = 1700;
    switch (userProfile.diet) {
      case "heavy-meat": currentFood = 2800; break;
      case "average-meat": currentFood = 1700; break;
      case "flexitarian": currentFood = 1100; break;
      case "vegetarian": currentFood = 750; break;
      case "vegan": currentFood = 450; break;
    }
    const targetVegFood = 750; // vegetarian baseline
    if (currentFood > targetVegFood) {
      const foodDiff = currentFood - targetVegFood;
      const foodSaved = foodDiff * (vegPct / 100);
      savings += foodSaved;
      annualCostSavings += (foodDiff * (vegPct / 100)) * 0.15; // Grocery savings
    }
  }
  
  // 4. Energy star appliances
  const appPct = parseInt(document.getElementById("sim-appliances-pct").value, 10);
  if (appPct > 0) {
    // Saves 20% of household electricity usage when fully switched
    const currentElecEmissions = currentEmissions.electricity;
    const elecSaved = currentElecEmissions * 0.20 * (appPct / 100);
    savings += elecSaved;
    
    const yearlykWh = userProfile.electricity * 12;
    annualCostSavings += (yearlykWh * 0.20 * (appPct / 100) * 0.15) / userProfile.householdSize;
  }
  
  // 5. EV Transition
  const evSwitch = parseInt(document.getElementById("sim-ev-transition").value, 10);
  if (evSwitch === 1 && userProfile.transportType === "petrol-car") {
    // Swapping petrol for EV
    const currentCommuteAnnual = (userProfile.transportKm * 365);
    const petrolEmissions = currentCommuteAnnual * 0.18;
    const evEmissions = currentCommuteAnnual * 0.05;
    
    const commuteSaved = petrolEmissions - evEmissions;
    savings += commuteSaved;
    annualCostSavings += currentCommuteAnnual * 0.08; // Fuel vs electric savings
  }
  
  // Render results
  currentSimSavings = Math.round(savings);
  document.getElementById("val-sim-savings").innerText = currentSimSavings.toLocaleString() + " kg CO2e";
  
  const pctSaved = ((savings / currentEmissions.total) * 100).toFixed(1);
  document.getElementById("val-sim-savings-pct").innerText = `${pctSaved}% Annual Reduction`;
  document.getElementById("val-sim-cost-savings").innerText = `$${Math.round(annualCostSavings)}`;
  document.getElementById("val-sim-trees").innerText = `${Math.round(savings / 22)} Trees`;

  // Calculate simulated scores & score gains dynamically
  const scores = calculateScores(currentEmissions);
  const simEmissionsTotal = Math.max(0, currentEmissions.total - savings);
  const simRiskRaw = (simEmissionsTotal / 12000) * 100;
  const simRiskScore = Math.min(100, Math.max(5, Math.round(simRiskRaw)));
  
  let simSustainabilityScore = 100 - simRiskScore;
  
  // Add current profile bonuses
  if (userProfile.diet === 'vegan') simSustainabilityScore += 12;
  else if (userProfile.diet === 'vegetarian') simSustainabilityScore += 8;
  
  if (userProfile.transportType === 'bicycle') simSustainabilityScore += 12;
  else if (userProfile.transportType === 'transit') simSustainabilityScore += 8;
  
  if (userProfile.greenTariff) simSustainabilityScore += 10;
  if (userProfile.waste === 'low') simSustainabilityScore += 8;
  if (userProfile.householdSize > 2) simSustainabilityScore += 4;
  
  // Add simulated bonuses
  // 1. Commute Biking bonus
  if (bikeDays > 0 && userProfile.transportType !== 'bicycle') {
    simSustainabilityScore += 12 * (bikeDays / 7);
  }
  // 2. Vegetarian substitute bonus
  if (vegPct > 0 && userProfile.diet !== 'vegan' && userProfile.diet !== 'vegetarian') {
    simSustainabilityScore += 8 * (vegPct / 100);
  }
  // 3. EV Transition bonus
  if (evSwitch === 1 && userProfile.transportType === 'petrol-car') {
    simSustainabilityScore += 6;
  }
  
  simSustainabilityScore = Math.min(99, Math.max(5, Math.round(simSustainabilityScore)));
  const simScoreGain = Math.max(0, simSustainabilityScore - scores.sustainability);

  // Update DOM values
  document.getElementById("val-sim-score-gain").innerHTML = `Sustainability Score Gain: <strong>+${simScoreGain} Points</strong>`;

  // Real-world explanation bubble
  const explanationBubble = document.getElementById("val-sim-realworld-explanation");
  if (explanationBubble) {
    if (savings > 0) {
      const trees = Math.round(savings / 22);
      const charges = Math.round(savings / 0.0083);
      const drivingKm = Math.round(savings / 0.18);
      explanationBubble.innerHTML = `
        <strong>What difference does this change actually make?</strong><br>
        Saving <strong>${Math.round(savings).toLocaleString()} kg CO₂e</strong> is equivalent to:
        <ul style="margin-top: 0.5rem; padding-left: 1.25rem; line-height: 1.4;">
          <li>Planting and growing <strong>${trees} mature trees</strong> for a full year.</li>
          <li>Avoiding the carbon footprint of driving a petrol car <strong>${drivingKm.toLocaleString()} km</strong>.</li>
          <li>Powering and charging a smartphone <strong>${charges.toLocaleString()} times</strong>.</li>
        </ul>
      `;
    } else {
      explanationBubble.innerText = "Adjust sliders to simulate the impact of everyday habits.";
    }
  }
}

// Apply simulator options to Action planner
function applySimulatorToPlanner() {
  if (currentSimSavings === 0) {
    showNotification("⚠️ Alert", "Move simulator sliders first to create savings plans.", "warning");
    return;
  }
  
  showNotification("🚀 Actions Added", "Simulator recommendations transferred to your AI Action Planner!", "success");
  awardXP(150, "Simulation Planning Bonus");
  
  // Switch to Action Planner Tab
  switchSection("section-planner");
}

// --- AI ACTION PLANNER (PHASE 5) ---
let plannerTasks = {
  daily: [],
  weekly: [],
  monthly: []
};

function generateActionPlannerTasks() {
  // Check if already populated to prevent wiping out checked states
  if (plannerTasks.daily.length > 0) return;
  
  // Daily Schedule
  plannerTasks.daily = [
    { id: "d1", action: "Shave 3 minutes off your shower length", time: "3 mins", saving: 1.2, difficulty: "Easy", benefit: "Lowers hot water thermal energy draw by 20%", completed: false },
    { id: "d2", action: "Consolidate HVAC heating/cooling cycles (turn off when absent)", time: "5 mins", saving: 2.1, difficulty: "Easy", benefit: "Saves up to 10% on monthly electric heating bills", completed: false },
    { id: "d3", action: "Eat plant-based lunch or replace dairy milk with oat/almond milk", time: "15 mins", saving: 3.5, difficulty: "Easy", benefit: "Reduces agricultural methane impact immediately", completed: false }
  ];
  
  // Commute daily task if driving
  if (userProfile.transportType === "petrol-car") {
    plannerTasks.daily.push({
      id: "d4",
      action: "Work from home today or share a carpool trip",
      time: "20 mins",
      saving: 8.5,
      difficulty: "Medium",
      benefit: "Saves fuel expenses and road carbon release",
      completed: false
    });
  } else {
    plannerTasks.daily.push({
      id: "d4",
      action: "Log carbon-free commute in your checklist",
      time: "1 min",
      saving: 5.0,
      difficulty: "Easy",
      benefit: "Reinforces fossil-free baseline footprint",
      completed: false
    });
  }

  // Weekly Actions
  plannerTasks.weekly = [
    { id: "w1", action: "Consolidate laundry loads to a single cold-water cycle", time: "1 hr", saving: 4.5, difficulty: "Easy", benefit: "Saves 80% of wash cycle heating energy", completed: false },
    { id: "w2", action: "Commit to a fully meatless day (3 meals plant-based)", time: "1 day", saving: 12.0, difficulty: "Medium", benefit: "Anchors low-impact culinary habits", completed: false },
    { id: "w3", action: "Sort shopping checklist to skip non-essential online delivery shipments", time: "10 mins", saving: 5.0, difficulty: "Easy", benefit: "Avoids last-mile delivery dispatch emissions", completed: false }
  ];

  // Monthly Milestones
  plannerTasks.monthly = [
    { id: "m1", action: "Review and register for utility certified Renewable Green Tariff", time: "30 mins", saving: 120.0, difficulty: "Medium", benefit: "Decarbonizes 90% of household grid power", completed: false },
    { id: "m2", action: "Audit home bulbs & swap 3 halogen/fluorescent bulbs to LED", time: "45 mins", saving: 18.0, difficulty: "Easy", benefit: "Cuts bulb power draw by 85%", completed: false },
    { id: "m3", action: "Inspect automobile tire pressure (under-inflation cuts fuel economy by 3%)", time: "15 mins", saving: 10.0, difficulty: "Easy", benefit: "Improves automobile fuel efficiency by 3%", completed: false }
  ];
  
  renderPlannerTasks();
}

function renderPlannerTasks() {
  const container = document.getElementById("planner-task-list");
  container.innerHTML = "";
  
  const activeTasks = plannerTasks[activePlannerTab];
  
  activeTasks.forEach(task => {
    const item = document.createElement("div");
    item.className = `task-item ${task.completed ? 'completed' : ''}`;
    item.onclick = () => toggleTaskCompletion(task.id);
    
    item.innerHTML = `
      <div class="task-checkbox">
        <svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
      </div>
      <div class="task-content">
        <span class="task-title">${escapeHTML(task.action)}</span>
        <div class="task-meta">
          <span>⏱️ ${escapeHTML(task.time)}</span>
          <span>•</span>
          <span>Difficulty: <strong>${escapeHTML(task.difficulty)}</strong></span>
          <span>•</span>
          <span class="task-saving">🌱 Saved: ${task.saving.toFixed(1)} kg CO2e</span>
        </div>
        <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.25rem;">
          🎯 Expected Benefit: <strong>${escapeHTML(task.benefit)}</strong>
        </div>
      </div>
    `;
    container.appendChild(item);
  });
  
  // Update completion count
  const completedCount = activeTasks.filter(t => t.completed).length;
  document.getElementById("planner-completion-count").innerText = `${completedCount} of ${activeTasks.length} Completed`;
}

function switchPlannerTab(tab) {
  activePlannerTab = tab;
  document.querySelectorAll(".planner-tab-btn").forEach(btn => {
    if (btn.id === `tab-btn-${tab}`) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });
  renderPlannerTasks();
}

function toggleTaskCompletion(taskId) {
  let foundTask = null;
  // Look in all lists
  ['daily', 'weekly', 'monthly'].forEach(tab => {
    const t = plannerTasks[tab].find(tk => tk.id === taskId);
    if (t) foundTask = t;
  });
  
  if (!foundTask) return;
  
  foundTask.completed = !foundTask.completed;
  
  if (foundTask.completed) {
    awardXP(50, `Task Accomplished: ${foundTask.action.substring(0, 25)}...`);
    gameState.points += 25;
    
    // Add to gamification completed array
    if (!gameState.completedTasks.includes(taskId)) {
      gameState.completedTasks.push(taskId);
    }
  } else {
    // Deduct points/XP
    gameState.xp = Math.max(0, gameState.xp - 50);
    gameState.points = Math.max(0, gameState.points - 25);
    gameState.completedTasks = gameState.completedTasks.filter(id => id !== taskId);
  }
  
  saveState();
  updateXPWidget();
  renderPlannerTasks();
  recalculateAll(); // Update badges or sustainability score if applicable
}

function resetPlannerTasks() {
  ['daily', 'weekly', 'monthly'].forEach(tab => {
    plannerTasks[tab].forEach(task => {
      task.completed = false;
    });
  });
  gameState.completedTasks = [];
  saveState();
  renderPlannerTasks();
  recalculateAll();
  showNotification("🧹 Planner Reset", "All checklist tasks marked as incomplete.", "info");
}

// --- GAMIFICATION ENGINE (PHASE 6 & 10) ---
const levelTitles = [
  "Eco Beginner",
  "Green Explorer",
  "Carbon Reducer",
  "Eco Warrior",
  "Climate Champion",
  "Net Zero Hero"
];

function awardXP(amount, reason) {
  const oldLevel = getLevel(gameState.xp);
  gameState.xp += amount;
  gameState.points += Math.round(amount * 0.5);
  
  const co2Saved = Math.round(amount * 0.25);
  showNotification("🎉 Carbon Prevented", `You prevented approximately ${co2Saved} kg of CO₂! (+${amount} XP: ${reason})`, "success");
  
  const newLevel = getLevel(gameState.xp);
  if (newLevel > oldLevel) {
    showNotification("🏆 LEVEL UP!", `You advanced to ${levelTitles[newLevel - 1]} (Level ${newLevel})!`, "success");
    awardBadge("net-zero", "Level Up Achievement");
  }
  
  saveState();
  updateXPWidget();
}

function getLevel(xp) {
  // 1000 XP per level
  const lvl = Math.floor(xp / 1000) + 1;
  return Math.min(6, lvl);
}

function updateXPWidget() {
  const currentLvl = getLevel(gameState.xp);
  const xpInCurrentLevel = gameState.xp % 1000;
  const xpPct = (xpInCurrentLevel / 1000) * 100;
  
  // Sidebar displays
  document.getElementById("sidebar-name-display").innerText = userProfile.name || "Green Explorer";
  document.getElementById("sidebar-level-badge").innerText = `${levelTitles[currentLvl - 1]} • Lvl ${currentLvl} (${Math.round(gameState.xp * 0.25)} kg Prevented)`;
  
  // Dashboard Level Summary
  document.getElementById("val-dash-level").innerText = levelTitles[currentLvl - 1];
  document.getElementById("val-dash-level-xp").innerText = `${xpInCurrentLevel} / 1000 XP`;
  
  // Gamification Page Elements
  document.getElementById("val-game-level-title").innerText = `${levelTitles[currentLvl - 1]} (${Math.round(gameState.xp * 0.25)} kg CO₂ Prevented)`;
  document.getElementById("val-game-points-display").innerText = `${gameState.points} Green Points`;
  document.getElementById("val-game-xp-bar").style.width = `${xpPct}%`;
  document.getElementById("val-game-xp-current").innerText = `${xpInCurrentLevel} XP`;
  document.getElementById("val-game-xp-next").innerText = `${1000 - xpInCurrentLevel} XP to Level ${currentLvl + 1}`;
  
  // Init Avatar Initials
  const initialsEl = document.getElementById("sidebar-avatar-initials");
  if (userProfile.avatarUrl) {
    initialsEl.innerHTML = `<img src="${escapeHTML(userProfile.avatarUrl)}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;" referrerPolicy="no-referrer">`;
  } else {
    const displayName = userProfile.name || "Green Explorer";
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .map(w => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
    initialsEl.innerText = initials || "UA";
  }
}

// Badges list and unlocks
const badgesList = [
  { id: "commute", title: "Transit Champion", desc: "Use low emission transport or bike simulator", icon: "🚴" },
  { id: "diet", title: "Plant Powered", desc: "Vegan/Vegetarian diet or meal swaps", icon: "🥦" },
  { id: "water", title: "Water Saver", desc: "Shower length average under 7 minutes", icon: "💧" },
  { id: "energy", title: "Energy Ninja", desc: "Activate a Green Tariff contract", icon: "⚡" },
  { id: "waste", title: "Zero Waste Hero", desc: "Setup full sorting/composting waste system", icon: "♻️" },
  { id: "streak", title: "Consistency Fire", desc: "Build check-in streak of 3+ days", icon: "🔥" },
  { id: "expert", title: "AI Colloquium", desc: "Run Advanced 5-Expert Panel analysis", icon: "🔬" },
  { id: "sustain", title: "Net Zero Hero", desc: "Sustainability score above 80", icon: "👑" }
];

function evaluateBadges(scores) {
  // Check commute
  if (userProfile.transportType === 'transit' || userProfile.transportType === 'bicycle' || parseInt(document.getElementById("sim-bike-days").value) > 2) {
    awardBadge("commute");
  }
  // Check diet
  if (userProfile.diet === 'vegan' || userProfile.diet === 'vegetarian' || parseInt(document.getElementById("sim-veg-pct").value) > 40) {
    awardBadge("diet");
  }
  // Check water
  if (userProfile.waterShower < 7) {
    awardBadge("water");
  }
  // Check energy
  if (userProfile.greenTariff) {
    awardBadge("energy");
  }
  // Check waste
  if (userProfile.waste === 'low') {
    awardBadge("waste");
  }
  // Check streak
  if (gameState.streak >= 3) {
    awardBadge("streak");
  }
  // Check sustain
  if (scores.sustainability > 80) {
    awardBadge("sustain");
  }
  
  renderBadgesGrid();
}

function awardBadge(badgeId, verboseReason = "") {
  if (!gameState.unlockedBadges.includes(badgeId)) {
    gameState.unlockedBadges.push(badgeId);
    const badge = badgesList.find(b => b.id === badgeId);
    showNotification("🎖️ Badge Unlocked!", `Congrats! You unlocked the "${badge.title}" badge.`, "success");
    awardXP(100, `Unlocked Badge: ${badge.title}`);
  }
}

function renderBadgesGrid() {
  const container = document.getElementById("badges-grid");
  container.innerHTML = "";
  
  badgesList.forEach(badge => {
    const isUnlocked = gameState.unlockedBadges.includes(badge.id);
    const card = document.createElement("div");
    card.className = `badge-card ${isUnlocked ? 'unlocked' : ''}`;
    card.innerHTML = `
      <div class="badge-icon">${badge.icon}</div>
      <div class="badge-title">${badge.title}</div>
      <div class="badge-desc">${badge.desc}</div>
    `;
    container.appendChild(card);
  });
}

// Daily check-in
function performDailyCheckin() {
  const today = new Date().toDateString();
  
  if (gameState.lastCheckinDate === today) {
    showNotification("⏱️ Already Checked In", "You have already logged your daily checklist check-in today. Return tomorrow!", "warning");
    return;
  }
  
  // Check streak increment
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  
  if (gameState.lastCheckinDate === yesterday.toDateString()) {
    gameState.streak += 1;
  } else if (gameState.lastCheckinDate !== today) {
    // Streak broke
    gameState.streak = 1;
  }
  
  gameState.lastCheckinDate = today;
  gameState.points += 50;
  
  awardXP(100, `Daily Check-In logged! Streak: ${gameState.streak} Days`);
  
  updateStreakDisplay();
  saveState();
}

function updateStreakDisplay() {
  document.getElementById("streak-days-val").innerText = gameState.streak;
  document.getElementById("val-game-streak").innerText = `${gameState.streak} Day` + (gameState.streak !== 1 ? 's' : '') + ' Streak';
}

// Phase 10: 7 & 30 day challenges
const challengeSprints = {
  7: [
    { id: "c7_1", title: "Meat Free Days", desc: "Limit meat intake for the next 7 days", target: "Save 30 kg CO2e", pts: 200, completed: false },
    { id: "c7_2", title: "Public Commute Week", desc: "Ride commuter rail/bus for all office trips", target: "Save 45 kg CO2e", pts: 300, completed: false },
    { id: "c7_3", title: "Eco-Shower Consolidation", desc: "Keep all showers below 5 minutes", target: "Save 12 kg CO2e", pts: 150, completed: false }
  ],
  30: [
    { id: "c30_1", title: "Plant-Based Paradigm", desc: "Adopt 100% vegetarian diet for 30 days", target: "Save 120 kg CO2e", pts: 800, completed: false },
    { id: "c30_2", title: "Home Utility Lockdown", desc: "Cut electricity bills by 15% via smart conservation", target: "Save 80 kg CO2e", pts: 600, completed: false },
    { id: "c30_3", title: "Purchase Freeze", desc: "Refrain from buying clothing items", target: "Save 40 kg CO2e", pts: 400, completed: false }
  ]
};

function switchChallengeTab(days) {
  activeChallengeTab = days;
  document.getElementById("tab-btn-challenge-7").className = days === 7 ? "planner-tab-btn active" : "planner-tab-btn";
  document.getElementById("tab-btn-challenge-30").className = days === 30 ? "planner-tab-btn active" : "planner-tab-btn";
  renderChallenges();
}

function renderChallenges() {
  const container = document.getElementById("challenges-list");
  container.innerHTML = "";
  
  const currentChallenges = challengeSprints[activeChallengeTab];
  
  currentChallenges.forEach(ch => {
    const isCompleted = gameState.completedChallenges.includes(ch.id);
    const item = document.createElement("div");
    item.className = "challenge-item";
    item.innerHTML = `
      <div class="challenge-info">
        <span class="challenge-title">${ch.title}</span>
        <span class="challenge-desc">${ch.desc}</span>
        <span class="challenge-points">🎁 Reward: ${ch.pts} Green Points | Target: ${ch.target}</span>
      </div>
      <button class="btn ${isCompleted ? 'btn-secondary' : 'btn-primary'}" onclick="toggleChallengeCompletion('${ch.id}', ${ch.pts})">
        ${isCompleted ? '✓ Completed' : 'Complete Challenge'}
      </button>
    `;
    container.appendChild(item);
  });
}

function toggleChallengeCompletion(challengeId, pts) {
  const isCompleted = gameState.completedChallenges.includes(challengeId);
  
  if (!isCompleted) {
    gameState.completedChallenges.push(challengeId);
    gameState.points += pts;
    awardXP(pts * 2, `Challenge Accomplished: ${challengeId}`);
  } else {
    gameState.completedChallenges = gameState.completedChallenges.filter(id => id !== challengeId);
    gameState.points = Math.max(0, gameState.points - pts);
    gameState.xp = Math.max(0, gameState.xp - (pts * 2));
  }
  
  saveState();
  updateXPWidget();
  renderChallenges();
  recalculateAll();
}

// Initial challenge render on load
setTimeout(() => {
  renderChallenges();
}, 200);


// --- CLIMATE VISUALIZATIONS (PHASE 7 & 8) ---
function updateImpactComparisons(emissions) {
  const totalKg = emissions.total;
  
  // 1 tree absorbs ~22 kg CO2 / year
  document.getElementById("val-comp-trees").innerText = Math.round(totalKg / 22).toLocaleString();
  
  // Petrol car average emissions ~ 0.18 kg CO2e / km
  document.getElementById("val-comp-km").innerText = Math.round(totalKg / 0.18).toLocaleString() + " km";
  
  // Charging 1 smartphone is ~ 0.008 kg CO2
  document.getElementById("val-comp-phones").innerText = Math.round(totalKg / 0.008).toLocaleString();
  
  // NYC to London flight emissions is ~ 1000 kg CO2 per passenger
  document.getElementById("val-comp-flights").innerText = (totalKg / 1000).toFixed(1);

  // Now do the Global Impact calculations (Requirement 10)
  const tonnes = totalKg / 1000;
  const currGlobalEmissions = tonnes * 1000000;
  const currGlobalTrees = Math.round(totalKg / 22) * 1000000;
  const currGlobalIce = Math.round(tonnes * 3 * 1000000);
  
  const futSavedKg = totalKg * 0.40;
  const futSavedTonnes = futSavedKg / 1000;
  const futGlobalSaved = futSavedTonnes * 1000000;
  const futGlobalIce = Math.round(futSavedTonnes * 3 * 1000000);
  const futGlobalCars = Math.round((futSavedTonnes * 1000000) / 4.6);
  
  document.getElementById("val-global-curr-emissions").innerText = currGlobalEmissions.toLocaleString() + " tonnes";
  document.getElementById("val-global-curr-trees").innerText = currGlobalTrees.toLocaleString();
  document.getElementById("val-global-curr-ice").innerText = currGlobalIce.toLocaleString();
  
  document.getElementById("val-global-fut-saved").innerText = futGlobalSaved.toLocaleString() + " tonnes";
  document.getElementById("val-global-fut-ice").innerText = futGlobalIce.toLocaleString();
  document.getElementById("val-global-fut-cars").innerText = futGlobalCars.toLocaleString();
}

function updateClimateTwin(emissions, scores) {
  const currentTonnes = emissions.total / 1000;
  const targetTonnes = currentTonnes * 0.60; // 40% reduction
  
  // Bind target tonnes
  document.getElementById("twin-current-co2").innerText = `${currentTonnes.toFixed(2)} Tonnes`;
  document.getElementById("twin-future-co2").innerText = `${targetTonnes.toFixed(2)} Tonnes`;
  
  // Bind current habits
  const currentHabitsList = document.getElementById("twin-current-habits");
  let currentHabitsHTML = "";
  if (userProfile.transportType === 'petrol-car' || userProfile.transportType === 'motorcycle') {
    currentHabitsHTML += `<li>🚗 Driving a petrol vehicle commute (${userProfile.transportKm} km/day)</li>`;
  } else if (userProfile.transportType === 'transit') {
    currentHabitsHTML += `<li>🚇 Using public transit commute (${userProfile.transportKm} km/day)</li>`;
  } else {
    currentHabitsHTML += `<li>🚲 Low-emissions commute/walking (${userProfile.transportKm} km/day)</li>`;
  }
  
  if (userProfile.flightsShort + userProfile.flightsLong > 0) {
    currentHabitsHTML += `<li>✈️ Flying ${userProfile.flightsShort + userProfile.flightsLong} times per year</li>`;
  } else {
    currentHabitsHTML += `<li>✈️ Zero annual flights recorded</li>`;
  }
  
  if (userProfile.diet === 'heavy-meat' || userProfile.diet === 'average-meat') {
    currentHabitsHTML += `<li>🥩 High-carbon meat-based diet</li>`;
  } else {
    currentHabitsHTML += `<li>🥗 Flexitarian / Plant-based dietary choices</li>`;
  }
  
  if (!userProfile.greenTariff) {
    currentHabitsHTML += `<li>🔌 Standard grid power usage (${userProfile.electricity} kWh/mo)</li>`;
  } else {
    currentHabitsHTML += `<li>🟢 Green renewable energy tariff contract</li>`;
  }
  
  if (userProfile.waterShower > 8) {
    currentHabitsHTML += `<li>🚿 Long hot shower habits (${userProfile.waterShower} mins)</li>`;
  }
  
  currentHabitsList.innerHTML = currentHabitsHTML;
  
  // Bind future habits
  const futureHabitsList = document.getElementById("twin-future-habits");
  let futureHabitsHTML = "";
  if (userProfile.transportType === 'petrol-car' || userProfile.transportType === 'motorcycle') {
    futureHabitsHTML += `<li>🚇 Commit to transit 2 days/wk or switch to EV</li>`;
  } else {
    futureHabitsHTML += `<li>🚲 Keep walking/cycling to maintain zero commute carbon</li>`;
  }
  
  if (userProfile.flightsShort + userProfile.flightsLong > 0) {
    futureHabitsHTML += `<li>🌳 Offset all flight carbon through verified capture</li>`;
  } else {
    futureHabitsHTML += `<li>✈️ Maintain flight-free or fully-offset travel pathways</li>`;
  }
  
  if (userProfile.diet === 'heavy-meat' || userProfile.diet === 'average-meat') {
    futureHabitsHTML += `<li>🥗 Transition to a flexitarian or plant-forward lunch schedule</li>`;
  } else {
    futureHabitsHTML += `<li>🌿 Promote plant-based nutrition to community circles</li>`;
  }
  
  if (!userProfile.greenTariff) {
    futureHabitsHTML += `<li>🟢 Switch home power to a 100% certified Green Tariff</li>`;
  } else {
    futureHabitsHTML += `<li>💡 Optimize appliance run times to avoid peak hours</li>`;
  }
  
  if (userProfile.waterShower > 8) {
    futureHabitsHTML += `<li>🚿 Standardize on efficient 5-minute warm showers</li>`;
  }
  
  futureHabitsList.innerHTML = futureHabitsHTML;
  
  // Calculate savings & score improvements
  const annualCostSavings = Math.round(emissions.total * 0.40 * 0.12); // ballpark factor: 12 cents per kg saved
  const simScoreGain = Math.round((100 - ((emissions.total * 0.6) / 12000) * 100) - scores.sustainability);
  const scoreImprovement = Math.max(5, simScoreGain);
  
  // Bind KPIs
  document.getElementById("twin-kpi-reduction").innerText = "40.0%";
  document.getElementById("twin-kpi-savings").innerText = `$${annualCostSavings.toLocaleString()} / yr`;
  document.getElementById("twin-kpi-score").innerText = `+${scoreImprovement} Points`;
  
  // Bind timelines
  const saved30d = Math.round((emissions.total * 0.40 / 12));
  const saved6mo = Math.round((emissions.total * 0.40 / 2));
  const saved1yr = Math.round(emissions.total * 0.40);
  
  document.getElementById("timeline-30d-text").innerText = `Save ${saved30d.toLocaleString()} kg of CO₂e`;
  document.getElementById("timeline-6mo-text").innerText = `Save ${saved6mo.toLocaleString()} kg of CO₂e`;
  document.getElementById("timeline-1yr-text").innerText = `Save ${saved1yr.toLocaleString()} kg of CO₂e`;
  
  // Generate emotional AI transformation narrative
  const countryName = userProfile.country === "IN" ? "India" : (userProfile.country === "US" ? "United States" : (userProfile.country === "DE" ? "Germany" : (userProfile.country === "UK" ? "the United Kingdom" : (userProfile.country === "FR" ? "France" : "Brazil"))));
  const job = userProfile.occupation || "Professional";
  
  const narrative = `
    "As a <strong>${job}</strong> living in <strong>${countryName}</strong>, your footprint shapes the physical world in ways that often feel invisible. 
    Right now, your Emissions Twin emits <strong>${currentTonnes.toFixed(2)} tonnes</strong> of CO₂ annually, which forces the planet to absorb that weight or heat up. 
    By breathing life into your Steward Twin, you stand to save <strong>${saved1yr.toLocaleString()} kg of CO₂e</strong> and <strong>$${annualCostSavings.toLocaleString()}</strong> every single year. 
    This shift is not about sacrifice—it is a conscious upgrade to a modern, high-efficiency lifestyle that proves local action scales to solve global challenges."
  `;
  document.getElementById("twin-narrative-text").innerHTML = narrative;
}

function renderPredictionsChart(emissions) {
  const ctx = document.getElementById("chart-predictions").getContext("2d");
  
  const labels = ['Current', '1 Month', '6 Months', '1 Year'];
  const baseTonne = emissions.total / 1000;
  
  // Scenario A: Business as usual (creeps slightly +2% due to growth/habits)
  const bauData = [
    baseTonne,
    baseTonne * (1 + (0.02 / 12)),
    baseTonne * (1 + (0.02 / 2)),
    baseTonne * 1.02
  ];
  
  // Scenario B: Guidelines followed (assumes 40% target reduction achieved over 1 year)
  // Let's assume progress is linear: 1mo = -5%, 6mo = -25%, 1yr = -40%
  const reducedData = [
    baseTonne,
    baseTonne * 0.95,
    baseTonne * 0.75,
    baseTonne * 0.60
  ];
  
  const chartData = {
    labels: labels,
    datasets: [
      {
        label: 'Business-As-Usual',
        data: bauData,
        borderColor: '#EF4444',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        tension: 0.2,
        fill: true
      },
      {
        label: 'If Recommendations Followed',
        data: reducedData,
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.2,
        fill: true
      }
    ]
  };
  
  if (predictionChart) {
    predictionChart.data = chartData;
    predictionChart.update();
  } else {
    predictionChart = new Chart(ctx, {
      type: 'line',
      data: chartData,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            title: { display: true, text: 'Tonnes CO2e / Year', color: '#9CA3AF' },
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#9CA3AF' }
          },
          x: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#9CA3AF' }
          }
        },
        plugins: {
          legend: {
            labels: { color: '#F3F4F6' }
          }
        }
      }
    });
  }
  
  // Future numbers cards
  document.getElementById("val-pred-normal-1yr").innerText = bauData[3].toFixed(2) + " Tonnes";
  
  const reduced1Yr = reducedData[3];
  document.getElementById("val-pred-reduced-1yr").innerText = reduced1Yr.toFixed(2) + " Tonnes";
  
  const savingsPct = ((bauData[3] - reduced1Yr) / bauData[3] * 100).toFixed(1);
  document.getElementById("val-pred-savings-pct-1yr").innerText = `${savingsPct}% Reduction Achieved`;
}


// --- ADVANCED MODE: 5-EXPERT PANEL ---
const expertDetails = {
  scientist: { name: "Dr. Eleanor Vance", role: "Climate Scientist", avatar: "🔬", color: "#3B82F6" },
  analyst: { name: "Marcus Chen", role: "Data Analyst", avatar: "📊", color: "#EC4899" },
  psychologist: { name: "Dr. Sophia Rossi", role: "Behavioral Psychologist", avatar: "🧠", color: "#8B5CF6" },
  coach: { name: "Clara Delgado", role: "Sustainability Coach", avatar: "🌿", color: "#10B981" },
  futurist: { name: "Dr. Arthur Pendelton", role: "Future Predictor", avatar: "🔮", color: "#F59E0B" }
};

let expertComments = {};

function compileExpertComments(emissions) {
  const tonnes = (emissions.total / 1000).toFixed(2);
  const countryName = userProfile.country === "IN" ? "India" : (userProfile.country === "US" ? "United States" : (userProfile.country === "DE" ? "Germany" : (userProfile.country === "UK" ? "the United Kingdom" : (userProfile.country === "FR" ? "France" : "Brazil"))));
  const gridFactor = countryGridFactors[userProfile.country] || 0.38;
  const transportMode = userProfile.transportType === 'petrol-car' ? 'petrol vehicle solo driving' : (userProfile.transportType === 'electric-car' ? 'electric car commuting' : (userProfile.transportType === 'transit' ? 'public rail/bus transit' : 'cycling or walking'));
  const dietName = userProfile.diet === 'heavy-meat' ? 'meat-heavy' : (userProfile.diet === 'average-meat' ? 'average meat-eating' : (userProfile.diet === 'flexitarian' ? 'flexitarian' : 'plant-based'));

  expertComments = {
    scientist: `
      <strong>Observation:</strong> Your current lifestyle in ${countryName} generates ${tonnes} tonnes of Scope 1 & 2 carbon emissions annually, which exceeds the IPCC 1.5°C warming cap (2.0 tonnes) by ${Math.max(0, (tonnes - 2.0)).toFixed(1)} tonnes.<br>
      <strong>Reason:</strong> Solo commuting via ${transportMode} for ${userProfile.transportKm} km daily combined with ${userProfile.flightsShort + userProfile.flightsLong} flights/year leads to heavy combustion footprints.<br>
      <strong>Recommendation:</strong> Restructure long commutes and flights to target a 40% threshold reduction within 12 months.
    `,
    
    analyst: `
      <strong>Observation:</strong> Electricity and utility draw represent a significant proportion of your footprint, specifically ${emissions.electricity.toLocaleString()} kg of CO₂ from your monthly draw of ${userProfile.electricity} kWh.<br>
      <strong>Reason:</strong> Your grid carbon intensity factor is ${gridFactor} kg/kWh, meaning standard utility contracts heavily amplify the emissions per household member.<br>
      <strong>Recommendation:</strong> Immediately sign up for a certified 100% green tariff utility plan to eliminate 90% of electricity footprint.
    `,
    
    psychologist: `
      <strong>Observation:</strong> Shifting to a ${dietName} diet or replacing your ${userProfile.transportKm} km daily transport routines represents high cognitive habit friction.<br>
      <strong>Reason:</strong> Sudden lifestyle shifts fail due to ego depletion. For example, demanding a transition from driving to cycling causes high drop-out rates.<br>
      <strong>Recommendation:</strong> Focus on low-friction micro-habits first, like committing to Meatless Mondays and full-load cold laundry washes.
    `,
    
    coach: `
      <strong>Observation:</strong> Your shopping profile of ${userProfile.shopping} purchases and ${userProfile.deliveries} online shipments per month generates a heavy supply-chain transport draw.<br>
      <strong>Reason:</strong> Home delivery items trigger individual delivery van dispatches, multiplying retail packaging and carbon intensity.<br>
      <strong>Recommendation:</strong> Adopt a "one-in, one-out" retail rule, batch online shipments, and compost organic food waste.
    `,
    
    futurist: `
      <strong>Observation:</strong> Under a Business-As-Usual pathway, standard habit drift will push your annual emissions from ${tonnes} to ${(tonnes * 1.02).toFixed(2)} tonnes in 12 months.<br>
      <strong>Reason:</strong> Atmospheric warming models scale this baseline up to a 3.2°C temperature delta when multiplied by 1 million typical households.<br>
      <strong>Recommendation:</strong> Adopt the Expert consensus plan to bend this curve down to a stable 1.5°C planetary threshold.
    `
  };
}

function runExpertAnalysis() {
  const emissions = calculateEmissions();
  compileExpertComments(emissions);
  
  // Hide setup, show chat and sidebar
  document.getElementById("expert-start-panel").style.display = "none";
  document.getElementById("expert-chat-card").style.display = "block";
  document.getElementById("expert-sidebar-card").style.display = "block";
  
  // Load initial statements in previews
  document.getElementById("statement-scientist-preview").innerText = expertComments.scientist;
  document.getElementById("statement-analyst-preview").innerText = expertComments.analyst;
  document.getElementById("statement-psychologist-preview").innerText = expertComments.psychologist;
  document.getElementById("statement-coach-preview").innerText = expertComments.coach;
  document.getElementById("statement-futurist-preview").innerText = expertComments.futurist;
  
  // Start chat discussion simulation
  simulatePanelDiscussion(emissions);
}

function showExpertStatement(expertKey) {
  const comment = expertComments[expertKey];
  const details = expertDetails[expertKey];
  
  showNotification(details.name, comment, "info");
}

function simulatePanelDiscussion(emissions) {
  const box = document.getElementById("expert-discussion-box");
  box.innerHTML = "";
  
  const status = document.getElementById("expert-chat-status");
  status.innerText = "Experts assembling...";
  
  compileExpertComments(emissions);
  
  const dialogue = [
    { key: "scientist", text: `Hello colleagues. I have analyzed the user's Scope 1 & 2 emissions:<br><br>${expertComments.scientist}` },
    { key: "analyst", text: `Thanks Eleanor. Let's look at the electrical utility dataset:<br><br>${expertComments.analyst}` },
    { key: "psychologist", text: `Yes Marcus. Let's also consider user habits from a behavioral standpoint:<br><br>${expertComments.psychologist}` },
    { key: "coach", text: `Great insights Sophia. Actionable daily choices build sustainable momentum. In terms of shopping and waste logistics:<br><br>${expertComments.coach}` },
    { key: "futurist", text: `And looking forward, our predictive delta pathways outline the stakes clearly:<br><br>${expertComments.futurist}` },
    { key: "scientist", text: `Excellent work team. Let's align on a unified consensus. We recommend switching to a Renewable Grid contract, commuting via transit or EV, and scheduling plant-forward meals.` }
  ];
  
  let index = 0;
  
  function postNextMessage() {
    if (index >= dialogue.length) {
      status.innerText = "Discussion finished.";
      // Show unified recommendations card
      document.getElementById("expert-unified-card").style.display = "block";
      
      const categories = [
        { name: "Transportation", val: emissions.transport },
        { name: "Electricity Utility", val: emissions.electricity },
        { name: "Water Usage", val: emissions.water },
        { name: "Food & Diet", val: emissions.food },
        { name: "Shopping & Retail", val: emissions.shopping },
        { name: "Waste Disposal", val: emissions.waste }
      ];
      categories.sort((a, b) => b.val - a.val);
      const topCat = categories[0].name;
      
      const consensusText = `
        <strong>Panel Consensus Recommendation:</strong><br>
        1. <strong>Primary Mitigation Area (${topCat})</strong>: Address your largest emission source by scaling back high-intensity usage or switching to green alternatives.<br>
        2. <strong>Energy Decarbonization (90% cut)</strong>: Switch your home grid contract to a Green Renewable tariff. Easy switch, massive savings.<br>
        3. <strong>Behavioral Momentum (Habit Swap)</strong>: Focus on low-friction micro-habits like Meatless Mondays and full-load cold laundry washes to build motivation.
      `;
      document.getElementById("expert-unified-text").innerHTML = consensusText;
      document.getElementById("rep-expert-consensus").innerHTML = consensusText;
      
      awardBadge("expert");
      saveState();
      return;
    }
    
    status.innerText = "Panel discussion in progress...";
    const msg = dialogue[index];
    const details = expertDetails[msg.key];
    
    const bubble = document.createElement("div");
    bubble.className = `expert-message ${index % 2 === 1 ? 'right' : ''}`;
    
    bubble.innerHTML = `
      <div class="expert-avatar-box ${msg.key}">${details.avatar}</div>
      <div class="expert-msg-content" style="border-color:${details.color}40;">
        <div class="expert-msg-header">
          <span class="expert-msg-name" style="color:${details.color};">${details.name}</span>
          <span class="expert-msg-role">${details.role}</span>
        </div>
        <div class="expert-msg-text">${msg.text}</div>
      </div>
    `;
    
    box.appendChild(bubble);
    box.scrollTop = box.scrollHeight; // Auto scroll
    
    index++;
    // Delay between typewriter dialogues
    setTimeout(postNextMessage, 3000);
  }
  
  // Start simulation
  setTimeout(postNextMessage, 1000);
}

// --- REPORT BINDER & PRINT EXPORTER ---
function syncToPrintReport(emissions, scores) {
  const repUserNameEl = document.getElementById("rep-user-name");
  if (repUserNameEl) {
    repUserNameEl.innerText = userProfile.name || "Green Explorer";
  }
  document.getElementById("rep-sustainability-score").innerText = scores.sustainability;
  document.getElementById("rep-total-emissions").innerText = (emissions.total / 1000).toFixed(2) + " Tonnes";
  document.getElementById("rep-risk-score").innerText = scores.risk;
  
  // Identify largest category
  const categories = [
    { name: "Transportation", val: emissions.transport },
    { name: "Electricity Utility", val: emissions.electricity },
    { name: "Water Usage", val: emissions.water },
    { name: "Food & Diet", val: emissions.food },
    { name: "Shopping & Retail", val: emissions.shopping },
    { name: "Waste Disposal", val: emissions.waste }
  ];
  categories.sort((a, b) => b.val - a.val);
  document.getElementById("rep-largest-category").innerText = categories[0].name;

  // Set summary values (Requirement 10 / Presentation Summary Report Card layout)
  const topSource = categories[0].name;
  
  let bestOpportunity = "Reduce hot water shower usage";
  let firstAction = "Reduce shower length by 3 minutes";
  
  if (!userProfile.greenTariff) {
    bestOpportunity = "Switch to 100% Green Energy Tariff";
    firstAction = "Select a certified 100% green energy contract";
  } else if (userProfile.transportType === 'petrol-car' || userProfile.transportType === 'motorcycle') {
    bestOpportunity = "Reduce Petrol Commute Footprint";
    firstAction = "Substitute 2 solo driving days with metro transit";
  } else if (userProfile.diet === 'heavy-meat' || userProfile.diet === 'average-meat') {
    bestOpportunity = "Adopt a Plant-Forward Diet";
    firstAction = "Exchange beef and dairy for plant-based lunch alternatives";
  }
  
  document.getElementById("rep-summary-current").innerText = `${(emissions.total / 1000).toFixed(2)} Tonnes (${Math.round(emissions.total / 22)} trees to absorb)`;
  document.getElementById("rep-summary-potential").innerText = `${((emissions.total * 0.60) / 1000).toFixed(2)} Tonnes (40% Cut)`;
  document.getElementById("rep-summary-top-source").innerText = topSource;
  document.getElementById("rep-summary-opportunity").innerText = bestOpportunity;
  document.getElementById("rep-summary-first-action").innerText = firstAction;
  document.getElementById("rep-summary-reduction").innerText = `${Math.round(emissions.total * 0.40).toLocaleString()} kg CO₂e Saved / yr`;

  // Metadata
  document.getElementById("rep-demographics").innerText = `${userProfile.age} | ${userProfile.occupation} | ${userProfile.country}`;
  document.getElementById("rep-household").innerText = `${userProfile.householdSize} Person(s)`;
  
  let transportFriendly = "Petrol Commute";
  if (userProfile.transportType === 'electric-car') transportFriendly = "Electric Vehicle";
  if (userProfile.transportType === 'transit') transportFriendly = "Public Transit";
  if (userProfile.transportType === 'bicycle') transportFriendly = "Bicycle/Walking";
  document.getElementById("rep-commute").innerText = `${transportFriendly} (${userProfile.transportKm} km/day)`;
  document.getElementById("rep-tariff").innerText = userProfile.greenTariff ? "Yes (Renewable)" : "No (Standard Grid)";
  
  // Table Rows
  const repTbody = document.getElementById("rep-breakdown-rows");
  repTbody.innerHTML = "";
  categories.forEach(cat => {
    const pct = ((cat.val / emissions.total) * 100).toFixed(1);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td style="padding:8px; border:1px solid #E5E7EB;">${cat.name}</td>
      <td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">${cat.val.toLocaleString()} kg</td>
      <td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">${pct}%</td>
    `;
    repTbody.appendChild(tr);
  });

  // Root Causes
  const repCauses = document.getElementById("rep-root-causes");
  repCauses.innerHTML = "";
  // Check commmuting
  if (userProfile.transportType === "petrol-car") {
    repCauses.innerHTML += `<div><strong>• Commuting Driver</strong>: Petrol vehicle commuting emits high volumes. Recommend carpooling or light rail.</div>`;
  }
  if (!userProfile.greenTariff && userProfile.electricity > 200) {
    repCauses.innerHTML += `<div><strong>• Grid Intensity</strong>: Electricity grid reliance. Recommend switching to green tariffs.</div>`;
  }
  if (userProfile.diet === "heavy-meat") {
    repCauses.innerHTML += `<div><strong>• Agricultural Impact</strong>: Meat consumption emissions are heavy. Recommend meatless swaps.</div>`;
  }
  if (userProfile.waterShower > 10) {
    repCauses.innerHTML += `<div><strong>• Thermal Energy Draw</strong>: Long hot showers drive grid footprint. Reduce shower length to 5 mins.</div>`;
  }
  if (userProfile.shopping > 3) {
    repCauses.innerHTML += `<div><strong>• Supply Chain retail</strong>: Clothes purchases drive fast-fashion footprints. Recommend buying secondhand.</div>`;
  }
  if (repCauses.innerHTML === "") {
    repCauses.innerHTML = "<div>• Zero critical root causes diagnosed. Clean record!</div>";
  }

  // Simulator outcomes
  const repSim = document.getElementById("rep-simulator-rows");
  repSim.innerHTML = "";
  const bikeDays = parseInt(document.getElementById("sim-bike-days").value, 10);
  const hvac = parseInt(document.getElementById("sim-hvac-hours").value, 10);
  const veg = parseInt(document.getElementById("sim-veg-pct").value, 10);
  const appliances = parseInt(document.getElementById("sim-appliances-pct").value, 10);
  const ev = parseInt(document.getElementById("sim-ev-transition").value, 10);

  if (bikeDays > 0) repSim.innerHTML += `<tr><td style="padding:8px; border:1px solid #E5E7EB;">Bike Commute (${bikeDays} days/wk)</td><td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">Active</td><td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">Saved</td></tr>`;
  if (hvac > 0) repSim.innerHTML += `<tr><td style="padding:8px; border:1px solid #E5E7EB;">Reduce HVAC (${hvac} hrs/day)</td><td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">Active</td><td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">Saved</td></tr>`;
  if (veg > 0) repSim.innerHTML += `<tr><td style="padding:8px; border:1px solid #E5E7EB;">Diet swap (${veg}%)</td><td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">Active</td><td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">Saved</td></tr>`;
  if (appliances > 0) repSim.innerHTML += `<tr><td style="padding:8px; border:1px solid #E5E7EB;">Appliance Swap (${appliances}%)</td><td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">Active</td><td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">Saved</td></tr>`;
  if (ev === 1) repSim.innerHTML += `<tr><td style="padding:8px; border:1px solid #E5E7EB;">EV switch</td><td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">Active</td><td style="padding:8px; border:1px solid #E5E7EB; text-align:right;">Saved</td></tr>`;
  if (repSim.innerHTML === "") {
    repSim.innerHTML = `<tr><td colspan="3" style="padding:8px; border:1px solid #E5E7EB; text-align:center;">No simulator scenarios applied.</td></tr>`;
  }

  // Checklist items
  const repChecklist = document.getElementById("rep-checklist-items");
  repChecklist.innerHTML = "";
  plannerTasks.daily.slice(0, 2).forEach(tk => {
    repChecklist.innerHTML += `<li>[Daily] ${escapeHTML(tk.action)} (${tk.saving} kg CO2e saving)</li>`;
  });
  plannerTasks.weekly.slice(0, 2).forEach(tk => {
    repChecklist.innerHTML += `<li>[Weekly] ${escapeHTML(tk.action)} (${tk.saving} kg CO2e saving)</li>`;
  });

  // Gamification scores
  document.getElementById("rep-green-points").innerText = gameState.points;
  document.getElementById("rep-streak").innerText = gameState.streak + " Days";
}

let modalTriggerElement = null;

function showPrintPreviewOverlay() {
  modalTriggerElement = document.activeElement;
  
  // Populate modal body with copy of #final-report-print content
  const printSource = document.getElementById("final-report-print").innerHTML;
  const modalBody = document.getElementById("report-preview-modal-body");
  modalBody.innerHTML = printSource;
  
  // Show modal
  const modal = document.getElementById("report-preview-modal");
  modal.classList.add("open");
  
  const closeBtn = modal.querySelector(".modal-actions button") || modal.querySelector("button");
  if (closeBtn) {
    closeBtn.focus();
  }
  
  modal.addEventListener("keydown", trapModalFocus);
}

function closePrintPreviewOverlay() {
  const modal = document.getElementById("report-preview-modal");
  modal.classList.remove("open");
  modal.removeEventListener("keydown", trapModalFocus);
  
  if (modalTriggerElement && typeof modalTriggerElement.focus === "function") {
    modalTriggerElement.focus();
  }
}

function handleModalOverlayClick(e) {
  if (e.target.id === "report-preview-modal") {
    closePrintPreviewOverlay();
  }
}

function trapModalFocus(e) {
  const modal = document.getElementById("report-preview-modal");
  if (!modal) return;
  
  if (e.key === "Escape") {
    closePrintPreviewOverlay();
    return;
  }
  
  if (e.key === "Tab") {
    const focusableSelector = 'button, [href], input, select, textarea, [tabindex]:not([-1])';
    const focusables = Array.from(modal.querySelectorAll(focusableSelector));
    if (focusables.length === 0) return;
    
    const firstFocusable = focusables[0];
    const lastFocusable = focusables[focusables.length - 1];
    
    if (e.shiftKey) {
      if (document.activeElement === firstFocusable) {
        lastFocusable.focus();
        e.preventDefault();
      }
    } else {
      if (document.activeElement === lastFocusable) {
        firstFocusable.focus();
        e.preventDefault();
      }
    }
  }
}

// --- 3D PERSPECTIVE CARD TILT HANDLER ---
function init3DTiltEffects() {
  // Disabled to prevent layout shaking/jittering bug entirely.
  // Standard CSS transforms are used instead.
}

// --- 3D CANVAS GLOBE PROJECTOR ---
let globeAngleX = 0.3; 
let globeCanvas = null;
let globeCtx = null;

const countryCoords = {
  US: { lat: 37, lon: -95, name: "United States" },
  IN: { lat: 20, lon: 78, name: "India" },
  DE: { lat: 51, lon: 9, name: "Germany" },
  UK: { lat: 55, lon: -3, name: "United Kingdom" },
  FR: { lat: 46, lon: 2, name: "France" },
  BR: { lat: -14, lon: -51, name: "Brazil" }
};

let globeRotationAngle = 0;
let globeAnimationId = null;

function animate3DGlobe() {
  globeRotationAngle += 0.005; // Slow kinetic rotation speed
  draw3DGlobe();
  globeAnimationId = requestAnimationFrame(animate3DGlobe);
}

function init3DGlobe() {
  globeCanvas = document.getElementById("canvas-3d-globe");
  if (!globeCanvas) return;
  globeCtx = globeCanvas.getContext("2d");
  
  if (globeAnimationId) cancelAnimationFrame(globeAnimationId);
  animate3DGlobe();
}

function draw3DGlobe() {
  if (!globeCtx) return;
  
  const width = globeCanvas.width;
  const height = globeCanvas.height;
  const cx = width / 2;
  const cy = height / 2;
  const radius = 90;
  
  globeCtx.clearRect(0, 0, width, height);
  
  const currentCountry = userProfile.country || "US";
  const coords = countryCoords[currentCountry];
  
  // Center longitude on front projection + slow kinetic rotation
  let angleY = globeRotationAngle;
  if (coords) {
    angleY += - (coords.lon * Math.PI) / 180;
  }
  
  const score = currentSustainabilityScore || 50;
  const hue = Math.round(score * 1.4); 
  const atmosphereColor = `hsla(${hue}, 80%, 50%, 0.15)`;
  const atmosphereGlow = globeCtx.createRadialGradient(cx, cy, radius - 10, cx, cy, radius + 20);
  atmosphereGlow.addColorStop(0, `hsla(${hue}, 80%, 50%, 0.3)`);
  atmosphereGlow.addColorStop(0.5, atmosphereColor);
  atmosphereGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  
  globeCtx.beginPath();
  globeCtx.arc(cx, cy, radius + 15, 0, Math.PI * 2);
  globeCtx.fillStyle = atmosphereGlow;
  globeCtx.fill();
  
  globeCtx.beginPath();
  globeCtx.arc(cx, cy, radius, 0, Math.PI * 2);
  globeCtx.fillStyle = "#0c1426";
  globeCtx.strokeStyle = `hsla(${hue}, 80%, 50%, 0.3)`;
  globeCtx.lineWidth = 1;
  globeCtx.fill();
  globeCtx.stroke();
  
  const lats = [-60, -40, -20, 0, 20, 40, 60];
  lats.forEach(latVal => {
    const latRad = (latVal * Math.PI) / 180;
    const r_lat = radius * Math.cos(latRad);
    
    globeCtx.beginPath();
    for (let theta = 0; theta <= Math.PI * 2; theta += 0.1) {
      const x = cx + r_lat * Math.sin(theta + angleY);
      const z = r_lat * Math.cos(theta + angleY); 
      const y = cy + radius * Math.sin(latRad) * Math.cos(globeAngleX) - z * Math.sin(globeAngleX);
      const distToCenter = Math.sqrt((x-cx)*(x-cx) + (y-cy)*(y-cy));
      
      if (distToCenter <= radius) {
        if (theta === 0) globeCtx.moveTo(x, y);
        else globeCtx.lineTo(x, y);
      }
    }
    globeCtx.strokeStyle = "rgba(255,255,255,0.06)";
    globeCtx.lineWidth = 0.75;
    globeCtx.stroke();
  });
  
  const lons = [0, 45, 90, 135, 180, 225, 270, 315];
  lons.forEach(lonVal => {
    const lonRad = (lonVal * Math.PI) / 180;
    globeCtx.beginPath();
    for (let latVal = -90; latVal <= 90; latVal += 5) {
      const latRad = (latVal * Math.PI) / 180;
      
      const x = cx + radius * Math.cos(latRad) * Math.sin(lonRad + angleY);
      const z = radius * Math.cos(latRad) * Math.cos(lonRad + angleY);
      const y = cy + radius * Math.sin(latRad) * Math.cos(globeAngleX) - z * Math.sin(globeAngleX);
      
      const distToCenter = Math.sqrt((x-cx)*(x-cx) + (y-cy)*(y-cy));
      if (distToCenter <= radius) {
        if (latVal === -90) globeCtx.moveTo(x, y);
        else globeCtx.lineTo(x, y);
      }
    }
    globeCtx.strokeStyle = "rgba(255,255,255,0.06)";
    globeCtx.lineWidth = 0.75;
    globeCtx.stroke();
  });
  
  if (coords) {
    const latRad = (coords.lat * Math.PI) / 180;
    const lonRad = (coords.lon * Math.PI) / 180;
    
    const x = cx + radius * Math.cos(latRad) * Math.sin(lonRad + angleY);
    const z = radius * Math.cos(latRad) * Math.cos(lonRad + angleY);
    const y = cy + radius * Math.sin(latRad) * Math.cos(globeAngleX) - z * Math.sin(globeAngleX);
    
    if (z > 0) {
      const pulseRadius = 8;
      
      globeCtx.beginPath();
      globeCtx.arc(x, y, pulseRadius, 0, Math.PI * 2);
      globeCtx.fillStyle = `rgba(${hue > 70 ? '16, 185, 129' : '239, 68, 68'}, 0.25)`;
      globeCtx.fill();
      globeCtx.strokeStyle = `rgb(${hue > 70 ? '16, 185, 129' : '239, 68, 68'})`;
      globeCtx.lineWidth = 1.5;
      globeCtx.stroke();
      
      globeCtx.beginPath();
      globeCtx.arc(x, y, 4, 0, Math.PI * 2);
      globeCtx.fillStyle = "#ffffff";
      globeCtx.fill();
    }
  }
}

// --- SMART GRID FORECAST SYSTEM ---
function updateGridForecast() {
  const currentCountry = userProfile.country || "US";
  const aqiVal = document.getElementById("val-forecast-aqi");
  const aqiBar = document.getElementById("val-forecast-aqi-bar");
  const solarVal = document.getElementById("val-forecast-solar");
  const solarBar = document.getElementById("val-forecast-solar-bar");
  const advisory = document.getElementById("val-forecast-advisory");
  
  if (!aqiVal || !solarVal) return;
  
  let aqi = 15;
  let solar = 4.5;
  let greenHour = "1 PM - 3 PM";
  let desc = "";
  
  switch(currentCountry) {
    case "IN":
      aqi = 145; 
      solar = 8.5; 
      greenHour = "11 AM - 2 PM";
      desc = "Coal energy generation is high. Solar peaks at noon: run laundry appliances between 11 AM and 2 PM to offset carbon draw.";
      break;
    case "US":
      aqi = 45;
      solar = 6.2;
      greenHour = "1 PM - 3 PM";
      desc = "Grid load peaks in evenings. Shift laundry washer usage to afternoon hours (1 PM - 3 PM) to draw clean solar fuel.";
      break;
    case "DE":
      aqi = 28;
      solar = 3.8;
      greenHour = "10 AM - 12 PM";
      desc = "Renewable wind dominates mornings. Best scheduling window is late morning (10 AM - 12 PM) before industrial peaks.";
      break;
    case "UK":
      aqi = 22;
      solar = 3.1;
      greenHour = "2 AM - 5 AM";
      desc = "Wind generation spikes at night. Charge devices, EVs, or run delay-washers overnight (2 AM - 5 AM) to draw from clean grid reserves.";
      break;
    case "FR":
      aqi = 12; 
      solar = 5.2;
      greenHour = "Anytime (Clean nuclear base)";
      desc = "French nuclear base grid carbon is extremely stable. Focus instead on physical hot water reductions to conserve heat energy.";
      break;
    case "BR":
      aqi = 35;
      solar = 7.1;
      greenHour = "1 PM - 4 PM";
      desc = "Hydro generation peaks offset local carbon. Running laundry during midday solar peak (1 PM - 4 PM) yields the absolute greenest footprint.";
      break;
  }
  
  aqiVal.innerText = aqi > 100 ? `Unhealthy (${aqi} AQI)` : (aqi > 40 ? `Moderate (${aqi} AQI)` : `Good (${aqi} AQI)`);
  aqiVal.style.color = aqi > 100 ? "var(--color-danger)" : (aqi > 40 ? "var(--color-warning)" : "var(--color-primary)");
  aqiBar.style.width = `${Math.min(100, (aqi/150)*100)}%`;
  aqiBar.style.background = aqi > 100 ? "var(--color-danger)" : (aqi > 40 ? "var(--color-warning)" : "var(--color-primary)");
  
  solarVal.innerText = `${solar.toFixed(1)} kWh/m² (${solar > 6 ? 'High' : (solar > 4 ? 'Moderate' : 'Low')})`;
  solarBar.style.width = `${(solar/10)*100}%`;
  
  advisory.innerHTML = `<strong>Schedule Advice:</strong> Grid carbon intensity is lowest. Run laundry and heavy grid devices during <strong>${greenHour}</strong>. ${desc}`;
}

// --- CARBON OFFSET MARKETPLACE ---
function initOffsetMarket() {
  if (userProfile.offsetsPurchased === undefined) {
    userProfile.offsetsPurchased = 0;
  }
  updateOffsetDisplays();
}

function buyOffset(projectType, kgAmount, costPoints) {
  if (gameState.points < costPoints) {
    showNotification("⚠️ Insufficient Points", `You need ${costPoints} Green Points to purchase this offset. Complete checklist tasks or daily check-ins to earn points!`, "warning");
    return;
  }
  
  gameState.points -= costPoints;
  userProfile.offsetsPurchased += kgAmount;
  
  awardXP(Math.round(costPoints * 0.5), `Redeemed Offset Project: ${projectType.toUpperCase()}`);
  
  saveState();
  updateXPWidget();
  updateOffsetDisplays();
  recalculateAll();
  
  showNotification("🌲 Offset Successful!", `Redeemed ${kgAmount.toLocaleString()} kg carbon offset. Your Net Carbon footprint has decreased!`, "success");
}

function updateOffsetDisplays() {
  const totalOffsetKg = userProfile.offsetsPurchased || 0;
  
  const marketOffsetsEl = document.getElementById("market-total-offsets");
  if (!marketOffsetsEl) return;
  
  marketOffsetsEl.innerText = `${totalOffsetKg.toLocaleString()} kg`;
  document.getElementById("market-points-display").innerText = `${gameState.points} GP`;
  
  const emissions = calculateEmissions();
  const netFootprintTotal = Math.max(0, emissions.total - totalOffsetKg);
  document.getElementById("market-net-footprint").innerText = (netFootprintTotal / 1000).toFixed(2);
  
  const neutralityPct = Math.min(100, Math.round((totalOffsetKg / emissions.total) * 100));
  document.getElementById("market-neutrality-bar").style.width = `${neutralityPct}%`;
}

// --- LEADERBOARD ENGINE ---
const competitorsPresets = [
  { name: "GreenGardener", level: 5, xp: 4250, badge: "Eco Warrior 👑" },
  { name: "SolarSarah", level: 4, xp: 3400, badge: "Energy Ninja ⚡" },
  { name: "WindyWendy", level: 3, xp: 2850, badge: "Transit Champ 🚴" },
  { name: "RecyclingRico", level: 2, xp: 1950, badge: "Zero Waste Hero ♻️" },
  { name: "LeafyLuke", level: 1, xp: 850, badge: "Plant Powered 🥦" }
];

function updateLeaderboard() {
  const tbody = document.getElementById("leaderboard-table-body");
  if (!tbody) return;
  tbody.innerHTML = "";
  
  const currentLvl = getLevel(gameState.xp);
  const currentXP = gameState.xp;
  
  const list = [...competitorsPresets, {
    name: "You (EcoCoach User)",
    level: currentLvl,
    xp: currentXP,
    badge: getActiveBadgeName(currentLvl),
    isUser: true
  }];
  
  list.sort((a, b) => b.xp - a.xp);
  
  list.forEach((player, index) => {
    const rank = index + 1;
    let badgeClass = "other";
    if (rank === 1) badgeClass = "gold";
    else if (rank === 2) badgeClass = "silver";
    else if (rank === 3) badgeClass = "bronze";
    
    const row = document.createElement("tr");
    if (player.isUser) {
      row.className = "active-user";
    }
    row.innerHTML = `
      <td><span class="rank-badge ${badgeClass}">${rank}</span></td>
      <td><strong>${escapeHTML(player.name)}</strong></td>
      <td>Level ${player.level}</td>
      <td>${player.xp.toLocaleString()} XP</td>
      <td>${escapeHTML(player.badge)}</td>
    `;
    tbody.appendChild(row);
  });
}

function getActiveBadgeName(lvl) {
  if (lvl >= 5) return "Net Zero Hero 👑";
  if (lvl >= 4) return "Eco Warrior 🛡️";
  if (lvl >= 3) return "Carbon Reducer 🍃";
  if (lvl >= 2) return "Green Explorer 🚴";
  return "Eco Beginner 🌱";
}

let chatbotTaskRegistry = {};
let chatbotTaskCounter = 0;

function addChatTaskFromRegistry(taskId) {
  const data = chatbotTaskRegistry[taskId];
  if (data) {
    addChatTaskToPlanner(data);
  }
}

// --- COLLAPSIBLE ECOCOACH CHATBOT ---
function toggleChatDrawer() {
  const drawer = document.getElementById("ai-chat-drawer");
  drawer.classList.toggle("open");
}

function sendPresetQuery(queryText) {
  const chatContainer = document.getElementById("chat-messages-container");
  
  const userMsg = document.createElement("div");
  userMsg.className = "chat-message user";
  userMsg.innerHTML = `<div class="chat-bubble">${escapeHTML(queryText)}</div>`;
  chatContainer.appendChild(userMsg);
  
  chatContainer.scrollTop = chatContainer.scrollHeight;
  
  simulateCoachResponse(queryText);
}

function handleChatSubmit(e) {
  if (e.key === "Enter") {
    submitUserChat();
  }
}

function submitUserChat() {
  const input = document.getElementById("chat-user-input");
  const val = input.value.trim();
  if (!val) return;
  
  input.value = "";
  
  const chatContainer = document.getElementById("chat-messages-container");
  const userMsg = document.createElement("div");
  userMsg.className = "chat-message user";
  userMsg.innerHTML = `<div class="chat-bubble">${escapeHTML(val)}</div>`;
  chatContainer.appendChild(userMsg);
  
  chatContainer.scrollTop = chatContainer.scrollHeight;
  
  simulateCoachResponse(val);
}

function simulateCoachResponse(query) {
  const chatContainer = document.getElementById("chat-messages-container");
  
  const typingBubble = document.createElement("div");
  typingBubble.className = "chat-message coach typing-msg";
  typingBubble.innerHTML = `<div class="chat-bubble">Typing...</div>`;
  chatContainer.appendChild(typingBubble);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  
  let response = "I've analyzed your question. As your EcoCoach, I suggest making gradual swaps. Let's start with Meatless Mondays or shifting laundry washing to midday peak hours.";
  let addPlannerButton = false;
  let plannerTaskData = null;
  
  const qLower = query.toLowerCase();
  
  if (qLower.includes("transport") || qLower.includes("commute") || qLower.includes("bike")) {
    response = "Transportation counts for a major part of carbon draw. If you drive a petrol car, try mapping one day a week for transit or biking. Let me add 'Work from home or transit commute once this week' to your Planner checklist.";
    addPlannerButton = true;
    plannerTaskData = { tab: "weekly", task: { id: "chat_w1", action: "Opt for public transit or work WFH 1 day", time: "30 mins", saving: 8.5, difficulty: "Medium", completed: false } };
  } else if (qLower.includes("shower") || qLower.includes("heating") || qLower.includes("water")) {
    response = "Heating water is energy-intensive. Shaving 2 minutes off daily showers reduces electricity draw by ~1.2 kg CO2e. Would you like me to add 'Keep daily showers below 5 minutes' to your Daily Schedule?";
    addPlannerButton = true;
    plannerTaskData = { tab: "daily", task: { id: "chat_d1", action: "Set bathroom timer to keep shower under 5 minutes", time: "2 mins", saving: 1.5, difficulty: "Easy", completed: false } };
  } else if (qLower.includes("grid") || qLower.includes("intensity") || qLower.includes("electricity")) {
    const currentCountry = userProfile.country || "US";
    response = `Since you live in the ${currentCountry} region, your power grid intensity is ~${countryGridFactors[currentCountry] || 0.38} kg/kWh. To lower carbon emissions, schedule high-load machines like laundry washers during clean energy peaks (midday solar).`;
  }
  
  setTimeout(() => {
    typingBubble.remove();
    
    const coachMsg = document.createElement("div");
    coachMsg.className = "chat-message coach";
    
    let htmlContent = `<div class="chat-bubble">${response}`;
    if (addPlannerButton && plannerTaskData) {
      chatbotTaskCounter++;
      const registryId = `cb_task_${chatbotTaskCounter}`;
      chatbotTaskRegistry[registryId] = plannerTaskData;
      htmlContent += `<br><button class="btn btn-primary" onclick="addChatTaskFromRegistry('${registryId}')" style="margin-top:0.75rem; font-size:0.75rem; padding:0.35rem 0.65rem;">Add Action to Planner</button>`;
    }
    htmlContent += `</div>`;
    
    coachMsg.innerHTML = htmlContent;
    chatContainer.appendChild(coachMsg);
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }, 1200);
}

function addChatTaskToPlanner(data) {
  const tab = data.tab;
  const task = data.task;
  
  if (plannerTasks[tab].some(t => t.id === task.id)) {
    showNotification("⚠️ Already Added", "This action is already present in your Action Planner.", "warning");
    return;
  }
  
  plannerTasks[tab].push(task);
  renderPlannerTasks();
  showNotification("🚀 Task Added", `"${task.action}" successfully appended to your ${tab} Planner schedule!`, "success");
  
  awardXP(50, "Added Action from AI Coach advice");
}

function printReportFromModal() {
  window.print();
}

// --- AUTHENTICATION ENGINE ---
let activeAuthMode = "login";

function initGoogleSignIn() {
  if (GOOGLE_CLIENT_ID) {
    if (typeof google !== 'undefined') {
      try {
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleCredentialResponse,
          auto_select: false
        });
        
        const container = document.getElementById("google-signin-btn-container");
        if (container) {
          container.innerHTML = "";
          google.accounts.id.renderButton(
            container,
            { theme: "outline", size: "large", width: "100%", shape: "rectangular" }
          );
        }
      } catch (err) {
        console.error("Error initializing Google Identity Services SDK:", err);
      }
    } else {
      setTimeout(initGoogleSignIn, 1000);
    }
  }
}

function decodeJwt(token) {
  const base64Url = token.split('.')[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
  }).join(''));
  return JSON.parse(jsonPayload);
}

function handleCredentialResponse(response) {
  const idToken = response.credential;
  try {
    const payload = decodeJwt(idToken);
    const name = payload.name || payload.given_name || "Google User";
    const email = payload.email;
    const picture = payload.picture || "";
    
    userProfile.name = name;
    if (picture) {
      userProfile.avatarUrl = picture;
    }
    localStorage.setItem("ecocoach_profile", JSON.stringify(userProfile));
    localStorage.setItem("ecocoach_session", JSON.stringify({ email, name, picture, provider: "google" }));
    
    showNotification("🌱 Google Authentication Successful", `Welcome ${name}!`, "success");
    
    checkActiveSession();
    recalculateAll();
  } catch (e) {
    console.error("Failed to parse Google credentials ID token:", e);
    showNotification("⚠️ Auth Error", "Google login signature parsing failed.", "warning");
  }
}

function switchAuthTab(mode) {
  activeAuthMode = mode;
  const loginTab = document.getElementById("auth-tab-login");
  const signupTab = document.getElementById("auth-tab-signup");
  const nameGroup = document.getElementById("auth-name-group");
  const submitBtn = document.getElementById("btn-auth-submit");
  
  if (mode === "login") {
    loginTab.classList.add("active");
    signupTab.classList.remove("active");
    nameGroup.style.display = "none";
    document.getElementById("auth-name").required = false;
    submitBtn.innerText = "Access Climate Dashboard";
  } else {
    loginTab.classList.remove("active");
    signupTab.classList.add("active");
    nameGroup.style.display = "block";
    document.getElementById("auth-name").required = true;
    submitBtn.innerText = "Create Account & Launch";
  }
}

async function hashPassword(password) {
  const msgUint8 = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  
  const emailInput = document.getElementById("auth-email");
  const passwordInput = document.getElementById("auth-password");
  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;
  
  if (activeAuthMode === "signup") {
    const nameInput = document.getElementById("auth-name");
    const name = nameInput.value.trim();
    
    if (!name || !email || !password) {
      showNotification("⚠️ Incomplete Fields", "Please populate all fields.", "warning");
      return;
    }
    
    // Check if user already exists
    const users = JSON.parse(localStorage.getItem("ecocoach_users") || "{}");
    if (users[email]) {
      showNotification("⚠️ User Exists", "This email address is already registered.", "warning");
      return;
    }
    
    const hash = await hashPassword(password);
    users[email] = {
      name: name,
      email: email,
      passwordHash: hash
    };
    
    localStorage.setItem("ecocoach_users", JSON.stringify(users));
    
    // Set active profile and session
    userProfile.name = name;
    localStorage.setItem("ecocoach_profile", JSON.stringify(userProfile));
    localStorage.setItem("ecocoach_session", JSON.stringify({ email, name }));
    
    showNotification("🌱 Signup Successful", `Welcome ${name}! Setup complete.`, "success");
    
    checkActiveSession();
    recalculateAll();
  } else {
    if (!email || !password) {
      showNotification("⚠️ Incomplete Fields", "Please populate all fields.", "warning");
      return;
    }
    
    const users = JSON.parse(localStorage.getItem("ecocoach_users") || "{}");
    const user = users[email];
    
    if (!user) {
      showNotification("⚠️ Access Denied", "No account registered with this email.", "warning");
      return;
    }
    
    const hash = await hashPassword(password);
    if (user.passwordHash !== hash) {
      showNotification("⚠️ Access Denied", "Incorrect password credential.", "warning");
      return;
    }
    
    // Log user in
    userProfile.name = user.name;
    localStorage.setItem("ecocoach_profile", JSON.stringify(userProfile));
    localStorage.setItem("ecocoach_session", JSON.stringify({ email: user.email, name: user.name }));
    
    showNotification("✨ Welcome Back!", `Logged in as ${user.name}.`, "success");
    
    checkActiveSession();
    recalculateAll();
  }
  
  // Clear inputs
  emailInput.value = "";
  passwordInput.value = "";
  const nameInput = document.getElementById("auth-name");
  if (nameInput) nameInput.value = "";
}

function triggerGoogleSignIn() {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay show";
  overlay.style.zIndex = "20000";
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
  
  overlay.innerHTML = `
    <div class="modal-container glass-card" style="max-width:380px; padding:2rem; text-align:center; transform:none !important; box-shadow:0 30px 60px rgba(0,0,0,0.7) !important;">
      <div style="margin-bottom:1.5rem;">
        <svg viewBox="0 0 24 24" style="width:36px; height:36px; margin:0 auto 0.5rem;"><path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.44c-.28 1.47-1.11 2.71-2.36 3.55l3.66 2.84c2.14-1.97 3.38-4.87 3.38-8.54z"/><path fill="#34A853" d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.66-2.84c-1.01.68-2.31 1.09-4.3 1.09-3.3 0-5.8-1.75-6.7-4.45L1.45 16.9C3.39 20.75 7.35 23 12 23z"/><path fill="#FBBC05" d="M5.3 14.99c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29L1.45 7.42C.53 9.25 0 11.28 0 13.43s.53 4.18 1.45 6.01l3.85-3.02z"/><path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.59 14.97 1 12 1 7.35 1 3.39 3.65 1.45 7.5l3.85 2.99c.9-2.7 3.4-4.45 6.7-4.45z"/></svg>
        <h3 style="font-family:var(--font-display); font-weight:800; font-size:1.2rem; color:#fff;">Sign in with Google</h3>
        <p style="font-size:0.75rem; color:var(--text-secondary); margin-top:0.25rem;">Choose an account to continue to EcoCoach AI</p>
      </div>
      
      <div style="display:flex; flex-direction:column; gap:0.75rem; text-align:left;">
        <div class="persona-card" style="display:flex; align-items:center; gap:0.75rem; padding:0.75rem; border-color:var(--border-light); cursor:pointer;" onclick="executeGoogleMockLogin('Balamurugan', 'balamurugan@ecocoach.ai')">
          <div class="sidebar-avatar" style="background:#10B981; color:#fff; width:30px; height:30px; font-size:0.8rem; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:bold;">B</div>
          <div>
            <div style="font-size:0.85rem; font-weight:600; color:#fff;">Balamurugan</div>
            <div style="font-size:0.7rem; color:var(--text-secondary);">balamurugan@ecocoach.ai</div>
          </div>
        </div>
        
        <div class="persona-card" style="display:flex; align-items:center; gap:0.75rem; padding:0.75rem; border-color:var(--border-light); cursor:pointer;" onclick="executeGoogleMockLogin('Eco Champion', 'champion@gmail.com')">
          <div class="sidebar-avatar" style="background:#8B5CF6; color:#fff; width:30px; height:30px; font-size:0.8rem; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:bold;">EC</div>
          <div>
            <div style="font-size:0.85rem; font-weight:600; color:#fff;">Eco Champion</div>
            <div style="font-size:0.7rem; color:var(--text-secondary);">champion@gmail.com</div>
          </div>
        </div>
      </div>
      
      <button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()" style="margin-top:1.5rem; width:100%; font-size:0.8rem; justify-content:center;">Cancel</button>
    </div>
  `;
  document.body.appendChild(overlay);
}

function executeGoogleMockLogin(name, email) {
  userProfile.name = name;
  localStorage.setItem("ecocoach_profile", JSON.stringify(userProfile));
  localStorage.setItem("ecocoach_session", JSON.stringify({ email, name, provider: "google" }));
  
  const overlays = document.querySelectorAll(".modal-overlay");
  overlays.forEach(o => { if (o.style.zIndex === "20000" || o.innerHTML.includes("executeGoogleMockLogin")) o.remove(); });
  
  showNotification("🌱 Google Authentication Successful", `Logged in as ${name}.`, "success");
  
  checkActiveSession();
  recalculateAll();
}

function logout() {
  if (confirm("Are you sure you want to log out of your session?")) {
    localStorage.removeItem("ecocoach_session");
    showNotification("🔓 Logged Out", "Your session has been terminated safely.", "info");
    checkActiveSession();
  }
}

function checkActiveSession() {
  const session = localStorage.getItem("ecocoach_session");
  const authContainer = document.getElementById("auth-container");
  const appContainer = document.querySelector(".app-container");
  
  if (session) {
    if (authContainer) authContainer.classList.add("hide");
    if (appContainer) appContainer.classList.remove("hide");
  } else {
    if (authContainer) authContainer.classList.remove("hide");
    if (appContainer) appContainer.classList.add("hide");
  }
}

// --- UTILITIES: NOTIFICATIONS ---
function showNotification(title, text, type = "success") {
  const banner = document.getElementById("notification-banner");
  const icon = document.getElementById("notification-icon");
  const titleEl = document.getElementById("notification-title");
  const textEl = document.getElementById("notification-text");
  
  // Set icon based on type
  if (type === "success") {
    icon.innerText = "🌱";
    banner.style.borderColor = "var(--color-primary)";
  } else if (type === "warning") {
    icon.innerText = "⚠️";
    banner.style.borderColor = "var(--color-warning)";
  } else if (type === "info") {
    icon.innerText = "🔬";
    banner.style.borderColor = "var(--color-accent)";
  }
  
  titleEl.innerText = title;
  textEl.innerText = text;
  
  banner.classList.remove("hide");
  
  // Auto-hide after 5 seconds
  setTimeout(() => {
    banner.classList.add("hide");
  }, 5000);
}

// --- SECURE INJECTION HELPER ---
function escapeHTML(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// --- COUNT-UP NUMBER ANIMATION ---
function animateValue(id, start, end, duration = 800, formatFn = val => val.toString()) {
  const obj = document.getElementById(id);
  if (!obj) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) {
    obj.innerText = formatFn(end);
    return;
  }

  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    const currentVal = start + progress * (end - start);
    obj.innerText = formatFn(currentVal);
    if (progress < 1) {
      window.requestAnimationFrame(step);
    }
  };
  window.requestAnimationFrame(step);
}

// --- CONIC GAUGE GRADIENT ANIMATION ---
function animateGauge(gaugeId, startVal, endVal, colorVar, duration = 800) {
  const gauge = document.getElementById(gaugeId);
  if (!gauge) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) {
    gauge.style.background = `radial-gradient(closest-side, var(--bg-surface-solid) 80%, transparent 81% 100%), conic-gradient(${colorVar} ${endVal}%, var(--border-light) 0%)`;
    return;
  }

  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    const currentVal = startVal + progress * (endVal - startVal);
    gauge.style.background = `radial-gradient(closest-side, var(--bg-surface-solid) 80%, transparent 81% 100%), conic-gradient(${colorVar} ${currentVal}%, var(--border-light) 0%)`;
    if (progress < 1) {
      window.requestAnimationFrame(step);
    }
  };
  window.requestAnimationFrame(step);
}

// --- THEME SWITCH ENGINE ---
function initThemeToggle() {
  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  if (!themeToggleBtn) return;
  
  // Load initial theme
  const savedTheme = localStorage.getItem("eco-coach-theme") || "dark";
  if (savedTheme === "light") {
    document.body.classList.add("light-theme");
  }
  
  themeToggleBtn.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");
    const currentTheme = document.body.classList.contains("light-theme") ? "light" : "dark";
    localStorage.setItem("eco-coach-theme", currentTheme);
  });
}

// --- CTRL+K COMMAND PALETTE ENGINE ---
let lastActivePaletteElement = null;
const commandList = [
  { id: 'nav-onboarding', title: 'Profile Setup', category: 'Navigation', icon: '👤', action: () => switchSection('section-onboarding') },
  { id: 'nav-dashboard', title: 'Your Climate Story', category: 'Navigation', icon: '📊', action: () => switchSection('section-dashboard') },
  { id: 'nav-causes', title: "What's Driving Your Footprint?", category: 'Navigation', icon: '🔬', action: () => switchSection('section-root-causes') },
  { id: 'nav-predictions', title: 'Your Climate Twin', category: 'Navigation', icon: '🔮', action: () => switchSection('section-predictions') },
  { id: 'nav-expert', title: 'Expert Coach Circle', category: 'Navigation', icon: '👥', action: () => switchSection('section-expert-panel') },
  { id: 'nav-simulator', title: 'See the Impact of Small Changes', category: 'Navigation', icon: '⚡', action: () => switchSection('section-simulator') },
  { id: 'nav-planner', title: 'Your Action Plan', category: 'Navigation', icon: '📅', action: () => switchSection('section-planner') },
  { id: 'nav-report', title: 'Your Climate Impact Summary', category: 'Navigation', icon: '📝', action: () => switchSection('section-report') },
  { id: 'nav-offsets', title: 'Carbon Offset Marketplace', category: 'Navigation', icon: '🌱', action: () => switchSection('section-offsets') },
  { id: 'action-theme', title: 'Toggle Theme (Light/Dark)', category: 'Settings', icon: '🌓', action: () => document.getElementById('theme-toggle-btn').click() },
  { id: 'action-reset', title: 'Reset Sandbox Data', category: 'Data', icon: '🗑️', action: () => resetAllData() },
  { id: 'action-chat', title: 'Open EcoCoach Chatbot', category: 'Support', icon: '💬', action: () => toggleChatDrawer(true) }
];

let selectedPaletteIndex = 0;
let filteredCommands = [];

function initCommandPalette() {
  const palette = document.getElementById("command-palette");
  const input = document.getElementById("palette-search-input");
  const list = document.getElementById("palette-results-list");
  
  if (!palette || !input || !list) return;
  
  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      toggleCommandPalette();
    }
  });
  
  palette.addEventListener("click", (e) => {
    if (e.target === palette) {
      toggleCommandPalette(false);
    }
  });
  
  input.addEventListener("input", () => {
    renderPaletteResults(input.value);
  });
  
  input.addEventListener("keydown", (e) => {
    const items = list.querySelectorAll(".palette-item");
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (items.length === 0) return;
      selectedPaletteIndex = (selectedPaletteIndex + 1) % items.length;
      updateSelectedPaletteItem(items);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (items.length === 0) return;
      selectedPaletteIndex = (selectedPaletteIndex - 1 + items.length) % items.length;
      updateSelectedPaletteItem(items);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (items.length > 0 && selectedPaletteIndex >= 0 && selectedPaletteIndex < filteredCommands.length) {
        executePaletteCommand(filteredCommands[selectedPaletteIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      toggleCommandPalette(false);
    } else if (e.key === "Tab") {
      e.preventDefault();
    }
  });
}

function toggleCommandPalette(forceState) {
  const palette = document.getElementById("command-palette");
  const input = document.getElementById("palette-search-input");
  if (!palette) return;
  
  const show = forceState !== undefined ? forceState : !palette.classList.contains("show");
  
  if (show) {
    lastActivePaletteElement = document.activeElement;
    palette.classList.add("show");
    input.value = "";
    renderPaletteResults("");
    input.focus();
  } else {
    palette.classList.remove("show");
    if (lastActivePaletteElement) {
      lastActivePaletteElement.focus();
    }
  }
}

function renderPaletteResults(query) {
  const list = document.getElementById("palette-results-list");
  if (!list) return;
  
  list.innerHTML = "";
  const q = query.toLowerCase().trim();
  
  filteredCommands = commandList.filter(cmd => 
    cmd.title.toLowerCase().includes(q) || 
    cmd.category.toLowerCase().includes(q)
  );
  
  selectedPaletteIndex = 0;
  
  if (filteredCommands.length === 0) {
    list.innerHTML = `<div style="padding: 1rem; text-align: center; color: var(--text-muted); font-size: 0.9rem;">No matching commands found.</div>`;
    return;
  }
  
  filteredCommands.forEach((cmd, idx) => {
    const div = document.createElement("div");
    div.className = `palette-item ${idx === selectedPaletteIndex ? 'selected' : ''}`;
    div.setAttribute("role", "option");
    div.setAttribute("aria-selected", idx === selectedPaletteIndex ? "true" : "false");
    
    div.innerHTML = `
      <div class="palette-item-content">
        <span class="palette-item-icon">${cmd.icon}</span>
        <div>
          <span class="palette-item-title">${cmd.title}</span>
          <span class="palette-item-category" style="display: block; font-size: 0.7rem;">${cmd.category}</span>
        </div>
      </div>
      <span class="palette-item-shortcut">Enter</span>
    `;
    
    div.addEventListener("click", () => {
      executePaletteCommand(cmd);
    });
    
    list.appendChild(div);
  });
  
  list.scrollTop = 0;
}

function updateSelectedPaletteItem(items) {
  items.forEach((item, idx) => {
    if (idx === selectedPaletteIndex) {
      item.classList.add("selected");
      item.setAttribute("aria-selected", "true");
      item.scrollIntoView({ block: "nearest" });
    } else {
      item.classList.remove("selected");
      item.setAttribute("aria-selected", "false");
    }
  });
}

function executePaletteCommand(cmd) {
  toggleCommandPalette(false);
  if (cmd && typeof cmd.action === 'function') {
    cmd.action();
  }
}

// --- DATA RESET ENGINE ---
function resetAllData() {
  if (confirm("Are you sure you want to reset all profile data and game states? This will wipe your progress and reload the application.")) {
    localStorage.clear();
    window.location.reload();
  }
}

// Expose handlers to window for module bundling compatibility
window.switchSection = switchSection;
window.prefillPersona = prefillPersona;
window.applySimulatorToPlanner = applySimulatorToPlanner;
window.runExpertAnalysis = runExpertAnalysis;
window.switchPlannerTab = switchPlannerTab;
window.resetPlannerTasks = resetPlannerTasks;
window.performDailyCheckin = performDailyCheckin;
window.switchChallengeTab = switchChallengeTab;
window.buyOffset = buyOffset;
window.showPrintPreviewOverlay = showPrintPreviewOverlay;
window.closePrintPreviewOverlay = closePrintPreviewOverlay;
window.printReportFromModal = printReportFromModal;
window.toggleChatDrawer = toggleChatDrawer;
window.sendPresetQuery = sendPresetQuery;
window.submitUserChat = submitUserChat;
window.addChatTaskToPlanner = addChatTaskToPlanner;
window.addChatTaskFromRegistry = addChatTaskFromRegistry;
window.showExpertStatement = showExpertStatement;
window.resetAllData = resetAllData;
window.handleModalOverlayClick = handleModalOverlayClick;
window.toggleChallengeCompletion = toggleChallengeCompletion;
window.switchAuthTab = switchAuthTab;
window.handleAuthSubmit = handleAuthSubmit;
window.triggerGoogleSignIn = triggerGoogleSignIn;
window.executeGoogleMockLogin = executeGoogleMockLogin;
window.logout = logout;

