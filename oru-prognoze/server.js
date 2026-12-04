const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const METEO_API = "https://api.meteo.lt/v1";
const FILES = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/style.css": ["style.css", "text/css; charset=utf-8"],
  "/script.js": ["script.js", "text/javascript; charset=utf-8"],
};

http
  .createServer(async (req, res) => {
    const url = req.url.split("?")[0];

    if (url.startsWith("/api/")) {
      try {
        const apiRes = await fetch(METEO_API + url.slice(4));
        res.writeHead(apiRes.status, {
          "Content-Type": "application/json; charset=utf-8",
          "Access-Control-Allow-Origin": "*",
        });
        res.end(await apiRes.text());
      } catch (err) {
        res.writeHead(502, { "Access-Control-Allow-Origin": "*" });
        res.end("Meteo API nepasiekiamas");
      }
      return;
    }

    const file = FILES[url];
    if (!file) {
      res.writeHead(404);
      res.end("Nerasta");
      return;
    }
    fs.readFile(path.join(__dirname, file[0]), (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end("Klaida");
        return;
      }
      res.writeHead(200, { "Content-Type": file[1] });
      res.end(data);
    });
  })
  .listen(PORT, () => console.log(`Atidarykite http://localhost:${PORT}`));
