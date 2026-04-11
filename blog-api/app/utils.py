from __future__ import annotations

from sqlalchemy import or_, select
from sqlalchemy.orm import selectinload

from app.extensions import db
from app.models import Category, Comment, Post


def optional_user_id() -> int | None:
    from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

    verify_jwt_in_request(optional=True)
    ident = get_jwt_identity()
    return int(ident) if ident is not None else None


def paginate_query(query, page: int, per_page: int):
    total = query.count()
    items = query.offset((page - 1) * per_page).limit(per_page).all()
    pages = (total + per_page - 1) // per_page if per_page else 0
    return items, {"page": page, "per_page": per_page, "total": total, "pages": pages}


def post_query_with_relations():
    return Post.query.options(
        selectinload(Post.author),
        selectinload(Post.categories),
    )


def resolve_category_ids(category_ids: list[int]) -> list[Category]:
    if not category_ids:
        return []
    cats = db.session.scalars(select(Category).where(Category.id.in_(category_ids))).all()
    found = {c.id for c in cats}
    missing = set(category_ids) - found
    if missing:
        from app.errors import ApiError

        raise ApiError(f"Unknown category id(s): {sorted(missing)}", 400)
    return list(cats)


def search_posts_query(q: str, category_id: int | None):
    term = f"%{q.strip()}%"
    pq = post_query_with_relations().filter(
        Post.is_published.is_(True),
        or_(Post.title.ilike(term), Post.content.ilike(term)),
    )
    if category_id is not None:
        pq = pq.filter(Post.categories.any(id=category_id))
    return pq.order_by(Post.updated_at.desc())


def comment_query_for_post(post_id: int):
    return (
        Comment.query.filter_by(post_id=post_id)
        .options(selectinload(Comment.author))
        .order_by(Comment.created_at.asc())
    )
