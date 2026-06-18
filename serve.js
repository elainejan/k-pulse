const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const port = 5500;

const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

http
  .createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split("?")[0]);

    if (urlPath === "/api/admin-groups" && req.method === "POST") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
      });

      req.on("end", () => {
        try {
          const group = JSON.parse(body);
          const target = path.join(root, "data-admin-groups.js");

          fs.readFile(target, "utf8", (readErr, currentData) => {
            let groups = [];
            if (!readErr) {
              const match = currentData.match(/export const adminGroups = ([\s\S]*?);/);
              if (match) {
                groups = JSON.parse(match[1]);
              }
            }

            groups.push(group);
            const fileContents = `export const adminGroups = ${JSON.stringify(groups, null, 2)};\n`;

            fs.writeFile(target, fileContents, (err) => {
              if (err) {
                res.writeHead(500, { "Content-Type": "text/plain" });
                res.end("Failed to save group");
                return;
              }
              res.writeHead(200, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ success: true }));
            });
    const filePath = path.join(root, urlPath === "/" ? "/index.html" : urlPath);

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }

      res.writeHead(200, {
        "Content-Type": types[path.extname(filePath)] || "text/plain",
      });
      res.end(data);
    });
  })
  .listen(port, () => {
    console.log(`K-Pulse running at http://localhost:${port}`);
  });
