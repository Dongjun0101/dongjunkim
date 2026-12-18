# Dongjun Kim — personal homepage

Live at https://dongjun0101.github.io/dongjunkim/

## Editing in the browser (easiest)

Add `?edit` to the end of any page's address:

- Main page: https://dongjun0101.github.io/dongjunkim/?edit
- A blog post: https://dongjun0101.github.io/dongjunkim/blog/hello-world/?edit

Click any text to change it. On the main page, hover over a paper, news item, year or link
for **↑ ↓ / Duplicate / + Link / Delete** buttons (duplicate an existing paper to add a new one).
When done, click **Save** and follow the 3 steps it shows (open GitHub → paste → Commit).
The site updates about a minute later.

New blog post: open an existing post with `?edit`, rewrite it, click **Save as new post**,
then add a card for it on the main page (Blog tab → Duplicate a card → edit title, date, link).

## Files

- `index.html` — the whole main site (main / publications / blog tabs).
- `blog/<post-name>/index.html` — one folder per blog post. Images for a post go in the same folder.
- `images/profile.jpg` — profile photo (replace the file to change it).
- `edit.js` — the in-browser editor. Only loaded when the address contains `?edit`.
