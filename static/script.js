// Get HTML elements
const noteInput = document.getElementById("noteInput");
const saveBtn = document.getElementById("saveBtn");
const notesContainer = document.getElementById("notesContainer");
const noteCount = document.getElementById("noteCount");
const message = document.getElementById("message");
const charCount = document.getElementById("charCount");


// Character counter
noteInput.addEventListener("input", function () {
    charCount.textContent = noteInput.value.length + " characters";
});


// Save Note Function
async function saveNote() {

    const content = noteInput.value.trim();

    // Check empty note
    if (content === "") {
        message.textContent = "Please write something before saving.";
        message.style.color = "red";
        return;
    }

    // Disable button while saving
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    try {

        // Send note to Flask backend
        const response = await fetch("/save-note", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                content: content
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to save note.");
        }

        // Clear input
        noteInput.value = "";
        charCount.textContent = "0 characters";

        // Show success message
        message.textContent = result.message;
        message.style.color = "green";

        // Reload notes from database
        await loadNotes();

    } catch (error) {

        message.textContent = error.message || "Something went wrong.";
        message.style.color = "red";

    } finally {

        saveBtn.disabled = false;
        saveBtn.textContent = "Save Note";

    }
}


// Load Notes Function
async function loadNotes() {

    try {

        const response = await fetch("/get-notes");

        if (!response.ok) {
            throw new Error("Unable to load notes.");
        }

        const notes = await response.json();

        // Clear existing notes
        notesContainer.innerHTML = "";

        // Update note count
        noteCount.textContent =
            notes.length + (notes.length === 1 ? " Note" : " Notes");

        // Show empty message
        if (notes.length === 0) {

            notesContainer.innerHTML = `
                <p class="empty-message">
                    No notes yet. Create your first note!
                </p>
            `;

            return;
        }

        // Display every saved note
        notes.forEach(function (note) {

            const card = document.createElement("div");
            card.className = "note-card";

            const content = document.createElement("p");
            content.textContent = note.content;

            const date = document.createElement("span");
            date.className = "note-date";
            date.textContent = "Saved on: " + note.created_at;

            card.appendChild(content);
            card.appendChild(date);

            notesContainer.appendChild(card);

        });

    } catch (error) {

        notesContainer.innerHTML = `
            <p class="empty-message">
                Could not load notes. Please refresh the page.
            </p>
        `;

        console.error(error);

    }
}


// Load saved notes when page opens
document.addEventListener("DOMContentLoaded", loadNotes);