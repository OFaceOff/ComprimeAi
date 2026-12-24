lucide.createIcons();

const htmlElement = document.documentElement;
const themeToggleBtn = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');

function setTheme(isDark) {
    if (isDark) {
        htmlElement.classList.add('dark');
        themeIcon.setAttribute('data-lucide', 'sun');
        localStorage.setItem('theme', 'dark');
    } else {
        htmlElement.classList.remove('dark');
        themeIcon.setAttribute('data-lucide', 'moon');
        localStorage.setItem('theme', 'light');
    }
    lucide.createIcons();
}

const savedTheme = localStorage.getItem('theme');
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
setTheme(savedTheme === 'dark' || (!savedTheme && prefersDark));

themeToggleBtn.addEventListener('click', () => {
    setTheme(!htmlElement.classList.contains('dark'));
});

const MODE_CONFIG = {
    photo: {
        accept: 'image/png, image/jpeg, image/webp',
        minKb: 10,
        defaultCapKb: 2048,
        maxUploadMb: 20,
        label: 'fotos',
        live: true,
        uploadTitle: 'Reduza o tamanho das suas fotos',
        uploadSubtitle: 'Comprima imagens JPG, PNG ou WEBP indicando o tamanho exato desejado. Todo processamento ocorre localmente.',
        uploadHint: 'Suporta JPG, PNG, WEBP (Máx. 20MB)',
        rejectMessage: 'Por favor, selecione apenas arquivos de imagem (JPG, PNG ou WEBP).',
    },
    video: {
        accept: 'video/*',
        minKb: 64,
        defaultCapKb: 8192,
        maxUploadMb: 300,
        label: 'vídeos',
        live: false,
        maintenance: true,
        uploadTitle: 'Reduza o tamanho dos seus vídeos',
        uploadSubtitle: 'Comprima vídeos MP4, WEBM, MOV ou MKV indicando o tamanho exato desejado. O processamento roda no seu navegador via WebAssembly (FFmpeg.wasm).',
        uploadHint: 'Suporta MP4, WEBM, MOV, MKV (Máx. 300MB)',
        rejectMessage: 'Por favor, selecione apenas arquivos de vídeo.',
        maintenanceTitle: 'Compressão de vídeo em manutenção',
        maintenanceSubtitle: 'Estamos corrigindo um problema técnico nessa função. Ela fica indisponível por enquanto; volte em breve.',
        maintenanceHint: 'Função temporariamente desativada',
        maintenanceMessage: 'A compressão de vídeo está temporariamente desativada enquanto corrigimos um problema técnico.',
    },
    audio: {
        accept: 'audio/*',
        minKb: 16,
        defaultCapKb: 2048,
        maxUploadMb: 100,
        label: 'áudios',
        live: false,
        maintenance: true,
        uploadTitle: 'Reduza o tamanho dos seus áudios',
        uploadSubtitle: 'Comprima áudios MP3, WAV, OGG ou M4A indicando o tamanho exato desejado. O processamento roda no seu navegador via WebAssembly (FFmpeg.wasm).',
        uploadHint: 'Suporta MP3, WAV, OGG, M4A (Máx. 100MB)',
        rejectMessage: 'Por favor, selecione apenas arquivos de áudio.',
        maintenanceTitle: 'Compressão de áudio em manutenção',
        maintenanceSubtitle: 'Estamos corrigindo um problema técnico nessa função. Ela fica indisponível por enquanto; volte em breve.',
        maintenanceHint: 'Função temporariamente desativada',
        maintenanceMessage: 'A compressão de áudio está temporariamente desativada enquanto corrigimos um problema técnico.',
    },
    text: {
        accept: '.txt,.csv,.json,.md,.html,.htm,.css,.js,.xml,.log,.yaml,.yml,text/*',
        minKb: 1,
        defaultCapKb: 256,
        maxUploadMb: 50,
        label: 'textos',
        live: true,
        uploadTitle: 'Reduza o tamanho dos seus arquivos de texto',
        uploadSubtitle: 'Comprima arquivos de texto (TXT, CSV, JSON, MD, HTML...) usando compressão gzip real, nativa do navegador.',
        uploadHint: 'Suporta TXT, CSV, JSON, MD, HTML e outros (Máx. 50MB)',
        rejectMessage: 'Não foi possível ler este arquivo como texto.',
    },
};

let currentMode = null;

let originalFile = null;
let originalImageObj = new Image();
let originalMediaUrl = null;
let compressedBlobUrl = null;
let compressedExt = '';
let originalBytes = 0;
let compressedBytes = 0;
let mediaDurationSec = 0;

const modeTabs = document.querySelectorAll('.mode-tab');
const modeTabsContainer = document.getElementById('mode-tabs');
const tabIndicator = document.getElementById('tab-indicator');
let isFirstTabMove = true;
const uploadHeading = document.getElementById('upload-heading');
const uploadSubheading = document.getElementById('upload-subheading');
const dropZoneHint = document.getElementById('drop-zone-hint');

const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const uploadArea = document.getElementById('upload-area');
const workspace = document.getElementById('workspace');

const previewPanels = {
    photo: document.getElementById('preview-photo'),
    video: document.getElementById('preview-video'),
    audio: document.getElementById('preview-audio'),
    text: document.getElementById('preview-text'),
};

const originalPreview = document.getElementById('original-preview');
const compressedPreview = document.getElementById('compressed-preview');
const originalVideoPreview = document.getElementById('original-video-preview');
const compressedVideoPreview = document.getElementById('compressed-video-preview');
const originalAudioPreview = document.getElementById('original-audio-preview');
const compressedAudioPreview = document.getElementById('compressed-audio-preview');
const textOriginalName = document.getElementById('text-original-name');
const textCompressedName = document.getElementById('text-compressed-name');

const photoFormatGroup = document.getElementById('photo-format-group');
const photoFormatSelect = document.getElementById('photo-format-select');
let selectedPhotoFormat = 'auto';

const sizeSlider = document.getElementById('size-slider');
const sizeInput = document.getElementById('size-input');
const sizeUnit = document.getElementById('size-unit');
const sliderMaxLabel = document.getElementById('slider-max-label');
const paddingInfo = document.getElementById('padding-info');
const recompressBtn = document.getElementById('recompress-btn');

const originalSizeEl = document.getElementById('original-size');
const compressedSizeEl = document.getElementById('compressed-size');
const reductionPercentEl = document.getElementById('reduction-percent');

const downloadBtn = document.getElementById('download-btn');
const resetBtn = document.getElementById('reset-btn');

const processingOverlay = document.getElementById('processing-overlay');
const processingCard = processingOverlay.querySelector('.processing-card');
const processingMessage = document.getElementById('processing-message');
const processingRingFill = document.getElementById('processing-ring-fill');
const processingPercent = document.getElementById('processing-percent');
const processingElapsed = document.getElementById('processing-elapsed');
const cancelProcessingBtn = document.getElementById('cancel-processing-btn');

const PROCESSING_RING_CIRCUMFERENCE = 263.9;
let processingStartTime = 0;
let processingTimerInterval = null;

let toastTimeout;
let compressTimeout;
let cancelRequested = false;

modeTabs.forEach(btn => btn.addEventListener('click', () => switchMode(btn.dataset.mode)));

function switchMode(mode) {
    if (mode === currentMode) return;
    currentMode = mode;
    const cfg = MODE_CONFIG[mode];

    resetWorkspace();

    fileInput.accept = cfg.accept;
    uploadHeading.textContent = cfg.maintenance ? cfg.maintenanceTitle : cfg.uploadTitle;
    uploadSubheading.textContent = cfg.maintenance ? cfg.maintenanceSubtitle : cfg.uploadSubtitle;
    dropZoneHint.textContent = cfg.maintenance ? cfg.maintenanceHint : cfg.uploadHint;
    recompressBtn.classList.toggle('hidden', cfg.live);
    photoFormatGroup.classList.toggle('hidden', mode !== 'photo');

    fileInput.disabled = !!cfg.maintenance;
    dropZone.classList.toggle('opacity-50', !!cfg.maintenance);
    dropZone.classList.toggle('pointer-events-none', !!cfg.maintenance);
    dropZone.classList.toggle('cursor-not-allowed', !!cfg.maintenance);

    Object.keys(previewPanels).forEach(key => {
        previewPanels[key].classList.toggle('hidden', key !== mode);
    });

    let activeBtn = null;
    modeTabs.forEach(btn => {
        const active = btn.dataset.mode === mode;
        if (active) activeBtn = btn;
        btn.classList.toggle('text-blue-600', active);
        btn.classList.toggle('dark:text-blue-400', active);
        btn.classList.toggle('font-semibold', active);
        btn.classList.toggle('text-gray-500', !active);
        btn.classList.toggle('dark:text-gray-400', !active);
        btn.classList.toggle('font-medium', !active);
        btn.classList.toggle('hover:text-gray-700', !active);
        btn.classList.toggle('dark:hover:text-gray-300', !active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
        btn.setAttribute('tabindex', active ? '0' : '-1');
    });

    moveTabIndicator(activeBtn, isFirstTabMove);
    isFirstTabMove = false;
}

function moveTabIndicator(activeBtn, instant) {
    if (!activeBtn || !tabIndicator || !modeTabsContainer) return;
    const containerRect = modeTabsContainer.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const left = btnRect.left - containerRect.left + modeTabsContainer.scrollLeft;

    if (instant) tabIndicator.style.transition = 'none';
    tabIndicator.style.width = `${btnRect.width}px`;
    tabIndicator.style.transform = `translateX(${left}px)`;
    if (instant) {
        void tabIndicator.offsetWidth;
        tabIndicator.style.transition = '';
    }
}

window.addEventListener('resize', () => {
    if (!currentMode) return;
    const activeBtn = document.querySelector(`.mode-tab[data-mode="${currentMode}"]`);
    moveTabIndicator(activeBtn, true);
});

function isLiveMode() {
    return !!(currentMode && MODE_CONFIG[currentMode].live);
}

['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    document.body.addEventListener(eventName, preventDefaults, false);
    dropZone.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add('drag-active'), false);
});

['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove('drag-active'), false);
});

dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    if (dt.files.length > 0) handleFile(dt.files[0]);
}, false);

fileInput.addEventListener('change', function () {
    if (this.files.length > 0) handleFile(this.files[0]);
});

function fileMatchesMode(file, mode) {
    if (mode === 'photo') return !!file.type.match('image.*');
    if (mode === 'video') return !!file.type.match('video.*');
    if (mode === 'audio') return !!file.type.match('audio.*');
    if (mode === 'text') return true;
    return false;
}

function handleFile(file) {
    const cfg = MODE_CONFIG[currentMode];

    if (cfg.maintenance) {
        showToast(cfg.maintenanceMessage);
        return;
    }

    if (!fileMatchesMode(file, currentMode)) {
        showToast(cfg.rejectMessage);
        return;
    }

    if (file.size > cfg.maxUploadMb * 1024 * 1024) {
        showToast(`Arquivo muito grande para ${cfg.label} (máximo ${cfg.maxUploadMb}MB).`);
        return;
    }

    originalFile = file;
    originalBytes = file.size;
    originalSizeEl.textContent = formatBytes(originalBytes);

    let maxKb = Math.max(cfg.minKb, Math.floor(originalBytes / 1024));
    sizeSlider.min = cfg.minKb;
    sizeSlider.max = maxKb;
    sliderMaxLabel.textContent = formatBytes(originalBytes);

    let defaultKb = Math.floor(maxKb * 0.8);
    if (defaultKb > cfg.defaultCapKb) defaultKb = cfg.defaultCapKb;
    if (maxKb < defaultKb) defaultKb = maxKb;
    if (defaultKb < cfg.minKb) defaultKb = cfg.minKb;

    sizeSlider.value = defaultKb;
    sizeInput.value = sizeUnit.value === 'MB' ? (defaultKb / 1024).toFixed(2) : defaultKb;

    switch (currentMode) {
        case 'photo': loadPhotoSource(file, defaultKb); break;
        case 'video': loadVideoSource(file, defaultKb); break;
        case 'audio': loadAudioSource(file, defaultKb); break;
        case 'text': loadTextSource(file, defaultKb); break;
    }
}

function revealWorkspaceAndCompress(targetBytes) {
    uploadArea.classList.add('hidden');
    workspace.classList.remove('hidden');
    workspace.classList.remove('reveal-in');
    void workspace.offsetWidth;
    workspace.classList.add('reveal-in');

    if (window.innerWidth < 1024) {
        setTimeout(() => workspace.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }

    compressToTarget(targetBytes);
}

function loadPhotoSource(file, defaultKb) {
    const reader = new FileReader();
    reader.onload = (e) => {
        originalImageObj.src = e.target.result;
        originalImageObj.onload = () => {
            originalPreview.src = originalImageObj.src;
            revealWorkspaceAndCompress(defaultKb * 1024);
        };
    };
    reader.readAsDataURL(file);
}

function loadVideoSource(file, defaultKb) {
    const url = URL.createObjectURL(file);
    originalMediaUrl = url;
    originalVideoPreview.src = url;

    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
        mediaDurationSec = probe.duration || 0;
        revealWorkspaceAndCompress(defaultKb * 1024);
    };
    probe.onerror = () => showToast('Não foi possível ler os metadados deste vídeo.');
}

function loadAudioSource(file, defaultKb) {
    const url = URL.createObjectURL(file);
    originalMediaUrl = url;
    originalAudioPreview.src = url;

    const probe = document.createElement('audio');
    probe.preload = 'metadata';
    probe.src = url;
    probe.onloadedmetadata = () => {
        mediaDurationSec = probe.duration || 0;
        revealWorkspaceAndCompress(defaultKb * 1024);
    };
    probe.onerror = () => showToast('Não foi possível ler os metadados deste áudio.');
}

function loadTextSource(file, defaultKb) {
    textOriginalName.textContent = file.name;
    revealWorkspaceAndCompress(defaultKb * 1024);
}

sizeUnit.addEventListener('change', function () {
    let currentKb = parseInt(sizeSlider.value, 10);
    if (this.value === 'MB') {
        sizeInput.value = (currentKb / 1024).toFixed(2);
    } else {
        sizeInput.value = currentKb;
    }
});

sizeSlider.addEventListener('input', function () {
    if (sizeUnit.value === 'MB') {
        sizeInput.value = (this.value / 1024).toFixed(2);
    } else {
        sizeInput.value = this.value;
    }
    if (isLiveMode()) debouncedCompress();
});

sizeInput.addEventListener('input', function () {
    let val = parseFloat(this.value);
    if (isNaN(val)) return;

    let valKb = sizeUnit.value === 'MB' ? val * 1024 : val;
    let maxKb = Math.floor(originalBytes / 1024);

    if (valKb > maxKb) {
        valKb = maxKb;
        this.value = sizeUnit.value === 'MB' ? (maxKb / 1024).toFixed(2) : maxKb;
    }
    sizeSlider.value = valKb;
    if (isLiveMode()) debouncedCompress();
});

sizeInput.addEventListener('blur', function () {
    if (!currentMode) return;
    let val = parseFloat(this.value);
    let valKb = sizeUnit.value === 'MB' ? val * 1024 : val;
    let minKb = MODE_CONFIG[currentMode].minKb;

    if (isNaN(val) || valKb < minKb) {
        valKb = minKb;
        this.value = sizeUnit.value === 'MB' ? (minKb / 1024).toFixed(2) : minKb;
        sizeSlider.value = valKb;
        if (isLiveMode()) debouncedCompress();
    }
});

photoFormatSelect.addEventListener('change', function () {
    selectedPhotoFormat = this.value;
    if (isLiveMode()) debouncedCompress();
});

recompressBtn.addEventListener('click', () => {
    if (!originalFile) return;
    let val = parseFloat(sizeInput.value) || 0;
    let targetBytes = sizeUnit.value === 'MB' ? Math.floor(val * 1024 * 1024) : Math.floor(val * 1024);
    const minBytes = MODE_CONFIG[currentMode].minKb * 1024;
    if (targetBytes < minBytes) targetBytes = minBytes;
    compressToTarget(targetBytes);
});

function debouncedCompress() {
    clearTimeout(compressTimeout);
    compressTimeout = setTimeout(() => {
        if (!originalFile) return;
        let val = parseFloat(sizeInput.value) || 0;
        let targetBytes = sizeUnit.value === 'MB' ? Math.floor(val * 1024 * 1024) : Math.floor(val * 1024);
        const minBytes = MODE_CONFIG[currentMode].minKb * 1024;
        if (targetBytes < minBytes) targetBytes = minBytes;
        compressToTarget(targetBytes);
    }, 200);
}

downloadBtn.addEventListener('click', () => {
    if (!compressedBlobUrl || !originalFile) return;
    const link = document.createElement('a');
    let filename;

    if (currentMode === 'text') {
        filename = `${originalFile.name}.gz`;
    } else {
        const nameParts = originalFile.name.split('.');
        nameParts.pop();
        const base = nameParts.join('.') || 'arquivo';
        filename = `${base}_comprimido.${compressedExt}`;
    }

    link.download = filename;
    link.href = compressedBlobUrl;
    link.click();
});

resetBtn.addEventListener('click', resetWorkspace);

function resetWorkspace() {
    originalFile = null;
    mediaDurationSec = 0;
    compressedBytes = 0;
    compressedExt = '';

    if (compressedBlobUrl) {
        URL.revokeObjectURL(compressedBlobUrl);
        compressedBlobUrl = null;
    }
    if (originalMediaUrl) {
        URL.revokeObjectURL(originalMediaUrl);
        originalMediaUrl = null;
    }

    fileInput.value = '';

    workspace.classList.add('hidden');
    uploadArea.classList.remove('hidden');
    paddingInfo.classList.add('hidden');

    originalPreview.src = '';
    compressedPreview.src = '';
    originalVideoPreview.removeAttribute('src');
    originalVideoPreview.load();
    compressedVideoPreview.removeAttribute('src');
    compressedVideoPreview.load();
    originalAudioPreview.removeAttribute('src');
    originalAudioPreview.load();
    compressedAudioPreview.removeAttribute('src');
    compressedAudioPreview.load();
    textOriginalName.textContent = '--';
    textCompressedName.textContent = '--';

    originalSizeEl.textContent = '--';
    compressedSizeEl.textContent = '--';
    reductionPercentEl.textContent = '--';
}

function compressToTarget(targetBytes) {
    switch (currentMode) {
        case 'photo': compressPhotoToTarget(targetBytes); break;
        case 'video': compressVideoToTarget(targetBytes); break;
        case 'audio': compressAudioToTarget(targetBytes); break;
        case 'text': compressTextToTarget(targetBytes); break;
    }
}

function updateReductionLabel() {
    if (originalBytes > 0) {
        const reduction = ((originalBytes - compressedBytes) / originalBytes) * 100;
        if (reduction > 0.1) {
            reductionPercentEl.textContent = `Reduzido em ${reduction.toFixed(1)}%`;
            reductionPercentEl.className = "text-xs font-bold text-green-600 dark:text-green-400 text-right";
        } else if (reduction < -0.1) {
            reductionPercentEl.textContent = `Aumentou ${Math.abs(reduction).toFixed(1)}%`;
            reductionPercentEl.className = "text-xs font-bold text-red-500 text-right";
        } else {
            reductionPercentEl.textContent = `Mesmo tamanho`;
            reductionPercentEl.className = "text-xs font-bold text-gray-500 text-right";
        }
    }
}

function warnIfOvershoot(targetBytes) {
    if (compressedBytes > targetBytes * 1.15) {
        showToast('Não foi possível atingir exatamente esse tamanho sem perda de qualidade excessiva; o resultado ficou um pouco maior que o solicitado.');
    }
}

function compressPhotoToTarget(targetBytes) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    canvas.width = originalImageObj.width;
    canvas.height = originalImageObj.height;

    const isJpegSource = originalFile.type === 'image/jpeg';
    let supportsWebp = false;
    try {
        supportsWebp = canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    } catch (e) {
        supportsWebp = false;
    }

    let outputMime;
    if (selectedPhotoFormat === 'jpg') {
        outputMime = 'image/jpeg';
    } else if (selectedPhotoFormat === 'png') {
        outputMime = 'image/png';
    } else if (selectedPhotoFormat === 'webp') {
        if (!supportsWebp) showToast('Seu navegador não suporta exportar em WEBP; usando JPG no lugar.');
        outputMime = supportsWebp ? 'image/webp' : 'image/jpeg';
    } else {
        outputMime = isJpegSource ? 'image/jpeg' : (supportsWebp ? 'image/webp' : 'image/jpeg');
    }

    const isPng = outputMime === 'image/png';
    const preservesAlpha = outputMime === 'image/webp' || isPng;

    if (!preservesAlpha) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(originalImageObj, 0, 0, canvas.width, canvas.height);

    let minQ = 0.0;
    let maxQ = 1.0;
    let bestData = canvas.toDataURL(outputMime, 1.0);
    let bestDiff = Infinity;
    let maxDataSize = calculateBase64Size(bestData);

    if (!isPng && targetBytes < maxDataSize) {
        for (let i = 0; i < 8; i++) {
            let q = (minQ + maxQ) / 2;
            let data = canvas.toDataURL(outputMime, q);
            let size = calculateBase64Size(data);
            let diff = Math.abs(size - targetBytes);

            if (diff < bestDiff) {
                bestDiff = diff;
                bestData = data;
            }

            if (size > targetBytes) {
                maxQ = q;
            } else {
                minQ = q;
            }
        }
    }

    let finalBlob;

    if (targetBytes > maxDataSize && targetBytes <= originalBytes) {
        finalBlob = base64ToPaddedBlob(bestData, targetBytes);
        paddingInfo.classList.remove('hidden');
    } else {
        finalBlob = base64ToBlob(bestData);
        paddingInfo.classList.add('hidden');
    }

    compressedBytes = finalBlob.size;
    compressedExt = isPng ? 'png' : (outputMime === 'image/webp' ? 'webp' : 'jpg');

    if (isPng) warnIfOvershoot(targetBytes);

    if (compressedBlobUrl) {
        URL.revokeObjectURL(compressedBlobUrl);
    }
    compressedBlobUrl = URL.createObjectURL(finalBlob);

    compressedPreview.src = compressedBlobUrl;
    pulseUpdate(compressedPreview);
    compressedSizeEl.textContent = formatBytes(compressedBytes);
    updateReductionLabel();
}

function calculateBase64Size(dataUrl) {
    const base64str = dataUrl.split(',')[1];
    const padding = (base64str.match(/=/g) || []).length;
    return Math.floor((base64str.length * 3 / 4) - padding);
}

function base64ToPaddedBlob(dataUrl, targetBytes) {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)[1];
    const bstr = atob(parts[1]);

    let targetLen = Math.max(bstr.length, targetBytes);
    const u8arr = new Uint8Array(targetLen);

    for (let i = 0; i < bstr.length; i++) {
        u8arr[i] = bstr.charCodeAt(i);
    }

    return new Blob([u8arr], { type: mime });
}

function base64ToBlob(dataUrl) {
    return base64ToPaddedBlob(dataUrl, 0);
}

let ffmpegInstance = null;
let ffmpegFetchFile = null;
let ffmpegLoadingPromise = null;
let activeFFmpegRef = null;

function getExt(filename, fallback) {
    const m = /\.[0-9a-z]+$/i.exec(filename || '');
    return m ? m[0] : fallback;
}

function finalizeMediaBlob(uint8data, targetBytes, mime) {
    const actualSize = uint8data.byteLength;
    if (actualSize < targetBytes) {
        const padded = new Uint8Array(targetBytes);
        padded.set(uint8data);
        paddingInfo.classList.remove('hidden');
        return new Blob([padded], { type: mime });
    }
    paddingInfo.classList.add('hidden');
    return new Blob([uint8data], { type: mime });
}

async function fetchWithProgress(url, mimeType, onFraction) {
    const response = await fetch(url);
    const contentLength = response.headers.get('Content-Length');
    const total = contentLength ? parseInt(contentLength, 10) : 0;

    if (!response.body || !total) {
        const blob = await response.blob();
        return URL.createObjectURL(blob);
    }

    const reader = response.body.getReader();
    const chunks = [];
    let loaded = 0;
    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.length;
        onFraction(Math.min(0.995, loaded / total));
    }

    const blob = new Blob(chunks, { type: mimeType });
    return URL.createObjectURL(blob);
}

async function getFFmpeg() {
    if (ffmpegInstance) {
        activeFFmpegRef = ffmpegInstance;
        return ffmpegInstance;
    }
    if (ffmpegLoadingPromise) return ffmpegLoadingPromise;

    ffmpegLoadingPromise = (async () => {
        showProcessingOverlay('Carregando motor de conversão (FFmpeg.wasm)... isso só acontece na primeira vez.', true);
        console.log('[ffmpeg] crossOriginIsolated:', window.crossOriginIsolated, '| SharedArrayBuffer:', typeof SharedArrayBuffer);
        console.log('[ffmpeg] importando módulos @ffmpeg/ffmpeg e @ffmpeg/util...');

        const { FFmpeg } = await import('https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js');
        const { fetchFile, toBlobURL } = await import('https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/esm/index.js');
        console.log('[ffmpeg] módulos importados, criando instância do FFmpeg...');

        const ffmpeg = new FFmpeg();
        activeFFmpegRef = ffmpeg;
        ffmpeg.on('progress', ({ progress }) => {
            updateProcessingProgress(progress);
        });
        ffmpeg.on('log', ({ message }) => {
            console.log('[ffmpeg log]', message);
        });

        const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';
        const classWorkerURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/worker.js';
        console.log('[ffmpeg] baixando ffmpeg-core.js...');
        const coreURLBlob = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
        console.log('[ffmpeg] baixando ffmpeg-core.wasm...');
        const wasmURLBlob = await fetchWithProgress(
            `${baseURL}/ffmpeg-core.wasm`, 'application/wasm', updateProcessingProgress);
        console.log('[ffmpeg] baixando worker.js...');
        const classWorkerURLBlob = await toBlobURL(classWorkerURL, 'text/javascript');
        console.log('[ffmpeg] arquivos prontos, chamando ffmpeg.load()...');

        const loadTimeoutMs = 25000;
        let timeoutHandle;
        const timeoutPromise = new Promise((_, reject) => {
            timeoutHandle = setTimeout(() => {
                reject(new Error(`ffmpeg.load() não respondeu em ${loadTimeoutMs / 1000}s: travou na comunicação com a worker interna do FFmpeg, sem erro relatado por ela.`));
            }, loadTimeoutMs);
        });
        try {
            await Promise.race([
                ffmpeg.load({
                    coreURL: coreURLBlob,
                    wasmURL: wasmURLBlob,
                    classWorkerURL: classWorkerURLBlob,
                }).then(() => console.log('[ffmpeg] ffmpeg.load() concluído com sucesso!')),
                timeoutPromise,
            ]);
        } finally {
            clearTimeout(timeoutHandle);
        }

        ffmpegInstance = ffmpeg;
        ffmpegFetchFile = fetchFile;
        return ffmpeg;
    })();

    try {
        return await ffmpegLoadingPromise;
    } catch (err) {
        ffmpegLoadingPromise = null;
        throw err;
    }
}

async function compressAudioToTarget(targetBytes) {
    if (!originalFile) return;
    if (!mediaDurationSec || mediaDurationSec <= 0) {
        showToast('Não foi possível determinar a duração deste áudio.');
        return;
    }

    try {
        showProcessingOverlay('Preparando conversão de áudio...', true);
        const ffmpeg = await getFFmpeg();

        const safetyFactor = 0.94;
        let bitrateKbps = Math.floor((targetBytes * 8 * safetyFactor) / mediaDurationSec / 1000);
        bitrateKbps = Math.min(320, Math.max(32, bitrateKbps));

        const inputName = 'input' + getExt(originalFile.name, '.audio');
        const outputName = 'output.mp3';

        showProcessingOverlay(`Comprimindo áudio (~${bitrateKbps} kbps)...`, true);
        await ffmpeg.writeFile(inputName, await ffmpegFetchFile(originalFile));
        await ffmpeg.exec(['-i', inputName, '-vn', '-c:a', 'libmp3lame', '-b:a', `${bitrateKbps}k`, '-y', outputName]);
        const data = await ffmpeg.readFile(outputName);
        await ffmpeg.deleteFile(inputName).catch(() => {});
        await ffmpeg.deleteFile(outputName).catch(() => {});

        const finalBlob = finalizeMediaBlob(data, targetBytes, 'audio/mpeg');
        compressedBytes = finalBlob.size;
        compressedExt = 'mp3';

        if (compressedBlobUrl) URL.revokeObjectURL(compressedBlobUrl);
        compressedBlobUrl = URL.createObjectURL(finalBlob);
        compressedAudioPreview.src = compressedBlobUrl;
        pulseUpdate(compressedAudioPreview);
        compressedSizeEl.textContent = formatBytes(compressedBytes);
        updateReductionLabel();
        warnIfOvershoot(targetBytes);
    } catch (err) {
        console.error('Falha ao comprimir áudio:', err?.message || err, err);
        if (cancelRequested) {
            showToast('Processamento cancelado.');
            cancelRequested = false;
        } else {
            showToast('Erro ao comprimir o áudio. Tente um arquivo diferente.');
        }
    } finally {
        hideProcessingOverlay();
    }
}

async function compressVideoToTarget(targetBytes) {
    if (!originalFile) return;
    if (!mediaDurationSec || mediaDurationSec <= 0) {
        showToast('Não foi possível determinar a duração deste vídeo.');
        return;
    }

    try {
        showProcessingOverlay('Preparando conversão de vídeo...', true);
        const ffmpeg = await getFFmpeg();

        const safetyFactor = 0.92;
        const totalBitrateKbps = (targetBytes * 8 * safetyFactor) / mediaDurationSec / 1000;
        const audioBitrateKbps = totalBitrateKbps > 160 ? 128 : 64;
        let videoBitrateKbps = Math.floor(totalBitrateKbps - audioBitrateKbps);
        let lowQualityWarning = false;
        if (videoBitrateKbps < 100) {
            videoBitrateKbps = 100;
            lowQualityWarning = true;
        }

        const inputName = 'input' + getExt(originalFile.name, '.video');
        const outputName = 'output.mp4';

        showProcessingOverlay(`Comprimindo vídeo (~${videoBitrateKbps} kbps)... isso pode levar alguns minutos.`, true);
        await ffmpeg.writeFile(inputName, await ffmpegFetchFile(originalFile));
        await ffmpeg.exec([
            '-i', inputName,
            '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
            '-pix_fmt', 'yuv420p',
            '-c:v', 'libx264', '-preset', 'ultrafast',
            '-b:v', `${videoBitrateKbps}k`,
            '-maxrate', `${Math.floor(videoBitrateKbps * 1.2)}k`,
            '-bufsize', `${videoBitrateKbps * 2}k`,
            '-c:a', 'aac', '-b:a', `${audioBitrateKbps}k`,
            '-movflags', '+faststart',
            '-y', outputName
        ]);
        const data = await ffmpeg.readFile(outputName);
        await ffmpeg.deleteFile(inputName).catch(() => {});
        await ffmpeg.deleteFile(outputName).catch(() => {});

        const finalBlob = finalizeMediaBlob(data, targetBytes, 'video/mp4');
        compressedBytes = finalBlob.size;
        compressedExt = 'mp4';

        if (compressedBlobUrl) URL.revokeObjectURL(compressedBlobUrl);
        compressedBlobUrl = URL.createObjectURL(finalBlob);
        compressedVideoPreview.src = compressedBlobUrl;
        pulseUpdate(compressedVideoPreview);
        compressedSizeEl.textContent = formatBytes(compressedBytes);
        updateReductionLabel();
        warnIfOvershoot(targetBytes);

        if (lowQualityWarning) {
            showToast('O tamanho escolhido é muito pequeno para a duração do vídeo; a qualidade foi reduzida ao mínimo possível.');
        }
    } catch (err) {
        console.error('Falha ao comprimir vídeo:', err?.message || err, err);
        if (cancelRequested) {
            showToast('Processamento cancelado.');
            cancelRequested = false;
        } else {
            showToast('Erro ao comprimir o vídeo. Tente um arquivo diferente ou um tamanho maior.');
        }
    } finally {
        hideProcessingOverlay();
    }
}

async function compressTextToTarget(targetBytes) {
    if (!originalFile) return;

    if (!('CompressionStream' in window)) {
        showToast('Seu navegador não suporta compressão de texto (CompressionStream). Atualize-o para usar este recurso.');
        return;
    }

    try {
        showProcessingOverlay('Comprimindo texto...');
        const compressedStream = originalFile.stream().pipeThrough(new CompressionStream('gzip'));
        const compressedBuffer = await new Response(compressedStream).arrayBuffer();
        const compressedArray = new Uint8Array(compressedBuffer);

        let finalBlob;
        if (compressedArray.byteLength < targetBytes) {
            const padded = new Uint8Array(targetBytes);
            padded.set(compressedArray);
            finalBlob = new Blob([padded], { type: 'application/gzip' });
            paddingInfo.classList.remove('hidden');
        } else {
            finalBlob = new Blob([compressedArray], { type: 'application/gzip' });
            paddingInfo.classList.add('hidden');
            if (compressedArray.byteLength > targetBytes) {
                showToast(`Este arquivo não pode ficar menor que ${formatBytes(compressedArray.byteLength)} sem perder dados.`);
            }
        }

        compressedBytes = finalBlob.size;
        compressedExt = 'gz';

        if (compressedBlobUrl) URL.revokeObjectURL(compressedBlobUrl);
        compressedBlobUrl = URL.createObjectURL(finalBlob);
        textCompressedName.textContent = `${originalFile.name}.gz`;
        pulseUpdate(textCompressedName);
        compressedSizeEl.textContent = formatBytes(compressedBytes);
        updateReductionLabel();
    } catch (err) {
        console.error(err);
        showToast('Erro ao comprimir o arquivo de texto.');
    } finally {
        hideProcessingOverlay();
    }
}

function pulseUpdate(el) {
    if (!el) return;
    el.classList.remove('content-pulse');
    void el.offsetWidth;
    el.classList.add('content-pulse');
}

function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function showToast(message) {
    const toast = document.getElementById('toast-notification');
    const toastMsg = document.getElementById('toast-message');

    toastMsg.textContent = message;
    toast.classList.remove('translate-y-24', 'opacity-0');

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toast.classList.add('translate-y-24', 'opacity-0');
    }, 4000);
}

function showProcessingOverlay(message, cancellable) {
    const wasHidden = processingOverlay.classList.contains('hidden');
    processingOverlay.classList.remove('hidden');
    processingMessage.textContent = message;
    cancelProcessingBtn.classList.toggle('hidden', !cancellable);
    setProcessingIndeterminate();
    if (wasHidden) startProcessingTimer();
}

function setProcessingIndeterminate() {
    processingCard.classList.add('processing-ring--indeterminate');
    processingPercent.textContent = '';
}

function updateProcessingProgress(fraction) {
    const clamped = Math.min(1, Math.max(0, fraction));
    processingCard.classList.remove('processing-ring--indeterminate');
    processingRingFill.style.strokeDashoffset =
        `${PROCESSING_RING_CIRCUMFERENCE * (1 - clamped)}`;
    processingPercent.textContent = `${Math.round(clamped * 100)}%`;
}

function startProcessingTimer() {
    processingStartTime = Date.now();
    updateProcessingElapsedLabel();
    clearInterval(processingTimerInterval);
    processingTimerInterval = setInterval(updateProcessingElapsedLabel, 1000);
}

function stopProcessingTimer() {
    clearInterval(processingTimerInterval);
    processingTimerInterval = null;
}

function updateProcessingElapsedLabel() {
    const totalSeconds = Math.floor((Date.now() - processingStartTime) / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    processingElapsed.textContent = `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function hideProcessingOverlay() {
    processingOverlay.classList.add('hidden');
    stopProcessingTimer();
}

cancelProcessingBtn.addEventListener('click', () => {
    cancelRequested = true;
    if (activeFFmpegRef) {
        try { activeFFmpegRef.terminate(); } catch (e) {}
    }
    ffmpegInstance = null;
    ffmpegLoadingPromise = null;
    activeFFmpegRef = null;
});

function openAboutModal() {
    const modal = document.getElementById('about-modal');
    const content = document.getElementById('about-modal-content');
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        content.classList.remove('scale-95');
    }, 10);
}

function closeAboutModal() {
    const modal = document.getElementById('about-modal');
    const content = document.getElementById('about-modal-content');
    modal.classList.add('opacity-0');
    content.classList.add('scale-95');
    setTimeout(() => {
        modal.classList.add('hidden');
    }, 300);
}

switchMode('photo');
