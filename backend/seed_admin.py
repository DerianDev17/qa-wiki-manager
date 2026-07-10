from app.database import SessionLocal
from app.models.user import User
from app.routers.auth import hash_password


def create_super_admin(username: str, email: str, password: str, nombre: str = "Super Admin"):
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.username == username).first()
        if existing:
            print(f"User '{username}' already exists")
            return existing

        user = User(
            username=username,
            email=email,
            password_hash=hash_password(password),
            nombre=nombre,
            rol="administrador_app",
            activo=True,
            super_admin=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        print(f"Super admin created:")
        print(f"  Username: {username}")
        print(f"  Email: {email}")
        print(f"  Password: {password}")
        print(f"  Rol: administrador_app")
        print(f"  Super Admin: True")
        return user
    finally:
        db.close()


if __name__ == "__main__":
    import sys
    if len(sys.argv) != 4:
        print("Usage: python seed_admin.py <username> <email> <password>")
        sys.exit(1)
    username, email, password = sys.argv[1], sys.argv[2], sys.argv[3]
    create_super_admin(username, email, password)