from flask.views import MethodView
from flask_jwt_extended import create_access_token, create_refresh_token, get_jwt_identity, jwt_required
from flask_smorest import Blueprint

from app.errors import ApiError
from app.extensions import db
from app.models import User
from app.schemas import TokenResponseSchema, UserLoginSchema, UserPublicSchema, UserRegisterSchema

blp = Blueprint("auth", __name__, description="Authentication")


@blp.route("/register")
class AuthRegister(MethodView):
    @blp.arguments(UserRegisterSchema)
    @blp.response(201, UserPublicSchema)
    def post(self, data):
        if User.query.filter_by(email=data["email"].lower()).first():
            raise ApiError("Email already registered.", 409)
        if User.query.filter_by(username=data["username"]).first():
            raise ApiError("Username already taken.", 409)
        user = User(
            username=data["username"],
            email=data["email"].lower(),
        )
        user.set_password(data["password"])
        db.session.add(user)
        db.session.commit()
        return user


@blp.route("/login")
class AuthLogin(MethodView):
    @blp.arguments(UserLoginSchema)
    @blp.response(200, TokenResponseSchema)
    def post(self, data):
        user = User.query.filter_by(email=data["email"].lower()).first()
        if not user or not user.check_password(data["password"]):
            raise ApiError("Invalid email or password.", 401)
        access = create_access_token(identity=str(user.id), fresh=True)
        refresh = create_refresh_token(identity=str(user.id))
        return {
            "access_token": access,
            "refresh_token": refresh,
            "user": user,
        }


@blp.route("/refresh")
class AuthRefresh(MethodView):
    @jwt_required(refresh=True)
    @blp.response(200, TokenResponseSchema)
    def post(self):
        uid = get_jwt_identity()
        user = db.session.get(User, int(uid))
        if not user:
            raise ApiError("User no longer exists.", 401)
        access = create_access_token(identity=str(user.id), fresh=False)
        refresh = create_refresh_token(identity=str(user.id))
        return {
            "access_token": access,
            "refresh_token": refresh,
            "user": user,
        }
