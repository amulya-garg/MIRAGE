"""Synthetic DECOY services serving plausible, watermarked fictional data.

All decoy logins and records are simulated and never touch real accounts or data.
"""

from typing import Any, Dict, Optional

from app.core.models import Service, ServiceResponse, utc_now_iso


def handle_decoy_service(
    service: Service,
    action: str,
    credentials_label: Optional[str] = None,
) -> ServiceResponse:
    """Serve a synthetic response from a simulated DECOY service."""
    now = utc_now_iso()

    if service.kind == "web":
        payload: Dict[str, Any] = {
            "banner": "Admin Staging Portal (DECOY)",
            "environment_tag": "DECOY_HONEYPOT",
            "watermark": "MRG-DECOY-WEB-01",
            "page": "/admin-staging",
            "auth_label_seen": credentials_label or "simulated-demo-user",
            "notice": "Fictional decoy portal keeping suspicious session isolated.",
        }
        return ServiceResponse(
            service_id=service.id,
            service_name=service.name,
            environment="decoy",
            kind=service.kind,
            action=action,
            status_code=200,
            auth_result="simulated_decoy_login_ok",
            summary="Suspicious session engaged by DECOY web portal (simulated login).",
            is_decoy=True,
            synthetic_data=payload,
            timestamp=now,
        )

    if service.kind == "database":
        payload = {
            "environment_tag": "DECOY_HONEYPOT",
            "watermark": "MRG-DECOY-DB-99",
            "table": "legacy_vault_records_fictional",
            "record_count": 3,
            "records": [
                {"id": "DEC-901", "alias": "Sample Vendor A", "token": "FAKE-TOKEN-0001"},
                {"id": "DEC-902", "alias": "Sample Vendor B", "token": "FAKE-TOKEN-0002"},
                {"id": "DEC-903", "alias": "Canary Account", "token": "FAKE-CANARY-9999"},
            ],
            "note": "Watermarked fictional decoy records. Real database was not touched.",
        }
        return ServiceResponse(
            service_id=service.id,
            service_name=service.name,
            environment="decoy",
            kind=service.kind,
            action=action,
            status_code=200,
            auth_result="simulated_decoy_ok",
            summary="DECOY database returned watermarked synthetic records.",
            is_decoy=True,
            synthetic_data=payload,
            timestamp=now,
        )

    # fileshare
    payload = {
        "environment_tag": "DECOY_HONEYPOT",
        "watermark": "MRG-DECOY-FS-42",
        "share": "\\\\files-decoy.mirage.demo\\archive-vault",
        "files": [
            "Budget_Draft_2026_CANARY.xlsx",
            "Vendor_Keys_FAKE.txt",
            "Backup_Manifest_SYNTHETIC.zip",
        ],
        "note": "Decoy file share absorbing suspicious traversal/write simulation.",
    }
    return ServiceResponse(
        service_id=service.id,
        service_name=service.name,
        environment="decoy",
        kind=service.kind,
        action=action,
        status_code=200,
        auth_result="simulated_decoy_ok",
        summary="DECOY file share absorbed suspicious file-share interaction.",
        is_decoy=True,
        synthetic_data=payload,
        timestamp=now,
    )
