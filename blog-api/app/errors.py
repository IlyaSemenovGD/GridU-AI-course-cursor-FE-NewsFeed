from flask import jsonify


class ApiError(Exception):
    """Structured API error with HTTP status code."""

    def __init__(self, message: str, status_code: int = 400, payload: dict | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.payload = payload or {}

    def to_dict(self):
        body = {"error": self.message, **self.payload}
        return body


def register_error_handlers(app):
    @app.errorhandler(ApiError)
    def handle_api_error(err: ApiError):
        response = jsonify(err.to_dict())
        response.status_code = err.status_code
        return response

    @app.errorhandler(404)
    def not_found(_e):
        return jsonify({"error": "Resource not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_e):
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(422)
    def unprocessable(_e):
        # Marshmallow / webargs often use 422; keep payload JSON-serializable.
        return jsonify({"error": "Validation failed."}), 422

    @app.errorhandler(500)
    def internal_error(_e):
        return jsonify({"error": "Internal server error."}), 500
