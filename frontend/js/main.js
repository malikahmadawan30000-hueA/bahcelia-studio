
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const siteContent = document.getElementById("siteContent");
  if (siteContent) siteContent.classList.add("site-visible");

  const CART_KEY = "bahceliaCart";

  // CART
  function getCart() {
    try {
      const cart = JSON.parse(localStorage.getItem(CART_KEY));
      return Array.isArray(cart) ? cart : [];
    } catch {
      return [];
    }
  }

  function updateCartCount() {
    const count = document.getElementById("cartCount");
    if (!count) return;

    count.textContent = getCart().reduce(
      (total, item) => total + (Number(item.quantity) || 0),
      0
    );
  }

  function saveCart(cart) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
      updateCartCount();
    } catch (error) {
      console.error("Cart could not be saved:", error);
    }
  }

  document.querySelectorAll(".add-cart-button").forEach(button => {
    button.addEventListener("click", () => {
      const name = button.dataset.product;
      const price = Number(button.dataset.price);

      if (!name || !Number.isFinite(price)) return;

      const cart = getCart();
      const existing = cart.find(item => item.name === name);

      if (existing) {
        existing.quantity = (Number(existing.quantity) || 0) + 1;
      } else {
        cart.push({ name, price, quantity: 1 });
      }

      saveCart(cart);

      const original = button.textContent;
      button.textContent = "Added to bag ✓";
      button.classList.add("added");

      setTimeout(() => {
        button.textContent = original;
        button.classList.remove("added");
      }, 1400);
    });
  });

  updateCartCount();

  // BUILD SEARCH + QUICK ACCESS + SIDE DRAWER
  const header = document.querySelector(".site-header");
  const headerInner = header?.querySelector(".header-inner");
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  // Homepage already has its own search and navigation links.
  if (header && headerInner && !document.getElementById("homeSearchForm")) {
    if (!document.getElementById("bahceliaSearch")) {
      const search = document.createElement("form");
      search.id = "bahceliaSearch";
      search.className = "bahcelia-search";
      search.setAttribute("role", "search");

      search.innerHTML = `
        <span class="search-symbol" aria-hidden="true">⌕</span>
        <input
          type="search"
          id="bahceliaSearchInput"
          placeholder="Search plants, pots, collections..."
          autocomplete="off"
          aria-label="Search Bahcelia products"
          aria-controls="bahceliaSearchResults"
        >
        <button type="submit">Search</button>
        <div id="bahceliaSearchResults" class="search-results" hidden></div>
      `;

      header.insertAdjacentElement("afterend", search);
    }

    if (!document.getElementById("bahceliaQuickLinks")) {
      const quick = document.createElement("div");
      quick.id = "bahceliaQuickLinks";
      quick.className = "bahcelia-quick-links";

      quick.innerHTML = `
        <a href="#shop">Shop Plants</a>
        <a href="#categories">Collections</a>
        <a href="index.html#care">Plant Care</a>
        <a href="cart.html">Cart (<span id="quickCartCount">0</span>)</a>
        <a href="account.html" id="quickAccountLink">My Account</a>
      `;

      header.insertAdjacentElement("afterend", quick);
    }
  }

  // SIDE DRAWER
  let drawer = document.getElementById("bahceliaDrawer");
  let overlay = document.getElementById("bahceliaOverlay");

  if (header && !drawer) {
    overlay = document.createElement("div");
    overlay.id = "bahceliaOverlay";
    overlay.className = "bahcelia-overlay";

    drawer = document.createElement("aside");
    drawer.id = "bahceliaDrawer";
    drawer.className = "bahcelia-drawer";
    drawer.setAttribute("aria-label", "Main navigation");
    drawer.setAttribute("aria-hidden", "true");

    drawer.innerHTML = `
      <div class="drawer-heading">
        <div>
          <span class="drawer-eyebrow">EXPLORE BAHCELIA</span>
          <h2>Your Garden</h2>
        </div>
        <button type="button" class="drawer-close" aria-label="Close menu">×</button>
      </div>

      <a class="drawer-feature" href="index.html#shop">
        <span>01</span>
        <span>Shop All Plants</span>
        <span>→</span>
      </a>

      <div class="drawer-section">
        <p>DISCOVER</p>
        <a href="#home">Home</a>
        <a href="#categories">Collections</a>
        <a href="#shop">Green Favourites</a>
        <a href="index.html#care">Plant Care Journal</a>
        <a href="index.html#about">Our Story</a>
        <a href="index.html#about">Contact Us</a>
        <a href="index.html#about">FAQs & Help</a>
      </div>

      <div class="drawer-section">
        <p>YOUR ACCOUNT</p>
        <a href="login.html" id="drawerSignIn">Sign In</a>
        <a href="register.html" id="drawerRegister">Create Account</a>
        <a href="account.html" id="drawerAccount">My Account & Orders</a>
        <a href="cart.html">Shopping Cart</a>
      </div>

      <div class="drawer-footer">
        <span>WHERE NATURE MEETS DESIGN</span>
        <a href="mailto:hello@bahcelia.com">Need help? Contact us</a>
      </div>
    `;

    document.body.append(overlay, drawer);
  }

  const closeButton = drawer?.querySelector(".drawer-close");

  function openDrawer() {
    if (!drawer || !overlay) return;

    drawer.classList.add("drawer-open");
    overlay.classList.add("overlay-visible");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-active");

    menuToggle?.setAttribute("aria-expanded", "true");
    menuToggle?.setAttribute("aria-label", "Close navigation");
    closeButton?.focus();
  }

  function closeDrawer() {
    if (!drawer || !overlay) return;

    drawer.classList.remove("drawer-open");
    overlay.classList.remove("overlay-visible");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-active");

    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open navigation");
  }

  if (menuToggle && drawer) {
    menuToggle.type = "button";
    menuToggle.setAttribute("aria-controls", "bahceliaDrawer");

    menuToggle.addEventListener("click", () => {
      drawer.classList.contains("drawer-open")
        ? closeDrawer()
        : openDrawer();
    });
  }

  overlay?.addEventListener("click", closeDrawer);
  closeButton?.addEventListener("click", closeDrawer);

  drawer?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeDrawer);
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeDrawer();
      closeSearch();
    }

    if (
      event.key === "Tab" &&
      drawer?.classList.contains("drawer-open")
    ) {
      const focusable = drawer.querySelectorAll(
        'a[href], button:not([disabled])'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // KEEP OLD NAVIGATION HIDDEN ON SMALL SCREENS
  if (mainNav) {
    mainNav.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        closeDrawer();
      });
    });
  }

  // LIVE PRODUCT SEARCH
  const searchInput = document.getElementById("bahceliaSearchInput");
  const searchForm = document.getElementById("bahceliaSearch");
  const results = document.getElementById("bahceliaSearchResults");

  function collectSearchItems() {
    const items = [];

    document.querySelectorAll(
      ".product-card, .category-card"
    ).forEach(card => {
      const heading = card.querySelector("h3, strong");
      const link = card.querySelector("a[href]");

      if (!heading || !link) return;

      items.push({
        name: heading.textContent.trim(),
        url: link.getAttribute("href"),
        type: card.classList.contains("product-card")
          ? "Product"
          : "Collection"
      });
    });

    return items;
  }

  function closeSearch() {
    if (results) results.hidden = true;
  }

  function renderSearch(query) {
    if (!results) return;

    const normalized = query.trim().toLowerCase();

    if (!normalized) {
      results.hidden = true;
      return;
    }

    const matches = collectSearchItems()
      .filter(item => item.name.toLowerCase().includes(normalized))
      .slice(0, 7);

    results.innerHTML = "";

    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "search-empty";
      empty.textContent = "No matching products found. Try another search.";
      results.appendChild(empty);
    } else {
      matches.forEach(item => {
        const link = document.createElement("a");
        link.href = item.url;
        link.className = "search-result-item";

        const name = document.createElement("strong");
        name.textContent = item.name;

        const type = document.createElement("small");
        type.textContent = item.type;

        link.append(name, type);
        results.appendChild(link);
      });
    }

    results.hidden = false;
  }

  searchInput?.addEventListener("input", () => {
    renderSearch(searchInput.value);
  });

  searchForm?.addEventListener("submit", event => {
    event.preventDefault();

    const query = searchInput?.value.trim();
    if (!query) {
      searchInput?.focus();
      return;
    }

    const matches = collectSearchItems().filter(item =>
      item.name.toLowerCase().includes(query.toLowerCase())
    );

    if (matches.length) {
      window.location.href = matches[0].url;
    } else {
      const shop = document.getElementById("shop");
      if (shop) {
        shop.scrollIntoView({ behavior: "smooth" });
      }
      renderSearch(query);
    }
  });

  document.addEventListener("click", event => {
    if (
      searchForm &&
      !searchForm.contains(event.target)
    ) {
      closeSearch();
    }
  });

  // CART COUNT IN QUICK LINKS
  function updateQuickCart() {
    const quickCount = document.getElementById("quickCartCount");
    if (quickCount) {
      quickCount.textContent = getCart().reduce(
        (total, item) => total + (Number(item.quantity) || 0),
        0
      );
    }
  }

  updateQuickCart();

  // AUTH STATE - sync quick links with existing homepage auth links
  function syncAccountLinks() {
    const accountLink = document.getElementById("accountLink");
    const signInLink = document.getElementById("signInLink");
    const registerLink = document.getElementById("registerLink");

    const loggedIn = accountLink && !accountLink.hidden;

    const quickAccount = document.getElementById("quickAccountLink");
    const drawerAccount = document.getElementById("drawerAccount");
    const drawerSignIn = document.getElementById("drawerSignIn");
    const drawerRegister = document.getElementById("drawerRegister");

    if (quickAccount) quickAccount.hidden = !loggedIn;
    if (drawerAccount) drawerAccount.hidden = !loggedIn;
    if (drawerSignIn) drawerSignIn.hidden = !!loggedIn;
    if (drawerRegister) drawerRegister.hidden = !!loggedIn;

    if (signInLink && registerLink && loggedIn) {
      if (drawerSignIn) drawerSignIn.hidden = true;
    }
  }

  syncAccountLinks();

  const authObserver = new MutationObserver(syncAccountLinks);
  ["accountLink", "signInLink", "registerLink"].forEach(id => {
    const element = document.getElementById(id);
    if (element) {
      authObserver.observe(element, {
        attributes: true,
        attributeFilter: ["hidden", "style"]
      });
    }
  });

  // NEWSLETTER
  const newsletterForm = document.getElementById("newsletterForm");
  const newsletterMessage = document.getElementById("newsletterMessage");

  newsletterForm?.addEventListener("submit", event => {
    event.preventDefault();

    if (newsletterMessage) {
      newsletterMessage.textContent =
        "Thank you for joining our garden! Newsletter connection will be added later.";
    }

    newsletterForm.reset();
  });

  // FOOTER YEAR
  const year = document.getElementById("currentYear");
  if (year) year.textContent = new Date().getFullYear();

  // SCROLL REVEAL
  const revealElements = document.querySelectorAll(
    ".site-content .reveal:not(.visible)"
  );

  if (!("IntersectionObserver" in window)) {
    revealElements.forEach(element => element.classList.add("visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            currentObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -35px 0px" }
    );

    revealElements.forEach(element => observer.observe(element));
  }
});