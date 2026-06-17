# ☕ Coffee Rating Application

A full-stack web application that lets users discover and vote for their favorite coffee blends. Every vote is sent to a Flask backend, stored in SQLite, and reflected instantly on the UI — no page reload required.

---

## 🚀 Features

- **Live Voting System** — Click "Vote" on any coffee card to instantly increment its count.
- **Real-time UI Updates** — Vote counters, statistics, leaderboard, and Top Rated showcase all update live without refreshing the page.
- **Search & Filter** — Instantly search coffees by name or description.
- **Sort Options** — Sort by Most Voted, Least Voted, or Alphabetically.
- **Statistics Dashboard** — Displays total coffees, total votes cast, and the current champion.
- **Leaderboard** — Ranked list with animated progress bars and medal icons (🥇🥈🥉).
- **Top Rated Showcase** — Highlighted showcase card for the highest-voted coffee.
- **Warm Espresso UI** — Premium dark coffee-themed design with glassmorphism, micro-animations, and smooth hover effects.
- **Toast Notifications** — Subtle slide-in toasts confirm every vote action.
- **Persistent Database** — All votes are stored in SQLite and survive server restarts.

---

## 📂 Project Structure

```text
User Profile Card Generator/
│
├── backend/
│   ├── app.py          # Flask application entry point
│   ├── routes.py       # API Blueprint (GET /api/coffees, POST /api/vote, GET /api/stats)
│   ├── models.py       # SQLite DB connection, schema, seeding & CRUD helpers
│   └── database.db     # SQLite database (auto-generated on first run)
│
├── frontend/
│   ├── index.html      # Main dashboard layout
│   ├── style.css       # Espresso-theme design system + animations
│   ├── script.js       # Fetch, render, vote, search, sort, leaderboard logic
│   └── assets/
│       ├── espresso.png
│       ├── latte.png
│       ├── cappuccino.png
│       ├── americano.png
│       ├── mocha.png
│       └── cold_brew.png
│
└── README.md
```

---

## 🛠️ Prerequisites & Installation

### 1. Install Python 3.7+
```bash
python --version
```

### 2. Install Required Packages
```bash
pip install flask flask-cors
```

---

## 🏃 Run the Application

### Start the Backend
Navigate to the project root and run:
```bash
python backend/app.py
```
The server starts at **http://127.0.0.1:5000**

On first run, the database is automatically created and seeded with 6 coffees.

### Open the Frontend
Open your browser and visit:
👉 **http://127.0.0.1:5000**

---

## 📊 API Reference

### GET /api/coffees
Returns all coffees.
```json
[
  { "id": 1, "name": "Espresso", "description": "Strong and concentrated coffee", "image": "espresso.png", "votes": 0 }
]
```

### POST /api/vote
Vote for a coffee by ID.
```json
// Request
{ "coffee_id": 1 }

// Response
{ "success": true, "new_votes": 1 }
```

### GET /api/stats
Returns statistics and leaderboard data.
```json
{
  "total_coffees": 6,
  "total_votes": 42,
  "top_rated": { "id": 1, "name": "Espresso", "votes": 15 },
  "leaderboard": [ ... ]
}
```

---

## 🎨 Design System

| Token          | Value                  |
|----------------|------------------------|
| Font (Headers) | Playfair Display       |
| Font (Body)    | Plus Jakarta Sans      |
| Espresso Dark  | `#1a0a00`              |
| Amber Accent   | `#c8701a`              |
| Gold Highlight | `#f0b429`              |
| Cream Text     | `#fdf6ec`              |

---

Built with ❤️ using **Flask · SQLite · Vanilla CSS/JS**
