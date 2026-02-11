let payrollRecords = [];
let editingIndex = -1;   



const form           = document.getElementById('payrollForm');
const empNameInput   = document.getElementById('empName');
const hoursInput     = document.getElementById('hours');
const rateInput      = document.getElementById('rate');
const taxInput       = document.getElementById('tax');
const otherDedInput  = document.getElementById('otherDed');

const msgDiv         = document.getElementById('msg');
const tbody          = document.getElementById('payrollTbody');

const sumEmployees   = document.getElementById('sumEmployees');
const sumGross       = document.getElementById('sumGross');
const sumDed         = document.getElementById('sumDed');
const sumNet         = document.getElementById('sumNet');

const submitBtn      = document.getElementById('submitBtn');
const resetBtn       = document.getElementById('resetBtn');
const clearAllBtn    = document.getElementById('clearAllBtn');



function formatCurrency(amount) {
    return '₱' + Number(amount).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function calculatePayroll(hours, rate, taxPercent, otherDed) {
    const gross = hours * rate;
    const taxAmount = gross * (taxPercent / 100);
    const totalDed = taxAmount + otherDed;
    const net = gross - totalDed;
    return { gross, taxAmount, totalDed, net };
}

function saveToLocalStorage() {
    localStorage.setItem('payrollRecords', JSON.stringify(payrollRecords));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('payrollRecords');
    if (saved) {
        payrollRecords = JSON.parse(saved);
        renderTable();
        updateSummary();
    }
}

function updateSummary() {
    let totalGross = 0, totalDed = 0, totalNet = 0;
    payrollRecords.forEach(r => {
        totalGross += r.gross;
        totalDed += r.totalDed;
        totalNet += r.net;
    });

    sumEmployees.textContent = payrollRecords.length;
    sumGross.textContent     = formatCurrency(totalGross);
    sumDed.textContent       = formatCurrency(totalDed);
    sumNet.textContent       = formatCurrency(totalNet);
}

function renderTable() {
    tbody.innerHTML = '';

    payrollRecords.forEach((rec, i) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${i + 1}</td>
            <td>${rec.name}</td>
            <td>${rec.hours.toFixed(2)}</td>
            <td>${formatCurrency(rec.rate)}</td>
            <td>${formatCurrency(rec.gross)}</td>
            <td>${formatCurrency(rec.taxAmount)} <small>(${rec.taxPercent.toFixed(2)}%)</small></td>
            <td>${formatCurrency(rec.otherDed)}</td>
            <td class="highlight">${formatCurrency(rec.net)}</td>
            <td>
                <button class="edit-btn secondary" data-index="${i}">Edit</button>
                <button class="delete-btn secondary danger" data-index="${i}">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });

    // Edit buttons
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.index);
            editRecord(idx);
        });
    });

    // Delete buttons
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.index);
            if (confirm(`Delete ${payrollRecords[idx].name}'s record?`)) {
                payrollRecords.splice(idx, 1);
                if (editingIndex === idx) cancelEdit();
                saveToLocalStorage();
                renderTable();
                updateSummary();
                showMessage('Record deleted.', 'ok');
            }
        });
    });
}

function editRecord(index) {
    const rec = payrollRecords[index];
    editingIndex = index;

    empNameInput.value   = rec.name;
    hoursInput.value     = rec.hours;
    rateInput.value      = rec.rate;
    taxInput.value       = rec.taxPercent;
    otherDedInput.value  = rec.otherDed;

    submitBtn.textContent = 'Update Payroll';
    submitBtn.classList.add('update-mode');   // optional: style differently
    resetBtn.textContent  = 'Cancel';

    empNameInput.focus();
    showMessage(`Editing record for ${rec.name}...`, 'info');
}

function cancelEdit() {
    editingIndex = -1;
    submitBtn.textContent = 'Add to Payroll';
    submitBtn.classList.remove('update-mode');
    resetBtn.textContent  = 'Clear';
    clearForm();
    showMessage('Edit cancelled.', 'info');
}

function showMessage(text, type = 'info') {
    msgDiv.textContent = text;
    msgDiv.style.color = type === 'error' ? 'var(--danger)' :
                         type === 'ok'    ? 'var(--ok)' :
                                            'var(--muted)';

    setTimeout(() => { msgDiv.textContent = ''; }, 3800);
}

function clearForm() {
    form.reset();
    taxInput.value = 10;
    otherDedInput.value = 0;
    empNameInput.focus();
}

function exportCSV() {
    if (!payrollRecords.length) {
        showMessage('No records to export.', 'error');
        return;
    }

    const headers = ['#','Name','Hours','Rate','Gross','Tax Amount','Tax %','Other Ded','Net'];
    const rows = payrollRecords.map((r, i) => [
        i+1,
        `"${r.name.replace(/"/g,'""')}"`,
        r.hours.toFixed(2),
        r.rate.toFixed(2),
        r.gross.toFixed(2),
        r.taxAmount.toFixed(2),
        r.taxPercent.toFixed(2),
        r.otherDed.toFixed(2),
        r.net.toFixed(2)
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'payroll_export.csv';
    link.click();
    URL.revokeObjectURL(url);

    showMessage('CSV exported successfully!', 'ok');
}


// ────────────────────────────────────────────────
//  Event Listeners
// ────────────────────────────────────────────────
form.addEventListener('submit', e => {
    e.preventDefault();

    const name       = empNameInput.value.trim();
    const hours      = Number(hoursInput.value);
    const rate       = Number(rateInput.value);
    const taxPercent = Number(taxInput.value);
    const otherDed   = Number(otherDedInput.value);

    // Validation
    if (!name) return showMessage('Employee name is required.', 'error');
    if (hours <= 0 || isNaN(hours)) return showMessage('Hours must be > 0.', 'error');
    if (rate <= 0 || isNaN(rate)) return showMessage('Rate must be > 0.', 'error');
    if (taxPercent < 0 || isNaN(taxPercent)) return showMessage('Tax % cannot be negative.', 'error');
    if (otherDed < 0 || isNaN(otherDed)) return showMessage('Deductions cannot be negative.', 'error');

    const calc = calculatePayroll(hours, rate, taxPercent, otherDed);

    const record = {
        name,
        hours,
        rate,
        gross: calc.gross,
        taxPercent,
        taxAmount: calc.taxAmount,
        otherDed,
        totalDed: calc.totalDed,
        net: calc.net
    };

    if (editingIndex >= 0) {
        // Update
        payrollRecords[editingIndex] = record;
        showMessage(`Updated record for ${name}.`, 'ok');
        cancelEdit();
    } else {
        // Add new
        payrollRecords.push(record);
        showMessage(`Added ${name} to payroll.`, 'ok');
    }

    saveToLocalStorage();
    renderTable();
    updateSummary();
    clearForm();
});

resetBtn.addEventListener('click', () => {
    if (editingIndex >= 0) {
        cancelEdit();
    } else {
        clearForm();
        showMessage('Form cleared.', 'info');
    }
});

clearAllBtn.addEventListener('click', () => {
    if (!payrollRecords.length) return;
    if (confirm('Delete ALL payroll records? This cannot be undone.')) {
        payrollRecords = [];
        saveToLocalStorage();
        renderTable();
        updateSummary();
        showMessage('All records cleared.', 'ok');
    }
});

// Add Export button listener (you need to add the button in HTML)
document.getElementById('exportBtn')?.addEventListener('click', exportCSV);


// ────────────────────────────────────────────────
//  Initialization
// ────────────────────────────────────────────────
loadFromLocalStorage();
clearForm();
updateSummary();

// Optional: show hint on first load
if (!payrollRecords.length) {
    showMessage('Tip: data is saved in localStorage — survives refresh!', 'info');
}