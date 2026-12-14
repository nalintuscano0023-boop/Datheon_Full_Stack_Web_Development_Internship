# Nalin Tuscano — Developer Portfolio

A clean, minimal, dark-first developer portfolio built with semantic **HTML5**, **CSS3** (Flexbox & Grid), and **Vanilla JavaScript (ES6+)** for the Datheon Full Stack Web Development Internship (Task 1).

## Project Structure

```text
Task 1 Portfolio/
├── assets/
│   └── favicon.svg      # Minimal NT monogram favicon
├── css/
│   └── style.css        # Mobile-first styles, CSS Grid/Flexbox, dark/light themes
├── js/
│   ├── config.js        # Portfolio data (profile, skills, projects, resume, contact)
│   └── main.js          # Theme toggle, mobile menu, dynamic rendering & project modal
├── index.html           # Semantic HTML5 document
└── README.md            # Setup & deployment guide
```

## Features

- **Dark Theme by Default + Theme Toggle:** Starts in dark mode and lets visitors switch between dark and light themes with `localStorage` persistence.
- **Responsive Mobile-First Design:** Built with CSS Flexbox and CSS Grid for mobile, tablet, and desktop screens.
- **Smooth Scrolling & Mobile Hamburger Menu:** Accessible sticky navbar with active section highlighting and a responsive mobile drawer.
- **Skills & Projects:** Displays 9 core skills as organized badges and 3 projects (**SpacePulse**, **SafarSathi 2.0**, and **FinIntel – PayPal AI Hackathon**), each with a **View GitHub Repository** button and a project detail modal popup.
- **Configurable Resume Download:** Add your PDF file to `assets/` and set `resume.url` in `js/config.js`.
- **Direct Contact Links:** Functional `mailto:`, GitHub, and LinkedIn links.

## Adding Your Resume

1. Place your PDF file in `assets/` (for example, `assets/Nalin_Tuscano_Resume.pdf`).
2. Open [`js/config.js`](./js/config.js) and update `resume.url`:
   ```js
   resume: {
     url: "./assets/Nalin_Tuscano_Resume.pdf",
     fileName: "Nalin_Tuscano_Resume.pdf",
   }
   ```

## Deployment

This is a static site with no build step required. Deploy directly to:
- **Vercel / Netlify:** Use the project root (`.`) as the publish/output directory.
- **GitHub Pages:** Push to a GitHub repository and enable **Settings → Pages → Deploy from a branch (`main` / root)**.
