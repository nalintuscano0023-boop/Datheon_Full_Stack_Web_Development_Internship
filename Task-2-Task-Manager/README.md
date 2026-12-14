# TaskFlow — Dynamic Task Manager

Task 2 of the **Datheon Full Stack Web Development Internship (Batch 01)**.

TaskFlow is a responsive, zero-dependency productivity web application built with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** using browser `localStorage` for persistent state.

## Features

- **Full CRUD Operations**
  - **Create:** Add tasks with a required title, category (`Work`, `Personal`, or `Study`), and optional due date.
  - **Read:** Organized task cards displaying title, category badge, formatted due date, and completion state.
  - **Update:** Edit existing task titles, categories, and due dates in an accessible modal dialog; toggle tasks between active and completed with smooth checkmark and strikethrough animations.
  - **Delete:** Remove individual tasks through an explicit delete confirmation dialog.
- **Filtering & Quick Search**
  - Filter instantly by **All**, **Active**, and **Completed**.
  - Live search by task title with a quick clear button.
  - Contextual empty states with a one-click filter reset when no tasks match.
- **Due-Date Indicators**
  - Clear visual indicators for **Overdue**, **Due today**, and **Upcoming** tasks using local calendar dates.
- **Drag-and-Drop Reordering**
  - Reorder tasks via HTML5 drag-and-drop (or `Up` / `Down` arrow keys on the drag handle), persisted in `localStorage`.
- **Task Counts & Theme Toggle**
  - Live counters for **Total**, **Active**, and **Done** tasks.
  - Persistent **Light** and **Dark** theme toggle (respects system preference on first visit).
- **Safe `localStorage` Persistence**
  - Implements `saveToLocalStorage()` and `loadFromLocalStorage()` with JSON validation, task sanitization, and graceful error handling.

## Project Structure

```text
Task 2 - Task Manager/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── app.js
└── README.md
```

## Running Locally

Because the app uses pure HTML, CSS, and Vanilla JavaScript with no build step or backend:

1. **Direct open:** Double-click `index.html` (or open it in any modern browser).
2. **Or serve via a local static server (recommended):**
   ```bash
   python -m http.server 8080
   ```
   Then visit `http://localhost:8080` in your browser.
