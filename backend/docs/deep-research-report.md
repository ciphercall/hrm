# ZKTeco SenseFace 3A ADMS Integration on Namecheap Cloud Using the PUSH Protocol

## Executive summary

The SenseFace 3A (SenseFace 3 Series) is a Linux-based multi-biometric access control terminal that supports ADMS and “AC Push / TA Push” protocol switching, enabling a “device → server” cloud reporting model suitable for hosting on an Internet-reachable backend. citeturn5view0turn8view0 The device’s ADMS “Cloud Server Setting” allows pointing the terminal to a server address (IP or domain name) and port, optionally via a proxy, so the device can initiate outbound requests through NAT to a public endpoint. citeturn8view0

On the protocol side, the modern ZKTeco PUSH protocol (as documented in the “Security PUSH Communication Protocol”) defines an initialization + registration + configuration download sequence using `/iclock/*` endpoints (notably `/iclock/cdata`, `/iclock/registry`, `/iclock/push`, `/iclock/ping`, `/iclock/getrequest`, `/iclock/devicecmd`). citeturn18view0turn20view0turn22view0turn29view0turn28view0 Device authentication is based on a token derived via MD5 over `RegistryCode`, `SerialNumber`, and `SessionID` (hex output), and devices include this token in subsequent requests (cookie header). citeturn20view0 The same protocol defines real-time event uploads (`table=rtlog`), user uploads (`tablename=user`), and face image/template sync via `biophoto` (comparison photos) and `biodata` (templates), including server→device commands for pushing those artifacts back down to devices. citeturn22view0turn28view0turn24view0turn32view0

For Namecheap hosting, this integration typically requires a server plan that can (a) terminate TLS on a stable domain, (b) run a long-lived application (Python/Node) and database, and (c) control firewall rules and ports. Namecheap VPS plans provide the dedicated resources and control expected for this pattern, and Namecheap Dedicated Servers provide even more control at higher cost/complexity. citeturn11search3turn11search6turn11search2 Managed WordPress/EasyWP is not designed for custom subdomain-based application backends and is generally unsuitable for an ADMS gateway service. citeturn11search1

## System overview and architecture

### Device capabilities relevant to ADMS + cloud integration

SenseFace 3 Series documentation explicitly lists ADMS as a standard function, and notes protocol flexibility (AC push, TA push, BEST protocol switching) and “HTTPs / SSH Backend Access,” indicating the platform is intended to integrate with centralized systems over secured network channels. citeturn5view0

The device user manual describes “Cloud Server Setting” as the configuration used to connect to an ADMS server, including “Enable Domain Name,” “Server Address,” “Server Port,” and optional proxy configuration. citeturn8view0

image_group{"layout":"carousel","aspect_ratio":"1:1","query":["ZKTeco SenseFace 3A terminal","ZKTeco SenseFace 3 Series access control device"],"num_per_query":2}

### Protocol model: push + pull hybrid

The “Security PUSH Communication Protocol” defines a hybrid model:

* **Push:** the device uploads real-time events and table data to the server via HTTP requests (e.g., `POST /iclock/cdata?SN=...&table=rtlog`). citeturn22view0  
* **Pull:** the device periodically retrieves queued server commands via `GET /iclock/getrequest?SN=...`, and returns command execution results via `POST /iclock/devicecmd?SN=...`. citeturn29view0turn28view0

### Architecture diagram

```mermaid
flowchart LR
  subgraph SiteLAN["Customer Site LAN"]
    SF3A["SenseFace 3A Device(s)\n(ADMS enabled)"]
    NAT["Router / NAT / Firewall"]
    SF3A --> NAT
  end

  subgraph Internet["Internet"]
    DNS["DNS A/AAAA Record\nadms.example.com"]
  end

  subgraph NamecheapVPS["Namecheap VPS / Dedicated Server"]
    RP["Reverse Proxy\n(Nginx/Apache) :443"]
    GW["ADMS Gateway Service\n(Python FastAPI or Node Express)\nHandles /iclock/*"]
    DB["Database\n(PostgreSQL/MySQL)"]
    MQ["Optional Queue\n(Redis/RabbitMQ)"]
    OBS["Object Storage / Disk\n(face photos, snapshots)"]

    RP --> GW
    GW --> DB
    GW --> MQ
    GW --> OBS
  end

  NAT -->|Outbound HTTPS :443| RP
  DNS --> RP
```

This pattern uses TLS termination and routing at the reverse proxy, isolates the ZKTeco ADMS protocol handling in a gateway service, and stores normalized events/users/biometrics separately from raw protocol payloads for auditability and replay.

## Prerequisites

### Hardware

* SenseFace 3A device hardware profile (2.8" touch display, dual-core CPU, 512MB RAM, 8GB ROM, Ethernet/Wi‑Fi optional, Linux OS) is documented in the SenseFace 3 Series datasheet. citeturn5view0  
* Confirm storage capacity requirements if you enable **Event Photo Capture / snapshots** and/or store comparison photos centrally, because uploads are base64 and can be large. The protocol explicitly supports uploading comparison photos and snapshots. citeturn24view0turn30view2

### Firmware versions (unspecified by requester)

* **Unspecified**: exact SenseFace 3A firmware version(s) in scope were not provided.  
* Minimum requirement: firmware must support ADMS “Cloud Server Setting” and the PUSH protocol endpoints described here (initialization + registration + `/iclock/*` interactions). citeturn8view0turn18view0turn29view0  
* The device sends its firmware version (`FirmVer`) and Push SDK version (`PushVersion`) during registration, enabling backend-side recording and compatibility decisions. citeturn15view4turn20view0

### SDKs / protocol documentation

This integration can be implemented without embedding a vendor binary SDK by implementing the HTTP protocol server-side:

* ZKTeco describes PUSH SDK capabilities and notes support for automatic uploads (records/photos/user information), domain name resolution, authentication mechanism, and HTTPS communication. citeturn3view0  
* The “Security PUSH Communication Protocol” provides the concrete `/iclock/*` endpoints, request/response formats, token derivation rules, and command formats used in this document. citeturn18view0turn20view0turn22view0turn29view0turn32view0  
* Protocol metadata: the document identifies “PUSH Protocol Version: 3.1.2.” citeturn10view0

### ADMS version (unspecified by requester)

“ADMS” in SenseFace documentation refers to the device-to-server cloud connection configuration and mechanism (“Cloud Server Setting… connect with the ADMS server”). citeturn8view0turn5view0  
However, **a specific “ADMS server product/version” was not provided**; therefore this document treats ADMS as the PUSH protocol server you will implement/host and version-control by your backend release.

### Namecheap hosting plan and server OS (hosting plan unspecified; OS unspecified)

**Unspecified by requester:** exact Namecheap product/plan and server OS.

For an ADMS gateway, the practical choice is typically VPS or Dedicated Server due to process/runtime and firewall control needs. Namecheap VPS plans publish CPU/RAM/SSD/bandwidth tiers. citeturn11search3 Dedicated Servers are marketed as fully customizable with root access. citeturn11search6turn11search2 EasyWP is a managed WordPress environment and is intentionally limited in ways that conflict with an ADMS gateway deployment approach (e.g., subdomain constraints). citeturn11search1

#### Table: Namecheap hosting options for this use case

| Namecheap option | Fit for ADMS gateway | Why | Recommended use |
|---|---:|---|---|
| Shared Hosting (cPanel) | Conditional / limited | Shared platforms focus on websites; Node.js via cPanel exists, but you typically lack full OS/firewall control and container tooling; use only if you can implement the gateway as a standard web app on :80/:443 with strict resource limits. citeturn11search0turn11search8 | Small pilots, no snapshots/face sync, minimal devices |
| EasyWP (managed WP) | No | EasyWP is designed for WordPress and is “by design” not intended to be used with subdomains in the way application gateways usually are. citeturn11search1 | Not recommended for ADMS gateway |
| VPS Hosting | Yes | Publishes VPS tiers and is positioned for control/flexibility; root access is part of the VPS model described by Namecheap. citeturn11search3turn11search2 | Recommended baseline for most deployments |
| Dedicated Servers | Yes (premium) | Dedicated servers are described as fully customizable with root access, suitable for technical users. citeturn11search6turn11search2 | Large fleets / high throughput / strict isolation |

#### Table: Namecheap VPS plan tiers (example sizing inputs)

Namecheap’s VPS product page lists tiers such as Spark/Pulsar/Quasar with CPU/RAM/SSD/bandwidth. citeturn11search3

| VPS tier (Namecheap) | CPU | RAM | SSD | Bandwidth | Typical ADMS fit |
|---|---:|---:|---:|---:|---|
| Spark | 1 core | 1 GB | 20 GB | 1000 GB | Proof of concept; limited photo retention citeturn11search3 |
| Pulsar | 2 cores | 2 GB | 40 GB | 1000 GB | Small deployments; moderate logs, limited images citeturn11search3 |
| Quasar (entry) | (Tiered) | (Tiered) | (Tiered) | (Tiered) | Better for face photos / snapshots + DB growth citeturn11search3 |

## Network and security requirements

### Ports, protocols, and request flow

The PUSH protocol uses HTTP semantics with defined `/iclock/*` URIs. Examples include:

* Initialization/config discovery: `GET /iclock/cdata?SN=...&options=all&pushver=...` citeturn18view0turn15view1  
* Registration: `POST /iclock/registry?SN=...` citeturn15view4turn20view0  
* Configuration download: `POST /iclock/push?SN=...` citeturn20view0  
* Heartbeat: `GET /iclock/ping?SN=...` citeturn22view0  
* Event push: `POST /iclock/cdata?SN=...&table=rtlog` citeturn22view0  
* Command download: `GET /iclock/getrequest?SN=...` and command results `POST /iclock/devicecmd?SN=...` citeturn29view0turn28view0

SenseFace 3A’s Cloud Server Setting links the device to an ADMS server address and server port, and it supports domain mode. citeturn8view0

#### Table: required ports and protocols (recommended baseline)

| Component | Direction | Port | Protocol | Purpose | Notes |
|---|---|---:|---|---|---|
| Device → Server | Outbound | 443 | HTTPS | ADMS/PUSH protocol `/iclock/*` | The protocol notes the device chooses HTTPS vs HTTP based on the configured server address. citeturn26view0turn8view0 |
| Device → Server (fallback/testing) | Outbound | 80 | HTTP | Temporary testing / redirect-to-HTTPS | Avoid in production due to token leakage risk. citeturn9search0turn26view0 |
| Admin → Server | Outbound | 22 | SSH | Server management | Restrict via firewall allowlist; Namecheap publishes SSH hardening guidance for VPS/dedicated usage. citeturn12search13turn11search2 |
| Reverse proxy ↔ gateway | Internal | 8088 (example) | HTTP | Local routing | Many ZKTeco examples reference 8088; you can choose any internal port. citeturn15view1turn29view0 |
| Gateway → DB | Internal | 5432 / 3306 | TCP | Database | Keep private; do not expose publicly. |
| Monitoring | Internal/limited | 9090/9100 | TCP | Prometheus/node exporter | Restrict to VPN/allowlist |

### TLS, certificates, and DNS

* The SenseFace 3 Series datasheet highlights AES256/TLS1.2 encryption (security posture emphasis). citeturn5view0  
* The protocol documentation explicitly states the device chooses HTTPS or HTTP based on the configured server address. citeturn26view0  
* ZKTeco’s PUSH SDK overview mentions HTTPS support as part of secure communication and also mentions authentication mechanisms and domain name resolution. citeturn3view0

Operationally, you should:

1. Create a DNS record such as `adms.example.com` → your VPS public IP.
2. Terminate TLS at the reverse proxy (recommended) and route `/iclock/*` to the gateway.
3. Use a publicly trusted certificate (ACME/Let’s Encrypt or a commercial cert). If using Namecheap SSL tooling with root access, Namecheap’s SSL Manager documentation is oriented toward Nginx/Apache with root/sudo. citeturn12search14

### Firewall/NAT and static IP vs dynamic

Because the device initiates outbound connections to the cloud server, most customer deployments work behind NAT without inbound port-forwarding at the site—provided outbound 443 is allowed. This matches the ADMS “Cloud Server Setting” model in the device manual. citeturn8view0

On the cloud side, you should assume your VPS has a stable public IP and stable DNS name; Namecheap’s shared servers are described as having static IPs in their DNS/hosting nameserver comparison, but for applications the safer pattern is a VPS/dedicated IP mapped via DNS. citeturn13view0turn11search3

### Authentication and trust model

#### Device ↔ ADMS server token

The protocol defines a token calculation method: the client (device) MD5-hashes the values of `RegistryCode`, `SerialNumber`, and `SessionID`, converts the result to a hex string, and uses that as the token. citeturn20view0 The server returns `SessionID` during configuration download and indicates that `SessionID` is used to calculate the new token for subsequent requests. citeturn18view0turn20view0

Your backend should compute the same token and reject requests with absent/incorrect tokens after registration.

#### API authentication for your backend (admin/client apps)

The ADMS gateway is not only ingesting device events; it typically exposes a “business API” (dashboards, HR/attendance integrations). For that API, standard patterns are recommended:

* **API keys** for server-to-server ingestion/export.
* **OAuth 2.0 / JWT** for user-facing admin panels and fine-grained RBAC.
* **Mutual TLS (mTLS)** between internal services (reverse proxy ↔ gateway, gateway ↔ downstream microservices), even if device mTLS is not supported by the terminal firmware.

These align with modern API threat models reflected in OWASP API Security Top 10 (authorization/authentication weaknesses are core risks). citeturn25search3turn25search18

### Push vs pull models and data formats

* **Push uploads**: events (`rtlog`) and table data (user records, photos) are posted using `application/push`-style payloads, defined as key/value fields separated by tabs/spaces and line-feeds. citeturn22view0turn28view0turn24view0  
* **Pull commands**: device fetches command text via `/iclock/getrequest`, in the form `C:${CmdID}:DATA ...`. citeturn29view0  
* **Internal format**: strongly recommended to normalize into **JSON** for your internal APIs, while preserving the original raw payload for audit.

Protocol-defined face/photo bodies are base64, and the protocol supports delivering photos/templates via either base64 or URL modes (Format=0/1) in server commands. citeturn32view0

## Step-by-step setup and integration

### Device configuration

#### Network configuration

1. Configure Ethernet/Wi‑Fi and ensure the device has:
   * a reachable gateway
   * correct DNS settings if you will use domain mode citeturn8view0
2. Confirm time/date settings; the protocol uses standard HTTP `Date` headers for time synchronization in GMT format during initialization flows. citeturn18view0

#### Enable ADMS “Cloud Server Setting”

In the SenseFace 3 Series manual:

* Open **Comm Settings → Cloud Server Setting** to connect to an ADMS server. citeturn8view0  
* If using a domain, enable the domain name mode and specify the server address in URL form (the manual describes `http://www.XYZ.com` style). citeturn8view0  
* If using an IP, disable domain mode and enter the server IP as “Server Address,” and the “Server Port” used by the ADMS server. citeturn8view0  
* If your site requires egress via a proxy, enable proxy server and set proxy IP/port. citeturn8view0

#### HTTPS setting and transport security

The manual describes an HTTPS option to increase security via identity authentication and encrypted communication and notes it is enabled by default (device restarts on change). citeturn8view0 Separately, the protocol documentation states the device decides HTTP vs HTTPS based on the configured server address. citeturn26view0

**Practical recommendation:** deploy the ADMS endpoint at `https://adms.example.com` (TLS) and configure the server address accordingly.

### ADMS registration and device provisioning (server-side)

The protocol defines a strict sequence:

1. **Initialize**: device calls `GET /iclock/cdata?SN=...&options=all&pushver=...` to create a connection / fetch config. citeturn18view0turn15view1  
2. If not registered, server returns a basic OK; device then proceeds to registration. citeturn18view0  
3. **Register**: device calls `POST /iclock/registry?SN=...` with device metadata including `FirmVer` and `PushVersion` (Push SDK version). citeturn15view4turn20view0  
4. Server responds with `RegistryCode`. citeturn20view0  
5. **Download configuration**: device calls `POST /iclock/push?SN=...` with a computed token and timestamp; server returns configuration values including `SessionID`, and indicates the `SessionID` will be used to calculate the token for subsequent requests. citeturn20view0turn19view2  
6. Device begins steady-state: `ping`, `rtlog` uploads, `getrequest` pulls, etc. citeturn22view0turn29view0

#### Table: ADMS protocol calls → backend endpoints (recommended mapping)

| Protocol “call” | ZKTeco endpoint | Backend handler responsibility |
|---|---|---|
| Initialize | `GET /iclock/cdata?SN=...&options=all&pushver=...` citeturn18view0 | Lookup SN; decide “registered vs not”; return `registry=ok` + config fields if already provisioned citeturn18view0 |
| Registration | `POST /iclock/registry?SN=...` citeturn20view0 | Persist device metadata; generate/store `RegistryCode`; respond with `RegistryCode=` citeturn20view0 |
| Config download | `POST /iclock/push?SN=...` citeturn20view0 | Return server parameters (`ServerName`, `TransTables`, `Realtime`, `SessionID`, etc.) citeturn20view0 |
| Heartbeat | `GET /iclock/ping?SN=...` citeturn22view0 | Validate token; respond “OK”; update last_seen |
| Upload event | `POST /iclock/cdata?SN=...&table=rtlog` citeturn22view0 | Parse `time/pin/event/...`; store event; optionally send webhook |
| Upload users | `POST /iclock/cdata?SN=...&table=tabledata&tablename=user` citeturn28view0 | Parse user rows; upsert users; return `user=<count>` style |
| Upload face photo | `POST /iclock/cdata?...&tablename=biophoto` citeturn24view0 | Decode base64; store blob; link to user pin |
| Upload face template | `biodata` flows (upload/query) citeturn23view3turn32view0 | Store templates; maintain version metadata |
| Pull commands | `GET /iclock/getrequest?SN=...` citeturn29view0 | Pop queued commands for SN and return `C:${CmdID}:...` lines |
| Command result | `POST /iclock/devicecmd?SN=...` citeturn28view0 | Mark CmdID status; log success/failure |

### Backend server setup on Namecheap

#### Recommended stack (reference)

* Reverse proxy: Nginx (TLS termination + routing)
* Runtime: Python (FastAPI) and/or Node.js (Express)
* Database: PostgreSQL
* Optional: Redis for command queues and rate limiting

Namecheap’s reverse proxy guidance can be used conceptually for routing external requests to an internal service. citeturn0search2 For TLS on Nginx, Namecheap provides a walkthrough for SSL installation on Nginx (useful if using a commercial certificate rather than ACME). citeturn0search30

#### Reverse proxy configuration (Nginx)

Example Nginx site config (TLS termination + upstream gateway):

```nginx
server {
  listen 80;
  server_name adms.example.com;

  # Redirect everything to HTTPS
  return 301 https://$host$request_uri;
}

server {
  listen 443 ssl http2;
  server_name adms.example.com;

  ssl_certificate     /etc/ssl/certs/adms.fullchain.pem;
  ssl_certificate_key /etc/ssl/private/adms.key.pem;

  # Keep body sizes large enough for base64 face photos/snapshots
  client_max_body_size 50m;

  location /iclock/ {
    proxy_pass http://127.0.0.1:8088;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_read_timeout 60s;
  }

  location /api/ {
    proxy_pass http://127.0.0.1:8088;
  }
}
```

This design anticipates large uploads (base64 photos) defined by the protocol’s photo payloads. citeturn24view0turn30view2

### Reference API endpoints and authentication design

#### External endpoints (device-facing)

Must conform to protocol:

* `/iclock/cdata` (GET/POST)
* `/iclock/registry` (POST)
* `/iclock/push` (POST)
* `/iclock/ping` (GET/POST safe)
* `/iclock/getrequest` (GET)
* `/iclock/devicecmd` (POST)

These are direct protocol requirements. citeturn18view0turn20view0turn22view0turn29view0turn28view0

#### Internal endpoints (your backend-facing)

Recommended JSON endpoints (example):

* `POST /api/v1/devices/{sn}/provision` (admin-only)
* `GET /api/v1/devices/{sn}/status`
* `POST /api/v1/users`
* `POST /api/v1/users/{pin}/face-photo`
* `POST /api/v1/users/{pin}/face-template`
* `GET /api/v1/events?from=&to=&sn=&pin=`

Authentication options:

* **JWT** for admins/operators (short-lived, RBAC).
* **API keys** for downstream HR/ERP systems.
* **mTLS** optional for internal service-to-service.

This mitigates common API risks emphasized by OWASP. citeturn25search3turn25search18

### Data formats (protocol vs normalized)

#### Protocol event record (`rtlog`)

The protocol defines `rtlog` request payload fields such as:

`time=YYYY-MM-DD HH:MM:SS pin=... cardno=... event=... inoutstatus=... verifytype=... index=...` (tabs/whitespace separated). citeturn22view0

#### Protocol comparison photo upload (`biophoto`)

The upload format is:

`biophoto pin=... filename=... type=... size=... content=...` where `content` is base64 of the original binary photo and `type=9` denotes visible light face. citeturn24view0turn26view0

#### Server → device face sync (commands)

The server can deliver face photos via:

`C:${CmdID}:DATA UPDATE biophoto PIN=... Type=... Size=... Content=... Format=... Url=... PostBackTmpFlag=...` with base64 or URL modes and optional template return behavior. citeturn32view0

### Sample implementation (Python + Node.js)

The code below is a **reference ADMS gateway** illustrating registration, heartbeat, event ingestion, and face data handling. It implements the token derivation rule and key endpoints described in the protocol.

#### Python (FastAPI) reference

```python
# adms_gateway.py
import hashlib
import time
from typing import Dict, List, Optional, Tuple

from fastapi import FastAPI, Request, Response, HTTPException
from fastapi.responses import PlainTextResponse

app = FastAPI()

# In production: persist in DB
devices: Dict[str, Dict[str, str]] = {}         # SN -> {registry_code, session_id, token}
command_queue: Dict[str, List[Tuple[int, str]]] = {}  # SN -> [(cmd_id, cmd_text)]

def md5_hex(s: str) -> str:
    return hashlib.md5(s.encode("utf-8")).hexdigest()

def compute_token(registry_code: str, sn: str, session_id: str) -> str:
    # Protocol states token is MD5 over values of RegistryCode, SerialNumber, SessionID. citeturn20view0
    return md5_hex(f"{registry_code}{sn}{session_id}")

def parse_kv_line(line: str) -> Dict[str, str]:
    """
    Parses a protocol line such as:
      time=2017-01-10 12:00:00\tpin=1\t...  (tabs/spaces)
    For large base64 fields, prefer specialized parsing (see parse_biophoto).
    """
    out: Dict[str, str] = {}
    parts = line.replace("\r", "").replace("\n", "").split()
    for p in parts:
        if "=" in p:
            k, v = p.split("=", 1)
            out[k.strip()] = v.strip()
    return out

def parse_biophoto(body: str) -> Dict[str, str]:
    """
    biophoto pin=123 filename=123.jpg type=9 size=95040 content=AAAA...
    content may include '=' padding; parse content using first occurrence.
    """
    if "content=" not in body:
        raise ValueError("missing content=")
    prefix, content = body.split("content=", 1)
    meta = parse_kv_line(prefix)
    meta["content"] = content.strip()
    return meta

def require_token(sn: str, request: Request):
    cookie = request.headers.get("cookie", "")
    # Protocol uses cookie token=... citeturn22view0turn28view0
    token = None
    for part in cookie.split(";"):
        part = part.strip()
        if part.startswith("token="):
            token = part.split("=", 1)[1]
            break
    if not token:
        raise HTTPException(status_code=401, detail="missing token cookie")

    expected = devices.get(sn, {}).get("token")
    if not expected or token != expected:
        raise HTTPException(status_code=403, detail="invalid token")

@app.get("/iclock/cdata")
async def iclock_cdata_init(SN: str, options: str, pushver: Optional[str] = None):
    # Initialize Information Interaction: GET /iclock/cdata?SN=...&options=all&pushver=... citeturn18view0turn15view1
    if options != "all":
        return PlainTextResponse("ERROR: options must be all", status_code=400)

    if SN not in devices:
        # Not registered yet: must return OK only. citeturn18view0
        return PlainTextResponse("OK")

    d = devices[SN]
    # If registered: return registry=ok and RegistryCode, plus server config fields. citeturn18view0
    # Keep minimal; expand as needed (TransTables, Realtime, Timeouts, etc).
    body = "\n".join([
        "registry=ok",
        f"RegistryCode={d['registry_code']}",
        "ServerName=CustomADMS",
        "ServerVersion=1.0.0",
        "PushProtVer=3.1.2",
        "ErrorDelay=60",
        "RequestDelay=30",
        "TransInterval=2",
        "TransTables=User Transaction",
        "Realtime=1",
        f"SessionID={d['session_id']}",
        "TimeoutSec=10",
    ])
    return PlainTextResponse(body)

@app.post("/iclock/registry")
async def iclock_registry(request: Request, SN: str):
    # Registration: POST /iclock/registry?SN=... with DeviceType, FirmVer, PushVersion, etc. citeturn20view0
    raw = (await request.body()).decode("utf-8", errors="replace")

    # Generate RegistryCode and SessionID server-side
    registry_code = md5_hex(f"{SN}:{time.time()}")[:10]
    session_id = md5_hex(f"session:{SN}:{time.time()}")[:16]

    token = compute_token(registry_code, SN, session_id)

    devices[SN] = {
        "registry_code": registry_code,
        "session_id": session_id,
        "token": token,
        "device_meta_raw": raw,
    }

    # Return RegistryCode=... citeturn20view0
    return PlainTextResponse(f"RegistryCode={registry_code}")

@app.post("/iclock/push")
async def iclock_push(request: Request, SN: str):
    # Download Configuration Parameters: POST /iclock/push?SN=... with token + timestamp citeturn20view0
    # In production: validate token and optionally timestamp.
    if SN not in devices:
        raise HTTPException(status_code=404, detail="unknown device")

    d = devices[SN]
    body = "\n".join([
        "ServerName=CustomADMS",
        "ServerVersion=1.0.0",
        "ErrorDelay=60",
        "RequestDelay=30",
        "TransInterval=2",
        "TransTables=User Transaction",
        "Realtime=1",
        f"SessionID={d['session_id']}",
        "TimeoutSec=10",
    ])
    return PlainTextResponse(body)

@app.get("/iclock/ping")
async def iclock_ping(request: Request, SN: str):
    # Heartbeat: GET /iclock/ping?SN=... citeturn22view0
    require_token(SN, request)
    return PlainTextResponse("OK")

@app.post("/iclock/cdata")
async def iclock_cdata_post(request: Request, SN: str, table: str, tablename: Optional[str] = None, count: Optional[int] = None):
    # Uploads: rtlog, tabledata/user, tabledata/biophoto, etc. citeturn22view0turn28view0turn24view0
    require_token(SN, request)
    raw = (await request.body()).decode("utf-8", errors="replace").strip()

    if table == "rtlog":
        ev = parse_kv_line(raw)
        # Persist to DB in production
        return PlainTextResponse("OK")

    if table == "tabledata" and tablename == "user":
        # Body contains one or more user lines. citeturn28view0
        # Simplification: count lines beginning with "user "
        lines = [ln for ln in raw.splitlines() if ln.strip().startswith("user")]
        return PlainTextResponse(f"user={len(lines)}")

    if table == "tabledata" and tablename == "biophoto":
        meta = parse_biophoto(raw)
        # Store base64 content securely; do NOT log meta["content"].
        return PlainTextResponse("biophoto=1")

    return PlainTextResponse("OK")

@app.get("/iclock/getrequest")
async def iclock_getrequest(request: Request, SN: str):
    # Device pulls queued commands. citeturn29view0
    require_token(SN, request)
    q = command_queue.get(SN, [])
    if not q:
        return PlainTextResponse("OK")

    # Return commands separated by LF. citeturn29view0
    lines = []
    for cmd_id, cmd_text in q[:5]:
        lines.append(f"C:{cmd_id}:{cmd_text}")
    command_queue[SN] = q[5:]
    return PlainTextResponse("\n".join(lines))

@app.post("/iclock/devicecmd")
async def iclock_devicecmd(request: Request, SN: str):
    # Device uploads results: ID=...&Return=...&CMD=... citeturn28view0
    require_token(SN, request)
    raw = (await request.body()).decode("utf-8", errors="replace").strip()
    # Persist raw result; update command status in DB
    return PlainTextResponse("OK")

# Convenience: internal API to queue "DATA UPDATE user" command (server->device). citeturn29view0
@app.post("/api/v1/devices/{sn}/queue-user")
async def api_queue_user(sn: str, pin: str, name: str):
    cmd_id = int(time.time())
    cmd = f"DATA UPDATE user Pin={pin}\tName={name}\tGroup=1\tPrivilege=0"
    command_queue.setdefault(sn, []).append((cmd_id, cmd))
    return {"queued": True, "sn": sn, "cmd_id": cmd_id}
```

The command delivery format (`C:${CmdID}:DATA UPDATE ...`) and the fact that command execution results are posted back with `ID=...&Return=...&CMD=...` are protocol-defined. citeturn29view0turn28view0

#### Node.js (Express) reference

```javascript
// adms_gateway.js
import express from "express";
import crypto from "crypto";

const app = express();

// Protocol payloads are plain text; accept up to large sizes for photos.
app.use(express.text({ type: "*/*", limit: "50mb" }));

const devices = new Map();     // SN -> { registryCode, sessionId, token }
const cmdQueues = new Map();   // SN -> [{id, text}]

function md5Hex(s) {
  return crypto.createHash("md5").update(s, "utf8").digest("hex");
}

function computeToken(registryCode, sn, sessionId) {
  // Token derivation rule is defined in protocol. citeturn20view0
  return md5Hex(`${registryCode}${sn}${sessionId}`);
}

function getCookieToken(req) {
  const cookie = req.headers["cookie"] || "";
  for (const part of cookie.split(";")) {
    const p = part.trim();
    if (p.startsWith("token=")) return p.split("=", 2)[1];
  }
  return null;
}

function requireToken(req, sn) {
  const t = getCookieToken(req);
  if (!t) throw { status: 401, msg: "missing token cookie" };
  const dev = devices.get(sn);
  if (!dev || dev.token !== t) throw { status: 403, msg: "invalid token" };
}

app.get("/iclock/cdata", (req, res) => {
  const SN = req.query.SN;
  const options = req.query.options;
  const pushver = req.query.pushver;

  // GET /iclock/cdata?SN=...&options=all&pushver=... citeturn18view0turn15view1
  if (options !== "all") return res.status(400).send("ERROR: options must be all");

  const dev = devices.get(SN);
  if (!dev) return res.send("OK"); // not registered citeturn18view0

  const body = [
    "registry=ok",
    `RegistryCode=${dev.registryCode}`,
    "ServerName=CustomADMS",
    "ServerVersion=1.0.0",
    "PushProtVer=3.1.2",
    "ErrorDelay=60",
    "RequestDelay=30",
    "TransInterval=2",
    "TransTables=User Transaction",
    "Realtime=1",
    `SessionID=${dev.sessionId}`,
    "TimeoutSec=10",
  ].join("\n");
  res.type("text/plain").send(body);
});

app.post("/iclock/registry", (req, res) => {
  const SN = req.query.SN;
  const registryCode = md5Hex(`${SN}:${Date.now()}`).slice(0, 10);
  const sessionId = md5Hex(`session:${SN}:${Date.now()}`).slice(0, 16);
  const token = computeToken(registryCode, SN, sessionId);

  // Registration returns RegistryCode. citeturn20view0
  devices.set(SN, { registryCode, sessionId, token, metaRaw: req.body || "" });
  res.type("text/plain").send(`RegistryCode=${registryCode}`);
});

app.post("/iclock/push", (req, res) => {
  const SN = req.query.SN;
  const dev = devices.get(SN);
  if (!dev) return res.status(404).send("unknown device");

  // Server returns config params including SessionID. citeturn20view0
  const body = [
    "ServerName=CustomADMS",
    "ServerVersion=1.0.0",
    "ErrorDelay=60",
    "RequestDelay=30",
    "TransInterval=2",
    "TransTables=User Transaction",
    "Realtime=1",
    `SessionID=${dev.sessionId}`,
    "TimeoutSec=10",
  ].join("\n");

  res.type("text/plain").send(body);
});

app.get("/iclock/ping", (req, res) => {
  const SN = req.query.SN;
  try {
    requireToken(req, SN); // Heartbeat requires token cookie. citeturn22view0
    res.send("OK");
  } catch (e) {
    res.status(e.status || 500).send(e.msg || "error");
  }
});

app.post("/iclock/cdata", (req, res) => {
  const SN = req.query.SN;
  const table = req.query.table;
  const tablename = req.query.tablename;

  try {
    requireToken(req, SN);

    if (table === "rtlog") {
      // Parse rtlog; store to DB in production. citeturn22view0
      return res.send("OK");
    }

    if (table === "tabledata" && tablename === "biophoto") {
      // biophoto pin=... filename=... type=... size=... content=... citeturn24view0
      return res.type("text/plain").send("biophoto=1");
    }

    if (table === "tabledata" && tablename === "user") {
      // user rows; return user=<count> citeturn28view0
      const lines = (req.body || "").split("\n").filter(l => l.trim().startsWith("user"));
      return res.type("text/plain").send(`user=${lines.length}`);
    }

    return res.send("OK");
  } catch (e) {
    return res.status(e.status || 500).send(e.msg || "error");
  }
});

app.get("/iclock/getrequest", (req, res) => {
  const SN = req.query.SN;
  try {
    requireToken(req, SN);

    const q = cmdQueues.get(SN) || [];
    if (!q.length) return res.send("OK");

    // Return C:${CmdID}:$(CmdDesc) $(CmdDetail) lines. citeturn29view0
    const batch = q.splice(0, 5).map(c => `C:${c.id}:${c.text}`).join("\n");
    cmdQueues.set(SN, q);
    return res.type("text/plain").send(batch);
  } catch (e) {
    return res.status(e.status || 500).send(e.msg || "error");
  }
});

app.post("/iclock/devicecmd", (req, res) => {
  const SN = req.query.SN;
  try {
    requireToken(req, SN);
    // Result format: ID=...&Return=...&CMD=... citeturn28view0
    return res.send("OK");
  } catch (e) {
    return res.status(e.status || 500).send(e.msg || "error");
  }
});

// Internal helper endpoint to queue a face photo command to device.
// DATA UPDATE biophoto ... Format=0 base64 or 1 URL. citeturn32view0
app.post("/api/v1/devices/:sn/queue-face", (req, res) => {
  const sn = req.params.sn;
  const id = Date.now();
  const cmd = "DATA UPDATE biophoto PIN=1\tType=9\tFormat=1\tUrl=/photos/1.jpg\tPostBackTmpFlag=0";
  const q = cmdQueues.get(sn) || [];
  q.push({ id, text: cmd });
  cmdQueues.set(sn, q);
  res.json({ queued: true, sn, cmd_id: id });
});

app.listen(8088, () => console.log("ADMS gateway listening on :8088"));
```

### Deployment scripts and service management

#### Dockerfile (Python gateway)

```dockerfile
FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY adms_gateway.py /app/adms_gateway.py

ENV PORT=8088
EXPOSE 8088

CMD ["python", "-m", "uvicorn", "adms_gateway:app", "--host", "0.0.0.0", "--port", "8088"]
```

#### docker-compose (gateway + PostgreSQL)

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_DB: adms
      POSTGRES_USER: adms
      POSTGRES_PASSWORD: change_me
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks: [backend]

  gateway:
    build: .
    environment:
      DATABASE_URL: postgresql://adms:change_me@db:5432/adms
    ports:
      - "127.0.0.1:8088:8088"
    depends_on: [db]
    networks: [backend]

volumes:
  pgdata:

networks:
  backend:
```

#### systemd unit (run docker compose)

```ini
[Unit]
Description=ADMS Gateway Stack
After=network-online.target docker.service
Wants=network-online.target

[Service]
WorkingDirectory=/opt/adms
ExecStart=/usr/bin/docker compose up --remove-orphans
ExecStop=/usr/bin/docker compose down
Restart=always
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

### Logging, monitoring, and scaling considerations

#### Logging

The protocol includes sensitive payloads (face photos, templates). Log only:

* request metadata (SN, endpoint, size)
* parse success/failure
* command status

Avoid logging base64 `content=` fields. The protocol explicitly carries base64 photo contents in requests and in server commands, so raw logging is a high-risk leakage vector. citeturn24view0turn32view0

#### Monitoring

Track:

* per-device `last_seen` (heartbeat)
* event ingestion throughput (rtlog)
* command backlog length per SN
* photo/template upload rates and storage growth

#### Scaling

For medium/large fleets:

* Move ingestion to a queue (Redis/RabbitMQ) to decouple HTTP handling from DB writes.
* Store images in object storage rather than DB.
* Horizontally scale the gateway behind the reverse proxy (sticky not required if token/session data in shared DB/Redis).
* Consider enforcing allowlists (device SN + optional site IP ranges).

The protocol itself supports both real-time and scheduled/batched uploads via `Realtime`, `TransTimes`, and `TransInterval` parameters returned by the server, which you can tune to reduce burst load. citeturn18view0turn20view0

## Error handling, troubleshooting, security, testing, and delivery plan

### Error handling flowchart

```mermaid
flowchart TD
  A["Incoming /iclock/* request"] --> B{"Known SN?"}
  B -- No --> B1["If /iclock/cdata init:\nreturn OK\nElse: 404/OK per spec"] --> Z["Log + metric"]
  B -- Yes --> C{"Endpoint requires token?"}
  C -- Yes --> D{"Token valid?"}
  D -- No --> D1["403 + record security event\n(do not leak expected token)"] --> Z
  D -- Yes --> E{"Parse payload OK?"}
  E -- No --> E1["400 + store raw payload in quarantine table\n(no PII logs)"] --> Z
  E -- Yes --> F{"DB write/queue OK?"}
  F -- No --> F1["503 + retry hints\n(backpressure)"] --> Z
  F -- Yes --> G["200 OK\nReturn protocol-specific body\n(user=, biophoto=, etc.)"] --> Z
```

### Troubleshooting checklist

**Connectivity / provisioning**

1. Confirm device Cloud Server Setting points to the correct server address and port (domain mode vs IP mode). citeturn8view0  
2. Confirm your server responds to initialization: `GET /iclock/cdata?SN=...&options=all&pushver=...`. citeturn18view0turn15view1  
3. If the device never registers, ensure your server returns `OK` for unregistered devices and that `/iclock/registry` is reachable. citeturn18view0turn20view0

**Token/auth issues**

4. If you see repeated 401/403, verify you compute token per the MD5 rule over `RegistryCode`, `SerialNumber`, `SessionID`. citeturn20view0  
5. Confirm you return `SessionID` in config download responses (`/iclock/push`). citeturn20view0

**Data ingestion issues**

6. If no events arrive, confirm device is sending `rtlog` uploads and your server accepts `POST /iclock/cdata?table=rtlog`. citeturn22view0  
7. If face photos fail, increase reverse proxy body limit; photo payloads are base64 and can be large (`size=... content=...`). citeturn24view0turn32view0

**Command sync issues**

8. If users are not appearing on devices, verify:
   * device calls `/iclock/getrequest`
   * server returns `C:${CmdID}:DATA UPDATE user ...` format
   * device posts command results to `/iclock/devicecmd`. citeturn29view0turn28view0

### Security best practices and compliance considerations

#### Transport security and token exposure risks

Security research has demonstrated that plaintext HTTP device/server protocols can allow interception of tokens and request forgery if attackers access the network path, and that token-based trust without strong channel security is fragile. citeturn9search0

Mitigations aligned with the official protocol capabilities:

* Use HTTPS (TLS) for all device traffic (the protocol notes device chooses HTTPS/HTTP based on configured server address). citeturn26view0  
* Enforce SN allowlisting and, where feasible, IP allowlisting by site.
* Rotate registration (invalidate RegistryCode/SessionID) when devices reconnect; the protocol describes initialization and registration flows per connection patterns. citeturn18view0turn20view0  
* Do not expose raw uploaded images at predictable unauthenticated URLs; the protocol supports URL delivery modes for photos, but your server must enforce access control. citeturn32view0turn9search0

#### Encryption at rest and access controls

Because face photos/templates are biometric identifiers, apply encryption at rest for stored face data (disk-level + application-level envelope encryption), strict key management, and least-privilege roles.

#### GDPR applicability (biometric data)

Under GDPR definitions, biometric data includes facial images used for unique identification (Art. 4(14)), and processing biometric data for uniquely identifying a person is treated as special category data (Art. 9). citeturn25search11turn25search0 UK GDPR guidance similarly frames biometric identification as special category data requiring an Article 6 lawful basis plus an Article 9 condition. citeturn25search30turn25search4 EDPB guidance notes heightened risks and the importance of lawfulness, necessity, proportionality, and data minimization when using biometric/facial recognition technologies. citeturn25search31

**Compliance controls to document in your technical design:**

* Data retention schedule (minimize retention of snapshots/biophotos; keep only what the use case requires).
* DPIA (data protection impact assessment) where required.
* Right-to-access/deletion workflows.
* Audit logs for all biometric sync actions.

### Testing plan and validation steps

1. **Unit tests**  
   * Token derivation function matches protocol rule. citeturn20view0  
   * Parsers for `rtlog`, `user`, `biophoto` payload formats. citeturn22view0turn28view0turn24view0  

2. **Protocol contract tests (local)**  
   * Simulate device initialization: verify `/iclock/cdata` responses for registered/unregistered devices. citeturn18view0  
   * Simulate registration: `/iclock/registry` returns `RegistryCode=`. citeturn20view0  
   * Simulate config download: `/iclock/push` returns `SessionID=`. citeturn20view0  

3. **Integration tests (staging on Namecheap)**  
   * TLS handshake and certificate validation from a test client.  
   * Nginx route `/iclock/*` → gateway. citeturn0search2  

4. **End-to-end device validation**  
   * Device shows successful cloud connection indicator (device-side).  
   * Generate a real-time access event and confirm `rtlog` ingestion. citeturn22view0  
   * Add a user on device and verify server receives `tablename=user` upload. citeturn28view0  
   * Register a face and verify `biophoto` upload reception. citeturn24view0  
   * Push a user update from server and verify device executes it and returns `/iclock/devicecmd`. citeturn29view0turn28view0  

5. **Security tests**  
   * Confirm HTTP is disabled or permanently redirected to HTTPS. citeturn26view0turn9search0  
   * Confirm tokens are not logged and cannot be replayed outside the allowed session lifecycle. citeturn20view0  

### Estimated timeline and deliverables

#### Timeline (typical small-to-medium deployment)

* Week 1: Infrastructure + protocol skeleton  
  * Namecheap VPS provisioned; DNS + TLS + reverse proxy; `/iclock/*` endpoints implemented for init/registry/push/ping. citeturn11search3turn18view0turn20view0turn22view0  

* Week 2: Data ingestion + storage  
  * `rtlog`, `user`, `biophoto` ingestion + normalization + DB schema + safe object storage for images. citeturn22view0turn28view0turn24view0  

* Week 3: Commanding + face sync downlink  
  * `/iclock/getrequest` command queue and `/iclock/devicecmd` result tracking; implement `DATA UPDATE user`, `DATA UPDATE biophoto`, `DATA UPDATE biodata` command generation. citeturn29view0turn28view0turn32view0  

* Week 4: Hardening + monitoring + acceptance  
  * Token validation, TLS-only enforcement, rate limits; dashboards, alerts, runbook; end-to-end validation.

#### Checklist of deliverables

* Architecture + protocol conformance document (this report) with:
  * endpoint mapping
  * port/protocol matrix
  * mermaid diagrams
* ADMS gateway service (Python and/or Node) implementing:
  * init/registry/push/ping/cdata/getrequest/devicecmd citeturn18view0turn20view0turn22view0turn29view0turn28view0  
* Deployment artifacts:
  * Nginx config, Dockerfile, docker-compose, systemd unit
* Database schema and migration scripts
* Operational runbook:
  * monitoring metrics
  * incident response steps
  * backup/restore
* Security and privacy package:
  * access control design
  * retention schedule
  * DPIA inputs (if GDPR/UK GDPR applies) citeturn25search0turn25search11turn25search31