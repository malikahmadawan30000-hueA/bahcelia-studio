
/* =========================================
   BAHCELIA STUDIO - CUSTOMER ACCOUNT
   Compatible with the supplied account.html
========================================= */

document.addEventListener("DOMContentLoaded", initAccount);

let supabaseClient = null;
let currentUser = null;
let currentProfile = {};
let allOrders = [];

/* =========================================
   INITIALIZATION
========================================= */

async function initAccount() {
    try {
        supabaseClient = getSupabaseClient();

        if (!supabaseClient) {
            throw new Error("Supabase client not found.");
        }

        if (!window.BAHCELIA_AUTH) {
            throw new Error("Authentication helpers not found.");
        }

        setupTabs();
        setupProfileForm();
        setupAvatarUpload();
        setupOrderSearch();
        setupOrderTracking();
        setupLogout();

        setText("currentYear", new Date().getFullYear());

        const account = await window.BAHCELIA_AUTH.requireCustomer();

        if (!account || !account.user) return;

        currentUser = account.user;
        currentProfile = account.profile || {};

        await loadProfile();
        await loadOrders();

        console.log("Bahcelia customer account loaded.");

    } catch (error) {
        console.error("Account initialization error:", error);
        setText("profileName", "Account unavailable");
        setText("profileEmail", "Please refresh or sign in again.");
        showMessage(error.message || "Unable to load account.", "error");
    }
}

/* =========================================
   SUPABASE CLIENT
========================================= */

function getSupabaseClient() {
    if (
        window.bahceliaSupabase &&
        typeof window.bahceliaSupabase.from === "function"
    ) {
        return window.bahceliaSupabase;
    }

    if (
        window.supabaseClient &&
        typeof window.supabaseClient.from === "function"
    ) {
        return window.supabaseClient;
    }

    return null;
}

/* =========================================
   HELPERS
========================================= */

function getElement(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const element = getElement(id);
    if (element) element.textContent = value;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function formatCurrency(value) {
    return new Intl.NumberFormat("en-PK", {
        style: "currency",
        currency: "PKR",
        maximumFractionDigits: 0
    }).format(Number(value) || 0);
}

function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleDateString("en-PK", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function showMessage(message, type = "success") {
    const status = getElement("accountStatus");

    if (!status) {
        console.log(message);
        return;
    }

    status.textContent = message;
    status.className = `account-status ${type}`;
    status.style.display = "block";
}

function normalizeStatus(status) {
    return String(status || "pending")
        .toLowerCase()
        .trim()
        .replace(/[\s-]+/g, "_");
}

function getOrderStatusLabel(status) {
    const labels = {
        pending: "Pending",
        confirmed: "Confirmed",
        processing: "Processing",
        shipped: "Shipped",
        out_for_delivery: "Out for Delivery",
        delivered: "Delivered",
        cancelled: "Cancelled"
    };

    const normalized = normalizeStatus(status);

    return labels[normalized] ||
        normalized.replace(/_/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
}

function getStatusClass(status) {
    const normalized = normalizeStatus(status);

    if (normalized === "delivered") return "delivered";
    if (normalized === "cancelled") return "cancelled";
    if (normalized === "pending") return "pending";

    return "";
}

/* =========================================
   TABS
========================================= */

function setupTabs() {
    const tabButtons = document.querySelectorAll("[data-tab]");

    tabButtons.forEach(button => {
        button.addEventListener("click", () => {
            const tabName = button.dataset.tab;

            tabButtons.forEach(tab => {
                const active = tab === button;

                tab.setAttribute(
                    "aria-selected",
                    active ? "true" : "false"
                );
            });

            document.querySelectorAll(".tab-panel").forEach(panel => {
                const active = panel.id === `panel-${tabName}`;
                panel.hidden = !active;
            });
        });
    });

    document.querySelectorAll("[data-open-tab]").forEach(button => {
        button.addEventListener("click", () => {
            openTab(button.dataset.openTab);
        });
    });
}

function openTab(tabName) {
    const button = document.querySelector(
        `[data-tab="${tabName}"]`
    );

    if (button) button.click();
}

/* =========================================
   PROFILE
========================================= */

async function loadProfile() {
    const { data, error } = await supabaseClient
        .from("profiles")
        .select("id, full_name, role, phone, address, avatar_url")
        .eq("id", currentUser.id)
        .maybeSingle();

    if (error) {
        console.error("Profile loading error:", error);
    }

    if (data) {
        currentProfile = data;
    }

    const fullName =
        currentProfile.full_name ||
        currentUser.user_metadata?.full_name ||
        "Customer";

    const email = currentUser.email || "";

    setText("profileName", fullName);
    setText("profileEmail", email);

    setText("avatarInitial", getInitial(fullName));
    setText("profileAvatarInitial", getInitial(fullName));

    if (getElement("accountFullName")) {
        getElement("accountFullName").value =
            currentProfile.full_name || "";
    }

    if (getElement("accountEmail")) {
        getElement("accountEmail").value = email;
    }

    if (getElement("accountPhone")) {
        getElement("accountPhone").value =
            currentProfile.phone || "";
    }

    if (getElement("accountAddress")) {
        getElement("accountAddress").value =
            currentProfile.address || "";
    }

    updateAvatar(currentProfile.avatar_url);
}

function getInitial(name) {
    return String(name || "B").trim().charAt(0).toUpperCase() || "B";
}

function updateAvatar(url) {
    const avatarImage = getElement("avatarImage");
    const profileAvatarImage = getElement("profileAvatarImage");

    const avatarInitial = getElement("avatarInitial");
    const profileAvatarInitial = getElement("profileAvatarInitial");

    if (url) {
        if (avatarImage) {
            avatarImage.src = url;
            avatarImage.hidden = false;
        }

        if (profileAvatarImage) {
            profileAvatarImage.src = url;
            profileAvatarImage.hidden = false;
        }

        if (avatarInitial) avatarInitial.hidden = true;
        if (profileAvatarInitial) profileAvatarInitial.hidden = true;

    } else {
        if (avatarImage) {
            avatarImage.removeAttribute("src");
            avatarImage.hidden = true;
        }

        if (profileAvatarImage) {
            profileAvatarImage.removeAttribute("src");
            profileAvatarImage.hidden = true;
        }

        if (avatarInitial) avatarInitial.hidden = false;
        if (profileAvatarInitial) profileAvatarInitial.hidden = false;
    }
}

/* =========================================
   SAVE PROFILE
========================================= */

function setupProfileForm() {
    const form = getElement("accountForm");
    if (!form) return;

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (!currentUser) return;

        const fullName =
            getElement("accountFullName").value.trim();

        const phone =
            getElement("accountPhone").value.trim();

        const address =
            getElement("accountAddress").value.trim();

        const saveButton = getElement("accountSaveButton");

        if (!fullName) {
            showMessage("Please enter your full name.", "error");
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {
            const { data, error } = await supabaseClient
                .from("profiles")
                .update({
                    full_name: fullName,
                    phone,
                    address
                })
                .eq("id", currentUser.id)
                .select()
                .single();

            if (error) throw error;

            currentProfile = {
                ...currentProfile,
                ...data
            };

            setText("profileName", fullName);
            setText("avatarInitial", getInitial(fullName));
            setText("profileAvatarInitial", getInitial(fullName));

            showMessage("Profile updated successfully.", "success");

        } catch (error) {
            console.error("Profile save error:", error);
            showMessage(error.message || "Could not save profile.", "error");

        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Save Changes";
        }
    });
}

/* =========================================
   AVATAR UPLOAD
========================================= */

function setupAvatarUpload() {
    const input = getElement("avatarInput");
    if (!input) return;

    input.addEventListener("change", async () => {
        const file = input.files?.[0];

        if (!file || !currentUser) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            showMessage("Please select JPG, PNG or WEBP.", "error");
            input.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            showMessage("Image must be smaller than 5 MB.", "error");
            input.value = "";
            return;
        }

        try {
            showMessage("Uploading profile photo...", "success");

            const extension = file.name.split(".").pop().toLowerCase();
            const filePath = `${currentUser.id}/${Date.now()}.${extension}`;

            const { error: uploadError } = await supabaseClient
                .storage
                .from("avatars")
                .upload(filePath, file, {
                    upsert: true,
                    contentType: file.type
                });

            if (uploadError) throw uploadError;

            const { data: urlData } = supabaseClient
                .storage
                .from("avatars")
                .getPublicUrl(filePath);

            const avatarUrl = urlData.publicUrl;

            const { error: updateError } = await supabaseClient
                .from("profiles")
                .update({ avatar_url: avatarUrl })
                .eq("id", currentUser.id);

            if (updateError) throw updateError;

            currentProfile.avatar_url = avatarUrl;
            updateAvatar(avatarUrl);

            showMessage("Profile photo updated successfully.", "success");

        } catch (error) {
            console.error("Avatar upload error:", error);
            showMessage(
                error.message || "Photo upload failed. Check the avatars bucket and its policies.",
                "error"
            );

        } finally {
            input.value = "";
        }
    });
}

/* =========================================
   LOAD ORDERS
========================================= */

async function loadOrders() {
    const { data, error } = await supabaseClient
        .from("orders")
        .select(`
            id,
            user_id,
            customer_name,
            email,
            phone,
            shipping_address,
            subtotal,
            shipping_fee,
            total_amount,
            payment_status,
            order_status,
            created_at,
            updated_at,
            order_items (
                id,
                product_id,
                product_name,
                quantity,
                unit_price,
                line_total
            )
        `)
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Orders loading error:", error);
        showOrdersError(error.message);
        return;
    }

    allOrders = data || [];

    updateOrderStats();
    renderRecentOrders();
    renderOrders(allOrders);
}

/* =========================================
   ORDER STATISTICS
========================================= */

function updateOrderStats() {
    const total = allOrders.length;

    const delivered = allOrders.filter(order =>
        normalizeStatus(order.order_status) === "delivered"
    ).length;

    const cancelled = allOrders.filter(order =>
        normalizeStatus(order.order_status) === "cancelled"
    ).length;

    const active = total - delivered - cancelled;

    setText("totalOrders", total);
    setText("activeOrders", active);
    setText("deliveredOrders", delivered);
}

/* =========================================
   ORDER CARD HTML
========================================= */

function orderCardHTML(order) {
    const items = order.order_items || [];

    const statusClass = getStatusClass(order.order_status);

    const itemsHTML = items.map(item => `
        <div class="order-product">
            <div>
                <strong>${escapeHTML(item.product_name)}</strong>
                <small>Quantity: ${Number(item.quantity || 0)}</small>
            </div>

            <span>${escapeHTML(formatCurrency(item.line_total))}</span>
        </div>
    `).join("");

    return `
        <article class="order-card">

            <div class="order-top">
                <div>
                    <div class="order-number">
                        Order #${escapeHTML(order.id)}
                    </div>

                    <div class="order-date">
                        ${escapeHTML(formatDate(order.created_at))}
                    </div>
                </div>

                <span class="order-badge ${statusClass}">
                    ${escapeHTML(getOrderStatusLabel(order.order_status))}
                </span>
            </div>

            <div class="order-content">

                ${itemsHTML || "<p>Order item details unavailable.</p>"}

                <div class="order-footer">
                    <div>
                        <span class="order-total">
                            ${escapeHTML(formatCurrency(order.total_amount))}
                        </span>

                        <small>
                            Payment: ${escapeHTML(order.payment_status || "Not specified")}
                        </small>
                    </div>

                    <button
                        type="button"
                        class="button-secondary"
                        data-track-id="${escapeHTML(order.id)}"
                    >
                        Track Order
                    </button>
                </div>

            </div>
        </article>
    `;
}

/* =========================================
   RECENT ORDERS
========================================= */

function renderRecentOrders() {
    const container = getElement("recentOrders");
    if (!container) return;

    const recent = allOrders.slice(0, 3);

    if (!recent.length) {
        container.innerHTML = `
            <div class="empty-state">
                <strong>No recent orders yet.</strong>
                Your purchases will appear here after you place your first order.
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="order-list">
            ${recent.map(orderCardHTML).join("")}
        </div>
    `;

    attachTrackButtons(container);
}

/* =========================================
   ALL ORDERS
========================================= */

function renderOrders(orders) {
    const container = getElement("ordersContainer");
    if (!container) return;

    if (!orders.length) {
        container.innerHTML = `
            <div class="empty-state">
                <strong>No orders found.</strong>
                Your purchases will appear here after you place your first order.
            </div>
        `;
        return;
    }

    container.innerHTML = orders.map(orderCardHTML).join("");

    attachTrackButtons(container);
}

function showOrdersError(message) {
    const errorHTML = `
        <div class="orders-message">
            <strong>Unable to load orders.</strong>
            ${escapeHTML(message)}
        </div>
    `;

    const container = getElement("ordersContainer");
    const recent = getElement("recentOrders");

    if (container) container.innerHTML = errorHTML;
    if (recent) recent.innerHTML = errorHTML;
}

/* =========================================
   TRACK BUTTONS
========================================= */

function attachTrackButtons(container) {
    container.querySelectorAll("[data-track-id]").forEach(button => {
        button.addEventListener("click", () => {
            const orderId = button.dataset.trackId;

            const input = getElement("trackOrderId");
            if (input) input.value = orderId;

            openTab("track");
            displayTracking(orderId);
        });
    });
}

/* =========================================
   SEARCH AND FILTER
========================================= */

function setupOrderSearch() {
    const searchInput = getElement("orderSearch");
    const statusFilter = getElement("orderStatusFilter");

    if (searchInput) {
        searchInput.addEventListener("input", filterOrders);
    }

    if (statusFilter) {
        statusFilter.addEventListener("change", filterOrders);
    }
}

function filterOrders() {
    const search = (
        getElement("orderSearch")?.value || ""
    ).toLowerCase().trim();

    const selectedStatus = (
        getElement("orderStatusFilter")?.value || "all"
    ).toLowerCase();

    const filtered = allOrders.filter(order => {
        const status = normalizeStatus(order.order_status);

        const matchesSearch =
            String(order.id).toLowerCase().includes(search) ||
            String(order.order_status || "").toLowerCase().includes(search) ||
            String(order.payment_status || "").toLowerCase().includes(search) ||
            (order.order_items || []).some(item =>
                String(item.product_name || "").toLowerCase().includes(search)
            );

        let matchesStatus = true;

        if (selectedStatus === "active") {
            matchesStatus = status !== "delivered" && status !== "cancelled";
        } else if (selectedStatus !== "all") {
            matchesStatus = status === selectedStatus;
        }

        return matchesSearch && matchesStatus;
    });

    renderOrders(filtered);
}

/* =========================================
   ORDER TRACKING
========================================= */

function setupOrderTracking() {
    const form = getElement("trackOrderForm");
    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();

        const orderId = getElement("trackOrderId").value.trim();

        if (!orderId) {
            showTrackingMessage("Please enter your order ID.");
            return;
        }

        displayTracking(orderId);
    });
}

function displayTracking(orderId) {
    const order = allOrders.find(item =>
        String(item.id).toLowerCase() === String(orderId).toLowerCase()
    );

    if (!order) {
        showTrackingMessage(
            "Order not found. Please check your order ID."
        );
        return;
    }

    renderTracking(order);
}

function showTrackingMessage(message) {
    const result = getElement("trackingResult");
    if (!result) return;

    result.innerHTML = `
        <div class="orders-message">
            ${escapeHTML(message)}
        </div>
    `;
}

function renderTracking(order) {
    const result = getElement("trackingResult");
    if (!result) return;

    const status = normalizeStatus(order.order_status);

    const steps = [
        { key: "pending", label: "Order Placed" },
        { key: "confirmed", label: "Confirmed" },
        { key: "processing", label: "Processing" },
        { key: "shipped", label: "Shipped" },
        { key: "out_for_delivery", label: "Out for Delivery" },
        { key: "delivered", label: "Delivered" }
    ];

    const statusIndexes = {
        pending: 0,
        confirmed: 1,
        processing: 2,
        shipped: 3,
        out_for_delivery: 4,
        delivered: 5
    };

    const currentIndex = statusIndexes[status] ?? 0;

    let timelineHTML = "";

    if (status === "cancelled") {
        timelineHTML = `
            <div class="orders-message">
                This order has been cancelled.
            </div>
        `;
    } else {
        timelineHTML = `
            <div class="timeline">
                ${steps.map((step, index) => {
                    const done = index <= currentIndex;

                    return `
                        <div class="timeline-step ${done ? "done" : ""}">
                            <strong>${step.label}</strong>
                            ${index === currentIndex
                                ? "<small>Current recorded status</small>"
                                : ""}
                        </div>
                    `;
                }).join("")}
            </div>
        `;
    }

    const itemsHTML = (order.order_items || []).map(item => `
        <div class="order-product">
            <div>
                <strong>${escapeHTML(item.product_name)}</strong>
                <small>Quantity: ${Number(item.quantity || 0)}</small>
            </div>

            <span>${escapeHTML(formatCurrency(item.line_total))}</span>
        </div>
    `).join("");

    result.innerHTML = `
        <div class="panel tracking-summary">

            <div class="order-top">
                <div>
                    <span class="order-number">
                        Order #${escapeHTML(order.id)}
                    </span>

                    <div class="order-date">
                        ${escapeHTML(formatDate(order.created_at))}
                    </div>
                </div>

                <span class="order-badge ${getStatusClass(status)}">
                    ${escapeHTML(getOrderStatusLabel(status))}
                </span>
            </div>

            <h3>Order Progress</h3>

            ${timelineHTML}

            <h3>Order Items</h3>

            ${itemsHTML || "<p>Item details unavailable.</p>"}

            <div class="order-footer">
                <span>Order Total</span>
                <strong class="order-total">
                    ${escapeHTML(formatCurrency(order.total_amount))}
                </strong>
            </div>

            <p class="form-note">
                This timeline represents the current recorded order status.
                It is not a live courier GPS tracker or a historical record
                of every status change.
            </p>

            <p class="form-note">
                Last updated: ${escapeHTML(formatDate(order.updated_at))}
            </p>

        </div>
    `;
}

/* =========================================
   LOGOUT
========================================= */

function setupLogout() {
    const button = getElement("logoutButton");
    if (!button) return;

    button.addEventListener("click", async () => {
        button.disabled = true;
        button.textContent = "Logging out...";

        try {
            await window.BAHCELIA_AUTH.logout();

        } catch (error) {
            console.error("Logout error:", error);

            button.disabled = false;
            button.textContent = "Logout";

            showMessage("Could not log out. Please try again.", "error");
        }
    });
}
