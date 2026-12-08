# Mechatronics Skills Self-Assessment

Static GitHub Pages site served from the root of `main`. Preview locally with a static HTTP server.

- `questions.json`: ordered categories and questions.
- `index.html`, `styles.css`, `app.js`: page structure, styling and assessment logic.

To update the questionnaire, edit `questions.json`. Keep existing question IDs permanent and unique. For a substantially changed skill, assign a new ID and mark the old question with `"active": false`. Retain inactive questions for interpreting historical assessments. Never reuse IDs.

Assessment JSON stores the date, answers keyed by question ID, and optional project examples with related question IDs. The format version tracks changes to the data structure only. Preserve import compatibility with earlier exports and the existing browser storage key. Export HTML reports with embedded styling so they can be opened offline.
