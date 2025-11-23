const typewriterElement = document.getElementById('typewriter');
const textElement = document.getElementById('typewriterText');
const captureBtn = document.getElementById('captureBtn');
const restartBtn = document.getElementById('restartBtn');
const gifResult = document.getElementById('gifResult');
const statusElement = document.getElementById('status');
const logElement = document.getElementById('log');
const errorElement = document.getElementById('error');
const downloadLink = document.getElementById('downloadLink');

const prefixInput = document.getElementById('prefix');
const suffixesTextarea = document.getElementById('suffixes');
const fontSizeInput = document.getElementById('fontSize');
const fontFamilySelect = document.getElementById('fontFamily');
const fontBoldCheckbox = document.getElementById('fontBold');
const loopsForeverCheckbox = document.getElementById('loopsForever');
const backgroundColorInput = document.getElementById('backgroundColor');
const prefixColorInput = document.getElementById('prefixColor');
const suffixColorInput = document.getElementById('suffixColor');
const typingSpeedInput = document.getElementById('typingSpeed');
const suffixDelayInput = document.getElementById('suffixDelay');
const backgroundImageInput = document.getElementById('backgroundImage');
const clearImageBtn = document.getElementById('clearImageBtn');
const backgroundAlignSelect = document.getElementById('backgroundAlign');
const transparentBackgroundCheckbox = document.getElementById('transparentBackground');
const matteColorInput = document.getElementById('matteColor');
const matteColorContainer = document.getElementById('matteColorContainer');

// Use a fixed "magic" chroma-key color for transparency in the GIF
const CHROMA_KEY_HEX = '#ff00ff';      // bright magenta, avoid using it in real content
const CHROMA_KEY_INT = 0xff00ff;       // numeric form for gif.js

let typingSpeed = typingSpeedInput.value;
let suffixDelay = suffixDelayInput.value;

let prefix = prefixInput.value;
let suffixes = suffixesTextarea.value.split('\n').filter(s => s.trim() !== '');
let currentSuffixIndex = 0;
let currentSuffix = '';
let isCapturing = false;
let animationTimeout;

const googleFonts = [
  "Libre Franklin", "Open Sans", "Lato", "Montserrat", "Raleway", "Poppins", "Oswald", "Merriweather",
  "Playfair Display", "Ubuntu", "Roboto Condensed", "Roboto Slab", "Noto Sans", "PT Sans",
  "Source Sans Pro", "Slabo 27px", "Quicksand", "Nunito", "Titillium Web", "Rubik"
];

function reloadPage() {
  window.location = '/';
}

async function preloadFonts() {
  await WebFont.load({
    google: {
      families: googleFonts.map(font => `${font}`) // Adjust weights as needed
    },
    active: function () {
      // console.log("Fonts are active");
      // Update the UI or notify users that fonts are ready
    },
    inactive: function () {
      console.log("Some fonts failed to load");
    }
  });
}

async function loadAndApplyFont(fontFamily) {
  await WebFont.load({
    google: {
      families: [fontFamily]
    },
    active: function () {
      // Font has finished loading
      document.getElementById('typewriterText').style.fontFamily = `'${fontFamily}', sans-serif`;
    },
    inactive: function () {
      console.log(`Failed to load font: ${fontFamily}`);
    }
  });
}

// Function to populate the font family dropdown
async function populateFontDropdown() {
  const fontFamilySelect = document.getElementById('fontFamily');
  googleFonts.forEach(font => {
    const option = document.createElement('option');
    option.value = font;
    option.textContent = font;
    fontFamilySelect.appendChild(option);
  });
}

function handleBackgroundImage(e) {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      typewriterElement.style.backgroundImage = `url(${e.target.result})`;
      typewriterElement.style.backgroundSize = 'cover';
      typewriterElement.style.backgroundPosition = backgroundAlignSelect.value;

      // Auto-uncheck transparent background when image is selected
      if (transparentBackgroundCheckbox.checked) {
        transparentBackgroundCheckbox.checked = false;
        updateTypewriterStyle();
      }
    };
    reader.readAsDataURL(file);
  }
}

function handleBackgroundAlign() {
  typewriterElement.style.backgroundPosition = backgroundAlignSelect.value;
}

function clearBackgroundImage() {
  typewriterElement.style.backgroundImage = '';
  backgroundImageInput.value = '';
}

function updateTypewriterStyle() {
  const fontFamily = document.getElementById('fontFamily').value;
  textElement.style.fontSize = `${fontSizeInput.value}px`;
  textElement.style.fontFamily = `${fontFamily}", sans-serif`;
  textElement.style.fontWeight = (fontBoldCheckbox.checked ? 'bold' : 'normal');
  textElement.style.lineHeight = 1.0;

  if (transparentBackgroundCheckbox.checked) {
    // Mutual exclusivity: Clear background image if transparency is enabled
    if (typewriterElement.style.backgroundImage) {
      clearBackgroundImage();
    }
    typewriterElement.style.backgroundColor = matteColorInput.value;
    matteColorContainer.classList.remove('hidden');
  } else {
    typewriterElement.style.backgroundColor = backgroundColorInput.value;
    matteColorContainer.classList.add('hidden');
  }

  // Apply prefix and suffix colors
  applyColors();
}

function applyColors() {
  const prefixSpan = document.createElement('span');
  prefixSpan.style.color = prefixColorInput.value;
  prefixSpan.textContent = prefix;

  const suffixSpan = document.createElement('span');
  suffixSpan.style.color = suffixColorInput.value;
  suffixSpan.textContent = currentSuffix;

  textElement.innerHTML = '';
  textElement.appendChild(prefixSpan);
  textElement.appendChild(suffixSpan);
}

function updateText() {
  typingSpeed = typingSpeedInput.value;
  suffixDelay = suffixDelayInput.value;

  clearTimeout(animationTimeout);
  prefix = prefixInput.value;
  suffixes = suffixesTextarea.value.split('\n').filter(s => s.trim() !== '');
  currentSuffixIndex = 0;
  currentSuffix = '';
  animatePreview();
}

function animatePreview() {
  if (isCapturing) {
    return;
  }
  updateTypewriterStyle();
  const animateNextCharacter = () => {
    if (isCapturing) {
      return;
    }
    if (currentSuffix.length < suffixes[currentSuffixIndex].length) {
      currentSuffix += suffixes[currentSuffixIndex][currentSuffix.length];
      applyColors();
      animationTimeout = setTimeout(animateNextCharacter, typingSpeed);
    } else {
      animationTimeout = setTimeout(() => {
        currentSuffix = '';
        currentSuffixIndex = (currentSuffixIndex + 1) % suffixes.length;
        animateNextCharacter();
      }, suffixDelay);
    }
  };
  animateNextCharacter();
}

function log(message) {
  // console.log(message);
  logElement.innerHTML = message + '<br>';
}

function computeMaxHeight() {
  suffixes = suffixesTextarea.value.split('\n').filter(s => s.trim() !== '');
  let maxHeight = textElement.clientHeight;
  for (checkSuffix of suffixes) {
    prefix = prefixInput.value;
    currentSuffix = checkSuffix;
    applyColors();
    maxHeight = Math.max(maxHeight, textElement.clientHeight);
  }
  return maxHeight;
}

async function captureGIF() {
  if (isCapturing) {
    log('Capture already in progress, cancelling');
    resetCaptureState();
    return;
  }

  updateTypewriterStyle(); // make sure to call this before we start capturing
  isCapturing = true;

  const transformAmount = parseInt(fontSizeInput.value) / -2.0;
  textElement.style.transform = `translate(0px,${transformAmount}px)`;
  captureBtn.textContent = 'Capturing, please wait... (click to cancel)';
  errorElement.textContent = '';
  logElement.innerHTML = '';
  gifResult.style.display = 'none';
  downloadLink.style.display = 'none';

  const computedMaxHeight = computeMaxHeight();
  typewriterElement.style.minHeight = `${computedMaxHeight}px`;

  const useTransparency = transparentBackgroundCheckbox.checked;
  // Save the original background so we can restore it later
  const originalBgColor = typewriterElement.style.backgroundColor;

  // If we want a transparent GIF, we must NOT let the element paint its own background.
  // We'll let html2canvas fill the background with CHROMA_KEY_HEX instead.
  if (useTransparency) {
    typewriterElement.style.backgroundColor = 'transparent';
  }

  try {
    log('Initializing GIF encoder');
    const devicePixelScale = window.devicePixelRatio;
    const gifWidth = parseInt(typewriterElement.offsetWidth * devicePixelScale);
    const gifHeight = parseInt(computedMaxHeight * devicePixelScale);
    const repeats = loopsForeverCheckbox.checked ? 0 : -1;

    const transparentOptionNumber = useTransparency ? CHROMA_KEY_INT : null;

    const gif = new GIF({
      repeat: repeats,
      workers: 2,
      quality: 1,
      width: gifWidth,
      height: gifHeight,
      // Tell gif.js which color should be transparent
      transparent: transparentOptionNumber,
      // Background index (used by dispose: 2). Use the SAME color as the chroma key.
      background: useTransparency ? CHROMA_KEY_INT : backgroundColorInput.value,
      workerScript: './gif.worker.js'
    });

    console.log('GIF Options:', {
      transparent: transparentOptionNumber,
      matteColor: matteColorInput.value
    });

    const disposeMode = 2;
    const delayFrames = Math.round(suffixDelay / typingSpeed);

    for (let cycle = 0; cycle < suffixes.length; cycle++) {
      const currentSuffixText = suffixes[cycle % suffixes.length];
      currentSuffix = '';

      // Type out the suffix
      for (let i = 0; i <= currentSuffixText.length; i++) {
        if (!isCapturing) break;
        currentSuffix = currentSuffixText.slice(0, i);
        applyColors();

        // IMPORTANT: backgroundColor here is the chroma key, not the matte color.
        const canvas = await html2canvas(typewriterElement, {
          backgroundColor: useTransparency
            ? CHROMA_KEY_HEX   // solid magenta fill behind the transparent element
            : backgroundColorInput.value,
          logging: false,
        });

        if (i === currentSuffixText.length) {
          gif.addFrame(canvas, {
            delay: suffixDelay,
            copy: true,
            dispose: disposeMode
          });
        } else {
          gif.addFrame(canvas, {
            delay: typingSpeed,
            copy: true,
            dispose: disposeMode
          });
        }
        log(`Capturing frame: ${prefix}${currentSuffix}`);
      }
    }

    if (isCapturing) {
      log('Starting GIF rendering');
      gif.on('progress', progress => {
        log(`Render progress: ${Math.round(progress * 100)}%`);
      });

      gif.on('finished', function (blob) {
        log('Your GIF is ready. Click "Download the GIF", below, to use this GIF in your project.');
        const url = URL.createObjectURL(blob);
        gifResult.onload = function () {
          gifResult.style.display = 'block';
          downloadLink.href = url;
          downloadLink.download = 'typewriter.gif';
          downloadLink.style.display = 'block';
          animatePreview();
        };
        gifResult.onerror = function () {
          handleError('Error loading GIF');
        };
        gifResult.src = url;
      });

      log('Calling gif.render()');
      gif.render();
      textElement.style.transform = 'translate(0px,0px)';
    }
  } catch (error) {
    handleError('Error during GIF capture: ' + error.message);
  } finally {
    // Restore preview background, regardless of success/failure
    if (useTransparency) {
      typewriterElement.style.backgroundColor = originalBgColor;
    }
    updateText();
    resetCaptureState();
  }
}

async function captureGIF() {
  if (isCapturing) {
    log('Capture already in progress, cancelling');
    resetCaptureState();
    return;
  }

  updateTypewriterStyle(); // make sure to call this before we start capturing
  isCapturing = true;

  const transformAmount = parseInt(fontSizeInput.value) / -2.0;
  textElement.style.transform = `translate(0px,${transformAmount}px)`;
  captureBtn.textContent = 'Capturing, please wait... (click to cancel)';
  errorElement.textContent = '';
  logElement.innerHTML = '';
  gifResult.style.display = 'none';
  downloadLink.style.display = 'none';

  const computedMaxHeight = computeMaxHeight();
  typewriterElement.style.minHeight = `${computedMaxHeight}px`;

  const useTransparency = transparentBackgroundCheckbox.checked;
  // Save the original background so we can restore it later
  const originalBgColor = typewriterElement.style.backgroundColor;

  // If we want a transparent GIF, we must NOT let the element paint its own background.
  // We'll let html2canvas fill the background with CHROMA_KEY_HEX instead.
  if (useTransparency) {
    typewriterElement.style.backgroundColor = 'transparent';
  }

  try {
    log('Initializing GIF encoder');
    const devicePixelScale = window.devicePixelRatio;
    const gifWidth = parseInt(typewriterElement.offsetWidth * devicePixelScale);
    const gifHeight = parseInt(computedMaxHeight * devicePixelScale);
    const repeats = loopsForeverCheckbox.checked ? 0 : -1;

    const transparentOptionNumber = useTransparency ? CHROMA_KEY_INT : null;

    const gif = new GIF({
      repeat: repeats,
      workers: 2,
      quality: 1,
      width: gifWidth,
      height: gifHeight,
      // Tell gif.js which color should be transparent
      transparent: transparentOptionNumber,
      // Background index (used by dispose: 2). Use the SAME color as the chroma key.
      background: useTransparency ? CHROMA_KEY_INT : backgroundColorInput.value,
      workerScript: './gif.worker.js'
    });

    console.log('GIF Options:', {
      transparent: transparentOptionNumber,
      matteColor: matteColorInput.value
    });

    const disposeMode = 2;
    const delayFrames = Math.round(suffixDelay / typingSpeed);

    for (let cycle = 0; cycle < suffixes.length; cycle++) {
      const currentSuffixText = suffixes[cycle % suffixes.length];
      currentSuffix = '';

      // Type out the suffix
      for (let i = 0; i <= currentSuffixText.length; i++) {
        if (!isCapturing) break;
        currentSuffix = currentSuffixText.slice(0, i);
        applyColors();

        // IMPORTANT: backgroundColor here is the chroma key, not the matte color.
        const canvas = await html2canvas(typewriterElement, {
          backgroundColor: useTransparency
            ? CHROMA_KEY_HEX   // solid magenta fill behind the transparent element
            : backgroundColorInput.value,
          logging: false,
        });

        if (i === currentSuffixText.length) {
          gif.addFrame(canvas, {
            delay: suffixDelay,
            copy: true,
            dispose: disposeMode
          });
        } else {
          gif.addFrame(canvas, {
            delay: typingSpeed,
            copy: true,
            dispose: disposeMode
          });
        }
        log(`Capturing frame: ${prefix}${currentSuffix}`);
      }
    }

    if (isCapturing) {
      log('Starting GIF rendering');
      gif.on('progress', progress => {
        log(`Render progress: ${Math.round(progress * 100)}%`);
      });

      gif.on('finished', function (blob) {
        log('Your GIF is ready. Click "Download the GIF", below, to use this GIF in your project.');
        const url = URL.createObjectURL(blob);
        gifResult.onload = function () {
          gifResult.style.display = 'block';
          downloadLink.href = url;
          downloadLink.download = 'typewriter.gif';
          downloadLink.style.display = 'block';
          animatePreview();
        };
        gifResult.onerror = function () {
          handleError('Error loading GIF');
        };
        gifResult.src = url;
      });

      log('Calling gif.render()');
      gif.render();
      textElement.style.transform = 'translate(0px,0px)';
    }
  } catch (error) {
    handleError('Error during GIF capture: ' + error.message);
  } finally {
    // Restore preview background, regardless of success/failure
    if (useTransparency) {
      typewriterElement.style.backgroundColor = originalBgColor;
    }
    updateText();
    resetCaptureState();
  }
}

function handleError(message) {
  console.error(message);
  errorElement.textContent = message;
  statusElement.textContent = 'GIF capture failed';
  log('Error: ' + message);
}

function resetCaptureState() {
  isCapturing = false;
  captureBtn.disabled = false;
  captureBtn.textContent = 'Generate GIF';
  log('');
}

async function initialSetup() {
  // Initial fonts load
  await preloadFonts();
  await populateFontDropdown();
  await loadAndApplyFont(document.getElementById('fontFamily').value);
  updateTypewriterStyle();
  animatePreview();
}

captureBtn.addEventListener('click', captureGIF);
restartBtn.addEventListener('click', reloadPage);
prefixInput.addEventListener('input', updateText);
suffixesTextarea.addEventListener('input', updateText);
fontSizeInput.addEventListener('input', updateTypewriterStyle);
fontFamilySelect.addEventListener('change', updateTypewriterStyle);
fontBoldCheckbox.addEventListener('click', updateTypewriterStyle);
loopsForeverCheckbox.addEventListener('click', updateTypewriterStyle);
backgroundColorInput.addEventListener('input', updateTypewriterStyle);
prefixColorInput.addEventListener('input', updateTypewriterStyle);
suffixColorInput.addEventListener('input', updateTypewriterStyle);
typingSpeedInput.addEventListener('input', updateText);
suffixDelayInput.addEventListener('input', updateText);
backgroundImageInput.addEventListener('change', handleBackgroundImage);
clearImageBtn.addEventListener('click', clearBackgroundImage);
backgroundAlignSelect.addEventListener('change', handleBackgroundAlign);
transparentBackgroundCheckbox.addEventListener('change', updateTypewriterStyle);
matteColorInput.addEventListener('input', updateTypewriterStyle);

document.getElementById('fontFamily').addEventListener('change', function () {
  loadAndApplyFont(this.value);
});


document.addEventListener('DOMContentLoaded', async () => { await initialSetup() });
