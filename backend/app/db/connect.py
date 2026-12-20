from sqlalchemy import text
from app.db.session import engine


def check_db_connection():
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SELECT 1"))
            print("✅ DB Connected Successfully:", result.scalar())
    except Exception as e:
        print("❌ DB Connection Failed:", e)
