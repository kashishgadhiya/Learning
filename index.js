const express = require("express");
const { connectDB } = require("./db");
const { nPlusOneRead } = require("./controllers/readController");
const { nPlusOneWrite } = require("./controllers/writeController");

const PORT = process.env.PORT || 4000;

const app = express();

app.get("/n-plus-one/read", nPlusOneRead);
app.get("/n-plus-one/write", nPlusOneWrite);

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.log({ err });
    process.exit(1);
  });
