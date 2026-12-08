"""
Centralized, structured error handling.

Every error response across the whole API — validation failures, auth
failures, not-found, conflicts, oversized uploads, unmatched routes, and
truly unexpected exceptions — comes back in the same shape:

    { "error": { "code": "<short_code>", "message": "<human message>" } }

so API consumers can branch on `error.code` instead of parsing message
text, and nothing (a stray stack trace, a raw exception message) ever
leaks to the client for unexpected failures.
"""

from flask import jsonify


class AppError(Exception):
    """Base class for all expected, intentionally-raised API errors.

    Route/service code raises a specific subclass; the handler registered
    in register_error_handlers() turns it into the structured JSON shape
    above with the right HTTP status.
    """
    status_code = 500
    code = "internal_error"

    def __init__(self, message, status_code=None, code=None):
        super().__init__(message)
        self.message = message
        if status_code is not None:
            self.status_code = status_code
        if code is not None:
            self.code = code


class ValidationError(AppError):
    """The request itself is malformed or missing required fields."""
    status_code = 400
    code = "validation_error"


class UnauthorizedError(AppError):
    """Missing, malformed, invalid, or expired authentication."""
    status_code = 401
    code = "unauthorized"


class NotFoundError(AppError):
    """The requested resource does not exist."""
    status_code = 404
    code = "not_found"


class ConflictError(AppError):
    """The request conflicts with existing data (e.g. a duplicate ID)."""
    status_code = 409
    code = "conflict"


def register_error_handlers(app):
    @app.errorhandler(AppError)
    def handle_app_error(err):
        return jsonify({"error": {"code": err.code, "message": err.message}}), err.status_code

    @app.errorhandler(413)
    def handle_too_large(err):
        return jsonify({
            "error": {"code": "payload_too_large", "message": "Uploaded file is too large (10MB max)"}
        }), 413

    @app.errorhandler(404)
    def handle_not_found(err):
        # Flask's own 404 for a URL that matches no route at all
        # (distinct from our NotFoundError, which is for a missing record).
        return jsonify({
            "error": {"code": "not_found", "message": "The requested endpoint does not exist"}
        }), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(err):
        return jsonify({
            "error": {"code": "method_not_allowed", "message": "This HTTP method isn't supported on this endpoint"}
        }), 405

    @app.errorhandler(Exception)
    def handle_unexpected(err):
        # Last resort: something genuinely unanticipated happened. Log it
        # server-side for debugging, but never leak internals to the client.
        app.logger.exception(err)
        return jsonify({
            "error": {"code": "internal_error", "message": "An unexpected error occurred"}
        }), 500
