// Petit serveur local : MetaMask ne fonctionne pas avec une page ouverte en file://
const http = require("http");
const fs = require("fs");
const path = require("path");

const files = { "/": "index.html", "/index.html": "index.html", "/config.js": "config.js" };

http
  .createServer((req, res) => {
    const file = files[req.url.split("?")[0]];
    if (!file) return res.writeHead(404).end("Introuvable");
    const type = file.endsWith(".js") ? "text/javascript" : "text/html";
    res.writeHead(200, { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "no-store" });
    fs.createReadStream(path.join(__dirname, "..", "web", file)).pipe(res);
  })
  .listen(8000, "127.0.0.1", () => console.log("Page disponible sur http://localhost:8000"));
