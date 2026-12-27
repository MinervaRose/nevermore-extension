const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const files = new Map([
    ['/', ['preview/index.html', 'text/html; charset=utf-8']],
    ['/preview.js', ['preview/preview.js', 'text/javascript; charset=utf-8']],
    ['/preview.css', ['preview/preview.css', 'text/css; charset=utf-8']],
    ['/lifecycle.js', ['lifecycle.js', 'text/javascript; charset=utf-8']],
    ['/sound.js', ['sound.js', 'text/javascript; charset=utf-8']],
    ['/style.css', ['style.css', 'text/css; charset=utf-8']],
    ['/assets/nevermore-study.webp', ['assets/nevermore-study.webp', 'image/webp']],
    ['/assets/nevermore-raven-192.webp', ['assets/nevermore-raven-192.webp', 'image/webp']],
    ['/assets/nevermore-ambience.mp3', ['assets/nevermore-ambience.mp3', 'audio/mpeg']],
    ['/assets/nevermore-arrival.mp3', ['assets/nevermore-arrival.mp3', 'audio/mpeg']],
]);

http.createServer((request, response) => {
    const entry = files.get(new URL(request.url, 'http://127.0.0.1:8765').pathname);
    if (!entry) {
        response.writeHead(404);
        response.end();
        return;
    }
    const [file, contentType] = entry;
    response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
    fs.createReadStream(path.join(root, file)).pipe(response);
}).listen(8765, '127.0.0.1', () => {
    console.log('Nevermore preview: http://127.0.0.1:8765/');
});
