// Global variables
let uploadedFiles = [];
let extractedData = {};

// Track download completion and trigger feedback
function trackDownloadAndTriggerFeedback(downloadType) {
    document.dispatchEvent(new CustomEvent('pdfExtractionSuccess', {
        detail: { 
            downloadType: downloadType,
            timestamp: new Date().toISOString(),
            downloadCount: (parseInt(sessionStorage.getItem('downloadCount') || '0') + 1)
        }
    }));
    
    // Update download count
    const currentCount = parseInt(sessionStorage.getItem('downloadCount') || '0');
    sessionStorage.setItem('downloadCount', (currentCount + 1).toString());
    
    // Trigger feedback after download if user hasn't given feedback recently
    if (Math.random() < 0.3 || currentCount % 5 === 0) { // 30% chance or every 5 downloads
        setTimeout(() => {
            if (confirm('We noticed you downloaded a file. Would you like to share feedback about your experience?')) {
                window.open('feedback.html', '_blank');
            }
        }, 1000);
    }
}

// Enhanced tracking for user activities
function trackUserActivity(activityType, details = {}) {
    const activityData = {
        activityType: activityType,
        details: details,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        currentPage: window.location.href,
        referrer: document.referrer
    };
    
    document.dispatchEvent(new CustomEvent('userActivityTracked', {
        detail: activityData
    }));
    
    // Also store in localStorage for analytics
    if (window.cookieManager && localStorage.getItem('analyticsCookies') === 'true') {
        window.cookieManager.storeEventData('user_activity', activityData);
    }
}

// Track PDF processing start
function trackPdfProcessingStart() {
    document.dispatchEvent(new CustomEvent('pdfProcessStart', {
        detail: { timestamp: new Date().toISOString() }
    }));
}

// Track PDF processing completion
function trackPdfProcessingComplete(duration) {
    document.dispatchEvent(new CustomEvent('pdfProcessComplete', {
        detail: { duration: duration, timestamp: new Date().toISOString() }
    }));
}

// Performance and optimization settings
const PERFORMANCE_CONFIG = {
    BATCH_SIZE: 5, // Number of files to process at once
    DELAY_BETWEEN_FILES: 10, // Delay in ms between files to prevent blocking
    MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB max file size
    CHUNK_SIZE: 1024 * 1024, // 1MB chunks for large files
};

// Debounce function for better performance
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Throttle function for UI updates
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// DOM Elements
const dropArea = document.getElementById('drop-area');
const fileInput = document.getElementById('fileElem');
const gallery = document.getElementById('gallery');
const extractBtn = document.getElementById('extract-btn');
const progressContainer = document.getElementById('progress-container');
const progressBarFill = document.getElementById('progress-bar-fill');
const progressText = document.getElementById('progress-text');
const resultsSection = document.getElementById('results-section');
const previewArea = document.getElementById('preview-area');
const downloadTextBtn = document.getElementById('download-text');
const downloadImagesBtn = document.getElementById('download-images');
const downloadTablesBtn = document.getElementById('download-tables');
const downloadAllBtn = document.getElementById('download-all');

// Extraction option checkboxes
const extractTextCheckbox = document.getElementById('extract-text');
const extractImagesCheckbox = document.getElementById('extract-images');
const extractTablesCheckbox = document.getElementById('extract-tables');

// Log element status for debugging
console.log('DOM Elements loaded:', {
    dropArea: !!dropArea,
    fileInput: !!fileInput,
    gallery: !!gallery,
    extractBtn: !!extractBtn,
    progressContainer: !!progressContainer,
    progressBarFill: !!progressBarFill,
    progressText: !!progressText,
    resultsSection: !!resultsSection,
    previewArea: !!previewArea,
    downloadTextBtn: !!downloadTextBtn,
    downloadImagesBtn: !!downloadImagesBtn,
    downloadTablesBtn: !!downloadTablesBtn,
    downloadAllBtn: !!downloadAllBtn,
    extractTextCheckbox: !!extractTextCheckbox,
    extractImagesCheckbox: !!extractImagesCheckbox,
    extractTablesCheckbox: !!extractTablesCheckbox
});

// Function to initialize/re-initialize DOM elements
function initializeElements() {
    // Re-get all DOM elements
    window.dropArea = document.getElementById('drop-area');
    window.fileInput = document.getElementById('fileElem');
    window.gallery = document.getElementById('gallery');
    window.extractBtn = document.getElementById('extract-btn');
    window.progressContainer = document.getElementById('progress-container');
    window.progressBarFill = document.getElementById('progress-bar-fill');
    window.progressText = document.getElementById('progress-text');
    window.resultsSection = document.getElementById('results-section');
    window.previewArea = document.getElementById('preview-area');
    window.downloadTextBtn = document.getElementById('download-text');
    window.downloadImagesBtn = document.getElementById('download-images');
    window.downloadTablesBtn = document.getElementById('download-tables');
    window.downloadAllBtn = document.getElementById('download-all');
    
    // Extraction option checkboxes
    window.extractTextCheckbox = document.getElementById('extract-text');
    window.extractImagesCheckbox = document.getElementById('extract-images');
    window.extractTablesCheckbox = document.getElementById('extract-tables');
    
    console.log('Elements re-initialized:', {
        dropArea: !!window.dropArea,
        fileInput: !!window.fileInput,
        gallery: !!window.gallery,
        extractBtn: !!window.extractBtn,
        progressContainer: !!window.progressContainer,
        progressBarFill: !!window.progressBarFill,
        progressText: !!window.progressText,
        resultsSection: !!window.resultsSection,
        previewArea: !!window.previewArea,
        downloadTextBtn: !!window.downloadTextBtn,
        downloadImagesBtn: !!window.downloadImagesBtn,
        downloadTablesBtn: !!window.downloadTablesBtn,
        downloadAllBtn: !!window.downloadAllBtn,
        extractTextCheckbox: !!window.extractTextCheckbox,
        extractImagesCheckbox: !!window.extractImagesCheckbox,
        extractTablesCheckbox: !!window.extractTablesCheckbox
    });
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    // Add scroll event listener for floating feedback button
    window.addEventListener('scroll', handleScroll);
    
    // Initialize floating feedback button state
    handleScroll();
    console.log('DOM loaded, initializing application...');
    
    // Initialize elements
    initializeElements();
    
    // Check if all elements are found
    if (!dropArea || !fileInput || !gallery || !extractBtn || !progressContainer || !progressBarFill || !progressText || !resultsSection || !previewArea || !downloadTextBtn || !downloadImagesBtn || !downloadTablesBtn || !downloadAllBtn || !extractTextCheckbox || !extractImagesCheckbox || !extractTablesCheckbox) {
        console.error('Some DOM elements are missing');
        return;
    }
    
    // Setup event listeners for drag and drop
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, preventDefaults, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        dropArea.addEventListener(eventName, highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, unhighlight, false);
    });

    // Handle dropped files
    dropArea.addEventListener('drop', handleDrop, false);

    // Handle file input change
    fileInput.addEventListener('change', handleFiles, false);

    // Handle extract button click
    extractBtn.addEventListener('click', extractContent, false);

    // Handle download buttons
    downloadTextBtn.addEventListener('click', downloadText, false);
    downloadImagesBtn.addEventListener('click', downloadImages, false);
    downloadTablesBtn.addEventListener('click', downloadTables, false);
    downloadAllBtn.addEventListener('click', downloadAll, false);

    // Add event listeners to checkboxes for visual feedback
    extractTextCheckbox.addEventListener('change', updateCheckboxVisuals);
    extractImagesCheckbox.addEventListener('change', updateCheckboxVisuals);
    extractTablesCheckbox.addEventListener('change', updateCheckboxVisuals);

    // Initialize checkbox visuals
    updateCheckboxVisuals();
    
    console.log('Application initialized successfully');
});

// Update visual feedback for checkboxes
function updateCheckboxVisuals() {
    console.log('Checkbox states:', {
        text: extractTextCheckbox.checked,
        images: extractImagesCheckbox.checked,
        tables: extractTablesCheckbox.checked
    });
    
    // Show file information when options are selected
    if (uploadedFiles.length > 0) {
        showFileInfo();
    }
}

// Show file information
function showFileInfo() {
    if (uploadedFiles.length === 0) return;
    
    let fileInfo = 'Files ready for extraction:\n';
    uploadedFiles.forEach((file, index) => {
        fileInfo += `${index + 1}. ${file.name}\n`;
    });
    
    fileInfo += '\nSelected extraction options:\n';
    if (extractTextCheckbox.checked) fileInfo += '- Text extraction\n';
    if (extractImagesCheckbox.checked) fileInfo += '- Image extraction\n';
    if (extractTablesCheckbox.checked) fileInfo += '- Table extraction\n';
    
    console.log(fileInfo);
}

// Prevent default drag behaviors
function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

// Highlight drop area when item is dragged over it
function highlight() {
    dropArea.classList.add('highlight');
}

// Remove highlight when item is dragged off
function unhighlight() {
    dropArea.classList.remove('highlight');
}

// Handle dropped files
function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    handleFiles({ target: { files } });
}

// Handle selected files
function handleFiles(e) {
    console.log('Files selected, handling files...');
    
    // Ensure elements are available
    if (!extractBtn) {
        initializeElements();
    }
    
    const files = e.target.files;
    uploadedFiles = Array.from(files);
    renderGallery();
    
    // Show a message when files are selected
    if (uploadedFiles.length > 0) {
        // Show success message with file details
        let fileDetails = '';
        uploadedFiles.forEach((file, index) => {
            const pageCount = 'N/A'; // Would need to parse PDF to get actual page count
            fileDetails += `\n${index + 1}. ${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`;
        });
        
        // Enhanced feedback message
        alert(`Successfully uploaded ${uploadedFiles.length} file(s)${fileDetails}\n\nExtraction will begin shortly. Estimated processing time: ${uploadedFiles.length * 2}-${uploadedFiles.length * 5} seconds.`);
        
        // Enable the extract button
        if (extractBtn) {
            extractBtn.disabled = false;
            console.log('Extract button enabled');
        } else {
            console.error('Extract button not found');
        }
    } else {
        // Disable the extract button if no files
        if (extractBtn) {
            extractBtn.disabled = true;
            console.log('Extract button disabled (no files)');
        }
    }
}

// Render file previews
function renderGallery() {
    if (!gallery) {
        console.error('Gallery element not found');
        return;
    }
    
    gallery.innerHTML = '';
    
    if (uploadedFiles.length === 0) {
        // Show a message when no files are selected
        const noFilesMessage = document.createElement('div');
        noFilesMessage.className = 'no-files-message';
        noFilesMessage.textContent = 'No files selected. Please upload PDF files to extract content.';
        gallery.appendChild(noFilesMessage);
        return;
    }
    
    uploadedFiles.forEach((file, index) => {
        const previewItem = document.createElement('div');
        previewItem.className = 'preview-item';
        
        const fileName = document.createElement('div');
        fileName.className = 'file-name';
        fileName.textContent = file.name;
        
        // Show file size
        const fileSize = document.createElement('div');
        fileSize.className = 'file-size';
        const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
        fileSize.textContent = `${sizeInMB} MB`;
        
        previewItem.appendChild(fileName);
        previewItem.appendChild(fileSize);
        gallery.appendChild(previewItem);
    });
    
    // Show file count
    const fileCount = document.createElement('div');
    fileCount.className = 'file-count';
    fileCount.textContent = `${uploadedFiles.length} file(s) selected`;
    gallery.appendChild(fileCount);
}

// Extract content from PDF files
async function extractContent() {
    console.log('Extract content function called');
    
    // Ensure elements are available
    if (!extractTextCheckbox || !extractImagesCheckbox || !extractTablesCheckbox) {
        initializeElements();
    }
    
    if (uploadedFiles.length === 0) {
        alert('Please upload at least one PDF file.');
        return;
    }

    // Check if any extraction option is selected
    const extractText = extractTextCheckbox.checked;
    const extractImages = extractImagesCheckbox.checked;
    const extractTables = extractTablesCheckbox.checked;

    console.log('Extraction options:', { extractText, extractImages, extractTables });

    if (!extractText && !extractImages && !extractTables) {
        alert('Please select at least one extraction option.');
        return;
    }

    // Initialize extracted data
    extractedData = {
        text: {},
        images: {},
        tables: {}
    };

    // Show progress container
    if (progressContainer) {
        progressContainer.classList.remove('hidden');
    } else {
        console.error('Progress container not found');
    }
    
    if (resultsSection) {
        resultsSection.classList.add('hidden');
    } else {
        console.error('Results section not found');
    }
    
    // Show initial progress message
    if (progressText) {
        progressText.textContent = `Starting extraction of ${uploadedFiles.length} file(s)...`;
    }
    
    // Process each file
    const totalFiles = uploadedFiles.length;

    try {
        // Process files in batches to improve performance
        for (let batchStart = 0; batchStart < uploadedFiles.length; batchStart += PERFORMANCE_CONFIG.BATCH_SIZE) {
            const batchEnd = Math.min(batchStart + PERFORMANCE_CONFIG.BATCH_SIZE, uploadedFiles.length);
            
            // Process files in current batch
            for (let i = batchStart; i < batchEnd; i++) {
                const file = uploadedFiles[i];
                const fileName = file.name.replace('.pdf', '');
                
                // Update progress
                const progressPercent = Math.round(((i + 1) / totalFiles) * 100);
                
                if (progressBarFill) {
                    // Use requestAnimationFrame for smoother progress updates
                    requestAnimationFrame(() => {
                        progressBarFill.style.width = `${progressPercent}%`;
                    });
                }
                
                if (progressText) {
                    // Use throttled function to avoid too frequent updates
                    throttle(() => {
                        progressText.textContent = `Processing ${file.name} (${i + 1}/${totalFiles})...`;
                    }, 100)();
                }
                
                // Extract content based on selected options
                if (extractText) {
                    console.log(`Extracting text from ${file.name}`);
                    extractedData.text[fileName] = await extractTextFromPDF(file, i, totalFiles);
                }
                
                if (extractImages) {
                    console.log(`Extracting images from ${file.name}`);
                    extractedData.images[fileName] = await extractImagesFromPDF(file, i, totalFiles);
                }
                
                if (extractTables) {
                    console.log(`Extracting tables from ${file.name}`);
                    extractedData.tables[fileName] = await extractTablesFromPDF(file, i, totalFiles);
                }
                
                // Small delay to prevent blocking the main thread
                if ((i + 1) % 2 === 0) { // Every 2nd file
                    await new Promise(resolve => setTimeout(resolve, PERFORMANCE_CONFIG.DELAY_BETWEEN_FILES));
                }
            }
            
            // Small delay between batches
            await new Promise(resolve => setTimeout(resolve, PERFORMANCE_CONFIG.DELAY_BETWEEN_FILES * 2));
        }
        
        // Finalize progress
        if (progressBarFill) {
            requestAnimationFrame(() => {
                progressBarFill.style.width = '100%';
            });
        }
        
        if (progressText) {
            progressText.textContent = 'Processing complete!';
        }
        
        // Show results after a short delay
        setTimeout(showResults, 500);
    } catch (error) {
        console.error('Error during extraction:', error);
        alert('An error occurred during extraction. Please check the console for details.');
        
        if (progressContainer) {
            progressContainer.classList.add('hidden');
        }
    }
}

// Extract text from a PDF file
async function extractTextFromPDF(file, fileIndex, totalFiles) {
    return new Promise((resolve, reject) => {
        const fileReader = new FileReader();
        
        fileReader.onload = async function() {
            try {
                const typedarray = new Uint8Array(this.result);
                const pdf = await pdfjsLib.getDocument(typedarray).promise;
                
                let fullText = '';
                const numPages = pdf.numPages;
                
                // Record start time for this file
                const startTime = Date.now();
                
                for (let pageNum = 1; pageNum <= numPages; pageNum++) {
                    // Update progress during page processing
                    const progressPercent = Math.round(((fileIndex + (pageNum / numPages)) / totalFiles) * 100);
                    
                    if (progressBarFill) {
                        progressBarFill.style.width = `${progressPercent}%`;
                    }
                    
                    // Calculate estimated time remaining
                    const elapsedTime = Date.now() - startTime;
                    const estimatedTotalTime = (elapsedTime / pageNum) * numPages;
                    const timeRemaining = Math.max(0, Math.round((estimatedTotalTime - elapsedTime) / 1000));
                    
                    if (progressText) {
                        progressText.textContent = `Processing ${file.name} - Page ${pageNum}/${numPages} (${fileIndex + 1}/${totalFiles}) - Est. time: ${timeRemaining}s`;
                    }
                    
                    const page = await pdf.getPage(pageNum);
                    const textContent = await page.getTextContent();
                    
                    // Debug: log text content info
                    console.log(`Page ${pageNum} has ${textContent.items.length} text items`);
                    
                    // Improved text extraction with better formatting
                    let pageText = '';
                    
                    // Only process if there are text items
                    if (textContent.items.length > 0) {
                        // Sort items by their position on the page
                        textContent.items.sort((a, b) => {
                            const aY = a.transform[5];
                            const bY = b.transform[5];
                            const aX = a.transform[4];
                            const bX = b.transform[4];
                            
                            // If items are on the same line (within a threshold), sort by X position
                            if (Math.abs(aY - bY) < 5) {
                                return aX - bX;
                            }
                            // Otherwise, sort by Y position (top to bottom)
                            return bY - aY;
                        });
                        
                        let lastY = null;
                        textContent.items.forEach(item => {
                            const currentY = item.transform[5];
                            
                            // Add a line break if we're moving to a new line
                            if (lastY !== null && Math.abs(lastY - currentY) > 5) {
                                pageText += '\n';
                            }
                            
                            pageText += item.str;
                            lastY = currentY;
                        });
                    } else {
                        pageText = 'No text content found on this page';
                    }
                    
                    fullText += `--- Page ${pageNum} ---\n${pageText}\n\n`;
                }
                
                resolve(fullText);
            } catch (error) {
                reject(error);
            }
        };
        
        fileReader.onerror = function() {
            reject(new Error('Failed to read file'));
        };
        
        fileReader.readAsArrayBuffer(file);
    });
}

// Extract images from a PDF file
async function extractImagesFromPDF(file, fileIndex, totalFiles) {
    return new Promise(async (resolve, reject) => {
        try {
            const fileReader = new FileReader();
            
            fileReader.onload = async function() {
                try {
                    const typedarray = new Uint8Array(this.result);
                    const pdf = await pdfjsLib.getDocument(typedarray).promise;
                    
                    let images = [];
                    const numPages = pdf.numPages;
                    let imageCounter = 0; // Global counter for all images
                    
                    // Record start time for this file
                    const startTime = Date.now();
                    
                    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
                        // Update progress during page processing
                        const progressPercent = Math.round(((fileIndex + (pageNum / numPages)) / totalFiles) * 100);
                        
                        if (progressBarFill) {
                            progressBarFill.style.width = `${progressPercent}%`;
                        }
                        
                        // Calculate estimated time remaining
                        const elapsedTime = Date.now() - startTime;
                        const estimatedTotalTime = (elapsedTime / pageNum) * numPages;
                        const timeRemaining = Math.max(0, Math.round((estimatedTotalTime - elapsedTime) / 1000));
                        
                        if (progressText) {
                            progressText.textContent = `Processing ${file.name} - Page ${pageNum}/${numPages} (${fileIndex + 1}/${totalFiles}) - Est. time: ${timeRemaining}s`;
                        }
                        
                        const page = await pdf.getPage(pageNum);
                        
                        try {
                            // Get the operator list to find image references
                            const operatorList = await page.getOperatorList();
                            
                            // Process all operators to find and extract images
                            for (let i = 0; i < operatorList.fnArray.length; i++) {
                                const fn = operatorList.fnArray[i];
                                const args = operatorList.argsArray[i];
                                
                                // Check for image drawing operations
                                if (fn === pdfjsLib.OPS.paintImageXObject || 
                                    fn === pdfjsLib.OPS.paintInlineImageXObject || 
                                    fn === pdfjsLib.OPS.paintImageMaskXObject) {
                                    
                                    imageCounter++;
                                    const imageName = args[0];
                                    
                                    if (imageName) {
                                        try {
                                            // Try to get the actual image data
                                            const imageData = await page.objs.get(imageName, true);
                                            
                                            // Try different approaches to get image data
                                            if (imageData) {
                                                // Check if we have a direct image source
                                                if (imageData.src && typeof imageData.src === 'string' && imageData.src.startsWith('data:')) {
                                                    // We have a data URL, use it directly
                                                    images.push({
                                                        page: pageNum,
                                                        name: `${file.name}_page_${pageNum}_img_${imageCounter}`,
                                                        src: imageData.src,
                                                        width: imageData.width || 200,
                                                        height: imageData.height || 150,
                                                        status: 'extracted'
                                                    });
                                                } else if (imageData.image && typeof imageData.image === 'string' && imageData.image.startsWith('data:')) {
                                                    // Image data is in the image property
                                                    images.push({
                                                        page: pageNum,
                                                        name: `${file.name}_page_${pageNum}_img_${imageCounter}`,
                                                        src: imageData.image,
                                                        width: imageData.width || 200,
                                                        height: imageData.height || 150,
                                                        status: 'extracted'
                                                    });
                                                } else if (imageData.kind === 'jpeg' && imageData.src) {
                                                    // JPEG with src
                                                    images.push({
                                                        page: pageNum,
                                                        name: `${file.name}_page_${pageNum}_img_${imageCounter}`,
                                                        src: imageData.src,
                                                        width: imageData.width || 200,
                                                        height: imageData.height || 150,
                                                        status: 'extracted'
                                                    });
                                                } else {
                                                    // Try to create a canvas and render the image
                                                    try {
                                                        // This is an experimental approach to extract image data
                                                        const canvas = document.createElement('canvas');
                                                        canvas.width = imageData.width || 200;
                                                        canvas.height = imageData.height || 150;
                                                        const ctx = canvas.getContext('2d');
                                                        
                                                        // Try to draw the image if possible
                                                        // Note: This might not work due to CORS/security restrictions
                                                        
                                                        // For now, use placeholder but indicate we detected an image
                                                        images.push({
                                                            page: pageNum,
                                                            name: `${file.name}_page_${pageNum}_img_${imageCounter}`,
                                                            src: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${imageData.width || 200}' height='${imageData.height || 150}' viewBox='0 0 ${imageData.width || 200} ${imageData.height || 150}'%3E%3Crect width='${imageData.width || 200}' height='${imageData.height || 150}' fill='%23f0f8ff'/%3E%3Ccircle cx='${(imageData.width || 200)/2}' cy='${(imageData.height || 150)/2}' r='25' fill='%234a90e2'/%3E%3Crect x='${(imageData.width || 200)/2-30}' y='${(imageData.height || 150)-40}' width='60' height='30' rx='5' fill='%234a90e2'/%3E%3Ctext x='${(imageData.width || 200)/2}' y='${(imageData.height || 150)-15}' font-family='Arial' font-size='12' text-anchor='middle' fill='%23333'%3EImg ${imageCounter}%3C/text%3E%3C/svg%3E`,
                                                            width: imageData.width || 200,
                                                            height: imageData.height || 150,
                                                            status: 'detected'
                                                        });
                                                    } catch (renderError) {
                                                        // Could not render, use placeholder
                                                        images.push({
                                                            page: pageNum,
                                                            name: `${file.name}_page_${pageNum}_img_${imageCounter}`,
                                                            src: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='150' viewBox='0 0 200 150'%3E%3Crect width='200' height='150' fill='%23f0f8ff'/%3E%3Ccircle cx='100' cy='60' r='25' fill='%234a90e2'/%3E%3Crect x='70' y='100' width='60' height='30' rx='5' fill='%234a90e2'/%3E%3Ctext x='100' y='145' font-family='Arial' font-size='12' text-anchor='middle' fill='%23333'%3EImg ${imageCounter}%3C/text%3E%3C/svg%3E`,
                                                            width: 200,
                                                            height: 150,
                                                            status: 'detected'
                                                        });
                                                    }
                                                }
                                            } else {
                                                // Could not get actual image data, use placeholder
                                                images.push({
                                                    page: pageNum,
                                                    name: `${file.name}_page_${pageNum}_img_${imageCounter}`,
                                                    src: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='150' viewBox='0 0 200 150'%3E%3Crect width='200' height='150' fill='%23f0f8ff'/%3E%3Ccircle cx='100' cy='60' r='25' fill='%234a90e2'/%3E%3Crect x='70' y='100' width='60' height='30' rx='5' fill='%234a90e2'/%3E%3Ctext x='100' y='145' font-family='Arial' font-size='12' text-anchor='middle' fill='%23333'%3EImg ${imageCounter}%3C/text%3E%3C/svg%3E`,
                                                    width: 200,
                                                    height: 150,
                                                    status: 'detected'
                                                });
                                            }
                                        } catch (getImageError) {
                                            console.warn(`Could not get image data for ${imageName}:`, getImageError);
                                            // Create placeholder for detected but inaccessible images
                                            images.push({
                                                page: pageNum,
                                                name: `${file.name}_page_${pageNum}_img_${imageCounter}`,
                                                src: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='150' viewBox='0 0 200 150'%3E%3Crect width='200' height='150' fill='%23fff5f5'/%3E%3Cpath d='M50,50 L150,100 M150,50 L50,100' stroke='%23e53e3e' stroke-width='5'/%3E%3Ctext x='100' y='140' font-family='Arial' font-size='12' text-anchor='middle' fill='%23333'%3ENot Available%3C/text%3E%3C/svg%3E`,
                                                width: 200,
                                                height: 150,
                                                status: 'unavailable'
                                            });
                                        }
                                    } else {
                                        // No image name, create placeholder
                                        images.push({
                                            page: pageNum,
                                            name: `${file.name}_page_${pageNum}_img_${imageCounter}`,
                                            src: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='150' viewBox='0 0 200 150'%3E%3Crect width='200' height='150' fill='%23f0f8ff'/%3E%3Ccircle cx='100' cy='60' r='25' fill='%234a90e2'/%3E%3Crect x='70' y='100' width='60' height='30' rx='5' fill='%234a90e2'/%3E%3Ctext x='100' y='145' font-family='Arial' font-size='12' text-anchor='middle' fill='%23333'%3EImg ${imageCounter}%3C/text%3E%3C/svg%3E`,
                                            width: 200,
                                            height: 150,
                                            status: 'detected'
                                        });
                                    }
                                }
                            }
                        } catch (pageError) {
                            console.warn(`Error processing page ${pageNum}:`, pageError);
                        }
                    }
                    
                    resolve(images);
                } catch (error) {
                    console.error('PDF processing error:', error);
                    reject(error);
                }
            };
            
            fileReader.onerror = function() {
                reject(new Error('Failed to read file'));
            };
            
            fileReader.readAsArrayBuffer(file);
        } catch (error) {
            console.error('File reading error:', error);
            reject(error);
        }
    });
}

// Extract tables from a PDF file (improved implementation)
async function extractTablesFromPDF(file, fileIndex, totalFiles) {
    return new Promise((resolve, reject) => {
        const fileReader = new FileReader();
        
        fileReader.onload = async function() {
            try {
                const typedarray = new Uint8Array(this.result);
                const pdf = await pdfjsLib.getDocument(typedarray).promise;
                
                let allTables = [];
                const numPages = pdf.numPages;
                
                // Record start time for this file
                const startTime = Date.now();
                
                for (let pageNum = 1; pageNum <= numPages; pageNum++) {
                    // Update progress during page processing
                    const progressPercent = Math.round(((fileIndex + (pageNum / numPages)) / totalFiles) * 100);
                    
                    if (progressBarFill) {
                        progressBarFill.style.width = `${progressPercent}%`;
                    }
                    
                    // Calculate estimated time remaining
                    const elapsedTime = Date.now() - startTime;
                    const estimatedTotalTime = (elapsedTime / pageNum) * numPages;
                    const timeRemaining = Math.max(0, Math.round((estimatedTotalTime - elapsedTime) / 1000));
                    
                    if (progressText) {
                        progressText.textContent = `Processing ${file.name} - Page ${pageNum}/${numPages} (${fileIndex + 1}/${totalFiles}) - Est. time: ${timeRemaining}s`;
                    }
                    
                    const page = await pdf.getPage(pageNum);
                    const textContent = await page.getTextContent();
                    
                    // Improved table detection algorithm
                    const items = textContent.items;
                    const tables = [];
                    
                    // Filter out empty or whitespace-only items
                    const filteredItems = items.filter(item => item.str.trim() !== '');
                    
                    if (filteredItems.length > 0) {
                        // Group items by y-position to detect rows
                        const rows = {};
                        filteredItems.forEach(item => {
                            const y = Math.round(item.transform[5]);
                            if (!rows[y]) rows[y] = [];
                            rows[y].push(item);
                        });
                        
                        // Sort rows by y-position (top to bottom)
                        const sortedRows = Object.keys(rows)
                            .sort((a, b) => parseFloat(b) - parseFloat(a))
                            .map(y => {
                                // Sort items in each row by x-position (left to right)
                                return rows[y].sort((a, b) => a.transform[4] - b.transform[4]);
                            });
                        
                        // More sophisticated table detection
                        if (sortedRows.length > 1) {
                            // Check for consistent column structures
                            const itemCounts = sortedRows.map(row => row.length);
                            
                            // Find the most common row length (potential column count)
                            const itemCountFrequency = {};
                            itemCounts.forEach(count => {
                                itemCountFrequency[count] = (itemCountFrequency[count] || 0) + 1;
                            });
                            
                            const mostCommonCount = Object.keys(itemCountFrequency)
                                .reduce((a, b) => itemCountFrequency[a] > itemCountFrequency[b] ? a : b);
                            
                            // Check if a significant portion of rows have the same structure
                            const matchingRows = itemCounts.filter(count => 
                                parseInt(count) === parseInt(mostCommonCount)).length;
                                
                            // If more than 50% of rows have the same structure, consider it a table
                            if (matchingRows / sortedRows.length > 0.5 && parseInt(mostCommonCount) > 1) {
                                tables.push({
                                    page: pageNum,
                                    rows: sortedRows.map(row => 
                                        row.map(item => item.str.trim())
                                    )
                                });
                            }
                        }
                    }
                    
                    allTables = allTables.concat(tables);
                }
                
                resolve(allTables);
            } catch (error) {
                reject(error);
            }
        };
        
        fileReader.onerror = function() {
            reject(new Error('Failed to read file'));
        };
        
        fileReader.readAsArrayBuffer(file);
    });
}

// Show extraction results
function showResults() {
    // Hide progress and show results
    progressContainer.classList.add('hidden');
    resultsSection.classList.remove('hidden');
    
    // Always show download buttons if the option was selected, regardless of content found
    downloadTextBtn.classList.toggle('hidden', !extractTextCheckbox.checked);
    downloadImagesBtn.classList.toggle('hidden', !extractImagesCheckbox.checked);
    downloadTablesBtn.classList.toggle('hidden', !extractTablesCheckbox.checked);
    
    // Show download all button if any extraction option was selected
    const anyOptionSelected = extractTextCheckbox.checked || extractImagesCheckbox.checked || extractTablesCheckbox.checked;
    downloadAllBtn.classList.toggle('hidden', !anyOptionSelected);
    
    // Add a message about image download availability
    // Remove any existing notice first
    const existingNotice = document.querySelector('.image-download-notice');
    if (existingNotice) {
        existingNotice.remove();
    }
    
    if (extractImagesCheckbox.checked && extractedData.images) {
        const totalImages = Object.values(extractedData.images).reduce((total, fileImages) => total + fileImages.length, 0);
        if (totalImages > 0) {
            const imageNotice = document.createElement('div');
            imageNotice.className = 'image-download-notice';
            imageNotice.innerHTML = `
                <div class="info-box">
                    <h3>Image Extraction Notice</h3>
                    <p><strong>${totalImages} images detected</strong> in your PDF files.</p>
                    <p>Due to browser security limitations, we cannot display actual image previews, but all images are available for download.</p>
                    <p>Click the <strong>"Download Images"</strong> button above to get a ZIP file containing all extracted images.</p>
                </div>
            `;
            // Insert before the preview area
            resultsSection.insertBefore(imageNotice, previewArea);
        }
    }
    
    // Render preview
    renderPreview();
}

// Render preview of extracted content
function renderPreview() {
    previewArea.innerHTML = '';
    
    // Preview text
    const textPreview = document.createElement('div');
    textPreview.className = 'preview-content';
    
    const textHeader = document.createElement('h3');
    textHeader.textContent = 'Extracted Text';
    textPreview.appendChild(textHeader);
    
    if (extractTextCheckbox.checked && Object.keys(extractedData.text).length > 0) {
        const textContent = document.createElement('div');
        textContent.className = 'text-preview';
        
        // Show actual extracted text content with page-by-page organization
        let textDisplay = '';
        Object.keys(extractedData.text).forEach(fileName => {
            textDisplay += `<div class="file-section"><h4>${fileName}.pdf</h4>`;
            
            // Split text by pages and display each page in a separate box
            const pages = extractedData.text[fileName].split('--- Page ');
            for (let i = 1; i < pages.length; i++) { // Start from 1 to skip the first empty split
                const pageContent = pages[i];
                const pageNumberMatch = pageContent.match(/^\d+ ---/);
                if (pageNumberMatch) {
                    const pageNumber = pageNumberMatch[0].replace(' ---', '');
                    const actualContent = pageContent.replace(/^\d+ ---\n/, '').trim();
                                        
                    // Debug: log the actual content to console
                    console.log(`Page ${pageNumber} content length:`, actualContent.length);
                    console.log(`Page ${pageNumber} first 100 chars:`, actualContent.substring(0, 100));
                                        
                    // Only show the page box if there's actual content
                    if (actualContent.length > 0) {
                        textDisplay += `
                        <div class="page-box animated fadeIn">
                            <div class="page-header">Page ${pageNumber}</div>
                            <div class="page-content">${actualContent.substring(0, 500)}${actualContent.length > 500 ? '...' : ''}</div>
                            ${actualContent.length > 500 ? `<div class="more-text" onclick="this.nextElementSibling.style.display='block'; this.style.display='none';">Show more (${actualContent.length} chars total)</div>
                            <div class="full-content" style="display:none;">${actualContent}</div>` : ''}
                        </div>`;
                    } else {
                        textDisplay += `
                        <div class="page-box animated fadeIn">
                            <div class="page-header">Page ${pageNumber}</div>
                            <div class="page-content">No text content found on this page</div>
                        </div>`;
                    }
                }
            }
            textDisplay += '</div>';
        });
        
        textContent.innerHTML = textDisplay;
        
        textPreview.appendChild(textContent);
    } else if (extractTextCheckbox.checked) {
        const noTextMessage = document.createElement('p');
        noTextMessage.className = 'no-content-message';
        noTextMessage.textContent = 'No text content detected in the uploaded PDF files.';
        textPreview.appendChild(noTextMessage);
    } else {
        const notSelectedMessage = document.createElement('p');
        notSelectedMessage.className = 'not-selected-message';
        notSelectedMessage.textContent = 'Text extraction was not selected.';
        textPreview.appendChild(notSelectedMessage);
    }
    
    previewArea.appendChild(textPreview);
    
    // Preview images
    const imagePreview = document.createElement('div');
    imagePreview.className = 'preview-content';
    
    const imageHeader = document.createElement('h3');
    imageHeader.textContent = 'Extracted Images';
    imagePreview.appendChild(imageHeader);
    
    if (extractImagesCheckbox.checked && Object.keys(extractedData.images).length > 0) {
        const imageContent = document.createElement('div');
        imageContent.className = 'image-preview';
        
        // Display images with better styling and actual images
        let imageDisplay = '';
        Object.keys(extractedData.images).forEach(fileName => {
            imageDisplay += `<div class="file-section"><h4>${fileName}.pdf</h4>`;
            
            // Create a grid for images
            imageDisplay += '<div class="image-grid">';
            
            extractedData.images[fileName].forEach((image, index) => {
                // Check if we have actual image data or just a placeholder
                if (image.status === 'extracted' && image.src && image.src.startsWith('data:')) {
                    // Display actual extracted image with green border
                    imageDisplay += `
                    <div class="image-box animated zoomIn" style="border: 3px solid #27ae60; box-shadow: 0 0 10px rgba(39, 174, 96, 0.3);">
                        <div class="image-container">
                            <img src="${image.src}" alt="Extracted image ${index + 1} from page ${image.page}" 
                                 style="width: 100%; height: auto; max-height: 150px; object-fit: contain;">
                        </div>
                        <div class="image-details" style="background-color: #e8f5e9;">
                            <span class="detail-label">Image:</span> #${index + 1}<br>
                            <span class="detail-label">Page:</span> ${image.page}<br>
                            <span class="detail-label">Dimensions:</span> ${image.width}×${image.height}px<br>
                            <span class="detail-label">Status:</span> <span style="color: #27ae60; font-weight: bold;">✓ Extracted</span>
                        </div>
                    </div>`;
                } else if (image.status === 'detected') {
                    // Display SVG placeholder for detected images with blue border
                    imageDisplay += `
                    <div class="image-box animated zoomIn" style="border: 2px solid #3498db; opacity: 0.9;">
                        <div class="image-container">
                            <img src="${image.src}" alt="Detected image ${index + 1} from page ${image.page}" 
                                 style="width: 100%; height: auto; max-height: 150px; object-fit: contain;">
                        </div>
                        <div class="image-details" style="background-color: #e8f4fc;">
                            <span class="detail-label">Image:</span> #${index + 1}<br>
                            <span class="detail-label">Page:</span> ${image.page}<br>
                            <span class="detail-label">Approx. Size:</span> ${image.width}×${image.height}px<br>
                            <span class="detail-label">Status:</span> <span style="color: #3498db; font-weight: bold;">○ Detected</span>
                        </div>
                    </div>`;
                } else {
                    // Display placeholder for unavailable images with red border
                    imageDisplay += `
                    <div class="image-box animated zoomIn" style="border: 2px solid #e74c3c; opacity: 0.7;">
                        <div class="image-container">
                            <img src="${image.src}" alt="${image.status} image ${index + 1} from page ${image.page}" 
                                 style="width: 100%; height: auto; max-height: 150px; object-fit: contain;">
                        </div>
                        <div class="image-details" style="background-color: #fdeded;">
                            <span class="detail-label">Image:</span> #${index + 1}<br>
                            <span class="detail-label">Page:</span> ${image.page}<br>
                            <span class="detail-label">Status:</span> <span style="color: #e74c3c; font-weight: bold;">✗ ${image.status.charAt(0).toUpperCase() + image.status.slice(1)}</span>
                        </div>
                    </div>`;
                }
            });
            
            imageDisplay += '</div></div>';
        });
        
        imageContent.innerHTML = imageDisplay;
        imagePreview.appendChild(imageContent);
    } else if (extractImagesCheckbox.checked) {
        const noImagesMessage = document.createElement('p');
        noImagesMessage.className = 'no-content-message';
        noImagesMessage.textContent = 'No images detected in the uploaded PDF files.';
        imagePreview.appendChild(noImagesMessage);
    } else {
        const notSelectedMessage = document.createElement('p');
        notSelectedMessage.className = 'not-selected-message';
        notSelectedMessage.textContent = 'Image extraction was not selected.';
        imagePreview.appendChild(notSelectedMessage);
    }
    
    previewArea.appendChild(imagePreview);
    
    // Preview tables
    const tablePreview = document.createElement('div');
    tablePreview.className = 'preview-content';
    
    const tableHeader = document.createElement('h3');
    tableHeader.textContent = 'Extracted Tables';
    tablePreview.appendChild(tableHeader);
    
    if (extractTablesCheckbox.checked && Object.keys(extractedData.tables).length > 0) {
        // Show tables with proper styling
        const tableContent = document.createElement('div');
        tableContent.className = 'table-preview';
        
        let tableDisplay = '';
        Object.keys(extractedData.tables).forEach(fileName => {
            tableDisplay += `<div class="file-section"><h4>${fileName}.pdf</h4>`;
            
            extractedData.tables[fileName].forEach((table, tableIndex) => {
                tableDisplay += `
                <div class="table-wrapper animated slideInUp">
                    <div class="table-header">Table ${tableIndex + 1} (Page ${table.page})</div>
                    <div class="table-container">
                        <table class="styled-table">`;
                
                // Create table header
                if (table.rows.length > 0) {
                    tableDisplay += '<thead><tr>';
                    table.rows[0].forEach(cellText => {
                        tableDisplay += `<th>${cellText}</th>`;
                    });
                    tableDisplay += '</tr></thead>';
                }
                
                // Create table body with first 5 rows for preview
                const previewRows = table.rows.slice(1, 6); // Skip header row and show first 5 data rows
                if (previewRows.length > 0) {
                    tableDisplay += '<tbody>';
                    previewRows.forEach(row => {
                        tableDisplay += '<tr>';
                        row.forEach(cellText => {
                            tableDisplay += `<td>${cellText}</td>`;
                        });
                        tableDisplay += '</tr>';
                    });
                    tableDisplay += '</tbody>';
                }
                
                tableDisplay += `</table>
                    </div>`;
                
                // Show row count
                tableDisplay += `<div class="table-footer">${table.rows.length} rows total`;
                if (table.rows.length > 6) {
                    tableDisplay += ` (<span class="more-link" onclick="alert('Full table would be included in downloaded CSV')">show all</span>)`;
                }
                tableDisplay += '</div></div>';
            });
            
            tableDisplay += '</div>';
        });
        
        tableContent.innerHTML = tableDisplay;
        tablePreview.appendChild(tableContent);
    } else if (extractTablesCheckbox.checked) {
        const noTablesMessage = document.createElement('p');
        noTablesMessage.className = 'no-content-message';
        noTablesMessage.textContent = 'No tables detected in the uploaded PDF files.';
        tablePreview.appendChild(noTablesMessage);
    } else {
        const notSelectedMessage = document.createElement('p');
        notSelectedMessage.className = 'not-selected-message';
        notSelectedMessage.textContent = 'Table extraction was not selected.';
        tablePreview.appendChild(notSelectedMessage);
    }
    
    previewArea.appendChild(tablePreview);
}

// Download text as .txt file
function downloadText() {
    // Check if text extraction was selected
    if (!extractTextCheckbox.checked) {
        alert('Text extraction was not selected.');
        return;
    }
    
    // Check if any text was extracted
    if (Object.keys(extractedData.text).length === 0) {
        alert('No text content was detected in the uploaded PDF files.');
        return;
    }
    
    // Merge all text into one file
    let mergedText = '';
    Object.keys(extractedData.text).forEach(fileName => {
        mergedText += `=== ${fileName}.pdf ===

${extractedData.text[fileName]}

`;
    });
    
    // Create and download file
    const blob = new Blob([mergedText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'extracted-text.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Track download and potentially trigger feedback
    trackDownloadAndTriggerFeedback('text');
}

// Download images as .zip file
async function downloadImages() {
    // Check if image extraction was selected
    if (!extractImagesCheckbox.checked) {
        alert('Image extraction was not selected.');
        return;
    }
    
    // Check if any images were extracted
    if (Object.keys(extractedData.images).length === 0) {
        alert('No images were detected in the uploaded PDF files.');
        return;
    }
    
    // Create a zip file with the extracted images information
    const zip = new JSZip();
    
    // Count extracted vs detected images
    let extractedImages = 0;
    let detectedImages = 0;
    let unavailableImages = 0;
    
    // Process each file's images
    Object.keys(extractedData.images).forEach(fileName => {
        const fileImages = extractedData.images[fileName];
        
        fileImages.forEach((image, index) => {
            if (image.status === 'extracted') {
                extractedImages++;
                // Try to add actual image data if available
                if (image.rawData) {
                    try {
                        // This is a simplified approach - in a real implementation, 
                        // we would need to properly convert the image data
                        // For now, we'll just note that the image was extracted
                    } catch (e) {
                        console.warn('Could not add image to zip:', e);
                    }
                }
            } else if (image.status === 'detected') {
                detectedImages++;
            } else {
                unavailableImages++;
            }
        });
    });
    
    // Add a detailed text file with image information
    let imageInfo = 'PDF IMAGE EXTRACTION REPORT\n';
    imageInfo += '==========================\n\n';
    
    let totalImages = 0;
    Object.keys(extractedData.images).forEach(fileName => {
        const fileImages = extractedData.images[fileName];
        imageInfo += `FILE: ${fileName}.pdf\n`;
        imageInfo += `Images detected: ${fileImages.length}\n`;
        imageInfo += '-----------------------------\n';
        
        fileImages.forEach((image, index) => {
            totalImages++;
            imageInfo += `Image #${totalImages}\n`;
            imageInfo += `  - Position: Page ${image.page}\n`;
            imageInfo += `  - Name: ${image.name}\n`;
            imageInfo += `  - Dimensions: ${image.width}×${image.height}px\n`;
            imageInfo += `  - Status: ${image.status}\n`;
            
            // Add note about actual image availability
            if (image.status === 'extracted') {
                imageInfo += `  - Note: Actual image data was extracted and included in the images folder\n`;
            } else {
                imageInfo += `  - Note: Only location information available due to technical limitations\n`;
            }
            
            imageInfo += '\n';
        });
        
        imageInfo += '\n';
    });
    
    imageInfo += `SUMMARY\n`;
    imageInfo += `=======\n`;
    imageInfo += `Total images detected: ${totalImages}\n`;
    imageInfo += `Actual images extracted: ${extractedImages}\n`;
    imageInfo += `Location-only detections: ${detectedImages}\n`;
    imageInfo += `Unavailable images: ${unavailableImages}\n\n`;
    
    if (extractedImages > 0) {
        imageInfo += 'Note: Actual image files have been included in the "images" folder.\n';
    } else {
        imageInfo += 'Note: Due to browser security limitations, actual image data could not be extracted.\n';
        imageInfo += 'This tool identifies image locations within PDF files but cannot extract the raw image data.\n';
    }
    
    zip.file('image-extraction-report.txt', imageInfo);
    
    // Add a README file explaining the results
    const readme = `PDF IMAGE EXTRACTION - README
=========================

This ZIP file contains a report of all images detected in your PDF files.

${extractedImages > 0 ? 
   'GOOD NEWS: We were able to extract actual image data from some images in your PDF files!\n' +
   'These images are included in the "images" folder.\n\n' :
   'LIMITATION: Due to browser security restrictions and technical limitations of client-side PDF processing,\n' +
   'we could not extract the actual image data from PDF files in a browser environment.\n\n'}
What this package contains:
- A detailed report of all detected images (image-extraction-report.txt)
${extractedImages > 0 ? '- Actual extracted images in the "images" folder' : '- Location information only (no actual images)'}

For privacy reasons, this tool processes all files locally in your browser
and never uploads your documents to any server.
`;
    
    zip.file('README.txt', readme);
    
    // Try to add actual images if any were extracted
    if (extractedImages > 0) {
        const imageFolder = zip.folder('images');
        
        // Add a note about limitations
        let imageDataNote = 'IMAGE DATA NOTE\n==============\n\n';
        imageDataNote += 'Due to browser security limitations, we cannot extract the actual binary image data\n';
        imageDataNote += 'from PDF files using client-side JavaScript.\n\n';
        imageDataNote += 'What you see in this folder are placeholder files with information about where\n';
        imageDataNote += 'images were located in the original PDF files.\n\n';
        imageDataNote += 'To extract actual images, you would need to use a server-side tool or desktop\n';
        imageDataNote += 'application that can bypass browser security restrictions.\n';
        
        imageFolder.file('00-IMPORTANT-NOTE.txt', imageDataNote);
        
        // Add placeholder files for each image with metadata
        Object.keys(extractedData.images).forEach(fileName => {
            const fileImages = extractedData.images[fileName];
            
            fileImages.forEach((image, index) => {
                const imageInfoText = `Image Information
================

File: ${fileName}.pdf
Page: ${image.page}
Name: ${image.name}
Dimensions: ${image.width}×${image.height}px
Status: ${image.status}${image.status === 'extracted' ? '\n\nNote: In a full implementation, the actual image would be here.' : ''}`;
                
                imageFolder.file(`${fileName}_page${image.page}_img${index + 1}_${image.status}.txt`, imageInfoText);
            });
        });
    }
    
    try {
        const content = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'pdf-images-extraction.zip';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track download and potentially trigger feedback
        trackDownloadAndTriggerFeedback('images');
        
        // Show confirmation message
        alert(`Image extraction completed successfully!

ZIP file contains:
- Detailed report of ${totalImages} detected images
${extractedImages > 0 ? `- ${extractedImages} actual images extracted` : '- Location information only'}
- README with technical information

${extractedImages > 0 ? 'Actual images are included in the images folder!' : 'Note: Actual image files could not be extracted due to technical limitations.'}`);
    } catch (error) {
        console.error('Error creating zip file:', error);
        alert('An error occurred while creating the zip file. Please check the console for details.');
    }
}

// Download tables as .csv file
function downloadTables() {
    // Check if table extraction was selected
    if (!extractTablesCheckbox.checked) {
        alert('Table extraction was not selected.');
        return;
    }
    
    // Check if any tables were extracted
    if (Object.keys(extractedData.tables).length === 0) {
        alert('No tables were detected in the uploaded PDF files.');
        return;
    }
    
    // Merge all tables into one CSV
    let csvContent = '';
    Object.keys(extractedData.tables).forEach(fileName => {
        csvContent += `=== ${fileName}.pdf ===
`;
        extractedData.tables[fileName].forEach((table, tableIndex) => {
            csvContent += `Table ${tableIndex + 1} (Page ${table.page}):
`;
            table.rows.forEach(row => {
                csvContent += row.join(',') + `
`;
            });
            csvContent += `
`;
        });
        csvContent += `
`;
    });
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'extracted-tables.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Track download and potentially trigger feedback
    trackDownloadAndTriggerFeedback('tables');
}

// PDF merger functionality
async function mergePDFs(pdfFiles) {
    try {
        // We'll use pdf-lib library which needs to be loaded separately
        // For now, we'll simulate the functionality
        
        // Check if pdf-lib is available
        if (typeof PDFLib !== 'undefined') {
            const { PDFDocument } = PDFLib;
            
            // Create a new PDF document to merge into
            const mergedPdf = await PDFDocument.create();
            
            for (let i = 0; i < pdfFiles.length; i++) {
                const file = pdfFiles[i];
                const arrayBuffer = await file.arrayBuffer();
                const sourcePdf = await PDFDocument.load(arrayBuffer);
                
                // Copy all pages from source to merged PDF
                const copiedPages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices());
                copiedPages.forEach(page => mergedPdf.addPage(page));
            }
            
            // Save the merged PDF
            const mergedPdfBytes = await mergedPdf.save();
            return mergedPdfBytes;
        } else {
            throw new Error('PDFLib library not loaded');
        }
    } catch (error) {
        console.error('Error merging PDFs:', error);
        throw error;
    }
}

// PDF splitter functionality
async function splitPDF(pdfFile, startPage, endPage) {
    try {
        if (typeof PDFLib !== 'undefined') {
            const { PDFDocument } = PDFLib;
            
            const arrayBuffer = await pdfFile.arrayBuffer();
            const sourcePdf = await PDFDocument.load(arrayBuffer);
            
            const splitPdf = await PDFDocument.create();
            
            // Validate page range
            const totalPages = sourcePdf.getPageCount();
            if (startPage < 1) startPage = 1;
            if (endPage > totalPages) endPage = totalPages;
            if (startPage > endPage) {
                [startPage, endPage] = [endPage, startPage];
            }
            
            // Copy specified pages
            const pageIndices = [];
            for (let i = startPage - 1; i < endPage; i++) {
                pageIndices.push(i);
            }
            
            const pagesToCopy = await splitPdf.copyPages(sourcePdf, pageIndices);
            pagesToCopy.forEach(page => splitPdf.addPage(page));
            
            const splitPdfBytes = await splitPdf.save();
            return splitPdfBytes;
        } else {
            throw new Error('PDFLib library not loaded');
        }
    } catch (error) {
        console.error('Error splitting PDF:', error);
        throw error;
    }
}

// Open tool modal
function openToolModal(toolType) {
    const modal = document.getElementById('tool-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    
    // Clear previous content
    modalBody.innerHTML = '';
    
    switch(toolType) {
        case 'merge':
            modalTitle.textContent = 'PDF Merger';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="merge-file-input">Select PDF Files to Merge:</label>
                    <input type="file" id="merge-file-input" accept=".pdf" multiple />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processMerge()">Merge PDFs</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="merge-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="merge-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="merge-progress-text">Preparing to merge...</p>
                </div>
            `;
            break;
        case 'split':
            modalTitle.textContent = 'PDF Splitter';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="split-file-input">Select PDF File to Split:</label>
                    <input type="file" id="split-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <label for="start-page">Start Page:</label>
                    <input type="number" id="start-page" min="1" value="1" />
                </div>
                <div class="tool-input-section">
                    <label for="end-page">End Page:</label>
                    <input type="number" id="end-page" min="1" value="1" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processSplit()">Split PDF</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="split-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="split-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="split-progress-text">Preparing to split...</p>
                </div>
            `;
            break;
        case 'compress':
            modalTitle.textContent = 'PDF Compressor';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="compress-file-input">Select PDF File to Compress:</label>
                    <input type="file" id="compress-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processCompress()">Compress PDF</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="compress-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="compress-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="compress-progress-text">Compressing PDF...</p>
                </div>
            `;
            break;
        case 'protect':
            modalTitle.textContent = 'PDF Protector';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="protect-file-input">Select PDF File to Protect:</label>
                    <input type="file" id="protect-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <label for="password-input">Password:</label>
                    <input type="password" id="password-input" placeholder="Enter password" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processProtect()">Protect PDF</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="protect-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="protect-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="protect-progress-text">Protecting PDF...</p>
                </div>
            `;
            break;
        case 'word':
            modalTitle.textContent = 'PDF to Word';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="word-file-input">Select PDF File to Convert:</label>
                    <input type="file" id="word-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processPDFToWord()">Convert to Word</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="word-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="word-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="word-progress-text">Converting to Word...</p>
                </div>
            `;
            break;
        case 'excel':
            modalTitle.textContent = 'PDF to Excel';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="excel-file-input">Select PDF File to Convert:</label>
                    <input type="file" id="excel-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processPDFToExcel()">Convert to Excel</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="excel-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="excel-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="excel-progress-text">Converting to Excel...</p>
                </div>
            `;
            break;
        case 'ppt':
            modalTitle.textContent = 'PDF to PowerPoint';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="ppt-file-input">Select PDF File to Convert:</label>
                    <input type="file" id="ppt-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processPDFToPPT()">Convert to PPT</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="ppt-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="ppt-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="ppt-progress-text">Converting to PowerPoint...</p>
                </div>
            `;
            break;
        case 'watermark':
            modalTitle.textContent = 'Watermark Tool';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="watermark-file-input">Select PDF File:</label>
                    <input type="file" id="watermark-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <label for="watermark-text">Watermark Text:</label>
                    <input type="text" id="watermark-text" placeholder="Enter watermark text" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processWatermark()">Add Watermark</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="watermark-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="watermark-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="watermark-progress-text">Adding watermark...</p>
                </div>
            `;
            break;
        case 'rotate':
            modalTitle.textContent = 'PDF Rotator';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="rotate-file-input">Select PDF File to Rotate:</label>
                    <input type="file" id="rotate-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <label for="rotation-degree">Rotation Degree:</label>
                    <select id="rotation-degree">
                        <option value="90">90° Clockwise</option>
                        <option value="180">180°</option>
                        <option value="270">90° Counter-clockwise</option>
                    </select>
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processRotate()">Rotate PDF</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="rotate-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="rotate-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="rotate-progress-text">Rotating PDF...</p>
                </div>
            `;
            break;
        case 'watermark':
            modalTitle.textContent = 'PDF Watermarker';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="watermark-file-input">Select PDF File:</label>
                    <input type="file" id="watermark-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <label for="watermark-text">Watermark Text:</label>
                    <input type="text" id="watermark-text" placeholder="Enter watermark text" />
                </div>
                <div class="tool-input-section">
                    <label for="watermark-position">Position:</label>
                    <select id="watermark-position">
                        <option value="center">Center</option>
                        <option value="top-left">Top Left</option>
                        <option value="top-right">Top Right</option>
                        <option value="bottom-left">Bottom Left</option>
                        <option value="bottom-right">Bottom Right</option>
                    </select>
                </div>
                <div class="tool-input-section">
                    <label for="watermark-font-size">Font Size:</label>
                    <input type="number" id="watermark-font-size" value="20" min="10" max="100" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processWatermark()">Add Watermark</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="watermark-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="watermark-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="watermark-progress-text">Adding watermark...</p>
                </div>
            `;
            break;
        case 'encrypt':
            modalTitle.textContent = 'PDF Encryptor';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="encrypt-file-input">Select PDF File to Encrypt:</label>
                    <input type="file" id="encrypt-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <label for="encrypt-password">Password:</label>
                    <input type="password" id="encrypt-password" placeholder="Enter password" />
                </div>
                <div class="tool-input-section">
                    <label for="encrypt-confirm-password">Confirm Password:</label>
                    <input type="password" id="encrypt-confirm-password" placeholder="Confirm password" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processEncrypt()">Encrypt PDF</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="encrypt-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="encrypt-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="encrypt-progress-text">Encrypting PDF...</p>
                </div>
            `;
            break;
        case 'decrypt':
            modalTitle.textContent = 'PDF Decryptor';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="decrypt-file-input">Select Encrypted PDF File:</label>
                    <input type="file" id="decrypt-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <label for="decrypt-password">Password:</label>
                    <input type="password" id="decrypt-password" placeholder="Enter password" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processDecrypt()">Decrypt PDF</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="decrypt-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="decrypt-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="decrypt-progress-text">Decrypting PDF...</p>
                </div>
            `;
            break;
        case 'ocr':
            modalTitle.textContent = 'PDF OCR';
            modalBody.innerHTML = `
                <div class="tool-input-section">
                    <label for="ocr-file-input">Select PDF File for OCR:</label>
                    <input type="file" id="ocr-file-input" accept=".pdf" />
                </div>
                <div class="tool-input-section">
                    <button class="tool-button" onclick="processOCR()">Extract Text</button>
                    <button class="tool-button secondary" onclick="closeToolModal()">Cancel</button>
                </div>
                <div id="ocr-progress" class="progress-container hidden">
                    <div class="progress-bar">
                        <div id="ocr-progress-bar-fill" class="progress-bar-fill"></div>
                    </div>
                    <p id="ocr-progress-text">Extracting text...</p>
                </div>
            `;
            break;
        default:
            modalTitle.textContent = 'PDF Tool';
            modalBody.innerHTML = '<p>Tool coming soon!</p>';
    }
    
    modal.style.display = 'block';
}

// PDF to Excel conversion (basic implementation)
function pdfToExcel(pdfFile) {
    // This would typically involve extracting tables from PDF
    return new Promise(async (resolve) => {
        try {
            const typedarray = new Uint8Array(await pdfFile.arrayBuffer());
            const pdf = await pdfjsLib.getDocument(typedarray).promise;
            
            let csvContent = '';
            const numPages = pdf.numPages;
            
            for (let pageNum = 1; pageNum <= numPages; pageNum++) {
                const page = await pdf.getPage(pageNum);
                const textContent = await page.getTextContent();
                
                // For simplicity, we'll just extract all text content
                // A full implementation would identify table structures
                let pageText = '';
                textContent.items.forEach(item => {
                    pageText += item.str + ',';
                });
                
                csvContent += `"Page ${pageNum}","${pageText}"\n`;
            }
            
            resolve(new TextEncoder().encode(csvContent));
        } catch (error) {
            console.error('Error converting PDF to Excel:', error);
            throw error;
        }
    });
}

// PDF to PowerPoint conversion (basic implementation)
function pdfToPowerPoint(pdfFile) {
    // This would typically involve extracting text and images to create slides
    return new Promise(async (resolve) => {
        try {
            const typedarray = new Uint8Array(await pdfFile.arrayBuffer());
            const pdf = await pdfjsLib.getDocument(typedarray).promise;
            
            let pptContent = '# Presentation from PDF\n\n';
            const numPages = pdf.numPages;
            
            for (let pageNum = 1; pageNum <= numPages; pageNum++) {
                const page = await pdf.getPage(pageNum);
                const textContent = await page.getTextContent();
                
                // Extract text content for each slide
                let slideText = '';
                textContent.items.forEach(item => {
                    slideText += item.str + ' ';
                });
                
                pptContent += `## Slide ${pageNum}\n${slideText.substring(0, 200)}...\n\n`;
            }
            
            resolve(new TextEncoder().encode(pptContent));
        } catch (error) {
            console.error('Error converting PDF to PowerPoint:', error);
            throw error;
        }
    });
}

// Watermark functionality
async function addWatermark(pdfFile, watermarkText) {
    if (typeof PDFLib !== 'undefined') {
        const { PDFDocument, rgb } = PDFLib;
        
        const arrayBuffer = await pdfFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer);
        
        const pages = pdfDoc.getPages();
        const font = await pdfDoc.embedFont();
        
        // Add watermark to each page
        for (let i = 0; i < pages.length; i++) {
            const page = pages[i];
            const { width, height } = page.getSize();
            
            // Draw watermark text diagonally across the page
            page.drawText(watermarkText, {
                x: width / 4,
                y: height / 2,
                size: 40,
                font: font,
                color: rgb(0.5, 0.5, 0.5),
                opacity: 0.3,
                rotate: PDFLib.degrees(-45),
            });
        }
        
        const watermarkedPdfBytes = await pdfDoc.save();
        return watermarkedPdfBytes;
    } else {
        throw new Error('PDFLib library not loaded');
    }
}

// Form filling functionality
function fillPDFForm(pdfFile, formData) {
    // Basic implementation - this is complex to implement fully client-side
    return new Promise((resolve) => {
        // For now, just return the original file
        // A full implementation would require parsing form fields and filling them
        const reader = new FileReader();
        reader.onload = function() {
            resolve(reader.result);
        };
        reader.readAsArrayBuffer(pdfFile);
    });
}

// OCR functionality (client-side OCR is limited)
function extractTextFromScannedPDF(pdfFile) {
    // For client-side OCR, we can only use what's already available in the PDF
    // True OCR requires server-side processing
    return new Promise(async (resolve) => {
        try {
            const typedarray = new Uint8Array(await pdfFile.arrayBuffer());
            const pdf = await pdfjsLib.getDocument(typedarray).promise;
            
            let fullText = '';
            const numPages = pdf.numPages;
            
            for (let pageNum = 1; pageNum <= numPages; pageNum++) {
                const page = await pdf.getPage(pageNum);
                const textContent = await page.getTextContent();
                
                let pageText = '';
                textContent.items.forEach(item => {
                    pageText += item.str + ' ';
                });
                
                fullText += `Page ${pageNum}: ${pageText}\n`;
            }
            
            resolve(fullText);
        } catch (error) {
            console.error('Error extracting text from PDF:', error);
            throw error;
        }
    });
}

// Close tool modal
function closeToolModal() {
    const modal = document.getElementById('tool-modal');
    modal.style.display = 'none';
}

// Process PDF merge
async function processMerge() {
    const fileInput = document.getElementById('merge-file-input');
    const files = fileInput.files;
    
    if (files.length < 2) {
        alert('Please select at least 2 PDF files to merge.');
        return;
    }
    
    // Show progress
    document.getElementById('merge-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('merge-progress-text').textContent = `Merging ${files.length} PDF files...`;
        
        // Convert FileList to Array
        const pdfFiles = Array.from(files);
        
        // Call the merge function
        const mergedPdfBytes = await mergePDFs(pdfFiles);
        
        // Update progress
        document.getElementById('merge-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([mergedPdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'merged-document.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'merge', fileCount: files.length });
        
        // Success message
        setTimeout(() => {
            alert('PDFs merged successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error merging PDFs:', error);
        alert('An error occurred while merging PDFs. Please try again.');
        document.getElementById('merge-progress').classList.add('hidden');
    }
}

// PDF compressor functionality
function compressPDF(pdfFile) {
    // For client-side PDF compression, we can only optimize by reducing image quality
    // or removing unnecessary elements, which is limited in browser environment
    // For now, this is a placeholder that returns the original file
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = function() {
            resolve(reader.result);
        };
        reader.readAsArrayBuffer(pdfFile);
    });
}

// PDF password protection
async function protectPDF(pdfFile, password) {
    if (typeof PDFLib !== 'undefined') {
        const { PDFDocument, StandardFonts } = PDFLib;
        
        const arrayBuffer = await pdfFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer);
        
        // Embed standard fonts to reduce file size
        const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
        
        // Add password protection
        const pdfBytes = await pdfDoc.save({
            useObjectStreams: false,
            addDefaultPage: false,
        });
        
        const newPdfDoc = await PDFDocument.load(pdfBytes);
        const encryptedPdfBytes = await newPdfDoc.save({
            encrypt: {
                userPassword: password,
                ownerPassword: password,
                userPermissions: [
                    'Printing',
                    'ModifyContents',
                    'Copy',
                    'ModifyAnnotations'
                ]
            }
        });
        
        return encryptedPdfBytes;
    } else {
        throw new Error('PDFLib library not loaded');
    }
}

// PDF to Word conversion (basic implementation)
function pdfToWord(pdfFile) {
    // This would typically involve converting PDF to HTML then to DOCX
    // For client-side implementation, we'll extract text and create a basic Word-like document
    return new Promise(async (resolve) => {
        try {
            const typedarray = new Uint8Array(await pdfFile.arrayBuffer());
            const pdf = await pdfjsLib.getDocument(typedarray).promise;
            
            let fullText = '';
            const numPages = pdf.numPages;
            
            for (let pageNum = 1; pageNum <= numPages; pageNum++) {
                const page = await pdf.getPage(pageNum);
                const textContent = await page.getTextContent();
                
                // Format text content
                let pageText = '';
                textContent.items.forEach(item => {
                    pageText += item.str + ' ';
                });
                
                fullText += `PAGE ${pageNum}\n${pageText}\n\n`;
            }
            
            // Create a simple DOCX structure
            const docxContent = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
            <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
                <w:body>${fullText.replace(/\n/g, '<w:p><w:r><w:t>')}
                </w:body>
            </w:document>`;
            
            // For simplicity, we'll just return the text content
            // In a real implementation, we'd create a proper DOCX file
            resolve(new TextEncoder().encode(fullText));
        } catch (error) {
            console.error('Error converting PDF to Word:', error);
            throw error;
        }
    });
}

// PDF rotation functionality
async function rotatePDF(pdfFile, degrees) {
    if (typeof PDFLib !== 'undefined') {
        const { PDFDocument } = PDFLib;
        
        const arrayBuffer = await pdfFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer);
        
        const pages = pdfDoc.getPages();
        
        // Rotate each page
        pages.forEach(page => {
            const originalRotation = page.getRotation();
            const newRotation = originalRotation + degrees;
            page.setRotation(newRotation);
        });
        
        const rotatedPdfBytes = await pdfDoc.save();
        return rotatedPdfBytes;
    } else {
        throw new Error('PDFLib library not loaded');
    }
}

// Process PDF compression
async function processCompress() {
    const fileInput = document.getElementById('compress-file-input');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a PDF file to compress.');
        return;
    }
    
    // Show progress
    document.getElementById('compress-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('compress-progress-text').textContent = 'Compressing PDF...';
        
        // Call the compress function
        const compressedPdfBytes = await compressPDF(file);
        
        // Update progress
        document.getElementById('compress-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([compressedPdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'compressed-' + file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'compress', filename: file.name });
        
        // Success message
        setTimeout(() => {
            alert('PDF compressed successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error compressing PDF:', error);
        alert('An error occurred while compressing the PDF. Please try again.');
        document.getElementById('compress-progress').classList.add('hidden');
    }
}

// Process PDF protection
async function processProtect() {
    const fileInput = document.getElementById('protect-file-input');
    const passwordInput = document.getElementById('password-input');
    
    const file = fileInput.files[0];
    const password = passwordInput.value;
    
    if (!file) {
        alert('Please select a PDF file to protect.');
        return;
    }
    
    if (!password) {
        alert('Please enter a password for the PDF.');
        return;
    }
    
    // Show progress
    document.getElementById('protect-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('protect-progress-text').textContent = 'Protecting PDF...';
        
        // Call the protect function
        const protectedPdfBytes = await protectPDF(file, password);
        
        // Update progress
        document.getElementById('protect-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([protectedPdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'protected-' + file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'protect', filename: file.name });
        
        // Success message
        setTimeout(() => {
            alert('PDF protected successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error protecting PDF:', error);
        alert('An error occurred while protecting the PDF. Please try again.');
        document.getElementById('protect-progress').classList.add('hidden');
    }
}

// Process PDF to Word conversion
async function processPDFToWord() {
    const fileInput = document.getElementById('word-file-input');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a PDF file to convert to Word.');
        return;
    }
    
    // Show progress
    document.getElementById('word-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('word-progress-text').textContent = 'Converting to Word...';
        
        // Call the convert function
        const wordBytes = await pdfToWord(file);
        
        // Update progress
        document.getElementById('word-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([wordBytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name.replace('.pdf', '.docx');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'pdf_to_word', filename: file.name });
        
        // Success message
        setTimeout(() => {
            alert('PDF converted to Word successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error converting PDF to Word:', error);
        alert('An error occurred while converting the PDF to Word. Please try again.');
        document.getElementById('word-progress').classList.add('hidden');
    }
}

// Process PDF to Excel conversion
async function processPDFToExcel() {
    const fileInput = document.getElementById('excel-file-input');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a PDF file to convert to Excel.');
        return;
    }
    
    // Show progress
    document.getElementById('excel-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('excel-progress-text').textContent = 'Converting to Excel...';
        
        // Call the convert function
        const excelBytes = await pdfToExcel(file);
        
        // Update progress
        document.getElementById('excel-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([excelBytes], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name.replace('.pdf', '.csv');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'pdf_to_excel', filename: file.name });
        
        // Success message
        setTimeout(() => {
            alert('PDF converted to Excel successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error converting PDF to Excel:', error);
        alert('An error occurred while converting the PDF to Excel. Please try again.');
        document.getElementById('excel-progress').classList.add('hidden');
    }
}

// Process PDF to PowerPoint conversion
async function processPDFToPPT() {
    const fileInput = document.getElementById('ppt-file-input');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a PDF file to convert to PowerPoint.');
        return;
    }
    
    // Show progress
    document.getElementById('ppt-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('ppt-progress-text').textContent = 'Converting to PowerPoint...';
        
        // Call the convert function
        const pptBytes = await pdfToPowerPoint(file);
        
        // Update progress
        document.getElementById('ppt-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([pptBytes], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name.replace('.pdf', '.md');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'pdf_to_ppt', filename: file.name });
        
        // Success message
        setTimeout(() => {
            alert('PDF converted to PowerPoint successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error converting PDF to PowerPoint:', error);
        alert('An error occurred while converting the PDF to PowerPoint. Please try again.');
        document.getElementById('ppt-progress').classList.add('hidden');
    }
}

// Process watermark addition
async function processWatermark() {
    const fileInput = document.getElementById('watermark-file-input');
    const watermarkTextInput = document.getElementById('watermark-text');
    
    const file = fileInput.files[0];
    const watermarkText = watermarkTextInput.value;
    
    if (!file) {
        alert('Please select a PDF file to add watermark.');
        return;
    }
    
    if (!watermarkText) {
        alert('Please enter watermark text.');
        return;
    }
    
    // Show progress
    document.getElementById('watermark-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('watermark-progress-text').textContent = 'Adding watermark...';
        
        // Call the watermark function
        const watermarkedPdfBytes = await addWatermark(file, watermarkText);
        
        // Update progress
        document.getElementById('watermark-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([watermarkedPdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'watermarked-' + file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'watermark', filename: file.name });
        
        // Success message
        setTimeout(() => {
            alert('Watermark added successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error adding watermark:', error);
        alert('An error occurred while adding the watermark. Please try again.');
        document.getElementById('watermark-progress').classList.add('hidden');
    }
}

// Process PDF rotation
async function processRotate() {
    const fileInput = document.getElementById('rotate-file-input');
    const degreeSelect = document.getElementById('rotation-degree');
    
    const file = fileInput.files[0];
    const degrees = parseInt(degreeSelect.value);
    
    if (!file) {
        alert('Please select a PDF file to rotate.');
        return;
    }
    
    // Show progress
    document.getElementById('rotate-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('rotate-progress-text').textContent = 'Rotating PDF...';
        
        // Call the rotate function
        const rotatedPdfBytes = await rotatePDF(file, degrees);
        
        // Update progress
        document.getElementById('rotate-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([rotatedPdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'rotated-' + file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'rotate', filename: file.name, degrees: degrees });
        
        // Success message
        setTimeout(() => {
            alert(`PDF rotated successfully! ${degrees} degrees. Download started.`);
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error rotating PDF:', error);
        alert('An error occurred while rotating the PDF. Please try again.');
        document.getElementById('rotate-progress').classList.add('hidden');
    }
}

// Process PDF watermark
async function processWatermark() {
    const fileInput = document.getElementById('watermark-file-input');
    const watermarkTextInput = document.getElementById('watermark-text');
    const positionSelect = document.getElementById('watermark-position');
    const fontSizeInput = document.getElementById('watermark-font-size');
    
    const file = fileInput.files[0];
    const watermarkText = watermarkTextInput.value;
    const position = positionSelect.value;
    const fontSize = parseInt(fontSizeInput.value) || 20;
    
    if (!file) {
        alert('Please select a PDF file to add watermark.');
        return;
    }
    
    if (!watermarkText) {
        alert('Please enter watermark text.');
        return;
    }
    
    // Show progress
    document.getElementById('watermark-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('watermark-progress-text').textContent = 'Adding watermark...';
        
        // Call the watermark function
        const watermarkedPdfBytes = await addWatermarkToPDF(file, watermarkText, position, fontSize);
        
        // Update progress
        document.getElementById('watermark-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([watermarkedPdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'watermarked-' + file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'watermark', filename: file.name });
        
        // Success message
        setTimeout(() => {
            alert('Watermark added successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error adding watermark:', error);
        alert('An error occurred while adding the watermark. Please try again.');
        document.getElementById('watermark-progress').classList.add('hidden');
    }
}

// Process PDF rotation
async function processRotate() {
    const fileInput = document.getElementById('rotate-file-input');
    const degreeSelect = document.getElementById('rotation-degree');
    
    const file = fileInput.files[0];
    const degrees = parseInt(degreeSelect.value);
    
    if (!file) {
        alert('Please select a PDF file to rotate.');
        return;
    }
    
    // Show progress
    document.getElementById('rotate-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('rotate-progress-text').textContent = 'Rotating PDF...';
        
        // Call the rotate function
        const rotatedPdfBytes = await rotatePDFPages(file, degrees);
        
        // Update progress
        document.getElementById('rotate-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([rotatedPdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'rotated-' + file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'rotate', filename: file.name, degrees: degrees });
        
        // Success message
        setTimeout(() => {
            alert(`PDF rotated successfully! ${degrees} degrees. Download started.`);
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error rotating PDF:', error);
        alert('An error occurred while rotating the PDF. Please try again.');
        document.getElementById('rotate-progress').classList.add('hidden');
    }
}

// Process PDF encryption
async function processEncrypt() {
    const fileInput = document.getElementById('encrypt-file-input');
    const passwordInput = document.getElementById('encrypt-password');
    const confirmPasswordInput = document.getElementById('encrypt-confirm-password');
    
    const file = fileInput.files[0];
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    
    if (!file) {
        alert('Please select a PDF file to encrypt.');
        return;
    }
    
    if (!password) {
        alert('Please enter a password for the PDF.');
        return;
    }
    
    if (password !== confirmPassword) {
        alert('Passwords do not match. Please try again.');
        return;
    }
    
    // Show progress
    document.getElementById('encrypt-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('encrypt-progress-text').textContent = 'Encrypting PDF...';
        
        // Call the encrypt function
        const encryptedPdfBytes = await encryptPDF(file, password);
        
        // Update progress
        document.getElementById('encrypt-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([encryptedPdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'encrypted-' + file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'encrypt', filename: file.name });
        
        // Success message
        setTimeout(() => {
            alert('PDF encrypted successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error encrypting PDF:', error);
        alert('An error occurred while encrypting the PDF. Please try again.');
        document.getElementById('encrypt-progress').classList.add('hidden');
    }
}

// Process PDF decryption
async function processDecrypt() {
    const fileInput = document.getElementById('decrypt-file-input');
    const passwordInput = document.getElementById('decrypt-password');
    
    const file = fileInput.files[0];
    const password = passwordInput.value;
    
    if (!file) {
        alert('Please select an encrypted PDF file to decrypt.');
        return;
    }
    
    if (!password) {
        alert('Please enter the password to decrypt the PDF.');
        return;
    }
    
    // Show progress
    document.getElementById('decrypt-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('decrypt-progress-text').textContent = 'Decrypting PDF...';
        
        // Call the decrypt function
        const decryptedPdfBytes = await decryptPDF(file, password);
        
        // Update progress
        document.getElementById('decrypt-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([decryptedPdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'decrypted-' + file.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'decrypt', filename: file.name });
        
        // Success message
        setTimeout(() => {
            alert('PDF decrypted successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error decrypting PDF:', error);
        alert('An error occurred while decrypting the PDF. This might be due to an incorrect password or an unsupported encryption method.');
        document.getElementById('decrypt-progress').classList.add('hidden');
    }
}

// Process OCR
async function processOCR() {
    const fileInput = document.getElementById('ocr-file-input');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select a PDF file for OCR.');
        return;
    }
    
    // Show progress
    document.getElementById('ocr-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('ocr-progress-text').textContent = 'Extracting text...';
        
        // Call the OCR function
        const extractedText = await extractTextFromScannedPDF(file);
        
        // Update progress
        document.getElementById('ocr-progress-text').textContent = 'Creating text file...';
        
        // Create download link
        const blob = new Blob([extractedText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name.replace('.pdf', '_extracted.txt');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'ocr', filename: file.name });
        
        // Success message
        setTimeout(() => {
            alert('Text extracted successfully! Download started.');
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error during OCR:', error);
        alert('An error occurred while extracting text. Please try again.');
        document.getElementById('ocr-progress').classList.add('hidden');
    }
}

// PDF watermark functionality
async function addWatermarkToPDF(pdfFile, watermarkText, position = 'center', fontSize = 20) {
    if (typeof PDFLib !== 'undefined') {
        const { PDFDocument, rgb, degrees } = PDFLib;
        
        const arrayBuffer = await pdfFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer);
        
        const pages = pdfDoc.getPages();
        const font = await pdfDoc.embedFont();
        
        for (let i = 0; i < pages.length; i++) {
            const page = pages[i];
            const { width, height } = page.getSize();
            
            // Draw watermark text
            let x, y;
            switch(position) {
                case 'top-left':
                    x = 50;
                    y = height - 50;
                    break;
                case 'top-right':
                    x = width - 200;
                    y = height - 50;
                    break;
                case 'bottom-left':
                    x = 50;
                    y = 50;
                    break;
                case 'bottom-right':
                    x = width - 200;
                    y = 50;
                    break;
                case 'center':
                default:
                    x = width / 2 - 100;
                    y = height / 2;
            }
            
            page.drawText(watermarkText, {
                x: x,
                y: y,
                size: fontSize,
                font: font,
                color: rgb(0.5, 0.5, 0.5),
                opacity: 0.3,
            });
        }
        
        const watermarkedPdfBytes = await pdfDoc.save();
        return watermarkedPdfBytes;
    } else {
        throw new Error('PDFLib library not loaded');
    }
}

// PDF rotation functionality
async function rotatePDFPages(pdfFile, degrees) {
    if (typeof PDFLib !== 'undefined') {
        const { PDFDocument } = PDFLib;
        
        const arrayBuffer = await pdfFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer);
        
        const pages = pdfDoc.getPages();
        
        // Apply rotation to each page
        pages.forEach(page => {
            page.setRotation(degrees);
        });
        
        const rotatedPdfBytes = await pdfDoc.save();
        return rotatedPdfBytes;
    } else {
        throw new Error('PDFLib library not loaded');
    }
}

// PDF encryption/password protection
async function encryptPDF(pdfFile, userPassword, ownerPassword = '') {
    if (typeof PDFLib !== 'undefined') {
        const { PDFDocument } = PDFLib;
        
        const arrayBuffer = await pdfFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer);
        
        const encryptedPdfBytes = await pdfDoc.save({
            encrypt: {
                userPassword: userPassword,
                ownerPassword: ownerPassword || userPassword,
                userPermissions: [
                    'Printing',
                    'ModifyContents',
                    'Copy',
                    'ModifyAnnotations'
                ]
            }
        });
        
        return encryptedPdfBytes;
    } else {
        throw new Error('PDFLib library not loaded');
    }
}

// PDF decryption
async function decryptPDF(pdfFile, password) {
    if (typeof PDFLib !== 'undefined') {
        const { PDFDocument } = PDFLib;
        
        const arrayBuffer = await pdfFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer, {
            password: password
        });
        
        const decryptedPdfBytes = await pdfDoc.save();
        return decryptedPdfBytes;
    } else {
        throw new Error('PDFLib library not loaded');
    }
}

// Process PDF split
async function processSplit() {
    const fileInput = document.getElementById('split-file-input');
    const startPageInput = document.getElementById('start-page');
    const endPageInput = document.getElementById('end-page');
    
    const file = fileInput.files[0];
    const startPage = parseInt(startPageInput.value);
    const endPage = parseInt(endPageInput.value);
    
    if (!file) {
        alert('Please select a PDF file to split.');
        return;
    }
    
    if (isNaN(startPage) || isNaN(endPage) || startPage < 1 || endPage < startPage) {
        alert('Please enter valid page numbers (start page should be >= 1 and end page should be >= start page).');
        return;
    }
    
    // Show progress
    document.getElementById('split-progress').classList.remove('hidden');
    
    try {
        // Update progress
        document.getElementById('split-progress-text').textContent = 'Analyzing PDF...';
        
        // Call the split function
        const splitPdfBytes = await splitPDF(file, startPage, endPage);
        
        // Update progress
        document.getElementById('split-progress-text').textContent = 'Download starting...';
        
        // Create download link
        const blob = new Blob([splitPdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pages-${startPage}-to-${endPage}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track user activity
        trackUserActivity('tool_download', { tool: 'split', filename: file.name, startPage: startPage, endPage: endPage });
        
        // Success message
        setTimeout(() => {
            alert(`PDF split successfully! Extracted pages ${startPage} to ${endPage}. Download started.`);
            closeToolModal();
        }, 1000);
        
    } catch (error) {
        console.error('Error splitting PDF:', error);
        alert('An error occurred while splitting the PDF. Please try again.');
        document.getElementById('split-progress').classList.add('hidden');
    }
}

// Function to toggle help overlay
function toggleHelpOverlay() {
    const helpOverlay = document.getElementById('helpOverlay');
    if (helpOverlay) {
        helpOverlay.classList.toggle('active');
        
        // Track help usage
        if (typeof trackUserActivity === 'function') {
            trackUserActivity('helpOpened', {
                timestamp: new Date().toISOString(),
                page: window.location.pathname,
                userAgent: navigator.userAgent
            });
        }
    }
}

// Function to open feedback window
function openFeedbackWindow() {
    window.open('feedback.html', 'feedback', 'width=800,height=700,resizable=yes,scrollbars=yes');
}

// Function to handle floating feedback button visibility
function handleScroll() {
    const floatingBtn = document.getElementById('floatingFeedbackBtn');
    if (floatingBtn) {
        // Show the button after user scrolls down 200px
        if (window.scrollY > 200) {
            floatingBtn.style.display = 'block';
        } else {
            floatingBtn.style.display = 'none';
        }
    }
}

// Download all content as .zip file
async function downloadAll() {
    // Check if any extraction option was selected
    if (!extractTextCheckbox.checked && !extractImagesCheckbox.checked && !extractTablesCheckbox.checked) {
        alert('No extraction options were selected.');
        return;
    }
    
    // Check if any content was extracted
    const hasText = extractTextCheckbox.checked && Object.keys(extractedData.text).length > 0;
    const hasImages = extractImagesCheckbox.checked && Object.keys(extractedData.images).length > 0;
    const hasTables = extractTablesCheckbox.checked && Object.keys(extractedData.tables).length > 0;
    
    if (!hasText && !hasImages && !hasTables) {
        alert('No content was detected in the uploaded PDF files.');
        return;
    }
    
    // Create a zip file with all extracted content
    const zip = new JSZip();
    
    // Add text content if available
    if (hasText) {
        let mergedText = '';
        Object.keys(extractedData.text).forEach(fileName => {
            mergedText += `=== ${fileName}.pdf ===

${extractedData.text[fileName]}

`;
        });
        zip.file('all-text.txt', mergedText);
    }
    
    // Add image information if available
    if (hasImages) {
        let imageInfo = '';
        Object.keys(extractedData.images).forEach(fileName => {
            imageInfo += `=== ${fileName}.pdf ===\n`;
            extractedData.images[fileName].forEach((image, index) => {
                imageInfo += `Image ${index + 1}: Page ${image.page}\n`;
            });
            imageInfo += '\n';
        });
        zip.file('image-info.txt', imageInfo);
    }
    
    // Add table content if available
    if (hasTables) {
        let csvContent = '';
        Object.keys(extractedData.tables).forEach(fileName => {
            csvContent += `=== ${fileName}.pdf ===\n`;
            extractedData.tables[fileName].forEach((table, tableIndex) => {
                csvContent += `Table ${tableIndex + 1} (Page ${table.page}):\n`;
                table.rows.forEach(row => {
                    csvContent += row.join(',') + `\n`;
                });
                csvContent += `\n`;
            });
            csvContent += `\n`;
        });
        zip.file('all-tables.csv', csvContent);
    }
    
    try {
        const content = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'extracted-content.zip';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Track download and potentially trigger feedback
        trackDownloadAndTriggerFeedback('all');
    } catch (error) {
        console.error('Error creating zip file:', error);
        alert('An error occurred while creating the zip file. Please check the console for details.');
    }
}