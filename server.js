const express = require("express");
const cors = require("cors");
const ytdl = require("ytdl-core");

const app = express();

app.use(cors());
app.use(express.static("public"));

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

app.get("/audio", async (req, res) => {
  let url = req.query.url;

  if (!url) return res.status(400).send("No URL");

  try {
    res.setHeader("Content-Type", "audio/mpeg");

    const stream = ytdl(url, {
      filter: "audioonly",
      quality: "highestaudio",
    });

    stream.pipe(res);

    stream.on("error", (err) => {
      console.log("Stream error:", err.message);
      res.end();
    });
  } catch (err) {
    console.log(err);
    res.status(500).send("Failed to stream");
  }
});

app.listen(3000, () =>
  console.log("SoundLab running 🎧 http://localhost:3000")
);