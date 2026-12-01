ELARIS WEBSITE DEMO

HOW TO RUN
1. Extract elaris-website.zip.
2. Open the extracted folder in Visual Studio Code.
3. Open index.html.
4. Right-click inside index.html and choose "Open with Live Server".
   If Live Server is not installed: VS Code Extensions -> search "Live Server" -> Install.
5. The login screen opens. Enter any valid email and a password with at least 6 characters.
6. Click Login. The second page (Set Up Your Profile) will open.
7. Select one profile and click Continue.

IMPORTANT
This is a front-end working demo. It demonstrates page navigation, form validation,
profile selection and localStorage on the same browser/device.
It does NOT yet have secure user accounts, a real database, password reset, or Google OAuth.
For a real public website, connect a backend (for example Firebase Authentication + Firestore)
and deploy it to a hosting service. Never store real passwords in localStorage.
