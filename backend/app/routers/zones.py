import random
import string
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from ..database import get_db
from ..models import User, HostedZone, DNSRecord
from ..schemas import HostedZoneCreate, HostedZoneUpdate, HostedZoneResponse
from ..utils.auth import get_current_user

router = APIRouter(prefix="/hosted-zones", tags=["Hosted Zones"])

def generate_zone_id() -> str:
    # Generate AWS style ID: Z + 14 alphanumeric uppercase chars
    chars = string.ascii_uppercase + string.digits
    return "Z" + "".join(random.choices(chars, k=14))

def normalize_domain_name(name: str) -> str:
    # Ensure domain ends with a trailing dot
    name = name.strip()
    if not name.endswith("."):
        name += "."
    return name

@router.post("", response_model=HostedZoneResponse, status_code=status.HTTP_201_CREATED)
def create_hosted_zone(
    zone_in: HostedZoneCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    normalized_name = normalize_domain_name(zone_in.name)
    
    # Generate unique ID
    zone_id = generate_zone_id()
    while db.query(HostedZone).filter(HostedZone.id == zone_id).first():
        zone_id = generate_zone_id()
        
    db_zone = HostedZone(
        id=zone_id,
        user_id=current_user.id,
        name=normalized_name,
        type=zone_in.type.upper(),
        comment=zone_in.comment
    )
    db.add(db_zone)
    
    # Add default SOA and NS records
    # Mocking nameservers
    ns_num = random.randint(100, 2900)
    ns_values = [
        f"ns-{ns_num}.awsdns-{random.randint(10,99)}.com.",
        f"ns-{ns_num + 1}.awsdns-{random.randint(10,99)}.net.",
        f"ns-{ns_num + 2}.awsdns-{random.randint(10,99)}.org.",
        f"ns-{ns_num + 3}.awsdns-{random.randint(10,99)}.co.uk."
    ]
    
    ns_record = DNSRecord(
        id=str(uuid.uuid4()),
        hosted_zone_id=zone_id,
        name=normalized_name,
        type="NS",
        ttl=172800,
        routing_policy="SIMPLE",
        is_alias=False
    )
    ns_record.values = ns_values
    db.add(ns_record)
    
    soa_value = f"{ns_values[0]} awsdns-hostmaster.amazon.com. 1 7200 900 1209600 86400"
    soa_record = DNSRecord(
        id=str(uuid.uuid4()),
        hosted_zone_id=zone_id,
        name=normalized_name,
        type="SOA",
        ttl=900,
        routing_policy="SIMPLE",
        is_alias=False
    )
    soa_record.values = [soa_value]
    db.add(soa_record)
    
    db.commit()
    db.refresh(db_zone)
    
    # Map to response with record count
    return HostedZoneResponse(
        id=db_zone.id,
        name=db_zone.name,
        type=db_zone.type,
        comment=db_zone.comment,
        record_count=2,
        created_at=db_zone.created_at
    )

@router.get("", response_model=List[HostedZoneResponse])
def list_hosted_zones(
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(HostedZone).filter(HostedZone.user_id == current_user.id)
    
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (HostedZone.name.like(search_term)) | (HostedZone.id.like(search_term))
        )
    
    # We need to compute record count for each zone
    zones = query.offset(skip).limit(limit).all()
    
    results = []
    for zone in zones:
        count = db.query(func.count(DNSRecord.id)).filter(DNSRecord.hosted_zone_id == zone.id).scalar()
        results.append(
            HostedZoneResponse(
                id=zone.id,
                name=zone.name,
                type=zone.type,
                comment=zone.comment,
                record_count=count,
                created_at=zone.created_at
            )
        )
    return results

@router.get("/{id}", response_model=HostedZoneResponse)
def get_hosted_zone(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = db.query(HostedZone).filter(HostedZone.id == id, HostedZone.user_id == current_user.id).first()
    if not zone:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hosted Zone not found"
        )
    
    count = db.query(func.count(DNSRecord.id)).filter(DNSRecord.hosted_zone_id == zone.id).scalar()
    return HostedZoneResponse(
        id=zone.id,
        name=zone.name,
        type=zone.type,
        comment=zone.comment,
        record_count=count,
        created_at=zone.created_at
    )

@router.put("/{id}", response_model=HostedZoneResponse)
def update_hosted_zone(
    id: str,
    zone_in: HostedZoneUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = db.query(HostedZone).filter(HostedZone.id == id, HostedZone.user_id == current_user.id).first()
    if not zone:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hosted Zone not found"
        )
    
    if zone_in.comment is not None:
        zone.comment = zone_in.comment
        
    db.commit()
    db.refresh(zone)
    
    count = db.query(func.count(DNSRecord.id)).filter(DNSRecord.hosted_zone_id == zone.id).scalar()
    return HostedZoneResponse(
        id=zone.id,
        name=zone.name,
        type=zone.type,
        comment=zone.comment,
        record_count=count,
        created_at=zone.created_at
    )

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_hosted_zone(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = db.query(HostedZone).filter(HostedZone.id == id, HostedZone.user_id == current_user.id).first()
    if not zone:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hosted Zone not found"
        )
    
    db.delete(zone)
    db.commit()
    return None
