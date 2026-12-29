
from pathlib import Path
from functools import wraps
from urllib.parse import urlparse
import os
import re

from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv
from supabase import create_client


# --------------------------------------------------
# 1. ENVIRONMENT CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
ENV_FILE = BASE_DIR / ".env"

# Load local .env when available.
# On Vercel, environment variables come from project settings.
load_dotenv(dotenv_path=ENV_FILE, override=True)

SUPABASE_URL = (
    os.getenv("SUPABASE_URL") or ""
).strip().rstrip("/")

SUPABASE_SERVICE_ROLE_KEY = (
    os.getenv("SUPABASE_SERVICE_ROLE_KEY") or ""
).strip()


# --------------------------------------------------
# 2. FLASK APP
# --------------------------------------------------

app = Flask(__name__)

# Add deployed frontend URL in FRONTEND_URL.
# Multiple URLs can be separated with commas in CORS_ORIGINS.

allowed_origins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500"
]

extra_origins = os.getenv("CORS_ORIGINS", "")
frontend_url = os.getenv("FRONTEND_URL", "")

for origin in [frontend_url, *extra_origins.split(",")]:
    origin = origin.strip().rstrip("/")

    if origin and origin not in allowed_origins:
        allowed_origins.append(origin)


CORS(
    app,
    resources={
        r"/api/*": {
            "origins": allowed_origins,
            "allow_headers": [
                "Content-Type",
                "Authorization"
            ],
            "methods": [
                "GET",
                "POST",
                "PATCH",
                "DELETE",
                "OPTIONS"
            ]
        }
    }
)


# --------------------------------------------------
# 3. SUPABASE CONNECTION
# --------------------------------------------------

supabase = None
supabase_error = None


def connect_supabase():

    global supabase, supabase_error

    if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
        supabase_error = "Supabase environment variables are missing."
        app.logger.error(supabase_error)
        return

    parsed_url = urlparse(SUPABASE_URL)

    if parsed_url.scheme != "https" or not parsed_url.netloc:
        supabase_error = "SUPABASE_URL is not a valid HTTPS URL."
        app.logger.error(supabase_error)
        return

    try:
        supabase = create_client(
            SUPABASE_URL,
            SUPABASE_SERVICE_ROLE_KEY
        )

        supabase_error = None
        app.logger.info("Supabase client initialized successfully.")

    except Exception:
        supabase = None
        supabase_error = "Could not initialize Supabase client."
        app.logger.exception(supabase_error)


connect_supabase()


# --------------------------------------------------
# 4. ADMIN AUTHENTICATION
# --------------------------------------------------

def admin_required(func):

    @wraps(func)
    def wrapper(*args, **kwargs):

        if supabase is None:
            return jsonify({
                "success": False,
                "message": "Supabase server configuration is unavailable."
            }), 503

        auth_header = request.headers.get(
            "Authorization", ""
        )

        if not auth_header.startswith("Bearer "):
            return jsonify({
                "success": False,
                "message": "Authentication required."
            }), 401

        token = auth_header.split(" ", 1)[1].strip()

        if not token:
            return jsonify({
                "success": False,
                "message": "Invalid access token."
            }), 401

        try:
            auth_response = supabase.auth.get_user(token)
            user = auth_response.user

            if not user:
                return jsonify({
                    "success": False,
                    "message": "Invalid user session."
                }), 401

            profile_response = (
                supabase.table("profiles")
                .select("role")
                .eq("id", user.id)
                .single()
                .execute()
            )

            profile = profile_response.data

            if not profile or profile.get("role") != "admin":
                return jsonify({
                    "success": False,
                    "message": "Admin access only."
                }), 403

        except Exception:
            app.logger.exception("Admin authentication failed.")

            return jsonify({
                "success": False,
                "message": "Authentication failed. Please sign in again."
            }), 401

        return func(*args, **kwargs)

    return wrapper


# --------------------------------------------------
# 5. HOME ROUTE
# --------------------------------------------------

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "success": True,
        "message": "Welcome to Bahcelia Studio API",
        "brand": "Bahcelia Studio"
    })


# --------------------------------------------------
# 6. HEALTH CHECK
# --------------------------------------------------

@app.route("/api/health", methods=["GET"])
def health():

    return jsonify({
        "success": True,
        "status": "healthy",
        "message": "Bahcelia Studio backend is running!",
        "env_file_found": ENV_FILE.exists(),
        "supabase_configured": supabase is not None,
        "supabase_error": supabase_error
    })


# --------------------------------------------------
# 7. ADMIN DASHBOARD OVERVIEW
# --------------------------------------------------

@app.route("/api/admin/overview", methods=["GET"])
@admin_required
def admin_overview():

    try:
        products = (
            supabase.table("products")
            .select(
                "id,name,price,stock_quantity,"
                "low_stock_threshold,is_active"
            )
            .execute()
            .data
        )

        orders = (
            supabase.table("orders")
            .select(
                "id,total_amount,payment_status,"
                "order_status,created_at"
            )
            .order("created_at", desc=True)
            .limit(1000)
            .execute()
            .data
        )

        total_products = len(products)
        total_orders = len(orders)

        low_stock = sum(
            1 for product in products
            if product.get("is_active", True)
            and product.get("stock_quantity", 0) > 0
            and product.get("stock_quantity", 0)
            <= product.get("low_stock_threshold", 5)
        )

        out_of_stock = sum(
            1 for product in products
            if product.get("is_active", True)
            and product.get("stock_quantity", 0) == 0
        )

        paid_orders = [
            order for order in orders
            if order.get("payment_status") == "paid"
        ]

        revenue = sum(
            float(order.get("total_amount") or 0)
            for order in paid_orders
        )

        return jsonify({
            "success": True,
            "data": {
                "total_products": total_products,
                "total_orders": total_orders,
                "paid_orders": len(paid_orders),
                "revenue": round(revenue, 2),
                "low_stock_products": low_stock,
                "out_of_stock_products": out_of_stock,
                "recent_orders": orders[:5]
            }
        })

    except Exception:
        app.logger.exception("Dashboard overview failed.")

        return jsonify({
            "success": False,
            "message": "Could not load dashboard overview."
        }), 500


# --------------------------------------------------
# 8. ADMIN PRODUCTS
# --------------------------------------------------

@app.route("/api/admin/products", methods=["GET"])
@admin_required
def admin_products():

    try:
        response = (
            supabase.table("products")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )

        return jsonify({
            "success": True,
            "data": response.data
        })

    except Exception:
        app.logger.exception("Products API failed.")

        return jsonify({
            "success": False,
            "message": "Could not load products."
        }), 500


# --------------------------------------------------
# 9. ADMIN ORDERS
# --------------------------------------------------

@app.route("/api/admin/orders", methods=["GET"])
@admin_required
def admin_orders():

    try:
        response = (
            supabase.table("orders")
            .select("*")
            .order("created_at", desc=True)
            .limit(200)
            .execute()
        )

        return jsonify({
            "success": True,
            "data": response.data
        })

    except Exception:
        app.logger.exception("Orders API failed.")

        return jsonify({
            "success": False,
            "message": "Could not load orders."
        }), 500


# --------------------------------------------------
# 10. ADMIN INVENTORY
# --------------------------------------------------

@app.route("/api/admin/inventory", methods=["GET"])
@admin_required
def admin_inventory():

    try:
        response = (
            supabase.table("inventory_movements")
            .select("*")
            .order("created_at", desc=True)
            .limit(200)
            .execute()
        )

        return jsonify({
            "success": True,
            "data": response.data
        })

    except Exception:
        app.logger.exception("Inventory API failed.")

        return jsonify({
            "success": False,
            "message": "Could not load inventory history."
        }), 500


# Prices are decided here, never taken from the browser.
CATALOG = {'Monstera Deliciosa': 3500, 'Indoor Green Collection': 2800, 'Botanical Display': 4200, 'Snake Plant': 1800, 'Money Plant': 950, 'Ceramic Pot': 1200, 'Terracotta Pot': 650, 'Tomato Seeds': 150, 'Mint Seeds': 150, 'Name Pot': 2200, 'Message Pot': 2400, 'Grow Bag 12 inch': 250, 'Grow Bag 18 inch': 400, 'Potting Soil': 500, 'Watering Can': 900}
SHIPPING_FEE = 250


@app.route("/api/orders", methods=["POST"])
def create_order():
    if supabase is None:
        return jsonify(success=False, message="Ordering is unavailable right now."), 503

    token = request.headers.get("Authorization", "").removeprefix("Bearer ").strip()
    try:
        user = supabase.auth.get_user(token).user if token else None
    except Exception:
        user = None
    if not user:
        return jsonify(success=False, message="Please sign in to place your order."), 401

    body = request.get_json(silent=True) or {}
    name, phone, address = (str(body.get(k, "")).strip() for k in ("name", "phone", "address"))
    if len(name) < 2 or not re.fullmatch(r"\+?\d{10,13}", phone) or not 10 <= len(address) <= 250:
        return jsonify(success=False, message="Check your name, phone number and full address."), 400

    lines = []
    try:
        for item in body["items"]:
            product, quantity = item["name"], int(item["quantity"])
            price = CATALOG[product]
            if not 1 <= quantity <= 20:
                raise ValueError
            lines.append(dict(product_name=product, quantity=quantity,
                              unit_price=price, line_total=price * quantity))
    except (KeyError, TypeError, ValueError):
        return jsonify(success=False, message="Your cart has an invalid item or quantity."), 400
    if not lines:
        return jsonify(success=False, message="Your cart is empty."), 400

    subtotal = sum(line["line_total"] for line in lines)
    order_id = None
    try:
        order = supabase.table("orders").insert(dict(
            user_id=user.id, customer_name=name, email=user.email, phone=phone,
            shipping_address=address, subtotal=subtotal, shipping_fee=SHIPPING_FEE,
            total_amount=subtotal + SHIPPING_FEE,
            payment_status="pending", order_status="pending")).execute()
        order_id = order.data[0]["id"]
        supabase.table("order_items").insert(
            [dict(line, order_id=order_id) for line in lines]).execute()
    except Exception:
        app.logger.exception("Order creation failed.")
        if order_id:
            supabase.table("orders").delete().eq("id", order_id).execute()
        return jsonify(success=False, message="Could not place your order. Please try again."), 500

    return jsonify(success=True, order_id=order_id), 201


# --------------------------------------------------
# 11. LOCAL DEVELOPMENT SERVER
# --------------------------------------------------

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
