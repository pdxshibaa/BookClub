# Book Club App - Technical Documentation

## 1. Overview
This is a Single Page Application (SPA) built with **React** and **Vite**, hosted on **GitHub Pages**, and using **Firebase** for the database and authentication.

*   **Frontend**: React + Vite
*   **Backend**: Firebase (Firestore & Auth)
*   **Hosting**: GitHub Pages

## 2. How to Publish Updates
You can build and deploy the app directly from the Visual Studio Code terminal.

1.  **Open Terminal**: Press `Ctrl + ~` (tilde) in VS Code.
2.  **Build & Deploy**: Run these commands:
    ```bash
    npm run build
    npm run deploy
    ```
    *   `npm run build`: Compiles the code into the `dist` folder.
    *   `npm run deploy`: Pushes the `dist` folder to the web.

**Saving Code Changes (Git)**
To save your work to the repository (without necessarily publishing to the web):

*   **Option A: Visual Studio Code (Easy)**
    1.  Click the **Source Control** icon (branch) on the left sidebar.
    2.  Enter a message (e.g., "Updated styles") and click **Commit**.
    3.  Click **Sync Changes**.

*   **Option B: Command Line**
    ```bash
    git add .
    git commit -m "Description of your changes"
    git push
    ```

## 3. Managing Admins (Firebase)
Admins are managed in the Firebase Console.

1.  Go to console.firebase.google.com > **Firestore Database**.
2.  Select (or create) the `admins` collection.
3.  **Add a User**:
    *   Click **Add Document**.
    *   **Document ID**: Click **Auto-ID**.
    *   **Field 1**: `email` (string) -> `user@example.com` (lowercase).
    *   **Field 2**: `clubs` (array) -> Add items like `angelas`, `um-pdx`, `peggys`.
    *   Click **Save**.

## 4. Security Rules
Go to **Firestore Database > Rules** and paste this configuration to allow public reading/suggesting but restrict editing to admins.

    ```javascript
    rules_version = '2';
    service cloud.firestore {
      match /databases/{database}/documents {
        
        // Public: Read & Suggest
        match /clubs/{clubId} {
          allow read: if true;
          
          match /books/{bookId} {
            allow read: if true;
            allow create: if true; // Guests can suggest
            allow update, delete: if request.auth != null; // Admins only
          }
        }

        // Private: Admin List
        match /admins/{document} {
          allow read: if request.auth != null;
          allow write: if false; // Edits must be done in Firebase Console
        }
      }
    }
    ```

## 5. Troubleshooting

### Deployment Errors
*   **"Please tell me who you are"**: If Git asks for identity, run:
    ```bash
    git config user.email "sharon@tutorshiba.com"
    git config user.name "Sharon"
    ```

### Firebase Console Issues
*   **Save Button Greyed Out**: Ensure the **Document ID** is not empty (use Auto-ID) and delete any empty field rows at the bottom of the form (click the trash icon).
*   **"Missing Permissions" in App**: Check that the email in the `admins` collection matches your login email exactly (lowercase) and that the Security Rules (Section 4) are published.
