import datetime
import json
from sqlalchemy import Column, String, Integer, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    hosted_zones = relationship("HostedZone", back_populates="user", cascade="all, delete-orphan")


class HostedZone(Base):
    __tablename__ = "hosted_zones"

    id = Column(String, primary_key=True, index=True) # Z... AWS format
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, index=True, nullable=False) # e.g. example.com.
    type = Column(String, default="PUBLIC") # PUBLIC or PRIVATE
    comment = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="hosted_zones")
    records = relationship("DNSRecord", back_populates="hosted_zone", cascade="all, delete-orphan")


class DNSRecord(Base):
    __tablename__ = "dns_records"

    id = Column(String, primary_key=True, index=True)
    hosted_zone_id = Column(String, ForeignKey("hosted_zones.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, index=True, nullable=False) # e.g. www.example.com.
    type = Column(String, nullable=False) # A, AAAA, CNAME, TXT, MX, NS, SOA, etc.
    ttl = Column(Integer, default=300)
    values_text = Column(String, nullable=True) # JSON string representation of list of values e.g. ["192.168.1.1"]
    
    # Routing policies
    routing_policy = Column(String, default="SIMPLE") # SIMPLE, WEIGHTED, FAILOVER, GEOLOCATION
    set_identifier = Column(String, nullable=True)
    weight = Column(Integer, nullable=True)
    failover_type = Column(String, nullable=True) # PRIMARY or SECONDARY
    geolocation_country = Column(String, nullable=True) # e.g. US, CA, IN, Default
    
    # Alias settings
    is_alias = Column(Boolean, default=False)
    alias_target = Column(String, nullable=True) # AWS resource dns name
    
    # Health checks
    health_check_id = Column(String, nullable=True)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    hosted_zone = relationship("HostedZone", back_populates="records")

    @property
    def values(self):
        if not self.values_text:
            return []
        try:
            return json.loads(self.values_text)
        except Exception:
            return []

    @values.setter
    def values(self, val_list):
        if val_list is None:
            self.values_text = "[]"
        else:
            self.values_text = json.dumps(list(val_list))
