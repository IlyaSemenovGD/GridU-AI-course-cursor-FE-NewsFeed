from marshmallow import Schema, fields, validates_schema, validate
from marshmallow.exceptions import ValidationError


class UserRegisterSchema(Schema):
    username = fields.Str(required=True, validate=validate.Length(min=3, max=80))
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=8, max=128), load_only=True)


class UserLoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True, load_only=True)


class UserPublicSchema(Schema):
    id = fields.Int(dump_only=True)
    username = fields.Str()
    email = fields.Email()
    created_at = fields.DateTime(dump_only=True)


class TokenResponseSchema(Schema):
    access_token = fields.Str()
    refresh_token = fields.Str()
    user = fields.Nested(UserPublicSchema)


class CategoryCreateUpdateSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=1, max=120))
    slug = fields.Str(required=True, validate=validate.Length(min=1, max=140))
    description = fields.Str(allow_none=True, validate=validate.Length(max=10_000))


class CategorySchema(CategoryCreateUpdateSchema):
    id = fields.Int(dump_only=True)
    created_at = fields.DateTime(dump_only=True)


class PostCreateSchema(Schema):
    title = fields.Str(required=True, validate=validate.Length(min=1, max=300))
    slug = fields.Str(required=True, validate=validate.Length(min=1, max=320))
    content = fields.Str(required=True, validate=validate.Length(min=1))
    is_published = fields.Bool(load_default=False)
    category_ids = fields.List(fields.Int(), load_default=list)


class PostUpdateSchema(Schema):
    title = fields.Str(validate=validate.Length(min=1, max=300))
    slug = fields.Str(validate=validate.Length(min=1, max=320))
    content = fields.Str(validate=validate.Length(min=1))
    is_published = fields.Bool()
    category_ids = fields.List(fields.Int())

    @validates_schema
    def at_least_one_field(self, data, **kwargs):
        if not data:
            raise ValidationError("Provide at least one field to update.")


class PostSchema(Schema):
    id = fields.Int(dump_only=True)
    title = fields.Str()
    slug = fields.Str()
    content = fields.Str()
    is_published = fields.Bool()
    author_id = fields.Int(dump_only=True)
    created_at = fields.DateTime(dump_only=True)
    updated_at = fields.DateTime(dump_only=True)
    author = fields.Nested(UserPublicSchema, dump_only=True)
    categories = fields.Nested(CategorySchema, many=True, dump_only=True)


class CommentCreateSchema(Schema):
    body = fields.Str(required=True, validate=validate.Length(min=1, max=20_000))


class CommentUpdateSchema(Schema):
    body = fields.Str(required=True, validate=validate.Length(min=1, max=20_000))


class CommentSchema(Schema):
    id = fields.Int(dump_only=True)
    body = fields.Str()
    post_id = fields.Int(dump_only=True)
    author_id = fields.Int(dump_only=True)
    created_at = fields.DateTime(dump_only=True)
    updated_at = fields.DateTime(dump_only=True)
    author = fields.Nested(UserPublicSchema, dump_only=True)


class SearchQuerySchema(Schema):
    q = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    category_id = fields.Int(load_default=None, allow_none=True)
    page = fields.Int(load_default=1, validate=validate.Range(min=1))
    per_page = fields.Int(load_default=20, validate=validate.Range(min=1, max=100))


class PaginationMetaSchema(Schema):
    page = fields.Int()
    per_page = fields.Int()
    total = fields.Int()
    pages = fields.Int()


class PostListResponseSchema(Schema):
    items = fields.Nested(PostSchema, many=True)
    meta = fields.Nested(PaginationMetaSchema)
