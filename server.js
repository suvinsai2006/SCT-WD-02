const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve all files from the public folder
app.use(express.static('public'));

app.listen(PORT, () => {
  console.log('');
  console.log('Calculator App Started');
  console.log(`http://localhost:${PORT}`);
  console.log('Press Ctrl + C to stop');
  console.log('');
});