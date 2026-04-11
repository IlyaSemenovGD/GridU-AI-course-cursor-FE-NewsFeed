from flask import current_app, jsonify, request
from flask.views import MethodView
from flask_jwt_extended import get_jwt_identity, jwt_required
from flask_smorest import Blueprint
from sqlalchemy.orm import selectinload

from app.cache_service import (
    cache_get_json,
    cache_set_json,
    invalidate_all_post_related,
    invalidate_post_lists_and_search,
    make_detail_key,
    make_list_key,
    make_mine_key,
)
from app.errors import ApiError
from app.extensions import db
from app.models import Post
from app.schemas import PostCreateSchema, PostListResponseSchema, PostSchema, PostUpdateSchema
from app.utils import optional_user_id, paginate_query, post_query_with_relations, resolve_category_ids

blp = Blueprint("posts", __name__, description="Blog posts")


def _list_ttl() -> int:
    return int(current_app.config.get("CACHE_TTL_SECONDS", 300))


@blp.route("")
class PostCollection(MethodView):
    @blp.response(200, PostListResponseSchema)
    def get(self):
        """List published posts with pagination and optional filters."""
        page = int(request.args.get("page", 1))
        per_page = int(request.args.get("per_page", 20))
        category_id = request.args.get("category_id", type=int)
        author_id = request.args.get("author_id", type=int)
        if page < 1 or per_page < 1 or per_page > 100:
            raise ApiError("Invalid pagination parameters.", 400)

        cache_key = make_list_key(page, per_page, category_id, author_id)
        cached = cache_get_json(cache_key)
        if cached is not None:
            return jsonify(cached)

        q = post_query_with_relations().filter(Post.is_published.is_(True))
        if category_id is not None:
            q = q.filter(Post.categories.any(id=category_id))
        if author_id is not None:
            q = q.filter(Post.author_id == author_id)
        q = q.order_by(Post.updated_at.desc())
        items, meta = paginate_query(q, page, per_page)
        cache_set_json(
            cache_key,
            {"items": PostSchema(many=True).dump(items), "meta": meta},
            _list_ttl(),
        )
        return {"items": items, "meta": meta}

    @jwt_required()
    @blp.arguments(PostCreateSchema)
    @blp.response(201, PostSchema)
    def post(self, data):
        uid = int(get_jwt_identity())
        if Post.query.filter_by(slug=data["slug"]).first():
            raise ApiError("Post slug already exists.", 409)
        cats = resolve_category_ids(data.get("category_ids") or [])
        post = Post(
            title=data["title"],
            slug=data["slug"],
            content=data["content"],
            is_published=data.get("is_published", False),
            author_id=uid,
        )
        post.categories = cats
        db.session.add(post)
        db.session.commit()
        invalidate_post_lists_and_search()
        post = post_query_with_relations().filter_by(id=post.id).first()
        return post


@blp.route("/<int:post_id>")
class PostDetail(MethodView):
    @blp.response(200, PostSchema)
    def get(self, post_id):
        viewer = optional_user_id()
        viewer_key = str(viewer) if viewer is not None else "anon"
        detail_key = make_detail_key(post_id, viewer_key)
        cached = cache_get_json(detail_key)
        if cached is not None:
            return jsonify(cached)

        post = post_query_with_relations().filter_by(id=post_id).first()
        if not post:
            raise ApiError("Post not found.", 404)
        if not post.is_published:
            if viewer is None or viewer != post.author_id:
                raise ApiError("Post not found.", 404)
        cache_set_json(detail_key, PostSchema().dump(post), _list_ttl())
        return post

    @jwt_required()
    @blp.arguments(PostUpdateSchema)
    @blp.response(200, PostSchema)
    def patch(self, data, post_id):
        uid = int(get_jwt_identity())
        post = Post.query.options(selectinload(Post.categories)).filter_by(id=post_id).first()
        if not post:
            raise ApiError("Post not found.", 404)
        if post.author_id != uid:
            raise ApiError("Forbidden.", 403)
        if "slug" in data and data["slug"] != post.slug:
            if Post.query.filter(Post.slug == data["slug"], Post.id != post_id).first():
                raise ApiError("Post slug already exists.", 409)
        for field in ("title", "slug", "content", "is_published"):
            if field in data:
                setattr(post, field, data[field])
        if "category_ids" in data:
            post.categories = resolve_category_ids(data["category_ids"])
        db.session.commit()
        invalidate_all_post_related(post_id)
        post = post_query_with_relations().filter_by(id=post.id).first()
        return post

    @jwt_required()
    @blp.response(204)
    def delete(self, post_id):
        uid = int(get_jwt_identity())
        post = db.session.get(Post, post_id)
        if not post:
            raise ApiError("Post not found.", 404)
        if post.author_id != uid:
            raise ApiError("Forbidden.", 403)
        db.session.delete(post)
        db.session.commit()
        invalidate_all_post_related(post_id)
        return None


@blp.route("/mine")
class MyPosts(MethodView):
    @jwt_required()
    @blp.response(200, PostListResponseSchema)
    def get(self):
        uid = int(get_jwt_identity())
        page = int(request.args.get("page", 1))
        per_page = int(request.args.get("per_page", 20))
        if page < 1 or per_page < 1 or per_page > 100:
            raise ApiError("Invalid pagination parameters.", 400)

        cache_key = make_mine_key(uid, page, per_page)
        cached = cache_get_json(cache_key)
        if cached is not None:
            return jsonify(cached)

        q = post_query_with_relations().filter(Post.author_id == uid).order_by(Post.updated_at.desc())
        items, meta = paginate_query(q, page, per_page)
        cache_set_json(
            cache_key,
            {"items": PostSchema(many=True).dump(items), "meta": meta},
            _list_ttl(),
        )
        return {"items": items, "meta": meta}
