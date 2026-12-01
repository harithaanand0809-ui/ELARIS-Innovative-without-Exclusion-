# ELARIS – Inclusive Educational Platform

Official Tagline: **"Innovation Without Exclusion"**

---

## Complete Project Structure & Screen Sitemap

```
elaris/
├── index.html                                 ← Screen 1: Premium Multilingual Login Page
├── profile-setup.html                         ← Screen 2: Set Up Your Profile (Dashboard 2)
├── dashboard.html                             ← Alias for Dashboard 2
├── student-dashboard.html                     ← Screen 3: Student Dashboard (Dashboard 3)
├── student-settings.html                      ← Screen 4: Student Settings & LiveLingo Engine
├── README.md                                  ← Architecture & System Documentation
├── public/
│   └── assets/
│       ├── campus-animation.gif               ← Campus animation background
│       ├── elaris-logo.png                    ← Official ELARIS Logo
│       ├── elaris-2nd dashboard .png.jpeg     ← Visual reference for Profile Setup
│       ├── 3rd dashboard elaris.png.jpeg      ← Visual reference & hero artwork for Student Dashboard
│       └── student -icons.png.jpeg            ← Visual reference & student portrait for Student Settings
└── src/
    ├── i18n/
    │   └── translations.js                    ← 23 Indian Scheduled Languages Dictionary
    ├── components/
    └── styles/
```

---

## Implemented Screens

### 1. Screen 1: Login Page (`index.html`)
- **65% Campus Animation Section**: Real student movements, ELARIS backpacks, inclusive campus environment with purple brand overlay.
- **35% Frosted-Glass Login Card**:
  - Single login card, email/username, password (with show/hide toggle), Remember Me, and Forgot Password flow.
  - Searchable language selector supporting **all 23 Indian Scheduled Languages** (with Tamil, English, Telugu, Malayalam, Kannada, Urdu as priority).
  - RTL script support for Urdu, Kashmiri, and Sindhi.
  - Inline real-time validation and accessible error feedback.
  - On login submission: redirects to `profile-setup.html`.

### 2. Screen 2: Set Up Your Profile (`profile-setup.html`)
- **Header**: ELARIS logo, brand divider, circular purple user icon, "Set Up Your Profile" heading, and Logout button.
- **5 Profile Cards**:
  1. **Student**: Blue badge 🎓, *"For school or college students in their current studies."*
  2. **ISL Student**: Purple badge ✋, *"For deaf or hard-of-hearing learners and ISL users."*
  3. **Teacher**: Orange badge 👨‍🏫, *"For educators, mentors, and trainers."*
  4. **Returning Learner**: Teal circular badge 🔄🎓, subtitle *(Academic Break / Discontinued)*.
  5. **Skill Development Learner**: Purple twin gears ⚙️.
- **Selected State**: Highlighting border, ambient drop shadow, top-right checkmark indicator, and solid purple action pill.
- **Continue Button**: Disabled until a profile is selected; selecting **Student** routes to `student-dashboard.html`.

### 3. Screen 3: Student Dashboard (`student-dashboard.html`)
- **Left Sidebar**:
  - ELARIS logo and brand tagline.
  - Active **Dashboard** item, My Learning, Classrooms, Support & Schemes, Career & Opportunities, Safety & Help, and Settings.
  - BPL Free Access card with "View Benefits →" action.
- **Top Header**:
  - "Welcome, Student 👋", "Learn • Grow • Get Support • Build Your Future".
  - Search bar with icon: *"Search classes, scholarships, schemes..."*.
  - Notification bell with unread indicator badge.
  - **Student Menu Dropdown**: White avatar, "Student ⌄", options for **Settings**, Change Profile, and Logout.
- **Center Hero Banner**:
  - "Empowering Every Learner" with rural students artwork cutouts.
- **4 Feature Sections**:
  1. **Learning & Classrooms**: E-Library, Public Classroom, Private Classroom, Tutor Assignment, Offline Learning Mode, My Learning.
  2. **Support & Schemes**: Scholarships, Scholarship Tracker, Health Schemes, Food Support, Transport Support.
  3. **Growth & Opportunities**: Chatbot (Ask ELARIS), My Progress, Career Guidance, Internship / Job Opportunities, Certificates & Achievements.
  4. **Assessment & Safety**: Tests & Assessments, Attendance Tracker, Teen Safety, Anonymous Messages, Student Profile.
- **Right Rail Widgets**:
  1. **BPL Free Access**: Special benefits, feature checklist, "Verify BPL Eligibility →".
  2. **Education Restart**: For students who discontinued education, "Resume Learning →".
  3. **Doubt Clearing & Assignments**: Ask doubts and submit assignments, "Go to Classroom →".

### 4. Screen 4: Student Settings (`student-settings.html`)
- **Header**: "Welcome, Janu Shree L.S 👋", "Student • B.E. CSE (1st Year)".
- **Left Settings Navigation Cards**:
  - 👤 **My Profile** (active)
  - 📚 **Learning Preferences**
  - ♿ **Accessibility**
  - 🔔 **Notifications**
  - 🛡️ **Privacy & Security**
  - ⚙️ **Account Settings**
  - ❓ **Help & Support**
- **Right Main Card ("Edit Profile - Student Details")**:
  - Subtabs: Student Details (active), Academic Details, Language & Learning, Accessibility, Other Details.
  - Profile Photo: Circular portrait of Janu Shree with camera badge and "↑ Change Photo" file upload.
  - Form Fields: Full Name, Email, Phone, Institution, Education Level (School/College), Degree, Academic Year, Roll Number, State/District.
- **ELARIS LiveLingo Language Conversion**:
  - 🌐 **Mother Tongue \***: Dropdown supporting 23 Indian Scheduled Languages (Tamil default).
  - 🎧 **"Do you want the class teachings to be available in your mother tongue? (ELARIS LiveLingo – real-time translation)"**: Yes/No toggle buttons.
  - 🔤 **Teacher's Teaching Language**: Dropdown (English default).
  - 🔊 **Receive As**: Checkboxes for *Translated Audio (Listen)* and *Live Subtitles (Read)*.
  - 📚 **Apply For**: All Classrooms / Select Specific.
  - 🎙️ **Interactive Translation Studio**:
    - Web Speech API microphone speech recognition for teacher voice input.
    - Real-time translation to student's mother tongue.
    - Live streaming subtitles output.
    - Web Speech Synthesis audio playback with regional language accents (`ta-IN`, `hi-IN`, etc.).
- **Action Buttons**:
  - "Cancel": Restores previous settings.
  - "✔ Save Changes": Saves profile and language preferences to browser `localStorage` and provides toast feedback.

---

## 🌐 URLs to Access the Platform

- **Page 1 (Login)**: [http://localhost:8787/index.html](http://localhost:8787/index.html)
- **Page 2 (Profile Setup)**: [http://localhost:8787/profile-setup.html](http://localhost:8787/profile-setup.html)
- **Page 3 (Student Dashboard)**: [http://localhost:8787/student-dashboard.html](http://localhost:8787/student-dashboard.html)
- **Page 4 (Student Settings)**: [http://localhost:8787/student-settings.html](http://localhost:8787/student-settings.html)
