# MASTER EXECUTION ROADMAP (LANDROID HACKATHON)

---

# PART 0 — PREPARATION (BEFORE CODING)

## Goal
Set up environment and avoid future blockers.

## Tasks
- Install Node.js, Expo CLI
- Set up Android emulator or physical device
- Create GitHub repository
- Initialize project with `npx create-expo-app`
- Create `.env` file for API keys (do NOT hardcode credentials)
- Install core dependencies:
  - react-navigation
  - firebase
  - axios
  - react-native-maps (or mapbox alternative)

---

# PART 1 — FOUNDATION (FIRST 3–4 HOURS, NON-NEGOTIABLE)

## Goal
Working app with authentication, map, and one API

---

## 1.1 App Setup

- Create Expo app
- Setup folder structure:
  - /screens
  - /components
  - /services
  - /utils
  - /context
- Setup navigation (stack + tab)

---

## 1.2 Authentication (CRITICAL)

- Setup Firebase project
- Enable:
  - Phone OTP authentication
  - Google Sign-In (optional)
- Build login screen
- Implement onboarding:
  - Name input
  - Role selection (Consultant / Landowner)
  - Location (optional)
- Store user data in Firebase or local state

---

## 1.3 Role-Based Access System

- Store role in user state
- Implement conditional rendering:
  - Consultant → full access
  - Landowner → read-only
- Block restricted actions for Landowner

---

## 1.4 Map Integration (MOST IMPORTANT)

- Install and configure map library
- Display satellite map
- Ensure:
  - Zoom works
  - Pan works

---

## 1.5 GeoJSON Boundary Rendering

- Load GeoJSON file
- Render polygon on map
- Verify:
  - Correct geographic placement
  - Alignment with map
- Ensure coordinate format:
  - [longitude, latitude]

---

## 1.6 First API Integration (MANDATORY)

- Integrate at least one real API (recommended: SoilGrids)
- Compute parcel centroid
- Fetch data using centroid
- Display API response in UI

---

## FOUNDATION COMPLETE WHEN

- App runs without crash
- Authentication works
- Role selection works
- Map renders
- GeoJSON boundary aligns correctly
- At least one real API returns data

---

# PART 2 — CORE SYSTEM

## Goal
Enable parcel lifecycle and role-based flow

---

## 2.1 Parcel System

- Create parcel screen
- Implement boundary drawing (or use predefined GeoJSON)
- Save parcel data
- Compute:
  - Centroid
  - Bounding box

---

## 2.2 Assign Parcel

- Assign parcel to Landowner
- Store mapping:
  - parcel → userId

---

## 2.3 Role-Based UI

- Consultant:
  - Create/edit parcel
  - Assign user
- Landowner:
  - View-only dashboard
- Enforce restrictions in UI and logic

---

# PART 3 — MAP FEATURES

## Goal
Enhance GIS capabilities

---

## 3.1 Map Layers

- Add layer toggles:
  - NDVI
  - Plant health zones
  - Elevation (optional)
- Toggle visibility dynamically

---

## 3.2 NDVI Overlay

- Apply color mapping:
  - High → Green
  - Medium → Yellow
  - Low → Red
- Ensure overlay matches parcel footprint

---

## 3.3 Health Badge

- Compute score
- Display:
  - Healthy (75–100)
  - Moderate (50–74)
  - At Risk (<50)

---

## 3.4 Measurement Tools

- Implement polygon area calculation
- Display area on UI

---

## MAP COMPLETE WHEN

- Map loads smoothly
- Boundary aligns perfectly
- NDVI overlay visible
- Layers toggle correctly

---

# PART 4 — AI MODULE 1 (MANDATORY)
## LAND HEALTH DASHBOARD

---

## 4.1 Data Inputs

- NDVI (real or mock)
- Rainfall (API or mock)
- Temperature (API or mock)
- Soil data (real API recommended)

---

## 4.2 Compute Score

Formula:
Health Score =
- NDVI (40%)
- Rainfall (30%)
- Soil (20%)
- Temperature (10%)

---

## 4.3 Output

- Health score (0–100)
- Label:
  - Healthy
  - Moderate
  - At Risk
- Confidence score (e.g., 80–95%)

---

## 4.4 Trends

- Show historical trend (mock acceptable)
- Display line chart

---

## 4.5 Insights

- Generate readable insights:
  - "Low rainfall detected"
  - "Soil quality is good"

---

## AI MODULE 1 COMPLETE WHEN

- Score is computed dynamically
- Output changes per parcel
- Confidence score is displayed

---

# PART 5 — AI MODULE 2 (MANDATORY)
## PLANT HEALTH ZONE MAP

---

## 5.1 NDVI Classification

- Bare: < 0.2
- Sparse: 0.2–0.4
- Healthy: 0.4–0.6
- Dense: > 0.6

---

## 5.2 Zone Rendering

- Apply color overlay
- Add legend

---

## 5.3 Area Percentage

- Compute % area per zone
- Display values

---

## 5.4 Change Detection

- Compare past vs current (mock acceptable)
- Show summary:
  - "Degraded area increased by X%"

---

## AI MODULE 2 COMPLETE WHEN

- Zones render correctly
- Colors visible
- Area percentages shown
- Legend displayed

---

# PART 6 — LAND VALUATION (HIGH IMPACT)

---

## 6.1 Compute Value

Simplified formula:
valueScore =
- healthScore
- locationScore
- waterScore

---

## 6.2 Output

- Category:
  - Low
  - Medium
  - High
- Confidence %
- Value range

---

## 6.3 Explanation

- Show factors:
  - Positive influences
  - Negative influences

---

## 6.4 Auto Update

- Recompute when health score changes

---

# PART 7 — DASHBOARD

---

## 7.1 Components

- Health score
- Charts
- Trends
- Insight text
- Confidence score

---

## 7.2 UI

- Clean layout
- Mobile-first design
- Role-specific views

---

# PART 8 — DOCUMENT VAULT

---

## 8.1 Upload

- Support:
  - PDF
  - Images

---

## 8.2 Access Control

- Consultant:
  - Upload
- Landowner:
  - View/download

---

## 8.3 Storage

- Firebase storage or local storage

---

# PART 9 — OPTIONAL BOOST FEATURES

---

## 9.1 Tree Counting

- Approximate or simulate
- Show:
  - Count
  - Density

---

## 9.2 Notifications (Simulated)

- Health alerts
- Boundary alerts

---

## 9.3 Reports

- Export map screenshot

---

## 9.4 Localization (HIGH VALUE)

- Add Tamil support (static text acceptable)

---

# PART 10 — PERFORMANCE & SECURITY

---

## 10.1 Performance

- Map loads < 3 seconds
- AI output < 5 seconds

---

## 10.2 Security

- No API keys in code
- Use `.env`
- Use HTTPS APIs

---

## 10.3 Accessibility

- Font ≥ 14sp
- Buttons ≥ 48dp

---

# PART 11 — FINAL VALIDATION (MUST PASS)

---

## Mandatory Checks

- Map renders correctly
- Boundary aligns perfectly
- NDVI overlay visible
- At least one real API used
- Outputs change per parcel
- Two AI modules implemented
- Confidence scores shown
- Role-based access enforced
- No credentials in repo

---

# PART 12 — HIGH IMPACT (WINNING FACTORS)

- Land Health Dashboard complete
- Zone map complete
- Clean UI
- Insight explanations

---

# PART 13 — BONUS (EDGE)

- Land valuation module
- Factor breakdown
- Tamil support
- Smooth animations

---

# PART 14 — DEMO FLOW (CRITICAL)

---

## Demo Script

1. Login as Consultant
2. Create parcel
3. Assign landowner
4. Show:
   - Map
   - Layers
   - NDVI
5. Show:
   - Health score
   - Zones
6. Switch to Landowner
7. Show dashboard + insights

---

## Demo Success Criteria

- No crashes
- Smooth transitions
- Clear explanation
- Data changes per parcel

---

# FINAL GOAL

Deliver:
- Working app
- Clean UI
- 2+ AI modules
- Real data integration
- Strong demo flow