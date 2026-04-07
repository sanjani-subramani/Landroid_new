# 🌿 Landroid — AI-Driven Parcel Management & GIS Analytics

**Empowering Landowners with Real-Time Agriculture Intelligence.**

Landroid is a high-performance mobile ecosystem designed to bridge the gap between raw geospatial data and actionable agricultural insights. By combining **React Native**, **FastAPI**, and **Sentinel-2 Satellite Intelligence**, Landroid provides landowners with an immersive dashboard for parcel management, crop health monitoring, and precision vision analysis.

---

## 📸 Project Showcase

> [!NOTE]
> **[INSERT HERO IMAGE: App Dashboard & Analysis Overlays]**

---

## 🚀 Core Features

### 1. Dynamic Parcel Management
Seamlessly digitize land boundaries. Landroid uses GeoJSON-based mapping to track hundreds of acres with precision.
*   **Offline First**: Built with local caching for remote field use.
*   **Cloud Sync**: Powered by Google Firebase for real-time multi-device synchronization.
*   **[INSERT PHOTO: Parcel List and Map View]**

### 2. AI Land Health Insights (Module 1)
Using the **Sentinel-2 L2A** satellite constellation, Landroid calculates a weighted **Land Health Score (0–100)** by analyzing:
*   **NDVI**: Normalized Difference Vegetation Index.
*   **EVI**: Enhanced Vegetation Index for high-biomass areas.
*   **Stability**: Multi-factor analysis of environmental variables.
*   **[INSERT PHOTO: Land Health Score Dashboard]**

### 3. Plant Health Heatmaps (Module 2)
Visualize health distribution across your land. High-resolution heatmaps categorize land into **Bare**, **Sparse**, **Healthy**, and **Dense** zones.
*   **[INSERT PHOTO: NDVI Heatmap Overlay]**

### 4. Historical Vegetation Trends (Module 3)
Track your land's progress over years. Landroid analyzes historical imagery (2022–2024) to identify degradation or improvement patterns.
*   **[INSERT PHOTO: 24-Month NDVI Trend Graph]**

### 5. Tree Canopy Vision (Module 4)
Advanced computer vision for high-resolution drone orthomosaics.
*   **Automated Tree Counting**: OpenCV-powered blob detection.
*   **Canopy Density**: Trees-per-acre metrics for forestry and orchard management.
*   **[INSERT PHOTO: Tree Detection Overlay on Orthomosaic]**

---

## 🛠️ Technology Stack

### **Frontend**
*   **Framework**: [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/)
*   **UI Components**: Custom BlurView design, Linear Gradients, Haptic Feedback.
*   **Navigation**: Expo Router (File-based routing).
*   **State Management**: React Context API.

### **Backend & AI**
*   **API Engine**: [FastAPI](https://fastapi.tiangolo.com/) (Python 3.10+)
*   **GIS Processing**: Rasterio, GeoPandas, Shapely.
*   **Satellite Access**: Microsoft Planetary Computer (STAC API).
*   **Computer Vision**: OpenCV (cv2), Scikit-Image.

### **Cloud Infrastructure**
*   **Database**: Google Firebase Firestore.
*   **Authentication**: Firebase Phone/OTP Auth.
*   **Hosting**: EAS (Expo Application Services).

---

## ⚙️ Setup & Installation

### 1. Prerequisites
*   Node.js (v18+)
*   Python 3.10+
*   Expo Go app on iOS/Android

### 2. Mobile App Setup
```bash
# Clone the repository
git clone https://github.com/yourusername/landroid.git

# Install dependencies
npm install

# Start the Expo development server
npx expo start
```

### 3. AI Companion API Setup
The backend handles heavy geospatial logic that cannot run on mobile devices.
```bash
# Navigate to backend
cd backend

# Install GIS libraries
pip install -r requirements.txt

# Start the Python API
python main.py
```

---

## 🏗️ System Architecture

```mermaid
graph TD
    A[Mobile App - React Native] -->|REST API| B[FastAPI Backend - Python]
    B -->|STAC Query| C[Planetary Computer - Sentinel-2]
    B -->|Local TIF| D[Drone Orthomosaic Analysis]
    A -->|Live Sync| E[Firebase Firestore]
    A -->|Phone Auth| F[Firebase Auth]
```

---

## 🤝 Contributing
Landroid is built for the Future of Sustainable Agriculture. We welcome contributions to our GIS modules and UX enhancements.

**License**: MIT  
**Contact**: [Your Name/Email]  
**Repository**: [Link to Repo]

---
*Built with ❤️ for the Agri-Tech Hackathon 2024.*
