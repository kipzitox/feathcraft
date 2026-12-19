const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';
const distDir = path.join(__dirname, 'dist-tauri');

app.use(express.static(distDir));

app.get('/', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`feathcraft web server listening on http://${HOST}:${PORT}`);
});
