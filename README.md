# Aditya Raj Gupta: portfolio

My portfolio website. The top of the page is Kampala, the city of seven hills, with one hill for each language I write. The sky follows the real time in Kampala, and visitors can drag the slider to change it.

Live: https://adityaraj8118.github.io/PORTFOLIO/

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![C++](https://img.shields.io/badge/C%2B%2B-00599C?style=for-the-badge&logo=cplusplus&logoColor=white)
![Kotlin](https://img.shields.io/badge/Kotlin-7F52FF?style=for-the-badge&logo=kotlin&logoColor=white)
![Dart](https://img.shields.io/badge/Dart-0175C2?style=for-the-badge&logo=dart&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-777BB4?style=for-the-badge&logo=php&logoColor=white)

![Home page](images/share.jpg)

## What's on the page

- **Home:** seven hills, a flock of birds that avoids the mouse, a boda boda, and a sky that changes from dawn to night
- **Work:** eight projects as billboards along a road. Scrolling drives the boda boda past them; on phones you swipe
- **Languages:** the same small program in seven languages, with the real source code. Visitors can type their name and get their own hill
- **About:** my background and a portrait printed in dots
- **Contact:** a form that opens WhatsApp or email with the message filled in

## Where each language is used

| Language | Job |
| --- | --- |
| HTML, CSS, JavaScript | The website and its animations |
| C++ | `engine/engine.cpp` shapes the hills, flies the birds and works out the visitor's hill. Compiled to a 2 KB WebAssembly file |
| Python | `tools/build.py` runs and checks the lab, compiles the C++ and turns the portrait into dots |
| PHP | `php/contact.php` sends the contact form by email on hosting that runs PHP |
| Kotlin, Dart | Their versions of the lab program in `lab/` |

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. There is nothing to install.

## Folders

```
index.html            All the text on the page
css/style.css         Colours, type and layout
js/config.js          WhatsApp number, email, language notes (edit this one)
js/scene.js           Hills, sky, birds and boda boda
js/main.js            Work road, languages, dot portrait, contact form
js/engine.js          Loads the C++ engine, with a JavaScript fallback
engine/engine.cpp     C++ source of the engine
lab/                  The same program in every language
php/contact.php       Optional email handler
tools/build.py        Rebuilds data/ and js/engine.wasm.js
images/, fonts/       Pictures and fonts, all served from this repository
```

## Change things

- **Text and projects:** edit `index.html`. Each project is one `<article class="board">`.
- **Phone, email, language notes:** edit `js/config.js`. The contact links in `index.html` need the same change.
- **Photo:** replace `images/portrait.png` (square, transparent background) and `images/portrait.webp`, then run the build.
- **Lab or C++ code:** run the build after editing:

```bash
pip install pillow ziglang
python3 tools/build.py
```

The build also needs Node, g++, PHP, Java, Kotlin and Dart. It stops if any language gives a different answer.

## Contact form with PHP

GitHub Pages does not run PHP, so there the form opens WhatsApp or the visitor's mail app. On PHP hosting, set `contactEndpoint: "php/contact.php"` in `js/config.js` and the form sends the email itself.

## Licences

The fonts Anybody, Hanken Grotesk and JetBrains Mono use the SIL Open Font License. Project screenshots belong to their owners.
