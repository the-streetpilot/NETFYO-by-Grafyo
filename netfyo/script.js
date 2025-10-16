const grid = document.getElementById('bingo-grid');
const popup = document.getElementById('popup');
const overlay = document.getElementById('overlay');
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const nameInput = document.getElementById('name-input');
const designationInput = document.getElementById('designation-input');
const captureBtn = document.getElementById('capture-btn');
const retakeBtn = document.getElementById('retake-btn');
const cancelBtn = document.getElementById('cancel-btn');
const confirmBtn = document.getElementById('confirm-btn');
const restartPopup = document.getElementById('restart-popup');
const confirmRestartBtn = document.getElementById('confirm-restart-btn');
const cancelRestartBtn = document.getElementById('cancel-restart-btn');
const collageSection = document.getElementById('collage-section');
const bingoSection = document.getElementById('bingo-section');
const collageCanvas = document.getElementById('collage-canvas');
const downloadBtn = document.getElementById('download-btn');
const endSessionBtn = document.getElementById('end-session-btn');
const restartBtn = document.getElementById('restart-btn');

let currentCell = null;
let stream = null;
let selfies = JSON.parse(localStorage.getItem('netFyoSelfies')) || {};
const letterGrid = [
    'A', 'B', 'S', 'N', 'K',
    'A', 'J', 'S', 'R', 'V',
    'F', 'B', 'N', 'M', 'H',
    'A', 'S', 'R', 'M', 'J',
    'A', 'D', 'N', 'K', 'H'
];

// Initialize NET-FYO grid
function initGrid() {
    const letterIndices = {};
    letterGrid.forEach(letter => letterIndices[letter] = letterIndices[letter] ? letterIndices[letter] + 1 : 0);
    
    grid.innerHTML = ''; // Clear existing grid
    for (let i = 0; i < 25; i++) {
        const cell = document.createElement('div');
        cell.classList.add('bingo-cell');
        const letter = letterGrid[i];
        cell.textContent = letter;
        cell.dataset.letter = letter;
        cell.dataset.index = letterIndices[letter]++;
        cell.dataset.gridIndex = i; // Store grid position
        cell.addEventListener('click', () => openPopup(cell));
        if (selfies[`${letter}-${cell.dataset.index}`]) {
            cell.classList.add('completed');
        }
        grid.appendChild(cell);
    }
}

// Open popup for selfie and details
async function openPopup(cell) {
    if (cell.classList.contains('completed')) return;
    currentCell = cell;
    popup.style.display = 'block';
    overlay.style.display = 'block';
    video.style.display = 'block'; // Explicitly set video to visible
    canvas.style.display = 'none'; // Hide canvas initially
    captureBtn.style.display = 'inline';
    retakeBtn.style.display = 'none';
    confirmBtn.style.display = 'none';

    try {
        // Request camera access with higher resolution constraints
        stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                facingMode: 'user',
                width: { ideal: 1280 },
                height: { ideal: 960 }
            } 
        });
        video.srcObject = stream;
        video.play(); // Explicitly start playing the video
        video.onloadedmetadata = () => {
            console.log('Video stream loaded:', video.videoWidth, video.videoHeight);
            // Ensure video is visible and playing
            if (!video.videoWidth || !video.videoHeight) {
                console.warn('Video dimensions not detected. Possible issue with camera stream.');
            }
        };
        video.onerror = (err) => {
            console.error('Video element error:', err);
            alert('Error loading video stream. Please try again.');
            closePopup();
        };
    } catch (err) {
        console.error('Error accessing camera:', err.name, err.message);
        let errorMessage = 'Unable to access camera. Please ensure camera permissions are granted.';
        if (err.name === 'NotAllowedError') {
            errorMessage = 'Camera access denied. Please allow camera access in your browser settings.';
        } else if (err.name === 'NotFoundError') {
            errorMessage = 'No camera found. Please connect a camera and try again.';
        } else {
            errorMessage = `Camera error: ${err.message}. Please try again.`;
        }
        alert(errorMessage);
        closePopup();
    }
}

// Capture selfie
captureBtn.addEventListener('click', () => {
    const maxSize = 360; // Resize to max 360x360 for 300 PPI
    const videoRatio = video.videoWidth / video.videoHeight;
    let canvasWidth, canvasHeight;
    if (videoRatio > 1) {
        canvasWidth = maxSize;
        canvasHeight = maxSize / videoRatio;
    } else {
        canvasWidth = maxSize * videoRatio;
        canvasHeight = maxSize;
    }
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');
    
    // Enhance image quality
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(video, 0, 0, canvasWidth, canvasHeight);
    
    // Apply basic image enhancements
    ctx.filter = 'brightness(1.1) contrast(1.2)';
    ctx.drawImage(canvas, 0, 0, canvasWidth, canvasHeight);
    
    console.log('Captured and resized image:', canvas.width, canvas.height);
    captureBtn.style.display = 'none';
    retakeBtn.style.display = 'inline';
    confirmBtn.style.display = 'inline';
    video.style.display = 'none';
    canvas.style.display = 'block';
});

// Retake selfie
retakeBtn.addEventListener('click', () => {
    canvas.style.display = 'none';
    video.style.display = 'block';
    captureBtn.style.display = 'inline';
    retakeBtn.style.display = 'none';
    confirmBtn.style.display = 'none';
});

// Cancel popup
cancelBtn.addEventListener('click', closePopup);

// Confirm details and selfie
confirmBtn.addEventListener('click', () => {
    const name = nameInput.value.trim();
    const designation = designationInput.value.trim();
    if (!name || !designation) {
        alert('Please enter both name and description.');
        return;
    }
    if (name[0].toUpperCase() !== currentCell.dataset.letter) {
        alert(`Name must start with the letter ${currentCell.dataset.letter}.`);
        return;
    }

    const letter = currentCell.dataset.letter;
    const index = currentCell.dataset.index;
    selfies[`${letter}-${index}`] = {
        image: canvas.toDataURL('image/png', 0.9), // Increased quality
        name,
        designation,
        gridIndex: currentCell.dataset.gridIndex // Save grid position
    };
    console.log('Saved selfie for:', `${letter}-${index}`, 'Size:', canvas.toDataURL('image/png', 0.9).length);
    localStorage.setItem('netFyoSelfies', JSON.stringify(selfies));
    currentCell.classList.add('completed');
    closePopup();
});

// Close popup and stop camera
function closePopup() {
    popup.style.display = 'none';
    overlay.style.display = 'none';
    nameInput.value = '';
    designationInput.value = '';
    canvas.style.display = 'none';
    video.style.display = 'block'; // Reset to block for next open
    captureBtn.style.display = 'inline';
    retakeBtn.style.display = 'none';
    confirmBtn.style.display = 'none';
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
        video.srcObject = null; // Clear the video source
    }
}

// Create and display collage
function createCollage() {
    console.log('Starting collage creation');
    collageCanvas.width = 1200; // Canvas width for 300 PPI
    collageCanvas.height = 1400; // Canvas height for 300 PPI
    const ctx = collageCanvas.getContext('2d');
    
    // Set background to #1267fa
    ctx.fillStyle = '#0060c7';
    ctx.fillRect(0, 0, collageCanvas.width, collageCanvas.height);

    // Draw header image (1200x200)
    const headerPromise = new Promise(resolve => {
        const headerImg = new Image();
        headerImg.src = 'pic/headerc.png';
        headerImg.onload = () => {
            ctx.drawImage(headerImg, 0, 20, 1200, 200);
            console.log('Loaded header image: 1200x200');
            resolve();
        };
        headerImg.onerror = () => {
            console.error('Failed to load header image: pic/header.png');
            // Draw a placeholder rectangle if header fails to load
            ctx.fillStyle = '#1267fa';
            ctx.fillRect(0, 20, 1200, 200);
            ctx.font = '40px Inter';
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Header Placeholder', 600, 120);
            resolve(); // Continue even if header fails
        };
    });

    // Draw footer text with increased font size
    ctx.font = '40px Inters';
    ctx.fillStyle = '#ffffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NETFYO Networking Session By IEEE Student Branch of MCET', collageCanvas.width / 2, collageCanvas.height - 44);

    // Draw 5x5 grid of images, centered in the middle 1200px
    const cellSize = 200; // Size of each cell for 300 PPI
    const gap = 40; // Increased gap between cells for name labels
    const gridSize = 5 * cellSize + 4 * gap; // Total grid size (1160px)
    const offsetX = (collageCanvas.width - gridSize) / 2; // Center offset (20px)
    const offsetY = 220 + (collageCanvas.height - 200 - gridSize - 220) / 2; // Center grid between header and footer
    const promises = [];
    const letterIndices = {};
    letterGrid.forEach(letter => letterIndices[letter] = letterIndices[letter] ? letterIndices[letter] + 1 : 0);

    for (let i = 0; i < 25; i++) {
        const letter = letterGrid[i];
        const index = letterIndices[letter]++;
        const key = `${letter}-${index}`;
        const row = Math.floor(i / 5);
        const col = i % 5;
        const x = col * (cellSize + gap) + offsetX;
        const y = row * (cellSize + gap) + offsetY;

        const promise = new Promise(resolve => {
            // Draw cell background
            ctx.fillStyle = selfies[key] ? '#bdbdbd' : 'linear-gradient(45deg, #1267fa, #2ec762)';
            ctx.beginPath();
            ctx.moveTo(x + 16, y);
            ctx.arcTo(x + cellSize, y, x + cellSize, y + 16, 16);
            ctx.arcTo(x + cellSize, y + cellSize, x + cellSize - 16, y + cellSize, 16);
            ctx.arcTo(x, y + cellSize, x, y + cellSize - 16, 16);
            ctx.arcTo(x, y, x + 16, y, 16);
            ctx.closePath();
            ctx.fill();

            if (selfies[key]) {
                const img = new Image();
                img.src = selfies[key].image;
                img.onload = () => {
                    console.log(`Loaded selfie for ${key}:`, img.width, img.height);
                    drawImageToFillCell(ctx, img, x, y, cellSize);
                    // Draw name label below the selfie
                    ctx.font = '24px Inter';
                    ctx.fillStyle = '#ffffff';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'top';
                    ctx.fillText(selfies[key].name, x + cellSize / 2, y + cellSize + 4);
                    resolve();
                };
                img.onerror = () => {
                    console.error(`Failed to load selfie for ${key}`);
                    resolve(); // Leave cell with gradient background
                };
            } else {
                const bgImg = new Image();
                bgImg.src = 'pic/bgpic.png';
                bgImg.onload = () => {
                    console.log(`Loaded bgpic.png for ${key}:`, bgImg.width, bgImg.height);
                    drawImageToFillCell(ctx, bgImg, x, y, cellSize);
                    resolve();
                };
                bgImg.onerror = () => {
                    console.error(`Failed to load bgpic.png for ${key}`);
                    resolve(); // Leave cell with gradient background
                };
            }
        });
        promises.push(promise);
    }

    Promise.all([headerPromise, ...promises]).then(() => {
        console.log('All images processed');
        collageSection.style.display = 'block';
        bingoSection.style.display = 'none';
    }).catch(err => {
        console.error('Error in collage creation:', err);
        collageSection.style.display = 'block';
        bingoSection.style.display = 'none';
    });
}

// Helper function to draw an image to fill a cell
function drawImageToFillCell(ctx, img, x, y, cellSize) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + 16, y);
    ctx.arcTo(x + cellSize, y, x + cellSize, y + 16, 16);
    ctx.arcTo(x + cellSize, y + cellSize, x + cellSize - 16, y + cellSize, 16);
    ctx.arcTo(x, y + cellSize, x, y + cellSize - 16, 16);
    ctx.arcTo(x, y, x + 16, y, 16);
    ctx.closePath();
    ctx.clip();

    // Calculate dimensions to cover the cell
    const imgRatio = img.width / img.height;
    const cellRatio = 1; // Cell is square
    let dWidth, dHeight, dx, dy;
    if (imgRatio > cellRatio) {
        // Image is wider, scale to fill height
        dHeight = cellSize;
        dWidth = cellSize * imgRatio;
        dx = x - (dWidth - cellSize) / 2; // Center horizontally
        dy = y;
    } else {
        // Image is taller, scale to fill width
        dWidth = cellSize;
        dHeight = cellSize / imgRatio;
        dx = x;
        dy = y - (dHeight - cellSize) / 2; // Center vertically
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, dWidth, dHeight);
    ctx.restore();
}

// End session and generate collage
endSessionBtn.addEventListener('click', () => {
    createCollage();
});

// Restart session
restartBtn.addEventListener('click', () => {
    restartPopup.style.display = 'block';
    overlay.style.display = 'block';
});

confirmRestartBtn.addEventListener('click', () => {
    localStorage.removeItem('netFyoSelfies');
    location.reload();
});

cancelRestartBtn.addEventListener('click', () => {
    restartPopup.style.display = 'none';
    overlay.style.display = 'none';
});

// Download collage
downloadBtn.addEventListener('click', () => {
    console.log('Downloading collage');
    const link = document.createElement('a');
    link.download = 'net-fyo-collage.png';
    link.href = collageCanvas.toDataURL('image/png', 1);
    link.click();
});

// Initialize the grid
initGrid();