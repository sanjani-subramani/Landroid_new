# Landroid: Technical Implementation Blueprint

This document outlines the comprehensive technical implementation plan for the **Landroid** mobile application, integrating core functionalities with AI-powered analytics and strategically leveraging reusable components from existing reference projects.

---

## 🏗️ Project Architecture Overview

Landroid will be built as an AI-powered mobile-first platform, following a robust client-server architecture:

| Component / Track | Primary Framework / Technology | Key Reusable Component / Concept from Reference Projects |
| :--- | :--- | :--- |
| **Frontend (Mobile UI)** | React Native (Expo) | UI structure, navigation patterns, common components from `kisan-mitra-ai-farming-advisor/client` |
| **Backend (API Services)** | Node.js (Express) or FastAPI (Python) | API route patterns (`AI-Crop-Advisor/backend`), environmental data fetching (`Crop-Disease-Detection-App/flask/weather.py`), advisory logic (`Farm-Advisor-AI/app/utils/fertilizer.py`) |
| **Database & Storage** | Supabase (PostgreSQL + PostGIS) & Supabase Storage | Data schema design for geospatial data, document storage patterns |
| **Authentication & Messaging** | Firebase Authentication & FCM | Authentication flow, secure token storage, push notification handling |
| **GIS & Mapping** | MapLibre GL Native for React Native | Geospatial data rendering, layer management |
| **AI Modules** | Python (OpenCV, GDAL, scikit-learn/pandas for calculations) | Image processing techniques (`AgriSens/PLANT-DISEASE-IDENTIFICATION`), data aggregation, model application patterns (`Farm-Advisor-AI/models`, `AI-Crop-Advisor/backend`), advisory logic (`Farm-Advisor-AI/app/utils/fertilizer.py`, `Crop-Advisor/crop_advisor.py`) |
| **External APIs** | OSM, ISRIC SoilGrids, Microsoft Planetary Computer | Direct integration for data fetching |

---

## 🧠 ML Model Training with Birdscale Data

A critical requirement is to train our own ML models with the provided Birdscale data. The primary focus for this will be:

*   **Tree/Canopy Count (FR-29):**
    *   **Data Used:** `Orthomosaic.tif` (from `landroid/data/`)
    *   **Model Type:** Custom image processing model using OpenCV. This will involve developing algorithms for blob detection or watershed segmentation.
    *   **Training/Development:** We will develop and refine these algorithms to accurately detect individual tree canopies from the high-resolution orthomosaic imagery. This is an iterative process of experimentation and tuning within OpenCV. No external pre-trained models are required or allowed for this specific task.

For other AI modules (Land Health Dashboard, Plant Health Zone Map, Land Valuation), while they leverage Birdscale data (like NDVI rasters from Orthomosaic or DEM) and open API data, they primarily involve data integration, calculation based on defined rules/formulas, and application of existing or custom-developed logic rather than training new deep learning or traditional ML models from scratch using the raw `.tif` files.

---

## 🔍 Detailed Component Analysis & Reuse Map

This section maps the Landroid features to specific reusable components or architectural patterns from the provided reference projects.

### 1. `kisan-mitra-ai-farming-advisor` (Frontend & General Structure)
*   **What it is:** A modern Next.js + Tailwind + Radix UI application, offering a good foundation for a structured frontend.
*   **Reuse Path for Landroid:**
    *   **Overall UI/UX:** Adapt the general design principles and component styling.
    *   **Dashboard/Layout Structure:** The `app/page.tsx` and general layout can inform the main screen and navigation structure of the Landroid Expo app.
    *   **Common Components:** Basic UI components (buttons, input fields, cards) can be re-implemented or inspired by `components` and `lib/utils.ts`.

### 2. `AI-Crop-Advisor` (Backend API Patterns & Data Handling)
*   **What it is:** Structured Python backend with market data and clear API routing.
*   **Reuse Path for Landroid:**
    *   **API Pattern:** The `backend/routes` and `backend/services` pattern is excellent for designing Landroid's backend, particularly for the AI modules and data fetching endpoints. This provides a clean ML-to-Frontend bridge.
    *   **Data Integration Logic:** While `market_prices.csv` isn't directly used, the approach to loading and serving data via backend services is relevant.

### 3. `AgriSens` (ML Model Integration Concepts & Data Processing)
*   **What it is:** High-accuracy Crop Recommendation and Disease Detection models.
*   **Reuse Path for Landroid:**
    *   **ML Model Integration:** The presence of `RandomForest.pkl` and `trained_plant_disease_model.keras` provides a conceptual understanding of how trained models can be loaded and utilized within a Python backend, which is relevant for Landroid's AI modules (e.g., how to integrate any custom-trained models or complex calculation logic).
    *   **Data Processing:** Any data preprocessing or feature engineering techniques used in its ML pipelines could inspire similar steps for Landroid's Land Health or Land Valuation calculations.

### 4. `Farm-Advisor-AI` (Advisory Logic & Predictive Models)
*   **What it is:** Flask-based platform with robust advice logic and PyTorch models.
*   **Reuse Path for Landroid:**
    *   **Advisory Logic:** `app/utils/fertilizer.py` and `app/utils/disease.py` contain text-based recommendations. This can be adapted for Landroid to provide "Next Recommended Actions" or "Insights" based on the Land Health Score or other AI module outputs (e.g., if "At Risk", suggest actions related to soil or water).
    *   **Predictive Model Concepts:** `models/plant_disease_model.pth` provides another example of integrating a predictive model, reinforcing the approach for Land Valuation or other scoring mechanisms.

### 5. `Crop-Disease-Detection-App` (Environmental Data Integration)
*   **What it is:** Weather and Generative AI integration.
*   **Reuse Path for Landroid:**
    *   **Weather Service:** `flask/weather.py` is highly relevant. It can be adapted directly into Landroid's backend to fetch real-time humidity and rainfall data, crucial inputs for the Land Health Dashboard and Land Valuation AI modules. This eliminates the need to build this from scratch.

### 6. `Crop-Advisor` (Data Science & Analytics Workflows)
*   **What it is:** Contains Python scripts and Jupyter notebooks for crop advising.
*   **Reuse Path for Landroid:**
    *   **Data Processing & Analytics:** `crop_adivsor.ipynb` and `crop_advisor.py` offer examples of data loading, cleaning, feature engineering, and applying analytical models. This workflow can directly inform the backend implementation for calculating Land Health Scores, Land Valuation, and processing geospatial data for AI modules.
    *   **Model Serialization:** `df.pkl` and `pipe.pkl` demonstrate serialization of data/models, useful if any pre-computed data structures or small models need to be stored and loaded quickly.

---

## 🛠️ Detailed Feature Implementation Strategy

### 1. Foundation Setup (Initial Sprint - Mandatory, 4-Hour Focus)

*   **F-01: Microsoft Planetary Computer:** Sign up and verify account activation.
*   **F-02: Birdscale Data:** Verify local presence of `D:\Desktop\projects\agriHackathon\landroid\data\Digital Elevation model.tif`, `Orthomosaic.tif`, `Boundary.geojson`, and ensure access to NDVI raster.
*   **F-03: Mobile App Scaffold & Firebase Auth (FR-01 to FR-04, M-03, M-06):**
    *   Initialize Expo React Native project (`landroid`).
    *   Install `react-navigation`, `@react-native-firebase/auth`, `expo-secure-store`.
    *   Implement OTP & Google Sign-In with secure token storage.
    *   Onboarding for Name, Role (Land Consultant/Landowner), and location. Ensure role selection is final.
    *   **Reuse:** UI/component inspiration from `kisan-mitra-ai-farming-advisor/client/components`.
*   **F-04: MapLibre GL & Boundary Overlay (FR-11, FR-13, M-04):**
    *   Install `react-native-maplibre-gl`.
    *   Load satellite base layer and `Boundary.geojson` as an overlay, verifying alignment.
*   **F-05: Orthomosaic COG Layer & Toggle (FR-12, M-04):**
    *   **Backend:** Convert `Orthomosaic.tif` to COG. Host for tile serving.
    *   **Frontend:** Add COG as a raster tile layer with toggle.
*   **F-06: NDVI Raster Layer & Colour Ramp (FR-12, M-04):**
    *   **Backend:** Host NDVI raster (from Birdscale or derived) as COG.
    *   **Frontend:** Add NDVI layer, apply simple colour ramp (red-green), verify rendering.
*   **F-07: ISRIC SoilGrids API Call (FR-21):**
    *   **Backend:** Create endpoint to call ISRIC SoilGrids using parcel centroid.
    *   **Frontend:** Display raw response to confirm functionality.
    *   **Reuse:** Backend API call pattern from `AI-Crop-Advisor/backend/services`.

### 2. Module A: Authentication & User Management (FR-01 to FR-05, M-03, M-06)

*   **Authentication Flow:** Complete Firebase OTP/Google Sign-in.
*   **Authorization:** Implement JWT bearer tokens for all API requests. Backend rejects unauthenticated requests (HTTP 401).
*   **Role-Based Access Control (M-03):** Supabase stores user roles. Backend enforces read/write access based on Land Consultant vs. Landowner, preventing landowners from accessing admin functions or other users' parcels.
*   **Secure Storage:** `expo-secure-store` for Android Keystore equivalent for tokens.

### 3. Module B: Parcel Creation & Data Ingestion (FR-06 to FR-10, M-01)

*   **Land Consultant UI:**
    *   Upload GeoTIFFs (Orthomosaic, DEM, NDVI) using `expo-document-picker`. Send to backend.
    *   Map-based boundary drawing/confirmation using MapLibre GL drawing tools.
*   **Backend Processing:**
    *   Receives uploaded files and GeoJSON.
    *   Uses `Shapely`/`GeoPandas` (Python backend) or PostGIS to derive centroid and bounding box (FR-08).
    *   **Parallel API Calls (FR-09):** Orchestrates concurrent calls to OSM Overpass/Nominatim, ISRIC SoilGrids, and Microsoft Planetary Computer (Sentinel-2, CHIRPS, ERA5, VIIRS).
        *   **Reuse:** Adapt environmental data fetching logic from `Crop-Disease-Detection-App/flask/weather.py` for rainfall/humidity queries from Planetary Computer.
    *   Stores all fetched metadata and processed data in Supabase.
*   **Parcel Assignment (FR-10):** Land Consultant assigns parcel to registered Landowner (phone/email).

### 4. Module C: GIS Map Viewer (FR-11 to FR-17, M-04, D-04)

*   **Map Rendering (FR-11, FR-14):** `react-native-maplibre-gl` for interactive map.
*   **Togglable Layers (FR-12, M-04):** UI controls for Satellite, Orthomosaic, Boundary, DEM, NDVI, and Plant Health Zones (from AI module).
*   **Measurement Tools (FR-15):** Point coordinates, line distance, polygon area.
*   **Parcel Health Badge (FR-16):** Dynamic badge (Healthy/Moderate/At Risk) linked to Land Health Score.
*   **Offline Caching (FR-17, D-04):** MapLibre GL offline map functionality, with user-clearable cache in Settings.

### 5. Module D: AI Modules (FR-18 to FR-38, M-01, M-02, D-01, D-03)

**General:** At least 2 functioning AI modules with confidence scores (M-02). At least one uses Birdscale data (M-01). Aim for 3 modules including Land Valuation (D-01, D-03). All outputs include confidence.

1.  **Land Health Dashboard (Primary: FR-18 to FR-24)**
    *   **NDVI Historical Trend (FR-18):** Backend processes Birdscale NDVI and Planetary Computer Sentinel-2 data.
    *   **Rainfall (FR-19):** Backend fetches CHIRPS data.
    *   **Temperature (FR-20):** Backend fetches ERA5 data.
    *   **Soil Quality (FR-21):** Uses pre-fetched ISRIC SoilGrids data.
    *   **Composite Score (FR-22, FR-23):** Backend calculates 0-100 score (40% NDVI, 30% rainfall, 20% soil, 10% temp). Maps to Healthy/Moderate/At Risk.
    *   **Dashboard Display (FR-24):** Mobile app displays all signals and composite score.
    *   **Reuse:** Python backends (`AI-Crop-Advisor/backend`, `Farm-Advisor-AI/app`) and notebooks (`Crop-Advisor/crop_adivsor.ipynb`) provide patterns for combining diverse data sources and calculating composite scores.

2.  **Plant Health Zone Map (FR-25 to FR-28, M-02, M-01)**
    *   **NDVI Classification (FR-25):** Backend classifies NDVI raster (Birdscale or derived) into 4 health zones.
    *   **GIS Overlay (FR-26):** Renders color-coded overlay on map.
    *   **Percentage Area (FR-27):** Backend calculates and displays percentage area per zone.
    *   **Change Summary (FR-28):** Backend compares zones across dates.
    *   **Reuse:** Data processing techniques from `AgriSens` or `Crop-Advisor` could be adapted for raster classification.

3.  **Tree and Canopy Count (FR-29 to FR-33, M-02, M-01, D-01)**
    *   **Canopy Detection (FR-29):** **Backend develops and applies OpenCV blob detection/watershed segmentation on `Orthomosaic.tif` (Birdscale data).**
    *   **Output (FR-30):** Total count, density, canopy location map.
    *   **Comparison (FR-31):** Flags missing/new canopies across dates.
    *   **Stress Flag (FR-32):** Flags significantly smaller canopies.
    *   **Confidence Score (FR-33):** Based on orthomosaic resolution/density.
    *   **Reuse:** Image processing concepts from `AgriSens/PLANT-DISEASE-IDENTIFICATION` or `Farm-Advisor-AI/models` could inspire the approach, though the implementation will be custom OpenCV.

4.  **Land Valuation (FR-34 to FR-38, D-01, D-03)**
    *   **Valuation Model (FR-34):** Backend estimates value using Land Health Score (30%), soil quality (20%), rainfall (15%), OSM proximity (25%), night light index (10%).
    *   **Output (FR-35, FR-36, FR-37):** Value range (Low/Mid/High), confidence, clearly labeled as estimate, top 3 driving factors.
    *   **Automatic Update (FR-38):** Re-evaluates when Land Health Score changes.
    *   **Reuse:** The advisory logic in `Farm-Advisor-AI/app/utils/fertilizer.py` and `Crop-Advisor/crop_advisor.py` can be adapted to build the rule-based or regression model for valuation and factor breakdown. The integration of various data points (OSM proximity, night light index) can follow patterns from `AI-Crop-Advisor/backend`.

### 6. Module E: Geofencing & Alerts (FR-39 to FR-43)

*   **Geofence Definition (FR-39):** Backend creates geofences from parcel GeoJSON.
*   **Boundary Breach (FR-40):** Mobile app sends GPS to backend; backend checks breaches.
*   **User Buffer (FR-42):** Landowner configurable buffer (0-50m).
*   **Push Notifications (FR-40, FR-41):** Backend sends FCM notifications for Boundary Breach, Plant Health Change, AI Insight.
*   **Alert History (FR-43):** Stores and displays 90-day alert history.

### 7. Module F: Document Vault (FR-44 to FR-47)

*   **Upload (FR-44):** Land Consultant uploads PDF, PNG, JPG, TIFF (max 20 MB).
*   **Document Types (FR-45):** Store FMB Sketch, Patta, EC, GIS Snapshot.
*   **Secure Storage (FR-46):** Supabase Storage with access control; Landowner view/download for own parcels.
*   **Time-Limited Sharing (FR-47):** Backend generates 48-hour pre-signed URLs for sharing.

---

## 📈 Roadmap for Success

1.  **Phase 1 (Foundation Sprint):** Complete F-01 to F-07. Focus on core mobile app setup, authentication, basic map rendering with Birdscale data (boundary, orthomosaic, NDVI), and a single open API call (ISRIC SoilGrids). (Mandatory criteria: M-03, M-04, M-06).
2.  **Phase 2 (Core AI & GIS):** Implement Land Health Dashboard (M-01, M-02) and Plant Health Zone Map (M-02). Integrate all GIS layer toggling, measurement tools, and health badge. Start backend logic for Tree Count.
3.  **Phase 3 (Refinement & Desirables):** Finalize Tree/Canopy Count (D-01). Implement Land Valuation with factor breakdown (D-03). Integrate Geofencing, Alerts, Document Vault. Implement offline caching (D-04) and Tamil language support (D-02). Ensure performance targets are met.
4.  **Phase 4 (Testing & Deliverables):** Comprehensive testing, final code review, update `README.md`, prepare presentation deck, and finalize data deletion plan.

This detailed plan aims to ensure all mandatory criteria are met, and as many desirable features as possible are implemented, while leveraging the provided reference projects for efficiency and robust development.
