# Book Club App - Technical Documentation

## 1. Architecture & Software Stack
This application is a Single Page Application (SPA) designed to manage book lists for multiple book clubs.

*   **Framework**: **React** (JavaScript library for building user interfaces).
*   **Build Tool**: **Vite** (Next Generation Frontend Tooling). It handles the development server and bundles the code for production. It is configured to load environment variables (like API keys) starting with `VITE_`.
*   **Backend & Database**: **Firebase** (Google).
    *   **Firestore**: NoSQL database storing book data and club configurations.
    *   **Authentication**: Handles admin logins.
*   **Version Control**: **Git** (tracks changes to code).
*   **Hosting**: **GitHub Pages** (serves the static files built by Vite).

## 2. App Structure (`src/App.jsx`)
The core logic resides in `App.jsx`, utilizing `react-router-dom` for navigation.
*   **Routing**: Uses `HashRouter` to support GitHub Pages (which doesn't support server-side routing).
    *   `/`: **LandingPage** component (List of clubs).
    *   `/club/:clubId`: **BookClub** component (The main dashboard).
*   **Data Flow**: The app uses `onSnapshot` from Firebase to maintain a real-time connection. When data changes in the database, the app updates immediately without refreshing.
*   **External APIs**: Integrates with **Google Books API** (search) and **NYT API** (bestseller lists).

## 3. How to Build and Publish Updates

### Prerequisites
Ensure you have **Node.js** installed. You will need the repository cloned to your local machine.

### Option A: Using the Command Line (Terminal / PowerShell)
1.  **Navigate to the folder**: `cd path/to/book-club`
2.  **Get latest code**: `git pull`
3.  **Install dependencies** (only needed if new libraries were added):
    ```bash
    npm install
    ```
4.  **Build the project**:
    This uses Vite to compile your code into the `dist` folder.
    ```bash
    npm run build
    ```
5.  **Publish to GitHub Pages**:
    This script (usually configured in `package.json`) pushes the `dist` folder to the `gh-pages` branch on GitHub.
    ```bash
    npm run deploy
    ```

### Option B: From Visual Studio Code (VS Code)
VS Code has an integrated terminal that makes this process seamless.

1.  **Open the Project**: File > Open Folder > Select the `book-club` folder.
2.  **Open Integrated Terminal**: Press `Ctrl + ~` (tilde) or go to **Terminal > New Terminal** in the top menu.
3.  **Run Build & Deploy**:
    Type the following command in the terminal panel that appears at the bottom:
    ```bash
    npm run build
    npm run deploy
    ```
4.  **Git Changes**:
    To save your code changes to the repository (separate from publishing the app to the web):
    *   Click the **Source Control** icon (branch icon) on the left sidebar.
    *   Type a message in the "Message" box (e.g., "Updated club logic").
    *   Click **Commit** and then **Sync Changes** (or Push).
