import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

# Create in-memory SQLite database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(name="db_session")
def fixture_db_session():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)

@pytest.fixture(name="client")
def fixture_client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
            
    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()

def test_full_auth_and_dns_flow(client):
    # 1. Register
    response = client.post(
        "/api/auth/register",
        json={"username": "testuser", "password": "password123"}
    )
    assert response.status_code == 201
    assert response.json()["username"] == "testuser"
    
    # 2. Login
    response = client.post(
        "/api/auth/login",
        json={"username": "testuser", "password": "password123"}
    )
    assert response.status_code == 200
    token = response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    
    # 3. Create Hosted Zone
    response = client.post(
        "/api/hosted-zones",
        json={"name": "testzone.com", "type": "PUBLIC", "comment": "my test zone"},
        headers=headers
    )
    assert response.status_code == 201
    zone_data = response.json()
    assert zone_data["name"] == "testzone.com."
    assert zone_data["type"] == "PUBLIC"
    zone_id = zone_data["id"]
    
    # 4. Check records (should have 2: NS and SOA)
    response = client.get(f"/api/hosted-zones/{zone_id}/records", headers=headers)
    assert response.status_code == 200
    records = response.json()
    assert len(records) == 2
    types = [r["type"] for r in records]
    assert "NS" in types
    assert "SOA" in types
    
    # Get the default SOA record ID
    soa_record_id = next(r["id"] for r in records if r["type"] == "SOA")
    
    # Try to delete default SOA record (should fail)
    response = client.delete(f"/api/hosted-zones/{zone_id}/records/{soa_record_id}", headers=headers)
    assert response.status_code == 400
    assert "Cannot delete" in response.json()["detail"]
    
    # 5. Create a SIMPLE Record
    response = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        json={"name": "www", "type": "A", "ttl": 300, "values": ["1.1.1.1", "2.2.2.2"], "routing_policy": "SIMPLE"},
        headers=headers
    )
    assert response.status_code == 201
    record_data = response.json()
    assert record_data["name"] == "www.testzone.com."
    assert record_data["values"] == ["1.1.1.1", "2.2.2.2"]
    
    # Create duplicate SIMPLE record (should fail)
    response = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        json={"name": "www", "type": "A", "ttl": 300, "values": ["3.3.3.3"], "routing_policy": "SIMPLE"},
        headers=headers
    )
    assert response.status_code == 400
    
    # 6. Create WEIGHTED Records
    response1 = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        json={
            "name": "api", "type": "CNAME", "ttl": 60, "values": ["server1.com"],
            "routing_policy": "WEIGHTED", "weight": 50, "set_identifier": "srv1"
        },
        headers=headers
    )
    assert response1.status_code == 201
    
    response2 = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        json={
            "name": "api", "type": "CNAME", "ttl": 60, "values": ["server2.com"],
            "routing_policy": "WEIGHTED", "weight": 50, "set_identifier": "srv2"
        },
        headers=headers
    )
    assert response2.status_code == 201
    
    # Try duplicate set_identifier (should fail)
    response3 = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        json={
            "name": "api", "type": "CNAME", "ttl": 60, "values": ["server3.com"],
            "routing_policy": "WEIGHTED", "weight": 50, "set_identifier": "srv1"
        },
        headers=headers
    )
    assert response3.status_code == 400
    
    # 7. List and Search Records
    response = client.get(f"/api/hosted-zones/{zone_id}/records?search=www", headers=headers)
    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["name"] == "www.testzone.com."
    
    # 8. Delete Zone and cascade records deletion
    response = client.delete(f"/api/hosted-zones/{zone_id}", headers=headers)
    assert response.status_code == 204
    
    # 9. Verify zone is gone
    response = client.get(f"/api/hosted-zones/{zone_id}", headers=headers)
    assert response.status_code == 404
