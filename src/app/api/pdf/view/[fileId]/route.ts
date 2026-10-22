import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ fileId: string }> },
) {
  try {
    const { fileId } = await params
    const isPreviewRequested = request.nextUrl.searchParams.get('preview') === 'true'
    const userId = request.nextUrl.searchParams.get('userId') || ''

    const payload = await getPayload({ config })
    let book: any = null
    try {
      book = await payload.findByID({
        collection: 'books',
        id: fileId,
        depth: 1,
      })
    } catch (e) {}

    // Check if user has active purchase in user-library
    let userHasAccess = false
    if (userId) {
      try {
        const entitlement = await payload.find({
          collection: 'user-library',
          where: {
            and: [
              { user: { equals: userId } },
              { book: { equals: fileId } },
              { status: { equals: 'ACTIVE' } },
            ],
          },
          limit: 1,
        })
        userHasAccess = entitlement.totalDocs > 0
      } catch (e) {}
    }

    // If user has active purchase entitlement, never restrict to preview!
    const effectiveIsPreview = isPreviewRequested && !userHasAccess

    const bookTitle = book?.title || 'Sacred PDF Document'
    const pdfStreamUrl = `/api/pdf/stream/${fileId}?raw=true${userId ? `&userId=${userId}` : ''}${effectiveIsPreview ? '&preview=true' : ''}`

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=4.0, user-scalable=yes">
  <title>${bookTitle}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: #0D0E1C;
      color: #F8FAFC;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 12px 8px 60px 8px;
    }
    #header {
      position: sticky;
      top: 0;
      z-index: 100;
      width: 100%;
      max-width: 700px;
      background: rgba(21, 23, 44, 0.95);
      backdrop-filter: blur(10px);
      border: 1px solid #292E54;
      border-radius: 12px;
      padding: 10px 16px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 4px 20px rgba(0,0,0,0.5);
    }
    #doc-title {
      font-size: 13px;
      font-weight: 700;
      color: #FFD700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 60%;
    }
    #page-counter {
      font-size: 12px;
      color: #94A3B8;
      font-weight: 600;
    }
    #loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
      text-align: center;
    }
    .spinner {
      width: 44px;
      height: 44px;
      border: 3px solid #292E54;
      border-top: 3px solid #F59E0B;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-bottom: 16px;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    #loading-text {
      color: #F59E0B;
      font-size: 15px;
      font-weight: 600;
      margin-bottom: 6px;
    }
    #loading-sub {
      color: #94A3B8;
      font-size: 12px;
    }
    #pdf-container {
      width: 100%;
      max-width: 700px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }
    .page-wrapper {
      width: 100%;
      background: #15172C;
      border: 1px solid #292E54;
      border-radius: 10px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      box-shadow: 0 6px 20px rgba(0,0,0,0.4);
    }
    .page-header {
      width: 100%;
      display: flex;
      justify-content: space-between;
      padding: 4px 8px 8px 8px;
      font-size: 11px;
      color: #94A3B8;
      font-weight: 600;
      border-bottom: 1px solid rgba(41, 46, 84, 0.5);
      margin-bottom: 8px;
    }
    canvas {
      width: 100% !important;
      height: auto !important;
      border-radius: 6px;
      background: #FFFFFF;
      display: block;
    }
    #error-box {
      display: none;
      background: #2D1515;
      border: 1px solid #7F1D1D;
      color: #FCA5A5;
      padding: 16px;
      border-radius: 10px;
      margin: 20px;
      text-align: center;
      max-width: 500px;
      font-size: 13px;
    }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head>
<body>
  <div id="header">
    <span id="doc-title">📖 ${bookTitle}</span>
    <span id="page-counter">Loading...</span>
  </div>

  <div id="loading-container">
    <div class="spinner"></div>
    <div id="loading-text">Rendering Actual PDF...</div>
    <div id="loading-sub">Decoding high-resolution treatise pages</div>
  </div>

  <div id="error-box"></div>

  <div id="pdf-container"></div>

  <script>
    const streamUrl = '${pdfStreamUrl}';
    const container = document.getElementById('pdf-container');
    const loadingContainer = document.getElementById('loading-container');
    const pageCounter = document.getElementById('page-counter');
    const errorBox = document.getElementById('error-box');

    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

      const loadingTask = pdfjsLib.getDocument({
        url: streamUrl,
        withCredentials: false
      });

      loadingTask.promise.then(async function(pdf) {
        loadingContainer.style.display = 'none';
        pageCounter.innerText = pdf.numPages + ' Pages';

        const maxPagesToRender = ${effectiveIsPreview} ? Math.min(pdf.numPages, 3) : pdf.numPages;

        for (let pageNum = 1; pageNum <= maxPagesToRender; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const wrapper = document.createElement('div');
          wrapper.className = 'page-wrapper';

          const pageHeader = document.createElement('div');
          pageHeader.className = 'page-header';
          pageHeader.innerHTML = '<span>PAGE ' + pageNum + ' OF ' + pdf.numPages + '</span><span>PUSTAKHUB SECURE</span>';
          wrapper.appendChild(pageHeader);

          // Render at crisp resolution
          const scale = 2.0;
          const viewport = page.getViewport({ scale: scale });
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          canvas.height = viewport.height;
          canvas.width = viewport.width;

          wrapper.appendChild(canvas);
          container.appendChild(wrapper);

          await page.render({ canvasContext: ctx, viewport: viewport }).promise;
        }

        if (${effectiveIsPreview} && pdf.numPages > 3) {
          const banner = document.createElement('div');
          banner.style.padding = '20px';
          banner.style.textAlign = 'center';
          banner.style.color = '#F59E0B';
          banner.style.fontWeight = 'bold';
          banner.style.fontSize = '14px';
          banner.innerText = '✦ End of Free Preview (Showing 3 of ' + pdf.numPages + ' Pages) ✦';
          container.appendChild(banner);
        }
      }).catch(function(err) {
        loadingContainer.style.display = 'none';
        errorBox.style.display = 'block';
        errorBox.innerText = 'Unable to load PDF document: ' + (err.message || 'Error occurred');
      });
    } catch (e) {
      loadingContainer.style.display = 'none';
      errorBox.style.display = 'block';
      errorBox.innerText = 'PDF viewer error: ' + e.message;
    }
  </script>
</body>
</html>`

    return new Response(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    })
  } catch (error: any) {
    console.error('[PDF View Error]:', error)
    return NextResponse.json({ error: error.message || 'Unable to render PDF viewer' }, { status: 500 })
  }
}
