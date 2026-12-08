# Mechatronics Skills Self-Assessment

Static GitHub Pages site served from the root of `main`. Preview locally with a static HTTP server.

- `questions.json`: ordered categories and questions.
- `index.html`, `styles.css`, `app.js`: page structure, styling and assessment logic.

To update the questionnaire, edit `questions.json`. Keep existing question IDs permanent and unique. For a substantially changed skill, assign a new ID and mark the old question with `"active": false`. Retain inactive questions for interpreting historical assessments. Never reuse IDs.

Downloaded assessments are standalone HTML files containing an inert JSON payload in `script#assessment-data` (type `application/json`). The payload contains the assessment and a snapshot of the question bank. The format version tracks the data structure only. Import reads embedded data without executing the file. Reports embed all styles and rendering code and work offline. Keep the browser storage key stable.
