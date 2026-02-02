const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const axios = require("axios");
const sharp = require("sharp");

const app = express();
const upload = multer({ dest: "uploads/" });

const OUTPUT_DIR = path.join(__dirname, "output");
const WATERMARK_TEXT = "Flower Emporium Kuwait";

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR);
}

app.use(express.static("public"));

app.post("/upload-csv", upload.single("csv"), (req, res) => {
  const csvPath = req.file.path;
  const rows = [];

  fs.createReadStream(csvPath)
    .pipe(csv({ headers: false }))
    .on("data", (row) => rows.push(row))
    .on("end", async () => {
      rows.shift(); // skip header

      let lastImageUrl = null;
      let generatedCount = 0;

      for (let i = 0; i < rows.length; i++) {
        try {
          let imageName = rows[i][1];   // Column B
          let imageUrl = rows[i][31];   // Column AF

          // Carry forward image for Shopify variants
          if (imageUrl && imageUrl.startsWith("http")) {
            lastImageUrl = imageUrl;
          } else {
            imageUrl = lastImageUrl;
          }

          if (!imageUrl) continue;

          if (!imageName || imageName.trim() === "") {
            imageName = `image_row_${i + 2}`;
          }

          const safeName = path.parse(imageName).name;
          const outputPath = path.join(
            OUTPUT_DIR,
            `${safeName}_${i + 2}.png`
          );

          const response = await axios.get(imageUrl, {
            responseType: "arraybuffer"
          });

          const watermarkSvg = Buffer.from(`
            <svg width="300" height="40">
              <text x="100%" y="50%"
                font-size="22"
                fill="white"
                opacity="0.4"
                text-anchor="end"
                dominant-baseline="middle"
                font-family="Arial">
                ${WATERMARK_TEXT}
              </text>
            </svg>
          `);

          await sharp(response.data)
            .composite([
              { input: watermarkSvg, gravity: "southeast" }
            ])
            .png()
            .toFile(outputPath);

          generatedCount++;
          console.log(`✅ Generated: ${path.basename(outputPath)}`);

        } catch (err) {
          console.error(`❌ Error on row ${i + 2}:`, err.message);
        }
      }

      fs.unlinkSync(csvPath);
      res.send(`✅ Done! ${generatedCount} images generated → check output folder`);
    });
});

app.listen(3000, () => {
  console.log("🚀 Server running at http://localhost:3000");
});









// const express = require("express");
// const multer = require("multer");
// const fs = require("fs");
// const path = require("path");
// const csv = require("csv-parser");
// const axios = require("axios");
// const sharp = require("sharp");

// const app = express();
// const upload = multer({ dest: "uploads/" });

// const OUTPUT_DIR = path.join(__dirname, "output");
// const WATERMARK_TEXT = "Flower Emporium Kuwait";

// if (!fs.existsSync(OUTPUT_DIR)) {
//   fs.mkdirSync(OUTPUT_DIR);
// }

// app.use(express.static("public"));

// app.post("/upload-csv", upload.single("csv"), (req, res) => {
//   const csvPath = req.file.path;
//   const rows = [];

//   fs.createReadStream(csvPath)
//     .pipe(csv({ headers: false }))
//     .on("data", (row) => rows.push(row))
//     .on("end", async () => {

//       rows.shift(); // remove header row

//       let lastImageUrl = null;
//       let generatedCount = 0;

//       for (let i = 0; i < rows.length; i++) {
//         try {
//           let imageName = rows[i][1];   // Column B
//           let imageUrl = rows[i][31];   // Column AF

//           // 🔁 Carry forward image URL (Shopify fix)
//           if (imageUrl && imageUrl.startsWith("http")) {
//             lastImageUrl = imageUrl;
//           } else {
//             imageUrl = lastImageUrl;
//           }

//           if (!imageUrl) {
//             console.log(`⚠️ No image URL at row ${i + 2}`);
//             continue;
//           }

//           // 🔑 Auto-generate name if empty
//           if (!imageName || imageName.trim() === "") {
//             imageName = `image_row_${i + 2}`;
//           }

//           const safeName = path.parse(imageName).name;
//           const outputPath = path.join(
//             OUTPUT_DIR,
//             `${safeName}_${i + 2}.png`
//           );

//           const response = await axios.get(imageUrl, {
//             responseType: "arraybuffer"
//           });

//           // ✅ SMALL watermark SVG (works for all image sizes)
//           const watermarkSvg = Buffer.from(`
//             <svg width="300" height="40">
//               <text x="100%" y="50%"
//                 font-size="22"
//                 fill="white"
//                 opacity="0.4"
//                 text-anchor="end"
//                 dominant-baseline="middle"
//                 font-family="Arial">
//                 ${WATERMARK_TEXT}
//               </text>
//             </svg>
//           `);

//           await sharp(response.data)
//             .composite([
//               {
//                 input: watermarkSvg,
//                 gravity: "southeast"
//               }
//             ])
//             .png()
//             .toFile(outputPath);

//           generatedCount++;
//           console.log(`✅ Generated: ${path.basename(outputPath)}`);

//         } catch (err) {
//           console.error(`❌ Error on row ${i + 2}:`, err.message);
//         }
//       }

//       fs.unlinkSync(csvPath);

//       res.send(`✅ DONE: ${generatedCount} images generated. Check output folder.`);
//     });
// });

// app.listen(3000, () => {
//   console.log("🚀 Server running at http://localhost:3000");
// });
