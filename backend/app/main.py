from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base
from .routers import auth, zones, records

# Initialize database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AWS Route 53 Mock API",
    description="Backend API for the AWS Route 53 console clone.",
    version="1.0.0"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api")
app.include_router(zones.router, prefix="/api")
app.include_router(records.router, prefix="/api")

@app.get("/")
def read_root():
    return {"message": "Welcome to AWS Route 53 Mock API. Go to /docs for Swagger documentation."}
