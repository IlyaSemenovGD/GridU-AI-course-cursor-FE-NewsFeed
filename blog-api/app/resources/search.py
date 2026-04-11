from flask import current_app, jsonify
from flask.views import MethodView
from flask_smorest import Blueprint

from app.cache_service import cache_get_json, cache_set_json, make_search_key
from app.errors import ApiError
from app.schemas import PostListResponseSchema, PostSchema, SearchQuerySchema

from app.utils import paginate_query, search_posts_query

blp = Blueprint("search", __name__, description="Search published posts")


def _search_ttl() -> int:
    return int(current_app.config.get("CACHE_TTL_SECONDS", 300))


@blp.route("")
class SearchPosts(MethodView):
    @blp.arguments(SearchQuerySchema, location="query")
    @blp.response(200, PostListResponseSchema)
    def get(self, args):
        q = (args.get("q") or "").strip()
        if not q:
            raise ApiError("Query parameter 'q' is required.", 400)
        category_id = args.get("category_id")
        page = args.get("page") or 1
        per_page = args.get("per_page") or 20
        cache_key = make_search_key(q, category_id, page, per_page)
        cached = cache_get_json(cache_key)
        if cached is not None:
            return jsonify(cached)

        pq = search_posts_query(q, category_id)
        items, meta = paginate_query(pq, page, per_page)
        cache_set_json(
            cache_key,
            {"items": PostSchema(many=True).dump(items), "meta": meta},
            _search_ttl(),
        )
        return {"items": items, "meta": meta}
