"""Books slice: CRUD, progress, search/filter, and the genre list."""
from flask import Blueprint

bp = Blueprint("books", __name__, url_prefix="/api")
