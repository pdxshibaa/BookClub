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

## 4. Admin Configuration (Firebase Console)
To grant admin permissions, you must manually create records in the Firestore database.

1.  **Log in** to the [Firebase Console](https://console.firebase.google.com/).
2.  **Select your project**.
3.  Navigate to **Build > Firestore Database** in the left sidebar.
4.  Click **Start collection** (if it's your first) or **+ Start collection**.
5.  **Collection ID**: Enter `admins` and click **Next**.
6.  **Add your first Document**:
    *   **Document ID**: Click **Auto-ID**.
    *   **Field 1**: Enter `email`, Type `string`, Value `sharon@example-email.com` (lowercase).
    *   **Field 2**: Enter `clubs`.
    *   **Type**: Select `array`.
    *   **Value**:
        1.  Click the `+` (Add) button.
        2.  Ensure the type for the new item is **string**.
        3.  Enter the club ID (e.g., `angelas`).
        4.  Repeat for other clubs (`um-pdx`, `peggys`).
7.  Click **Save**.
    *   **Troubleshooting**: If **Save** is greyed out:
        *   Check that the **Document ID** (top field) is filled in with the email.
        *   Look for an **empty field row** at the bottom of the list (below the array). If there is a blank line asking for a Field name, click the **Trash Can icon** next to it to remove it.
        *   **Alternative Method (If stuck)**:
            1. Instead of an array, set the Type to **boolean** and Value to **true**. Click **Save**.
            2. Click the newly created document in the list.
            3. Click **Add field**, enter `clubs`, select **Array**, and add the items there.
        *   **Code Method**: If the Console UI fails, you can temporarily add a function in `App.jsx` to run `addDoc(collection(db, 'admins'), { email: 'your@email.com', clubs: [...] })` which bypasses the manual entry form.

## 5. Firestore Security Rules
To ensure the app works correctly and is secure, you must configure the Security Rules in the Firebase Console.

1.  Go to **Build > Firestore Database > Rules**.
2.  Paste the following code:
    ```javascript
    rules_version = '2';
    service cloud.firestore {
      match /databases/{database}/documents {
        
        // 1. Public Read Access for Clubs & Books
        match /clubs/{clubId} {
          allow read: if true;
          
          match /books/{bookId} {
            allow read: if true;
            // Only allow logged-in users to edit/add books
            allow write: if request.auth != null;
          }
        }

        // 2. Admin Permissions
        // Allow logged-in users to check if they are admins
        match /admins/{document} {
          allow read: if request.auth != null;
          allow write: if false; // Edits must be done in Firebase Console
        }
      }
    }
    ```
3.  Click **Publish**.
