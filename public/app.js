// Elementos DOM
const imageInput = document.getElementById('imageInput');
const uploadArea = document.getElementById('uploadArea');
const uploadPlaceholder = document.getElementById('uploadPlaceholder');
const previewContainer = document.getElementById('previewContainer');
const imagePreview = document.getElementById('imagePreview');
const removeBtn = document.getElementById('removeBtn');
const retakeBtn = document.getElementById('retakeBtn');
const promptInput = document.getElementById('promptInput');
const generateBtn = document.getElementById('generateBtn');
const resultSection = document.getElementById('resultSection');
const resultImage = document.getElementById('resultImage');
const loadingOverlay = document.getElementById('loadingOverlay');
const downloadBtn = document.getElementById('downloadBtn');
const newBtn = document.getElementById('newBtn');
const toast = document.getElementById('toast');
const exampleBtns = document.querySelectorAll('.example-btn');

// Elementos de la cámara
const startCameraBtn = document.getElementById('startCameraBtn');
const uploadBtn = document.getElementById('uploadBtn');
const cameraContainer = document.getElementById('cameraContainer');
const videoElement = document.getElementById('videoElement');
const captureBtn = document.getElementById('captureBtn');
const stopCameraBtn = document.getElementById('stopCameraBtn');
const cameraPermissionNotice = document.getElementById('cameraPermissionNotice');
const cameraPermissionMessage = document.getElementById('cameraPermissionMessage');
const cameraPermissionRetry = document.getElementById('cameraPermissionRetry');
const cameraPermissionHowTo = document.getElementById('cameraPermissionHowTo');
const cameraPermissionSteps = document.getElementById('cameraPermissionSteps');

let selectedFile = null;
let currentStream = null;
let isUsingCamera = true; // Por defecto usar cámara

// Event Listeners
startCameraBtn.addEventListener('click', startCamera);
uploadBtn.addEventListener('click', showUploadArea);
captureBtn.addEventListener('click', capturePhoto);
stopCameraBtn.addEventListener('click', stopCamera);
// Event listener para reintentar permisos
if (cameraPermissionRetry) {
    cameraPermissionRetry.addEventListener('click', () => {
        hideCameraPermissionNotice();
        startCamera();
    });
}

if (cameraPermissionHowTo) {
    cameraPermissionHowTo.addEventListener('click', () => {
        if (cameraPermissionSteps) {
            cameraPermissionSteps.style.display = cameraPermissionSteps.style.display === 'none' ? 'block' : 'none';
        }
    });
}
uploadArea.addEventListener('click', () => imageInput.click());
imageInput.addEventListener('change', handleFileSelect);
removeBtn.addEventListener('click', removeImage);
retakeBtn.addEventListener('click', retakePhoto);
promptInput.addEventListener('input', checkFormValid);
generateBtn.addEventListener('click', generateImage);
downloadBtn.addEventListener('click', downloadImage);
newBtn.addEventListener('click', resetForm);

// Event Listeners
uploadArea.addEventListener('click', () => imageInput.click());
imageInput.addEventListener('change', handleFileSelect);
removeBtn.addEventListener('click', removeImage);
promptInput.addEventListener('input', checkFormValid);
generateBtn.addEventListener('click', generateImage);
downloadBtn.addEventListener('click', downloadImage);
newBtn.addEventListener('click', resetForm);

// Drag and drop
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        handleFile(file);
    } else {
        showToast('Por favor sube una imagen válida', 'error');
    }
});

// Botones de ejemplo
exampleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        promptInput.value = btn.getAttribute('data-prompt');
        checkFormValid();
        promptInput.focus();
    });
});

// Funciones de la cámara
async function startCamera() {
    try {
        // Solicitar permisos de cámara
        currentStream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                facingMode: 'user', // Cámara frontal por defecto
                width: { ideal: 1280 },
                height: { ideal: 720 }
            } 
        });
        
        videoElement.srcObject = currentStream;
        cameraContainer.style.display = 'block';
        uploadArea.style.display = 'none';
        
        // Actualizar estados de botones
        startCameraBtn.style.display = 'none';
        uploadBtn.style.display = 'inline-flex';
        
        showToast('Cámara activada correctamente', 'success');
    } catch (error) {
        console.error('Error al acceder a la cámara:', error);
        let errorMessage = 'Error al acceder a la cámara';
        
        if (error.name === 'NotAllowedError') {
            errorMessage = 'Permisos de cámara denegados. Por favor, permite el acceso a la cámara.';
            // Mostrar aviso con pasos y opción de reintento
            showCameraPermissionNotice(errorMessage);
        } else if (error.name === 'NotFoundError') {
            errorMessage = 'No se encontró ninguna cámara en el dispositivo.';
        } else if (error.name === 'NotReadableError') {
            errorMessage = 'La cámara está siendo usada por otra aplicación.';
        }
        
        showToast(errorMessage, 'error');
        // Fallback: permitir subida si el usuario no quiere o no puede activar la cámara
        showUploadArea();
    }
}

function showCameraPermissionNotice(message) {
    if (!cameraPermissionNotice || !cameraPermissionMessage) return;
    cameraPermissionMessage.textContent = message;
    cameraPermissionNotice.style.display = 'block';
    // Intentar consultar el estado de permisos y actualizar el mensaje si es posible
    checkCameraPermissionStatus();
}

function hideCameraPermissionNotice() {
    if (!cameraPermissionNotice) return;
    cameraPermissionNotice.style.display = 'none';
    if (cameraPermissionSteps) cameraPermissionSteps.style.display = 'none';
}

async function checkCameraPermissionStatus() {
    try {
        if (!navigator.permissions) return;
        // Algunos navegadores no soportan 'camera'; usar 'microphone' fallback no es ideal, pero intentamos
        const name = 'camera';
        const status = await navigator.permissions.query({ name });
        if (!status) return;

        // state: 'granted', 'denied', 'prompt'
        if (status.state === 'denied') {
            cameraPermissionMessage.textContent = 'Permisos de cámara DENEGADOS. Abre la configuración del sitio en el navegador y selecciona "Permitir" para Cámara.';
        } else if (status.state === 'prompt') {
            cameraPermissionMessage.textContent = 'El navegador pedirá permiso al intentar activar la cámara. Pulsa "Reintentar permiso".';
        } else if (status.state === 'granted') {
            // Si ya está concedido, intentar iniciar la cámara automáticamente
            hideCameraPermissionNotice();
            startCamera();
        }

        // Actualizar cuando cambie
        status.onchange = () => {
            checkCameraPermissionStatus();
        };
    } catch (e) {
        // No soportado o error, no hacemos nada extra
        console.warn('navigator.permissions no disponible o no soporta "camera"', e);
    }
}

function showUploadArea() {
    stopCamera();
    uploadArea.style.display = 'block';
    cameraContainer.style.display = 'none';
    
    // Actualizar estados de botones
    startCameraBtn.style.display = 'inline-flex';
    uploadBtn.style.display = 'none';
    isUsingCamera = false;
}

function capturePhoto() {
    if (!currentStream) {
        showToast('No hay cámara activa', 'error');
        return;
    }
    
    // Crear canvas para capturar la imagen
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    // Configurar el canvas con las dimensiones del video
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    
    // Dibujar el frame actual del video en el canvas
    context.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    
    // Convertir a blob
    canvas.toBlob((blob) => {
        if (blob) {
            // Crear un archivo a partir del blob
            const file = new File([blob], `photo-${Date.now()}.jpg`, { 
                type: 'image/jpeg',
                lastModified: Date.now()
            });
            
            handleCapturedPhoto(file, canvas.toDataURL('image/jpeg', 0.8));
            stopCamera();
            showToast('Foto capturada correctamente', 'success');
        } else {
            showToast('Error al capturar la foto', 'error');
        }
    }, 'image/jpeg', 0.8);
}

function handleCapturedPhoto(file, dataURL) {
    selectedFile = file;
    
    // Mostrar preview
    imagePreview.src = dataURL;
    cameraContainer.style.display = 'none';
    previewContainer.style.display = 'block';
    
    // Resetear botones
    startCameraBtn.style.display = 'inline-flex';
    uploadBtn.style.display = 'none';
    
    checkFormValid();
}

function stopCamera() {
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
        currentStream = null;
    }
    videoElement.srcObject = null;
    cameraContainer.style.display = 'none';
}

function retakePhoto() {
    removeImage();
    if (isUsingCamera) {
        startCamera();
    } else {
        showUploadArea();
    }
}

// Funciones
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
}

function handleFile(file) {
    // Validar tipo
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        showToast('Solo se permiten archivos JPG, PNG o WEBP', 'error');
        return;
    }

    // Validar tamaño (5MB)
    if (file.size > 5 * 1024 * 1024) {
        showToast('La imagen debe ser menor a 5MB', 'error');
        return;
    }

    selectedFile = file;

    // Mostrar preview
    const reader = new FileReader();
    reader.onload = (e) => {
        imagePreview.src = e.target.result;
        uploadPlaceholder.style.display = 'none';
        previewContainer.style.display = 'block';
        checkFormValid();
    };
    reader.readAsDataURL(file);
}

function removeImage(e) {
    e.stopPropagation();
    selectedFile = null;
    imageInput.value = '';
    uploadPlaceholder.style.display = 'block';
    previewContainer.style.display = 'none';
    checkFormValid();
}

function checkFormValid() {
    const hasImage = selectedFile !== null;
    const hasPrompt = promptInput.value.trim().length > 0;
    generateBtn.disabled = !(hasImage && hasPrompt);
}

async function generateImage() {
    if (!selectedFile || !promptInput.value.trim()) {
        showToast('Por favor completa todos los campos', 'error');
        return;
    }

    // Mostrar loading
    loadingOverlay.style.display = 'flex';

    try {
        const formData = new FormData();
        formData.append('image', selectedFile);
        formData.append('prompt', promptInput.value.trim());

        const response = await fetch('/api/generate', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Error al generar la imagen');
        }

        // Mostrar resultado
        resultImage.src = data.image;
        resultSection.style.display = 'block';
        
        // Scroll al resultado
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

        showToast('¡Imagen generada exitosamente! 🎉', 'success');

    } catch (error) {
        console.error('Error:', error);
        showToast(error.message || 'Error al generar la imagen', 'error');
    } finally {
        loadingOverlay.style.display = 'none';
    }
}

function downloadImage() {
    const link = document.createElement('a');
    link.href = resultImage.src;
    link.download = `nano-banana-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Imagen descargada', 'success');
}

function resetForm() {
    selectedFile = null;
    imageInput.value = '';
    promptInput.value = '';
    
    // Detener cámara si está activa
    stopCamera();
    
    // Ocultar todos los containers
    uploadArea.style.display = 'none';
    cameraContainer.style.display = 'none';
    previewContainer.style.display = 'none';
    resultSection.style.display = 'none';
    
    // Mostrar placeholder de upload
    uploadPlaceholder.style.display = 'block';
    
    // Resetear botones a estado inicial (cámara por defecto)
    startCameraBtn.style.display = 'inline-flex';
    uploadBtn.style.display = 'inline-flex';
    
    generateBtn.disabled = true;
    isUsingCamera = true;
    
    // Scroll al inicio
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Verificar salud de la API al cargar
async function checkApiHealth() {
    try {
        const response = await fetch('/api/health');
        const data = await response.json();
        
        if (!data.hasApiKey) {
            showToast('⚠️ Configura tu GOOGLE_API_KEY en el archivo .env', 'error');
        }
    } catch (error) {
        console.error('Error al verificar la API:', error);
    }
}

// Ejecutar al cargar la página
checkApiHealth();

// Limpiar recursos de cámara al cerrar la página
window.addEventListener('beforeunload', () => {
    stopCamera();
});
