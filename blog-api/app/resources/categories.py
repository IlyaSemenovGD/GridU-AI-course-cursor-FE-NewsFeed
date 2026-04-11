from flask.views import MethodView
from flask_jwt_extended import jwt_required
from flask_smorest import Blueprint

from app.cache_service import invalidate_post_lists_and_search
from app.errors import ApiError
from app.extensions import db
from app.models import Category
from app.schemas import CategoryCreateUpdateSchema, CategorySchema

blp = Blueprint("categories", __name__, description="Categories")


@blp.route("")
class CategoryList(MethodView):
    @blp.response(200, CategorySchema(many=True))
    def get(self):
        return Category.query.order_by(Category.name.asc()).all()

    @jwt_required()
    @blp.arguments(CategoryCreateUpdateSchema)
    @blp.response(201, CategorySchema)
    def post(self, data):
        if Category.query.filter_by(slug=data["slug"]).first():
            raise ApiError("Category slug already exists.", 409)
        if Category.query.filter_by(name=data["name"]).first():
            raise ApiError("Category name already exists.", 409)
        cat = Category(
            name=data["name"],
            slug=data["slug"],
            description=data.get("description"),
        )
        db.session.add(cat)
        db.session.commit()
        invalidate_post_lists_and_search()
        return cat


@blp.route("/<int:category_id>")
class CategoryDetail(MethodView):
    @blp.response(200, CategorySchema)
    def get(self, category_id):
        cat = db.session.get(Category, category_id)
        if not cat:
            raise ApiError("Category not found.", 404)
        return cat

    @jwt_required()
    @blp.arguments(CategoryCreateUpdateSchema)
    @blp.response(200, CategorySchema)
    def put(self, data, category_id):
        cat = db.session.get(Category, category_id)
        if not cat:
            raise ApiError("Category not found.", 404)
        if Category.query.filter(Category.slug == data["slug"], Category.id != category_id).first():
            raise ApiError("Category slug already exists.", 409)
        if Category.query.filter(Category.name == data["name"], Category.id != category_id).first():
            raise ApiError("Category name already exists.", 409)
        cat.name = data["name"]
        cat.slug = data["slug"]
        cat.description = data.get("description")
        db.session.commit()
        invalidate_post_lists_and_search()
        return cat

    @jwt_required()
    @blp.response(204)
    def delete(self, category_id):
        cat = db.session.get(Category, category_id)
        if not cat:
            raise ApiError("Category not found.", 404)
        db.session.delete(cat)
        db.session.commit()
        invalidate_post_lists_and_search()
        return None
