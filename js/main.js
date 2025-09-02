document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const cartIcon = document.getElementById('cart-icon');
    const cartCountElement = document.getElementById('cart-count');
    const cartModal = document.getElementById('cart-modal');
    const closeModalBtn = document.querySelector('.close-modal');
    const cartItemsContainer = document.getElementById('cart-items');
    const cartModalTotalElement = document.getElementById('cart-modal-total');
    const checkoutModalBtn = document.getElementById('checkout-modal-btn');
    const emptyCartMessage = document.querySelector('.empty-cart-message');
    const menuToggle = document.querySelector('.menu-toggle');
    const mainNav = document.querySelector('.main-nav');
    const productListContainer = document.getElementById('product-list');

    // --- Cart Logic ---
    let cart = JSON.parse(localStorage.getItem('shoppingCart')) || [];

    // --- وظائف تحديث واجهة المستخدم للسلة ---
    function updateCartUI() {
        const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
        cartCountElement.textContent = itemCount;
        renderCartItems();
        updateCartTotal();
    }

    function saveCart() {
        localStorage.setItem('shoppingCart', JSON.stringify(cart));
    }

    function renderCartItems() {
        cartItemsContainer.innerHTML = '';
        if (cart.length === 0) {
            emptyCartMessage.style.display = 'block';
            return;
        }
        emptyCartMessage.style.display = 'none';
        cart.forEach(item => {
            let price = parseFloat(item.price);
            if (isNaN(price)) price = 0;
            const itemElement = document.createElement('div');
            itemElement.className = 'cart-item';
            itemElement.innerHTML = `
                <img src="${item.imageUrl || 'img/placeholder.jpg'}" alt="${item.name}">
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <p class="cart-item-price">${price.toFixed(2)}$</p>
                    <div class="cart-item-quantity">
                        <button class="decrease-qty" data-id="${item.id}">-</button>
                        <span>${item.quantity}</span>
                        <button class="increase-qty" data-id="${item.id}">+</button>
                    </div>
                </div>
                <div class="cart-item-actions">
                    <button class="cart-item-remove-btn" data-id="${item.id}">&times;</button>
                </div>
            `;
            cartItemsContainer.appendChild(itemElement);
        });
    }

    function updateCartTotal() {
        const total = cart.reduce((sum, item) => {
            let price = parseFloat(item.price);
            if (isNaN(price)) price = 0;
            return sum + price * item.quantity;
        }, 0);
        cartModalTotalElement.textContent = total.toFixed(2) + '$';
    }

    function addToCart(productId, name, price, imageUrl) {
        price = parseFloat(price);
        if (isNaN(price)) price = 0;
        const existingItemIndex = cart.findIndex(item => item.id === productId);
        if (existingItemIndex > -1) {
            cart[existingItemIndex].quantity++;
        } else {
            cart.push({ id: productId, name: name, price: price, quantity: 1, imageUrl: imageUrl });
        }
        saveCart();
        updateCartUI();
        showFeedbackToast(`${name} أضيف إلى السلة!`);
    }

    function updateCartItemQuantity(productId, change) {
        const itemIndex = cart.findIndex(item => item.id === productId);
        if (itemIndex > -1) {
            cart[itemIndex].quantity += change;
            if (cart[itemIndex].quantity <= 0) {
                cart.splice(itemIndex, 1);
            }
            saveCart();
            updateCartUI();
        }
    }

    function removeItemFromCart(productId) {
        cart = cart.filter(item => item.id !== productId);
        saveCart();
        updateCartUI();
    }

    // --- ربط أحداث (Events) ---
    document.addEventListener('click', function(event) {
        if (event.target.classList.contains('btn-add-to-cart')) {
            const button = event.target;
            const productCard = button.closest('.product-card');
            if (productCard) {
                const productId = button.dataset.id;
                const name = productCard.querySelector('.product-title').textContent;
                const priceText = productCard.querySelector('.product-price').textContent;
                const price = parseFloat(priceText.replace(/[^\d.]/g, ''));
                const imageUrl = productCard.querySelector('.product-image').src;
                addToCart(productId, name, price, imageUrl);
            }
        }
        if (event.target.classList.contains('increase-qty')) {
            const productId = event.target.dataset.id;
            updateCartItemQuantity(productId, 1);
        }
        if (event.target.classList.contains('decrease-qty')) {
            const productId = event.target.dataset.id;
            updateCartItemQuantity(productId, -1);
        }
        if (event.target.classList.contains('cart-item-remove-btn')) {
            const productId = event.target.dataset.id;
            removeItemFromCart(productId);
        }
    });

    if (cartIcon) {
        cartIcon.addEventListener('click', () => {
            cartModal.style.display = 'block';
        });
    }
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
            cartModal.style.display = 'none';
        });
    }
    window.addEventListener('click', (event) => {
        if (event.target === cartModal) {
            cartModal.style.display = 'none';
        }
    });

    if (checkoutModalBtn) {
        checkoutModalBtn.addEventListener('click', () => {
            if (cart.length === 0) {
                alert("سلتك فارغة!");
                return;
            }
            let message = "مرحباً، أود طلب المنتجات التالية:%0A%0A";
            let total = 0;
            cart.forEach((item, i) => {
                let price = parseFloat(item.price);
                if (isNaN(price)) price = 0;
                const itemSubtotal = price * item.quantity;
                message += `${i + 1}. ${item.name} (الكمية: ${item.quantity}) - ${price}$ للقطعة%0A`;
                total += itemSubtotal;
            });
            message += `%0A--------------------%0Aالإجمالي: ${total.toFixed(2)}$%0A--------------------`;
            const adminPhoneNumber = "+967774744220";
            const whatsappUrl = `https://wa.me/${adminPhoneNumber}?text=${encodeURIComponent(message)}`;
            window.open(whatsappUrl, '_blank');
            cart.length = 0;
            saveCart();
            updateCartUI();
            cartModal.style.display = 'none';
        });
    }

    if (menuToggle && mainNav) {
        menuToggle.addEventListener('click', () => {
            mainNav.classList.toggle('active');
        });
    }

    // تحميل المنتجات من LocalStorage أولاً ثم من ملف products.json إذا لم توجد
    async function loadProducts() {
        let products = JSON.parse(localStorage.getItem('adminProducts')) || [];
        if (products.length === 0) {
            try {
                const response = await fetch('data/products.json');
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                products = await response.json();
            } catch (error) {
                console.error("Error loading products:", error);
                productListContainer.innerHTML = '<p class="loading-message error">حدث خطأ أثناء تحميل المنتجات.</p>';
                return;
            }
        }
        productListContainer.innerHTML = '';
        if (products.length === 0) {
            productListContainer.innerHTML = '<p class="loading-message">لا توجد منتجات لعرضها حالياً.</p>';
            return;
        }
        products.forEach(product => {
            let price = parseFloat(product.price);
            if (isNaN(price)) price = 0;
            const productCard = document.createElement('div');
            productCard.className = 'product-card';
            productCard.innerHTML = `
                <img src="${product.imageUrl || 'img/placeholder.jpg'}" alt="${product.name}" class="product-image">
                <div class="product-info">
                    <h3 class="product-title">${product.name}</h3>
                    <p class="product-description">${product.description}</p>
                    <div class="product-price">${price.toFixed(2)}$</div>
                    <button class="btn btn-add-to-cart"
                            data-id="${product.id}"
                            data-name="${product.name}"
                            data-price="${price}"
                            data-image="${product.imageUrl}">
                        <i class="fas fa-shopping-cart"></i> أضف للسلة
                    </button>
                </div>
            `;
            productListContainer.appendChild(productCard);
        });
    }

    function showFeedbackToast(message) {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '1';
        }, 100);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.addEventListener('transitionend', () => toast.remove());
        }, 3000);
    }

    loadProducts();
        updateCartUI();
});