from fastapi import APIRouter
from pydantic import BaseModel

from app.orchestrator.clinical_pipeline import (
    run_pipeline
)

from app.services.session_service import (
    save_consultation
)

router = APIRouter()


class ConversationRequest(
    BaseModel
):

    patient_id: str
    conversation: str


@router.post("/generate")
def generate(
    request: ConversationRequest
):

    result = run_pipeline(
        request.conversation,
        request.patient_id
    )

    session_data = save_consultation(

        patient_id=
        request.patient_id,

        transcript=
        request.conversation,

        soap_note=
        result["soap"],

        ai_insights=
        result["insights"],

        validation=
        result["validation"]

    )

    return {

    "consultation_id":
    session_data["consultation_id"],

    "session_id":
    session_data["session_id"],

    "session_number":
    session_data["session_number"],

    "soap":
    result["soap"],

    "insights":
    result["insights"],

    "validation":
    result["validation"]

}