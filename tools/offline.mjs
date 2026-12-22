import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const read = (name) => readFileSync("docs/" + name, "utf8");
let html = read("index.html")
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, src) =>
      '<script type="module">' +
      read(src).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/,
    (_, src) => "<style>" + read(src) + "</style>",
  );
if (html.includes("./assets/")) throw Error("Unresolved assets in HTML");
const notices = [
  "mediapipe-license.txt",
  ...readdirSync("docs/licenses").map((n) => "licenses/" + n),
]
  .map((file) => file + "\n" + read(file))
  .join("\n\n");
html = html.replace(
  "</body>",
  () =>
    '<template id="licenses"><pre>' +
    notices.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
    "</pre></template></body>",
);
writeFileSync("ELIZA.html", html);
