# Book Club App - Technical Documentation

## 1. Overview
This is a Single Page Application (SPA) built with **React** and **Vite**, hosted on **GitHub Pages**, and using **Firebase** for the database and authentication.

*   **Frontend**: React + Vite
*   **Backend**: Firebase (Firestore & Auth)
*   **Hosting**: GitHub Pages

## 2. How to Publish Updates
The live site is https://pdxshibaa.github.io/BookClub. It is the `gh-pages` branch. Pushing `main` saves the source code. The live site updates only when you publish a build.

Do this from the book-club project folder, in the terminal built into Visual Studio or Visual Studio Code. A separate Command Prompt window is unnecessary.

1. **Save the code first.**
   * Visual Studio Code: click the **Source Control** icon, enter a message (for example, "Updated styles"), click **Commit**, then **Sync Changes**.
   * Or in the terminal:
     ```bash
     git add .
     git commit -m "Description of your changes"
     git push
     ```
2. **Open the terminal** in the book-club folder.
   * Visual Studio Code or Cursor: press **Ctrl+`** (backtick, the key under Esc, without Shift).
   * Visual Studio: **View → Terminal**.
3. **Publish:**
   ```bash
   npm run deploy
   ```
   This builds the site and publishes that build. A separate `npm run build` is unnecessary.

GitHub Pages usually takes a minute or two to switch over. Then reload the site. Book lists live in Firebase, so publishing does not change those lists.

If PowerShell blocks `npm` with `UnauthorizedAccess` or `PSSecurityException` ("running scripts is disabled"), run:

```bash
npm.cmd run deploy
```

To make plain `npm` work in PowerShell from then on, run this once:

```bash
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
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
*   **PowerShell blocks `npm`** (`UnauthorizedAccess`, `PSSecurityException`, "running scripts is disabled"): run `npm.cmd run deploy` instead. To allow `npm` itself in future PowerShell windows, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.
*   **"Please tell me who you are"**: If Git asks for identity, run:
    ```bash
    git config user.email "sharon@tutorshiba.com"
    git config user.name "Sharon"
    ```

### Firebase Console Issues
*   **Save Button Greyed Out**: Ensure the **Document ID** is not empty (use Auto-ID) and delete any empty field rows at the bottom of the form (click the trash icon).
*   **"Missing Permissions" in App**: Check that the email in the `admins` collection matches your login email exactly (lowercase) and that the Security Rules (Section 4) are published.
