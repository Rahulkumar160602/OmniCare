def generate_final_report(

    patient_id,

    soap,

    doctor_diagnosis,

    doctor_prescription,

    doctor_notes

):

    return f"""
====================================

CLARITYNOTE CLINICAL REPORT

====================================

Patient ID:
{patient_id}

====================================



FINAL DIAGNOSIS

====================================

{doctor_diagnosis}

====================================

PRESCRIPTION

====================================

{doctor_prescription}

====================================

DOCTOR NOTES

====================================

{doctor_notes}

====================================

Doctor Validated ✔

AI Assisted ✔

====================================
"""