"""Generate lightweight entry points for the shared touch player."""
from pathlib import Path
root = Path(__file__).resolve().parents[1]
pages = {'': 'Learning Quest', 'stages': 'Choose a stage', 'learn/time': 'Time',
         'learn/equations': 'Equations', 'learn/english': 'English',
         'questions': 'Questions', 'quizzes': 'Quizzes', 'play': 'Play',
         'results': 'Results', 'progress': 'My stars', 'grown-ups': 'Grown-ups'}
for slug, title in pages.items():
    page = root / slug / 'index.html'
    page.parent.mkdir(parents=True, exist_ok=True)
    base = '../' * len(Path(slug).parts) or './'
    page.write_text(f"""<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fffaf0">
<meta name="robots" content="noindex,nofollow">
<base href="{base}">
<title>{title} · Ninja Kitties</title>
<link rel="stylesheet" href="assets/site.css">

</head>
<body data-page="{slug}">
<main id="app" tabindex="-1"><noscript>Please turn on JavaScript to play.</noscript></main>
<dialog id="popup"></dialog>
<script src="assets/ui.js"></script>
<script src="assets/lessons.js"></script>
<script src="assets/bank.js"></script>
<script src="assets/rounds.js"></script>
<script src="assets/academy.js"></script>
</body></html>
""", encoding='utf-8')

