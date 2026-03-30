# 🎅 Secret Santa Generator

A **full-stack web application** built with **Python Flask** that randomly assigns Secret Santa gift pairs — guaranteed fair, no self-assignments, no duplicates.

---

## ✨ Features

| Feature | Details |
|---|---|
| 🎲 Smart Algorithm | Sattolo-cycle derangement — mathematically guaranteed no self-assignment |
| 👥 Dynamic Input | Add participants one-by-one or paste a comma-separated list |
| 📋 Results View | Beautiful card grid + togglable table view |
| 📜 History | Every session is saved to `data/participants.json` |
| 📋 Copy & Print | One-click copy to clipboard or browser print |
| 🌙 Dark Mode | Premium festive dark UI with snowflake animations |
| 📱 Responsive | Works on desktop, tablet, and mobile |
| 🔌 REST API | Programmatic access via `/api/generate` |

---

## 📁 Project Structure

```
secret-santa-app/
│
├── app.py                    # Flask routes & application entry point
├── requirements.txt          # Python dependencies
├── README.md                 # This file
│
├── templates/
│   ├── index.html            # Home / participant input page
│   ├── result.html           # Assignment results page
│   └── history.html          # Past sessions page
│
├── static/
│   ├── css/style.css         # Dark-mode festive stylesheet
│   └── js/script.js          # Frontend interactivity
│
├── utils/
│   ├── __init__.py
│   └── santa.py              # Core Secret Santa algorithm
│
└── data/
    └── participants.json     # Persistent session history (auto-created)
```

---

## 🚀 Setup & Running

### 1. Clone / navigate to the project folder

```powershell
cd "C:\Users\Nita\OneDrive\Desktop\Santa"
```

### 2. Create and activate a virtual environment

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```powershell
pip install -r requirements.txt
```

### 4. Run the application

```powershell
python app.py
```

### 5. Open in your browser

```
http://127.0.0.1:5000
```

---

## ⚙️ Application Flow

```
User enters names  →  POST /generate  →  santa.py algorithm
                                              ↓
                               Shuffle + validate (no self-assign)
                                              ↓
                         Save to data/participants.json (history)
                                              ↓
                                  Render result.html
```

---

## 🧠 Algorithm Details (`utils/santa.py`)

The core algorithm uses a **Sattolo cycle** — a variant of the Fisher-Yates shuffle that guarantees a **single-cycle derangement** (no element maps to itself):

```python
def _sattolo_cycle(participants):
    items = participants[:]
    n = len(items)
    for i in range(n - 1, 0, -1):
        j = random.randint(0, i - 1)   # Note: i-1, not i
        items[i], items[j] = items[j], items[i]
    return {participants[i]: items[i] for i in range(n)}
```

The primary `generate_secret_santa()` first tries a fast random shuffle with retry logic, then falls back to the guaranteed Sattolo cycle if needed.

---

## 🔌 REST API

### `POST /api/generate`

Generate assignments programmatically.

**Request:**
```json
{
  "participants": ["Alice", "Bob", "Charlie", "Diana"]
}
```

**Response:**
```json
{
  "success": true,
  "assignment": {
    "Alice": "Charlie",
    "Bob": "Diana",
    "Charlie": "Alice",
    "Diana": "Bob"
  }
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Provide a list of at least 2 participants"
}
```

---

## ✅ Validation Rules

- Minimum **2** participants required
- Empty names are automatically ignored
- Whitespace is trimmed from all names
- **Duplicate names** (case-insensitive) are auto-deduplicated
- Assignment is validated post-generation for correctness

---

## 🧪 Test Cases

| Scenario | Expected Result |
|---|---|
| 2 participants | Valid swap assignment |
| 3 participants | Valid derangement |
| 10+ participants | Fast Sattolo cycle |
| Duplicate names | Auto-deduplication, then assign |
| 1 participant | Error: need at least 2 |
| Empty input | Error: enter names |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.x + Flask |
| Frontend | HTML5 + Vanilla CSS + Vanilla JS |
| Storage | JSON file (`data/participants.json`) |
| Fonts | Google Fonts – Outfit |

---

## 📄 License

MIT — free to use and modify.
