
/* =========================================
   BAHCELIA STUDIO — HOMEPAGE SEARCH
   Live search for collections and products
========================================= */

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("homeSearchForm");
    const input = document.getElementById("homeSearchInput");
    const clearButton = document.getElementById("clearHomeSearch");
    const message = document.getElementById("searchResultsMessage");

    const headerButton = document.getElementById("headerSearchButton");
    const searchSection = document.getElementById("homeSearchSection");

    const categories = [
        ...document.querySelectorAll("#homeCategoryGrid .collection-card")
    ];

    const products = [
        ...document.querySelectorAll("#homeProductGrid .featured-product")
    ];

    const categoryEmpty = document.getElementById("categoryEmptyState");
    const productEmpty = document.getElementById("productEmptyState");

    if (!form || !input) {
        console.warn("Homepage search elements were not found.");
        return;
    }

    function normalize(value) {
        return (value || "")
            .toLowerCase()
            .replace(/[^\p{L}\p{N}\s]/gu, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function itemMatches(item, query) {
        const searchableText = normalize(
            (item.dataset.search || "") + " " + item.textContent
        );

        const terms = normalize(query).split(" ").filter(Boolean);

        return terms.every(term => searchableText.includes(term));
    }

    function filterItems() {
        const query = input.value.trim();

        let categoryMatches = 0;
        let productMatches = 0;

        categories.forEach(item => {
            const matches = !query || itemMatches(item, query);
            item.hidden = !matches;

            if (matches) categoryMatches++;
        });

        products.forEach(item => {
            const matches = !query || itemMatches(item, query);
            item.hidden = !matches;

            if (matches) productMatches++;
        });

        if (categoryEmpty) {
            categoryEmpty.hidden = categoryMatches > 0 || !query;
        }

        if (productEmpty) {
            productEmpty.hidden = productMatches > 0 || !query;
        }

        if (clearButton) {
            clearButton.hidden = !query;
        }

        if (message) {
            if (!query) {
                message.textContent = "";
            } else {
                const total = categoryMatches + productMatches;

                message.textContent = total
                    ? `${total} results found: ${categoryMatches} collections and ${productMatches} featured products.`
                    : "No results found. Try plants, pots, seeds or plant care.";
            }
        }
    }

    form.addEventListener("submit", event => {
        event.preventDefault();
        filterItems();

        const firstVisible = [
            ...categories,
            ...products
        ].find(item => !item.hidden);

        if (firstVisible) {
            firstVisible.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        }
    });

    input.addEventListener("input", filterItems);

    clearButton?.addEventListener("click", () => {
        input.value = "";
        filterItems();
        input.focus();
    });

    document.querySelectorAll(".search-chip").forEach(chip => {
        chip.addEventListener("click", () => {
            input.value = chip.dataset.searchTerm || "";
            filterItems();
            input.focus();
        });
    });

    headerButton?.addEventListener("click", () => {
        searchSection?.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        window.setTimeout(() => input.focus(), 350);
    });

    /* MOBILE NAVIGATION */

    const menuToggle = document.getElementById("menuToggle");
    const mainNav = document.getElementById("mainNav");

    menuToggle?.addEventListener("click", () => {
        if (!mainNav) return;

        const opened = mainNav.classList.toggle("nav-open");
        menuToggle.setAttribute("aria-expanded", String(opened));
    });

    mainNav?.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            mainNav.classList.remove("nav-open");
            menuToggle?.setAttribute("aria-expanded", "false");
        });
    });

    /* Initial state */
    filterItems();
});
