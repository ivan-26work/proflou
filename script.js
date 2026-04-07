// ============================================================
// PROFlOU - SCRIPT PRINCIPAL
// ============================================================

// Éléments DOM
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const infoBtn = document.getElementById('infoBtn');
const blurSlider = document.getElementById('blurSlider');
const contrastSlider = document.getElementById('contrastSlider');
const blurValue = document.getElementById('blurValue');
const contrastValue = document.getElementById('contrastValue');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const placeholder = document.getElementById('placeholder');
const infoModal = document.getElementById('infoModal');
const closeModalBtns = document.querySelectorAll('.modal-close, #closeModalFooterBtn');

// État
let originalImage = null;
let imageLoaded = false;

// ============================================================
// UPLOAD IMAGE
// ============================================================
uploadBtn.addEventListener('click', () => {
  fileInput.click();
});

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      originalImage = img;
      imageLoaded = true;
      
      // Ajuster la taille du canvas
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Afficher le canvas, cacher le placeholder
      canvas.style.display = 'block';
      placeholder.style.display = 'none';
      
      // Appliquer les filtres
      applyFilters();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
});

// ============================================================
// APPLIQUER LES FILTRES
// ============================================================
function applyFilters() {
  if (!imageLoaded || !originalImage) return;
  
  const blur = parseInt(blurSlider.value);
  const contrast = parseInt(contrastSlider.value);
  
  // Nettoyer le canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Dessiner l'image originale
  ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
  
  // Obtenir les données de l'image
  let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let data = imageData.data;
  
  // Appliquer le contraste
  const factor = (contrast + 255) / 255;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, Math.max(0, data[i] * factor));
    data[i+1] = Math.min(255, Math.max(0, data[i+1] * factor));
    data[i+2] = Math.min(255, Math.max(0, data[i+2] * factor));
  }
  
  ctx.putImageData(imageData, 0, 0);
  
  // Appliquer le flou (via CSS filter sur canvas)
  canvas.style.filter = `blur(${blur}px)`;
}

// ============================================================
// METTRE À JOUR LES VALEURS
// ============================================================
function updateBlurValue() {
  const val = blurSlider.value;
  blurValue.textContent = `${val}px`;
  applyFilters();
}

function updateContrastValue() {
  const val = contrastSlider.value;
  contrastValue.textContent = `${val}%`;
  applyFilters();
}

blurSlider.addEventListener('input', updateBlurValue);
contrastSlider.addEventListener('input', updateContrastValue);

// ============================================================
// RÉINITIALISER
// ============================================================
resetBtn.addEventListener('click', () => {
  blurSlider.value = '10';
  contrastSlider.value = '100';
  blurValue.textContent = '10px';
  contrastValue.textContent = '100%';
  
  if (imageLoaded) {
    applyFilters();
  }
});

// ============================================================
// TÉLÉCHARGER L'IMAGE
// ============================================================
downloadBtn.addEventListener('click', () => {
  if (!imageLoaded) {
    alert('Aucune image à télécharger');
    return;
  }
  
  // Créer un canvas temporaire pour capturer l'image avec le flou
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = canvas.width;
  tempCanvas.height = canvas.height;
  const tempCtx = tempCanvas.getContext('2d');
  
  // Dessiner l'image avec le filtre
  tempCtx.filter = `blur(${blurSlider.value}px)`;
  tempCtx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
  
  // Appliquer le contraste
  const imageData = tempCtx.getImageData(0, 0, canvas.width, canvas.height);
  const contrast = parseInt(contrastSlider.value);
  const factor = (contrast + 255) / 255;
  for (let i = 0; i < imageData.data.length; i += 4) {
    imageData.data[i] = Math.min(255, Math.max(0, imageData.data[i] * factor));
    imageData.data[i+1] = Math.min(255, Math.max(0, imageData.data[i+1] * factor));
    imageData.data[i+2] = Math.min(255, Math.max(0, imageData.data[i+2] * factor));
  }
  tempCtx.putImageData(imageData, 0, 0);
  
  // Télécharger
  const link = document.createElement('a');
  link.download = 'proflou-image.png';
  link.href = tempCanvas.toDataURL('image/png');
  link.click();
  
  // Envoyer une notification via Service Worker
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'IMAGE_DOWNLOADED'
    });
  }
});

// ============================================================
// MODALE INFO
// ============================================================
function openModal() {
  infoModal.classList.add('open');
}

function closeModal() {
  infoModal.classList.remove('open');
}

infoBtn.addEventListener('click', openModal);
closeModalBtns.forEach(btn => {
  btn.addEventListener('click', closeModal);
});

infoModal.addEventListener('click', (e) => {
  if (e.target === infoModal) {
    closeModal();
  }
});

// ============================================================
// DRAG & DROP
// ============================================================
const previewCard = document.querySelector('.preview-card');

previewCard.addEventListener('dragover', (e) => {
  e.preventDefault();
  previewCard.style.opacity = '0.7';
});

previewCard.addEventListener('dragleave', () => {
  previewCard.style.opacity = '1';
});

previewCard.addEventListener('drop', (e) => {
  e.preventDefault();
  previewCard.style.opacity = '1';
  
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        originalImage = img;
        imageLoaded = true;
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.style.display = 'block';
        placeholder.style.display = 'none';
        applyFilters();
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }
});

// ============================================================
// INIT
// ============================================================
console.log('ProFlou — Prêt');