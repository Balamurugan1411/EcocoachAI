# 🌿 EcoCoach AI - Expert Climate Intelligence Assistant

EcoCoach AI is a gamified, client-side first sustainability dashboard and behavioral climate coach designed to help individuals calculate, simulate, predict, and reduce their carbon footprint.

## 🚀 Key Features

*   **Granular Onboarding Wizard**: A 4-step interactive wizard modeling commute habits, household size, diet preferences, retail shopping frequency, and electricity draw to establish a baseline carbon footprint.
*   **Dynamic Data Visualizations**: Custom, responsive Chart.js analytics breaking down emissions across 6 major sectors (Transportation, Electricity, Water, Food, Shopping, and Waste).
*   **Specialized AI Panel Discussion**: A simulated panel colloquium of 5 specialized advisors (Climate Scientist, Data Analyst, Behavioral Psychologist, Sustainability Coach, and Futurist) that evaluates your habits and debate consensus recommendations.
*   **Interactive Habits Simulator**: Real-time slider simulation showing the exact annual impact of changing everyday habits (e.g., swapping a petrol car commute for cycling, scaling back hot water usage, or adjusting HVAC runtime).
*   **Gamified Rewards & Achievements**: Level up tiers, earn Green Points, build a Daily Check-in Streak, and complete 7-day or 30-day challenge sprints to unlock badges.
*   **Carbon Offset Marketplace**: A sandbox exchange where users redeem earned Green Points to fund verified offset initiatives (reforestation, wind farms, methane capture) and drive down their net footprint.
*   **Smart Grid Forecasts**: Real-time schedule advice custom to your selected region (e.g., USA, UK, India, France, Germany, Brazil) to run appliances when grid carbon intensity is lowest.
*   **Command Palette (`Ctrl + K`)**: Keyboard-accessible overlay to quickly search and jump between pages, toggle light/dark modes, and access support.
*   **Printable Climate Scorecard**: Seamless print stylesheet generating a professional summary presentation report card of your climate metrics.

---

## 🔒 Security & Architecture Design

EcoCoach AI is built to maintain top-tier industry security and data privacy:
1.  **Local-First Privacy**: All profile inputs, logs, and footprint variables are processed entirely client-side. No data is sent to external databases.
2.  **Cryptographic Credentials Hashing**: User passwords are encrypted client-side using the native browser **Web Crypto API (SHA-256)**. Credentials are stored securely as 64-character cryptographic hex digests in `localStorage`.
3.  **Strict Content Security Policy (CSP)**: Hardened meta directives block script-injection and only permit trusted local bundles, Google fonts, and official Google Identity Services assets.
4.  **Zero CDN Supply-Chain Risk**: Critical libraries (like Chart.js) are tree-shaken and bundled locally in the project compilation using Vite, neutralizing third-party CDN hijacking risks.

---

## 🛠️ Technical Stack

*   **Build Tool**: Vite (v4)
*   **Charting**: Chart.js (v4, bundled locally)
*   **Styling**: Custom CSS (supporting system dark mode and custom light theme toggles)
*   **Logic**: Native Vanilla JavaScript (ES6 Modules)

---

## ⚡ Quick Start

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed.

### 1. Install Dependencies
Clone the repository and run:
```bash
npm install
```

### 2. Configure Environment Variables (Optional)
To set up a real **Google Sign-In** button, create a `.env` file in the root of the project:
```env
VITE_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
```
*Note: If `VITE_GOOGLE_CLIENT_ID` is left blank, the app will automatically fall back to a beautifully styled mock Google authentication popup.*

### 3. Run Development Server
Spin up the local hot-reloading development server on port 3000:
```bash
npm run dev
```

### 4. Build for Production
To bundle and optimize the application assets for production delivery:
```bash
npm run build
```
This builds optimized code in the `/dist` directory.

---

## 📄 License
This project is open-source and free to distribute. Built with ❤️ for our planetary future.
