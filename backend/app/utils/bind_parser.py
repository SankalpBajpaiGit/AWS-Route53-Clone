import re
from typing import List, Dict, Any, Optional

def parse_bind_zone(zone_text: str, default_origin: str) -> List[Dict[str, Any]]:
    """
    Parses a BIND zone file and returns a list of dictionaries,
    each containing: name, type, ttl, values (List[str]).
    Groups duplicate name/type entries into single records with multiple values.
    """
    lines = zone_text.splitlines()
    
    # 1. Pre-process to handle multiline parentheses (like in SOA) and strip comments
    processed_lines = []
    in_parentheses = False
    temp_line = ""
    
    for line in lines:
        # Strip comments
        line_no_comment = ""
        in_quote = False
        for char in line:
            if char == '"':
                in_quote = not in_quote
            elif char == ';' and not in_quote:
                break
            line_no_comment += char
            
        line = line_no_comment.strip()
        if not line:
            continue
            
        if "(" in line:
            in_parentheses = True
            temp_line += " " + line.replace("(", " ")
            if ")" in line: # single line with both ( and )
                in_parentheses = False
                processed_lines.append(temp_line.strip())
                temp_line = ""
            continue
            
        if in_parentheses:
            temp_line += " " + line.replace(")", " ")
            if ")" in line:
                in_parentheses = False
                processed_lines.append(temp_line.strip())
                temp_line = ""
            continue
            
        processed_lines.append(line)
        
    # Ensure default origin has trailing dot
    if not default_origin.endswith("."):
        default_origin += "."
        
    current_origin = default_origin
    current_ttl = 300
    
    # Group results by (name, type)
    records_map: Dict[tuple, Dict[str, Any]] = {}
    last_name = default_origin
    
    # Standard DNS types we want to capture
    valid_types = {"A", "AAAA", "CNAME", "TXT", "MX", "NS", "SOA", "PTR", "SRV", "CAA"}
    
    for line in processed_lines:
        tokens = line.split()
        if not tokens:
            continue
            
        # Check directives
        first_token_upper = tokens[0].upper()
        if first_token_upper == "$ORIGIN":
            if len(tokens) > 1:
                current_origin = tokens[1]
                if not current_origin.endswith("."):
                    current_origin += "."
            continue
        elif first_token_upper == "$TTL":
            if len(tokens) > 1:
                try:
                    # Can parse values like 1h, 1d or raw seconds
                    ttl_str = tokens[1].lower()
                    if ttl_str.endswith("s"):
                        current_ttl = int(ttl_str[:-1])
                    elif ttl_str.endswith("m"):
                        current_ttl = int(ttl_str[:-1]) * 60
                    elif ttl_str.endswith("h"):
                        current_ttl = int(ttl_str[:-1]) * 3600
                    elif ttl_str.endswith("d"):
                        current_ttl = int(ttl_str[:-1]) * 86400
                    elif ttl_str.endswith("w"):
                        current_ttl = int(ttl_str[:-1]) * 604800
                    else:
                        current_ttl = int(ttl_str)
                except ValueError:
                    current_ttl = 300
            continue
            
        # Parse standard resource records
        # Format: [name] [ttl] [class] [type] [value...]
        # Example:
        # www 3600 IN A 1.2.3.4
        # mail IN A 5.6.7.8
        # @ IN NS ns1
        # IN A 9.9.9.9 (inherits last_name)
        
        name = None
        ttl = None
        rr_class = None
        rr_type = None
        value_start_idx = 0
        
        # We step through tokens to identify name, ttl, class, and type
        idx = 0
        
        # 1. Detect Name
        if tokens[idx].upper() in valid_types or tokens[idx].isdigit() or tokens[idx].upper() in {"IN", "CH", "HS"}:
            # Name is omitted, inherits from last_name
            name = last_name
        else:
            name = tokens[idx]
            idx += 1
            
        # 2. Detect TTL and Class (order can be [ttl] [class] or [class] [ttl])
        while idx < len(tokens):
            tok = tokens[idx].upper()
            if tok.isdigit():
                ttl = int(tok)
                idx += 1
            elif tok in {"IN", "CH", "HS"}:
                rr_class = tok
                idx += 1
            else:
                break
                
        # 3. Detect RR Type
        if idx < len(tokens) and tokens[idx].upper() in valid_types:
            rr_type = tokens[idx].upper()
            idx += 1
        else:
            # If no valid type is found, skip this line (e.g. unsupported records)
            continue
            
        # 4. Rest of tokens are value
        value = " ".join(tokens[idx:])
        
        # Resolve record name
        resolved_name = name
        if name == "@":
            resolved_name = current_origin
        elif not name.endswith("."):
            resolved_name = f"{name}.{current_origin}"
            
        # Update last_name
        last_name = resolved_name
        
        # Determine TTL
        final_ttl = ttl if ttl is not None else current_ttl
        
        # If CNAME or TXT has wrapping quotes or needs cleaning, we preserve the standard formats
        # For TXT records, they are often in quotes, e.g. "v=spf1 include:_spf.google.com ~all"
        
        key = (resolved_name.lower(), rr_type)
        if key not in records_map:
            records_map[key] = {
                "name": resolved_name,
                "type": rr_type,
                "ttl": final_ttl,
                "values": [value]
            }
        else:
            records_map[key]["values"].append(value)
            
    return list(records_map.values())
