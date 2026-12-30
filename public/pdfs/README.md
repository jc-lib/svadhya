# Pre-Stored PDF Summaries

Place pre-generated PDF summaries in this folder so visitors can read and download them immediately with **zero API token usage**.

## Filename Convention
- Default edition (book's mother language): `<book-id>.pdf`
  - Example: `atomic-habits.pdf`
  - Example: `pather-panchali.pdf`
- Optional language-specific editions:
  - English: `<book-id>-en.pdf`
  - Bengali: `<book-id>-bn.pdf`

## How It Works
Svādhyā automatically scans this folder on `/api/stored-pdfs`. Whenever a matching PDF exists for a book, the Book Details page displays a **Read PDF Summary** button with an inline viewer and download link — no API call is triggered.
