from flask import Flask, render_template, request, jsonify
import sqlite3
import os
from datetime import datetime

app = Flask(__name__)

# Store database outside OneDrive
DATABASE_FOLDER = os.path.join(
    os.environ["LOCALAPPDATA"], "QuickNote"
)

os.makedirs(DATABASE_FOLDER, exist_ok=True)

DATABASE = os.path.join(DATABASE_FOLDER, "notes.db")


# Database connection
def get_db_connection():
    conn = sqlite3.connect(DATABASE, timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 30000")
    return conn


# Create database table
def create_table():
    conn = get_db_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()


# Home page
@app.route("/")
def home():
    return render_template("index.html")


# Save note
@app.route("/save-note", methods=["POST"])
def save_note():
    data = request.get_json(silent=True)

    if not data or not data.get("content", "").strip():
        return jsonify({
            "success": False,
            "message": "Please enter a note."
        }), 400

    content = data["content"].strip()
    created_at = datetime.now().strftime("%d-%m-%Y %I:%M %p")

    conn = get_db_connection()

    try:
        cursor = conn.execute(
            "INSERT INTO notes (content, created_at) VALUES (?, ?)",
            (content, created_at)
        )

        note_id = cursor.lastrowid
        conn.commit()

    except sqlite3.Error:
        conn.rollback()
        raise

    finally:
        conn.close()

    return jsonify({
        "success": True,
        "message": "Note saved successfully!",
        "note": {
            "id": note_id,
            "content": content,
            "created_at": created_at
        }
    })


# Get all notes
@app.route("/get-notes", methods=["GET"])
def get_notes():
    conn = get_db_connection()

    try:
        notes = conn.execute(
            "SELECT * FROM notes ORDER BY id DESC"
        ).fetchall()

        return jsonify([
            {
                "id": note["id"],
                "content": note["content"],
                "created_at": note["created_at"]
            }
            for note in notes
        ])

    finally:
        conn.close()


if __name__ == "__main__":
    create_table()
    app.run(debug=True, use_reloader=False)