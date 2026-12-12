import base64
import hashlib
import hmac
import json
import os
import secrets
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.models.collections import USERS_COLLECTION

TOKEN_SECRET = os.getenv("AUTH_SECRET", "wowworld-dev-secret-key-change-in-prod")


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, hex_hash = stored_hash.split("$", 1)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
        return hmac.compare_digest(dk.hex(), hex_hash)
    except Exception:
        return False


def create_access_token(user_id: str, email: str, expires_days: int = 7) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": (datetime.utcnow() + timedelta(days=expires_days)).isoformat(),
    }
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw).decode("ascii")
    sig = hmac.new(TOKEN_SECRET.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        b64, sig = token.split(".", 1)
        expected = hmac.new(TOKEN_SECRET.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        payload = json.loads(base64.urlsafe_b64decode(b64.encode("ascii")).decode("utf-8"))
        if datetime.fromisoformat(payload["exp"]) < datetime.utcnow():
            return None
        return payload
    except Exception:
        return None


def _serialize_user(doc: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "email": doc["email"],
        "created_at": doc.get("created_at"),
    }


async def register_user(db: AsyncIOMotorDatabase, name: str, email: str, password: str) -> Optional[Dict[str, Any]]:
    clean_email = email.strip().lower()
    existing = await db[USERS_COLLECTION].find_one({"email": clean_email})
    if existing:
        return None

    now = datetime.utcnow().isoformat()
    doc = {
        "name": name.strip(),
        "email": clean_email,
        "password_hash": hash_password(password),
        "created_at": now,
        "updated_at": now,
    }
    res = await db[USERS_COLLECTION].insert_one(doc)
    doc["_id"] = res.inserted_id
    user = _serialize_user(doc)
    token = create_access_token(user["id"], user["email"])
    return {"access_token": token, "token_type": "bearer", "user": user}


async def login_user(db: AsyncIOMotorDatabase, email: str, password: str) -> Optional[Dict[str, Any]]:
    clean_email = email.strip().lower()
    doc = await db[USERS_COLLECTION].find_one({"email": clean_email})
    if not doc or not verify_password(password, doc.get("password_hash", "")):
        return None

    user = _serialize_user(doc)
    token = create_access_token(user["id"], user["email"])
    return {"access_token": token, "token_type": "bearer", "user": user}


async def get_user_by_id(db: AsyncIOMotorDatabase, user_id: str) -> Optional[Dict[str, Any]]:
    if not ObjectId.is_valid(user_id):
        return None
    doc = await db[USERS_COLLECTION].find_one({"_id": ObjectId(user_id)})
    if not doc:
        return None
    return _serialize_user(doc)
