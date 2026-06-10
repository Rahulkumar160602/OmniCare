from fastapi import APIRouter
from pydantic import BaseModel

from app.services.finalize_report_service import (
    finalize_report
)

router = APIRouter()


class FinalizeRequest(
    BaseModel
):

    consultation_id: int

    doctor_diagnosis: str

    doctor_prescription: str

    doctor_notes: str


@router.post("/finalize-report")
def finalize(
    request: FinalizeRequest
):

    report = finalize_report(

        consultation_id=
        request.consultation_id,

        doctor_diagnosis=
        request.doctor_diagnosis,

        doctor_prescription=
        request.doctor_prescription,

        doctor_notes=
        request.doctor_notes

    )

    return {

        "final_report":
        report

    }