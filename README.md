# Mohammed Maideen - Frontend Developer Portfolio

A high-performance, responsive personal portfolio website for **Mohammed Maideen**, Frontend Developer experienced in building responsive, modern web applications with **React.js**, **JavaScript**, **Tailwind CSS**, and **Bootstrap**. Skilled in developing reusable UI components, integrating REST APIs and payment gateways, and optimizing performance for seamless user experiences.

---

## 🚀 Quick Start (Running Locally)

### Option 1: Built-in Node.js Server
Zero external dependencies required (uses built-in Node.js modules):

```bash
npm start
```
or
```bash
node server.js
```
Then open your browser at **[http://localhost:3000](http://localhost:3000)**.

---

### Option 2: Direct Browser / Static Hosting
Open [index.html](file:///c:/Users/maide/OneDrive/Desktop/folio/index.html) directly:
- **VS Code Live Server**: Right-click `index.html` and select **Open with Live Server**.
- **Python**:
  ```bash
  python -m http.server 3000
  ```

---

## 📁 Project Structure

```text
folio/
├── index.html                  # Main portfolio single-page application
├── style.css                   # Custom theme styles & responsive enhancements
├── script.js                   # Interactive JS engine (preloader, menu, showcase, physics, filters)
├── robots.txt                  # Search engine crawler directives
├── favicon.ico                 # Site favicon
├── assets/
│   ├── img/                    # Images, icons, project previews, showcase screens
│   ├── vendor/                 # Local GSAP, ScrollTrigger, Lenis, Matter.js, fonts & CSS chunks
│   └── video/                  # Media assets
├── style/                      # Base theme styles
├── server.js                   # Lightweight zero-dependency local runner
├── package.json                # Project scripts & config
└── README.md                   # Documentation
```

---

## ✨ Features
- **Clean Architecture**: No React or Next.js flight dependencies; clean semantic HTML5, CSS3, and vanilla JS.
- **Interactive Components**:
  - Scroll/click-triggered preloader intro with reduced-motion support.
  - Sticky header navigation with copy-email pill and slide-out offcanvas menu drawer.
  - Interactive Matter.js physics tech-stack pills with drag-and-throw & replay controls.
  - Dual-device (desktop + mobile) GSAP ScrollTrigger case study showcase for Al-Riz Biriyani with full-view lightbox modal.
  - Filterable 14-project portfolio grid with sticky stacking cards.
  - Quick inquiry contact form, clipboard email copy, and floating scroll-to-top button.
