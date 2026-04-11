from flask.views import MethodView
from flask_jwt_extended import get_jwt_identity, jwt_required
from flask_smorest import Blueprint

from app.cache_service import invalidate_post_detail
from app.errors import ApiError
from app.extensions import db
from sqlalchemy.orm import selectinload

from app.models import Comment, Post
from app.schemas import CommentCreateSchema, CommentSchema, CommentUpdateSchema
from app.utils import comment_query_for_post, optional_user_id

blp = Blueprint("comments", __name__, description="Comments on posts")


@blp.route("/posts/<int:post_id>/comments")
class PostComments(MethodView):
    @blp.response(200, CommentSchema(many=True))
    def get(self, post_id):
        post = db.session.get(Post, post_id)
        if not post:
            raise ApiError("Post not found.", 404)
        viewer = optional_user_id()
        if not post.is_published and (viewer is None or viewer != post.author_id):
            raise ApiError("Post not found.", 404)
        return comment_query_for_post(post_id).all()

    @jwt_required()
    @blp.arguments(CommentCreateSchema)
    @blp.response(201, CommentSchema)
    def post(self, data, post_id):
        uid = int(get_jwt_identity())
        post = db.session.get(Post, post_id)
        if not post:
            raise ApiError("Post not found.", 404)
        if not post.is_published and post.author_id != uid:
            raise ApiError("Cannot comment on unpublished post.", 403)
        c = Comment(body=data["body"], post_id=post_id, author_id=uid)
        db.session.add(c)
        db.session.commit()
        invalidate_post_detail(post_id)
        return (
            Comment.query.options(selectinload(Comment.author)).filter_by(id=c.id).first()
        )


@blp.route("/comments/<int:comment_id>")
class CommentDetail(MethodView):
    @jwt_required()
    @blp.arguments(CommentUpdateSchema)
    @blp.response(200, CommentSchema)
    def patch(self, data, comment_id):
        uid = int(get_jwt_identity())
        c = Comment.query.filter_by(id=comment_id).first()
        if not c:
            raise ApiError("Comment not found.", 404)
        if c.author_id != uid:
            raise ApiError("Forbidden.", 403)
        c.body = data["body"]
        db.session.commit()
        invalidate_post_detail(c.post_id)
        return Comment.query.options(selectinload(Comment.author)).filter_by(id=c.id).first()

    @jwt_required()
    @blp.response(204)
    def delete(self, comment_id):
        uid = int(get_jwt_identity())
        c = db.session.get(Comment, comment_id)
        if not c:
            raise ApiError("Comment not found.", 404)
        if c.author_id != uid:
            raise ApiError("Forbidden.", 403)
        pid = c.post_id
        db.session.delete(c)
        db.session.commit()
        invalidate_post_detail(pid)
        return None
