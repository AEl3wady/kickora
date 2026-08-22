import { supabase } from '../data/supabase.js';

const tableBody = document.getElementById('productsTable');
let allProducts = []; 

//Toast 
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// Stats card
function updateStats(products) {
  const totalProducts = products.length;
  const totalRevenue = products.reduce((sum, p) => sum + (p.price || 0), 0);
  const totalOrders = Math.floor(totalRevenue / 50); 
  
  document.getElementById('statProducts').textContent = totalProducts;
  const showingText =document.getElementById('showingText');
  showingText.textContent=`Total product is ${totalProducts}`;
//   document.getElementById('statRevenue').textContent = '$' + totalRevenue.toLocaleString();
//   document.getElementById('statOrders').textContent = totalOrders.toLocaleString();
//   document.getElementById('showingText').textContent = `Showing ${totalProducts} products`;
}



//Image Preview 
function initImagePreview() {
  const fileInput = document.getElementById('productImageFile');
  const preview = document.getElementById('previewImg');
  const uploadText = document.querySelector('.upload-text');
  
  if (!fileInput || !preview) return;

  document.querySelector('.upload-preview').addEventListener('click', () => fileInput.click());
  
  fileInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
      preview.src = event.target.result;
      preview.style.display = 'block';
      if (uploadText) uploadText.style.display = 'none';
    };
    reader.readAsDataURL(file);
  });
}

// Load Products 
async function loadProducts() {
  tableBody.innerHTML = `
    <tr>
      <td colspan="6">
        <div class="spinner-container">
          <div class="spinner"></div>
        </div>
      </td>
    </tr>
  `;

  const { data: products, error } = await supabase
    .from('products')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    showToast('Error loading products!', 'error');
    tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px;">Failed to load products</td></tr>`;
    return;
  }

  allProducts = products;
  updateStats(products);
  renderTable(products);
}

// Render Table 
function renderTable(products) {
  if (products.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:40px;">No products found</td></tr>`;
    return;
  }

  tableBody.innerHTML = products.map(product => {

    let statusClass = 'status-active';
    let statusText = 'Active';
    
    if (product.old_price && product.price < product.old_price) {
      statusClass = 'status-low';
      statusText = 'On Sale';
    }

    return `
    <tr>
      <td>
        <div class="product-cell">
          <img src="${product.image}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/50?text=No+Image'">
          <div class="product-info">
            <span class="product-name">${product.name}</span>
            ${product.is_new ? '<span class="product-badge badge-new">New</span>' : ''}
          </div>
        </div>
      </td>
      <td>${product.category}</td>
      <td>$${product.price}</td>
      <td>--</td>
      <td><span class="status-badge ${statusClass}">${statusText}</span></td>
      <td>
        <div class="actions-cell">
          <button class="btn btn-edit" onclick="editProduct(${product.id})">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="btn btn-delete" onclick="deleteProduct(${product.id})">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `}).join('');
}

// Search 
window.searchProducts = function() {
  const query = document.getElementById('searchInput').value.toLowerCase();
  const filtered = allProducts.filter(p => 
    p.name.toLowerCase().includes(query) || 
    p.category.toLowerCase().includes(query)
  );
  renderTable(filtered);
  document.getElementById('showingText').textContent = `Showing ${filtered.length} of ${allProducts.length} products`;
};

// Delete 
let deleteId = null;

window.deleteProduct = function(id) {
  deleteId = id;
  document.getElementById('deleteModal').classList.add('active');
};

window.closeDeleteModal = function() {
  document.getElementById('deleteModal').classList.remove('active');
  deleteId = null;
};

window.confirmDelete = async function() {
  if (!deleteId) return;
  
  const { error } = await supabase.from('products').delete().eq('id', deleteId);
  closeDeleteModal();

  if (error) {
    showToast('Error deleting product!', 'error');
    return;
  }

  showToast('Product deleted!', 'success');
  loadProducts();
};

// Modal 
window.openModal = function() {
  document.getElementById('modalTitle').textContent = 'Add Product';
  document.getElementById('productId').value = '';
  
  ['productName','productCategory','productPrice','productOldPrice','productReviews','productImageFile','productImageUrl'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  
  const preview = document.getElementById('previewImg');
  if (preview) {
    preview.style.display = 'none';
    preview.src = '';
  }
  
  const uploadText = document.querySelector('.upload-text');
  if (uploadText) uploadText.style.display = 'flex';
  
  document.getElementById('productBestseller').value = 'false';
  document.getElementById('productIsNew').value = 'true';
  document.getElementById('productIsSale').value = 'false';
  document.getElementById('productModal').classList.add('active');
};

window.closeModal = function() {
  document.getElementById('productModal').classList.remove('active');
};

// Save 
window.saveProduct = async function() {
  const id = parseInt(document.getElementById('productId').value) || null;
  const name = document.getElementById('productName').value.trim();
  const category = document.getElementById('productCategory').value.trim();
  const price = parseInt(document.getElementById('productPrice').value);
  const oldPrice = document.getElementById('productOldPrice').value;
  const reviews = parseInt(document.getElementById('productReviews').value) || 0;
  const bestseller = document.getElementById('productBestseller').value === 'true';
  const is_new = document.getElementById('productIsNew').value === 'true';
  const is_sale = document.getElementById('productIsSale').value === 'true';

  if (!name || !category || !price) {
    showToast('Please fill required fields!', 'error');
    return;
  }

  const file = document.getElementById('productImageFile').files[0];
  let image = document.getElementById('productImageUrl').value;

  if (file) {
    const fileName = `${Date.now()}_${file.name}`;
    const { error: uploadError } = await supabase.storage.from('products').upload(fileName, file);
    if (uploadError) {
      showToast('Upload failed!', 'error');
      return;
    }
    const { data: urlData } = supabase.storage.from('products').getPublicUrl(fileName);
    image = urlData.publicUrl;
  }

  if (!image) {
    showToast('Please upload an image!', 'error');
    return;
  }

  const productData = { name, category, price, old_price: oldPrice ? parseInt(oldPrice) : null, image, reviews, bestseller, is_new, is_sale };

  let error;
  if (id) {
    ({ error } = await supabase.from('products').update(productData).eq('id', id));
  } else {
    ({ error } = await supabase.from('products').insert([productData]));
  }

  if (error) {
    showToast('Error: ' + error.message, 'error');
    return;
  }

  showToast(id ? 'Updated!' : 'Added!', 'success');
  closeModal();
  loadProducts();
};

// Edit 
window.editProduct = async function(id) {
  const { data: product, error } = await supabase.from('products').select('*').eq('id', id).single();
  if (error) {
    showToast('Error fetching product!', 'error');
    return;
  }

  document.getElementById('modalTitle').textContent = 'Edit Product';
  document.getElementById('productId').value = product.id;
  document.getElementById('productName').value = product.name;
  document.getElementById('productCategory').value = product.category;
  document.getElementById('productPrice').value = product.price;
  document.getElementById('productOldPrice').value = product.old_price || '';
  document.getElementById('productImageUrl').value = product.image;
  document.getElementById('productReviews').value = product.reviews || 0;
  document.getElementById('productBestseller').value = product.bestseller ? 'true' : 'false';
  document.getElementById('productIsNew').value = product.is_new ? 'true' : 'false';
  document.getElementById('productIsSale').value = product.is_sale ? 'true' : 'false';
  
  const preview = document.getElementById('previewImg');
  if (preview) {
    preview.src = product.image;
    preview.style.display = 'block';
  }
  
  const uploadText = document.querySelector('.upload-text');
  if (uploadText) uploadText.style.display = 'none';
  
  document.getElementById('productImageFile').value = '';
  document.getElementById('productModal').classList.add('active');
};

// Init
document.addEventListener('DOMContentLoaded', function() {
  initImagePreview();
  loadProducts();
});