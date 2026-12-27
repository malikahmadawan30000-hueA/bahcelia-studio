
document.addEventListener("DOMContentLoaded", () => {
  const intro = document.getElementById("gardenIntro");
  const enterButton = document.getElementById("enterGarden");
  const skipButton = document.getElementById("skipIntro");
  const siteContent = document.getElementById("siteContent");
  const body = document.body;

  // GARDEN GATE INTRO
  function openGarden() {
    if (!intro || intro.classList.contains("opening")) return;

    intro.classList.add("opening");
    body.classList.remove("intro-active");

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const waitTime = reducedMotion ? 100 : 2100;

    window.setTimeout(() => {
      intro.classList.add("intro-hidden");

      if (siteContent) {
        siteContent.classList.add("site-visible");
      }

      startScrollReveal();
    }, waitTime);
  }

  if (intro) {
    body.classList.add("intro-active");

    if (enterButton) {
      enterButton.addEventListener("click", openGarden);
    }

    if (skipButton) {
      skipButton.addEventListener("click", openGarden);
    }
  } else if (siteContent) {
    siteContent.classList.add("site-visible");
  }

  // MOBILE NAVIGATION
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("nav-open");

      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation" : "Open navigation"
      );
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("nav-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
      });
    });
  }

  // GUEST CART — SAVED IN THIS BROWSER
  const CART_KEY = "bahceliaCart";

  function getCart() {
    try {
      const savedCart = JSON.parse(localStorage.getItem(CART_KEY));
      return Array.isArray(savedCart) ? savedCart : [];
    } catch (error) {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartCount();
  }

  function updateCartCount() {
    const cartCount = document.getElementById("cartCount");
    if (!cartCount) return;

    const cart = getCart();
    const totalItems = cart.reduce(
      (total, item) => total + (Number(item.quantity) || 0),
      0
    );

    cartCount.textContent = totalItems;
  }

  document.querySelectorAll(".add-cart-button").forEach((button) => {
    button.addEventListener("click", () => {
      const productName = button.dataset.product;
      const productPrice = Number(button.dataset.price);

      if (!productName || !Number.isFinite(productPrice)) return;

      const cart = getCart();
      const existingProduct = cart.find(
        (item) => item.name === productName
      );

      if (existingProduct) {
        existingProduct.quantity += 1;
      } else {
        cart.push({
          name: productName,
          price: productPrice,
          quantity: 1
        });
      }

      saveCart(cart);

      const originalText = button.textContent;
      button.textContent = "Added to bag ✓";
      button.classList.add("added");

      window.setTimeout(() => {
        button.textContent = originalText;
        button.classList.remove("added");
      }, 1400);
    });
  });

  updateCartCount();

  // NEWSLETTER FRONTEND DEMO
  const newsletterForm = document.getElementById("newsletterForm");
  const newsletterMessage = document.getElementById("newsletterMessage");

  if (newsletterForm && newsletterMessage) {
    newsletterForm.addEventListener("submit", (event) => {
      event.preventDefault();

      newsletterMessage.textContent =
        "Thank you for joining our garden! Newsletter connection will be added later.";

      newsletterForm.reset();
    });
  }

  // FOOTER YEAR
  const currentYear = document.getElementById("currentYear");
  if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
  }

  // SCROLL REVEAL ANIMATIONS
  function startScrollReveal() {
    const revealElements = document.querySelectorAll(
      ".site-content .reveal:not(.visible)"
    );

    if (!("IntersectionObserver" in window)) {
      revealElements.forEach((element) => {
        element.classList.add("visible");
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            currentObserver.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -35px 0px"
      }
    );

    revealElements.forEach((element) => observer.observe(element));
  }

  // Also reveal content if the introduction has already been skipped.
  if (intro && intro.classList.contains("intro-hidden")) {
    startScrollReveal();
  }
});
