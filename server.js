/**
 * EmojiForge — Express Backend
 * POST /api/convert  → upload PNGs, return base64-encoded emoji PNGs
 * POST /api/zip      → upload PNGs, return a ZIP of all emoji PNGs
 * GET  /api/health   → health check
 */

const express = require('express');
const multer = require('multer');
const sharp = require('sharp');
const archiver = require('archiver');
const path = require('path');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3200;
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 50 }, // 10MB per file, max 50 files
    fileFilter: (_, file, cb) => {
        const ok = /image\/(png|jpeg|jpg|gif|webp)/.test(file.mimetype);
        cb(ok ? null : new Error('Only PNG/JPEG/GIF/WebP images are supported'), ok);
    }
});

function getLanIp() {
    for (const ifaces of Object.values(os.networkInterfaces())) {
        for (const iface of ifaces) {
            if (iface.family === 'IPv4' && !iface.internal) return iface.address;
        }
    }
    return 'localhost';
}

app.use(express.static(path.join(__dirname, 'public')));

// ── Shared processing helper ──────────────────────────────────────────────────
async function processImage(buffer, { size = 128, fit = 'cover', bg = '#00000000' }) {
    const s = parseInt(size) || 128;
    const validSizes = [32, 64, 128];
    const finalSize = validSizes.includes(s) ? s : 128;

    const fitMap = { cover: 'cover', contain: 'contain', fill: 'fill' };
    const finalFit = fitMap[fit] || 'cover';

    return sharp(buffer)
        .resize(finalSize, finalSize, {
            fit: finalFit,
            position: 'center',
            background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .png({ compressionLevel: 9, adaptiveFiltering: true })
        .toBuffer();
}

// ── POST /api/convert ─────────────────────────────────────────────────────────
app.post('/api/convert', upload.array('images', 50), async (req, res) => {
    if (!req.files || !req.files.length) {
        return res.status(400).json({ error: 'No images uploaded.' });
    }

    const { size = '128', fit = 'cover' } = req.body;

    try {
        const results = await Promise.all(req.files.map(async file => {
            const processed = await processImage(file.buffer, { size, fit });
            const kb = (processed.byteLength / 1024).toFixed(1);
            const base = path.parse(file.originalname).name;
            return {
                filename: `${base}_emoji_${size}px.png`,
                original: file.originalname,
                sizeKB: parseFloat(kb),
                sizeStr: `${kb} KB`,
                data: processed.toString('base64')
            };
        }));
        res.json({ results });
    } catch (err) {
        console.error('Convert error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ── POST /api/zip ─────────────────────────────────────────────────────────────
app.post('/api/zip', upload.array('images', 50), async (req, res) => {
    if (!req.files || !req.files.length) {
        return res.status(400).json({ error: 'No images uploaded.' });
    }

    const { size = '128', fit = 'cover' } = req.body;

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="emojis_${size}px.zip"`);

    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.pipe(res);

    try {
        for (const file of req.files) {
            const processed = await processImage(file.buffer, { size, fit });
            const base = path.parse(file.originalname).name;
            archive.append(processed, { name: `${base}_emoji_${size}px.png` });
        }
        await archive.finalize();
    } catch (err) {
        console.error('ZIP error:', err);
        if (!res.headersSent) res.status(500).json({ error: err.message });
    }
});

// ── GET /api/health ───────────────────────────────────────────────────────────
app.get('/api/health', (_, res) => res.json({ ok: true }));

app.listen(PORT, () => {
    const lan = getLanIp();
    console.log(`\n🎨 EmojiForge`);
    console.log(`   Local   → http://localhost:${PORT}`);
    console.log(`   Network → http://${lan}:${PORT}\n`);
});
