import os

from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS
from flask_smorest import Api

from app.cache_service import init_redis
from app.errors import register_error_handlers
from app.extensions import db, jwt


def create_app(config_name: str | None = None) -> Flask:
    load_dotenv()
    config_name = config_name or os.environ.get("FLASK_ENV", "development")
    from config import config_by_name

    cfg = config_by_name.get(config_name, config_by_name["default"])

    app = Flask(__name__)
    app.config.from_object(cfg)

    _cors = os.environ.get("CORS_ORIGINS")
    _origins: str | list[str] = (
        [o.strip() for o in _cors.split(",") if o.strip()] if _cors else "*"
    )
    CORS(app, resources={r"/api/*": {"origins": _origins}}, supports_credentials=False)

    instance_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "instance")
    os.makedirs(instance_dir, exist_ok=True)

    db.init_app(app)
    jwt.init_app(app)
    init_redis(app)

    @jwt.unauthorized_loader
    def _unauthorized(reason: str):
        return jsonify({"error": "Unauthorized", "message": reason}), 401

    @jwt.invalid_token_loader
    def _invalid_token(reason: str):
        return jsonify({"error": "Invalid token", "message": reason}), 401

    @jwt.expired_token_loader
    def _expired_token(_jwt_header, _jwt_payload):
        return jsonify({"error": "Token has expired."}), 401

    @jwt.revoked_token_loader
    def _revoked_token(_jwt_header, _jwt_payload):
        return jsonify({"error": "Token has been revoked."}), 401

    api = Api(app)

    api_prefix = "/api"
    from app.resources.auth import blp as auth_blp
    from app.resources.categories import blp as categories_blp
    from app.resources.comments import blp as comments_blp
    from app.resources.posts import blp as posts_blp
    from app.resources.search import blp as search_blp

    api.register_blueprint(auth_blp, url_prefix=f"{api_prefix}/auth")
    api.register_blueprint(categories_blp, url_prefix=f"{api_prefix}/categories")
    api.register_blueprint(posts_blp, url_prefix=f"{api_prefix}/posts")
    api.register_blueprint(comments_blp, url_prefix=api_prefix)
    api.register_blueprint(search_blp, url_prefix=f"{api_prefix}/search")

    register_error_handlers(app)

    @app.route("/health")
    def health():
        return {"status": "ok"}

    with app.app_context():
        db.create_all()

    return app
