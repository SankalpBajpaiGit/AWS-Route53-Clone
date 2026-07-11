from app.utils.bind_parser import parse_bind_zone

def test_parse_bind_zone():
    bind_content = """
    $ORIGIN example.com.
    $TTL 3600
    @   IN  SOA     ns1.awsdns.com. hostmaster.awsdns.com. (
                      2023101001 ; serial
                      7200       ; refresh
                      900        ; retry
                      1209600    ; expire
                      86400      ; minimum
                    )
    @   IN  NS      ns-123.awsdns.com.
    @   IN  NS      ns-456.awsdns.org.
    www IN  A       192.0.2.1
    www IN  A       192.0.2.2
    mail IN A       192.0.2.3
    @   IN  MX  10  mail.example.com.
    """
    
    records = parse_bind_zone(bind_content, "example.com.")
    
    # Assertions
    # We should have SOA, NS, A (www), A (mail), MX (@)
    # NS record at root should have 2 values
    # A record for www should have 2 values (grouped)
    assert len(records) >= 5
    
    # Find www record
    www_rec = next(r for r in records if r["name"] == "www.example.com." and r["type"] == "A")
    assert www_rec["ttl"] == 3600
    assert set(www_rec["values"]) == {"192.0.2.1", "192.0.2.2"}
    
    # Find NS record
    ns_rec = next(r for r in records if r["name"] == "example.com." and r["type"] == "NS")
    assert set(ns_rec["values"]) == {"ns-123.awsdns.com.", "ns-456.awsdns.org."}
    
    # Find MX record
    mx_rec = next(r for r in records if r["name"] == "example.com." and r["type"] == "MX")
    assert mx_rec["values"] == ["10 mail.example.com."]
