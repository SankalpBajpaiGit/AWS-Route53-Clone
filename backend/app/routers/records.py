import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ..database import get_db
from ..models import User, HostedZone, DNSRecord
from ..schemas import DNSRecordCreate, DNSRecordUpdate, DNSRecordResponse, BulkDeleteRequest
from ..utils.auth import get_current_user
from ..utils.bind_parser import parse_bind_zone

router = APIRouter(prefix="/hosted-zones/{zone_id}/records", tags=["DNS Records"])

def get_zone_and_verify_ownership(zone_id: str, user_id: str, db: Session) -> HostedZone:
    zone = db.query(HostedZone).filter(HostedZone.id == zone_id, HostedZone.user_id == user_id).first()
    if not zone:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hosted Zone not found"
        )
    return zone

def normalize_record_name(record_name: str, zone_name: str) -> str:
    record_name = record_name.strip()
    zone_name = zone_name.strip()
    
    if not record_name or record_name == "@":
        return zone_name
        
    # If the record name is already fully qualified
    if record_name.endswith("."):
        return record_name
        
    # If it's a relative record (like 'www'), append zone name
    # But check if it already ends with zone name without trailing dot
    zone_name_no_dot = zone_name[:-1] if zone_name.endswith(".") else zone_name
    
    if record_name == zone_name_no_dot:
        return zone_name
    elif record_name.endswith("." + zone_name_no_dot):
        return record_name + "."
    else:
        return f"{record_name}.{zone_name}"

@router.post("", response_model=DNSRecordResponse, status_code=status.HTTP_201_CREATED)
def create_record(
    zone_id: str,
    record_in: DNSRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_zone_and_verify_ownership(zone_id, current_user.id, db)
    
    normalized_name = normalize_record_name(record_in.name, zone.name)
    record_type = record_in.type.upper()
    policy = record_in.routing_policy.upper() if record_in.routing_policy else "SIMPLE"
    
    # Validation based on routing policies
    if policy == "SIMPLE":
        # Check if record with same name and type already exists
        existing = db.query(DNSRecord).filter(
            DNSRecord.hosted_zone_id == zone_id,
            DNSRecord.name == normalized_name,
            DNSRecord.type == record_type
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"A SIMPLE routing record with name '{normalized_name}' and type '{record_type}' already exists."
            )
    else:
        # For WEIGHTED, FAILOVER, GEOLOCATION, they must have a set_identifier
        if not record_in.set_identifier:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A set identifier is required for non-simple routing policies."
            )
            
        # Check duplicate set_identifier for name and type
        existing_set = db.query(DNSRecord).filter(
            DNSRecord.hosted_zone_id == zone_id,
            DNSRecord.name == normalized_name,
            DNSRecord.type == record_type,
            DNSRecord.set_identifier == record_in.set_identifier
        ).first()
        if existing_set:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"A record with set identifier '{record_in.set_identifier}' already exists for this name and type."
            )
            
        # Extra routing validations
        if policy == "WEIGHTED" and record_in.weight is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Weight is required for WEIGHTED routing policy."
            )
        if policy == "FAILOVER" and not record_in.failover_type:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failover type (PRIMARY or SECONDARY) is required for FAILOVER routing policy."
            )
        if policy == "GEOLOCATION" and not record_in.geolocation_country:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Geolocation country/location is required for GEOLOCATION routing policy."
            )

    db_record = DNSRecord(
        id=str(uuid.uuid4()),
        hosted_zone_id=zone_id,
        name=normalized_name,
        type=record_type,
        ttl=record_in.ttl if record_in.ttl is not None else 300,
        routing_policy=policy,
        set_identifier=record_in.set_identifier,
        weight=record_in.weight,
        failover_type=record_in.failover_type.upper() if record_in.failover_type else None,
        geolocation_country=record_in.geolocation_country,
        is_alias=record_in.is_alias if record_in.is_alias is not None else False,
        alias_target=record_in.alias_target,
        health_check_id=record_in.health_check_id
    )
    db_record.values = record_in.values
    
    db.add(db_record)
    db.commit()
    db.refresh(db_record)
    
    return DNSRecordResponse(
        id=db_record.id,
        hosted_zone_id=db_record.hosted_zone_id,
        name=db_record.name,
        type=db_record.type,
        ttl=db_record.ttl,
        values=db_record.values,
        routing_policy=db_record.routing_policy,
        set_identifier=db_record.set_identifier,
        weight=db_record.weight,
        failover_type=db_record.failover_type,
        geolocation_country=db_record.geolocation_country,
        is_alias=db_record.is_alias,
        alias_target=db_record.alias_target,
        health_check_id=db_record.health_check_id,
        created_at=db_record.created_at
    )

@router.get("", response_model=List[DNSRecordResponse])
def list_records(
    zone_id: str,
    search: Optional[str] = None,
    type_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_zone_and_verify_ownership(zone_id, current_user.id, db)
    query = db.query(DNSRecord).filter(DNSRecord.hosted_zone_id == zone_id)
    
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (DNSRecord.name.like(search_term)) | (DNSRecord.values_text.like(search_term))
        )
    if type_filter:
        query = query.filter(DNSRecord.type == type_filter.upper())
        
    records = query.order_index = DNSRecord.name.asc()
    records = query.all()
    
    results = []
    for r in records:
        results.append(
            DNSRecordResponse(
                id=r.id,
                hosted_zone_id=r.hosted_zone_id,
                name=r.name,
                type=r.type,
                ttl=r.ttl,
                values=r.values,
                routing_policy=r.routing_policy,
                set_identifier=r.set_identifier,
                weight=r.weight,
                failover_type=r.failover_type,
                geolocation_country=r.geolocation_country,
                is_alias=r.is_alias,
                alias_target=r.alias_target,
                health_check_id=r.health_check_id,
                created_at=r.created_at
            )
        )
    return results

@router.put("/{record_id}", response_model=DNSRecordResponse)
def update_record(
    zone_id: str,
    record_id: str,
    record_in: DNSRecordUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_zone_and_verify_ownership(zone_id, current_user.id, db)
    record = db.query(DNSRecord).filter(DNSRecord.id == record_id, DNSRecord.hosted_zone_id == zone_id).first()
    
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="DNS Record not found"
        )
        
    # Prevent editing default SOA/NS types if they are the zone root records
    if record.name == zone.name and record.type in ["SOA", "NS"]:
        # If someone is changing values, allow it, but prevent changing name, type, routing policy
        if record_in.name and normalize_record_name(record_in.name, zone.name) != zone.name:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot change the name of zone apex NS/SOA records."
            )
        if record_in.type and record_in.type.upper() != record.type:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot change the type of zone apex NS/SOA records."
            )

    # Perform updates
    if record_in.name:
        record.name = normalize_record_name(record_in.name, zone.name)
    if record_in.type:
        record.type = record_in.type.upper()
    if record_in.ttl is not None:
        record.ttl = record_in.ttl
    if record_in.values is not None:
        record.values = record_in.values
    if record_in.routing_policy is not None:
        record.routing_policy = record_in.routing_policy.upper()
    if record_in.set_identifier is not None:
        record.set_identifier = record_in.set_identifier
    if record_in.weight is not None:
        record.weight = record_in.weight
    if record_in.failover_type is not None:
        record.failover_type = record_in.failover_type.upper() if record_in.failover_type else None
    if record_in.geolocation_country is not None:
        record.geolocation_country = record_in.geolocation_country
    if record_in.is_alias is not None:
        record.is_alias = record_in.is_alias
    if record_in.alias_target is not None:
        record.alias_target = record_in.alias_target
    if record_in.health_check_id is not None:
        record.health_check_id = record_in.health_check_id
        
    db.commit()
    db.refresh(record)
    
    return DNSRecordResponse(
        id=record.id,
        hosted_zone_id=record.hosted_zone_id,
        name=record.name,
        type=record.type,
        ttl=record.ttl,
        values=record.values,
        routing_policy=record.routing_policy,
        set_identifier=record.set_identifier,
        weight=record.weight,
        failover_type=record.failover_type,
        geolocation_country=record.geolocation_country,
        is_alias=record.is_alias,
        alias_target=record.alias_target,
        health_check_id=record.health_check_id,
        created_at=record.created_at
    )

@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(
    zone_id: str,
    record_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_zone_and_verify_ownership(zone_id, current_user.id, db)
    record = db.query(DNSRecord).filter(DNSRecord.id == record_id, DNSRecord.hosted_zone_id == zone_id).first()
    
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="DNS Record not found"
        )
        
    # Prevent deleting default SOA and NS records for zone apex
    if record.name == zone.name and record.type in ["SOA", "NS"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot delete the zone apex {record.type} record as it is required."
        )
        
    db.delete(record)
    db.commit()
    return None

@router.post("/bulk-delete", status_code=status.HTTP_204_NO_CONTENT)
def bulk_delete_records(
    zone_id: str,
    req: BulkDeleteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_zone_and_verify_ownership(zone_id, current_user.id, db)
    records = db.query(DNSRecord).filter(
        DNSRecord.id.in_(req.record_ids),
        DNSRecord.hosted_zone_id == zone_id
    ).all()
    
    # Check for default records
    for record in records:
        if record.name == zone.name and record.type in ["SOA", "NS"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot delete the default {record.type} record for the zone apex."
            )
            
    for record in records:
        db.delete(record)
        
    db.commit()
    return None

@router.post("/import-bind")
def import_bind_file(
    zone_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_zone_and_verify_ownership(zone_id, current_user.id, db)
    
    try:
        contents = file.file.read().decode("utf-8")
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not read BIND file. Ensure it is UTF-8 encoded."
        )
        
    parsed_records = parse_bind_zone(contents, zone.name)
    
    # Insert records into DB
    created_count = 0
    updated_count = 0
    
    for r in parsed_records:
        r_name = r["name"]
        r_type = r["type"]
        r_ttl = r["ttl"]
        r_values = r["values"]
        
        # Check if record exists
        existing = db.query(DNSRecord).filter(
            DNSRecord.hosted_zone_id == zone_id,
            DNSRecord.name == r_name,
            DNSRecord.type == r_type,
            DNSRecord.routing_policy == "SIMPLE"
        ).first()
        
        if existing:
            # Overwrite values and TTL (including SOA/NS records)
            existing.ttl = r_ttl
            existing.values = r_values
            updated_count += 1
        else:
            # Create new record
            new_rec = DNSRecord(
                id=str(uuid.uuid4()),
                hosted_zone_id=zone_id,
                name=r_name,
                type=r_type,
                ttl=r_ttl,
                routing_policy="SIMPLE",
                is_alias=False
            )
            new_rec.values = r_values
            db.add(new_rec)
            created_count += 1
            
    db.commit()
    return {
        "detail": "BIND zone file imported successfully.",
        "created_records": created_count,
        "updated_records": updated_count
    }

@router.get("/export")
def export_records(
    zone_id: str,
    format: str = Query("bind", regex="^(bind|json)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    zone = get_zone_and_verify_ownership(zone_id, current_user.id, db)
    records = db.query(DNSRecord).filter(DNSRecord.hosted_zone_id == zone_id).all()
    
    if format == "json":
        # Format response lists
        return [
            {
                "name": r.name,
                "type": r.type,
                "ttl": r.ttl,
                "values": r.values,
                "routing_policy": r.routing_policy,
                "set_identifier": r.set_identifier,
                "weight": r.weight,
                "failover_type": r.failover_type,
                "geolocation_country": r.geolocation_country,
                "is_alias": r.is_alias,
                "alias_target": r.alias_target
            }
            for r in records
        ]
        
    # Standard BIND output format
    bind_lines = []
    bind_lines.append(f"; Zone export for {zone.name}")
    bind_lines.append(f"; Generated at UTC {uuid.uuid4().hex[:6]}")
    bind_lines.append(f"$ORIGIN {zone.name}")
    bind_lines.append("")
    
    # Output SOA first if available, then NS, then other records
    soa_rec = next((r for r in records if r.type == "SOA" and r.name == zone.name), None)
    if soa_rec:
        val = soa_rec.values[0] if soa_rec.values else ""
        # Format SOA nicely with parentheses if it contains multiple items
        bind_lines.append(f"@ \t {soa_rec.ttl} \t IN \t SOA \t {val}")
        
    ns_rec = next((r for r in records if r.type == "NS" and r.name == zone.name), None)
    if ns_rec:
        for val in ns_rec.values:
            bind_lines.append(f"@ \t {ns_rec.ttl} \t IN \t NS \t {val}")
            
    for r in records:
        if r.name == zone.name and r.type in ["SOA", "NS"]:
            continue
            
        # Determine name token
        name_token = r.name
        if r.name == zone.name:
            name_token = "@"
        elif r.name.endswith("." + zone.name):
            name_token = r.name[:-len("." + zone.name)]
            
        # If record is an alias, we can output a comment mentioning Route53 alias
        if r.is_alias:
            bind_lines.append(f"; Alias to {r.alias_target}")
            
        for val in r.values:
            bind_lines.append(f"{name_token} \t {r.ttl} \t IN \t {r.type} \t {val}")
            
    return {"bind_file": "\n".join(bind_lines)}
