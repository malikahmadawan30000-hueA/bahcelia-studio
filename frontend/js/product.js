
/* =========================================
   BAHCELIA STUDIO - PRODUCT PAGE
   File: frontend/js/product.js
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    /* =====================================
       PRODUCT DATA
    ===================================== */

    const products = {
        "monstera-deliciosa": {
            name: "Monstera Deliciosa",
            price: 3500,
            category: "INDOOR PLANT",
            image: "assets/indoor-plants.webp",
            shortDescription: "A sculptural statement for your space.",
            description: "Bring a touch of tropical greenery into your home with the Monstera Deliciosa. Its beautiful foliage makes it a striking addition to any interior.",
            longDescription: "The Monstera Deliciosa is a popular indoor plant loved for its distinctive tropical leaves and elegant appearance. It makes a beautiful focal point in living rooms, bedrooms and workspaces.",
            care: "Place in bright, indirect light. Water when the top layer of soil feels dry. Avoid overwatering and provide enough room for the leaves to grow."
        },

        "indoor-green-collection": {
            name: "Indoor Green Collection",
            price: 2800,
            category: "CURATED GREENERY",
            image: "assets/Sunlit Indoor Botanical Display.webp",
            shortDescription: "A little collection of everyday calm.",
            description: "A thoughtfully styled selection of greenery to bring a fresh and peaceful feeling to your indoor space.",
            longDescription: "The Indoor Green Collection is designed for anyone who loves bringing natural elements into their home. Its curated look makes it a lovely addition to shelves, tables and cosy corners.",
            care: "Keep your greenery in a suitable indoor environment. Follow the care needs of each plant and avoid placing live plants in harsh direct sunlight."
        },

        "botanical-display": {
            name: "Botanical Display",
            price: 4200,
            category: "HOME STYLING",
            image: "assets/Sunlit Modern Indoor Garden.webp",
            shortDescription: "A thoughtful finishing touch.",
            description: "Add a natural design element to your surroundings with this botanical-inspired display.",
            longDescription: "The Botanical Display brings together the calming beauty of greenery and thoughtful home styling. It is designed to complement interiors and create a welcoming atmosphere.",
            care: "Keep the display in a clean, suitable space. If it includes live plants, adjust watering and lighting according to the plant's needs."
        }
    };


    /* =====================================
       GET CURRENT PRODUCT
    ===================================== */

    const params = new URLSearchParams(window.location.search);
    const productId = params.get("product");
    const product = products[productId];

    const pageMain = document.querySelector(".product-page");

    if (!pageMain) {
        console.error("Product page container .product-page was not found.");
        return;
    }

    if (!product) {
        pageMain.innerHTML = `
            <div class="product-not-found">
                <h1>Product not found.</h1>
                <p>Sorry, we could not find the product you are looking for.</p>
                <a href="index.html#shop" class="button button-light">
                    Back to shop →
                </a>
            </div>
        `;
        return;
    }


    /* =====================================
       PAGE INFORMATION
    ===================================== */

    document.title = `${product.name} | Bahcelia Studio`;

    function setText(id, value) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    }

    setText("breadcrumbProduct", product.name);
    setText("productCategory", product.category);
    setText("productName", product.name);
    setText("productShortDescription", product.shortDescription);

    setText(
        "productPrice",
        `Rs. ${product.price.toLocaleString("en-PK")}`
    );

    setText("productDescription", product.description);
    setText("productLongDescription", product.longDescription);
    setText("productCare", product.care);


    /* =====================================
       MAIN PRODUCT IMAGE
    ===================================== */

    const mainImage = document.getElementById("mainProductImage");

    if (mainImage) {
        mainImage.src = product.image;
        mainImage.alt = product.name;
        mainImage.fetchPriority = "high";
        mainImage.loading = "eager";
    }


    /* =====================================
       QUANTITY CONTROLS
    ===================================== */

    const quantityInput = document.getElementById("productQuantity");
    const minusButton = document.getElementById("quantityMinus");
    const plusButton = document.getElementById("quantityPlus");

    function getQuantity() {
        if (!quantityInput) return 1;

        const value = Number.parseInt(quantityInput.value, 10);

        if (!Number.isFinite(value)) {
            return 1;
        }

        return Math.min(10, Math.max(1, value));
    }

    function updateQuantity(value) {
        if (!quantityInput) return;

        quantityInput.value = Math.min(
            10,
            Math.max(1, Number(value) || 1)
        );
    }

    if (minusButton) {
        minusButton.addEventListener("click", () => {
            updateQuantity(getQuantity() - 1);
        });
    }

    if (plusButton) {
        plusButton.addEventListener("click", () => {
            updateQuantity(getQuantity() + 1);
        });
    }

    if (quantityInput) {
        quantityInput.addEventListener("change", () => {
            updateQuantity(getQuantity());
        });

        quantityInput.addEventListener("input", () => {
            const value = Number.parseInt(quantityInput.value, 10);

            if (Number.isFinite(value) && value > 10) {
                quantityInput.value = 10;
            }
        });
    }


    /* =====================================
       CART STORAGE
    ===================================== */

    const CART_KEY = "bahceliaCart";

    function getCart() {
        try {
            const storedCart = localStorage.getItem(CART_KEY);
            const cart = JSON.parse(storedCart);

            return Array.isArray(cart) ? cart : [];

        } catch (error) {
            console.error("Cart reading error:", error);
            return [];
        }
    }

    function saveCart(cart) {
        try {
            localStorage.setItem(
                CART_KEY,
                JSON.stringify(cart)
            );

            updateCartCount();

        } catch (error) {
            console.error("Cart saving error:", error);
            showProductMessage(
                "Unable to save your cart. Please check your browser storage.",
                "error"
            );
        }
    }


    /* =====================================
       CART COUNT
    ===================================== */

    function updateCartCount() {
        const cartCount = document.getElementById("cartCount");

        if (!cartCount) return;

        const cart = getCart();

        const total = cart.reduce((sum, item) => {
            return sum + Math.max(0, Number(item.quantity) || 0);
        }, 0);

        cartCount.textContent = total;
    }


    /* =====================================
       ADD PRODUCT TO CART
    ===================================== */

    function addToCart(quantity) {
        const cart = getCart();

        const existingProduct = cart.find(item => {
            return item.name === product.name;
        });

        if (existingProduct) {
            existingProduct.quantity =
                (Number(existingProduct.quantity) || 0) + quantity;

        } else {
            cart.push({
                name: product.name,
                price: product.price,
                quantity: quantity
            });
        }

        saveCart(cart);
    }


    /* =====================================
       PRODUCT MESSAGE
    ===================================== */

    const message = document.getElementById("productMessage");

    function showProductMessage(text, type = "success") {
        if (!message) {
            console.log(text);
            return;
        }

        message.textContent = text;
        message.className = `product-message ${type}`;
        message.style.display = "block";
    }


    /* =====================================
       ADD TO CART BUTTON
    ===================================== */

    const addButton = document.getElementById("addProductToCart");

    if (addButton) {
        addButton.addEventListener("click", () => {

            const quantity = getQuantity();

            addToCart(quantity);

            showProductMessage(
                `${product.name} added to your cart ✓`
            );

            const originalText = "Add to Cart";

            addButton.textContent = "Added to Cart ✓";
            addButton.disabled = true;

            window.setTimeout(() => {
                addButton.textContent = originalText;
                addButton.disabled = false;
            }, 1500);
        });
    }


    /* =====================================
       BUY NOW BUTTON
    ===================================== */

    const buyButton = document.getElementById("buyProductNow");

    if (buyButton) {
        buyButton.addEventListener("click", () => {

            addToCart(getQuantity());

            window.location.href = "cart.html";
        });
    }


    /* =====================================
       RELATED PRODUCTS
    ===================================== */

    const relatedContainer = document.getElementById("relatedProducts");

    if (relatedContainer) {

        relatedContainer.innerHTML = "";

        Object.entries(products)
            .filter(([id]) => id !== productId)
            .forEach(([id, item]) => {

                const card = document.createElement("article");
                card.className = "related-card";

                const link = document.createElement("a");
                link.className = "related-card-image";

                link.href =
                    `product.html?product=${encodeURIComponent(id)}`;

                const image = document.createElement("img");

                image.src = item.image;
                image.alt = item.name;
                image.loading = "lazy";

                link.appendChild(image);

                const info = document.createElement("div");
                info.className = "related-card-info";

                const category = document.createElement("p");
                category.textContent = item.category;

                const heading = document.createElement("h3");
                heading.textContent = item.name;

                const price = document.createElement("strong");

                price.textContent =
                    `Rs. ${item.price.toLocaleString("en-PK")}`;

                info.append(category, heading, price);

                card.append(link, info);

                relatedContainer.appendChild(card);
            });
    }


    /* =====================================
       INITIAL CART COUNT
    ===================================== */

    updateCartCount();

    console.log(`Bahcelia product loaded: ${product.name}`);

});
