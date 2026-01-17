// State Management
const state = {
    items: [
        { id: 1, name: "Premium Coffee", quantity: 2, price: 1500 },
        { id: 2, name: "Milk 1L", quantity: 1, price: 1200 },
        { id: 3, name: "Sugar 500g", quantity: 3, price: 800 }
    ],
    undoStack: [],
    maxUndo: 5,
    currency: '₦',
    template: 'store',
    sellerName: "Pelumi's Store",
    buyerName: "John Doe",
    notes: "Thank you for your purchase. Come again!",
    dateTime: new Date().toISOString().slice(0, 16),
    taxRate: 0,
    showQR: false,
    logo: null
};

// DOM Elements
const elements = {
    sellerName: document.getElementById('seller-name'),
    buyerName: document.getElementById('buyer-name'),
    dateTime: document.getElementById('date-time'),
    notes: document.getElementById('notes'),
    itemsList: document.getElementById('items-list'),
    addItemBtn: document.getElementById('add-item'),
    undoBtn: document.getElementById('undo-btn'),
    resetBtn: document.getElementById('reset-btn'),
    downloadPngBtn: document.getElementById('download-png'),
    downloadPdfBtn: document.getElementById('download-pdf'),
    shareBtn: document.getElementById('share-btn'),
    copyTextBtn: document.getElementById('copy-text'),
    templateSelect: document.getElementById('template-select'),
    currencySelect: document.getElementById('currency-select'),
    themeToggle: document.getElementById('theme-toggle'),
    receiptPreview: document.getElementById('receipt-preview'),
    taxRate: document.getElementById('tax-rate'),
    qrToggle: document.getElementById('qr-toggle'),
    logoUpload: document.getElementById('logo-upload'),
    logoInfo: document.getElementById('logo-info'),
    subtotalDisplay: document.getElementById('subtotal-display'),
    taxDisplay: document.getElementById('tax-display'),
    taxPercent: document.getElementById('tax-percent'),
    totalDisplay: document.getElementById('total-display')
};

// Initialize App
function initApp() {
    // Set current date/time
    elements.dateTime.value = state.dateTime;

    // Set initial values
    elements.taxRate.value = state.taxRate;
    elements.qrToggle.checked = state.showQR;

    // Load initial items
    renderItems();

    // Update preview and totals
    updatePreview();
    updateTotals();

    // Set up event listeners
    setupEventListeners();

    // Set up auto-save state for undo
    saveState();

    // Apply saved theme
    const savedTheme = localStorage.getItem('receipt-theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
        updateThemeToggle();
    }

    showNotification('Receipt Generator Ready!', 'success');
}

// Save current state to undo stack
function saveState() {
    const stateCopy = JSON.parse(JSON.stringify(state));
    state.undoStack.push(stateCopy);

    // Keep only last 5 states
    if (state.undoStack.length > state.maxUndo) {
        state.undoStack.shift();
    }

    // Update undo button state
    updateUndoButton();
}

// Undo last action
function undo() {
    if (state.undoStack.length > 1) {
        state.undoStack.pop(); // Remove current state
        const previousState = state.undoStack.pop(); // Get previous state

        // Restore previous state
        Object.assign(state, previousState);

        // Update UI
        updateFormFromState();
        renderItems();
        updatePreview();
        updateTotals();

        // Save the restored state
        saveState();

        showNotification('Last action undone!', 'success');
    }
}

// Update form inputs from state
function updateFormFromState() {
    elements.sellerName.value = state.sellerName;
    elements.buyerName.value = state.buyerName;
    elements.dateTime.value = state.dateTime;
    elements.notes.value = state.notes;
    elements.templateSelect.value = state.template;
    elements.currencySelect.value = state.currency;
    elements.taxRate.value = state.taxRate;
    elements.qrToggle.checked = state.showQR;
}

// Update undo button state
function updateUndoButton() {
    elements.undoBtn.disabled = state.undoStack.length <= 1;
}

// Render items list
function renderItems() {
    elements.itemsList.innerHTML = '';

    state.items.forEach((item, index) => {
        const itemRow = document.createElement('div');
        itemRow.className = 'item-row fade-in';
        itemRow.innerHTML = `
            <input type="text" class="item-name" value="${item.name}"
                   data-index="${index}" data-field="name" placeholder="Item name">
            <input type="number" class="item-quantity" value="${item.quantity}"
                   data-index="${index}" data-field="quantity" min="1" placeholder="Qty">
            <input type="number" class="item-price" value="${item.price}"
                   data-index="${index}" data-field="price" min="0" step="0.01" placeholder="Price">
            <div class="item-total">${formatCurrency(item.quantity * item.price)}</div>
            <button class="remove-item" data-index="${index}" title="Remove item">
                <i class="fas fa-times"></i>
            </button>
        `;
        elements.itemsList.appendChild(itemRow);
    });
}

// Add new item
function addItem() {
    const newItem = {
        id: Date.now(),
        name: "New Item",
        quantity: 1,
        price: 0
    };

    saveState();
    state.items.push(newItem);
    renderItems();
    updatePreview();
    updateTotals();

    // Scroll to new item
    elements.itemsList.lastChild.scrollIntoView({ behavior: 'smooth' });

    showNotification('New item added!', 'success');
}

// Remove item
function removeItem(index) {
    saveState();
    const removedItem = state.items.splice(index, 1)[0];
    renderItems();
    updatePreview();
    updateTotals();

    showNotification(`"${removedItem.name}" removed from items`, 'warning');
}

// Update item field
function updateItem(index, field, value) {
    saveState();

    if (field === 'name') {
        state.items[index][field] = value;
    } else {
        state.items[index][field] = parseFloat(value) || 0;
    }

    // Update total display in the row
    const itemRow = elements.itemsList.children[index];
    if (itemRow) {
        const totalElement = itemRow.querySelector('.item-total');
        const item = state.items[index];
        totalElement.textContent = formatCurrency(item.quantity * item.price);
    }

    updatePreview();
    updateTotals();
}

// Calculate subtotal
function calculateSubtotal() {
    return state.items.reduce((sum, item) => {
        return sum + (item.quantity * item.price);
    }, 0);
}

// Calculate tax amount
function calculateTax(subtotal) {
    return (subtotal * state.taxRate) / 100;
}

// Calculate grand total
function calculateTotal() {
    const subtotal = calculateSubtotal();
    const tax = calculateTax(subtotal);
    return subtotal + tax;
}

// Format currency with commas
function formatCurrency(amount) {
    const formatter = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    return `${state.currency}${formatter.format(amount)}`;
}

// Format date for display
function formatDate(dateTimeString) {
    const date = new Date(dateTimeString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Generate receipt ID
function generateReceiptId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = '';
    for (let i = 0; i < 8; i++) {
        id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `REC-${id}`;
}

// Update receipt preview
function updatePreview() {
    const subtotal = calculateSubtotal();
    const tax = calculateTax(subtotal);
    const total = calculateTotal();
    const receiptId = generateReceiptId();

    // Update template class
    elements.receiptPreview.className = `receipt ${state.template}-template`;

    // Generate receipt HTML
    let receiptHTML = `
        <div class="receipt-header">
            ${state.logo ? `<img src="${state.logo}" class="receipt-logo" alt="Business Logo">` : ''}
            <h2 class="receipt-title">${state.sellerName || 'Business Name'}</h2>
            <div class="receipt-subtitle">OFFICIAL RECEIPT</div>
        </div>

        <div class="receipt-meta">
            <div>
                <strong>Date:</strong> ${formatDate(state.dateTime)}<br>
                <strong>Receipt ID:</strong> ${receiptId}
            </div>
            <div>
                <strong>Customer:</strong><br>
                ${state.buyerName || 'Customer Name'}
            </div>
        </div>

        <div class="receipt-items">
            ${state.items.map(item => `
                <div class="receipt-item">
                    <div class="item-details">
                        <div class="item-name">${item.name}</div>
                        <div class="item-meta">${item.quantity} × ${formatCurrency(item.price)}</div>
                    </div>
                    <div class="item-price">${formatCurrency(item.quantity * item.price)}</div>
                </div>
            `).join('')}
        </div>

        <div class="receipt-totals">
            <div class="total-row">
                <span>Subtotal:</span>
                <span>${formatCurrency(subtotal)}</span>
            </div>
            ${state.taxRate > 0 ? `
                <div class="total-row">
                    <span>Tax (${state.taxRate}%):</span>
                    <span>${formatCurrency(tax)}</span>
                </div>
            ` : ''}
            <div class="total-row grand-total">
                <span>TOTAL:</span>
                <span>${formatCurrency(total)}</span>
            </div>
        </div>
    `;

    // Add notes if any
    if (state.notes) {
        receiptHTML += `
            <div class="receipt-notes">
                <strong>Notes:</strong> ${state.notes}
            </div>
        `;
    }

    // Add QR code if enabled
    if (state.showQR) {
        receiptHTML += `
            <div class="receipt-qr">
                <canvas id="qr-canvas"></canvas>
                <div style="font-size: 0.8rem; margin-top: 5px; color: #666;">
                    Scan to verify receipt
                </div>
            </div>
        `;
    }

    receiptHTML += `
        <div class="receipt-footer" style="margin-top: 20px; padding-top: 15px; border-top: 1px dashed #ccc; text-align: center; font-size: 0.8rem; color: #888;">
            <div>Generated with Pelumi's Receipt Generator</div>
            <div style="margin-top: 5px;">Thank you for your business!</div>
        </div>
    `;

    elements.receiptPreview.innerHTML = receiptHTML;

    // Generate QR code if enabled and library is available
    if (state.showQR && typeof QRCode !== 'undefined') {
        generateQRCode(receiptId);
    } else if (state.showQR) {
        // If QRCode library is not available, show a message
        const qrDiv = elements.receiptPreview.querySelector('.receipt-qr');
        if (qrDiv) {
            qrDiv.innerHTML = '<div style="text-align: center; padding: 20px;">QR Code functionality requires internet connection</div>';
        }
    }
}

// Generate QR Code - Safe version
function generateQRCode(receiptId) {
    try {
        const canvas = document.getElementById('qr-canvas');
        if (canvas && typeof QRCode !== 'undefined') {
            QRCode.toCanvas(canvas, receiptId, {
                width: 120,
                margin: 1,
                color: {
                    dark: '#000000',
                    light: '#FFFFFF'
                }
            });
        }
    } catch (error) {
        console.warn('QR Code generation failed:', error);
        const qrDiv = elements.receiptPreview.querySelector('.receipt-qr');
        if (qrDiv) {
            qrDiv.innerHTML = '<div style="text-align: center; padding: 20px;">QR: ' + receiptId + '</div>';
        }
    }
}

// Update totals display
function updateTotals() {
    const subtotal = calculateSubtotal();
    const tax = calculateTax(subtotal);
    const total = calculateTotal();

    elements.subtotalDisplay.textContent = formatCurrency(subtotal);
    elements.taxDisplay.textContent = formatCurrency(tax);
    elements.taxPercent.textContent = state.taxRate;
    elements.totalDisplay.textContent = formatCurrency(total);
}

// Reset all fields
function resetAll() {
    if (confirm('Are you sure you want to reset all fields? This cannot be undone.')) {
        saveState();

        // Reset state
        state.items = [{ id: Date.now(), name: "Sample Item", quantity: 1, price: 0 }];
        state.sellerName = "";
        state.buyerName = "";
        state.notes = "";
        state.dateTime = new Date().toISOString().slice(0, 16);
        state.taxRate = 0;
        state.showQR = false;
        state.logo = null;

        // Update form
        updateFormFromState();
        renderItems();
        updatePreview();
        updateTotals();

        // Reset logo info
        elements.logoInfo.textContent = "No logo selected";
        elements.logoUpload.value = "";

        showNotification('All fields have been reset!', 'info');
    }
}

// Download as PNG
async function downloadPNG() {
    try {
        showNotification('Generating PNG...', 'info');

        const canvas = await html2canvas(elements.receiptPreview, {
            scale: 2,
            backgroundColor: null,
            logging: false,
            useCORS: true
        });

        const link = document.createElement('a');
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-');
        link.download = `receipt-${timestamp}.png`;
        link.href = canvas.toDataURL('image/png', 1.0);
        link.click();

        showNotification('PNG downloaded successfully!', 'success');
    } catch (error) {
        console.error('Error generating PNG:', error);
        showNotification('Error generating PNG. Please try again.', 'error');
    }
}

// Download as PDF
async function downloadPDF() {
    try {
        showNotification('Generating PDF...', 'info');
        const { jsPDF } = window.jspdf;

        const canvas = await html2canvas(elements.receiptPreview, {
            scale: 2,
            useCORS: true
        });
        const imgData = canvas.toDataURL('image/png');

        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a5'
        });

        const pageWidth = pdf.internal.pageSize.getWidth();
        const imgWidth = pageWidth - 20;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);

        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-');
        pdf.save(`receipt-${timestamp}.pdf`);

        showNotification('PDF downloaded successfully!', 'success');
    } catch (error) {
        console.error('Error generating PDF:', error);
        showNotification('Error generating PDF. Please try again.', 'error');
    }
}

// Share on WhatsApp
function shareOnWhatsApp() {
    const subtotal = calculateSubtotal();
    const tax = calculateTax(subtotal);
    const total = calculateTotal();

    const receiptText = `
*RECEIPT FROM ${state.sellerName || 'Business'}*
📅 Date: ${formatDate(state.dateTime)}
👤 Customer: ${state.buyerName || 'Customer'}

${state.items.map(item => `• ${item.quantity}x ${item.name} - ${formatCurrency(item.quantity * item.price)}`).join('\n')}

${state.taxRate > 0 ? `📊 Tax (${state.taxRate}%): ${formatCurrency(tax)}` : ''}

💰 *TOTAL: ${formatCurrency(total)}*

${state.notes ? `💬 ${state.notes}` : ''}

_Generated with Pelumi's Receipt Generator_
    `.trim();

    const encodedText = encodeURIComponent(receiptText);
    const whatsappUrl = `https://wa.me/?text=${encodedText}`;

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    showNotification('Opening WhatsApp...', 'info');
}

// Copy receipt text to clipboard
async function copyReceiptText() {
    const subtotal = calculateSubtotal();
    const tax = calculateTax(subtotal);
    const total = calculateTotal();

    const receiptText = `
RECEIPT FROM ${state.sellerName || 'Business'}
Date: ${formatDate(state.dateTime)}
Customer: ${state.buyerName || 'Customer'}

${state.items.map(item => `- ${item.quantity}x ${item.name}: ${formatCurrency(item.quantity * item.price)}`).join('\n')}

${state.taxRate > 0 ? `Tax (${state.taxRate}%): ${formatCurrency(tax)}` : ''}
TOTAL: ${formatCurrency(total)}

${state.notes ? `Notes: ${state.notes}` : ''}

Generated with Pelumi's Receipt Generator
    `.trim();

    try {
        await navigator.clipboard.writeText(receiptText);
        showNotification('Receipt text copied to clipboard!', 'success');
    } catch (error) {
        console.error('Copy failed:', error);

        // Fallback method
        const textArea = document.createElement('textarea');
        textArea.value = receiptText;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);

        showNotification('Receipt text copied to clipboard!', 'success');
    }
}

// Change template
function changeTemplate(template) {
    state.template = template;
    updatePreview();
}

// Change currency
function changeCurrency(currency) {
    state.currency = currency;
    renderItems();
    updatePreview();
    updateTotals();
}

// Update tax rate
function updateTaxRate(rate) {
    state.taxRate = parseFloat(rate) || 0;
    updatePreview();
    updateTotals();
}

// Toggle QR code
function toggleQRCode(show) {
    state.showQR = show;
    updatePreview();
}

// Handle logo upload
function handleLogoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.match('image/jpeg') && !file.type.match('image/png')) {
        showNotification('Please upload a JPG or PNG image only.', 'error');
        return;
    }

    if (file.size > 2 * 1024 * 1024) { // 2MB limit
        showNotification('Image size should be less than 2MB.', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        state.logo = e.target.result;
        elements.logoInfo.textContent = `${file.name} (${(file.size / 1024).toFixed(1)}KB)`;
        updatePreview();
        showNotification('Logo uploaded successfully!', 'success');
    };
    reader.readAsDataURL(file);
}

// Toggle theme
function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    updateThemeToggle();

    // Save preference
    const isDark = document.body.classList.contains('dark-theme');
    localStorage.setItem('receipt-theme', isDark ? 'dark' : 'light');

    showNotification(`Switched to ${isDark ? 'Dark' : 'Light'} theme`, 'info');
}

// Update theme toggle button
function updateThemeToggle() {
    const icon = elements.themeToggle.querySelector('i');
    const text = elements.themeToggle.querySelector('span');

    if (document.body.classList.contains('dark-theme')) {
        icon.className = 'fas fa-sun';
        text.textContent = 'Light Mode';
    } else {
        icon.className = 'fas fa-moon';
        text.textContent = 'Dark Mode';
    }
}

// Show notification
function showNotification(message, type = 'info') {
    const container = document.getElementById('notification-container');

    // Remove existing notification
    const existingNotification = container.querySelector('.notification');
    if (existingNotification) {
        existingNotification.style.animation = 'slideOut 0.3s ease-in forwards';
        setTimeout(() => existingNotification.remove(), 300);
    }

    // Create new notification
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'error' ? 'fa-exclamation-circle' :
                         type === 'warning' ? 'fa-exclamation-triangle' :
                         type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;

    container.appendChild(notification);

    // Auto-remove after 4 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOut 0.3s ease-in forwards';
            setTimeout(() => notification.remove(), 300);
        }
    }, 4000);
}

// Set up event listeners
function setupEventListeners() {
    // Form inputs
    elements.sellerName.addEventListener('input', (e) => {
        saveState();
        state.sellerName = e.target.value;
        updatePreview();
    });

    elements.buyerName.addEventListener('input', (e) => {
        saveState();
        state.buyerName = e.target.value;
        updatePreview();
    });

    elements.dateTime.addEventListener('change', (e) => {
        saveState();
        state.dateTime = e.target.value;
        updatePreview();
    });

    elements.notes.addEventListener('input', (e) => {
        saveState();
        state.notes = e.target.value;
        updatePreview();
    });

    // Items list delegation
    elements.itemsList.addEventListener('input', (e) => {
        if (e.target.classList.contains('item-name') ||
            e.target.classList.contains('item-quantity') ||
            e.target.classList.contains('item-price')) {
            const index = parseInt(e.target.dataset.index);
            const field = e.target.dataset.field;
            const value = e.target.value;

            updateItem(index, field, value);
        }
    });

    elements.itemsList.addEventListener('click', (e) => {
        if (e.target.closest('.remove-item')) {
            const button = e.target.closest('.remove-item');
            const index = parseInt(button.dataset.index);
            removeItem(index);
        }
    });

    // Action buttons
    elements.addItemBtn.addEventListener('click', addItem);
    elements.undoBtn.addEventListener('click', undo);
    elements.resetBtn.addEventListener('click', resetAll);
    elements.downloadPngBtn.addEventListener('click', downloadPNG);
    elements.downloadPdfBtn.addEventListener('click', downloadPDF);
    elements.shareBtn.addEventListener('click', shareOnWhatsApp);
    elements.copyTextBtn.addEventListener('click', copyReceiptText);

    // Template and currency selectors
    elements.templateSelect.addEventListener('change', (e) => {
        changeTemplate(e.target.value);
    });

    elements.currencySelect.addEventListener('change', (e) => {
        changeCurrency(e.target.value);
    });

    // Tax rate
    elements.taxRate.addEventListener('input', (e) => {
        updateTaxRate(e.target.value);
    });

    // QR code toggle
    elements.qrToggle.addEventListener('change', (e) => {
        toggleQRCode(e.target.checked);
    });

    // Logo upload
    elements.logoUpload.addEventListener('change', handleLogoUpload);

    // Theme toggle
    elements.themeToggle.addEventListener('click', toggleTheme);
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', initApp);