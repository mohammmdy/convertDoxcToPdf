const express = require("express");
const topdf = require("docx2pdf-converter");
const multer = require("multer");
const path = require("path");
const cors = require("cors");
const fsN = require("fs/promises");
const os = require("os");
const dotenv = require("dotenv");


dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
// app.use(express.json());

const upload = multer({ dest: "uploads/" });

app.post("/conServices/convert", upload.single("file"), async (req, res) => {
    const requestId = Date.now().toString();
    const requestFolder = path.join(__dirname, "uploads", requestId);

    try {
        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded" });
        }
        await fsN.mkdir(requestFolder, { recursive: true });

        const inputPath = req.file.path;
        const originalName = req.file.originalname;
        // const pdfName = path.parse(originalName).name + ".pdf";
        const pdfName = "ContractTemplate.pdf";
        const pdfPath = path.join(requestFolder, pdfName);

        await topdf.convert(inputPath, pdfPath);

        const pdfBuffer = await fsN.readFile(pdfPath);
        const base64Pdf = pdfBuffer.toString("base64");

        res.on("finish", async () => {
            try {
                await fsN.rm(requestFolder, { recursive: true, force: true });
                await fsN.rm(inputPath, { force: true }); 
                console.log("Cleanup done");
            } catch (err) {
                console.error("Cleanup error:", err);
            }
        });

        res.json({
            fileName: pdfName,
            mimeType: "application/pdf",
            fileData: base64Pdf,
        });

    } catch (err) {
        // Clean up on error too
    try {
        await fsN.rm(requestFolder, { recursive: true, force: true });
        await fsN.rm(inputPath, { force: true });
    } catch {}
    
    console.error("Conversion error:", err);
    res.status(500).json({ error: "Conversion failed" });
    }
});


app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});