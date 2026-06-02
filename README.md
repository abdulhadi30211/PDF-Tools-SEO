# PDFly - All-in-One PDF Solution

A comprehensive client-side PDF toolkit that allows users to extract text, images, and tables from multiple PDF files simultaneously. Also includes PDF merger, splitter, compressor, watermarker, encryptor, decryptor, rotator, and converters. All processing happens in the browser - no file uploads to servers.

**Note**: For production deployment, the code has been obfuscated to protect intellectual property.

## Features

- ✅ Upload multiple PDF files at once
- ✅ Extract text from PDFs
- ✅ Extract images from PDFs
- ✅ Extract basic text-based tables from PDFs
- ✅ PDF Merger - Combine multiple PDFs into one document
- ✅ PDF Splitter - Extract specific pages from PDFs
- ✅ PDF Compressor - Reduce PDF file size without quality loss
- ✅ PDF Watermarker - Add watermarks to protect documents
- ✅ PDF Encryptor - Secure PDFs with password protection
- ✅ PDF Decryptor - Remove password protection from PDFs
- ✅ PDF Rotator - Rotate pages in 90° increments
- ✅ PDF to Word Converter - Convert PDFs to editable Word documents
- ✅ PDF to Excel Converter - Convert PDF tables to Excel spreadsheets
- ✅ PDF to PowerPoint Converter - Convert PDFs to PowerPoint presentations
- ✅ Choose extraction options using checkboxes
- ✅ Download extracted content as:
  - .txt file for text
  - .zip file containing images
  - .csv file for tables
- ✅ Clean, professional layout with drag & drop functionality
- ✅ Mobile-friendly design
- ✅ Works completely offline after loading
- ✅ No API keys required
- ✅ Privacy-focused - files never leave your computer

## Technology Stack

- HTML5
- CSS3
- JavaScript (ES6+)
- PDF.js for PDF parsing (client-side)
- PDF-lib for advanced PDF operations
- JSZip for creating zip files
- Zip.js for advanced compression features

## How to Use

1. Open `index.html` in a web browser
2. Drag & drop PDF files or click to select files
3. Select extraction options using checkboxes:
   - Extract Text
   - Extract Images
   - Extract Tables
4. Click "Extract Content"
5. View preview of extracted content
6. Download results using the provided buttons

## Deployment

This tool works completely offline and can be deployed on:
- Vercel
- Netlify
- GitHub Pages
- Any static hosting service

For production deployment, use the obfuscated version:
1. Run `npm install` to install dependencies
2. Run `npm run build` to generate the obfuscated `app.js`
3. Upload all files (`index.html`, `styles.css`, `app.js`) to your hosting provider

For development, you can use `npm start` to run a local server.

## Browser Support

- Chrome 68+
- Firefox 63+
- Safari 12+
- Edge 79+

## Limitations

- Image extraction is simulated in this demo. A full implementation would require more complex parsing of PDF image data.
- Table extraction uses a simple heuristic and may not detect all tables accurately.
- Large PDF files may take longer to process.

## Privacy

All processing happens locally in your browser. No data is sent to any server, ensuring complete privacy.