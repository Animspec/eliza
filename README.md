# ELIZA • An AnimSpec experiment

[![Code license Apache 2.0](https://img.shields.io/badge/code-Apache--2.0-blue)](LICENSE) [![Teaching materials CC BY 4.0](https://img.shields.io/badge/teaching_materials-CC_BY_4.0-007568)](#licensing-and-reuse)

[**Talk to ELIZA**](https://animspec.github.io/eliza/) · [AI guide](https://animspec.github.io/eliza/llms.txt)

A playable exhibit inspired by Joseph Weizenbaum’s ELIZA at MIT. Talk to a rule-based chatbot, inspect an answer and remix the sentence that produced it. The animated face and the small English script are original interpretations. The historical interface was text-based.

![The interactive terminal](public/terminal.jpg)

## Try it

1. Choose “I feel like my friends ignore me.” Watch the portrait and waveform react.
2. Open **Why this reply?** The script matches “I feel like”, changes “my” to “your” and “me” to “you”, then inserts the remaining phrase into a question.
3. Expand **Remix the reply**. Type `Suppose *. How would that feel?` to preview a new template. This edit stays in the inspector.
4. Send the original line again. The choice of template rotates. Try “My sister moved away” followed by “hmm” to uncover the one-use memory.
5. Try “AnimSpec” or “Turing”. Pause the portrait to get instant replies. Keyboard sounds are opt-in. Download a transcript if you want to keep it.

![The rule inspector](screenshots/inspector.jpg)

## Switch the screen

![Six native AnimSpec display modes](screenshots/displays.jpg)

Open **Portrait** beside the pause button. The selector changes the render while keeping the conversation, draft and rule history intact. The default is the original portrait. Link directly to a mode by appending `?display=terminal`, for example, to the site URL. Only the mode name is read from the URL.

| Selection | URL value | What drives it |
| --- | --- | --- |
| Portrait | portrait | ELIZA portrait plugin and a native wave |
| Terminal | terminal | The code-block layer types your draft, then ELIZA’s reply. The newest lines fit the available space and the transcript keeps the full text. |
| Digital rain | rain | The rain layer streams the letters of the current draft or answer. |
| Hypercube | hypercube | A four-dimensional wireframe rotates through the xw plane. |
| Horizon | horizon | A gridhorizon sunset pulses during a reply. |
| Oscilloscope | scope | Three lissajous traces follow the waveform. |
| Globe | globe | A mesh3d point cloud rotates using 540 fixed spherical coordinates. |
| Auto | auto | The rule inspector’s keyword selects the next scene. Try a dream, a computer, a feeling or a memory. |

Auto starts in Portrait. Rules without an assigned scene cycle through Globe, Terminal and Portrait by turn number. The pause button freezes movement while letting the screen update for new text. No display choice changes the conversation rules. See `src/screens.ts` for the AnimSpec layers, scene selection and text wrapping.

## Run locally

Use Node.js 24 and npm. The static build is already in `docs/`. To serve that build without installing Node dependencies, run `python3 -m http.server 4173 --directory docs --bind 127.0.0.1` and open http://127.0.0.1:4173/.

For development, run the following from the project root.

```sh
npm ci
npm test
npm run dev
```

Run `npm run offline` to type-check, rebuild `docs/` and make a self-contained `ELIZA.html` with the script, fonts, styles, face geometry and license notices embedded. The standalone version can be opened directly. It requires no external assets. Links to other projects and the paper open external pages.

## GitHub Pages

The static site is built into `docs/` using relative asset paths. Run `npm run offline` and `npm test` after making changes, then include the updated `docs/` folder in the commit. No API keys or server-side application are required.

GitHub Pages serves the root of the dedicated `gh-pages` branch. Pushing to `main` alone does not update the live site. To publish a tested build, commit the rebuilt files to `main`, then run these commands at the repository root in a POSIX shell.

```sh
git push origin main &&
git fetch origin gh-pages &&
tree=$(git rev-parse main:docs) &&
release=$(git commit-tree "$tree" -p origin/gh-pages -m "Publish ELIZA from $(git rev-parse --short main)") &&
git push origin "$release:refs/heads/gh-pages"
```

The release commit reuses the exact tree from `main:docs` and keeps the existing Pages history. Check the [deployment](https://github.com/Animspec/eliza/actions) and verify a reply on the live site.

## How it works

- **src/engine.ts** contains the priority-ordered English regex rules. Each rule can have several answers. An asterisk inserts the reflected phrase. A single previous topic can be recalled once when nothing matches. Session resets also reset the counters. Responses can be repetitive and grammatically awkward. This is an educational demonstration, unsuitable for counseling or crisis support.
- **src/portrait.ts** registers an external AnimSpec primitive, projects a 3D mesh through a software depth buffer, then draws visible contours. The native AnimSpec wave layer shares the same SignalFrame. Seed 1966, frame index, conversation state and character code drive animation at 24 frames per second. The same inputs produce the same signals. Timing of live typing and browser rasterization can vary.
- **src/browser.ts**, **src/platform.ts** and **vite.config.js** connect the installed AnimSpec 1.1.1 interpreter and plugin registry to browser canvas and font APIs. The bridge depends on specific package internals. Retest imports and validation before upgrading. No engine repository changes are required.
- **src/main.ts** manages accessible controls, plain-text transcript export, the inspector, optional Web Audio clicks and reduced motion. The app keeps messages in memory. No microphone, camera, cookies, remote chat service, analytics, storage or API keys are needed.
- To add a new script rule, insert the phrase and responses into the ordered list. Include an example, a priority collision and an empty-tail test in **tests/eliza.test.ts**. Keep wording respectful and test the reflection aloud.

## History and credits

Read [Weizenbaum’s 1966 paper in Communications of the ACM](https://doi.org/10.1145/365153.365168) for the original program and its DOCTOR script. This project uses a new script and does not claim transcript fidelity.

The [MediaPipe canonical face model](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/modules/face_geometry/data/canonical_face_model.obj) is distributed under Apache 2.0. The checked-in mesh contains rounded coordinates, indexed triangles and an added cranium and neck. To regenerate, download that OBJ and run `python3 tools/mesh.py path/to/canonical_face_model.obj` from this folder. The runtime needs no tracking library or face capture.

Explore [AnimSpec](https://github.com/Animspec/animspec), the [Character Guide](https://animspec.github.io/character-guide/) and [Video Director](https://animspec.github.io/video-director/).

## Licensing and reuse

Original exhibit software, including the new conversation rules, uses [Apache 2.0](LICENSE). The [portrait plugin](src/portrait.ts) keeps its [MIT license](public/licenses/credits.txt). The adapted face mesh retains the [MediaPipe Apache 2.0 terms](public/mediapipe-license.txt). See [component credits](public/licenses/) for modifications, font and icon notices.

Original teaching text, walkthroughs and original exhibit artwork use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This grant excludes the historical ELIZA program, published papers, third-party elements and conversations supplied by visitors. Read the [offline credits](public/licenses/credits.txt) before sharing a copy.

When sharing code, include the [Apache license](LICENSE), retain applicable [notices](NOTICE) and mark modified files. For CC BY material, credit AnimSpec and any named creators, link to the source and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), keep existing notices and describe your changes.

These terms cover only rights the contributors can grant. Third-party materials retain their own terms. Identify the license and source of each community asset before reuse. Private and preview-only assets, including Juno, are excluded. AnimSpec logos and branding are reserved. Attribution does not imply endorsement.
