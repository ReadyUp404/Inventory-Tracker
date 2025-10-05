document.addEventListener('DOMContentLoaded', () => {
  let inventory = JSON.parse(localStorage.getItem('inventory')) || [];
  let editingIndex = null;
  let lastDeleted = null;
  let rowPendingDelete = null;
  let mode = 'add';

  const skuInput = document.getElementById('sku');
  const descriptionInput = document.getElementById('description');
  const purchaseDateInput = document.getElementById('purchaseDate');
  const purchasePriceInput = document.getElementById('purchasePrice');
  const soldDateInput = document.getElementById('soldDate');
  const soldPriceInput = document.getElementById('soldPrice');

  const saveItemBtn = document.getElementById('saveItemBtn');
  const cancelAddBtn = document.getElementById('cancelAddBtn');
  const switchToEditBtn = document.getElementById('switchToEditBtn');

  const saveChangesBtn = document.getElementById('saveChangesBtn');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const addNewItemBtn = document.getElementById('addNewItemBtn');

  const addModeButtons = document.getElementById('addModeButtons');
  const editModeButtons = document.getElementById('editModeButtons');

  const modeIndicator = document.getElementById('modeIndicator');
  const skuError = document.getElementById('skuError');
  const undoHeaderBtn = document.getElementById('undoHeaderBtn');
  const tableBody = document.querySelector('#inventoryTable tbody');

  const deleteModal = document.getElementById('deleteModal');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
  const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');

  const sidebarInputs = [skuInput, descriptionInput, purchaseDateInput, purchasePriceInput, soldDateInput, soldPriceInput];

  const saveInventory = () => localStorage.setItem('inventory', JSON.stringify(inventory));
  const formatDollar = (value) => {
    const num = parseFloat(value);
    return isNaN(num) ? "" : "$" + num.toFixed(2);
  };

  // ---------------- Mode Display ----------------
  const updateModeDisplay = () => {
    if(mode === 'add'){
      modeIndicator.textContent = "***ADD MODE***";
      modeIndicator.className = 'add';
      addModeButtons.style.display = 'flex';
      editModeButtons.style.display = 'none';
    } else {
      modeIndicator.textContent = "***EDIT MODE***";
      modeIndicator.className = 'edit';
      addModeButtons.style.display = 'none';
      editModeButtons.style.display = 'flex';
    }
  };

  const clearSidebar = () => {
    sidebarInputs.forEach(input => input.value = '');
    skuError.style.display = 'none';
    editingIndex = null;
    skuInput.focus();
    updateModeDisplay();
    clearTableFilter();
  };

  // ---------------- Render Table ----------------
  const renderTable = () => {
    tableBody.innerHTML = '';
    inventory.sort((a, b) => parseInt(a.sku) - parseInt(b.sku));
    inventory.forEach((item, index) => {
      const row = document.createElement('tr');
      row.dataset.index = index;

      ['sku', 'description', 'purchaseDate', 'purchasePrice', 'soldDate', 'soldPrice'].forEach(key => {
        const cell = document.createElement('td');
        if(key === 'purchasePrice') cell.textContent = formatDollar(item.purchasePrice);
        else if(key === 'soldPrice'){
          if(item.soldPrice) cell.textContent = formatDollar(item.soldPrice);
          else {
            const btn = document.createElement('button');
            btn.textContent = 'Available';
            btn.disabled = true;
            btn.style.backgroundColor = "#00FF00";
            btn.style.color = "#000";
            cell.appendChild(btn);
          }
        } else cell.textContent = item[key];

        row.appendChild(cell);
      });

      const delCell = document.createElement('td');
      const delBtn = document.createElement('button');
      delBtn.textContent = 'Delete Row';
      delBtn.style.backgroundColor = 'red';
      delBtn.style.color = 'white';
      delBtn.onclick = e => {
        e.stopPropagation();
        if(rowPendingDelete !== row){ rowPendingDelete = row; delBtn.textContent = "Are you sure?"; }
        else deleteModal.style.display = 'flex';
      };
      delCell.appendChild(delBtn);
      row.appendChild(delCell);

      row.onclick = () => populateSidebarForEdit(index);

      tableBody.appendChild(row);
    });
  };

  // ---------------- Populate Edit ----------------
  const populateSidebarForEdit = (index) => {
    const item = inventory[index];
    sidebarInputs.forEach(input => { if(item[input.id] !== undefined) input.value = item[input.id]; });
    editingIndex = index;
    mode = 'edit';
    skuError.style.display = 'none';
    updateModeDisplay();
    skuInput.focus();
    filterTableForEdit(index);
  };

  // ---------------- Add / Edit ----------------
  const addOrEditItem = () => {
    const sku = skuInput.value.trim();
    const description = descriptionInput.value.trim();
    const purchaseDate = purchaseDateInput.value.trim();
    const purchasePrice = purchasePriceInput.value.trim();
    const soldDate = soldDateInput.value.trim();
    const soldPrice = soldPriceInput.value.trim();

    if(!sku){ skuError.textContent = "Error: SKU# required"; skuError.style.display='block'; skuInput.focus(); return; }
    if(!description){ skuError.textContent = "Error: Description required"; skuError.style.display='block'; descriptionInput.focus(); return; }

    if(mode === 'add' && inventory.some(item => item.sku === sku)){
      skuError.textContent = "Warning: SKU exists. Switch to Edit Mode to update.";
      skuError.style.display='block';
      skuInput.focus();
      return;
    }

    const newItem = { sku, description, purchaseDate, purchasePrice, soldDate, soldPrice };
    if(mode === 'edit' && editingIndex !== null) inventory[editingIndex] = newItem;
    else if(mode === 'add') inventory.push(newItem);

    saveInventory();
    renderTable();

    if(mode === 'add') clearSidebar();
    else { sidebarInputs.forEach(i => i.value=''); editingIndex = null; skuInput.focus(); clearTableFilter(); }
  };

  // ---------------- Undo / Delete ----------------
  const undoLastDelete = () => { if(lastDeleted){ inventory.splice(lastDeleted.index, 0, lastDeleted.item); saveInventory(); renderTable(); lastDeleted = null; } };
  const confirmDelete = () => {
    if(rowPendingDelete){
      const index = parseInt(rowPendingDelete.dataset.index);
      lastDeleted = { item: inventory[index], index };
      inventory.splice(index, 1);
      saveInventory();
      renderTable();
      rowPendingDelete = null;
      deleteModal.style.display='none';
    }
  };
  const cancelDelete = () => { rowPendingDelete=null; renderTable(); deleteModal.style.display='none'; };

  // ---------------- SKU Auto-fill in Edit Mode ----------------
  skuInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && mode === 'edit') {
      e.preventDefault();
      const enteredSKU = skuInput.value.trim();
      if (!enteredSKU) return;

      const foundIndex = inventory.findIndex(item => item.sku === enteredSKU);
      if (foundIndex !== -1) {
        populateSidebarForEdit(foundIndex);
        skuError.style.display = 'none';
      } else {
        skuError.textContent = "SKU not found.";
        skuError.style.display = 'block';
        clearTableFilter();
      }
    }
  });

  // ---------------- Show only the row being edited ----------------
  const filterTableForEdit = (index) => {
    const rows = tableBody.querySelectorAll('tr');
    rows.forEach((row, i) => {
      row.style.display = (i === index) ? '' : 'none';
    });
  };

  // ---------------- Reset table to show all rows ----------------
  const clearTableFilter = () => {
    const rows = tableBody.querySelectorAll('tr');
    rows.forEach(row => row.style.display = '');
  };

  // ---------------- Event Listeners ----------------
  saveItemBtn.addEventListener('click', addOrEditItem);
  saveChangesBtn.addEventListener('click', addOrEditItem);

  cancelAddBtn.addEventListener('click', clearSidebar);
  cancelEditBtn.addEventListener('click', () => {
    if(editingIndex !== null){
      const item = inventory[editingIndex];
      sidebarInputs.forEach(i => { if(item[i.id] !== undefined) i.value = item[i.id]; });
      skuError.style.display='none';
      mode='edit';
      updateModeDisplay();
      filterTableForEdit(editingIndex);
    } else {
      clearSidebar();
    }
  });

  addNewItemBtn.addEventListener('click', () => { mode='add'; editingIndex=null; clearSidebar(); });
  switchToEditBtn.addEventListener('click', () => { mode='edit'; editingIndex=null; clearSidebar(); });

  undoHeaderBtn.addEventListener('click', undoLastDelete);
  confirmDeleteBtn.addEventListener('click', confirmDelete);
  cancelDeleteBtn.addEventListener('click', cancelDelete);

  sidebarInputs.forEach((input, i) => {
    input.addEventListener('keydown', e => {
      if(e.key === 'Enter' && !(input===descriptionInput && !e.shiftKey)){
        e.preventDefault();
        if(i < sidebarInputs.length-1) sidebarInputs[i+1].focus();
        else addOrEditItem();
      }
    });
  });

  renderTable();
  updateModeDisplay();
});

// ---------------- Electron CSV Export ----------------
const { ipcRenderer } = require('electron');
const fs = require('fs');

const exportInventory = (filePath) => {
  const inventory = JSON.parse(localStorage.getItem('inventory')) || [];
  let csv = 'SKU,Description,Purchase Date,Purchase Price,Sold Date,Sold Price\n';
  inventory.forEach(item => {
    csv += `"${item.sku}","${item.description}","${item.purchaseDate}","${item.purchasePrice}","${item.soldDate}","${item.soldPrice}"\n`;
  });

  fs.writeFileSync(filePath, csv, 'utf-8');
  alert("Inventory exported successfully!");
};

ipcRenderer.on('export-csv', (event, filePath) => {
  exportInventory(filePath);
});
