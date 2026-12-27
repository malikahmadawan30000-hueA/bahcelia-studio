
/* =========================================
   BAHCELIA STUDIO — HOMEPAGE SEARCH
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const form = document.getElementById("homeSearchForm");
  const input = document.getElementById("homeSearchInput");
  const clearButton = document.getElementById("clearHomeSearch");
  const message = document.getElementById("searchResultsMessage");

  const headerButton = document.getElementById("headerSearchButton");
  const searchSection = document.getElementById("homeSearchSection");

  const categories = [
    ...document.querySelectorAll(
      "#homeCategoryGrid .collection-card"
    )
  ];

  const products = [
    ...document.querySelectorAll(
      "#homeProductGrid .featured-product"
    )
  ];

  const categoryEmpty = document.getElementById("categoryEmptyState");
  const productEmpty = document.getElementById("productEmptyState");

  if (!form || !input) {
    return;
  }

  function itemMatches(item, terms) {

    const content = (
      (item.dataset.search || "") +
      " " +
      (item.textContent || "")
    ).toLowerCase();

    return terms.every(term => content.includes(term));
  }

  function filterItems() {

    const query = input.value.trim().toLowerCase();

    const terms = query
      .split(/\s+/)
      .filter(Boolean);

    let categoryMatches = 0;
    let productMatches = 0;

    /* FILTER COLLECTIONS */

    categories.forEach(item => {

      const show = (
        terms.length === 0 ||
        itemMatches(item, terms)
      );

      item.hidden = !show;

      if (show) {
        categoryMatches++;
      }

    });

    /* FILTER FEATURED PRODUCTS */

    products.forEach(item => {

      const show = (
        terms.length === 0 ||
        itemMatches(item, terms)
      );

      item.hidden = !show;

      if (show) {
        productMatches++;
      }

    });

    /* EMPTY MESSAGES */

    if (categoryEmpty) {
      categoryEmpty.hidden = categoryMatches > 0;
    }

    if (productEmpty) {
      productEmpty.hidden = productMatches > 0;
    }

    /* CLEAR BUTTON */

    if (clearButton) {
      clearButton.hidden = !query;
    }

    /* RESULT MESSAGE */

    if (message) {

      if (!query) {

        message.textContent = "";

      } else {

        const total = categoryMatches + productMatches;

        if (total > 0) {

          message.textContent =
            `${total} matches found — ` +
            `${categoryMatches} collections and ` +
            `${productMatches} featured products.`;

        } else {

          message.textContent =
            "No matches found. Try plants, pots, seeds or plant care.";

        }

      }

    }

  }

  /* SEARCH SUBMIT */

  form.addEventListener("submit", event => {

    event.preventDefault();
    filterItems();

  });

  /* LIVE SEARCH */

  input.addEventListener("input", filterItems);

  /* CLEAR SEARCH */

  clearButton?.addEventListener("click", () => {

    input.value = "";

    filterItems();

    input.focus();

  });

  /* SEARCH SUGGESTIONS */

  document.querySelectorAll(".search-chip").forEach(chip => {

    chip.addEventListener("click", () => {

      input.value = chip.dataset.searchTerm || "";

      filterItems();

      input.focus();

    });

  });

  /* HEADER SEARCH BUTTON */

  headerButton?.addEventListener("click", () => {

    searchSection?.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    window.setTimeout(() => {

      input.focus({
        preventScroll: true
      });

    }, 350);

  });

  /* MOBILE NAVIGATION */

  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  menuToggle?.addEventListener("click", () => {

    const opened = mainNav?.classList.toggle("nav-open") || false;

    menuToggle.setAttribute(
      "aria-expanded",
      String(opened)
    );

  });

  mainNav?.querySelectorAll("a").forEach(link => {

    link.addEventListener("click", () => {

      mainNav.classList.remove("nav-open");

      menuToggle?.setAttribute(
        "aria-expanded",
        "false"
      );

    });

  });

});
