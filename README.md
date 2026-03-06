# EmojiForge 🎨

Convert PNG/JPEG/GIF/WebP images into perfectly square, Discord-ready emojis.

## Features
- 🖱️ Multi-file drag & drop (up to 50 images)
- 📐 Output sizes: **32 × 32**, **64 × 64**, **128 × 128** px
- ✂️ Crop modes: **Cover** (fill) · **Contain** (letterbox) · **Fill** (stretch)
- 👁️ Side-by-side before → after preview
- ⬇️ Per-image download + 📦 Download all as ZIP
- ✅ All output ≤ 256KB (Discord limit)

## Quick Start

```bash
npm install
npm start
```
Open [http://localhost:3200](http://localhost:3200)

## Docker

```bash
docker compose up -d --build
```

Set `HOST_IP=10.10.0.x` in `.env` for correct Portainer URL.

## Discord Usage
1. Convert your image → Download PNG
2. In Discord: **Server Settings → Emoji → Upload Emoji** → select the file
