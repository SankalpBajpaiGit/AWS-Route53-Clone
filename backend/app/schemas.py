from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

# --- Authentication ---
class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=4)

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: str
    username: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str


# --- Hosted Zone ---
class HostedZoneCreate(BaseModel):
    name: str = Field(..., description="Domain name, e.g. example.com")
    type: str = Field("PUBLIC", description="PUBLIC or PRIVATE")
    comment: Optional[str] = Field(None, description="Optional description")

class HostedZoneUpdate(BaseModel):
    comment: Optional[str] = None

class HostedZoneResponse(BaseModel):
    id: str
    name: str
    type: str
    comment: Optional[str]
    record_count: int
    created_at: datetime

    class Config:
        from_attributes = True


# --- DNS Record ---
class DNSRecordCreate(BaseModel):
    name: str = Field(..., description="Record name, e.g. mail.example.com")
    type: str = Field(..., description="A, AAAA, CNAME, TXT, MX, NS, SOA, etc.")
    ttl: Optional[int] = 300
    values: Optional[List[str]] = Field(default_factory=list, description="Array of DNS record target values")
    
    # Routing policies
    routing_policy: Optional[str] = "SIMPLE" # SIMPLE, WEIGHTED, FAILOVER, GEOLOCATION
    set_identifier: Optional[str] = None
    weight: Optional[int] = None
    failover_type: Optional[str] = None # PRIMARY or SECONDARY
    geolocation_country: Optional[str] = None # US, CA, IN, Default etc.
    
    # Alias settings
    is_alias: Optional[bool] = False
    alias_target: Optional[str] = None
    
    # Health checks
    health_check_id: Optional[str] = None

class DNSRecordUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    ttl: Optional[int] = None
    values: Optional[List[str]] = None
    routing_policy: Optional[str] = None
    set_identifier: Optional[str] = None
    weight: Optional[int] = None
    failover_type: Optional[str] = None
    geolocation_country: Optional[str] = None
    is_alias: Optional[bool] = None
    alias_target: Optional[str] = None
    health_check_id: Optional[str] = None

class DNSRecordResponse(BaseModel):
    id: str
    hosted_zone_id: str
    name: str
    type: str
    ttl: int
    values: List[str]
    routing_policy: str
    set_identifier: Optional[str]
    weight: Optional[int]
    failover_type: Optional[str]
    geolocation_country: Optional[str]
    is_alias: bool
    alias_target: Optional[str]
    health_check_id: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# --- Bulk Operations ---
class BulkDeleteRequest(BaseModel):
    record_ids: List[str]
