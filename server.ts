import express from "express";
import { createServer as createViteServer } from "vite";
import puppeteer from "puppeteer";
import cors from "cors";
import { join } from "path";
import { existsSync, readdirSync } from "fs";

async function startServer() {
  const app = express();
  const PORT = 3000;

  console.log(`[${new Date().toISOString()}] Starting server in ${process.env.NODE_ENV || 'development'} mode...`);

  // Try to find Chrome in common locations if not in default path
  let executablePath: string | undefined;
  const possibleCachePaths = [
    join(process.cwd(), '.cache', 'puppeteer'),
    '/.cache/puppeteer',
    '/www-data-home/.cache/puppeteer'
  ];

  for (const cachePath of possibleCachePaths) {
    const chromeDir = join(cachePath, 'chrome');
    if (existsSync(chromeDir)) {
      try {
        const versions = readdirSync(chromeDir);
        if (versions.length > 0) {
          const version = versions[0];
          const binaryPath = join(chromeDir, version, 'chrome-linux64', 'chrome');
          if (existsSync(binaryPath)) {
            executablePath = binaryPath;
            console.log(`[${new Date().toISOString()}] Found Puppeteer Chrome at: ${executablePath}`);
            process.env.PUPPETEER_CACHE_DIR = cachePath;
            break;
          }
        }
      } catch (e) {
        console.warn(`[${new Date().toISOString()}] Error scanning cache path ${cachePath}:`, e);
      }
    }
  }

  app.use(cors());
  app.use(express.json({ limit: '50mb' }));

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/export-pdf", async (req, res) => {
    console.log(`[${new Date().toISOString()}] POST /api/export-pdf received`);
    let browser;
    try {
      const { html, title } = req.body;
      const userAgent = req.headers['user-agent'] || 'unknown';
      console.log(`[${new Date().toISOString()}] HTML length: ${html?.length || 0}, Title: ${title}, UA: ${userAgent}`);

      if (!html || html.length < 10) {
        console.error("Invalid HTML content provided");
        return res.status(400).json({ error: "Nội dung HTML không hợp lệ hoặc quá ngắn." });
      }

      console.log("Launching puppeteer...");
      let launchRetries = 2;
      while (launchRetries >= 0) {
        try {
          browser = await puppeteer.launch({
            headless: true,
            executablePath: executablePath,
            args: [
              '--no-sandbox',
              '--disable-setuid-sandbox',
              '--disable-dev-shm-usage',
              '--disable-gpu',
              '--no-zygote',
              '--single-process',
              '--font-render-hinting=none',
              '--disable-extensions',
              '--disable-background-networking',
              '--disable-default-apps',
              '--disable-sync',
              '--disable-translate',
              '--hide-scrollbars',
              '--metrics-recording-only',
              '--mute-audio',
              '--no-first-run',
              '--safebrowsing-disable-auto-update'
            ],
            timeout: 60000
          });
          break;
        } catch (launchError) {
          console.error(`Puppeteer launch failed (${launchRetries} retries left):`, launchError);
          launchRetries--;
          if (launchRetries < 0) throw launchError;
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      console.log("Creating new page...");
      const page = await browser.newPage();
      
      // Set a shorter timeout for page operations
      page.setDefaultNavigationTimeout(30000);
      page.setDefaultTimeout(30000);
      
      // Set viewport to A4 size to help with rendering
      await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 2 });
      
      console.log(`Setting content (length: ${html.length})...`);
      // Using 'networkidle0' ensures all resources like tailwind script and fonts are loaded
      await page.setContent(html, { waitUntil: 'networkidle0', timeout: 60000 });
      
      console.log("Waiting for fonts to load...");
      try {
        await page.evaluateHandle('document.fonts.ready');
      } catch (fontError) {
        console.warn("Font loading timeout, proceeding anyway...", fontError);
      }
      
      // Small delay for Tailwind CDN to finish processing and layout to stabilize
      await new Promise(resolve => setTimeout(resolve, 3000));

      const isLandscape = title === "Danh_Muc_Ho_So";
      
      console.log("Generating PDF...");
      const pdfBuffer = await page.pdf({
        format: 'A4',
        landscape: isLandscape,
        printBackground: true,
        margin: {
          top: '0',
          right: '0',
          bottom: '0',
          left: '0'
        },
        timeout: 90000,
        displayHeaderFooter: false
      });

      if (!pdfBuffer || pdfBuffer.length < 1000) {
        throw new Error("Dữ liệu PDF tạo ra không hợp lệ hoặc quá nhỏ.");
      }

      console.log(`PDF generated successfully. Buffer size: ${pdfBuffer.length} bytes`);

      res.setHeader('Content-Type', 'application/pdf');
      const safeTitle = (title || 'document').replace(/[^a-zA-Z0-9]/g, '_');
      res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}.pdf"; filename*=UTF-8''${encodeURIComponent(title || 'document')}.pdf`);
      res.send(Buffer.from(pdfBuffer));
    } catch (error: any) {
      console.error("Error generating PDF:", error);
      res.status(500).json({ 
        error: "Lỗi khi tạo PDF: " + (error.message || String(error)),
        details: process.env.NODE_ENV !== 'production' ? error.stack : undefined
      });
    } finally {
      if (browser) {
        console.log("Closing browser...");
        await browser.close().catch(err => console.error("Error closing browser:", err));
      }
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = join(process.cwd(), 'dist');
    if (existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(join(distPath, 'index.html'));
      });
    } else {
      console.warn(`[${new Date().toISOString()}] Production build directory not found at ${distPath}. Falling back to SPA router.`);
      app.get('*', (req, res) => {
        res.status(404).send("Application not built. Please run 'npm run build'.");
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

startServer();
