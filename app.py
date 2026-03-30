"""
app.py - Main Flask Application
Secret Santa Web Application backend handling routes and request processing
"""

import os
import json
from datetime import datetime
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from utils.santa import generate_secret_santa, validate_assignment

app = Flask(__name__)
# Fixed secret key — using os.urandom() would wipe sessions on every restart
app.secret_key = os.environ.get("SECRET_KEY", "santa-secret-key-xmas-2024-do-not-share")

# Path to optional persistent data store
DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
HISTORY_FILE = os.path.join(DATA_DIR, "participants.json")


def load_history() -> list:
    """Load past Secret Santa sessions from the JSON file."""
    if os.path.exists(HISTORY_FILE):
        try:
            with open(HISTORY_FILE, "r") as f:
                return json.load(f)
        except (json.JSONDecodeError, IOError):
            return []
    return []


def save_to_history(participants: list, assignment: dict) -> None:
    """Save the current session data to the JSON history file."""
    os.makedirs(DATA_DIR, exist_ok=True)
    history = load_history()
    history.append({
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "participants": participants,
        "assignment": assignment
    })
    try:
        with open(HISTORY_FILE, "w") as f:
            json.dump(history, f, indent=2)
    except IOError:
        pass  # Non-critical – don't crash if file write fails


@app.route("/", methods=["GET"])
def index():
    """Render the home/input page."""
    return render_template("index.html")


@app.route("/generate", methods=["POST"])
def generate():
    """
    Process the submitted participant list and generate Secret Santa assignments.
    Accepts both form-encoded and JSON payloads.
    """
    # Support JSON (AJAX) and form submission
    if request.is_json:
        data = request.get_json()
        raw_names = data.get("participants", [])
        if isinstance(raw_names, str):
            raw_names = [n.strip() for n in raw_names.split(",")]
    else:
        raw_input = request.form.get("participants", "")
        raw_names = [n.strip() for n in raw_input.split(",")]

    # Clean names: remove empties and trim whitespace
    participants = [name.strip() for name in raw_names if name.strip()]

    # --- Validation ---
    if len(participants) < 2:
        error = "Please enter at least 2 participant names."
        if request.is_json:
            return jsonify({"success": False, "error": error}), 400
        return render_template("index.html", error=error, previous_input=", ".join(raw_names))

    # Detect duplicates (case-insensitive)
    lower_names = [n.lower() for n in participants]
    if len(lower_names) != len(set(lower_names)):
        # Auto-deduplicate
        seen = set()
        unique = []
        for name in participants:
            if name.lower() not in seen:
                seen.add(name.lower())
                unique.append(name)
        participants = unique

    # --- Generate Assignment ---
    try:
        assignment = generate_secret_santa(participants)
    except ValueError as e:
        error = str(e)
        if request.is_json:
            return jsonify({"success": False, "error": error}), 400
        return render_template("index.html", error=error)

    # Validate result
    if not validate_assignment(assignment):
        error = "Assignment generation failed. Please try again."
        if request.is_json:
            return jsonify({"success": False, "error": error}), 500
        return render_template("index.html", error=error)

    # Save to history
    save_to_history(participants, assignment)

    # Store in session for result page
    session["assignment"] = assignment
    session["participants"] = participants

    if request.is_json:
        return jsonify({
            "success": True,
            "assignment": assignment,
            "participants": participants
        })

    return redirect(url_for("result"))


@app.route("/result")
def result():
    """Render the results page with the generated assignments."""
    assignment = session.get("assignment")
    participants = session.get("participants")

    if not assignment:
        return redirect(url_for("index"))

    return render_template("result.html", assignment=assignment, participants=participants)


@app.route("/history")
def history():
    """Render the history page showing past Secret Santa sessions."""
    history_data = load_history()
    return render_template("history.html", history=list(reversed(history_data)))


@app.route("/api/generate", methods=["POST"])
def api_generate():
    """
    REST API endpoint for programmatic access.
    Accepts JSON body: {"participants": ["Alice", "Bob", "Charlie"]}
    """
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"success": False, "error": "Invalid JSON body"}), 400

    participants = data.get("participants", [])
    if not isinstance(participants, list) or len(participants) < 2:
        return jsonify({"success": False, "error": "Provide a list of at least 2 participants"}), 400

    participants = [str(p).strip() for p in participants if str(p).strip()]

    try:
        assignment = generate_secret_santa(participants)
    except ValueError as e:
        return jsonify({"success": False, "error": str(e)}), 400

    return jsonify({"success": True, "assignment": assignment})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
