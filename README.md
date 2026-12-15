# rmjm1729.github.io

Plain HTML and CSS. No build step, no Jekyll.

## Putting it live

Copy everything in this folder into the repo root, replacing the old `index.html`, and keep your existing `notes/QFT.pdf`. Commit and push. The empty `.nojekyll` file tells GitHub Pages to serve the files as they are.

## Previewing

Double-clicking `index.html` works (equations need an internet connection, because KaTeX loads from a CDN). For the real thing, as GitHub will serve it, run this in the folder:

    python -m http.server 8000

and go to http://localhost:8000. On Windows you can also just double-click `preview.bat`.

## Layout

    index.html                      home
    notes/index.html                list of notes (the PDFs sit next to it)
    blog/index.html                 list of posts
    blog/<name>/index.html          one post per folder
    projects/index.html             list of projects
    quizzing/, music/, wiki/        one index.html each
    assets/css/style.css            all the styling
    assets/js/site.js               theme switch, background, margin notes, maths
    templates/                      starting points for a post and a project (delete if you like)

## Adding things

- Post: copy `templates/post.html` to `blog/<name>/index.html` and edit it. Then add one line to `blog/index.html` and one to "Recently" on `index.html`.
- Note: add an `<li>` to `notes/index.html` (there is a comment showing where) and put the PDF in `notes/`.
- Project: copy `templates/project.html`, and list it on `projects/index.html`.
- Maths: `\( ... \)` inline and `\[ ... \]` displayed, on any page that loads the three KaTeX lines in `<head>`. The home page and the sample post already do.
- The menu is repeated in each page's `<header>`. Adding a section means adding one link to every page.
- The light/dark button is the half-filled circle at the right of the top bar. Your choice is remembered per browser.
- The faint background is a torus of coupled circle maps with winding number 17/29 (`lattice()` in `site.js`). It starts from random phases. One iteration of the map takes `STEP` ms, and `STEP` is 1000 at the top of that block; `omega`, `K` and `eps` are there too. The mouse puts random phases on the sites under it. It stays still if the browser asks for reduced motion. To remove it, delete the `<canvas id="bg">` line from each page.
- Text is set in Latin Modern Roman (the LaTeX font), from `assets/fonts/`. It is released under the GUST Font License, see the README in that folder.
- The two notes links on the home page point to `notes/QFT.pdf` and `notes/NLD.pdf`. Put the PDFs in the `notes/` folder with those names, or change the links in `index.html`.
