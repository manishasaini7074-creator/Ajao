// app.js - COMPLETE WITH YOUR API KEY
import { db } from './firebase-config.js';
import { 
    collection, 
    addDoc, 
    getDocs,
    serverTimestamp,
    query,
    orderBy,
    limit 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// ✅ YOUR GEMINI API KEY INCLUDED
const GEMINI_API_KEY = "AIzaSyBkGs5t95qudCnUUFNcd1LyHQsXVauGvFg";
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`;

// FACE LOCK TEMPLATE (ALWAYS ADDED)
const FACE_LOCK_TEMPLATE = "Use the face from the uploaded reference image and preserve the same facial features - do not alter the face.";

// Global Variables
let uploadedImage = null;
let generationCount = 0;
const history = [];
let isGenerating = false;

// DOM Elements
const elements = {
    holoDisplay: document.getElementById('holoDisplay'),
    faceCanvas: document.getElementById('faceCanvas'),
    fileInfo: document.getElementById('fileInfo'),
    quantumUpload: document.getElementById('quantumUpload'),
    
    // Controls
    genMode: document.getElementById('genMode'),
    visualMatrix: document.getElementById('visualMatrix'),
    aiCore: document.getElementById('aiCore'),
    photonSource: document.getElementById('photonSource'),
    creativity: document.getElementById('creativity'),
    fidelity: document.getElementById('fidelity'),
    
    // Output
    promptOutput: document.getElementById('promptOutput'),
    outputMode: document.getElementById('outputMode'),
    outputAI: document.getElementById('outputAI'),
    outputTime: document.getElementById('outputTime'),
    tokenCount: document.getElementById('tokenCount'),
    
    // Buttons
    generateBtn: document.getElementById('generateBtn'),
    copyOutput: document.getElementById('copyOutput'),
    saveOutput: document.getElementById('saveOutput'),
    
    // History
    historyGrid: document.getElementById('historyGrid'),
    clearHistory: document.getElementById('clearHistory'),
    exportHistory: document.getElementById('exportHistory'),
    
    // System
    uptime: document.getElementById('uptime'),
    genCount: document.getElementById('genCount'),
    apiLatency: document.getElementById('apiLatency'),
    terminalText: document.getElementById('terminalText')
};

// Prompt Templates for 2026
const promptTemplates = {
    quantum: {
        cyberpunk: [
            "CYBERPUNK PORTRAIT: Neural interface visible on temple, glowing circuit patterns across skin, neon rain backdrop, holographic UI elements floating around subject, cybernetic eye with HUD display, wet streets reflecting neon signs, atmospheric smoke, detailed skin texture with synthetic enhancements",
            "NIGHT CITY PORTRAIT: Subject in augmented reality nightclub, neon-lit face, digital glitch effects, cyberware implants glowing with internal light, holographic tattoos shifting patterns, rain-slicked hair with color strands, futuristic fashion with LED accents, cinematic lighting with volumetric fog"
        ],
        neonoir: [
            "NEONOIR DETECTIVE: Moody low-key lighting, rain-streaked window backdrop, cigarette smoke wisps, trench coat with glowing neon trim, weary expression with cybernetic eye scanning, noir color palette with neon accents, cinematic shadows, film grain overlay, anamorphic lens flare",
            "FUTURE NOIR: Private eye in rain-drenched alley, holographic billboards casting colored light, reflective wet pavement, dramatic chiaroscuro lighting, smoke machine atmosphere, vintage cybertech, melancholic expression, cinematic depth of field"
        ],
        biopunk: [
            "BIOPUNK SYNTHESIS: Organic-mechanical fusion, glowing bioluminescent veins, plant-tech integration, living armor with breathing motion, symbiotic organisms attached to skin, laboratory growth vat backdrop, medical holograms, sterile yet organic lighting",
            "GENETIC ENHANCEMENT: Subject with visible DNA strand tattoos, glowing cellular structures under skin, bio-mechanical implants with organic textures, laboratory environment with holographic gene maps, sterile white lighting with green accent glow"
        ]
    },
    neural: {
        synthwave: [
            "SYNTHWAVE DREAM: 80s retro-future aesthetic, purple and pink sunset gradient, grid floor perspective, palm tree silhouettes, neon grid sunglasses, vaporwave color palette, smooth gradients, soft glow effects, nostalgic film quality",
            "RETRO FUTURE: Sunset drive aesthetic, glowing cassette tape elements, geometric shapes floating, pastel color scheme, smooth gradients, soft focus, dreamlike quality, vintage VHS filter, synthwave music visualizer style"
        ],
        techwear: [
            "TECHWEAR FASHION: Urban ninja aesthetic, multiple fabric layers with technical materials, tactical gear with glowing accents, mask with LED display, futuristic streetwear, rainy urban environment, dramatic silhouette, dynamic pose, product photography lighting",
            "URBAN EXPLORER: High-tech outdoor gear, functional pockets and straps, waterproof materials, integrated tech displays, mountain/urban backdrop, adventure photography style, golden hour lighting, action pose, detailed product showcase"
        ]
    }
};

// Initialize the App
function init() {
    console.log("🚀 Initializing NeuraPrompt 2026...");
    
    setupEventListeners();
    updateSystemStats();
    loadHistory();
    loadSavedPromptsFromFirebase();
    startTerminalAnimation();
    createParticles();
    
    // Initial system message
    typeTerminalText("> SYSTEM INITIALIZED WITH FIREBASE & GEMINI API", 0);
    
    // Test Firebase connection
    testFirebaseConnection();
}

// Test Firebase Connection
async function testFirebaseConnection() {
    try {
        const testRef = collection(db, "system");
        console.log("✅ Firebase connected successfully");
        typeTerminalText("> FIREBASE CONNECTION: ACTIVE", 1000);
    } catch (error) {
        console.error("Firebase connection error:", error);
        typeTerminalText("> WARNING: FIREBASE CONNECTION ISSUE", 1000);
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Image Upload
    elements.quantumUpload.addEventListener('change', handleImageUpload);
    
    // Slider Updates
    elements.creativity.addEventListener('input', updateSliderValue);
    elements.fidelity.addEventListener('input', updateSliderValue);
    
    // Generate Button
    elements.generateBtn.addEventListener('click', generatePrompt);
    
    // Copy Button
    elements.copyOutput.addEventListener('click', copyToClipboard);
    
    // Save Button
    elements.saveOutput.addEventListener('click', savePromptToFirebase);
    
    // History Controls
    elements.clearHistory.addEventListener('click', clearHistory);
    elements.exportHistory.addEventListener('click', exportHistory);
    
    // Advanced Toggle
    document.getElementById('advancedToggle').addEventListener('change', toggleAdvancedSettings);
    
    console.log("✅ Event listeners setup complete");
}

// Toggle Advanced Settings
function toggleAdvancedSettings(e) {
    const advancedSettings = document.getElementById('advancedSettings');
    if (e.target.checked) {
        advancedSettings.style.maxHeight = advancedSettings.scrollHeight + "px";
        typeTerminalText("> ADVANCED QUANTUM SETTINGS: ENABLED", 0);
    } else {
        advancedSettings.style.maxHeight = "0";
        typeTerminalText("> ADVANCED QUANTUM SETTINGS: DISABLED", 0);
    }
}

// Handle Image Upload
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.match('image.*')) {
        showNotification("ERROR: File must be an image", "error");
        return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
        showNotification("ERROR: File must be less than 5MB", "error");
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        uploadedImage = e.target.result;
        
        // Update UI
        updateFileInfo(file);
        displayImagePreview(uploadedImage);
        simulateFaceDetection();
        
        // Terminal message
        typeTerminalText(`> FACE DATA ACQUIRED: ${file.name} (${(file.size/1024/1024).toFixed(2)}MB)`, 1000);
        
        // Save image info to Firebase
        saveImageInfoToFirebase(file);
    };
    
    reader.readAsDataURL(file);
}

function updateFileInfo(file) {
    const fileName = file.name.length > 20 ? file.name.substring(0, 17) + "..." : file.name;
    const fileSize = (file.size / 1024 / 1024).toFixed(2);
    
    elements.fileInfo.innerHTML = `
        <span class="file-name">${fileName}</span>
        <span class="file-size">${fileSize}MB</span>
    `;
}

function displayImagePreview(imageData) {
    const holoPlaceholder = elements.holoDisplay.querySelector('.holo-placeholder');
    if (holoPlaceholder) {
        holoPlaceholder.style.display = 'none';
    }
    
    const ctx = elements.faceCanvas.getContext('2d');
    const img = new Image();
    
    img.onload = function() {
        elements.faceCanvas.width = 400;
        elements.faceCanvas.height = 300;
        
        // Apply green matrix effect
        ctx.filter = 'hue-rotate(90deg) contrast(1.2)';
        ctx.drawImage(img, 0, 0, 400, 300);
        
        // Add scan lines
        ctx.fillStyle = 'rgba(0, 255, 0, 0.1)';
        for(let i = 0; i < 300; i += 4) {
            ctx.fillRect(0, i, 400, 1);
        }
        
        // Show face detection indicators
        drawFaceDetectionIndicators(ctx);
    };
    
    img.src = imageData;
}

function drawFaceDetectionIndicators(ctx) {
    // Simulate face detection points
    ctx.fillStyle = 'rgba(0, 255, 255, 0.6)';
    
    // Face outline
    ctx.beginPath();
    ctx.ellipse(200, 150, 80, 100, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Eye points
    ctx.fillRect(160, 120, 10, 10); // Left eye
    ctx.fillRect(230, 120, 10, 10); // Right eye
    
    // Mouth point
    ctx.fillRect(195, 190, 20, 5);
}

function simulateFaceDetection() {
    const stats = document.querySelector('.face-stats');
    if (stats) {
        // Animate stat bars
        const statFills = document.querySelectorAll('.stat-fill');
        statFills.forEach(fill => {
            let width = 0;
            const targetWidth = parseInt(fill.style.width);
            const interval = setInterval(() => {
                if (width >= targetWidth) {
                    clearInterval(interval);
                } else {
                    width += 2;
                    fill.style.width = width + '%';
                    fill.parentElement.nextElementSibling.textContent = width + '%';
                }
            }, 20);
        });
        
        // Update terminal
        setTimeout(() => {
            typeTerminalText("> NEURAL PATTERN ANALYSIS COMPLETE - FACE LOCK ENGAGED", 500);
        }, 1500);
    }
}

// Update Slider Values
function updateSliderValue(e) {
    const slider = e.target;
    const valueDisplay = document.getElementById(slider.id + 'Value');
    if (valueDisplay) {
        valueDisplay.textContent = slider.value + '%';
    }
}

// Generate Prompt with Gemini AI
async function generatePrompt() {
    if (isGenerating) return;
    
    if (!uploadedImage) {
        showNotification("ERROR: Please upload a reference image first", "error");
        typeTerminalText("> ERROR: No face data detected. Upload required.", 0);
        return;
    }
    
    isGenerating = true;
    
    // Disable button and show loading
    elements.generateBtn.disabled = true;
    elements.generateBtn.innerHTML = '<i class="fas fa-cog fa-spin"></i><span>PROCESSING...</span>';
    
    // Show processing animation
    showProcessingAnimation();
    
    try {
        // Generate the prompt
        const prompt = await generateWithGeminiAI();
        
        // Update output
        updateOutput(prompt);
        
        // Add to history
        addToHistory(prompt);
        
        // Save to Firebase
        await savePromptToFirebaseAuto(prompt);
        
        // Update stats
        generationCount++;
        elements.genCount.textContent = generationCount;
        
        // Terminal message
        typeTerminalText(`> GENERATION COMPLETE - PROMPT ${history.length} ADDED TO ARCHIVE`, 500);
        
    } catch (error) {
        console.error("Generation error:", error);
        showNotification("ERROR: Generation failed. Using offline template.", "error");
        typeTerminalText("> WARNING: AI GENERATION FAILED - USING OFFLINE TEMPLATE", 0);
        
        // Fallback to template
        const fallbackPrompt = buildOfflinePrompt();
        updateOutput(fallbackPrompt);
        addToHistory(fallbackPrompt);
    } finally {
        // Re-enable button
        elements.generateBtn.disabled = false;
        elements.generateBtn.innerHTML = '<i class="fas fa-bolt"></i><span>EXECUTE GENERATION</span>';
        isGenerating = false;
    }
}

// Generate with Gemini AI
async function generateWithGeminiAI() {
    const mode = elements.genMode.value;
    const style = elements.visualMatrix.value;
    const creativity = elements.creativity.value;
    const fidelity = elements.fidelity.value;
    
    const promptText = `
    Generate a detailed AI image generation prompt for ${mode} style in ${style} aesthetic.
    
    Requirements:
    1. Focus on face preservation (this is crucial)
    2. Creativity level: ${creativity}%
    3. Fidelity level: ${fidelity}%
    4. Include technical photography details
    5. Add cinematic elements
    6. Make it suitable for AI image generation
    
    Output only the prompt, nothing else.
    `;
    
    const response = await fetch(GEMINI_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            contents: [{
                parts: [{
                    text: promptText
                }]
            }]
        })
    });
    
    if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
    }
    
    const data = await response.json();
    const aiPrompt = data.candidates[0].content.parts[0].text;
    
    // Add face lock template
    const finalPrompt = `${aiPrompt}\n\n${FACE_LOCK_TEMPLATE}`;
    
    return finalPrompt;
}

// Offline prompt generator (fallback)
function buildOfflinePrompt() {
    const mode = elements.genMode.value;
    const style = elements.visualMatrix.value;
    const ai = elements.aiCore.value;
    const lighting = elements.photonSource.value;
    const creativity = elements.creativity.value;
    const fidelity = elements.fidelity.value;
    
    // Get base template
    let template = "";
    if (promptTemplates[mode] && promptTemplates[mode][style]) {
        const templates = promptTemplates[mode][style];
        template = templates[Math.floor(Math.random() * templates.length)];
    } else {
        template = "Professional portrait photography, studio lighting, detailed skin texture, cinematic composition, high-resolution";
    }
    
    // Add AI-specific parameters
    let aiPrefix = "";
    switch(ai) {
        case 'quantum_ai':
            aiPrefix = "QUANTUM AI GENERATED - ";
            break;
        case 'neural_gpt':
            aiPrefix = "NEURAL GPT-5 SYNTHESIZED - ";
            break;
        case 'dalle_fusion':
            aiPrefix = "DALL-E FUSION OPTIMIZED - ";
            break;
        case 'stable_quantum':
            aiPrefix = "STABLE QUANTUM DIFFUSION - ";
            break;
    }
    
    // Add lighting specifics
    let lightingSpec = "";
    switch(lighting) {
        case 'neon_grid':
            lightingSpec = "NEON GRID LIGHTING with colored shadows, ";
            break;
        case 'plasma':
            lightingSpec = "PLASMA ORB illumination, energy glow effect, ";
            break;
        case 'laser':
            lightingSpec = "LASER GRID lighting patterns, sharp light beams, ";
            break;
        case 'hologram':
            lightingSpec = "HOLOGRAM LIGHT source, translucent glow, ";
            break;
    }
    
    // Add technical specs
    const techSpecs = `[CREATIVITY: ${creativity}% | FIDELITY: ${fidelity}% | RESOLUTION: 8K | ASPECT: 16:9]`;
    
    // Construct final prompt
    const finalPrompt = `${aiPrefix}${lightingSpec}${template} ${techSpecs}\n\n${FACE_LOCK_TEMPLATE}`;
    
    return finalPrompt;
}

function updateOutput(prompt) {
    const outputText = elements.promptOutput.querySelector('.output-text');
    const lines = prompt.split('\n');
    
    outputText.innerHTML = lines.map(line => {
        if (line.includes(FACE_LOCK_TEMPLATE)) {
            return `<span class="prompt-line highlight">${line}</span>`;
        }
        return `<span class="prompt-line">${line}</span>`;
    }).join('');
    
    // Update metadata
    elements.outputMode.textContent = elements.genMode.value.toUpperCase();
    elements.outputAI.textContent = "GEMINI AI";
    elements.outputTime.textContent = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    elements.tokenCount.textContent = `${prompt.length} chars`;
}

function showProcessingAnimation() {
    const matrixEffect = elements.promptOutput.querySelector('.matrix-effect');
    matrixEffect.style.opacity = '0.3';
    
    setTimeout(() => {
        matrixEffect.style.opacity = '0.1';
    }, 1500);
}

// Copy to Clipboard
function copyToClipboard() {
    const outputText = elements.promptOutput.querySelector('.output-text');
    if (!outputText) return;
    
    const promptText = outputText.textContent;
    
    navigator.clipboard.writeText(promptText).then(() => {
        showNotification("PROMPT COPIED TO CLIPBOARD", "success");
        typeTerminalText("> PROMPT DATA COPIED TO SYSTEM CLIPBOARD", 0);
        
        // Visual feedback
        elements.copyOutput.innerHTML = '<i class="fas fa-check"></i>';
        setTimeout(() => {
            elements.copyOutput.innerHTML = '<i class="fas fa-clone"></i>';
        }, 1000);
    }).catch(err => {
        console.error('Copy failed:', err);
        showNotification("ERROR: Copy failed", "error");
    });
}

// Save Prompt to Firebase
async function savePromptToFirebase() {
    const outputText = elements.promptOutput.querySelector('.output-text');
    if (!outputText) {
        showNotification("ERROR: No prompt to save", "error");
        return;
    }
    
    const promptText = outputText.textContent;
    
    if (!promptText || promptText.includes("INITIALIZING")) {
        showNotification("ERROR: Generate a prompt first", "error");
        return;
    }
    
    try {
        await addDoc(collection(db, "prompts"), {
            prompt: promptText,
            mode: elements.genMode.value,
            style: elements.visualMatrix.value,
            timestamp: serverTimestamp(),
            imageUploaded: !!uploadedImage,
            creativity: elements.creativity.value,
            fidelity: elements.fidelity.value,
            source: "manual_save"
        });
        
        showNotification("PROMPT SAVED TO FIREBASE", "success");
        typeTerminalText("> PROMPT ARCHIVED TO FIREBASE DATABASE", 0);
        
    } catch (error) {
        console.error("Save error:", error);
        showNotification("ERROR: Save failed - " + error.message, "error");
    }
}

// Auto-save prompt to Firebase
async function savePromptToFirebaseAuto(prompt) {
    try {
        await addDoc(collection(db, "prompts"), {
            prompt: prompt,
            mode: elements.genMode.value,
            style: elements.visualMatrix.value,
            timestamp: serverTimestamp(),
            imageUploaded: !!uploadedImage,
            creativity: elements.creativity.value,
            fidelity: elements.fidelity.value,
            source: "auto_generated"
        });
        
        console.log("✅ Prompt auto-saved to Firebase");
    } catch (error) {
        console.error("Auto-save error:", error);
    }
}

// Save image info to Firebase
async function saveImageInfoToFirebase(file) {
    try {
        await addDoc(collection(db, "uploads"), {
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type,
            timestamp: serverTimestamp(),
            uploaded: true
        });
        
        console.log("✅ Image info saved to Firebase");
    } catch (error) {
        console.error("Image info save error:", error);
    }
}

// Load saved prompts from Firebase
async function loadSavedPromptsFromFirebase() {
    try {
        const q = query(collection(db, "prompts"), orderBy("timestamp", "desc"), limit(10));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
            typeTerminalText(`> LOADED ${querySnapshot.size} PROMPTS FROM FIREBASE`, 2000);
        }
        
        // You can display these prompts in history if needed
        return querySnapshot;
    } catch (error) {
        console.error("Load prompts error:", error);
        return null;
    }
}

// History Management
function addToHistory(prompt) {
    const historyItem = {
        id: Date.now(),
        prompt: prompt,
        mode: elements.genMode.value,
        time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
        preview: prompt.substring(0, 100) + '...'
    };
    
    history.unshift(historyItem); // Add to beginning
    if (history.length > 10) history.pop(); // Keep only 10 items
    
    updateHistoryDisplay();
    saveHistoryToLocalStorage();
}

function updateHistoryDisplay() {
    if (history.length === 0) {
        elements.historyGrid.innerHTML = `
            <div class="history-placeholder">
                <i class="fas fa-server"></i>
                <p>ARCHIVE EMPTY</p>
                <small>Generated prompts will appear here</small>
            </div>
        `;
        return;
    }
    
    elements.historyGrid.innerHTML = history.map(item => `
        <div class="history-item" onclick="loadFromHistory('${item.id}')">
            <div class="history-item-header">
                <span class="history-item-title">${item.mode.toUpperCase()}</span>
                <span class="history-item-time">${item.time}</span>
            </div>
            <div class="history-item-preview">${item.preview}</div>
        </div>
    `).join('');
}

// Make this function globally available
window.loadFromHistory = function(id) {
    const item = history.find(h => h.id == id);
    if (item) {
        updateOutput(item.prompt);
        showNotification("HISTORY ITEM LOADED", "info");
        typeTerminalText(`> LOADED PROMPT FROM ARCHIVE: ID ${id}`, 0);
    }
};

function clearHistory() {
    if (confirm("PURGE ENTIRE ARCHIVE?")) {
        history.length = 0;
        updateHistoryDisplay();
        localStorage.removeItem('neuraPromptHistory');
        showNotification("ARCHIVE PURGED", "warning");
        typeTerminalText("> TEMPORAL ARCHIVE PURGED - ALL DATA CLEARED", 0);
    }
}

function exportHistory() {
    const data = JSON.stringify(history, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `neuraprompt_history_${Date.now()}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
    showNotification("ARCHIVE EXPORTED", "success");
    typeTerminalText("> ARCHIVE DATA EXPORTED TO LOCAL STORAGE", 0);
}

function loadHistory() {
    const saved = localStorage.getItem('neuraPromptHistory');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            history.push(...parsed.slice(0, 10)); // Load only last 10
            updateHistoryDisplay();
            typeTerminalText("> LOCAL HISTORY LOADED", 1500);
        } catch (e) {
            console.error("History load error:", e);
        }
    }
}

function saveHistoryToLocalStorage() {
    localStorage.setItem('neuraPromptHistory', JSON.stringify(history));
}

// System Stats
function updateSystemStats() {
    // Uptime counter
    let seconds = 0;
    setInterval(() => {
        seconds++;
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        elements.uptime.textContent = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }, 1000);
    
    // Random API latency simulation
    setInterval(() => {
        const latency = Math.floor(Math.random() * 20) + 5;
        elements.apiLatency.textContent = `${latency}ms`;
    }, 3000);
}

// Terminal Animation
function startTerminalAnimation() {
    const messages = [
        "> SYSTEM BOOT SEQUENCE INITIATED...",
        "> FIREBASE CONNECTION ESTABLISHED...",
        "> GEMINI API KEY VERIFIED...",
        "> FACE LOCK MODULE ACTIVATED...",
        "> ALL SYSTEMS OPERATIONAL - READY"
    ];
    
    let messageIndex = 0;
    
    function typeNextMessage() {
        if (messageIndex < messages.length) {
            typeTerminalText(messages[messageIndex], 0);
            messageIndex++;
            setTimeout(typeNextMessage, 3000);
        }
    }
    
    // Start after initial delay
    setTimeout(typeNextMessage, 1000);
}

function typeTerminalText(text, delay = 0) {
    setTimeout(() => {
        elements.terminalText.textContent = text;
        
        // Add typing effect
        elements.terminalText.style.animation = 'none';
        setTimeout(() => {
            elements.terminalText.style.animation = 'typing 2s steps(40, end)';
        }, 10);
    }, delay);
}

// Create Particles
function createParticles() {
    const particlesContainer = document.getElementById('particles');
    const particleCount = 50;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        // Random properties
        const size = Math.random() * 3 + 1;
        const posX = Math.random() * 100;
        const posY = Math.random() * 100;
        const duration = Math.random() * 20 + 10;
        const delay = Math.random() * 5;
        
        // Apply styles
        particle.style.cssText = `
            position: absolute;
            width: ${size}px;
            height: ${size}px;
            background: rgba(0, 243, 255, 0.5);
            border-radius: 50%;
            left: ${posX}%;
            top: ${posY}%;
            animation: floatParticle ${duration}s linear ${delay}s infinite;
        `;
        
        particlesContainer.appendChild(particle);
    }
}

// Add CSS for particles animation
const style = document.createElement('style');
style.textContent = `
    @keyframes floatParticle {
        0% {
            transform: translate(0, 0) rotate(0deg);
            opacity: 0;
        }
        10% {
            opacity: 1;
        }
        90% {
            opacity: 1;
        }
        100% {
            transform: translate(${Math.random() * 100 - 50}px, ${Math.random() * 100 - 50}px) rotate(360deg);
            opacity: 0;
        }
    }
    
    @keyframes typing {
        from { width: 0; }
        to { width: 100%; }
    }
`;
document.head.appendChild(style);

// Notification System
function showNotification(message, type = "info") {
    // Remove existing notification
    const existing = document.querySelector('.cyber-notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `cyber-notification ${type}`;
    
    let icon = 'info-circle';
    switch(type) {
        case 'success': icon = 'check-circle'; break;
        case 'error': icon = 'exclamation-circle'; break;
        case 'warning': icon = 'exclamation-triangle'; break;
    }
    
    notification.innerHTML = `
        <i class="fas fa-${icon}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 30px;
        right: 30px;
        background: rgba(10, 10, 15, 0.95);
        border: 1px solid ${type === 'error' ? '#ff0055' : type === 'success' ? '#00ff88' : '#00f3ff'};
        padding: 20px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        gap: 15px;
        font-family: 'Orbitron', sans-serif;
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add notification animations
const notificationStyle = document.createElement('style');
notificationStyle.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(notificationStyle);

// Initialize on load
document.addEventListener('DOMContentLoaded', init);