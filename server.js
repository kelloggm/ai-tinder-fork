const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3001;
const MIME = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".ico": "image/x-icon",
};

/**
 * Handles incoming HTTP requests by serving static files from the server directory.
 * Serves index.html for the root path. Returns 404 for missing files.
 * @param {http.IncomingMessage} req - The HTTP request object.
 * @param {http.ServerResponse} res - The HTTP response object.
 */
function handleRequest(req, res) {
  const url = req.url === "/" ? "/index.html" : req.url;
  const file = path.join(__dirname, url);
  const ext = path.extname(file);
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(data);
  });
}

const server = http.createServer(handleRequest);

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
