import os
from sqlalchemy import create_engine, text
from dotenv import load_dotenv

# Load environment variables from .env
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

print(f"--- Database Connection Test ---")
if DATABASE_URL:
    # Hide password in logs
    safe_url = DATABASE_URL.split('@')[-1]
    print(f"Connecting to host: {safe_url}")
else:
    print("❌ Error: DATABASE_URL not found in .env file")
    exit(1)

try:
    # Use the same configuration as your session.py
    engine = create_engine(
        DATABASE_URL,
        connect_args={
            "sslmode": "require"
        }
    )
    
    with engine.connect() as connection:
        # Execute a simple query
        result = connection.execute(text("SELECT 1"))
        print("\n✅ DB Connected Successfully!")
        print(f"Result: {result.scalar()}")

except Exception as e:
    print("\n❌ DB Connection Failed!")
    print(f"Error Details: {e}")
    
    if "Name or service not known" in str(e):
        print("\n💡 Troubleshooting Tip: This is likely a DNS/IPv6 issue.")
        print("Try using the 'Pooler' connection string from your Supabase dashboard instead.")
    elif "password authentication failed" in str(e).lower():
        print("\n💡 Troubleshooting Tip: Password authentication failed. Check if your password in .env is correct and URL-encoded.")
