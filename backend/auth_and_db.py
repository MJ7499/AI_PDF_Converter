# backend/auth_and_db.py
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

import os
import json
import jwt
from sqlmodel import Field, SQLModel, Session, create_engine, select
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

# Config (use env vars in production)
JWT_SECRET = os.getenv("JWT_SECRET", "super-secret-change-me")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 60 * 24 * 7))

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./app.db")

# DB engine (sqlite)
engine = create_engine(DATABASE_URL, echo=False, connect_args={"check_same_thread": False})

# Models
class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(index=True, unique=True)
    password_hash: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Puzzle(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(index=True)
    title: Optional[str] = None
    grid: str  # JSON string
    placed_words: str  # JSON string
    clues: str  # JSON string
    original_pdf_name: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

def init_db():
    SQLModel.metadata.create_all(engine)

# Session dependency
def get_session():
    with Session(engine) as session:
        yield session

# Password hashing
pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(password: str) -> str:
    return pwd_ctx.hash(password)

def verify_password(password: str, password_hash: str) -> bool:
    return pwd_ctx.verify(password, password_hash)

# JWT helpers
def create_access_token(subject: str, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = {"sub": subject}
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    token = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return token

def decode_token_get_subject(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload.get("sub")
    except Exception:
        return None

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token")

# high-level helper: get user from token (returns None if invalid)
def get_user_by_token(token: str, session: Session) -> Optional[User]:
    if not token:
        return None
    # token may be "Bearer <token>" if caller passed header raw; handle both
    if token.startswith("Bearer "):
        token = token.split(" ", 1)[1]
    subject = decode_token_get_subject(token)
    if not subject:
        return None
    user = session.exec(select(User).where(User.email == subject)).first()
    return user

# Protected dependency for endpoints that MUST have a valid user
def get_current_user(token: str = Depends(oauth2_scheme), session: Session = Depends(get_session)) -> User:
    subject = decode_token_get_subject(token)
    if not subject:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid authentication credentials")
    user = session.exec(select(User).where(User.email == subject)).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user

# CRUD helpers for puzzles
def save_puzzle_db(session: Session, user: User, grid: Any, placed_words: Any, clues: Any, original_pdf_name: Optional[str] = None, title: Optional[str] = None) -> Puzzle:
    p = Puzzle(
        user_id=user.id,
        title=title,
        grid=json.dumps(grid),
        placed_words=json.dumps(placed_words),
        clues=json.dumps(clues),
        original_pdf_name=original_pdf_name,
    )
    session.add(p)
    session.commit()
    session.refresh(p)
    return p

def list_user_puzzles(session: Session, user: User) -> List[Dict[str, Any]]:
    rows = session.exec(select(Puzzle).where(Puzzle.user_id == user.id).order_by(Puzzle.created_at.desc())).all()
    out = []
    for r in rows:
        out.append({
            "id": r.id,
            "title": r.title,
            "original_pdf_name": r.original_pdf_name,
            "created_at": r.created_at.isoformat(),
            "grid": json.loads(r.grid),
            "placed_words": json.loads(r.placed_words),
            "clues": json.loads(r.clues),
        })
    return out
