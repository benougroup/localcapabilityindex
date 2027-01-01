"""Generate lightweight entry points for the shared touch player."""
from pathlib import Path
root = Path(__file__).resolve().parents[1]
pages = {'teach/clock':'My day', 'teach/duration':'Time jumps', 'teach/words':'Past and to', 'teach/review':'Term 1 lessons', 'games/trail':'Cave games',
         'learn/humanities':'Humanities', 'learn/science':'New Science', '': 'Learning Quest', 'stages': 'Choose a stage', 'learn/time': 'Time',
         'learn/equations': 'Equations', 'learn/english': 'English',
         'questions': 'Questions', 'quizzes': 'Quizzes', 'play': 'Play',
         'results': 'Results', 'progress': 'My stars', 'grown-ups': 'Grown-ups'}
for slug, title in pages.items():
    page = root / slug / 'index.html'
    page.parent.mkdir(parents=True, exist_ok=True)
    base = '../' * len(Path(slug).parts) or './'
    trail_css = '<link rel="stylesheet" href="assets/chips.css">\n<link rel="stylesheet" href="assets/mini-games.css">' if slug == 'games/trail' else ''
    trail_games = '<script src="assets/snake.js"></script>\n<script src="assets/chips.js"></script>\n<script src="assets/mini-rounds.js"></script>\n<script src="assets/mini-games.js"></script>\n' if slug == 'games/trail' else ''
    if slug == 'teach/review':
        trail_css = '<link rel="stylesheet" href="assets/review.css">'
        trail_games = '<script src="assets/review-lessons.js"></script>\n<script src="assets/review-drag.js"></script>\n<script src="assets/review-calendar.js"></script>\n<script src="assets/review-thinking.js"></script>\n<script src="assets/review.js"></script>\n'
    page.write_text(f"""<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fffaf0">
<meta name="robots" content="noindex,nofollow">
<base href="{base}">
<title>{title} · Ninja Kitties</title>
<link rel="stylesheet" href="assets/site.css">
<link rel="stylesheet" href="assets/cave.css">
{trail_css}
</head>
<body data-page="{slug}">
<main id="app" tabindex="-1"><noscript>Please turn on JavaScript to play.</noscript></main>
<dialog id="popup"></dialog>
<script src="assets/ui.js"></script>
<script src="assets/lessons.js"></script>
<script src="assets/bank.js"></script>
<script src="assets/discover.js"></script>
<script src="assets/rounds.js"></script>
<script src="assets/teaching.js"></script>
<script src="assets/patrol.js"></script>
<script src="assets/arcade.js"></script>
{trail_games}<script src="assets/journey.js"></script>
<script src="assets/academy.js"></script>
</body></html>
""", encoding='utf-8')
