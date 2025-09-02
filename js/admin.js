document.addEventListener('DOMContentLoaded', () => {
    // بيانات المدير
    const ADMIN_CREDENTIALS = {
        username: "admin",
        password: "password123"
    };

    // عناصر DOM
    const adminLoginContainer = document.querySelector('.admin-login-form-container');
    const adminDashboardContainer = document.querySelector('.admin-container');
    const loginForm = document.getElementById('admin-login-form');
    const adminUsernameInput = document.getElementById('admin-username');
    const adminPasswordInput = document.getElementById('admin-password');
    const loginErrorElement = document.getElementById('login-error');
    const logoutBtn = document.getElementById('logout-btn');
    const addProductForm = document.getElementById('add-product-form');
    const adminProductList = document.getElementById('admin-product-list');
    const productImageFileInput = document.getElementById('product-image');
    const formTitle = document.getElementById('form-title');

    let isEditingProductId = null;

    // جلب المنتجات من التخزين
    function getProductsFromStorage() {
        return JSON.parse(localStorage.getItem('adminProducts')) || [];
    }

    // حفظ المنتجات
    function saveProductsToStorage(products) {
        localStorage.setItem('adminProducts', JSON.stringify(products));
    }

    // عرض منتج واحد
    function renderProductItem(product) {
        const item = document.createElement('div');
        item.className = 'admin-product-item';
        item.dataset.id = product.id;
        item.innerHTML = `
            <img src="${product.imageUrl || 'img/placeholder.jpg'}" alt="${product.name}">
            <div class="admin-product-info">
                <h4>${product.name}</h4>
                <p>${product.description || 'لا يوجد وصف'}</p>
                <p><strong>السعر:</strong> ${product.price.toFixed(2)}$</p>
            </div>
            <div class="admin-product-actions">
                <button class="edit-btn" title="تعديل"><i class="fas fa-edit"></i></button>
                <button class="delete-btn" title="حذف"><i class="fas fa-trash-alt"></i></button>
            </div>
        `;
        item.querySelector('.delete-btn').addEventListener('click', handleDeleteProduct);
        item.querySelector('.edit-btn').addEventListener('click', handleEditProduct);
        return item;
    }

    // عرض كل المنتجات
    function renderProductsList() {
        const products = getProductsFromStorage();
        adminProductList.innerHTML = '';
        if (products.length === 0) {
            adminProductList.innerHTML = '<p class="error-message">لا توجد منتجات حالياً.</p>';
            return;
        }
        products.forEach(product => {
            adminProductList.appendChild(renderProductItem(product));
        });
    }

    // التحقق من حالة الدخول
    function checkAdminLoginStatus() {
        const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
        if (!isLoggedIn && window.location.pathname.includes('admin_dashboard.html')) {
            window.location.href = 'admin_login.html';
        }
    }

    // تسجيل الدخول
    function handleAdminLogin(event) {
        event.preventDefault();
        const username = adminUsernameInput.value.trim();
        const password = adminPasswordInput.value.trim();
        if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
            localStorage.setItem('adminLoggedIn', 'true');
            window.location.href = 'admin_dashboard.html';
        } else {
            loginErrorElement.textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة!';
        }
    }

    // تسجيل الخروج
    function handleAdminLogout() {
        localStorage.removeItem('adminLoggedIn');
        window.location.href = 'admin_login.html';
    }

    // إضافة أو تعديل منتج
  function handleAddOrUpdateProduct(event) {
    event.preventDefault();
    const name = document.getElementById('product-name').value.trim();
    const description = document.getElementById('product-description').value.trim();
    const price = parseFloat(document.getElementById('product-price').value);
    const imageFile = productImageFileInput.files[0];

    let products = getProductsFromStorage();
    let imageUrl = null;

    if (isEditingProductId) {
        // تعديل منتج
        const productToEdit = products.find(p => p.id === isEditingProductId);
        if (!name || isNaN(price)) {
            alert('الرجاء إدخال اسم المنتج والسعر.');
            return;
        }
        // إذا لم يتم اختيار صورة جديدة، استخدم القديمة
        if (!imageFile) {
            imageUrl = productToEdit.imageUrl;
            updateProduct(imageUrl);
        } else {
            const reader = new FileReader();
            reader.onload = function(e) {
                imageUrl = e.target.result;
                updateProduct(imageUrl);
            };
            reader.readAsDataURL(imageFile);
        }
        function updateProduct(finalImageUrl) {
            const updatedProduct = {
                id: isEditingProductId,
                name: name,
                description: description,
                price: price,
                imageUrl: finalImageUrl
            };
            const productIndex = products.findIndex(p => p.id === isEditingProductId);
            if (productIndex > -1) {
                products[productIndex] = updatedProduct;
                saveProductsToStorage(products);
                alert('تم تحديث المنتج بنجاح!');
                resetProductForm();
                renderProductsList();
            }
        }
    } else {
        // إضافة منتج جديد
        if (!name || isNaN(price) || !imageFile) {
            alert('الرجاء إدخال اسم المنتج والسعر والصورة.');
            return;
        }
        const reader = new FileReader();
        reader.onload = function(e) {
            const newProduct = {
                id: `prod_${Date.now()}`,
                name: name,
                description: description,
                price: price,
                imageUrl: e.target.result
            };
            products.push(newProduct);
            saveProductsToStorage(products);
            alert('تم إضافة المنتج بنجاح!');
            resetProductForm();
            renderProductsList();
        };
        reader.readAsDataURL(imageFile);
    }
}

    // حذف منتج
    function handleDeleteProduct(event) {
        if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;
        const productItem = event.target.closest('.admin-product-item');
        const productId = productItem.dataset.id;
        let products = getProductsFromStorage();
        products = products.filter(p => p.id !== productId);
        saveProductsToStorage(products);
        productItem.remove();
        alert('تم حذف المنتج.');
    }

    // تعديل منتج
    function handleEditProduct(event) {
        const productItem = event.target.closest('.admin-product-item');
        const productId = productItem.dataset.id;
        let products = getProductsFromStorage();
        const productToEdit = products.find(p => p.id === productId);
        if (!productToEdit) return;
        document.getElementById('product-name').value = productToEdit.name;
        document.getElementById('product-description').value = productToEdit.description || '';
        document.getElementById('product-price').value = productToEdit.price;
        productImageFileInput.value = '';
        isEditingProductId = productId;
        formTitle.textContent = 'تعديل المنتج';
        const submitButton = addProductForm.querySelector('button[type="submit"]');
        submitButton.textContent = 'تحديث المنتج';
    }

    // إعادة ضبط النموذج
    function resetProductForm() {
        isEditingProductId = null;
        formTitle.textContent = 'إضافة منتج جديد';
        addProductForm.reset();
        productImageFileInput.value = '';
        const submitButton = addProductForm.querySelector('button[type="submit"]');
        submitButton.textContent = 'إضافة المنتج';
    }

    // ربط الأحداث
    if (loginForm) {
        loginForm.addEventListener('submit', handleAdminLogin);
    }
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleAdminLogout);
    }
    if (addProductForm) {
        addProductForm.addEventListener('submit', handleAddOrUpdateProduct);
    }
    if (adminProductList) {
        adminProductList.addEventListener('click', (e) => {
            const target = e.target;
            if (target.closest('.delete-btn')) {
                handleDeleteProduct(e);
            } else if (target.closest('.edit-btn')) {
                handleEditProduct(e);
            }
        });
    }

    checkAdminLoginStatus();
    if (adminDashboardContainer) renderProductsList();
});