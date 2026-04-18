const express = require("express");
const path = require("path");
const fs = require("fs");
const mm = require("music-metadata");

const app = express();

app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const stationStates = {};

function shuffleArray(array) {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

async function buildStationPlaylist(stationName) {
  const folderPath = path.join(__dirname, "uploads", "stations", stationName);
  const files = await fs.promises.readdir(folderPath);

  const songFiles = files.filter((file) => file.toLowerCase().endsWith(".mp3"));

  const songsWithMeta = [];

  for (const file of songFiles) {
    const fullPath = path.join(folderPath, file);
    const publicPath = `/uploads/stations/${stationName}/${file}`;

    const metadata = await mm.parseFile(fullPath);
    const duration = Math.floor(metadata.format.duration || 0);

    songsWithMeta.push({
      path: publicPath,
      duration: duration
    });
  }

  const shuffled = shuffleArray(songsWithMeta);

  stationStates[stationName] = {
    startedAt: Date.now(),
    playlist: shuffled
  };
}



app.get("/api/stations", async (req, res) => {
  try {
    const stationsPath = path.join(__dirname, "uploads", "stations");
    const items = await fs.promises.readdir(stationsPath, { withFileTypes: true });

    const stations = [];

    for (const item of items) {
      if (!item.isDirectory()) continue;

      const stationName = item.name;
      const stationFolder = path.join(stationsPath, stationName);
      const files = await fs.promises.readdir(stationFolder);

      const hasMp3 = files.some(file => file.toLowerCase().endsWith(".mp3"));

      if (hasMp3) {
        stations.push(stationName);
      }
    }

    res.json(stations);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error reading stations" });
  }
});

app.get("/api/radio-state/:station", async (req, res) => {
  try {
    const stationName = req.params.station;

    if (!stationStates[stationName]) {
      await buildStationPlaylist(stationName);
    }

    res.json(stationStates[stationName]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error reading station" });
  }
});

app.listen(3000, () => {
  console.log("Server läuft auf http://localhost:3000");
});