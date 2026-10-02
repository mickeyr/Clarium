"""Auth slice: password hashing (ADR-0001), server-side sessions (ADR-0002), and auth routes."""
from flask import Blueprint, Flask

bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def init_app(app: Flask) -> None:
    app.register_blueprint(bp)
