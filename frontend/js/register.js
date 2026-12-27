
const registerForm = document.getElementById("registerForm");

const fields = {
    fullName: document.getElementById("fullName"),
    email: document.getElementById("email"),
    phone: document.getElementById("phone"),
    countryCode: document.getElementById("countryCode"),
    address: document.getElementById("address"),
    password: document.getElementById("password"),
    confirmPassword: document.getElementById("confirmPassword")
};

const errors = {
    name: document.getElementById("nameError"),
    email: document.getElementById("emailError"),
    phone: document.getElementById("phoneError"),
    address: document.getElementById("addressError"),
    password: document.getElementById("passwordError"),
    confirm: document.getElementById("confirmError")
};

const formStatus = document.getElementById("formStatus");


// Show error

function showError(input, errorElement, message) {
    input.classList.add("invalid");
    input.classList.remove("valid");
    errorElement.textContent = message;
}


// Clear error

function clearError(input, errorElement) {
    input.classList.remove("invalid");
    input.classList.add("valid");
    errorElement.textContent = "";
}


// Name Validation

function validateName() {
    const name = fields.fullName.value.trim();

    if (!/^[A-Za-z]{3,20}$/.test(name)) {
        showError(
            fields.fullName,
            errors.name,
            "Name must contain 3–20 English letters only."
        );
        return false;
    }

    clearError(fields.fullName, errors.name);
    return true;
}


// Email Validation

function validateEmail() {
    const email = fields.email.value.trim();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (email.length > 23 || !emailPattern.test(email)) {
        showError(
            fields.email,
            errors.email,
            "Enter a valid email (maximum 23 characters)."
        );
        return false;
    }

    clearError(fields.email, errors.email);
    return true;
}


// Phone Validation

function validatePhone() {
    const phone = fields.phone.value.trim();

    if (!/^\d{10}$/.test(phone)) {
        showError(
            fields.phone,
            errors.phone,
            "Phone number must contain exactly 10 digits."
        );
        return false;
    }

    clearError(fields.phone, errors.phone);
    return true;
}


// Address Validation

function validateAddress() {
    const address = fields.address.value.trim();

    if (address.length < 5 || address.length > 55) {
        showError(
            fields.address,
            errors.address,
            "Address must be between 5 and 55 characters."
        );
        return false;
    }

    clearError(fields.address, errors.address);
    return true;
}


// Password Requirements

function updateChecklist() {
    const password = fields.password.value;

    const checks = {
        length: password.length >= 8 && password.length <= 12,
        lower: /[a-z]/.test(password),
        upper: /[A-Z]/.test(password),
        number: /[0-9]/.test(password),
        special: /[^A-Za-z0-9]/.test(password)
    };

    const checklist = [
        ["lengthCheck", checks.length, "8–12 characters"],
        ["lowerCheck", checks.lower, "One lowercase letter"],
        ["upperCheck", checks.upper, "One uppercase letter"],
        ["numberCheck", checks.number, "One number"],
        ["specialCheck", checks.special, "One special character"]
    ];

    checklist.forEach(([id, passed, label]) => {
        const element = document.getElementById(id);

        element.textContent = `${passed ? "✓" : "✕"} ${label}`;
        element.classList.toggle("checked", passed);
    });

    return Object.values(checks).every(Boolean);
}


// Password Validation

function validatePassword() {
    const isValid = updateChecklist();

    if (!isValid) {
        showError(
            fields.password,
            errors.password,
            "Please meet all password requirements."
        );
        return false;
    }

    clearError(fields.password, errors.password);
    return true;
}


// Confirm Password Validation

function validateConfirmPassword() {
    const password = fields.password.value;
    const confirmPassword = fields.confirmPassword.value;

    if (!confirmPassword || password !== confirmPassword) {
        showError(
            fields.confirmPassword,
            errors.confirm,
            "Passwords do not match."
        );
        return false;
    }

    clearError(fields.confirmPassword, errors.confirm);
    return true;
}


// Only allow digits in phone field

fields.phone.addEventListener("input", () => {
    fields.phone.value = fields.phone.value
        .replace(/\D/g, "")
        .slice(0, 10);

    validatePhone();
});


// Address Character Counter

fields.address.addEventListener("input", () => {
    const length = fields.address.value.length;

    document.getElementById("addressCounter").textContent =
        `${length}/55`;

    validateAddress();
});


// Live validation

fields.fullName.addEventListener("input", validateName);
fields.email.addEventListener("input", validateEmail);
fields.password.addEventListener("input", () => {
    validatePassword();

    if (fields.confirmPassword.value) {
        validateConfirmPassword();
    }
});

fields.confirmPassword.addEventListener(
    "input",
    validateConfirmPassword
);


// Show / Hide Password

document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", () => {
        const target = document.getElementById(button.dataset.target);

        if (target.type === "password") {
            target.type = "text";
            button.textContent = "Hide";
        } else {
            target.type = "password";
            button.textContent = "Show";
        }
    });
});


// Form Submission

registerForm.addEventListener("submit", event => {
    event.preventDefault();

    const isNameValid = validateName();
    const isEmailValid = validateEmail();
    const isPhoneValid = validatePhone();
    const isAddressValid = validateAddress();
    const isPasswordValid = validatePassword();
    const isConfirmValid = validateConfirmPassword();

    const isFormValid =
        isNameValid &&
        isEmailValid &&
        isPhoneValid &&
        isAddressValid &&
        isPasswordValid &&
        isConfirmValid;

    if (!isFormValid) {
        formStatus.textContent =
            "Please correct the errors before continuing.";

        formStatus.style.color = "#D93636";

        return;
    }

    formStatus.textContent =
        "All details are valid! Supabase account creation is our next step.";

    formStatus.style.color = "#26834B";

    console.log("Registration form validation successful.");
});
