"""Synthetic REAL services returning clearly labelled fictional baseline records."""

from typing import Any, Dict, Optional

from app.core.models import Service, ServiceResponse, utc_now_iso


def handle_real_service(
    service: Service,
    action: str,
    credentials_label: Optional[str] = None,
) -> ServiceResponse:
    """Serve a synthetic response from a simulated REAL service."""
    now = utc_now_iso()

    if service.kind == "web":
        payload: Dict[str, Any] = {
            "banner": "Corp Portal (Simulated REAL Environment)",
            "environment_tag": "REAL_SYNTHETIC",
            "page": "/dashboard" if action != "login_attempt" else "/auth/login",
            "notice": "Fictional internal portal data for legitimate demo users.",
        }
        if action == "login_attempt":
            return ServiceResponse(
                service_id=service.id,
                service_name=service.name,
                environment="real",
                kind=service.kind,
                action=action,
                status_code=401,
                auth_result="simulated_denied",
                summary="Simulated failed login recorded on REAL web portal.",
                is_decoy=False,
                synthetic_data=payload,
                timestamp=now,
            )
        return ServiceResponse(
            service_id=service.id,
            service_name=service.name,
            environment="real",
            kind=service.kind,
            action=action,
            status_code=200,
            auth_result="simulated_ok",
            summary="Legitimate portal request served by REAL web service.",
            is_decoy=False,
            synthetic_data=payload,
            timestamp=now,
        )

    if service.kind == "database":
        payload = {
            "environment_tag": "REAL_SYNTHETIC",
            "table": "employee_directory_demo",
            "record_count": 3,
            "records": [
                {"id": "EMP-101", "name": "Asha Nair", "dept": "Operations", "badge": "ACTIVE"},
                {"id": "EMP-102", "name": "Rohan Patel", "dept": "Engineering", "badge": "ACTIVE"},
                {"id": "EMP-103", "name": "Meera Iyer", "dept": "Finance", "badge": "ACTIVE"},
            ],
            "note": "Synthetic baseline records representing the protected REAL database.",
        }
        return ServiceResponse(
            service_id=service.id,
            service_name=service.name,
            environment="real",
            kind=service.kind,
            action=action,
            status_code=200,
            auth_result="simulated_ok",
            summary="Query fulfilled by REAL simulated operations database.",
            is_decoy=False,
            synthetic_data=payload,
            timestamp=now,
        )

    # fileshare
    payload = {
        "environment_tag": "REAL_SYNTHETIC",
        "share": "\\\\files.internal.demo\\team-docs",
        "files": [
            "Q4_Onboarding_Checklist_DEMO.txt",
            "Office_Hours_Schedule_DEMO.txt",
            "Lab_Handbook_v2_DEMO.pdf",
        ],
        "note": "Synthetic internal file share served to trusted sessions.",
    }
    return ServiceResponse(
        service_id=service.id,
        service_name=service.name,
        environment="real",
        kind=service.kind,
        action=action,
        status_code=200,
        auth_result="simulated_ok",
        summary="Share listing served by REAL simulated file share.",
        is_decoy=False,
        synthetic_data=payload,
        timestamp=now,
    )
