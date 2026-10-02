"""Notes slice: a per-book reading journal."""
from flask import Blueprint

bp = Blueprint("notes", __name__, url_prefix="/api")
